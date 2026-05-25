import { useState, useCallback, useEffect } from "react";
import { ChevronDown, ChevronRight, X, TrendingUp, Users, Compass, Leaf, BarChart2, DollarSign, Activity } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";

// ── Geographic ecosystem context ───────────────────────────────────────────────

const GEO_ECOSYSTEM_CONTEXT: Record<string, {
  business: string; community: string; cultural: string; ecological: string;
  stakeholders?: string[];
}> = {
  "south africa":        { business: "JSE & SMME economy · B-BBEE compliance · formal + informal market duality", community: "Ubuntu collectivism · township economy · 11 official language communities", cultural: "Nguni / Sotho / Venda / Tsonga traditions · post-apartheid identity reconstruction", ecological: "Cape Floral Kingdom · water scarcity (Day Zero) · mining land rehabilitation", stakeholders: ["leaders", "youth", "ngos", "business"] },
  "zimbabwe":            { business: "Informal economy · diaspora remittances · agricultural base", community: "Extended family solidarity · church communities · informal trade networks", cultural: "Shona & Ndebele traditions · oral storytelling · Chimurenga heritage", ecological: "Hwange coal / wildlife tension · Zambezi basin · tobacco soil depletion", stakeholders: ["leaders", "elders", "youth", "ngos"] },
  "botswana":            { business: "Diamond-anchored economy · citizen enterprise programmes · Gaborone financial centre", community: "Kgotla consensus governance · clan networks · church communities", cultural: "Tswana traditions · Setswana language · Okavango cultural heritage", ecological: "Kalahari water scarcity · Okavango Delta · wildlife conservation", stakeholders: ["leaders", "elders", "youth", "business"] },
  "kenya":               { business: "M-Pesa mobile economy · NSE capital markets · East Africa regional trade hub", community: "Harambee mutual aid · 42+ ethnic groups · strong diaspora remittance network", cultural: "Swahili coast heritage · highland farming traditions · pan-African identity", ecological: "Rift Valley lake systems · savanna & montane ecosystems · Indian Ocean fisheries", stakeholders: ["youth", "business", "ngos", "leaders"] },
  "ethiopia":            { business: "State-led development · coffee & flower exports · industrial parks", community: "Edir & equb mutual-aid associations · 80+ ethnic groups · Orthodox church networks", cultural: "Ancient Ge'ez civilisation · Aksumite heritage · Amhara / Oromo / Tigrinya traditions", ecological: "Blue Nile headwaters · highland deforestation · Great Rift Valley biodiversity", stakeholders: ["leaders", "elders", "ngos", "youth"] },
  "tanzania":            { business: "Tourism & mining exports · Dar es Salaam port hub · East Africa corridor", community: "Ujamaa cooperative tradition · 120+ ethnic groups · Islamic & Christian networks", cultural: "Swahili language unity · zanzibar spice heritage · coastal Islamic arts", ecological: "Serengeti-Kilimanjaro corridor · Coral Coast · freshwater lakes", stakeholders: ["leaders", "youth", "ngos", "elders"] },
  "uganda":              { business: "Agriculture base (coffee, tea) · oil development · Kampala fintech emerging", community: "Clan & kingdom structures · faith communities · boda-boda entrepreneur networks", cultural: "Buganda kingdom heritage · 40+ ethnic nations · Nilotic & Bantu traditions", ecological: "Lake Victoria · Bwindi gorilla habitat · Nile headwaters", stakeholders: ["leaders", "youth", "business", "ngos"] },
  "rwanda":              { business: "RDB investment platform · clean-tech & tourism · regional ICT hub", community: "Gacaca justice culture · community umuganda · post-genocide cohesion", cultural: "Intore dance & art · Kinyarwanda language unity · Rwandan resilience narrative", ecological: "Congo-Nile ridge · gorilla sanctuary · 1000-hills terracing", stakeholders: ["leaders", "youth", "business"] },
  "nigeria":             { business: "NSE & oil economy · Lagos fintech hub · largest African consumer market (220M)", community: "Extended family networks · religious institutions (church / mosque) · Nollywood culture", cultural: "250+ ethnic groups · Yoruba / Igbo / Hausa traditions · masquerade & oral arts", ecological: "Niger Delta oil degradation · tropical rainforest · Sahel desertification", stakeholders: ["leaders", "youth", "business", "ngos", "media"] },
  "ghana":               { business: "Cocoa & gold exports · Accra fintech ecosystem · ECOWAS gateway", community: "Chieftaincy structures · Akan family systems · market women networks", cultural: "Kente & Adinkra symbolism · Akan / Ewe / Ga / Dagbani traditions · pan-African heritage site", ecological: "Volta River basin · tropical forest depletion · Atlantic fisheries", stakeholders: ["leaders", "business", "youth", "media"] },
  "senegal":             { business: "Teranga hospitality economy · Dakar West Africa hub · agriculture & fishing", community: "Mouride brotherhood networks · age-group solidarity · women's tontine groups", cultural: "Wolof / Serer / Pulaar traditions · Griot storytelling · Islamic mysticism (Sufi)", ecological: "Senegal River valley · Casamance forest · Sahelian degradation", stakeholders: ["leaders", "elders", "ngos", "youth"] },
  "ivory coast":         { business: "Cocoa & rubber exports · Abidjan financial hub · UEMOA gateway", community: "Chieftaincy systems · diaspora investment · youth urban networks", cultural: "Akan / Bété / Manding traditions · Abouré ancestral lands · griot music", ecological: "Côte Taï forest remnant · Comoé basin · coastal lagoons", stakeholders: ["leaders", "youth", "business", "ngos"] },
  "egypt":               { business: "Suez Canal revenues · Cairo startup ecosystem · MSME manufacturing base", community: "Extended family (ahle) networks · Al-Azhar Islamic institutions · Coptic communities", cultural: "Pharaonic & Islamic heritage · Arabic literary tradition · Nubian music", ecological: "Nile water dependency · Sinai biodiversity · Mediterranean fisheries", stakeholders: ["leaders", "youth", "business", "media"] },
  "morocco":             { business: "OCP phosphate group · Casablanca financial hub · Morocco-Africa gateway", community: "Amazigh tribal networks · Sufi brotherhoods · diaspora in Europe", cultural: "Amazigh / Arab / Andalusian heritage · zellige & calligraphy arts", ecological: "Atlas water towers · Sahara desertification frontier · Atlantic fisheries", stakeholders: ["leaders", "youth", "ngos", "elders"] },
  "india":               { business: "Startup unicorn ecosystem (UPI, fintech) · MSME manufacturing · IT services exports", community: "Joint family systems · caste-linked networks · diaspora (NRI) remittances", cultural: "22+ official languages · classical dance & music · pluralist religious traditions", ecological: "Monsoon dependency · Ganges-Yamuna pollution · Western Ghats biodiversity", stakeholders: ["leaders", "youth", "business", "elders", "ngos"] },
  "indonesia":           { business: "Commodity (palm oil, coal) exports · Tokopedia/Gojek digital economy · archipelago trade", community: "Gotong royong mutual aid · 300+ ethnic groups · Islamic community organisations", cultural: "Wayang puppet, batik & gamelan traditions · Hindu-Buddhist-Islamic synthesis", ecological: "Rainforest depletion · coral triangle · peatland fires", stakeholders: ["leaders", "youth", "business", "ngos"] },
  "brazil":              { business: "Agribusiness powerhouse · São Paulo financial hub · fintech (Nubank, Stone)", community: "Extended family networks · evangelical church communities · neighbourhood associations (associações)", cultural: "Afro-Brazilian traditions · indigenous nations · carnival / capoeira / samba identity", ecological: "Amazon deforestation · Pantanal wetlands · Atlantic Forest remnants", stakeholders: ["leaders", "youth", "ngos", "media", "business"] },
  "colombia":            { business: "Coffee, flowers & coal exports · Medellín tech innovation · growing startup scene", community: "Extended family & compadrazgo networks · church communities · returnee diaspora", cultural: "Afro-Colombian & indigenous traditions · magical realism literature · vallenato music", ecological: "Pacific & Amazon biodiversity · Andean water towers · páramo ecosystems", stakeholders: ["leaders", "youth", "ngos", "business"] },
  "mexico":              { business: "Manufacturing near-shoring · USMCA trade · Monterrey industrial hub", community: "Family remittances from USA · ejido land communities · tequio mutual aid", cultural: "Mesoamerican civilisations heritage · Day of the Dead · mariachi & muralist traditions", ecological: "Sierra Madre water towers · Gulf of Mexico fisheries · Chihuahuan Desert", stakeholders: ["leaders", "youth", "media", "ngos"] },
  "united arab emirates":{ business: "Abu Dhabi sovereign wealth · Dubai trade & logistics hub · startup / venture ecosystem", community: "Expat majority (89%) · tribal family networks · Islamic community institutions", cultural: "Bedouin heritage · Islamic arts & architecture · modern Arab identity", ecological: "Desertification · Persian Gulf marine ecosystems · desalination water dependency", stakeholders: ["leaders", "business", "youth"] },
  "saudi arabia":        { business: "Aramco-anchored economy · Vision 2030 diversification · PIF sovereign wealth", community: "Tribal family networks · mosque communities · expatriate workforce", cultural: "Islamic heritage (Mecca/Medina) · Bedouin traditions · NEOM modernity", ecological: "Arabian Desert water scarcity · Red Sea coral reefs · date palm agriculture", stakeholders: ["leaders", "youth", "business"] },
  "jordan":              { business: "Phosphate exports · Dead Sea tourism · Amman fintech & outsourcing hub", community: "Tribal & refugee community duality · Islamic & Christian co-existence · Jordan River Valley farming", cultural: "Nabataean & Islamic heritage · Petra stone art · Levantine music & cuisine", ecological: "Jordan River depletion · Dead Sea shrinkage · arid highland conservation", stakeholders: ["leaders", "ngos", "youth", "business"] },
  "united kingdom":      { business: "London capital markets · creative industries · fintech & clean-tech sectors", community: "Multicultural urban communities · voluntary sector · trade union networks", cultural: "British-Caribbean / British-Asian / Celtic & Anglo heritage · museum culture", ecological: "Net-zero 2050 targets · peatland restoration · North Sea energy transition", stakeholders: ["business", "media", "ngos", "youth"] },
  "united states":       { business: "Silicon Valley VC ecosystem · NYSE/NASDAQ capital markets · SBDC network", community: "Religious congregation networks · community development corporations · diaspora communities", cultural: "Multi-ethnic identity mosaic · civil rights heritage · indigenous nations", ecological: "Climate adaptation (wildfire/flood) · Great Plains agriculture · Great Lakes freshwater", stakeholders: ["business", "media", "ngos", "youth", "leaders"] },
  "canada":              { business: "Energy & mining exports · Toronto financial hub · clean-tech ecosystem", community: "Multicultural immigration networks · indigenous nations · French-English duality", cultural: "First Nations, Métis & Inuit heritage · francophone culture · multiculturalism policy", ecological: "Boreal forest conservation · Great Lakes · Arctic sovereignty", stakeholders: ["business", "ngos", "youth", "leaders", "elders"] },
  "australia":           { business: "Mining & agri exports · Sydney/Melbourne financial hubs · green energy transition", community: "Multicultural migration communities · indigenous land-council networks · rural town solidarity", cultural: "Aboriginal & Torres Strait Islander traditions · settler colonial heritage", ecological: "Great Barrier Reef · bushfire management · Murray-Darling water basin", stakeholders: ["business", "ngos", "youth", "elders"] },
};

function lookupGeoEcosystem(location: { country?: string; display?: string; city?: string } | null) {
  if (!location) return null;
  const needle = `${(location.country || "").toLowerCase()} ${(location.display || "").toLowerCase()}`;
  for (const [key, data] of Object.entries(GEO_ECOSYSTEM_CONTEXT)) {
    if (needle.includes(key)) return data;
  }
  return null;
}

// ── Lens → domain score calculator (mirrors PipelineBridge, runs inside card effects) ──

const LENS_DOMAIN_MAP: Record<string, { domain: string; weight: number }[]> = {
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

function computeDomainScore(domain: string, cards: { lens: string }[]): number {
  let sum = 0, count = 0;
  cards.forEach((card) => {
    (LENS_DOMAIN_MAP[card.lens] || []).forEach(({ domain: d, weight }) => {
      if (d === domain) { sum += weight; count += 1; }
    });
  });
  return count > 0 ? Math.min(4, sum / count) : 0;
}

function GeoContextNote({ text }: { text: string }) {
  return (
    <div className="mb-2.5 p-2 rounded bg-slate-50 border border-slate-100">
      <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Regional context</p>
      <p className="text-[10px] text-slate-600 leading-relaxed">{text}</p>
    </div>
  );
}

export interface EcosystemCard {
  id: string;
  label: string;
  type: "business" | "community" | "cultural" | "ecological" | "competitor" | "pricing" | "demand";
  description: string;
}

export const ECOSYSTEM_CARDS: EcosystemCard[] = [
  { id: "business-intel",       label: "Business Intelligence",  type: "business",    description: "" },
  { id: "community-intel",      label: "Community Intelligence", type: "community",   description: "" },
  { id: "cultural-intel",       label: "Cultural Intelligence",  type: "cultural",    description: "" },
  { id: "ecological-intel",     label: "Ecological Intelligence",type: "ecological",  description: "" },
  { id: "competitor-analysis",  label: "Competitor Analysis",    type: "competitor",  description: "" },
  { id: "pricing-strategy",     label: "Pricing Strategy",       type: "pricing",     description: "" },
  { id: "demand-signals",       label: "Demand Signals",         type: "demand",      description: "" },
];

// ── Accordion shell ────────────────────────────────────────────────────────────

interface CardProps { isExpanded: boolean; onToggle: () => void; onRemove: () => void; }

function AccordionShell({ icon, label, isExpanded, onToggle, onRemove, children }: {
  icon: React.ReactNode; label: string;
  isExpanded: boolean; onToggle: () => void; onRemove: () => void; children: React.ReactNode;
}) {
  return (
    <div className="border border-gray-200 rounded-md overflow-hidden mb-2 bg-white">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={12} className="text-gray-400 shrink-0" />
            : <ChevronRight size={12} className="text-gray-400 shrink-0" />}
          {icon}
          <span className="text-[11px] font-semibold text-gray-800">{label}</span>
        </button>
        <button onClick={onRemove} className="text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={11} />
        </button>
      </div>
      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-3">
          {children}
        </div>
      )}
    </div>
  );
}

// ── Business Intelligence — Radar / Spider Chart ───────────────────────────────

const BIZ_DOMAINS = [
  { id: "market",      label: "Market" },
  { id: "validation",  label: "Validation" },
  { id: "competition", label: "Competition" },
  { id: "revenue",     label: "Revenue" },
  { id: "customer",    label: "Customer" },
];

const SIGNAL_LABELS = ["—", "Low", "Moderate", "High", "Peak"];

function RadarChart({ levels, onSet }: { levels: Record<string, number>; onSet: (id: string, lvl: number) => void }) {
  const CX = 90, CY = 90, R = 62;
  const n = BIZ_DOMAINS.length;
  const angle = (i: number) => (i * 2 * Math.PI) / n - Math.PI / 2;
  const pt = (i: number, lvl: number) => ({
    x: CX + (lvl / 4) * R * Math.cos(angle(i)),
    y: CY + (lvl / 4) * R * Math.sin(angle(i)),
  });
  const labelPt = (i: number) => ({
    x: CX + (R + 20) * Math.cos(angle(i)),
    y: CY + (R + 20) * Math.sin(angle(i)),
  });
  const polyPoints = BIZ_DOMAINS.map((d, i) => { const p = pt(i, levels[d.id] || 0); return `${p.x},${p.y}`; }).join(" ");
  const gridRings = [1, 2, 3, 4];

  return (
    <svg width="180" height="180" viewBox="0 0 180 180" className="mx-auto block">
      {gridRings.map((lvl) => {
        const pts = BIZ_DOMAINS.map((_, i) => { const p = pt(i, lvl); return `${p.x},${p.y}`; }).join(" ");
        return <polygon key={lvl} points={pts} fill="none" stroke="#e2e8f0" strokeWidth={lvl === 4 ? 1.5 : 1} />;
      })}
      {BIZ_DOMAINS.map((d, i) => { const outer = pt(i, 4); return <line key={d.id} x1={CX} y1={CY} x2={outer.x} y2={outer.y} stroke="#e2e8f0" strokeWidth="1" />; })}
      <polygon points={polyPoints} fill="rgba(37,99,235,0.12)" stroke="#2563eb" strokeWidth="1.5" strokeLinejoin="round" />
      {BIZ_DOMAINS.map((d, i) => { const lvl = levels[d.id] || 0; if (lvl === 0) return null; const p = pt(i, lvl); return <circle key={d.id} cx={p.x} cy={p.y} r="4" fill="#2563eb" stroke="white" strokeWidth="1.5" />; })}
      {BIZ_DOMAINS.map((d, i) => [1, 2, 3, 4].map((lvl) => { const p = pt(i, lvl); const current = levels[d.id] || 0; return <circle key={`${d.id}-${lvl}`} cx={p.x} cy={p.y} r="9" fill="transparent" className="cursor-pointer" onClick={() => onSet(d.id, current === lvl ? 0 : lvl)} />; }))}
      {BIZ_DOMAINS.map((d, i) => { const lp = labelPt(i); const lvl = levels[d.id] || 0; return <text key={d.id} x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="middle" fontSize="9" fontWeight={lvl > 0 ? "700" : "500"} fill={lvl > 0 ? "#1e40af" : "#94a3b8"} fontFamily="ui-sans-serif, system-ui, sans-serif">{d.label}</text>; })}
      <text x={CX} y={CY - 6} textAnchor="middle" fontSize="8" fill="#94a3b8" fontFamily="ui-sans-serif, system-ui, sans-serif">Signal</text>
      <text x={CX} y={CY + 6} textAnchor="middle" fontSize="8" fill="#94a3b8" fontFamily="ui-sans-serif, system-ui, sans-serif">Strength</text>
    </svg>
  );
}

function BusinessCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText, setEcosystemScore, insightCards, location } = useWorkspace();
  const [levels, setLevels] = useState<Record<string, number>>(Object.fromEntries(BIZ_DOMAINS.map((d) => [d.id, 0])));
  const geoCtx = lookupGeoEcosystem(location);
  const insightSig = insightCards.length > 0 ? insightCards[0].id : "";

  // Compute score directly from insightCards — avoids cross-effect timing race with PipelineBridge
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const score = computeDomainScore("business", insightCards);
    if (score === 0) return;
    const lvl = Math.min(4, Math.max(1, Math.round(score)));
    const newLevels = Object.fromEntries(BIZ_DOMAINS.map((d) => [d.id, lvl]));
    setLevels(newLevels);
    const parts = BIZ_DOMAINS.map((d) => `${d.label}: ${SIGNAL_LABELS[lvl]}`);
    setIntegrationText("business-intel", `Business Intelligence\n${parts.join("\n")}`);
    setEcosystemScore("business", score);
  }, [insightSig]);

  const handleSet = useCallback((id: string, val: number) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: val };
      const parts = BIZ_DOMAINS.filter((d) => next[d.id] > 0).map((d) => `${d.label}: ${SIGNAL_LABELS[next[d.id]]}`);
      setIntegrationText("business-intel", parts.length ? `Business Intelligence\n${parts.join("\n")}` : "");
      setEcosystemScore("business", Object.values(next).reduce((a, b) => a + b, 0) / BIZ_DOMAINS.length);
      return next;
    });
  }, [setIntegrationText, setEcosystemScore]);

  const active = Object.values(levels).filter(Boolean).length;
  return (
    <AccordionShell icon={<TrendingUp size={11} className="text-slate-500 shrink-0" />}
      label="Business Intelligence" isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      {geoCtx && <GeoContextNote text={geoCtx.business} />}
      <RadarChart levels={levels} onSet={handleSet} />
      <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1">
        {BIZ_DOMAINS.map((d) => { const lvl = levels[d.id]; return lvl > 0 ? <span key={d.id} className="text-[9px] text-slate-600 font-medium"><span className="text-blue-700 font-bold">{d.label}</span> · {SIGNAL_LABELS[lvl]}</span> : null; })}
        {active === 0 && <span className="text-[9px] text-gray-400">Click an axis point to set signal strength</span>}
      </div>
    </AccordionShell>
  );
}

// ── Community Intelligence ─────────────────────────────────────────────────────

const SENTIMENT_SEGMENTS = [
  { id: "declining", label: "Declining", color: "#dc2626", dim: "#fca5a5" },
  { id: "neutral",   label: "Neutral",   color: "#d97706", dim: "#fcd34d" },
  { id: "growing",   label: "Growing",   color: "#059669", dim: "#6ee7b7" },
];

const STAKEHOLDERS = [
  { id: "leaders", label: "Leaders" }, { id: "youth",    label: "Youth" },
  { id: "elders",  label: "Elders" },  { id: "media",    label: "Media" },
  { id: "ngos",    label: "NGOs" },    { id: "business", label: "Business" },
];

function DonutChart({ selected, onSelect }: { selected: string | null; onSelect: (id: string) => void }) {
  const CX = 70, CY = 70, OR = 58, IR = 32;
  const total = 3;
  const gap = 2;
  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const arcPath = (startDeg: number, endDeg: number, active: boolean) => {
    const oR = active ? OR + 4 : OR;
    const s = toRad(startDeg + gap / 2); const e = toRad(endDeg - gap / 2);
    const x1 = CX + oR * Math.cos(s), y1 = CY + oR * Math.sin(s);
    const x2 = CX + oR * Math.cos(e), y2 = CY + oR * Math.sin(e);
    const x3 = CX + IR * Math.cos(e), y3 = CY + IR * Math.sin(e);
    const x4 = CX + IR * Math.cos(s), y4 = CY + IR * Math.sin(s);
    const large = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${oR} ${oR} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${IR} ${IR} 0 ${large} 0 ${x4} ${y4} Z`;
  };
  const segDeg = 360 / total;
  const activeSeg = SENTIMENT_SEGMENTS.find((s) => s.id === selected);
  return (
    <svg width="140" height="140" viewBox="0 0 140 140" className="mx-auto block">
      {SENTIMENT_SEGMENTS.map((seg, i) => {
        const start = i * segDeg, end = start + segDeg, isActive = selected === seg.id;
        return <path key={seg.id} d={arcPath(start, end, isActive)} fill={isActive ? seg.color : seg.dim} className="cursor-pointer transition-all duration-200" style={{ filter: isActive ? "drop-shadow(0 2px 4px rgba(0,0,0,0.2))" : undefined }} onClick={() => onSelect(seg.id)} />;
      })}
      {SENTIMENT_SEGMENTS.map((seg, i) => {
        const midDeg = i * segDeg + segDeg / 2, midRad = toRad(midDeg), lr = (OR + IR) / 2 + 2;
        const lx = CX + lr * Math.cos(midRad), ly = CY + lr * Math.sin(midRad);
        return <text key={seg.id} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize="8.5" fontWeight="600" fill="white" fontFamily="ui-sans-serif, system-ui, sans-serif" className="pointer-events-none select-none">{seg.label}</text>;
      })}
      <circle cx={CX} cy={CY} r={IR - 2} fill="white" />
      <text x={CX} y={CY - 4} textAnchor="middle" fontSize="9" fill={activeSeg?.color ?? "#94a3b8"} fontWeight="700" fontFamily="ui-sans-serif, system-ui, sans-serif" className="pointer-events-none">{activeSeg ? "●" : "○"}</text>
      <text x={CX} y={CY + 7} textAnchor="middle" fontSize="8" fill="#6b7280" fontFamily="ui-sans-serif, system-ui, sans-serif" className="pointer-events-none">{activeSeg ? activeSeg.label : "Sentiment"}</text>
    </svg>
  );
}

function StakeholderHeatmap({ active, onToggle }: { active: Set<string>; onToggle: (id: string) => void }) {
  return (
    <div>
      <div className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5 text-center">Stakeholder Exposure</div>
      <div className="grid grid-cols-3 gap-1">
        {STAKEHOLDERS.map(({ id, label }) => {
          const on = active.has(id);
          return <button key={id} onClick={() => onToggle(id)} className="rounded-sm py-2 text-[9px] font-semibold transition-all duration-150 cursor-pointer border" style={{ backgroundColor: on ? "#1e3a8a" : "#f1f5f9", color: on ? "#fff" : "#64748b", borderColor: on ? "#1e3a8a" : "#e2e8f0" }}>{label}</button>;
        })}
      </div>
    </div>
  );
}

function CommunityCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText, setEcosystemScore, insightCards, location } = useWorkspace();
  const [sentiment, setSentiment] = useState<string | null>(null);
  const [active, setActive] = useState<Set<string>>(new Set());
  const geoCtx = lookupGeoEcosystem(location);
  const insightSig = insightCards.length > 0 ? insightCards[0].id : "";

  // Compute score directly from insightCards — avoids cross-effect timing race with PipelineBridge
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const score = computeDomainScore("community", insightCards);
    if (score === 0) return;
    const newSentiment = score >= 3 ? "growing" : "neutral";
    setSentiment(newSentiment);
    const geoStakeholders = geoCtx?.stakeholders;
    const count = Math.min(STAKEHOLDERS.length, Math.round(score) + 1);
    const selected = geoStakeholders
      ? new Set(geoStakeholders)
      : new Set(STAKEHOLDERS.slice(0, count).map((s) => s.id));
    setActive(selected);
    const sentLabel = SENTIMENT_SEGMENTS.find((x) => x.id === newSentiment)?.label ?? newSentiment;
    const stkLabels = STAKEHOLDERS.filter((s) => selected.has(s.id)).map((s) => s.label).join(", ");
    setIntegrationText("community-intel", `Community Intelligence\nSentiment: ${sentLabel}\nStakeholders: ${stkLabels}`);
    setEcosystemScore("community", score);
  }, [insightSig]);

  const sync = useCallback((s: string | null, a: Set<string>) => {
    const parts: string[] = [];
    if (s) parts.push(`Sentiment: ${SENTIMENT_SEGMENTS.find((x) => x.id === s)?.label}`);
    if (a.size) parts.push(`Stakeholders: ${[...a].join(", ")}`);
    setIntegrationText("community-intel", parts.length ? `Community Intelligence\n${parts.join("\n")}` : "");
    setEcosystemScore("community", (s ? 1 : 0) * 2 + Math.min(a.size, 2));
  }, [setIntegrationText, setEcosystemScore]);

  const pickSentiment = (id: string) => { const next = sentiment === id ? null : id; setSentiment(next); sync(next, active); };
  const toggleStakeholder = (id: string) => { setActive((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); sync(sentiment, next); return next; }); };
  return (
    <AccordionShell icon={<Users size={11} className="text-slate-500 shrink-0" />}
      label="Community Intelligence" isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      {geoCtx && <GeoContextNote text={geoCtx.community} />}
      <div className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5 text-center">Community Sentiment</div>
      <DonutChart selected={sentiment} onSelect={pickSentiment} />
      <div className="mt-3"><StakeholderHeatmap active={active} onToggle={toggleStakeholder} /></div>
    </AccordionShell>
  );
}

// ── Cultural Intelligence — Venn Diagram ──────────────────────────────────────

const CULTURAL_LENSES = [
  { id: "values",     label: "Values",     cx: 68,  cy: 55 },
  { id: "practices",  label: "Practices",  cx: 112, cy: 55 },
  { id: "narratives", label: "Narratives", cx: 68,  cy: 95 },
  { id: "tensions",   label: "Tensions",   cx: 112, cy: 95 },
];
const LENS_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b"];
const INTENSITY_LABELS = ["", "Low", "Med", "High"];

function VennDiagram({ levels, onCycle }: { levels: Record<string, number>; onCycle: (id: string) => void }) {
  const R = 36;
  return (
    <svg width="180" height="155" viewBox="0 0 180 155" className="mx-auto block">
      {CULTURAL_LENSES.map((lens, i) => {
        const lvl = levels[lens.id]; const color = LENS_COLORS[i];
        return (
          <g key={lens.id}>
            <circle cx={lens.cx} cy={lens.cy} r={R} fill={color} fillOpacity={lvl === 0 ? 0.06 : lvl === 1 ? 0.2 : lvl === 2 ? 0.38 : 0.58} stroke={color} strokeOpacity={lvl === 0 ? 0.3 : 0.85} strokeWidth={lvl > 0 ? 2 : 1} className="cursor-pointer transition-all duration-200" onClick={() => onCycle(lens.id)} />
            <text x={lens.cx} y={lens.cy - 5} textAnchor="middle" dominantBaseline="middle" fontSize="9" fontWeight="600" fill={lvl > 0 ? color : "#94a3b8"} fontFamily="ui-sans-serif, system-ui, sans-serif" className="pointer-events-none select-none">{lens.label}</text>
            {lvl > 0 && <text x={lens.cx} y={lens.cy + 9} textAnchor="middle" dominantBaseline="middle" fontSize="8" fontWeight="700" fill={color} fontFamily="ui-sans-serif, system-ui, sans-serif" className="pointer-events-none select-none">{INTENSITY_LABELS[lvl]}</text>}
          </g>
        );
      })}
      <text x={90} y={148} textAnchor="middle" fontSize="8" fill="#cbd5e1" fontFamily="ui-sans-serif, system-ui, sans-serif" className="select-none">Click a circle to set intensity</text>
    </svg>
  );
}

function CulturalCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText, setEcosystemScore, insightCards, location } = useWorkspace();
  const [levels, setLevels] = useState<Record<string, number>>(Object.fromEntries(CULTURAL_LENSES.map((l) => [l.id, 0])));
  const geoCtx = lookupGeoEcosystem(location);
  const insightSig = insightCards.length > 0 ? insightCards[0].id : "";

  // Compute score directly from insightCards — avoids cross-effect timing race with PipelineBridge
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const score = computeDomainScore("cultural", insightCards);
    if (score === 0) return;
    const lvl = Math.min(3, Math.max(1, Math.round(score)));
    const newLevels = Object.fromEntries(CULTURAL_LENSES.map((l) => [l.id, lvl]));
    setLevels(newLevels);
    const parts = CULTURAL_LENSES.map((l) => `${l.label}: ${INTENSITY_LABELS[lvl]}`);
    setIntegrationText("cultural-intel", `Cultural Intelligence\n${parts.join("\n")}`);
    setEcosystemScore("cultural", score);
  }, [insightSig]);

  const cycle = useCallback((id: string) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: (prev[id] + 1) % 4 };
      const parts = CULTURAL_LENSES.filter((l) => next[l.id] > 0).map((l) => `${l.label}: ${INTENSITY_LABELS[next[l.id]]}`);
      setIntegrationText("cultural-intel", parts.length ? `Cultural Intelligence\n${parts.join("\n")}` : "");
      setEcosystemScore("cultural", Object.values(next).reduce((a, b) => a + b, 0) / CULTURAL_LENSES.length);
      return next;
    });
  }, [setIntegrationText, setEcosystemScore]);

  return (
    <AccordionShell icon={<Compass size={11} className="text-slate-500 shrink-0" />}
      label="Cultural Intelligence" isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      {geoCtx && <GeoContextNote text={geoCtx.cultural} />}
      <VennDiagram levels={levels} onCycle={cycle} />
    </AccordionShell>
  );
}

// ── Ecological Intelligence — Heatmap ─────────────────────────────────────────

const ECO_AREAS = [
  { id: "climate",      label: "Climate" },
  { id: "biodiversity", label: "Biodiversity" },
  { id: "resources",    label: "Resources" },
  { id: "social",       label: "Social" },
];
const ECO_COLS = ["None", "Low", "Medium", "High", "Critical"];
const CELL_COLORS: Record<number, string> = { 0: "#f1f5f9", 1: "#d1fae5", 2: "#fef9c3", 3: "#fed7aa", 4: "#fecaca" };
const CELL_TEXT: Record<number, string> = { 0: "#cbd5e1", 1: "#065f46", 2: "#854d0e", 3: "#9a3412", 4: "#991b1b" };

function EcologicalHeatmap({ levels, onSet }: { levels: Record<string, number>; onSet: (id: string, val: number) => void }) {
  return (
    <div>
      <div className="grid mb-1" style={{ gridTemplateColumns: "72px repeat(5, 1fr)" }}>
        <div />
        {ECO_COLS.map((col) => <div key={col} className="text-[8px] font-semibold text-gray-400 text-center uppercase tracking-wide py-0.5">{col}</div>)}
      </div>
      <div className="space-y-1">
        {ECO_AREAS.map(({ id, label }) => {
          const selected = levels[id];
          return (
            <div key={id} className="grid items-center gap-0.5" style={{ gridTemplateColumns: "72px repeat(5, 1fr)" }}>
              <div className="text-[10px] font-semibold text-gray-600 truncate pr-1">{label}</div>
              {[0, 1, 2, 3, 4].map((col) => (
                <button key={col} onClick={() => onSet(id, selected === col ? 0 : col)} className="h-7 rounded-sm border transition-all duration-150 cursor-pointer text-[8px] font-bold"
                  style={{ backgroundColor: selected === col ? CELL_COLORS[col] : "#f8fafc", borderColor: selected === col ? (col === 0 ? "#e2e8f0" : CELL_TEXT[col]) : "#e2e8f0", color: selected === col ? CELL_TEXT[col] : "#d1d5db", boxShadow: selected === col && col > 0 ? `inset 0 0 0 1px ${CELL_TEXT[col]}30` : undefined }}>
                  {col === 0 ? "—" : ""}
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-center gap-1">
        {[1, 2, 3, 4].map((lvl) => (
          <div key={lvl} className="flex items-center gap-0.5">
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: CELL_COLORS[lvl], border: `1px solid ${CELL_TEXT[lvl]}40` }} />
            <span className="text-[8px] text-gray-400">{ECO_COLS[lvl]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function EcologicalCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText, setEcosystemScore, insightCards, location } = useWorkspace();
  const [levels, setLevels] = useState<Record<string, number>>(Object.fromEntries(ECO_AREAS.map((a) => [a.id, 0])));
  const geoCtx = lookupGeoEcosystem(location);
  const insightSig = insightCards.length > 0 ? insightCards[0].id : "";

  // Compute score directly from insightCards — avoids cross-effect timing race with PipelineBridge
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const score = computeDomainScore("ecological", insightCards);
    if (score === 0) return;
    const lvl = Math.min(4, Math.max(1, Math.round(score)));
    const newLevels = Object.fromEntries(ECO_AREAS.map((a) => [a.id, lvl]));
    setLevels(newLevels);
    const parts = ECO_AREAS.map((a) => `${a.label}: ${ECO_COLS[lvl]} impact`);
    setIntegrationText("ecological-intel", `Ecological Intelligence\n${parts.join("\n")}`);
    setEcosystemScore("ecological", score);
  }, [insightSig]);

  const handleSet = useCallback((id: string, val: number) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: val };
      const parts = ECO_AREAS.filter((a) => next[a.id] > 0).map((a) => `${a.label}: ${ECO_COLS[next[a.id]]} impact`);
      setIntegrationText("ecological-intel", parts.length ? `Ecological Intelligence\n${parts.join("\n")}` : "");
      setEcosystemScore("ecological", Object.values(next).reduce((a, b) => a + b, 0) / ECO_AREAS.length);
      return next;
    });
  }, [setIntegrationText, setEcosystemScore]);

  return (
    <AccordionShell icon={<Leaf size={11} className="text-slate-500 shrink-0" />}
      label="Ecological Intelligence" isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      {geoCtx && <GeoContextNote text={geoCtx.ecological} />}
      <EcologicalHeatmap levels={levels} onSet={handleSet} />
    </AccordionShell>
  );
}

// ── Competitor Analysis ────────────────────────────────────────────────────────

const COMP_DIMS = [
  { id: "price",      label: "Price" },
  { id: "quality",    label: "Quality" },
  { id: "reach",      label: "Reach" },
  { id: "innovation", label: "Innovation" },
];
const COMP_LEVELS = ["—", "Low", "Med", "High"];
const COMP_COLORS: Record<number, string> = { 0: "#f1f5f9", 1: "#fee2e2", 2: "#fef9c3", 3: "#dcfce7" };
const COMP_TEXT: Record<number, string> = { 0: "#cbd5e1", 1: "#b91c1c", 2: "#854d0e", 3: "#166534" };

function CompetitorCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [competitors, setCompetitors] = useState<Array<{ id: string; name: string; ratings: Record<string, number> }>>([]);
  const [input, setInput] = useState("");

  const addCompetitor = () => {
    const name = input.trim();
    if (!name) return;
    setCompetitors((prev) => {
      const next = [...prev, { id: crypto.randomUUID(), name, ratings: Object.fromEntries(COMP_DIMS.map((d) => [d.id, 0])) }];
      syncToWorkspace(next);
      return next;
    });
    setInput("");
  };

  const setRating = (compId: string, dimId: string, val: number) => {
    setCompetitors((prev) => {
      const next = prev.map((c) => c.id === compId ? { ...c, ratings: { ...c.ratings, [dimId]: c.ratings[dimId] === val ? 0 : val } } : c);
      syncToWorkspace(next);
      return next;
    });
  };

  const removeCompetitor = (compId: string) => {
    setCompetitors((prev) => { const next = prev.filter((c) => c.id !== compId); syncToWorkspace(next); return next; });
  };

  const syncToWorkspace = (list: typeof competitors) => {
    if (!list.length) { setIntegrationText("competitor-analysis", ""); return; }
    const lines = list.map((c) => {
      const rated = COMP_DIMS.filter((d) => c.ratings[d.id] > 0).map((d) => `${d.label}: ${COMP_LEVELS[c.ratings[d.id]]}`);
      return `${c.name}${rated.length ? ` — ${rated.join(", ")}` : ""}`;
    });
    setIntegrationText("competitor-analysis", `Competitor Analysis\n${lines.join("\n")}`);
  };

  return (
    <AccordionShell icon={<BarChart2 size={11} className="text-slate-500 shrink-0" />}
      label="Competitor Analysis" isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      <div className="flex gap-1.5 mb-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addCompetitor()}
          placeholder="Add competitor name…"
          className="flex-1 text-[11px] border border-gray-200 rounded px-2 py-1 outline-none focus:border-[#8dc63f]"
        />
        <button onClick={addCompetitor} className="px-2 py-1 text-[11px] font-medium bg-[#8dc63f] text-black rounded hover:bg-[#7ab535] transition-colors">Add</button>
      </div>

      {competitors.length === 0 && (
        <p className="text-[10px] text-gray-400 text-center py-2">Add competitors to track and compare them.</p>
      )}

      <div className="space-y-3">
        {competitors.map((comp) => (
          <div key={comp.id} className="border border-gray-100 rounded p-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-gray-800">{comp.name}</span>
              <button onClick={() => removeCompetitor(comp.id)} className="text-gray-300 hover:text-gray-500">
                <X size={10} />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {COMP_DIMS.map((dim) => {
                const val = comp.ratings[dim.id];
                return (
                  <div key={dim.id} className="text-center">
                    <div className="text-[8px] text-gray-400 mb-0.5">{dim.label}</div>
                    <div className="flex flex-col gap-0.5">
                      {[3, 2, 1].map((lvl) => (
                        <button key={lvl} onClick={() => setRating(comp.id, dim.id, lvl)}
                          className="w-full h-4 rounded-sm text-[7px] font-bold border transition-all"
                          style={{ backgroundColor: val === lvl ? COMP_COLORS[lvl] : "#f8fafc", color: val === lvl ? COMP_TEXT[lvl] : "#d1d5db", borderColor: val === lvl ? COMP_TEXT[lvl] + "60" : "#e2e8f0" }}>
                          {COMP_LEVELS[lvl]}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </AccordionShell>
  );
}

// ── Pricing Strategy ──────────────────────────────────────────────────────────

const PRICE_POSITIONS = [
  { id: "penetration", label: "Penetration",  desc: "Price low to capture market share quickly.", color: "#0ea5e9" },
  { id: "value",       label: "Value",         desc: "Competitive price with strong perceived value.", color: "#10b981" },
  { id: "premium",     label: "Premium",       desc: "Higher price signals quality and exclusivity.", color: "#8b5cf6" },
  { id: "luxury",      label: "Luxury",        desc: "Price is part of the brand — access over volume.", color: "#f59e0b" },
];

function PricingCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [selected, setSelected] = useState<string | null>(null);
  const [pricePoint, setPricePoint] = useState("");
  const [currency, setCurrency] = useState("USD");

  const sync = (pos: string | null, price: string, cur: string) => {
    if (!pos) { setIntegrationText("pricing-strategy", ""); return; }
    const position = PRICE_POSITIONS.find((p) => p.id === pos);
    const priceStr = price ? ` at ${cur} ${price}` : "";
    setIntegrationText("pricing-strategy", `Pricing Strategy: ${position?.label}${priceStr}\n${position?.desc}`);
  };

  const pick = (id: string) => {
    const next = selected === id ? null : id;
    setSelected(next);
    sync(next, pricePoint, currency);
  };

  return (
    <AccordionShell icon={<DollarSign size={11} className="text-slate-500 shrink-0" />}
      label="Pricing Strategy" isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      <div className="grid grid-cols-2 gap-1.5 mb-3">
        {PRICE_POSITIONS.map((pos) => {
          const active = selected === pos.id;
          return (
            <button key={pos.id} onClick={() => pick(pos.id)}
              className="rounded-md p-2 text-left border transition-all duration-150"
              style={{ backgroundColor: active ? pos.color + "18" : "#f8fafc", borderColor: active ? pos.color : "#e2e8f0" }}>
              <p className="text-[10px] font-bold mb-0.5" style={{ color: active ? pos.color : "#6b7280" }}>{pos.label}</p>
              <p className="text-[9px] leading-snug" style={{ color: active ? "#374151" : "#9ca3af" }}>{pos.desc}</p>
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="flex gap-1.5">
          <select
            value={currency}
            onChange={(e) => { setCurrency(e.target.value); sync(selected, pricePoint, e.target.value); }}
            className="text-[10px] border border-gray-200 rounded px-1.5 py-1 outline-none focus:border-[#8dc63f] bg-white">
            {["USD", "EUR", "GBP", "ZAR", "NGN", "KES"].map((c) => <option key={c}>{c}</option>)}
          </select>
          <input
            type="number"
            value={pricePoint}
            onChange={(e) => { setPricePoint(e.target.value); sync(selected, e.target.value, currency); }}
            placeholder="Price point…"
            className="flex-1 text-[11px] border border-gray-200 rounded px-2 py-1 outline-none focus:border-[#8dc63f]"
          />
        </div>
      )}
      {!selected && <p className="text-[10px] text-gray-400 text-center">Select a pricing position above.</p>}
    </AccordionShell>
  );
}

// ── Demand Signals ─────────────────────────────────────────────────────────────

const DEMAND_TYPES = [
  { id: "search",   label: "Search Trend",    icon: "🔍" },
  { id: "social",   label: "Social Buzz",      icon: "📣" },
  { id: "sales",    label: "Sales Velocity",   icon: "📈" },
  { id: "waitlist", label: "Waitlist",         icon: "⏳" },
  { id: "press",    label: "Press Coverage",   icon: "📰" },
  { id: "referral", label: "Referral Activity",icon: "🔗" },
];
const DEMAND_LEVELS = ["None", "Low", "Growing", "Strong", "Peak"];
const DEMAND_COLORS = ["#f1f5f9", "#dbeafe", "#bbf7d0", "#86efac", "#4ade80"];
const DEMAND_TEXT = ["#94a3b8", "#1d4ed8", "#166534", "#15803d", "#14532d"];

function DemandCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [levels, setLevels] = useState<Record<string, number>>(Object.fromEntries(DEMAND_TYPES.map((d) => [d.id, 0])));

  const cycle = (id: string) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: (prev[id] + 1) % 5 };
      const active = DEMAND_TYPES.filter((d) => next[d.id] > 0).map((d) => `${d.label}: ${DEMAND_LEVELS[next[d.id]]}`);
      setIntegrationText("demand-signals", active.length ? `Demand Signals\n${active.join("\n")}` : "");
      return next;
    });
  };

  return (
    <AccordionShell icon={<Activity size={11} className="text-slate-500 shrink-0" />}
      label="Demand Signals" isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      <div className="space-y-1.5">
        {DEMAND_TYPES.map((dt) => {
          const lvl = levels[dt.id];
          return (
            <div key={dt.id} className="flex items-center gap-2">
              <span className="text-[11px] w-4 shrink-0">{dt.icon}</span>
              <span className="text-[10px] text-gray-600 flex-1 truncate">{dt.label}</span>
              <div className="flex gap-0.5">
                {[1, 2, 3, 4].map((l) => (
                  <button key={l} onClick={() => cycle(dt.id)}
                    className="w-5 h-5 rounded-sm text-[7px] font-bold border transition-all"
                    style={{ backgroundColor: lvl >= l ? DEMAND_COLORS[l] : "#f8fafc", borderColor: lvl >= l ? DEMAND_TEXT[l] + "40" : "#e2e8f0", color: lvl >= l ? DEMAND_TEXT[l] : "#e2e8f0" }}>
                    ▪
                  </button>
                ))}
              </div>
              <span className="text-[9px] w-10 text-right shrink-0" style={{ color: lvl > 0 ? DEMAND_TEXT[lvl] : "#cbd5e1" }}>
                {DEMAND_LEVELS[lvl]}
              </span>
            </div>
          );
        })}
      </div>
      <p className="text-[9px] text-gray-400 text-center mt-2">Click bars to cycle demand level</p>
    </AccordionShell>
  );
}

// ── Dispatcher ────────────────────────────────────────────────────────────────

export function EcosystemAccordionCard({ card, isExpanded, onToggle, onRemove }: {
  card: EcosystemCard; isExpanded: boolean; onToggle: () => void; onRemove: () => void;
}) {
  if (card.type === "business")    return <BusinessCard    isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  if (card.type === "community")   return <CommunityCard   isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  if (card.type === "cultural")    return <CulturalCard    isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  if (card.type === "ecological")  return <EcologicalCard  isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  if (card.type === "competitor")  return <CompetitorCard  isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  if (card.type === "pricing")     return <PricingCard     isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  if (card.type === "demand")      return <DemandCard      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  return null;
}
