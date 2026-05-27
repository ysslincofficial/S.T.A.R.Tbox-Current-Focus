import { useState, useCallback, useRef, useEffect } from "react";
import { ChevronDown, ChevronRight, X, Plus, ShoppingBag, Tag, Zap, ArrowLeftRight } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";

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

// ── Algorithmic suggestions — derived from insightCards + ecosystemScores ──────

// ── Pre-AI keyword extraction for marketplace signals ─────────────────────────

function extractAlgoSuggestions(
  brainstormText: string,
  mode: "buy" | "sell",
  designSignal: string | null,
): Array<{ title: string; description: string; price: string }> {
  if (!brainstormText.trim()) return [];
  const text = brainstormText.toLowerCase();
  const designLabel = designSignal
    ? ` · ${designSignal.charAt(0).toUpperCase() + designSignal.slice(1)} lens`
    : "";

  const CAPABILITY_KW = ["offer","provide","deliver","teach","consult","support","facilitate","mentor","publish","license","produce","build","create","design","develop"];
  const NEED_KW       = ["need","require","looking for","seeking","want","acquire","hire","access","source","partner","invest","procure","integrate","connect"];

  if (mode === "sell") {
    const hits = CAPABILITY_KW.filter((kw) => text.includes(kw));
    if (!hits.length) return [];
    return hits.slice(0, 3).map((kw) => ({
      title: `${kw.charAt(0).toUpperCase() + kw.slice(1)} capability`,
      description: `Identified from your content${designLabel}`,
      price: "Contact for pricing",
    }));
  } else {
    const hits = NEED_KW.filter((kw) => text.includes(kw));
    if (!hits.length) return [];
    return hits.slice(0, 3).map((kw) => ({
      title: `${kw.charAt(0).toUpperCase() + kw.slice(1)} requirement`,
      description: `Identified from your content${designLabel}`,
      price: "Research required",
    }));
  }
}

function useMarketplaceSuggest(mode: "buy" | "sell") {
  const { brainstormText, insightCards, ecosystemScores, designSignal, setIntegrationText } = useWorkspace();
  const [suggestions, setSuggestions] = useState<Array<{ title: string; description: string; price: string }>>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Layer 1: Algorithmic suggestions from brainstorm keywords (no AI)
  useEffect(() => {
    if (insightCards.length > 0) return; // AI results take over after Submit
    const result = extractAlgoSuggestions(brainstormText, mode, designSignal);
    setSuggestions(result);
    if (result.length) {
      const text = result.map((s) => `${s.title}: ${s.description}`).join("\n");
      setIntegrationText(`algo-marketplace-${mode}`, `Pre-analysis ${mode} signals:\n${text}`);
    } else {
      setIntegrationText(`algo-marketplace-${mode}`, "");
    }
  }, [brainstormText, mode, designSignal, insightCards.length, setIntegrationText]);

  const generate = useCallback(() => {
    if (!insightCards.length) return;

    const acquireKeywords = /\b(build|acquire|hire|invest|develop|partner|access|obtain|connect|engage|learn|train|adopt|source|fund|contract)\b/i;
    const offerKeywords = /\b(share|offer|provide|teach|consult|support|deliver|facilitate|mentor|publish|license|sell|export|transfer)\b/i;

    // Ecosystem-weighted card ordering — highest-scoring domains surface first
    const ecosystemWeight = (lens: string) => {
      const l = lens.toLowerCase();
      let s = 0;
      if ((ecosystemScores.business || 0) > 0 && (l.includes("system") || l.includes("complex"))) s += ecosystemScores.business;
      if ((ecosystemScores.community || 0) > 0 && (l.includes("ubuntu") || l.includes("feminist") || l.includes("appreciative"))) s += ecosystemScores.community;
      if ((ecosystemScores.cultural || 0) > 0 && (l.includes("confucian") || l.includes("spiral") || l.includes("ikigai") || l.includes("indigenous"))) s += ecosystemScores.cultural;
      if ((ecosystemScores.ecological || 0) > 0 && (l.includes("indigenous") || l.includes("regenerative"))) s += ecosystemScores.ecological;
      return s;
    };
    const prioritisedCards = [...insightCards].sort((a, b) => ecosystemWeight(b.lens) - ecosystemWeight(a.lens));

    // Design signal: thematic framing appended to each description
    const designLabel = designSignal
      ? ` · ${designSignal.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")} lens`
      : "";

    let result: Array<{ title: string; description: string; price: string }>;

    if (mode === "buy") {
      const acquisitionCards = prioritisedCards.filter((c) => acquireKeywords.test(c.action)).slice(0, 4);
      if (acquisitionCards.length > 0) {
        result = acquisitionCards.map((card) => ({
          title: card.action.split(/[.;]/)[0].trim().slice(0, 70),
          description: `${card.lens}${designLabel}: ${card.finding.slice(0, 100)}`,
          price: "Research required",
        }));
      } else {
        result = prioritisedCards.slice(0, 3).map((card) => ({
          title: `Capacity: ${card.title.slice(0, 50)}`,
          description: `Gap identified${designLabel}: ${card.tension.slice(0, 100)}`,
          price: "TBD",
        }));
      }
    } else {
      const offerCards = prioritisedCards.filter((c) => offerKeywords.test(c.action)).slice(0, 4);
      if (offerCards.length > 0) {
        result = offerCards.map((card) => ({
          title: card.action.split(/[.;]/)[0].trim().slice(0, 70),
          description: `${card.lens}${designLabel}: ${card.finding.slice(0, 100)}`,
          price: "Contact for pricing",
        }));
      } else {
        result = prioritisedCards.slice(0, 3).map((card) => ({
          title: `Offering: ${card.title.slice(0, 50)}`,
          description: `${card.lens}${designLabel}: ${card.action.slice(0, 100)}`,
          price: "Contact for pricing",
        }));
      }
    }

    setSuggestions(result);
    if (result.length) {
      const text = result.map((s) => `${s.title}: ${s.description}`).join("\n");
      setIntegrationText(`marketplace-${mode}`, `Marketplace ${mode}:\n${text}`);
    }
  }, [mode, insightCards, ecosystemScores, designSignal, setIntegrationText]);

  return { generate, loading: false, suggestions, debounceRef };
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
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded-md transition-colors"
        >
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

// ── Buy/Sell card (always-rendered — hooks not after conditional return) ────────

function BuySellCard({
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
  const { fullText, insightCards } = useWorkspace();
  const { generate, suggestions, debounceRef } = useMarketplaceSuggest(mode);
  const [listings, setListings] = useState<Listing[]>([]);

  useEffect(() => {
    if (!autoIntegrate || !insightCards.length) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(generate, 800);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [autoIntegrate, insightCards]);

  const addListing = (l: Omit<Listing, "id" | "mode">) => {
    setListings((prev) => [...prev, { ...l, id: crypto.randomUUID(), mode }]);
  };

  const removeListing = (id: string) => setListings((prev) => prev.filter((l) => l.id !== id));

  const Icon = mode === "sell" ? ShoppingBag : Tag;
  const hasContent = !!fullText.trim() || !!insightCards.length;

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
          {!hasContent && (
            <p className="text-[11px] text-gray-400 italic mb-3 leading-relaxed">{option.description}</p>
          )}

          {suggestions.length > 0 && (
            <div className="mb-3">
              <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
                {suggestions.length} Suggestion{suggestions.length !== 1 ? "s" : ""} from your insights
              </p>
              {suggestions.map((s, i) => (
                <div key={i} className="border border-gray-100 rounded-md px-2.5 py-2 mb-1.5 bg-gray-50">
                  <p className="text-[11px] font-semibold text-gray-800 leading-snug">{s.title}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5 leading-snug">{s.description}</p>
                  <p className="text-[9px] text-[#4a8a10] font-medium mt-1">{s.price}</p>
                </div>
              ))}
            </div>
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

// ── Negotiate card ─────────────────────────────────────────────────────────────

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
  const { setIntegrationText } = useWorkspace();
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
    setDeals((prev) => {
      const next = prev.map((d) => d.id === id ? { ...d, status } : d);
      // Push won deals to marketplace-won → Inventory pipeline
      const wonItems = next
        .filter((d) => d.status === "won")
        .map((d) => `${d.item} [product] — ${d.currency} ${d.myOffer || d.theirCounter || "Price TBD"}`)
        .join("\n");
      setIntegrationText("marketplace-won", wonItems ? `Won Deals:\n${wonItems}` : "");
      return next;
    });
  };

  const removeDeal = (id: string) => {
    setDeals((prev) => {
      const next = prev.filter((d) => d.id !== id);
      const wonItems = next
        .filter((d) => d.status === "won")
        .map((d) => `${d.item} [product] — ${d.currency} ${d.myOffer || d.theirCounter || "Price TBD"}`)
        .join("\n");
      setIntegrationText("marketplace-won", wonItems ? `Won Deals:\n${wonItems}` : "");
      return next;
    });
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

          <div className="space-y-2 mb-2">
            {deals.map((deal) => {
              const statusMeta = DEAL_STATUSES.find((s) => s.id === deal.status)!;
              const open = expandedDeal === deal.id;
              return (
                <div key={deal.id} className="border border-gray-200 rounded-lg overflow-hidden">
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

                  {open && (
                    <div className="border-t border-gray-100 px-2.5 pb-2.5 pt-2 space-y-2.5">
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
                      {deal.notes && (
                        <p className="text-[10px] text-gray-500 leading-snug italic">"{deal.notes}"</p>
                      )}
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

// ── Marketplace accordion card ─────────────────────────────────────────────────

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
  return <BuySellCard option={option} isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} autoIntegrate={autoIntegrate} />;
}
