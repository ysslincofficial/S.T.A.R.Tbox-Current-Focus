import { useState, useRef, useEffect, useCallback } from "react";
import {
  User, BarChart2, Puzzle, Lightbulb, GitMerge,
  Globe, Star, Pen, ShoppingBag, Package,
  RefreshCw, MapPin, Search, Plus,
  ChevronDown, ChevronRight, X, GripVertical, Zap,
} from "lucide-react";
import { FrameworkAccordionCard, FRAMEWORK_REGIONS } from "./FrameworkPanel";
import { BrainstormAccordionCard, BRAINSTORM_CATEGORIES } from "./BrainstormPanel";
import { IntegrationAccordionCard, INTEGRATION_OPTIONS } from "./IntegrationsPanel";
import { EcosystemAccordionCard, ECOSYSTEM_CARDS } from "./EcosystemPanel";
import { RecommendationsAccordionCard, RECOMMENDATION_OPTIONS } from "./RecommendationsPanel";
import { DesignPanelContainer, DESIGN_OPTIONS } from "./DesignPanel";
import { MarketplaceAccordionCard, MARKETPLACE_OPTIONS } from "./MarketplacePanel";
import { InventoryAccordionCard, INVENTORY_OPTIONS } from "./InventoryPanel";
import { IdentityAccordionCard, IDENTITY_OPTIONS } from "./IdentityPanel";
import { GenerateCard } from "./SynthesizePanel";
import { WorkspaceProvider, useWorkspace } from "./WorkspaceContext";

// ── Pipeline Bridge — wires Synthesize → Ecosystem → Recommendations ──────────

function PipelineBridge() {
  const { insightCards, ecosystemScores, setEcosystemScore, setTopPriorityLens } = useWorkspace();

  // Gap 1: Synthesize → Ecosystem — algorithmic lens-to-domain scoring
  useEffect(() => {
    if (!insightCards.length) return;
    const LENS_DOMAIN: Record<string, { domain: string; weight: number }[]> = {
      "Systems Thinking":               [{ domain: "business",  weight: 3 }],
      "Complexity Theory":              [{ domain: "business",  weight: 3 }],
      "Ikigai":                         [{ domain: "business",  weight: 2 }, { domain: "cultural",   weight: 2 }],
      "Ubuntu":                         [{ domain: "community", weight: 4 }],
      "Feminist Economics":             [{ domain: "community", weight: 3 }],
      "Appreciative Inquiry":           [{ domain: "community", weight: 3 }],
      "Decolonial Analysis":            [{ domain: "community", weight: 2 }, { domain: "cultural",   weight: 2 }],
      "Spiral Dynamics":                [{ domain: "cultural",  weight: 3 }],
      "Confucian Ethics":               [{ domain: "cultural",  weight: 4 }],
      "Cultural Dimensions (Hofstede)":[{ domain: "cultural",  weight: 3 }],
      "Indigenous Knowledge Systems":   [{ domain: "cultural",  weight: 2 }, { domain: "ecological", weight: 3 }],
      "Regenerative Design":            [{ domain: "ecological",weight: 4 }],
    };
    const totals: Record<string, { sum: number; count: number }> = {
      business:   { sum: 0, count: 0 },
      community:  { sum: 0, count: 0 },
      cultural:   { sum: 0, count: 0 },
      ecological: { sum: 0, count: 0 },
    };
    insightCards.forEach((card) => {
      (LENS_DOMAIN[card.lens] || []).forEach(({ domain, weight }) => {
        totals[domain].sum   += weight;
        totals[domain].count += 1;
      });
    });
    Object.entries(totals).forEach(([domain, { sum, count }]) => {
      if (count > 0) setEcosystemScore(domain, Math.min(4, sum / count));
    });
  }, [insightCards, setEcosystemScore]);

  // Gap 2: topPriorityLens always current — not gated on which card is open
  useEffect(() => {
    if (!insightCards.length) { setTopPriorityLens(null); return; }
    const biz = ecosystemScores.business   || 0;
    const com = ecosystemScores.community  || 0;
    const cul = ecosystemScores.cultural   || 0;
    const eco = ecosystemScores.ecological || 0;
    const sc = (lens: string) => {
      const l = lens.toLowerCase();
      let s = 0;
      if (biz > 0 && (l.includes("system") || l.includes("complex") || l.includes("economics"))) s += biz;
      if (com > 0 && (l.includes("ubuntu") || l.includes("feminist") || l.includes("decolonial") || l.includes("appreciative"))) s += com;
      if (cul > 0 && (l.includes("confucian") || l.includes("spiral") || l.includes("ikigai") || l.includes("cultural") || l.includes("indigenous"))) s += cul;
      if (eco > 0 && (l.includes("indigenous") || l.includes("regenerative") || l.includes("ecological"))) s += eco;
      return s;
    };
    const top = [...insightCards].sort((a, b) => sc(b.lens) - sc(a.lens))[0];
    setTopPriorityLens(top?.lens ?? null);
  }, [insightCards, ecosystemScores, setTopPriorityLens]);

  return null;
}

// ── Tool definitions ──────────────────────────────────────────────────────────

const TOOLS = [
  {
    name: "Identity", icon: User, customCard: "identity",
    description: "Your complete profile — every panel, stream, insight, and item gathered in one place.",
    options: IDENTITY_OPTIONS.map((o) => ({ id: o.id, label: o.label, action: "", content: o.description })),
  },
  {
    name: "Framework", icon: BarChart2, customCard: "framework",
    description: "Select knowledge traditions as filters to inform your decision-making process.",
    options: FRAMEWORK_REGIONS.map((r) => ({ id: r.id, label: r.label, action: "", content: "" })),
  },
  {
    name: "Integrations", icon: Puzzle, customCard: "integrations",
    description: "Enter live data from external sources. Each card feeds directly into the Framework and Synthesize pipeline.",
    options: INTEGRATION_OPTIONS.map((o) => ({ id: o.id, label: o.label, action: "", content: "" })),
  },
  {
    name: "Brainstorm", icon: Lightbulb, customCard: "brainstorm",
    description: "Load any file type to ingest into the workspace. Every word and line is captured in full — no summarisation.",
    options: BRAINSTORM_CATEGORIES.map((c) => ({ id: c.id, label: c.label, action: "", content: "" })),
  },
  {
    name: "Synthesize", icon: GitMerge,
    description: "Distil all workspace information into clear, actionable insights.",
    options: [
      { id: "generate", label: "Generate", action: "Generate", content: "" },
    ],
  },
  {
    name: "Ecosystem", icon: Globe, customCard: "ecosystem",
    description: "Map intelligence across business, community, cultural, and ecological dimensions.",
    options: ECOSYSTEM_CARDS.map((c) => ({ id: c.id, label: c.label, action: "", content: "" })),
  },
  {
    name: "Recommendations", icon: Star, customCard: "recommendations",
    description: "Surface prioritised actions and strategic next steps.",
    options: RECOMMENDATION_OPTIONS.map((o) => ({ id: o.id, label: o.label, action: "", content: o.content })),
  },
  {
    name: "Design", icon: Pen, customCard: "design",
    description: "Personal design recommendations derived from your workspace content and cultural frameworks.",
    options: DESIGN_OPTIONS.map((o) => ({ id: o.id, label: o.label, action: "", content: o.description })),
  },
  {
    name: "Marketplace", icon: ShoppingBag, customCard: "marketplace",
    description: "A Buy and Sell Marketplace connected to your workspace.",
    options: MARKETPLACE_OPTIONS.map((o) => ({ id: o.id, label: o.label, action: "", content: o.description })),
  },
  {
    name: "Inventory", icon: Package, customCard: "inventory",
    description: "Everything you own — sorted your way, or the system's way.",
    options: INVENTORY_OPTIONS.map((o) => ({ id: o.id, label: o.label, action: "", content: o.description })),
  },
];

// ── Types ─────────────────────────────────────────────────────────────────────

interface PanelState {
  toolName: string;
  optionsOpen: boolean;
  checkedItems: string[];
  autoIntegrate: boolean;
  expandedCards: string[];
}

// ── Options Popover ────────────────────────────────────────────────────────────

function OptionsPopover({
  tool, panel, onCheckItem, onToggleAutoIntegrate, onClose,
}: {
  tool: (typeof TOOLS)[0];
  panel: PanelState;
  onCheckItem: (id: string) => void;
  onToggleAutoIntegrate: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  const allChecked = tool.options.every((o) => panel.checkedItems.includes(o.id));
  const someChecked = tool.options.some((o) => panel.checkedItems.includes(o.id)) && !allChecked;

  return (
    <div ref={ref} className="absolute left-0 top-full mt-1 z-50 w-52 bg-white border border-gray-200 rounded-lg shadow-lg py-2">
      <p className="px-3 pb-1.5 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Add Cards</p>
      <div className="px-3 space-y-2 pb-2">
        {/* Select All */}
        <label className="flex items-center gap-2 cursor-pointer group pb-1.5 border-b border-gray-100">
          <input
            type="checkbox"
            checked={allChecked}
            ref={(el) => { if (el) el.indeterminate = someChecked; }}
            onChange={() => {
              tool.options.forEach((o) => {
                const isChecked = panel.checkedItems.includes(o.id);
                if (allChecked ? isChecked : !isChecked) onCheckItem(o.id);
              });
            }}
            className="w-3.5 h-3.5 rounded border-gray-300 accent-[#8dc63f] cursor-pointer"
          />
          <span className="text-xs font-semibold text-gray-700 group-hover:text-gray-900">Select All</span>
        </label>

        {tool.options.map((opt) => (
          <label key={opt.id} className="flex items-center gap-2 cursor-pointer group">
            <input
              type="checkbox"
              checked={panel.checkedItems.includes(opt.id)}
              onChange={() => onCheckItem(opt.id)}
              className="w-3.5 h-3.5 rounded border-gray-300 accent-[#8dc63f] cursor-pointer"
            />
            <span className="text-xs text-gray-700 group-hover:text-gray-900">{opt.label}</span>
          </label>
        ))}
      </div>
      <div className="border-t border-gray-100 pt-2 px-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Zap size={11} className="text-[#8dc63f]" />
          <span className="text-xs text-gray-600">Auto Integrate</span>
        </div>
        <button
          onClick={onToggleAutoIntegrate}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${panel.autoIntegrate ? "bg-[#8dc63f]" : "bg-gray-200"}`}
        >
          <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${panel.autoIntegrate ? "translate-x-4" : "translate-x-1"}`} />
        </button>
      </div>
    </div>
  );
}

// ── Accordion Card ─────────────────────────────────────────────────────────────

function AccordionCard({ label, action, content, isExpanded, onToggle, onRemove, autoFill = false, autoIntegrate = false }: {
  label: string; action: string; content: string;
  isExpanded: boolean; onToggle: () => void; onRemove: () => void;
  autoFill?: boolean;
  autoIntegrate?: boolean;
}) {
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800">{label}</span>
          {autoFill && autoIntegrate && (
            <span className="ml-1.5 flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-medium bg-[#f0f8e8] text-[#4a8a10] rounded-full leading-none">
              <Zap size={8} />Live
            </span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors">
          <X size={12} />
        </button>
      </div>
      {isExpanded && (
        <div className="px-3 pb-3 pt-1 border-t border-gray-100">
          {autoFill ? (
            autoIntegrate ? (
              <p className="text-xs text-gray-400 italic leading-relaxed">
                Listening from workspace — will update automatically as you work…
              </p>
            ) : (
              <p className="text-xs text-gray-400 italic leading-relaxed">
                Enable <span className="font-semibold text-gray-500">Auto Integrate</span> in Options to auto-fill this card from your workspace.
              </p>
            )
          ) : (
            <>
              <button className="mb-2.5 px-3 py-1 text-xs font-medium bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded-md transition-colors">
                {action}
              </button>
              <p className="text-xs text-gray-500 leading-relaxed">{content}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ── Window ────────────────────────────────────────────────────────────────────

function ToolWindow({
  panel, tool, onClose, onToggleOptions,
  onCheckItem, onToggleAutoIntegrate, onToggleCard, onRemoveCard,
}: {
  panel: PanelState;
  tool: (typeof TOOLS)[0];
  onClose: () => void;
  onToggleOptions: () => void;
  onCheckItem: (id: string) => void;
  onToggleAutoIntegrate: () => void;
  onToggleCard: (id: string) => void;
  onRemoveCard: (id: string) => void;
}) {
  const { activeFrameworkIds, toggleFrameworkFilter } = useWorkspace();
  const Icon = tool.icon;
  const activeOptions = tool.options.filter((o) => panel.checkedItems.includes(o.id));
  const isFramework = "customCard" in tool && tool.customCard === "framework";
  const isBrainstorm = "customCard" in tool && tool.customCard === "brainstorm";
  const isIntegrations = "customCard" in tool && tool.customCard === "integrations";
  const isEcosystem = "customCard" in tool && tool.customCard === "ecosystem";
  const isRecommendations = "customCard" in tool && tool.customCard === "recommendations";
  const isDesign = "customCard" in tool && tool.customCard === "design";
  const isIdentity    = "customCard" in tool && tool.customCard === "identity";
  const isMarketplace = "customCard" in tool && tool.customCard === "marketplace";
  const isInventory   = "customCard" in tool && tool.customCard === "inventory";
  const isSynthesize = tool.name === "Synthesize";

  return (
    <div className="flex flex-col h-full">
      {/* Window title bar */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-gray-200 bg-white shrink-0">
        <div className="w-4 h-4 rounded-full border-2 border-gray-300 shrink-0" />
        <GripVertical size={13} className="text-gray-300 shrink-0 cursor-grab" />
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <Icon size={13} strokeWidth={1.75} className="text-gray-500 shrink-0" />
          <span className="text-xs font-semibold text-gray-800 truncate">{panel.toolName}</span>
        </div>
        <button onClick={onClose} className="text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={13} />
        </button>
      </div>

      {/* Options bar */}
      <div className="px-3 py-2 border-b border-gray-100 bg-white shrink-0">
        <div className="relative inline-block">
          <button
            onClick={onToggleOptions}
            className="flex items-center gap-1 px-3 py-1 text-xs font-medium bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded-md transition-colors"
          >
            Options
            <ChevronDown size={10} className={`transition-transform ${panel.optionsOpen ? "rotate-180" : ""}`} />
          </button>
          {panel.optionsOpen && (
            <OptionsPopover
              tool={tool}
              panel={panel}
              onCheckItem={onCheckItem}
              onToggleAutoIntegrate={onToggleAutoIntegrate}
              onClose={onToggleOptions}
            />
          )}
        </div>
      </div>

      {/* Window body */}
      <div className="flex-1 overflow-y-auto bg-white">
        {activeOptions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-6 text-center">
            <p className="text-sm font-semibold text-gray-600 mb-1">{tool.name}</p>
            <p className="text-xs text-gray-400 leading-relaxed">{tool.description}</p>
          </div>
        ) : isDesign ? (
          <div className="p-3">
            <DesignPanelContainer
              activeOptions={activeOptions.map((o) => DESIGN_OPTIONS.find((d) => d.id === o.id)!).filter(Boolean)}
              expandedCards={panel.expandedCards}
              onToggle={onToggleCard}
              onRemove={onRemoveCard}
              autoIntegrate={panel.autoIntegrate}
            />
          </div>
        ) : (
          <div className="p-3">
            <div className="px-0 pb-0">
              {activeOptions.map((opt) => {
                if (isIdentity) {
                  const option = IDENTITY_OPTIONS.find((o) => o.id === opt.id);
                  if (!option) return null;
                  return (
                    <IdentityAccordionCard
                      key={opt.id}
                      option={option}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                    />
                  );
                }
                if (isFramework) {
                  const region = FRAMEWORK_REGIONS.find((r) => r.id === opt.id);
                  if (!region) return null;
                  return (
                    <FrameworkAccordionCard
                      key={opt.id}
                      region={region}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                      activeFilters={activeFrameworkIds}
                      onToggleFilter={toggleFrameworkFilter}
                      autoIntegrate={panel.autoIntegrate}
                    />
                  );
                }
                if (isIntegrations) {
                  const option = INTEGRATION_OPTIONS.find((o) => o.id === opt.id);
                  if (!option) return null;
                  return (
                    <IntegrationAccordionCard
                      key={opt.id}
                      option={option}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                      autoIntegrate={panel.autoIntegrate}
                    />
                  );
                }
                if (isEcosystem) {
                  const card = ECOSYSTEM_CARDS.find((c) => c.id === opt.id);
                  if (!card) return null;
                  return (
                    <EcosystemAccordionCard
                      key={opt.id}
                      card={card}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                    />
                  );
                }
                if (isRecommendations) {
                  const option = RECOMMENDATION_OPTIONS.find((o) => o.id === opt.id);
                  if (!option) return null;
                  return (
                    <RecommendationsAccordionCard
                      key={opt.id}
                      option={option}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                    />
                  );
                }
                if (isMarketplace) {
                  const option = MARKETPLACE_OPTIONS.find((o) => o.id === opt.id);
                  if (!option) return null;
                  return (
                    <MarketplaceAccordionCard
                      key={opt.id}
                      option={option}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                      autoIntegrate={panel.autoIntegrate}
                    />
                  );
                }
                if (isInventory) {
                  const option = INVENTORY_OPTIONS.find((o) => o.id === opt.id);
                  if (!option) return null;
                  return (
                    <InventoryAccordionCard
                      key={opt.id}
                      option={option}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                      autoIntegrate={panel.autoIntegrate}
                    />
                  );
                }
                if (isBrainstorm) {
                  const category = BRAINSTORM_CATEGORIES.find((c) => c.id === opt.id);
                  if (!category) return null;
                  return (
                    <BrainstormAccordionCard
                      key={opt.id}
                      category={category}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                    />
                  );
                }
                if (isSynthesize) {
                  return (
                    <GenerateCard
                      key={opt.id}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                      autoIntegrate={panel.autoIntegrate}
                    />
                  );
                }
                return (
                  <AccordionCard
                    key={opt.id}
                    label={opt.label}
                    action={opt.action}
                    content={opt.content}
                    isExpanded={panel.expandedCards.includes(opt.id)}
                    onToggle={() => onToggleCard(opt.id)}
                    onRemove={() => onRemoveCard(opt.id)}
                    autoFill={"autoFill" in tool && !!tool.autoFill}
                    autoIntegrate={panel.autoIntegrate}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  return <WorkspaceProvider><AppInner /></WorkspaceProvider>;
}

function AppInner() {
  const [openPanels, setOpenPanels] = useState<PanelState[]>([]);
  const [globalAutoIntegrate, setGlobalAutoIntegrate] = useState(false);
  const { location, setLocation, newSession } = useWorkspace();
  const [startingSession, setStartingSession] = useState(false);

  const toggleGlobalAutoIntegrate = useCallback(() => {
    setGlobalAutoIntegrate((prev) => {
      const next = !prev;
      setOpenPanels((panels) => panels.map((p) => ({ ...p, autoIntegrate: next })));
      return next;
    });
  }, []);

  const [locationInput, setLocationInput] = useState("");
  const [locationLoading, setLocationLoading] = useState(false);

  const applyReverseGeocode = useCallback(async (lat: number, lng: number) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
        { headers: { "Accept-Language": "en" } }
      );
      const data = await res.json() as {
        address?: { city?: string; town?: string; village?: string; county?: string; state?: string; country?: string; country_code?: string; };
        display_name?: string;
      };
      const addr = data.address || {};
      const city = addr.city || addr.town || addr.village || addr.county || addr.state || "";
      const country = addr.country || "";
      const countryCode = (addr.country_code || "").toUpperCase();
      const fallback = data.display_name ? data.display_name : `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      const display = [city, countryCode || country].filter(Boolean).join(", ") || fallback;
      setLocation({ lat, lng, display, city, country });
      setLocationInput(display);
    } catch {
      const display = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      setLocation({ lat, lng, display });
      setLocationInput(display);
    }
  }, [setLocation]);

  useEffect(() => {
    if (navigator.geolocation) {
      setLocationLoading(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          applyReverseGeocode(pos.coords.latitude, pos.coords.longitude)
            .finally(() => setLocationLoading(false));
        },
        () => { setLocationLoading(false); },
        { timeout: 10000, maximumAge: 300000 }
      );
    }
  }, [applyReverseGeocode]);

  const handleLocationSubmit = useCallback(async () => {
    const query = locationInput.trim();
    if (!query) { setLocation(null); return; }
    setLocationLoading(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`,
        { headers: { "Accept-Language": "en" } }
      );
      const results = await res.json() as Array<{ lat: string; lon: string; display_name: string; address?: { city?: string; town?: string; village?: string; county?: string; state?: string; country?: string; country_code?: string; } }>;
      if (results.length > 0) {
        const r = results[0];
        const addr = r.address || {};
        const city = addr.city || addr.town || addr.village || addr.county || addr.state || "";
        const country = addr.country || "";
        const countryCode = (addr.country_code || "").toUpperCase();
        const display = [city, countryCode || country].filter(Boolean).join(", ") || r.display_name;
        setLocation({ lat: parseFloat(r.lat), lng: parseFloat(r.lon), display, city, country });
        setLocationInput(display);
      }
    } catch { }
    setLocationLoading(false);
  }, [locationInput, setLocation]);

  const toggleTool = (toolName: string) => {
    setOpenPanels((prev) => {
      const exists = prev.find((p) => p.toolName === toolName);
      if (exists) return prev.filter((p) => p.toolName !== toolName);
      return [...prev, {
        toolName,
        optionsOpen: false,
        checkedItems: [],
        autoIntegrate: globalAutoIntegrate,
        expandedCards: [],
      }];
    });
  };

  const updatePanel = (toolName: string, updater: (p: PanelState) => PanelState) => {
    setOpenPanels((prev) => prev.map((p) => (p.toolName === toolName ? updater(p) : p)));
  };

  const N = openPanels.length;
  const GAP = 8; // px gap between windows

  return (
    <div className="h-screen bg-white flex flex-col font-sans overflow-hidden">
      <PipelineBridge />

      {/* ── Toolbar ── */}
      <div className="flex items-start gap-4 px-6 pt-4 pb-2 flex-wrap shrink-0">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = openPanels.some((p) => p.toolName === tool.name);
          return (
            <button key={tool.name} onClick={() => toggleTool(tool.name)} className="flex flex-col items-center gap-1.5 group">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-150 ${isActive ? "bg-[#6aaa1e] ring-2 ring-[#6aaa1e] ring-offset-1" : "bg-[#8dc63f] group-hover:bg-[#7ab535]"}`}>
                <Icon size={22} strokeWidth={1.75} color="#000" />
              </div>
              <span className={`text-[11px] leading-tight ${isActive ? "font-semibold text-[#5a9a18]" : "text-gray-700"}`}>
                {tool.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Workspace ── */}
      <div className="mx-4 mb-4 border border-gray-200 rounded flex flex-col flex-1 min-h-0">

        {/* Workspace header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200 shrink-0 bg-white">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border border-gray-300 rounded-sm" />
            <span className="text-sm font-semibold text-gray-800">Your Workspace</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleGlobalAutoIntegrate}
              title={globalAutoIntegrate ? "Auto-integrate on — click to disable" : "Auto-integrate off — click to enable"}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs border rounded transition-colors ${globalAutoIntegrate ? "border-[#8dc63f] bg-[#f0f8e8] text-[#4a7a10]" : "border-gray-200 text-gray-500 hover:bg-gray-50"}`}
            >
              <span className={`relative inline-flex h-3.5 w-6 items-center rounded-full transition-colors shrink-0 ${globalAutoIntegrate ? "bg-[#8dc63f]" : "bg-gray-300"}`}>
                <span className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white shadow transition-transform ${globalAutoIntegrate ? "translate-x-3" : "translate-x-0.5"}`} />
              </span>
              Auto-integrate
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1 text-xs border border-gray-200 rounded hover:bg-gray-50 text-gray-600">
              <RefreshCw size={11} className="text-blue-500" /> Syncing...
            </button>
            <div className="flex items-center gap-1 px-2 py-1 text-xs border border-gray-200 rounded bg-white">
              <MapPin size={11} className={location ? "text-[#6aaa1e] shrink-0" : "text-gray-400 shrink-0"} />
              <input
                type="text"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleLocationSubmit(); }}
                onBlur={handleLocationSubmit}
                placeholder={locationLoading ? "Detecting…" : "Enter location…"}
                disabled={locationLoading}
                className="w-32 bg-transparent outline-none text-gray-700 placeholder-gray-400 disabled:placeholder-gray-300"
              />
            </div>
            <button className="flex items-center gap-1 px-2.5 py-1 text-xs border border-gray-200 rounded hover:bg-gray-50 bg-[#f0f8e8] text-gray-600">
              <Search size={11} /> Search
            </button>
            <button
              onClick={async () => {
                setStartingSession(true);
                await newSession();
                setStartingSession(false);
              }}
              disabled={startingSession}
              title="Start a new session"
              className="flex items-center gap-1 px-2.5 py-1 text-xs border border-gray-200 rounded hover:bg-gray-50 text-gray-600 disabled:opacity-50"
            >
              <Plus size={11} /> New Session
            </button>
          </div>
        </div>

        {/* Canvas — gray desktop where windows live */}
        <div className="relative flex-1 min-h-0 bg-gray-100 overflow-hidden">
          {N === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-sm text-gray-400">Select a tool or action to get started</p>
            </div>
          ) : (
            openPanels.map((panel, i) => {
              const tool = TOOLS.find((t) => t.name === panel.toolName)!;
              // Each window: equal share of width minus gaps and edge padding
              // Total padding: 6px (3px each side). Total gaps: (N-1)*GAP
              const extraPerWindow = (6 + (N - 1) * GAP) / N;
              const leftOffset = 3 + i * GAP - i * extraPerWindow;

              return (
                <div
                  key={panel.toolName}
                  className="absolute top-3 bottom-3 bg-white border border-gray-200 rounded-lg shadow-md overflow-hidden"
                  style={{
                    width: `calc(${100 / N}% - ${extraPerWindow}px)`,
                    left: `calc(${i * (100 / N)}% + ${leftOffset}px)`,
                    transition: "left 0.2s ease, width 0.2s ease",
                  }}
                >
                  <ToolWindow
                    panel={panel}
                    tool={tool}
                    onClose={() => toggleTool(panel.toolName)}
                    onToggleOptions={() => updatePanel(panel.toolName, (p) => ({ ...p, optionsOpen: !p.optionsOpen }))}
                    onCheckItem={(id) =>
                      updatePanel(panel.toolName, (p) => ({
                        ...p,
                        checkedItems: p.checkedItems.includes(id)
                          ? p.checkedItems.filter((i) => i !== id)
                          : [...p.checkedItems, id],
                        expandedCards: p.checkedItems.includes(id)
                          ? p.expandedCards.filter((i) => i !== id)
                          : [...p.expandedCards, id],
                      }))
                    }
                    onToggleAutoIntegrate={() => updatePanel(panel.toolName, (p) => ({ ...p, autoIntegrate: !p.autoIntegrate }))}
                    onToggleCard={(id) =>
                      updatePanel(panel.toolName, (p) => ({
                        ...p,
                        expandedCards: p.expandedCards.includes(id)
                          ? p.expandedCards.filter((i) => i !== id)
                          : [...p.expandedCards, id],
                      }))
                    }
                    onRemoveCard={(id) =>
                      updatePanel(panel.toolName, (p) => ({
                        ...p,
                        checkedItems: p.checkedItems.filter((i) => i !== id),
                        expandedCards: p.expandedCards.filter((i) => i !== id),
                      }))
                    }
                  />
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
