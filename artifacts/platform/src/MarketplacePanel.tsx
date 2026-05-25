import { useState, useCallback, useRef, useEffect } from "react";
import { ChevronDown, ChevronRight, X, Plus, ShoppingBag, Tag, Loader2, Sparkles, Zap, ArrowLeftRight } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import { FRAMEWORK_REGIONS } from "./FrameworkPanel";

export interface MarketplaceOption {
  id: string;
  label: string;
  description: string;
}

export const MARKETPLACE_OPTIONS: MarketplaceOption[] = [
  { id: "buy",       label: "Buy",       description: "Browse and discover items relevant to your workspace." },
  { id: "sell",      label: "Sell",      description: "Create and manage listings based on what you have to offer." },
  { id: "negotiate", label: "Negotiate", description: "Track active deal negotiations, offers, and counter-offers." },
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

// ── Negotiate Card ─────────────────────────────────────────────────────────────

type DealStatus = "open" | "countering" | "closing" | "won" | "lost";

const DEAL_STATUSES: { id: DealStatus; label: string; color: string; bg: string }[] = [
  { id: "open",       label: "Open",       color: "#6366f1", bg: "#eef2ff" },
  { id: "countering", label: "Countering", color: "#d97706", bg: "#fffbeb" },
  { id: "closing",    label: "Closing",    color: "#0ea5e9", bg: "#e0f2fe" },
  { id: "won",        label: "Won",        color: "#16a34a", bg: "#dcfce7" },
  { id: "lost",       label: "Lost",       color: "#dc2626", bg: "#fee2e2" },
];

interface Deal {
  id: string;
  item: string;
  myOffer: string;
  theirCounter: string;
  currency: string;
  status: DealStatus;
  notes: string;
}

function NegotiateCard({
  option,
  isExpanded,
  onToggle,
  onRemove,
}: {
  option: MarketplaceOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [expandedDeal, setExpandedDeal] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<Deal, "id" | "status">>({ item: "", myOffer: "", theirCounter: "", currency: "USD", notes: "" });

  const addDeal = () => {
    if (!draft.item.trim()) return;
    setDeals((prev) => [...prev, { ...draft, id: crypto.randomUUID(), status: "open" }]);
    setDraft({ item: "", myOffer: "", theirCounter: "", currency: "USD", notes: "" });
    setFormOpen(false);
  };

  const setStatus = (id: string, status: DealStatus) => {
    setDeals((prev) => prev.map((d) => d.id === id ? { ...d, status } : d));
  };

  const removeDeal = (id: string) => {
    setDeals((prev) => prev.filter((d) => d.id !== id));
    if (expandedDeal === id) setExpandedDeal(null);
  };

  const activeCount = deals.filter((d) => d.status !== "won" && d.status !== "lost").length;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <ArrowLeftRight size={11} className="text-gray-400 shrink-0" />
          <span className="text-xs font-semibold text-gray-800">Negotiate</span>
          {activeCount > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {activeCount}
            </span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={12} />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2">
          {deals.length === 0 && !formOpen && (
            <p className="text-[11px] text-gray-400 italic mb-3 leading-relaxed">{option.description}</p>
          )}

          {/* Deal list */}
          <div className="space-y-2 mb-2">
            {deals.map((deal) => {
              const statusMeta = DEAL_STATUSES.find((s) => s.id === deal.status)!;
              const open = expandedDeal === deal.id;
              return (
                <div key={deal.id} className="border border-gray-200 rounded-lg overflow-hidden">
                  {/* Deal header */}
                  <div className="flex items-center gap-2 px-2.5 py-2">
                    <button onClick={() => setExpandedDeal(open ? null : deal.id)} className="flex items-center gap-1 flex-1 text-left min-w-0">
                      {open
                        ? <ChevronDown size={11} className="text-gray-400 shrink-0" />
                        : <ChevronRight size={11} className="text-gray-400 shrink-0" />}
                      <span className="text-[11px] font-semibold text-gray-800 truncate">{deal.item}</span>
                    </button>
                    <span className="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded-full" style={{ color: statusMeta.color, backgroundColor: statusMeta.bg }}>
                      {statusMeta.label}
                    </span>
                    <button onClick={() => removeDeal(deal.id)} className="text-gray-300 hover:text-gray-500 shrink-0">
                      <X size={10} />
                    </button>
                  </div>

                  {/* Deal body */}
                  {open && (
                    <div className="border-t border-gray-100 px-2.5 pb-2.5 pt-2 space-y-2.5">
                      {/* Offer vs Counter */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-md p-2" style={{ backgroundColor: "#eef2ff" }}>
                          <p className="text-[8px] font-bold uppercase tracking-wider mb-0.5" style={{ color: "#6366f1" }}>My Offer</p>
                          <p className="text-[11px] font-semibold text-gray-800">{deal.currency} {deal.myOffer || "—"}</p>
                        </div>
                        <div className="rounded-md p-2" style={{ backgroundColor: "#fff7ed" }}>
                          <p className="text-[8px] font-bold uppercase tracking-wider mb-0.5" style={{ color: "#d97706" }}>Their Counter</p>
                          <p className="text-[11px] font-semibold text-gray-800">{deal.currency} {deal.theirCounter || "—"}</p>
                        </div>
                      </div>

                      {/* Notes */}
                      {deal.notes && (
                        <p className="text-[10px] text-gray-500 leading-snug italic">"{deal.notes}"</p>
                      )}

                      {/* Status buttons */}
                      <div>
                        <p className="text-[8px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Move to</p>
                        <div className="flex flex-wrap gap-1">
                          {DEAL_STATUSES.filter((s) => s.id !== deal.status).map((s) => (
                            <button key={s.id} onClick={() => setStatus(deal.id, s.id)}
                              className="text-[9px] font-semibold px-2 py-0.5 rounded-full border transition-all"
                              style={{ color: s.color, borderColor: s.color + "50", backgroundColor: s.bg }}>
                              {s.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add deal form */}
          {formOpen ? (
            <div className="border border-gray-200 rounded-lg p-3 space-y-2 bg-gray-50">
              <input value={draft.item} onChange={(e) => setDraft((d) => ({ ...d, item: e.target.value }))}
                placeholder="Item or deal name…"
                className="w-full text-[11px] border border-gray-200 rounded px-2 py-1.5 outline-none focus:border-[#8dc63f] bg-white" />
              <div className="grid grid-cols-2 gap-1.5">
                <div className="space-y-1">
                  <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider">My Offer</p>
                  <div className="flex gap-1">
                    <select value={draft.currency} onChange={(e) => setDraft((d) => ({ ...d, currency: e.target.value }))}
                      className="text-[10px] border border-gray-200 rounded px-1 py-1 outline-none focus:border-[#8dc63f] bg-white w-14">
                      {["USD","EUR","GBP","ZAR","NGN","KES"].map((c) => <option key={c}>{c}</option>)}
                    </select>
                    <input value={draft.myOffer} onChange={(e) => setDraft((d) => ({ ...d, myOffer: e.target.value }))}
                      placeholder="0.00" className="flex-1 text-[11px] border border-gray-200 rounded px-2 py-1 outline-none focus:border-[#8dc63f] bg-white" />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider">Their Counter</p>
                  <input value={draft.theirCounter} onChange={(e) => setDraft((d) => ({ ...d, theirCounter: e.target.value }))}
                    placeholder="0.00" className="w-full text-[11px] border border-gray-200 rounded px-2 py-1 outline-none focus:border-[#8dc63f] bg-white" />
                </div>
              </div>
              <textarea value={draft.notes} onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
                placeholder="Notes (terms, context, conditions)…" rows={2}
                className="w-full text-[11px] border border-gray-200 rounded px-2 py-1.5 outline-none focus:border-[#8dc63f] bg-white resize-none" />
              <div className="flex gap-1.5">
                <button onClick={addDeal} className="px-3 py-1 text-[11px] font-medium bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded transition-colors">
                  Track Deal
                </button>
                <button onClick={() => setFormOpen(false)} className="px-3 py-1 text-[11px] text-gray-500 hover:text-gray-700 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button onClick={() => setFormOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded-md transition-colors">
              <Plus size={11} />
              Track New Deal
            </button>
          )}
        </div>
      )}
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
  if (option.id === "negotiate") {
    return <NegotiateCard option={option} isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  }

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
