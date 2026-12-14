import { AiError } from "./errors.js";
import type { AiCompletionChunk, AiProviderName, AiUsage } from "./types.js";

interface Boundary {
  index: number;
  length: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function findBoundary(input: string): Boundary | null {
  const crlf = input.indexOf("\r\n\r\n");
  const lf = input.indexOf("\n\n");
  if (crlf === -1 && lf === -1) return null;
  if (crlf === -1) return { index: lf, length: 2 };
  if (lf === -1) return { index: crlf, length: 4 };
  return crlf <= lf ? { index: crlf, length: 4 } : { index: lf, length: 2 };
}

function extractData(raw: string): string | null {
  const lines = raw.split(/\r?\n/);
  const data: string[] = [];
  for (const line of lines) {
    if (!line.startsWith("data:")) continue;
    let value = line.slice(5);
    if (value.startsWith(" ")) value = value.slice(1);
    data.push(value);
  }
  if (data.length === 0) return null;
  const joined = data.join("\n");
  return joined.trim() ? joined : null;
}

function readNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : undefined;
}

export function extractUsage(raw: unknown): AiUsage | undefined {
  if (!isRecord(raw)) return undefined;
  const promptTokens = readNumber(raw.prompt_tokens);
  const completionTokens = readNumber(raw.completion_tokens);
  const reportedTotal = readNumber(raw.total_tokens);
  const totalTokens =
    reportedTotal ??
    (promptTokens !== undefined && completionTokens !== undefined
      ? promptTokens + completionTokens
      : undefined);

  if (promptTokens === undefined && completionTokens === undefined && totalTokens === undefined) {
    return undefined;
  }

  return { promptTokens, completionTokens, totalTokens };
}

function parseEvent(
  raw: string,
  provider: AiProviderName,
): { done: boolean; chunks: AiCompletionChunk[] } {
  const payload = extractData(raw);
  if (payload === null) return { done: false, chunks: [] };
  if (payload.trim() === "[DONE]") return { done: true, chunks: [] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(payload);
  } catch {
    return { done: false, chunks: [] };
  }

  if (!isRecord(parsed)) return { done: false, chunks: [] };

  if (isRecord(parsed.error)) {
    const message = parsed.error.message;
    if (typeof message === "string" && message.trim()) {
      throw new AiError(provider, "ai_unavailable", "AI service returned an error. Try again shortly.", {
        retryable: true,
      });
    }
  }

  const usage = extractUsage(parsed.usage);
  let delta: string | undefined;
  if (Array.isArray(parsed.choices) && parsed.choices.length > 0) {
    const choice = parsed.choices[0];
    if (isRecord(choice) && isRecord(choice.delta)) {
      const content = choice.delta.content;
      if (typeof content === "string" && content.length > 0) delta = content;
    }
  }

  const chunks: AiCompletionChunk[] = [];
  if (delta !== undefined) chunks.push({ delta });
  else if (usage !== undefined) chunks.push({ delta: "", usage });
  if (delta !== undefined && usage !== undefined) chunks[0] = { delta, usage };

  return { done: false, chunks };
}

export async function* readOpenAiStream(
  body: ReadableStream<Uint8Array>,
  provider: AiProviderName,
): AsyncGenerator<AiCompletionChunk> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let sawDone = false;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let boundary = findBoundary(buffer);
      while (boundary) {
        const raw = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary.length);
        const event = parseEvent(raw, provider);
        for (const chunk of event.chunks) yield chunk;
        if (event.done) {
          sawDone = true;
          return;
        }
        boundary = findBoundary(buffer);
      }
    }

    buffer += decoder.decode();

    let boundary = findBoundary(buffer);
    while (boundary) {
      const raw = buffer.slice(0, boundary.index);
      buffer = buffer.slice(boundary.index + boundary.length);
      const event = parseEvent(raw, provider);
      for (const chunk of event.chunks) yield chunk;
      if (event.done) {
        sawDone = true;
        return;
      }
      boundary = findBoundary(buffer);
    }

    if (buffer.trim()) {
      const event = parseEvent(buffer, provider);
      if (event.done) sawDone = true;
      for (const chunk of event.chunks) yield chunk;
    }

    if (!sawDone) {
      throw new AiError(provider, "ai_unavailable", "AI service stream ended unexpectedly.", {
        retryable: true,
      });
    }
  } finally {
    try {
      await reader.cancel();
    } catch {}
    try {
      reader.releaseLock();
    } catch {}
  }
}
