import { Mistral } from "@mistralai/mistralai";

export const MISTRAL_MODEL =
  process.env["MISTRAL_MODEL"] ?? "mistral-small-latest";

export type AiErrorCode = "ai_not_configured" | "ai_auth_failed" | "ai_unavailable";

export class AiError extends Error {
  readonly code: AiErrorCode;

  constructor(code: AiErrorCode, message: string) {
    super(message);
    this.name = "AiError";
    this.code = code;
  }
}

type ProviderError = Error & {
  statusCode?: unknown;
  body?: unknown;
};

export function normalizeAiError(err: unknown): AiError {
  const error = err as ProviderError;
  const status = typeof error.statusCode === "number" ? error.statusCode : 0;

  if (!process.env["MISTRAL_API_KEY"] || status === 401 || status === 403) {
    return new AiError("ai_auth_failed", "AI service rejected the API key. Check MISTRAL_API_KEY.");
  }

  if (status === 402) {
    return new AiError("ai_not_configured", "AI account has no billing budget configured.");
  }

  if (status >= 500) {
    return new AiError("ai_unavailable", "AI service is temporarily unavailable. Try again shortly.");
  }

  return new AiError("ai_unavailable", "AI service request failed. Try again shortly.");
}

export function getMistral() {
  const apiKey = process.env["MISTRAL_API_KEY"];
  if (!apiKey) {
    throw new AiError("ai_not_configured", "MISTRAL_API_KEY is not configured.");
  }
  return new Mistral({ apiKey });
}
