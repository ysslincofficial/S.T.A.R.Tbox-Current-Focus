import type { AiErrorCode, AiErrorOptions, AiProviderName } from "./types.js";

const KEY_ENV: Record<AiProviderName, string> = {
  groq: "GROQ_API_KEY",
  mistral: "MISTRAL_API_KEY",
};

const RETRYABLE_BY_DEFAULT: ReadonlySet<AiErrorCode> = new Set([
  "ai_rate_limited",
  "ai_unavailable",
  "ai_overloaded",
  "ai_timeout",
]);

export class AiError extends Error {
  readonly code: AiErrorCode;
  readonly provider: AiProviderName;
  readonly retryAfterMs?: number;
  readonly retryable: boolean;
  readonly statusCode?: number;
  override readonly cause?: unknown;

  constructor(
    provider: AiProviderName,
    code: AiErrorCode,
    message: string,
    options: AiErrorOptions = {},
  ) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "AiError";
    this.provider = provider;
    this.code = code;
    this.retryAfterMs = options.retryAfterMs;
    this.retryable = options.retryable ?? RETRYABLE_BY_DEFAULT.has(code);
    this.statusCode = options.statusCode;
    if (options.cause !== undefined) this.cause = options.cause;
  }
}

function readRetryAfter(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.round(value)
    : undefined;
}

export function normalizeAiError(err: unknown, provider: AiProviderName = "groq"): AiError {
  if (err instanceof AiError) return err;

  const error = err as Error & {
    statusCode?: unknown;
    status?: unknown;
    retryAfterMs?: unknown;
  };
  const status =
    typeof error?.statusCode === "number"
      ? error.statusCode
      : typeof error?.status === "number"
        ? error.status
        : 0;
  const retryAfterMs = readRetryAfter(error?.retryAfterMs);

  if (error?.name === "AbortError" || error?.name === "TimeoutError") {
    return new AiError(provider, "ai_aborted", "AI request was aborted.", {
      retryable: false,
      cause: err,
    });
  }
  if (status === 401 || status === 403) {
    return new AiError(
      provider,
      "ai_auth_failed",
      `AI service rejected the API key. Check ${KEY_ENV[provider]}.`,
      { retryable: false, statusCode: status, cause: err },
    );
  }
  if (status === 402) {
    return new AiError(provider, "ai_not_configured", "AI account has no billing budget configured.", {
      retryable: false,
      statusCode: status,
      cause: err,
    });
  }
  if (status === 429) {
    return new AiError(
      provider,
      "ai_rate_limited",
      "AI service rate limit reached. Try again shortly.",
      { retryable: true, statusCode: status, retryAfterMs, cause: err },
    );
  }
  if (status >= 500) {
    return new AiError(
      provider,
      "ai_unavailable",
      "AI service is temporarily unavailable. Try again shortly.",
      { retryable: true, statusCode: status, retryAfterMs, cause: err },
    );
  }
  if (status > 0) {
    return new AiError(provider, "ai_unavailable", "AI service request failed. Try again shortly.", {
      retryable: false,
      statusCode: status,
      cause: err,
    });
  }
  return new AiError(
    provider,
    "ai_unavailable",
    "AI service request failed. Try again shortly.",
    { retryable: true, cause: err },
  );
}
