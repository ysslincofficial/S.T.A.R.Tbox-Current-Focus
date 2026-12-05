import { Mistral } from "@mistralai/mistralai";

// Model defaults to a free-tier-available model. Override via MISTRAL_MODEL
// (e.g. mistral-medium-latest or mistral-large-latest on paid tiers).
export const MISTRAL_MODEL =
  process.env["MISTRAL_MODEL"] ?? "mistral-small-latest";

export function getMistral() {
  return new Mistral({ apiKey: process.env["MISTRAL_API_KEY"] });
}
