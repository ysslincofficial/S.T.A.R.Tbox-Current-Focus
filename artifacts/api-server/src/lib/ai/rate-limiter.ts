import { AiError } from "./errors.js";
import { abortReason, sleep } from "./timing.js";
import type { AiProviderName, AiRateLimitSnapshot } from "./types.js";

export interface RateLimitLease {
  commit(actualTokens?: number): void;
}

interface TokenRecord {
  at: number;
  tokens: number;
}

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
  private remoteResetAt: number | null = null;

  constructor(
    private readonly requestsPerMinute: number,
    private readonly tokensPerMinute: number,
    private readonly queueTimeoutMs: number,
    private readonly provider: AiProviderName,
    private readonly windowMs = 60_000,
  ) {}

  async acquire(estimatedTokens: number, signal?: AbortSignal): Promise<RateLimitLease> {
    let releaseMutex: () => void = () => {};
    const previous = this.mutex;
    this.mutex = new Promise<void>((resolve) => {
      releaseMutex = resolve;
    });

    await previous;
    try {
      return await this.reserve(estimatedTokens, signal);
    } finally {
      releaseMutex();
    }
  }

  observeHeaders(headers: Headers): void {
    this.remoteRequestsRemaining = readRemaining(headers.get("x-ratelimit-remaining-requests"));
    this.remoteTokensRemaining = readRemaining(headers.get("x-ratelimit-remaining-tokens"));

    const now = Date.now();
    const resetDurations = [
      parseDurationMs(headers.get("x-ratelimit-reset-requests")),
      parseDurationMs(headers.get("x-ratelimit-reset-tokens")),
      parseRetryAfterMs(headers.get("retry-after")),
    ].filter((value): value is number => value !== undefined);

    this.remoteResetAt =
      resetDurations.length > 0 ? now + Math.min(...resetDurations) : null;
  }

  snapshot(now = Date.now()): AiRateLimitSnapshot {
    this.prune(now);
    const localRequests = Math.max(0, this.requestsPerMinute - this.requestTimes.length);
    const usedTokens = this.tokenRecords.reduce((sum, record) => sum + record.tokens, 0);
    const localTokens = Math.max(0, this.tokensPerMinute - usedTokens);

    return {
      requestsRemaining:
        this.remoteRequestsRemaining === undefined
          ? localRequests
          : Math.min(localRequests, this.remoteRequestsRemaining),
      tokensRemaining:
        this.remoteTokensRemaining === undefined
          ? localTokens
          : Math.min(localTokens, this.remoteTokensRemaining),
      resetAt: this.remoteResetAt,
    };
  }

  private async reserve(estimatedTokens: number, signal?: AbortSignal): Promise<RateLimitLease> {
    const reserved = Math.min(
      Math.max(0, Math.floor(estimatedTokens)),
      this.tokensPerMinute,
    );
    const deadline = this.queueTimeoutMs > 0 ? Date.now() + this.queueTimeoutMs : null;

    while (true) {
      if (signal?.aborted) throw abortReason(signal, this.provider);

      const now = Date.now();
      this.prune(now);
      const waitMs = Math.max(this.requestWaitMs(now), this.tokenWaitMs(now, reserved));

      if (waitMs <= 0) {
        this.requestTimes.push(now);
        const record: TokenRecord = { at: now, tokens: reserved };
        this.tokenRecords.push(record);

        let committed = false;
        return {
          commit(actualTokens?: number): void {
            if (committed) return;
            committed = true;
            if (
              actualTokens !== undefined &&
              Number.isFinite(actualTokens) &&
              actualTokens >= 0
            ) {
              record.tokens = Math.floor(actualTokens);
            }
          },
        };
      }

      if (deadline !== null && now + waitMs > deadline) throw this.rateLimited(waitMs);

      await sleep(waitMs, signal, this.provider);
    }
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

  private rateLimited(retryAfterMs: number): AiError {
    return new AiError(
      this.provider,
      "ai_rate_limited",
      "AI service rate limit reached. Try again shortly.",
      { retryable: true, retryAfterMs: Math.max(1, Math.round(retryAfterMs)) },
    );
  }
}
