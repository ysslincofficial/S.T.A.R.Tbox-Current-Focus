import {
  AI_SETTINGS,
  getProviderConfig,
  getProviderKey,
  isProviderConfigured,
} from "./config.js";
import { ConcurrencyGate } from "./concurrency.js";
import { CircuitBreaker } from "./circuit-breaker.js";
import { AiError, normalizeAiError } from "./errors.js";
import {
  parseDurationMs,
  parseRetryAfterMs,
  SlidingWindowRateLimiter,
} from "./rate-limiter.js";
import type { RateLimitLease } from "./rate-limiter.js";
import { readOpenAiStream } from "./sse.js";
import { abortReason, sleep } from "./timing.js";
import type {
  AiCompletionChunk,
  AiCompletionRequest,
  AiErrorCode,
  AiProvider,
  AiProviderDiagnostics,
  AiProviderName,
  AiSettings,
  AiUsage,
} from "./types.js";

const TRIPPING_FAILURES: ReadonlySet<AiErrorCode> = new Set([
  "ai_rate_limited",
  "ai_unavailable",
  "ai_overloaded",
  "ai_timeout",
]);

interface StreamState {
  emitted: boolean;
}

function estimateTokens(request: AiCompletionRequest): number {
  const characters = request.messages.reduce((sum, message) => sum + message.content.length, 0);
  return Math.ceil(characters / 4) + Math.max(1, request.maxTokens);
}

export class OpenAiCompatibleProvider implements AiProvider {
  readonly name: AiProviderName;
  readonly model: string;
  private readonly endpoint: string;
  private readonly settings: AiSettings;
  private readonly gate: ConcurrencyGate;
  private readonly limiter: SlidingWindowRateLimiter;
  private readonly breaker: CircuitBreaker;
  private lastError: { code: AiErrorCode; message: string; at: number } | null = null;

  constructor(name: AiProviderName, settings: AiSettings = AI_SETTINGS) {
    const config = getProviderConfig(name);
    this.name = config.name;
    this.model = config.model;
    this.endpoint = config.endpoint;
    this.settings = settings;
    this.gate = new ConcurrencyGate(
      settings.maxConcurrency,
      settings.maxQueue,
      settings.queueTimeoutMs,
      config.name,
    );
    this.limiter = new SlidingWindowRateLimiter(
      settings.requestsPerMinute,
      settings.tokensPerMinute,
      settings.queueTimeoutMs,
      config.name,
    );
    this.breaker = new CircuitBreaker(
      settings.circuitFailureThreshold,
      settings.circuitCooldownMs,
      config.name,
    );
  }

  async *streamCompletion(request: AiCompletionRequest): AsyncGenerator<AiCompletionChunk> {
    const key = this.requireKey();

    const coolingDown = this.breaker.snapshot();
    if (coolingDown.state === "open" && coolingDown.retryAfterMs > 0) {
      const error = new AiError(
        this.name,
        "ai_unavailable",
        "AI service circuit is open. Try again shortly.",
        { retryable: false, retryAfterMs: Math.max(1_000, coolingDown.retryAfterMs) },
      );
      this.remember(error);
      throw error;
    }

    try {
      await this.gate.acquire(request.signal);
    } catch (err) {
      const normalized = normalizeAiError(err, this.name);
      this.remember(normalized);
      throw normalized;
    }

    let probe = false;
    let activeLease: RateLimitLease | null = null;
    let activeLeaseSettled = true;

    try {
      const wasClosed = this.breaker.snapshot().state === "closed";
      const allowed = this.breaker.allow();
      probe = allowed && !wasClosed;
      if (!allowed) {
        const circuit = this.breaker.snapshot();
        const error = new AiError(
          this.name,
          "ai_unavailable",
          "AI service circuit is open. Try again shortly.",
          { retryable: false, retryAfterMs: Math.max(1_000, circuit.retryAfterMs) },
        );
        this.remember(error);
        throw error;
      }

      const estimatedTokens = estimateTokens(request);
      const state: StreamState = { emitted: false };
      let attempt = 0;

      while (true) {
        let lease: RateLimitLease;
        try {
          lease = await this.limiter.acquire(estimatedTokens, request.signal);
          activeLease = lease;
          activeLeaseSettled = false;
        } catch (err) {
          const normalized = normalizeAiError(err, this.name);
          this.remember(normalized);
          throw normalized;
        }

        try {
          const usage = yield* this.attemptStream(request, key, state);
          lease.commit(usage?.totalTokens);
          activeLeaseSettled = true;
          this.breaker.recordSuccess(probe);
          this.lastError = null;
          return;
        } catch (err) {
          if (!activeLeaseSettled) {
            lease.release();
            activeLeaseSettled = true;
          }
          const normalized = normalizeAiError(err, this.name);
          this.remember(normalized);
          const retryAfter = normalized.retryAfterMs;
          const canRetry =
            normalized.retryable &&
            !state.emitted &&
            attempt < this.settings.maxRetries &&
            (retryAfter === undefined || retryAfter <= 2_500);

          if (!canRetry) {
            this.recordFailure(normalized, probe);
            throw normalized;
          }

          attempt++;
          await sleep(this.retryDelay(attempt - 1, retryAfter), request.signal, this.name);
        }
      }
    } finally {
      if (probe) this.breaker.recordNeutral();
      if (activeLease && !activeLeaseSettled) activeLease.release();
      this.gate.release();
    }
  }

  diagnostics(): AiProviderDiagnostics {
    const gate = this.gate.snapshot();
    return {
      provider: this.name,
      model: this.model,
      configured: isProviderConfigured(this.name),
      circuit: this.breaker.snapshot(),
      activeRequests: gate.active,
      queuedRequests: gate.queued,
      rateLimit: this.limiter.snapshot(),
      lastError: this.lastError,
    };
  }

  private async *attemptStream(
    request: AiCompletionRequest,
    key: string,
    state: StreamState,
  ): AsyncGenerator<AiCompletionChunk, AiUsage | undefined> {
    const controller = new AbortController();
    const onExternalAbort = (): void => {
      if (request.signal) controller.abort(abortReason(request.signal, this.name));
    };

    if (request.signal) {
      if (request.signal.aborted) controller.abort(abortReason(request.signal, this.name));
      else request.signal.addEventListener("abort", onExternalAbort, { once: true });
    }

    let totalTimer: ReturnType<typeof setTimeout> | null = null;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    const armIdle = (): void => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => controller.abort(this.timeoutError()), this.settings.idleTimeoutMs);
    };

    totalTimer = setTimeout(() => controller.abort(this.timeoutError()), this.settings.timeoutMs);

    try {
      const body: Record<string, unknown> = {
        model: request.model || this.model,
        max_tokens: request.maxTokens,
        temperature: request.temperature ?? 0.2,
        stream: true,
        messages: request.messages,
      };
      if (this.name === "groq") body.stream_options = { include_usage: true };

      const response = await fetch(this.endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      this.limiter.observeHeaders(response.headers);

      if (!response.ok) {
        const text = await response.text().catch(() => "");
        const retryAfterMs =
          parseRetryAfterMs(response.headers.get("retry-after")) ??
          parseDurationMs(response.headers.get("x-ratelimit-reset-requests"));
        const httpError = new Error(
          `AI request failed (${response.status}): ${text.slice(0, 300)}`,
        ) as Error & { status: number; retryAfterMs?: number };
        httpError.status = response.status;
        if (retryAfterMs !== undefined) httpError.retryAfterMs = retryAfterMs;
        throw normalizeAiError(httpError, this.name);
      }

      if (!response.body) {
        throw new AiError(
          this.name,
          "ai_unavailable",
          "AI service returned an empty response. Try again shortly.",
          { retryable: true },
        );
      }

      armIdle();

      let usage: AiUsage | undefined;
      for await (const chunk of readOpenAiStream(response.body, this.name)) {
        armIdle();
        if (chunk.usage) usage = chunk.usage;
        if (chunk.delta) {
          state.emitted = true;
          yield { delta: chunk.delta };
        }
      }

      return usage;
    } finally {
      if (totalTimer) clearTimeout(totalTimer);
      if (idleTimer) clearTimeout(idleTimer);
      if (request.signal) request.signal.removeEventListener("abort", onExternalAbort);
    }
  }

  private requireKey(): string {
    try {
      return getProviderKey(this.name);
    } catch (err) {
      const normalized = normalizeAiError(err, this.name);
      this.remember(normalized);
      throw normalized;
    }
  }

  private remember(error: AiError): void {
    this.lastError = { code: error.code, message: error.message, at: Date.now() };
  }

  private recordFailure(error: AiError, isProbe = false): void {
    this.remember(error);
    if (TRIPPING_FAILURES.has(error.code)) this.breaker.recordFailure(isProbe);
    else this.breaker.recordNeutral();
  }

  private retryDelay(attempt: number, retryAfterMs?: number): number {
    if (retryAfterMs !== undefined) return Math.max(0, retryAfterMs);
    return Math.min(2_000, 300 * 2 ** attempt) + Math.floor(Math.random() * 100);
  }

  private timeoutError(): AiError {
    return new AiError(
      this.name,
      "ai_timeout",
      "AI service did not respond in time. Try again shortly.",
      { retryable: true },
    );
  }
}
