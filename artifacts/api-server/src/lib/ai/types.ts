export type AiProviderName = "groq" | "mistral";

export type AiErrorCode =
  | "ai_not_configured"
  | "ai_auth_failed"
  | "ai_rate_limited"
  | "ai_unavailable"
  | "ai_overloaded"
  | "ai_timeout"
  | "ai_aborted";

export type AiCircuitState = "closed" | "open" | "half_open";

export interface AiMessage {
  role: "system" | "user";
  content: string;
}

export interface AiCompletionRequest {
  model: string;
  maxTokens: number;
  messages: AiMessage[];
  temperature?: number;
  signal?: AbortSignal;
}

export interface AiUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface AiCompletionChunk {
  delta: string;
  usage?: AiUsage;
}

export interface AiProviderDefinition {
  readonly name: AiProviderName;
  readonly keyEnv: string;
  readonly model: string;
  readonly baseUrl: string;
  readonly endpoint: string;
}

export interface AiProvider {
  readonly name: AiProviderName;
  readonly model: string;
  streamCompletion(request: AiCompletionRequest): AsyncIterable<AiCompletionChunk>;
}

export interface AiSettings {
  readonly timeoutMs: number;
  readonly idleTimeoutMs: number;
  readonly maxRetries: number;
  readonly maxConcurrency: number;
  readonly maxQueue: number;
  readonly queueTimeoutMs: number;
  readonly requestsPerMinute: number;
  readonly tokensPerMinute: number;
  readonly circuitFailureThreshold: number;
  readonly circuitCooldownMs: number;
  readonly fallbackEnabled: boolean;
}

export interface AiErrorOptions {
  retryAfterMs?: number;
  retryable?: boolean;
  statusCode?: number;
  cause?: unknown;
}

export interface AiRateLimitSnapshot {
  requestsRemaining: number;
  tokensRemaining: number;
  resetAt: number | null;
}

export interface AiCircuitSnapshot {
  state: AiCircuitState;
  failures: number;
  retryAfterMs: number;
}

export interface AiProviderDiagnostics {
  provider: AiProviderName;
  model: string;
  configured: boolean;
  circuit: AiCircuitSnapshot;
  activeRequests: number;
  queuedRequests: number;
  rateLimit: AiRateLimitSnapshot;
  lastError: { code: AiErrorCode; message: string; at: number } | null;
}

export interface AiStatus {
  provider: AiProviderName;
  fallbackEnabled: boolean;
  providers: AiProviderDiagnostics[];
}
