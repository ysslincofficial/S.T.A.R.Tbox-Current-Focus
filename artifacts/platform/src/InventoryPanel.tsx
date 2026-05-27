import { useState, useCallback, useEffect, useRef } from "react";
import {
  ChevronDown, ChevronRight, X, ShoppingBag,
  FileText, Image, Film, Music, File,
} from "lucide-react";
import { useWorkspace, type IngestedFile } from "./WorkspaceContext";

// ── Exports consumed by App.tsx ──────────────────────────────────────────────

export interface InventoryOption {
  id: string;
  label: string;
  description: string;
}

export const INVENTORY_OPTIONS: InventoryOption[] = [
  { id: "inventory", label: "Inventory", description: "Everything you own — add items or bring in files from Brainstorm." },
];

export type SortMode = "alpha" | "date" | "type";

// ── Types ─────────────────────────────────────────────────────────────────────

type ItemType = "document" | "image" | "video" | "audio" | "product" | "file" | "note" | "link" | "other";

interface AnyItem {
  id: string;
  name: string;
  type: ItemType;
  addedAt: number;
  tags: string;
  source: "manual" | "brainstorm" | "marketplace";
  file?: IngestedFile;
}

const TYPE_ICONS: Record<ItemType, string> = {
  document: "📄", image: "🖼️", video: "🎬", audio: "🎵",
  product: "📦", file: "🗂️", note: "📝", link: "🔗", other: "⚙️",
};


const TYPE_ORDER: Record<ItemType, number> = {
  document: 0, image: 1, video: 2, audio: 3, product: 4,
  file: 5, note: 6, link: 7, other: 8,
};

function sortItems(items: AnyItem[], mode: SortMode): AnyItem[] {
  const copy = [...items];
  if (mode === "alpha") return copy.sort((a, b) => a.name.localeCompare(b.name));
  if (mode === "date")  return copy.sort((a, b) => b.addedAt - a.addedAt);
  if (mode === "type")  return copy.sort((a, b) => TYPE_ORDER[a.type] - TYPE_ORDER[b.type] || a.name.localeCompare(b.name));
  return copy;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function mimeToItemType(mimeType: string): ItemType {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  if (mimeType === "application/pdf" || mimeType.includes("word") || mimeType.includes("document")) return "document";
  if (mimeType.startsWith("text/")) return "document";
  return "file";
}

function fileTypeIcon(mimeType: string): React.ReactNode {
  if (mimeType.startsWith("image/")) return <Image size={11} className="text-purple-400 shrink-0" />;
  if (mimeType.startsWith("video/")) return <Film   size={11} className="text-blue-400 shrink-0"   />;
  if (mimeType.startsWith("audio/")) return <Music  size={11} className="text-pink-400 shrink-0"   />;
  if (mimeType.startsWith("text/") || mimeType.includes("document") || mimeType === "application/pdf")
    return <FileText size={11} className="text-gray-400 shrink-0" />;
  return <File size={11} className="text-gray-400 shrink-0" />;
}

// ── Snippet extractor for search results ──────────────────────────────────────

function getMatchSnippet(content: string, query: string): string | null {
  if (!query.trim() || !content) return null;
  const lc = content.toLowerCase();
  const idx = lc.indexOf(query.toLowerCase().trim());
  if (idx === -1) return null;
  const start = Math.max(0, idx - 60);
  const end = Math.min(content.length, idx + query.length + 120);
  const snippet = content.slice(start, end).replace(/\s+/g, " ").trim();
  return (start > 0 ? "…" : "") + snippet + (end < content.length ? "…" : "");
}

function HighlightedSnippet({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <span>{text}</span>;
  const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase().trim()
          ? <mark key={i} className="bg-yellow-200 text-yellow-900 rounded px-0.5">{part}</mark>
          : <span key={i}>{part}</span>
      )}
    </>
  );
}

// ── Individual item accordion card ────────────────────────────────────────────

function InventoryItemCard({
  item, isExpanded, onToggle, onRemove, searchQuery,
}: {
  item: AnyItem;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  searchQuery?: string;
}) {
  const date = new Date(item.addedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const snippet = searchQuery ? getMatchSnippet(item.file?.content ?? "", searchQuery) : null;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      {/* Header row */}
      <div className="flex items-center px-3 py-2">
        <button
          onClick={onToggle}
          className="flex items-center gap-1.5 flex-1 text-left min-w-0"
        >
          {isExpanded
            ? <ChevronDown  size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}

          {item.source === "brainstorm" && item.file
            ? fileTypeIcon(item.file.mimeType)
            : <span className="text-[11px] shrink-0">{TYPE_ICONS[item.type]}</span>}

          <span className="text-xs font-semibold text-gray-800 truncate">{item.name}</span>

          <span className="ml-1.5 text-[9px] px-1.5 py-0.5 bg-gray-100 text-gray-400 rounded shrink-0">
            {item.type}
          </span>

          {item.source === "marketplace" && (
            <span className="ml-1 text-[9px] px-1.5 py-0.5 bg-[#f0f8e8] text-[#6aaa1e] rounded shrink-0 flex items-center gap-0.5">
              <ShoppingBag size={8} /> deal
            </span>
          )}

          {item.file?.categoryId === "matched" && (
            <span className="ml-1 text-[9px] px-1.5 py-0.5 bg-[#eef2ff] text-[#6366f1] rounded shrink-0">
              matched
            </span>
          )}

          <span className="ml-auto text-[9px] text-gray-300 shrink-0 pl-2">{date}</span>
        </button>

        <button
          onClick={onRemove}
          className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0"
        >
          <X size={12} />
        </button>
      </div>

      {/* Inline snippet — shown when searching and not expanded */}
      {!isExpanded && snippet && (
        <div className="px-3 pb-2 -mt-0.5">
          <p className="text-[10px] text-gray-500 leading-relaxed line-clamp-2">
            <HighlightedSnippet text={snippet} query={searchQuery!} />
          </p>
        </div>
      )}

      {/* Expanded body */}
      {isExpanded && (
        <div className="border-t border-gray-100 px-3 py-2.5 bg-gray-50 space-y-2">
          {/* Meta row: size / word count */}
          {item.tags && (
            <p className="text-[10px] text-gray-400 font-medium">{item.tags}</p>
          )}

          {/* File-backed items: image / video / audio / text */}
          {item.file && (
            <>
              {item.file.blobUrl && item.file.mimeType.startsWith("video/") && (
                <video controls src={item.file.blobUrl} className="w-full rounded bg-black max-h-48 mt-1" />
              )}
              {item.file.blobUrl && item.file.mimeType.startsWith("audio/") && (
                <audio controls src={item.file.blobUrl} className="w-full mt-1" />
              )}
              {item.file.dataUrl && item.file.mimeType.startsWith("image/") && (
                <img
                  src={item.file.dataUrl}
                  alt={item.file.name}
                  className="w-full rounded object-contain max-h-48 bg-white border border-gray-100 mt-1"
                />
              )}
              {item.file.content && (
                <div className="max-h-52 overflow-auto border border-gray-200 rounded bg-white mt-1">
                  <pre className="p-2.5 text-[10px] text-gray-700 whitespace-pre-wrap break-words leading-relaxed font-mono">
                    {item.file.content.slice(0, 2000)}{item.file.content.length > 2000 ? "\n\n… content truncated" : ""}
                  </pre>
                </div>
              )}
              {!item.file.blobUrl && !item.file.dataUrl && !item.file.content && (
                <p className="text-[10px] text-gray-400 italic">No preview available for this file type.</p>
              )}
            </>
          )}

          {/* Marketplace items */}
          {item.source === "marketplace" && !item.file && (
            <div className="border border-gray-200 rounded bg-white px-2.5 py-2 mt-1">
              <p className="text-[10px] text-gray-700 leading-relaxed">{item.name}</p>
              {item.tags && <p className="text-[9px] text-gray-400 mt-1">{item.tags}</p>}
            </div>
          )}

          {/* Manual items with no content */}
          {item.source === "manual" && !item.file && !item.tags && (
            <p className="text-[10px] text-gray-400 italic">No additional details.</p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main exported content component ───────────────────────────────────────────

export function InventoryContent({ sort, searchQuery = "" }: { sort: SortMode; searchQuery?: string }) {
  const { inventoryFiles, removeFromInventory, integrationTexts, setIntegrationText } = useWorkspace();

  const [marketplaceItems, setMarketplaceItems] = useState<AnyItem[]>([]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const parsedMarketplaceRef = useRef(false);

  // Parse marketplace won-deals once
  const marketplaceText = integrationTexts["marketplace-won"] || "";
  useEffect(() => {
    if (!marketplaceText.trim() || parsedMarketplaceRef.current) return;
    parsedMarketplaceRef.current = true;
    const lines = marketplaceText.split("\n").filter((l) => l.trim() && !l.startsWith("Won Deals:"));
    setMarketplaceItems(
      lines.slice(0, 20).map((line) => ({
        id: `mp-${crypto.randomUUID()}`,
        name: line.trim(),
        type: "product" as ItemType,
        addedAt: Date.now(),
        tags: "from marketplace",
        source: "marketplace" as const,
      }))
    );
  }, [marketplaceText]);

  // Lift brainstorm files into the unified item shape
  const brainstormItems: AnyItem[] = inventoryFiles.map((f) => ({
    id: `bs-${f.id}`,
    name: f.name,
    type: mimeToItemType(f.mimeType),
    addedAt: Date.now(),
    tags: [formatSize(f.size), f.wordCount > 0 ? `${f.wordCount.toLocaleString()} words` : ""].filter(Boolean).join(" · "),
    source: "brainstorm" as const,
    file: f,
  }));

  // Keep workspace context text in sync
  const allItems = [...brainstormItems, ...marketplaceItems];
  useEffect(() => {
    if (!allItems.length) { setIntegrationText("inventory-all", ""); return; }
    const text = allItems.map((i) => `${i.name} [${i.type}]${i.tags ? ` — ${i.tags}` : ""}`).join("\n");
    setIntegrationText("inventory-all", `Inventory:\n${text}`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allItems.length, setIntegrationText]);

  const sorted = sortItems(allItems, sort);

  const filtered = searchQuery.trim()
    ? sorted.filter((item) => {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.tags.toLowerCase().includes(q) ||
          (item.file?.content ?? "").toLowerCase().includes(q)
        );
      })
    : sorted;

  const removeItem = useCallback((item: AnyItem) => {
    if (item.source === "brainstorm") {
      removeFromInventory(item.id.replace(/^bs-/, ""));
    } else {
      setMarketplaceItems((prev) => prev.filter((i) => i.id !== item.id));
    }
    setExpandedIds((prev) => { const next = new Set(prev); next.delete(item.id); return next; });
  }, [removeFromInventory]);

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  return (
    <div className={filtered.length === 0 ? "h-full flex flex-col" : "p-3"}>
      {filtered.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          {searchQuery.trim() ? (
            <>
              <p className="text-sm font-bold text-black mb-1.5">No results</p>
              <p className="text-[11px] text-gray-400 leading-relaxed max-w-[220px]">
                No items match "<span className="font-medium text-gray-600">{searchQuery}</span>" — try a different term.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-black mb-1.5">Inventory</p>
              <p className="text-[11px] text-black leading-relaxed max-w-[220px]">
                Everything from your workspace — files, notes, insights, and frameworks — collected here as individual cards you can browse and expand.
              </p>
            </>
          )}
        </div>
      ) : (
        filtered.map((item) => (
          <InventoryItemCard
            key={item.id}
            item={item}
            isExpanded={expandedIds.has(item.id)}
            onToggle={() => toggleExpand(item.id)}
            onRemove={() => removeItem(item)}
            searchQuery={searchQuery}
          />
        ))
      )}
    </div>
  );
}

// ── Kept for backward-compat (used by RecommendationsPanel / Synthesize) ──────

export function useInventoryOrgSuggest(autoIntegrate: boolean) {
  const { fullText, insightCards, integrationTexts, setInventorySortMode, setIntegrationText } = useWorkspace();
  const [loading, setLoading] = useState(false);
  const [recommendation, setRecommendation] = useState<{ mode: SortMode; reasoning: string } | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const generate = useCallback(() => {
    if (!fullText.trim()) return;
    setLoading(true);

    const datePatterns = /\b(january|february|march|april|may|june|july|august|september|october|november|december|\d{4}|q[1-4]|phase \d|timeline|schedule|roadmap|deadline|milestone)\b/gi;
    const dateMatches = (fullText.match(datePatterns) || []).length;

    const inventoryText = Object.entries(integrationTexts)
      .filter(([key]) => key.startsWith("inventory"))
      .map(([, v]) => v)
      .join("\n");
    const typeMatches = inventoryText.match(/\[(document|image|video|audio|product|file|note|link|other)\]/g) || [];
    const uniqueTypes = new Set(typeMatches.map((t) => t.slice(1, -1))).size;
    const lensCount = new Set(insightCards.map((c) => c.lens)).size;

    let mode: SortMode;
    let reasoning: string;

    if (uniqueTypes >= 3) {
      mode = "type";
      reasoning = `Your inventory contains ${uniqueTypes} different file types — grouping by type makes it easier to find what you need.`;
    } else if (dateMatches >= 4) {
      mode = "date";
      reasoning = `Your workspace references timelines and phases ${dateMatches} times — chronological sorting tracks your progression.`;
    } else if (lensCount > 2) {
      mode = "alpha";
      reasoning = `With ${lensCount} analytical lenses across your insights, alphabetical sorting provides a consistent reference point.`;
    } else {
      mode = "alpha";
      reasoning = "Alphabetical sorting gives quick, predictable access — ideal when you know what you're looking for.";
    }

    setRecommendation({ mode, reasoning });
    setIntegrationText("inventory-org", `Organisational recommendation: ${reasoning}`);
    setLoading(false);
  }, [fullText, insightCards, integrationTexts, setIntegrationText]);

  useEffect(() => {
    if (!autoIntegrate || !fullText.trim()) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(generate, 1500);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [autoIntegrate, fullText, generate]);

  const apply = useCallback(() => {
    if (recommendation) setInventorySortMode(recommendation.mode);
  }, [recommendation, setInventorySortMode]);

  return { loading, recommendation, generate, apply };
}
