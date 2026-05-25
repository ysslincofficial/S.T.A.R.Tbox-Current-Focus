import { useState, useCallback, useEffect, useRef } from "react";
import { ChevronDown, ChevronRight, X, Plus, Package, ShoppingBag, ArrowUpDown, CalendarDays, FileType2, Loader2, Sparkles } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";

export interface InventoryOption {
  id: string;
  label: string;
  description: string;
}

export const INVENTORY_OPTIONS: InventoryOption[] = [
  { id: "all-items",         label: "All Items",         description: "Your complete inventory — add anything and sort by name, date, or type." },
  { id: "marketplace-items", label: "Marketplace Items", description: "Products and listings from your Buy and Sell activity, catalogued as inventory." },
];

// ── Item types ─────────────────────────────────────────────────────────────────

type ItemType = "document" | "image" | "video" | "audio" | "product" | "file" | "note" | "link" | "other";
type SortMode = "alpha" | "date" | "type";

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

// ── Sort toggle bar ────────────────────────────────────────────────────────────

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

// ── Single item row ────────────────────────────────────────────────────────────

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

// ── Add item form ──────────────────────────────────────────────────────────────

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

// ── All Items card ─────────────────────────────────────────────────────────────

function AllItemsCard({
  isExpanded, onToggle, onRemove, autoIntegrate,
}: {
  isExpanded: boolean; onToggle: () => void; onRemove: () => void; autoIntegrate: boolean;
}) {
  const { setIntegrationText, inventorySortMode } = useWorkspace();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [localSort, setLocalSort] = useState<SortMode>("alpha");

  const effectiveSort: SortMode = autoIntegrate && inventorySortMode ? inventorySortMode : localSort;

  const addItem = useCallback((item: Omit<InventoryItem, "id" | "addedAt">) => {
    setItems((prev) => {
      const next = [...prev, { ...item, id: crypto.randomUUID(), addedAt: Date.now() }];
      syncToWorkspace(next);
      return next;
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => { const next = prev.filter((i) => i.id !== id); syncToWorkspace(next); return next; });
  }, []);

  const syncToWorkspace = (list: InventoryItem[]) => {
    if (!list.length) { setIntegrationText("inventory-all", ""); return; }
    const text = list.map((i) => `${i.name} [${i.type}]${i.tags ? ` — ${i.tags}` : ""}`).join("\n");
    setIntegrationText("inventory-all", `Inventory Items\n${text}`);
  };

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
          {autoIntegrate && inventorySortMode ? (
            <div className="flex items-center gap-1.5 mb-3 px-2 py-1.5 rounded-md bg-[#f0f8e8] border border-[#c8e89a]">
              <span className="text-[9px] font-semibold text-[#4a8a10] uppercase tracking-wider">Auto-sorted by {sortLabel[inventorySortMode]}</span>
            </div>
          ) : (
            <SortBar active={localSort} onChange={setLocalSort} />
          )}

          <AddItemForm onAdd={addItem} />

          {items.length === 0 ? (
            <p className="text-[11px] text-gray-400 italic text-center py-2">No items yet — add your first item above.</p>
          ) : (
            <div>
              {autoIntegrate && !inventorySortMode && (
                <p className="text-[9px] text-gray-400 italic mb-2 leading-snug">
                  Organizational recommendations will appear in the Recommendations panel as you interact with the system.
                </p>
              )}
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

// ── Marketplace Items card ─────────────────────────────────────────────────────

function MarketplaceItemsCard({
  isExpanded, onToggle, onRemove,
}: {
  isExpanded: boolean; onToggle: () => void; onRemove: () => void;
}) {
  const { integrationTexts } = useWorkspace();
  const [sort, setSort] = useState<SortMode>("alpha");

  const marketplaceText = integrationTexts["marketplace-sell"] ?? "";
  const hasItems = marketplaceText.trim().length > 0;

  const [generating, setGenerating] = useState(false);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const parsedRef = useRef(false);

  useEffect(() => {
    if (!hasItems || parsedRef.current) return;
    parsedRef.current = true;
    const lines = marketplaceText.split("\n").filter((l) => l.trim() && l !== "Marketplace sell:");
    const parsed: InventoryItem[] = lines.slice(0, 20).map((line) => ({
      id: crypto.randomUUID(),
      name: line.trim(),
      type: "product" as ItemType,
      addedAt: Date.now(),
      tags: "from marketplace",
    }));
    setItems(parsed);
  }, [marketplaceText, hasItems]);

  const sorted = sortItems(items, sort);
  void generating; void setGenerating;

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
              Create listings in the Marketplace (Sell) to see them catalogued here.
            </p>
          ) : (
            <>
              <SortBar active={sort} onChange={setSort} />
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

// ── AI Org Recommendation (auto-integrate) ─────────────────────────────────────

export function useInventoryOrgSuggest(autoIntegrate: boolean) {
  const { fullText, activeFrameworkIds, setInventorySortMode, setIntegrationText } = useWorkspace();
  const [loading, setLoading] = useState(false);
  const [recommendation, setRecommendation] = useState<{ mode: SortMode; reasoning: string } | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadingRef = useRef(false);

  const generate = useCallback(async () => {
    if (!fullText.trim() || loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);

    try {
      const res = await fetch("/api/integrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: fullText,
          sourceType: "org-structure",
          sourceName: "Organizational Structure",
        }),
      });

      if (!res.ok || !res.body) return;

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";
        for (const part of parts) {
          if (!part.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(part.slice(6));
            if (data.chunk) full += data.chunk;
            if (data.done) {
              const modeMatch = full.match(/\b(alpha|date|type)\b/i);
              const suggestedMode = (modeMatch?.[1]?.toLowerCase() as SortMode) ?? "alpha";
              setRecommendation({ mode: suggestedMode, reasoning: full.trim() });
              setIntegrationText("inventory-org", `Organizational recommendation: ${full.trim().slice(0, 300)}`);
            }
          } catch {}
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [fullText, activeFrameworkIds]);

  useEffect(() => {
    if (!autoIntegrate || !fullText.trim()) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(generate, 3000);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [autoIntegrate, fullText]);

  const apply = useCallback(() => {
    if (recommendation) setInventorySortMode(recommendation.mode);
  }, [recommendation, setInventorySortMode]);

  return { loading, recommendation, generate, apply };
}

// ── Dispatcher ─────────────────────────────────────────────────────────────────

export function InventoryAccordionCard({
  option, isExpanded, onToggle, onRemove, autoIntegrate,
}: {
  option: InventoryOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  autoIntegrate: boolean;
}) {
  if (option.id === "all-items") {
    return <AllItemsCard isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} autoIntegrate={autoIntegrate} />;
  }
  if (option.id === "marketplace-items") {
    return <MarketplaceItemsCard isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  }
  return null;
}
