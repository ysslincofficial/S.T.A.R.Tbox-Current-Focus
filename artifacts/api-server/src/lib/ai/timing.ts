import { AiError } from "./errors.js";
import type { AiProviderName } from "./types.js";

export function abortError(provider: AiProviderName): AiError {
  return new AiError(provider, "ai_aborted", "AI request was aborted.", { retryable: false });
}

export function abortReason(signal: AbortSignal, provider: AiProviderName): unknown {
  return signal.reason === undefined ? abortError(provider) : signal.reason;
}

export function sleep(ms: number, signal: AbortSignal | undefined, provider: AiProviderName): Promise<void> {
  if (ms <= 0) {
    if (signal?.aborted) return Promise.reject(abortReason(signal, provider));
    return Promise.resolve();
  }

  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortReason(signal, provider));
      return;
    }

    const cleanup = (): void => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    };
    const onAbort = (): void => {
      cleanup();
      reject(abortReason(signal as AbortSignal, provider));
    };
    const timer = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
