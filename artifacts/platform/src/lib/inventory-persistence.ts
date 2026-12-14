import { apiFetch } from "./api-auth.js";

export type InventoryStructured =
  | { kind: "insight"; card: { id: string; title: string; lens: string; finding: string; action: string; tension: string } }
  | { kind: "style"; card: { id: string; dimension: string; recommendation: string; rationale: string; signals: string[] } }
  | { kind: "frameworks"; ids: string[] };

export interface InventoryFileSnapshot {
  id: string;
  categoryId: string;
  name: string;
  mimeType: string;
  size: number;
  content: string | null;
  status: "processing" | "ready" | "info";
  wordCount: number;
  charCount: number;
  structured?: InventoryStructured;
}

export interface InventoryRow {
  id: string;
  projectId: string;
  sessionId: string | null;
  type: string;
  frameworkId: string | null;
  title: string;
  content: unknown;
  tags: string[];
  createdAt: string;
}

export interface InventoryRecord {
  file: InventoryFileSnapshot;
  row: InventoryRow;
}

const CONTENT_VERSION = 1;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function asStatus(value: unknown): InventoryFileSnapshot["status"] {
  return value === "processing" || value === "ready" || value === "info" ? value : "ready";
}

function parseStructured(value: unknown): InventoryStructured | undefined {
  if (!isRecord(value)) return undefined;

  if (value.kind === "frameworks" && Array.isArray(value.ids)) {
    return { kind: "frameworks", ids: value.ids.filter((id): id is string => typeof id === "string") };
  }

  if (value.kind === "insight" && isRecord(value.card)) {
    const card = value.card;
    if (
      typeof card.id === "string" && typeof card.title === "string" && typeof card.lens === "string" &&
      typeof card.finding === "string" && typeof card.action === "string" && typeof card.tension === "string"
    ) {
      return {
        kind: "insight",
        card: {
          id: card.id, title: card.title, lens: card.lens,
          finding: card.finding, action: card.action, tension: card.tension,
        },
      };
    }
  }

  if (value.kind === "style" && isRecord(value.card)) {
    const card = value.card;
    if (
      typeof card.id === "string" && typeof card.dimension === "string" &&
      typeof card.recommendation === "string" && typeof card.rationale === "string" &&
      Array.isArray(card.signals) && card.signals.every((s) => typeof s === "string")
    ) {
      return {
        kind: "style",
        card: {
          id: card.id, dimension: card.dimension,
          recommendation: card.recommendation, rationale: card.rationale,
          signals: card.signals as string[],
        },
      };
    }
  }

  return undefined;
}

export function inventoryRowToRecord(row: InventoryRow): InventoryRecord | null {
  const content = isRecord(row.content) ? row.content : {};
  const categoryId = asString(content.categoryId, row.type || "inventory");
  const text = typeof content.content === "string" ? content.content : null;
  const structured = parseStructured(content.structured);

  return {
    row,
    file: {
      id: logicalId(row.id),
      categoryId,
      name: row.title,
      mimeType: asString(content.mimeType, "text/plain"),
      size: asNumber(content.size),
      content: text,
      status: asStatus(content.status),
      wordCount: asNumber(content.wordCount),
      charCount: asNumber(content.charCount),
      structured,
    },
  };
}

export function inventoryPayload(file: InventoryFileSnapshot, sessionId: string | null) {
  return {
    type: file.categoryId || "inventory",
    frameworkId: null,
    title: file.name,
    content: {
      version: CONTENT_VERSION,
      categoryId: file.categoryId,
      content: file.content,
      mimeType: file.mimeType,
      size: file.size,
      status: file.status,
      wordCount: file.wordCount,
      charCount: file.charCount,
      structured: file.structured ?? null,
    },
    tags: [file.categoryId],
    sessionId,
  };
}

function storageId(id: string, sessionId: string | null | undefined): string {
  return sessionId ? `${sessionId}:${id}` : id;
}

function logicalId(rowId: string): string {
  const match = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:(.+)$/.exec(rowId);
  return match?.[1] ?? rowId;
}

export async function fetchInventoryRows(sessionId?: string | null): Promise<InventoryRow[]> {
  const query = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : "";
  const response = await apiFetch(`/api/inventory${query}`);
  if (!response.ok) throw new Error(`Inventory load failed: ${response.status}`);
  const rows = await response.json();
  return Array.isArray(rows) ? (rows as InventoryRow[]) : [];
}

export async function putInventoryRow(
  id: string,
  file: InventoryFileSnapshot,
  sessionId: string | null,
): Promise<void> {
  const response = await apiFetch(`/api/inventory/${encodeURIComponent(storageId(id, sessionId))}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(inventoryPayload(file, sessionId)),
  });
  if (!response.ok) throw new Error(`Inventory save failed: ${response.status}`);
}

export async function deleteInventoryRow(id: string, sessionId?: string | null): Promise<void> {
  const query = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : "";
  const response = await apiFetch(`/api/inventory/${encodeURIComponent(storageId(id, sessionId))}${query}`, { method: "DELETE" });
  if (!response.ok) throw new Error(`Inventory delete failed: ${response.status}`);
}
