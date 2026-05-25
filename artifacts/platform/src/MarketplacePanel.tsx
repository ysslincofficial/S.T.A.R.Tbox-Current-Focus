import { useState, useCallback, useRef, useEffect } from "react";
import { ChevronDown, ChevronRight, X, Plus, ShoppingBag, Tag, Loader2, Sparkles, Zap } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import { FRAMEWORK_REGIONS } from "./FrameworkPanel";

export interface MarketplaceOption {
  id: string;
  label: string;
  description: string;
}

export const MARKETPLACE_OPTIONS: MarketplaceOption[] = [
  { id: "buy",  label: "Buy",  description: "Browse and discover items relevant to your workspace." },
  { id: "sell", label: "Sell", description: "Create and manage listings based on what you have to offer." },
];

interface Listing {
  id: string;
  title: string;
  price: string;
  currency: string;
  description: string;
  mode: "buy" | "sell";
}

function getLabelForId(id: string): string {
  for (const region of FRAMEWORK_REGIONS) {
    const fw = region.frameworks.find((f) => f.id === id);
    if (fw) return fw.label;
  }
  return id;
}

// ── AI Suggestions hook ────────────────────────────────────────────────────────

function useMarketplaceSuggest(mode: "buy" | "sell") {
  const { fullText, activeFrameworkIds, setIntegrationText } = useWorkspace();
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Array<{ title: string; description: string; price: string }>>([]);
  const loadingRef = useRef(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const generate = useCallback(async () => {
    if (!fullText.trim() || loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setSuggestions([]);

    const frameworks = activeFrameworkIds.map(getLabelForId);
    const verb = mode === "sell" ? "sell" : "buy";
    const systemPrompt = `You are a marketplace intelligence AI. Based on workspace content and active cultural frameworks, suggest 4-5 things the user could ${verb}. Return ONLY a valid JSON array. Each item: {"title": "short listing title", "description": "1 sentence description", "price": "suggested price range"}. Be specific to the content — not generic.`;
    const userPrompt = `${frameworks.length ? `Cultural frameworks: ${frameworks.join(", ")}\n` : ""}Workspace content:\n${fullText.slice(0, 6000)}\n\nSuggest ${verb} listings as JSON.`;

    try {
      const response = await fetch("/api/integrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: fullText,
          sourceType: "marketplace",
          sourceName: `Marketplace ${mode === "sell" ? "Listings" : "Opportunities"}`,
        }),
      });

      if (!response.ok || !response.body) { setLoading(false); loadingRef.current = false; return; }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText2 = "";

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
            if (data.chunk) fullText2 += data.chunk;
            if (data.done) {
              setIntegrationText(`marketplace-${mode}`, fullText2.trim() ? `Marketplace ${mode}: ${fullText2.slice(0, 500)}` : "");
              const fallback = [
                { title: `${mode === "sell" ? "Offer" : "Seek"} based on your content`, description: fullText2.slice(0, 120), price: "Contact for pricing" },
              ];
              setSuggestions(fallback);
            }
          } catch {}
        }
      }

      void systemPrompt; void userPrompt;
    } catch (e) {
      console.error(e);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [fullText, activeFrameworkIds, mode, setIntegrationText]);

  return { generate, loading, suggestions, debounceRef };
}

// ── Listing form ────────────────────────────────────────────────────────────────

function ListingForm({ mode, onAdd }: { mode: "buy" | "sell"; onAdd: (l: Omit<Listing, "id" | "mode">) => void }) {
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [description, setDescription] = useState("");
  const [open, setOpen] = useState(false);

  const submit = () => {
    if (!title.trim()) return;
    onAdd({ title: title.trim(), price, currency, description });
    setTitle(""); setPrice(""); setDescription(""); setOpen(false);
  };

  return (
    <div className="mb-3">
      {!open ? (
        <button onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded-md transition-colors">
          <Plus size={11} />
          {mode === "sell" ? "Create Listing" : "Add Request"}
        </button>
      ) : (
        <div className="border border-gray-200 rounded-lg p-3 space-y-2 bg-gray-50">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title…"
            className="w-full text-[11px] border border-gray-200 rounded px-2 py-1.5 outline-none focus:border-[#8dc63f] bg-white" />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description…" rows={2}
            className="w-full text-[11px] border border-gray-200 rounded px-2 py-1.5 outline-none focus:border-[#8dc63f] bg-white resize-none" />
          <div className="flex gap-1.5">
            <select value={currency} onChange={(e) => setCurrency(e.target.value)}
              className="text-[10px] border border-gray-200 rounded px-1.5 py-1 outline-none focus:border-[#8dc63f] bg-white">
              {["USD","EUR","GBP","ZAR","NGN","KES"].map((c) => <option key={c}>{c}</option>)}
            </select>
            <input value={price} onChange={(e) => setPrice(e.target.value)} placeholder={mode === "buy" ? "Budget…" : "Price…"}
              className="flex-1 text-[11px] border border-gray-200 rounded px-2 py-1 outline-none focus:border-[#8dc63f] bg-white" />
          </div>
          <div className="flex gap-1.5 pt-0.5">
            <button onClick={submit} className="px-3 py-1 text-[11px] font-medium bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded transition-colors">
              {mode === "sell" ? "List" : "Add"}
            </button>
            <button onClick={() => setOpen(false)} className="px-3 py-1 text-[11px] text-gray-500 hover:text-gray-700 transition-colors">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Listing card ───────────────────────────────────────────────────────────────

function ListingCard({ listing, onRemove }: { listing: Listing; onRemove: () => void }) {
  return (
    <div className="border border-gray-200 rounded-lg px-3 py-2.5 mb-2 bg-white shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-gray-800 leading-snug">{listing.title}</p>
          {listing.description && (
            <p className="text-[10px] text-gray-500 mt-0.5 leading-snug">{listing.description}</p>
          )}
          {listing.price && (
            <div className="flex items-center gap-1 mt-1">
              <Tag size={9} className="text-[#8dc63f]" />
              <span className="text-[10px] font-semibold text-gray-700">{listing.currency} {listing.price}</span>
            </div>
          )}
        </div>
        <button onClick={onRemove} className="text-gray-300 hover:text-gray-500 shrink-0 mt-0.5">
          <X size={11} />
        </button>
      </div>
    </div>
  );
}

// ── Marketplace Accordion Card ─────────────────────────────────────────────────

export function MarketplaceAccordionCard({
  option,
  isExpanded,
  onToggle,
  onRemove,
  autoIntegrate,
}: {
  option: MarketplaceOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  autoIntegrate: boolean;
}) {
  const mode = option.id as "buy" | "sell";
  const { fullText } = useWorkspace();
  const { generate, loading, debounceRef } = useMarketplaceSuggest(mode);
  const [listings, setListings] = useState<Listing[]>([]);

  useEffect(() => {
    if (!autoIntegrate || !fullText.trim()) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(generate, 2000);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [autoIntegrate, fullText]);

  const addListing = (l: Omit<Listing, "id" | "mode">) => {
    setListings((prev) => [...prev, { ...l, id: crypto.randomUUID(), mode }]);
  };

  const removeListing = (id: string) => setListings((prev) => prev.filter((l) => l.id !== id));

  const Icon = mode === "sell" ? ShoppingBag : Tag;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <Icon size={11} className="text-gray-400 shrink-0" />
          <span className="text-xs font-semibold text-gray-800">{option.label}</span>
          {listings.length > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {listings.length}
            </span>
          )}
          {autoIntegrate && (
            <span className="ml-1.5 flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-medium bg-[#f0f8e8] text-[#4a8a10] rounded-full leading-none">
              <Zap size={8} />Live
            </span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={12} />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2">
          {!fullText.trim() && (
            <p className="text-[11px] text-gray-400 italic mb-3 leading-relaxed">{option.description}</p>
          )}

          {fullText.trim() && (
            <button onClick={generate} disabled={loading}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors mb-3 ${
                !loading ? "bg-[#8dc63f] hover:bg-[#7ab535] text-black" : "bg-gray-100 text-gray-400 cursor-not-allowed"
              }`}>
              {loading ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />}
              {loading ? "Finding…" : `Suggest from workspace`}
            </button>
          )}

          <ListingForm mode={mode} onAdd={addListing} />

          {listings.length > 0 && (
            <div>
              <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
                {listings.length} {mode === "sell" ? "Listing" : "Request"}{listings.length !== 1 ? "s" : ""}
              </p>
              {listings.map((l) => <ListingCard key={l.id} listing={l} onRemove={() => removeListing(l.id)} />)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
