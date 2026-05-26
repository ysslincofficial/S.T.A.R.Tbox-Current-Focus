import { useState, useCallback, useEffect, useRef } from "react";
import {
  ChevronDown, ChevronRight, X, Plus, Package, ShoppingBag,
  ArrowUpDown, CalendarDays, FileType2, Brain,
  FileText, Image, Film, Music, File,
} from "lucide-react";
import { useWorkspace, type IngestedFile } from "./WorkspaceContext";

export interface InventoryOption {
  id: string;
  label: string;
  description: string;
}

export const INVENTORY_OPTIONS: InventoryOption[] = [
  { id: "all-items",         label: "All Items",         description: "Your complete inventory — add anything and sort by name, date, or type." },
  { id: "brainstorm-files",  label: "Brainstorm Files",  description: "Files sent directly from the Brainstorm panel — documents, images, video, audio, data." },
  { id: "marketplace-items", label: "Marketplace Items", description: "Won deals from your Negotiate activity, catalogued as inventory." },
];

type ItemType = "document" | "image" | "video" | "audio" | "product" | "file" | "note" | "link" | "other";
export type SortMode = "alpha" | "date" | "type";

const ITEM_TYPES: { id: ItemType; label: string; icon: string }[] = [
  { id: "document", label: "Document", icon: "📄" },
  { id: "image",    label: "Image",    icon: "🖼️" },
  { id: "video",    label: "Video",    icon: "🎬" },
  { id: "audio",    label: "Audio",    icon: "🎵" },
  { id: "product",  label: "Product",  icon: "📦" },
  { id: "file",     label: "File",     icon: "🗂️" },
  { id: "note",     label: "Note",     icon: "📝" },
  { id: "link",     label: "Link",     icon: "🔗" },
  { id: "other",    label: "Other",    icon: "⚙️" },
];

export interface InventoryItem {
  id: string;
  name: string;
  type: ItemType;
  addedAt: number;
  tags: string;
}

const TYPE_ORDER: Record<ItemType, number> = {
  document: 0, image: 1, video: 2, audio: 3, product: 4,
  file: 5, note: 6, link: 7, other: 8,
};

function sortItems(items: InventoryItem[], mode: SortMode): InventoryItem[] {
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

function SortBar({ active, onChange }: { active: SortMode; onChange: (m: SortMode) => void }) {
  const opts: { id: SortMode; label: string; icon: React.ReactNode }[] = [
    { id: "alpha", label: "A–Z",  icon: <ArrowUpDown size={9} /> },
    { id: "date",  label: "Date", icon: <CalendarDays size={9} /> },
    { id: "type",  label: "Type", icon: <FileType2 size={9} /> },
  ];
  return (
    <div className="flex gap-1 mb-3">
      {opts.map((o) => (
        <button key={o.id} onClick={() => onChange(o.id)}
          className="flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded border transition-all"
          style={{
            backgroundColor: active === o.id ? "#f0f8e8" : "#f8fafc",
            borderColor: active === o.id ? "#8dc63f" : "#e2e8f0",
            color: active === o.id ? "#4a8a10" : "#9ca3af",
          }}>
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  );
}

function ItemRow({ item, onRemove }: { item: InventoryItem; onRemove: () => void }) {
  const typeInfo = ITEM_TYPES.find((t) => t.id === item.type)!;
  const date = new Date(item.addedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return (
    <div className="flex items-center gap-2 py-1.5 border-b border-gray-50 last:border-0 group">
      <span className="text-[11px] shrink-0">{typeInfo.icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-medium text-gray-800 truncate">{item.name}</p>
        {item.tags && <p className="text-[9px] text-gray-400 truncate">{item.tags}</p>}
      </div>
      <span className="text-[9px] text-gray-300 shrink-0">{date}</span>
      <button onClick={onRemove} className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-gray-500 shrink-0 transition-all">
        <X size={10} />
      </button>
    </div>
  );
}

function AddItemForm({ onAdd }: { onAdd: (item: Omit<InventoryItem, "id" | "addedAt">) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<ItemType>("file");
  const [tags, setTags] = useState("");

  const submit = () => {
    if (!name.trim()) return;
    onAdd({ name: name.trim(), type, tags });
    setName(""); setTags(""); setOpen(false);
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded-md transition-colors mb-3">
        <Plus size={11} /> Add Item
      </button>
    );
  }

  return (
    <div className="border border-gray-200 rounded-lg p-3 space-y-2 bg-gray-50 mb-3">
      <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="Item name…"
        className="w-full text-[11px] border border-gray-200 rounded px-2 py-1.5 outline-none focus:border-[#8dc63f] bg-white" />
      <div className="flex gap-1.5">
        <select value={type} onChange={(e) => setType(e.target.value as ItemType)}
          className="flex-1 text-[10px] border border-gray-200 rounded px-1.5 py-1 outline-none focus:border-[#8dc63f] bg-white">
          {ITEM_TYPES.map((t) => <option key={t.id} value={t.id}>{t.icon} {t.label}</option>)}
        </select>
        <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags (optional)…"
          className="flex-1 text-[11px] border border-gray-200 rounded px-2 py-1 outline-none focus:border-[#8dc63f] bg-white" />
      </div>
      <div className="flex gap-1.5">
        <button onClick={submit} className="px-3 py-1 text-[11px] font-medium bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded transition-colors">Add</button>
        <button onClick={() => setOpen(false)} className="px-3 py-1 text-[11px] text-gray-500 hover:text-gray-700 transition-colors">Cancel</button>
      </div>
    </div>
  );
}

function AllItemsCard({
  isExpanded, onToggle, onRemove, autoIntegrate, sortOverride,
}: {
  isExpanded: boolean; onToggle: () => void; onRemove: () => void; autoIntegrate: boolean; sortOverride?: SortMode;
}) {
  const { setIntegrationText, inventorySortMode } = useWorkspace();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [localSort, setLocalSort] = useState<SortMode>("alpha");

  const effectiveSort: SortMode = sortOverride ?? (autoIntegrate && inventorySortMode ? inventorySortMode : localSort);

  const syncToWorkspace = useCallback((list: InventoryItem[]) => {
    if (!list.length) { setIntegrationText("inventory-all", ""); return; }
    const text = list.map((i) => `${i.name} [${i.type}]${i.tags ? ` — ${i.tags}` : ""}`).join("\n");
    setIntegrationText("inventory-all", `Inventory Items\n${text}`);
  }, [setIntegrationText]);

  const addItem = useCallback((item: Omit<InventoryItem, "id" | "addedAt">) => {
    setItems((prev) => {
      const next = [...prev, { ...item, id: crypto.randomUUID(), addedAt: Date.now() }];
      syncToWorkspace(next);
      return next;
    });
  }, [syncToWorkspace]);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => { const next = prev.filter((i) => i.id !== id); syncToWorkspace(next); return next; });
  }, [syncToWorkspace]);

  const sorted = sortItems(items, effectiveSort);
  const sortLabel: Record<SortMode, string> = { alpha: "A–Z", date: "Date", type: "Type" };

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded ? <ChevronDown size={13} className="text-gray-400 shrink-0" /> : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <Package size={11} className="text-gray-400 shrink-0" />
          <span className="text-xs font-semibold text-gray-800">All Items</span>
          {items.length > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">{items.length}</span>
          )}
          {autoIntegrate && inventorySortMode && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[9px] font-semibold bg-[#f0f8e8] text-[#4a8a10] rounded-full leading-none">
              ⚡ {sortLabel[inventorySortMode]}
            </span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0"><X size={12} /></button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2">
          {!sortOverride && (autoIntegrate && inventorySortMode ? (
            <div className="flex items-center gap-1.5 mb-3 px-2 py-1.5 rounded-md bg-[#f0f8e8] border border-[#c8e89a]">
              <span className="text-[9px] font-semibold text-[#4a8a10] uppercase tracking-wider">Auto-sorted by {sortLabel[inventorySortMode]}</span>
            </div>
          ) : (
            <SortBar active={localSort} onChange={setLocalSort} />
          ))}
          {items.length === 0 ? (
            <p className="text-[11px] text-gray-400 italic text-center py-2">No items yet.</p>
          ) : (
            <div>
              {sorted.map((item) => (
                <ItemRow key={item.id} item={item} onRemove={() => removeItem(item.id)} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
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
  if (mimeType.startsWith("video/")) return <Film size={11} className="text-blue-400 shrink-0" />;
  if (mimeType.startsWith("audio/")) return <Music size={11} className="text-pink-400 shrink-0" />;
  if (mimeType.startsWith("text/") || mimeType.includes("document") || mimeType === "application/pdf")
    return <FileText size={11} className="text-gray-400 shrink-0" />;
  return <File size={11} className="text-gray-400 shrink-0" />;
}

function BrainstormFilesCard({
  isExpanded, onToggle, onRemove, sortOverride,
}: {
  isExpanded: boolean; onToggle: () => void; onRemove: () => void; sortOverride?: SortMode;
}) {
  const { inventoryFiles, removeFromInventory, setIntegrationText } = useWorkspace();
  const [sort, setSort] = useState<SortMode>("date");
  const [previewId, setPreviewId] = useState<string | null>(null);

  useEffect(() => {
    if (!inventoryFiles.length) { setIntegrationText("inventory-brainstorm", ""); return; }
    const text = inventoryFiles.map((f) => {
      const parts = [`${f.name} [${mimeToItemType(f.mimeType)}] — ${formatSize(f.size)}`];
      if (f.wordCount > 0) parts.push(`${f.wordCount.toLocaleString()} words, ${f.charCount.toLocaleString()} chars`);
      if (f.content) parts.push(`Content: ${f.content.slice(0, 500)}${f.content.length > 500 ? "…" : ""}`);
      return parts.join(" | ");
    }).join("\n");
    setIntegrationText("inventory-brainstorm", `Brainstorm Files in Inventory:\n${text}`);
  }, [inventoryFiles, setIntegrationText]);

  const asInventoryItems: InventoryItem[] = inventoryFiles.map((f) => ({
    id: f.id,
    name: f.name,
    type: mimeToItemType(f.mimeType),
    addedAt: Date.now(),
    tags: [formatSize(f.size), f.wordCount > 0 ? `${f.wordCount.toLocaleString()} words` : ""].filter(Boolean).join(" · "),
  }));

  const sorted = sortItems(asInventoryItems, sortOverride ?? sort);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded ? <ChevronDown size={13} className="text-gray-400 shrink-0" /> : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <Brain size={11} className="text-[#6aaa1e] shrink-0" />
          <span className="text-xs font-semibold text-gray-800">Brainstorm Files</span>
          {inventoryFiles.length > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {inventoryFiles.length}
            </span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0"><X size={12} /></button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2">
          {inventoryFiles.length === 0 ? (
            <div className="py-4 text-center">
              <Brain size={20} className="text-gray-200 mx-auto mb-2" />
              <p className="text-[11px] text-gray-400 leading-relaxed">
                No files yet. Open Brainstorm → Files and click <span className="font-medium text-gray-500">→ Inv.</span> on any file to send it here.
              </p>
            </div>
          ) : (
            <>
              {!sortOverride && <SortBar active={sort} onChange={setSort} />}
              <div className="space-y-0">
                {sorted.map((item) => {
                  const file = inventoryFiles.find((f) => f.id === item.id)!;
                  const isOpen = previewId === item.id;
                  return (
                    <div key={item.id} className="border border-gray-100 rounded-md mb-1.5 overflow-hidden">
                      <div className="flex items-center gap-2 py-1.5 px-2 hover:bg-gray-50 group">
                        <button
                          onClick={() => setPreviewId(isOpen ? null : item.id)}
                          className={`shrink-0 ${file.content || file.dataUrl || file.blobUrl ? "cursor-pointer" : "cursor-default"}`}
                        >
                          {isOpen
                            ? <ChevronDown size={11} className="text-gray-400" />
                            : <ChevronRight size={11} className="text-gray-400" />}
                        </button>
                        {fileTypeIcon(file.mimeType)}
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-medium text-gray-800 truncate">{file.name}</p>
                          <p className="text-[9px] text-gray-400">
                            {formatSize(file.size)}
                            {file.wordCount > 0 && ` · ${file.wordCount.toLocaleString()} words`}
                          </p>
                        </div>
                        <span className="text-[9px] px-1.5 py-0.5 bg-[#f0f8e8] text-[#6aaa1e] rounded font-medium shrink-0">
                          {mimeToItemType(file.mimeType)}
                        </span>
                        <button
                          onClick={() => removeFromInventory(item.id)}
                          className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-gray-500 shrink-0 transition-all"
                        >
                          <X size={10} />
                        </button>
                      </div>

                      {isOpen && (
                        <div className="border-t border-gray-100 bg-gray-50">
                          {file.blobUrl && file.mimeType.startsWith("video/") && (
                            <div className="p-2">
                              <video controls src={file.blobUrl} className="w-full rounded bg-black max-h-48" />
                            </div>
                          )}
                          {file.blobUrl && file.mimeType.startsWith("audio/") && (
                            <div className="p-2">
                              <audio controls src={file.blobUrl} className="w-full" />
                            </div>
                          )}
                          {file.dataUrl && file.mimeType.startsWith("image/") && (
                            <div className="p-2">
                              <img src={file.dataUrl} alt={file.name} className="w-full rounded object-contain max-h-48 bg-white border border-gray-100" />
                            </div>
                          )}
                          {file.content && (
                            <div className="p-2">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-[9px] text-gray-400">{file.wordCount.toLocaleString()} words · {file.charCount.toLocaleString()} chars</span>
                                <span className="text-[9px] font-semibold text-[#6aaa1e]">✓ Fully registered</span>
                              </div>
                              <div className="max-h-40 overflow-auto border border-gray-200 rounded bg-white">
                                <pre className="p-2 text-[10px] text-gray-700 whitespace-pre-wrap break-words leading-relaxed font-mono">
                                  {file.content}
                                </pre>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function MarketplaceItemsCard({
  isExpanded, onToggle, onRemove, sortOverride,
}: {
  isExpanded: boolean; onToggle: () => void; onRemove: () => void; sortOverride?: SortMode;
}) {
  const { integrationTexts } = useWorkspace();
  const [sort, setSort] = useState<SortMode>("alpha");

  const marketplaceText = integrationTexts["marketplace-won"] || "";
  const hasItems = marketplaceText.trim().length > 0;

  const [items, setItems] = useState<InventoryItem[]>([]);
  const parsedRef = useRef(false);

  useEffect(() => {
    if (!hasItems || parsedRef.current) return;
    parsedRef.current = true;
    const lines = marketplaceText.split("\n").filter((l) => l.trim() && !l.startsWith("Won Deals:"));
    const parsed: InventoryItem[] = lines.slice(0, 20).map((line) => ({
      id: crypto.randomUUID(),
      name: line.trim(),
      type: "product" as ItemType,
      addedAt: Date.now(),
      tags: "from marketplace",
    }));
    setItems(parsed);
  }, [marketplaceText, hasItems]);

  const sorted = sortItems(items, sortOverride ?? sort);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded ? <ChevronDown size={13} className="text-gray-400 shrink-0" /> : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <ShoppingBag size={11} className="text-gray-400 shrink-0" />
          <span className="text-xs font-semibold text-gray-800">Marketplace Items</span>
          {items.length > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">{items.length}</span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0"><X size={12} /></button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2">
          {!hasItems ? (
            <p className="text-[11px] text-gray-400 italic leading-relaxed">
              Mark deals as Won in the Marketplace (Negotiate) to see them catalogued here.
            </p>
          ) : (
            <>
              {!sortOverride && <SortBar active={sort} onChange={setSort} />}
              {sorted.map((item) => (
                <ItemRow key={item.id} item={item} onRemove={() => {}} />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function useInventoryOrgSuggest(autoIntegrate: boolean) {
  const { fullText, insightCards, integrationTexts, setInventorySortMode, setIntegrationText } = useWorkspace();
  const [loading, setLoading] = useState(false);
  const [recommendation, setRecommendation] = useState<{ mode: SortMode; reasoning: string } | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const generate = useCallback(() => {
    if (!fullText.trim()) return;
    setLoading(true);

    // 1. Date/timeline density in content
    const datePatterns = /\b(january|february|march|april|may|june|july|august|september|october|november|december|\d{4}|q[1-4]|phase \d|timeline|schedule|roadmap|deadline|milestone)\b/gi;
    const dateMatches = (fullText.match(datePatterns) || []).length;

    // 2. File-type diversity from inventory integration texts
    const inventoryText = Object.entries(integrationTexts)
      .filter(([key]) => key.startsWith("inventory"))
      .map(([, v]) => v)
      .join("\n");
    const typeMatches = inventoryText.match(/\[(document|image|video|audio|product|file|note|link|other)\]/g) || [];
    const uniqueTypes = new Set(typeMatches.map((t) => t.slice(1, -1))).size;

    // 3. Framework lens diversity from synthesis
    const lensCount = new Set(insightCards.map((c) => c.lens)).size;

    let mode: SortMode;
    let reasoning: string;

    if (uniqueTypes >= 3) {
      mode = "type";
      reasoning = `Your inventory contains ${uniqueTypes} different file types — grouping by type makes it easier to find what you need at a glance.`;
    } else if (dateMatches >= 4) {
      mode = "date";
      reasoning = `Your workspace references timelines and phases ${dateMatches} times — chronological sorting tracks the natural progression of your work.`;
    } else if (lensCount > 2) {
      mode = "alpha";
      reasoning = `With ${lensCount} analytical lenses across your insights, alphabetical sorting provides a consistent, neutral reference point.`;
    } else {
      mode = "alpha";
      reasoning = "Alphabetical sorting gives quick, predictable access — ideal for a focused collection where you know what you're looking for.";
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

export function InventoryAccordionCard({
  option, isExpanded, onToggle, onRemove, autoIntegrate, sortOverride,
}: {
  option: InventoryOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  autoIntegrate: boolean;
  sortOverride?: SortMode;
}) {
  if (option.id === "all-items") {
    return <AllItemsCard isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} autoIntegrate={autoIntegrate} sortOverride={sortOverride} />;
  }
  if (option.id === "brainstorm-files") {
    return <BrainstormFilesCard isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} sortOverride={sortOverride} />;
  }
  if (option.id === "marketplace-items") {
    return <MarketplaceItemsCard isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} sortOverride={sortOverride} />;
  }
  return null;
}
