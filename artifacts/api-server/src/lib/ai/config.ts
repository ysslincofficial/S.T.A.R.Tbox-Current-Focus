import { AiError } from "./errors.js";
import type { AiProviderDefinition, AiProviderName, AiSettings } from "./types.js";

const env = (name: string): string => process.env[name]?.trim() ?? "";

function readInt(name: string, fallback: number, min: number, max: number): number {
  const raw = env(name);
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(parsed)));
}

function readBool(name: string, fallback: boolean): boolean {
  const raw = env(name).toLowerCase();
  if (!raw) return fallback;
  return raw === "1" || raw === "true" || raw === "yes" || raw === "on";
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

const providerName = env("AI_PROVIDER").toLowerCase();

export const AI_PROVIDER: AiProviderName = providerName === "mistral" ? "mistral" : "groq";

const GROQ_BASE_URL = stripTrailingSlash(
  env("GROQ_BASE_URL") || "https://api.groq.com/openai/v1",
);
const MISTRAL_BASE_URL = stripTrailingSlash(
  env("MISTRAL_BASE_URL") || "https://api.mistral.ai/v1",
);

export const PROVIDER_DEFINITIONS: Readonly<Record<AiProviderName, AiProviderDefinition>> = {
  groq: {
    name: "groq",
    keyEnv: "GROQ_API_KEY",
    model: env("GROQ_MODEL") || "openai/gpt-oss-120b",
    baseUrl: GROQ_BASE_URL,
    endpoint: `${GROQ_BASE_URL}/chat/completions`,
  },
  mistral: {
    name: "mistral",
    keyEnv: "MISTRAL_API_KEY",
    model: env("MISTRAL_MODEL") || "mistral-small-latest",
    baseUrl: MISTRAL_BASE_URL,
    endpoint: `${MISTRAL_BASE_URL}/chat/completions`,
  },
};

export const AI_SETTINGS: AiSettings = {
  timeoutMs: readInt("AI_TIMEOUT_MS", 60_000, 5_000, 600_000),
  idleTimeoutMs: readInt("AI_IDLE_TIMEOUT_MS", 30_000, 1_000, 300_000),
  maxRetries: readInt("AI_MAX_RETRIES", 2, 0, 5),
  maxConcurrency: readInt("AI_MAX_CONCURRENCY", 2, 1, 16),
  maxQueue: readInt("AI_MAX_QUEUE", 8, 0, 128),
  queueTimeoutMs: readInt("AI_QUEUE_TIMEOUT_MS", 15_000, 0, 120_000),
  requestsPerMinute: readInt("AI_RPM", 30, 1, 10_000),
  tokensPerMinute: readInt("AI_TPM", 8_000, 1, 10_000_000),
  circuitFailureThreshold: readInt("AI_CIRCUIT_FAILURE_THRESHOLD", 5, 1, 100),
  circuitCooldownMs: readInt("AI_CIRCUIT_COOLDOWN_MS", 30_000, 1_000, 600_000),
  fallbackEnabled: readBool("AI_FALLBACK_ENABLED", false),
};

export function getProviderConfig(provider: AiProviderName): AiProviderDefinition {
  return PROVIDER_DEFINITIONS[provider];
}

export function isProviderConfigured(provider: AiProviderName): boolean {
  return env(PROVIDER_DEFINITIONS[provider].keyEnv).length > 0;
}

export function getProviderKey(provider: AiProviderName): string {
  const definition = PROVIDER_DEFINITIONS[provider];
  const key = env(definition.keyEnv);
  if (!key) {
    throw new AiError(
      provider,
      "ai_not_configured",
      `${definition.keyEnv} is not configured`,
      { retryable: false },
    );
  }
  return key;
}
