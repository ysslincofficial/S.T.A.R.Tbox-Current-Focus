export {
  AI_PROVIDER,
  AiError,
  getAiProvider,
  getAiStatus,
  normalizeAiError,
  type AiProviderName,
  type AiStatus,
} from "./ai-provider.js";

export const MISTRAL_MODEL = process.env["MISTRAL_MODEL"] ?? "mistral-small-latest";
