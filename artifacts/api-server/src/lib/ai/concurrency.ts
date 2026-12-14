import { AiError } from "./errors.js";
import { abortReason } from "./timing.js";
import type { AiProviderName } from "./types.js";

type Timer = ReturnType<typeof setTimeout>;

interface Waiter {
  resolve: () => void;
  reject: (reason: unknown) => void;
  timer: Timer | null;
  signal: AbortSignal | undefined;
  onAbort: (() => void) | null;
  done: boolean;
}

export class ConcurrencyGate {
  private active = 0;
  private readonly waiters: Waiter[] = [];

  constructor(
    private readonly maxActive: number,
    private readonly maxQueue: number,
    private readonly queueTimeoutMs: number,
    private readonly provider: AiProviderName,
  ) {}

  async acquire(signal?: AbortSignal): Promise<void> {
    if (signal?.aborted) throw abortReason(signal, this.provider);

    if (this.active < this.maxActive) {
      this.active++;
      return;
    }

    if (this.waiters.length >= this.maxQueue) throw this.overloaded();

    await new Promise<void>((resolve, reject) => {
      const waiter: Waiter = {
        resolve,
        reject,
        timer: null,
        signal,
        onAbort: null,
        done: false,
      };

      const settle = (action: () => void): void => {
        if (waiter.done) return;
        waiter.done = true;
        const index = this.waiters.indexOf(waiter);
        if (index >= 0) this.waiters.splice(index, 1);
        if (waiter.timer) {
          clearTimeout(waiter.timer);
          waiter.timer = null;
        }
        if (signal && waiter.onAbort) {
          signal.removeEventListener("abort", waiter.onAbort);
          waiter.onAbort = null;
        }
        action();
      };

      if (signal) {
        waiter.onAbort = () => settle(() => reject(abortReason(signal, this.provider)));
        signal.addEventListener("abort", waiter.onAbort, { once: true });
      }

      if (this.queueTimeoutMs > 0) {
        waiter.timer = setTimeout(
          () => settle(() => reject(this.overloaded())),
          this.queueTimeoutMs,
        );
      }

      this.waiters.push(waiter);
    });
  }

  release(): void {
    while (this.waiters.length > 0) {
      const waiter = this.waiters.shift() as Waiter;
      if (waiter.done) continue;

      waiter.done = true;
      if (waiter.timer) {
        clearTimeout(waiter.timer);
        waiter.timer = null;
      }
      if (waiter.signal && waiter.onAbort) {
        waiter.signal.removeEventListener("abort", waiter.onAbort);
        waiter.onAbort = null;
      }
      waiter.resolve();
      return;
    }

    if (this.active > 0) this.active--;
  }

  snapshot(): { active: number; queued: number } {
    return { active: this.active, queued: this.waiters.length };
  }

  private overloaded(): AiError {
    return new AiError(
      this.provider,
      "ai_overloaded",
      "AI service is busy. Try again shortly.",
      { retryable: true, retryAfterMs: 1_000 },
    );
  }
}
