import {
  AI_PROVIDER,
  AI_SETTINGS,
  isProviderConfigured,
  PROVIDER_DEFINITIONS,
} from "./config.js";
import { normalizeAiError } from "./errors.js";
import { OpenAiCompatibleProvider } from "./openai-compatible.js";
import type {
  AiCompletionChunk,
  AiCompletionRequest,
  AiErrorCode,
  AiProvider,
  AiProviderName,
  AiStatus,
} from "./types.js";

const FALLBACK_CODES: ReadonlySet<AiErrorCode> = new Set([
  "ai_rate_limited",
  "ai_unavailable",
  "ai_overloaded",
  "ai_timeout",
]);

function alternateProvider(provider: AiProviderName): AiProviderName {
  return provider === "groq" ? "mistral" : "groq";
}

export class AiProviderChain implements AiProvider {
  readonly name: AiProviderName;
  readonly model: string;
  readonly primary: OpenAiCompatibleProvider;
  readonly fallback?: OpenAiCompatibleProvider;

  constructor(primary: OpenAiCompatibleProvider, fallback?: OpenAiCompatibleProvider) {
    this.primary = primary;
    this.fallback = fallback;
    this.name = primary.name;
    this.model = primary.model;
  }

  async *streamCompletion(request: AiCompletionRequest): AsyncGenerator<AiCompletionChunk> {
    let emitted = false;
    try {
      for await (const chunk of this.primary.streamCompletion(request)) {
        emitted = true;
        yield chunk;
      }
      return;
    } catch (err) {
      const normalized = normalizeAiError(err, this.primary.name);
      if (emitted || !this.fallback || !FALLBACK_CODES.has(normalized.code)) throw normalized;

      yield* this.fallback.streamCompletion({ ...request, model: this.fallback.model });
    }
  }

  status(): AiStatus {
    return {
      provider: this.name,
      fallbackEnabled: this.fallback !== undefined,
      providers: [
        this.primary.diagnostics(),
        ...(this.fallback ? [this.fallback.diagnostics()] : []),
      ],
    };
  }
}

let cachedProvider: AiProviderChain | null = null;

export function getAiProvider(): AiProviderChain {
  if (cachedProvider) return cachedProvider;

  const primary = new OpenAiCompatibleProvider(AI_PROVIDER);
  const fallbackName = alternateProvider(AI_PROVIDER);
  const fallback =
    AI_SETTINGS.fallbackEnabled && isProviderConfigured(fallbackName)
      ? new OpenAiCompatibleProvider(fallbackName)
      : undefined;

  cachedProvider = new AiProviderChain(primary, fallback);
  return cachedProvider;
}

export function getAiStatus(): AiStatus {
  return getAiProvider().status();
}

export { AI_PROVIDER, AI_SETTINGS, isProviderConfigured, PROVIDER_DEFINITIONS };
export { AiError, normalizeAiError } from "./errors.js";
export { abortError, abortReason, sleep } from "./timing.js";
export { ConcurrencyGate } from "./concurrency.js";
export { CircuitBreaker } from "./circuit-breaker.js";
export { OpenAiCompatibleProvider } from "./openai-compatible.js";
export {
  parseDurationMs,
  parseRetryAfterMs,
  SlidingWindowRateLimiter,
} from "./rate-limiter.js";
export type { RateLimitLease } from "./rate-limiter.js";
export { readOpenAiStream, extractUsage } from "./sse.js";
export * from "./types.js";
