import { AiError } from "./errors.js";
import { abortReason, sleep } from "./timing.js";
import type { AiProviderName, AiRateLimitSnapshot } from "./types.js";

export interface RateLimitLease {
  commit(actualTokens?: number): void;
  release(): void;
}

interface TokenRecord {
  at: number;
  tokens: number;
}

type ReserveResult = { lease: RateLimitLease } | { waitMs: number };

const UNIT_MS: Readonly<Record<string, number>> = {
  ms: 1,
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

export function parseDurationMs(value: string | null | undefined): number | undefined {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return undefined;
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) return Number(trimmed) * 1_000;

  const pattern = /(\d+(?:\.\d+)?)\s*(ms|s|m|h|d)/gi;
  let total = 0;
  let matched = false;
  let match: RegExpExecArray | null = pattern.exec(trimmed);
  while (match) {
    matched = true;
    const amount = Number(match[1]);
    const unit = UNIT_MS[match[2].toLowerCase()] ?? 0;
    total += amount * unit;
    match = pattern.exec(trimmed);
  }

  return matched && Number.isFinite(total) ? Math.max(0, total) : undefined;
}

export function parseRetryAfterMs(value: string | null | undefined): number | undefined {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return undefined;
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) return Math.max(0, Number(trimmed) * 1_000);

  const at = Date.parse(trimmed);
  return Number.isNaN(at) ? undefined : Math.max(0, at - Date.now());
}

function readRemaining(value: string | null): number | undefined {
  if (value === null || !value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : undefined;
}

export class SlidingWindowRateLimiter {
  private readonly requestTimes: number[] = [];
  private readonly tokenRecords: TokenRecord[] = [];
  private mutex: Promise<void> = Promise.resolve();
  private remoteRequestsRemaining: number | undefined;
  private remoteTokensRemaining: number | undefined;
  private remoteRequestsResetAt: number | null = null;
  private remoteTokensResetAt: number | null = null;

  constructor(
    private readonly requestsPerMinute: number,
    private readonly tokensPerMinute: number,
    private readonly queueTimeoutMs: number,
    private readonly provider: AiProviderName,
    private readonly windowMs = 60_000,
  ) {}

  async acquire(estimatedTokens: number, signal?: AbortSignal): Promise<RateLimitLease> {
    const reserved = Math.floor(estimatedTokens);
    if (Number.isFinite(reserved) && reserved > this.tokensPerMinute) {
      throw new AiError(
        this.provider,
        "ai_rate_limited",
        "AI request exceeds the configured token budget.",
        { retryable: false },
      );
    }

    const deadline = this.queueTimeoutMs > 0 ? Date.now() + this.queueTimeoutMs : null;

    while (true) {
      if (signal?.aborted) throw abortReason(signal, this.provider);

      const result = await this.withLock(() => this.tryReserve(Math.max(0, reserved)), signal, deadline);
      if ("lease" in result) return result.lease;

      if (deadline !== null && Date.now() + result.waitMs > deadline) {
        throw this.rateLimited(result.waitMs);
      }

      await sleep(result.waitMs, signal, this.provider);
    }
  }

  observeHeaders(headers: Headers): void {
    const now = Date.now();

    const requestsRemaining = readRemaining(headers.get("x-ratelimit-remaining-requests"));
    if (requestsRemaining !== undefined) {
      this.remoteRequestsRemaining = requestsRemaining;
      const reset =
        parseDurationMs(headers.get("x-ratelimit-reset-requests")) ??
        parseRetryAfterMs(headers.get("retry-after"));
      this.remoteRequestsResetAt = reset !== undefined ? now + reset : null;
    }

    const tokensRemaining = readRemaining(headers.get("x-ratelimit-remaining-tokens"));
    if (tokensRemaining !== undefined) {
      this.remoteTokensRemaining = tokensRemaining;
      const reset =
        parseDurationMs(headers.get("x-ratelimit-reset-tokens")) ??
        parseRetryAfterMs(headers.get("retry-after"));
      this.remoteTokensResetAt = reset !== undefined ? now + reset : null;
    }
  }

  snapshot(now = Date.now()): AiRateLimitSnapshot {
    this.prune(now);
    this.expireRemote(now);
    const localRequests = Math.max(0, this.requestsPerMinute - this.requestTimes.length);
    const usedTokens = this.tokenRecords.reduce((sum, record) => sum + record.tokens, 0);
    const localTokens = Math.max(0, this.tokensPerMinute - usedTokens);

    const resets = [this.remoteRequestsResetAt, this.remoteTokensResetAt].filter(
      (value): value is number => value !== null,
    );

    return {
      requestsRemaining:
        this.remoteRequestsRemaining === undefined
          ? localRequests
          : Math.min(localRequests, this.remoteRequestsRemaining),
      tokensRemaining:
        this.remoteTokensRemaining === undefined
          ? localTokens
          : Math.min(localTokens, this.remoteTokensRemaining),
      resetAt: resets.length > 0 ? Math.min(...resets) : null,
    };
  }

  private async withLock<T>(
    fn: () => T,
    signal: AbortSignal | undefined,
    deadline: number | null,
  ): Promise<T> {
    let releaseMutex: () => void = () => {};
    const previous = this.mutex;
    this.mutex = new Promise<void>((resolve) => {
      releaseMutex = resolve;
    });

    try {
      await this.waitForTurn(previous, signal, deadline);
      return fn();
    } finally {
      releaseMutex();
    }
  }

  private waitForTurn(
    previous: Promise<void>,
    signal: AbortSignal | undefined,
    deadline: number | null,
  ): Promise<void> {
    if (signal?.aborted) return Promise.reject(abortReason(signal, this.provider));

    return new Promise<void>((resolve, reject) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | null = null;
      const cleanup = (): void => {
        if (timer) clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);
      };
      const onAbort = (): void => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(abortReason(signal as AbortSignal, this.provider));
      };
      if (deadline !== null) {
        timer = setTimeout(
          () => {
            if (settled) return;
            settled = true;
            cleanup();
            reject(this.rateLimited(Math.max(1, deadline - Date.now())));
          },
          Math.max(0, deadline - Date.now()),
        );
      }

      signal?.addEventListener("abort", onAbort, { once: true });
      previous.then(() => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve();
      });
    });
  }

  private tryReserve(reserved: number): ReserveResult {
    const now = Date.now();
    this.prune(now);
    this.expireRemote(now);

    const waitMs = Math.max(
      this.requestWaitMs(now),
      this.tokenWaitMs(now, reserved),
      this.remoteRequestWaitMs(now),
      this.remoteTokenWaitMs(now, reserved),
    );
    if (waitMs > 0) return { waitMs };

    this.requestTimes.push(now);
    const record: TokenRecord = { at: now, tokens: reserved };
    this.tokenRecords.push(record);

    if (this.remoteRequestsRemaining !== undefined) {
      this.remoteRequestsRemaining = Math.max(0, this.remoteRequestsRemaining - 1);
    }
    if (this.remoteTokensRemaining !== undefined) {
      this.remoteTokensRemaining = Math.max(0, this.remoteTokensRemaining - reserved);
    }

    let settled = false;
    return {
      lease: {
        commit: (actualTokens?: number): void => {
          if (settled) return;
          settled = true;
          if (
            actualTokens !== undefined &&
            Number.isFinite(actualTokens) &&
            actualTokens >= 0
          ) {
            record.tokens = Math.floor(actualTokens);
          }
        },
        release: (): void => {
          if (settled) return;
          settled = true;
          record.tokens = 0;
          const index = this.requestTimes.indexOf(now);
          if (index >= 0) this.requestTimes.splice(index, 1);
        },
      },
    };
  }

  private prune(now: number): void {
    const cutoff = now - this.windowMs;
    while (this.requestTimes.length > 0 && (this.requestTimes[0] as number) <= cutoff) {
      this.requestTimes.shift();
    }
    while (this.tokenRecords.length > 0 && (this.tokenRecords[0] as TokenRecord).at <= cutoff) {
      this.tokenRecords.shift();
    }
  }

  private expireRemote(now: number): void {
    if (this.remoteRequestsResetAt !== null && now >= this.remoteRequestsResetAt) {
      this.remoteRequestsRemaining = undefined;
      this.remoteRequestsResetAt = null;
    }
    if (this.remoteTokensResetAt !== null && now >= this.remoteTokensResetAt) {
      this.remoteTokensRemaining = undefined;
      this.remoteTokensResetAt = null;
    }
  }

  private requestWaitMs(now: number): number {
    if (this.requestTimes.length + 1 <= this.requestsPerMinute) return 0;
    const index = this.requestTimes.length - this.requestsPerMinute;
    const at = this.requestTimes[index];
    return at === undefined ? 0 : Math.max(0, at + this.windowMs - now);
  }

  private tokenWaitMs(now: number, reserved: number): number {
    if (reserved <= 0) return 0;
    let remaining = this.tokenRecords.reduce((sum, record) => sum + record.tokens, 0);
    if (remaining + reserved <= this.tokensPerMinute) return 0;

    for (const record of this.tokenRecords) {
      remaining -= record.tokens;
      if (remaining + reserved <= this.tokensPerMinute) {
        return Math.max(0, record.at + this.windowMs - now);
      }
    }

    return 0;
  }

  private remoteRequestWaitMs(now: number): number {
    if (this.remoteRequestsRemaining !== 0) return 0;
    if (this.remoteRequestsResetAt === null) return 0;
    return Math.max(0, this.remoteRequestsResetAt - now);
  }

  private remoteTokenWaitMs(now: number, reserved: number): number {
    if (reserved <= 0) return 0;
    if (this.remoteTokensRemaining === undefined || this.remoteTokensRemaining >= reserved) return 0;
    if (this.remoteTokensResetAt === null) return 0;
    return Math.max(0, this.remoteTokensResetAt - now);
  }

  private rateLimited(retryAfterMs: number): AiError {
    return new AiError(
      this.provider,
      "ai_rate_limited",
      "AI service rate limit reached. Try again shortly.",
      { retryable: true, retryAfterMs: Math.max(1, Math.round(retryAfterMs)) },
    );
  }
}
