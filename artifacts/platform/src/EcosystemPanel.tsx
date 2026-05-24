import { useState, useCallback } from "react";
import { ChevronDown, ChevronRight, X, Plus, TrendingUp, Users, Compass, Leaf } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";

export interface EcosystemCard {
  id: string;
  label: string;
  type: "business" | "community" | "cultural" | "ecological";
  description: string;
}

export const ECOSYSTEM_CARDS: EcosystemCard[] = [
  {
    id: "business-intel",
    label: "Business Intelligence",
    type: "business",
    description: "Track signals across market, competition, revenue, and customer domains.",
  },
  {
    id: "community-intel",
    label: "Community Intelligence",
    type: "community",
    description: "Gauge community sentiment and surface key voices and signals.",
  },
  {
    id: "cultural-intel",
    label: "Cultural Intelligence",
    type: "cultural",
    description: "Map cultural values, practices, narratives, and tensions.",
  },
  {
    id: "ecological-intel",
    label: "Ecological Intelligence",
    type: "ecological",
    description: "Assess environmental impact across climate, biodiversity, resources, and society.",
  },
];

// ── Shared tag input ──────────────────────────────────────────────────────────

function TagInput({
  tags,
  onAdd,
  onRemove,
  placeholder,
  color,
}: {
  tags: string[];
  onAdd: (tag: string) => void;
  onRemove: (tag: string) => void;
  placeholder: string;
  color: string;
}) {
  const [input, setInput] = useState("");

  const commit = () => {
    const v = input.trim();
    if (v && !tags.includes(v)) { onAdd(v); }
    setInput("");
  };

  return (
    <div>
      <div className="flex flex-wrap gap-1 mb-1.5 min-h-[24px]">
        {tags.map((t) => (
          <span
            key={t}
            className={`flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-full ${color}`}
          >
            {t}
            <button onClick={() => onRemove(t)} className="opacity-60 hover:opacity-100">
              <X size={9} />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-1">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } }}
          placeholder={placeholder}
          className="flex-1 text-[11px] px-2 py-1 border border-gray-200 rounded-md focus:outline-none focus:border-[#8dc63f] placeholder-gray-300 text-gray-700"
        />
        <button
          onClick={commit}
          className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
        >
          <Plus size={11} className="text-gray-500" />
        </button>
      </div>
    </div>
  );
}

// ── Business Intelligence ─────────────────────────────────────────────────────

const BIZ_DOMAINS = [
  { id: "market",      label: "Market",      color: "bg-blue-100 text-blue-700" },
  { id: "competition", label: "Competition", color: "bg-purple-100 text-purple-700" },
  { id: "revenue",     label: "Revenue",     color: "bg-green-100 text-green-700" },
  { id: "customer",    label: "Customer",    color: "bg-amber-100 text-amber-700" },
];

function BusinessCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [signals, setSignals] = useState<Record<string, string[]>>({
    market: [], competition: [], revenue: [], customer: [],
  });
  const [activeDomain, setActiveDomain] = useState("market");

  const addSignal = (domain: string, tag: string) => {
    setSignals((prev) => {
      const next = { ...prev, [domain]: [...prev[domain], tag] };
      syncToContext(next);
      return next;
    });
  };

  const removeSignal = (domain: string, tag: string) => {
    setSignals((prev) => {
      const next = { ...prev, [domain]: prev[domain].filter((t) => t !== tag) };
      syncToContext(next);
      return next;
    });
  };

  const syncToContext = useCallback((s: Record<string, string[]>) => {
    const parts = BIZ_DOMAINS
      .filter((d) => s[d.id].length > 0)
      .map((d) => `${d.label}: ${s[d.id].join(", ")}`);
    setIntegrationText("business-intel", parts.length ? `Business Intelligence\n${parts.join("\n")}` : "");
  }, [setIntegrationText]);

  const totalCount = Object.values(signals).reduce((a, b) => a + b.length, 0);
  const dom = BIZ_DOMAINS.find((d) => d.id === activeDomain)!;

  return (
    <AccordionShell
      icon={<TrendingUp size={12} className="text-blue-400 shrink-0" />}
      label="Business Intelligence"
      count={totalCount}
      countColor="bg-blue-100 text-blue-700"
      isExpanded={isExpanded}
      onToggle={onToggle}
      onRemove={onRemove}
    >
      <p className="text-[10px] text-gray-400 leading-relaxed mb-2">
        Tag signals across market, competition, revenue, and customer domains.
      </p>

      {/* Domain selector */}
      <div className="flex gap-1 mb-2 flex-wrap">
        {BIZ_DOMAINS.map((d) => (
          <button
            key={d.id}
            onClick={() => setActiveDomain(d.id)}
            className={`px-2 py-0.5 text-[10px] font-medium rounded-full transition-colors ${
              activeDomain === d.id ? d.color + " ring-1 ring-offset-0 ring-current" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            }`}
          >
            {d.label}
            {signals[d.id].length > 0 && (
              <span className="ml-1 font-bold">{signals[d.id].length}</span>
            )}
          </button>
        ))}
      </div>

      <TagInput
        tags={signals[activeDomain]}
        onAdd={(t) => addSignal(activeDomain, t)}
        onRemove={(t) => removeSignal(activeDomain, t)}
        placeholder={`Add ${dom.label.toLowerCase()} signal…`}
        color={dom.color}
      />
    </AccordionShell>
  );
}

// ── Community Intelligence ────────────────────────────────────────────────────

const SENTIMENTS = [
  { id: "negative", label: "Negative", bg: "bg-red-400", ring: "ring-red-400", text: "text-red-700", light: "bg-red-100" },
  { id: "mixed",    label: "Mixed",    bg: "bg-amber-400", ring: "ring-amber-400", text: "text-amber-700", light: "bg-amber-100" },
  { id: "positive", label: "Positive", bg: "bg-[#8dc63f]", ring: "ring-[#8dc63f]", text: "text-[#4a8a10]", light: "bg-[#f0f8e8]" },
];

function CommunityCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [sentiment, setSentiment] = useState<string | null>(null);
  const [voices, setVoices] = useState<string[]>([]);

  const sync = useCallback((s: string | null, v: string[]) => {
    const parts = [];
    if (s) parts.push(`Sentiment: ${s}`);
    if (v.length) parts.push(`Key voices: ${v.join(", ")}`);
    setIntegrationText("community-intel", parts.length ? `Community Intelligence\n${parts.join("\n")}` : "");
  }, [setIntegrationText]);

  const pickSentiment = (id: string) => {
    const next = sentiment === id ? null : id;
    setSentiment(next);
    sync(next, voices);
  };

  const addVoice = (t: string) => {
    const next = [...voices, t];
    setVoices(next);
    sync(sentiment, next);
  };

  const removeVoice = (t: string) => {
    const next = voices.filter((v) => v !== t);
    setVoices(next);
    sync(sentiment, next);
  };

  const activeS = SENTIMENTS.find((s) => s.id === sentiment);
  const count = (sentiment ? 1 : 0) + voices.length;

  return (
    <AccordionShell
      icon={<Users size={12} className="text-purple-400 shrink-0" />}
      label="Community Intelligence"
      count={count}
      countColor="bg-purple-100 text-purple-700"
      isExpanded={isExpanded}
      onToggle={onToggle}
      onRemove={onRemove}
    >
      <p className="text-[10px] text-gray-400 leading-relaxed mb-2">
        Gauge community sentiment and tag key voices or signals.
      </p>

      {/* Sentiment selector */}
      <div className="mb-3">
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Sentiment</p>
        <div className="flex gap-2">
          {SENTIMENTS.map((s) => (
            <button
              key={s.id}
              onClick={() => pickSentiment(s.id)}
              className={`flex-1 py-2 rounded-lg text-[10px] font-semibold transition-all ${
                sentiment === s.id
                  ? `${s.light} ${s.text} ring-2 ${s.ring}`
                  : "bg-gray-100 text-gray-400 hover:bg-gray-200"
              }`}
            >
              <div className={`w-2 h-2 rounded-full mx-auto mb-1 ${sentiment === s.id ? s.bg : "bg-gray-300"}`} />
              {s.label}
            </button>
          ))}
        </div>
        {activeS && (
          <div className={`mt-1.5 px-2 py-1 rounded-md text-[10px] ${activeS.light} ${activeS.text} font-medium`}>
            Community mood: {activeS.label.toLowerCase()}
          </div>
        )}
      </div>

      <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Key Voices & Signals</p>
      <TagInput
        tags={voices}
        onAdd={addVoice}
        onRemove={removeVoice}
        placeholder="Add voice, group, or signal…"
        color="bg-purple-100 text-purple-700"
      />
    </AccordionShell>
  );
}

// ── Cultural Intelligence ─────────────────────────────────────────────────────

const CULTURAL_LENSES = [
  { id: "values",     label: "Values",     color: "bg-indigo-100 text-indigo-700" },
  { id: "practices",  label: "Practices",  color: "bg-pink-100 text-pink-700" },
  { id: "narratives", label: "Narratives", color: "bg-teal-100 text-teal-700" },
  { id: "tensions",   label: "Tensions",   color: "bg-orange-100 text-orange-700" },
];

function CulturalCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [tags, setTags] = useState<Record<string, string[]>>({
    values: [], practices: [], narratives: [], tensions: [],
  });
  const [activeLens, setActiveLens] = useState("values");

  const sync = useCallback((t: Record<string, string[]>) => {
    const parts = CULTURAL_LENSES
      .filter((l) => t[l.id].length > 0)
      .map((l) => `${l.label}: ${t[l.id].join(", ")}`);
    setIntegrationText("cultural-intel", parts.length ? `Cultural Intelligence\n${parts.join("\n")}` : "");
  }, [setIntegrationText]);

  const addTag = (lens: string, tag: string) => {
    setTags((prev) => { const next = { ...prev, [lens]: [...prev[lens], tag] }; sync(next); return next; });
  };

  const removeTag = (lens: string, tag: string) => {
    setTags((prev) => { const next = { ...prev, [lens]: prev[lens].filter((t) => t !== tag) }; sync(next); return next; });
  };

  const totalCount = Object.values(tags).reduce((a, b) => a + b.length, 0);
  const lens = CULTURAL_LENSES.find((l) => l.id === activeLens)!;

  return (
    <AccordionShell
      icon={<Compass size={12} className="text-teal-400 shrink-0" />}
      label="Cultural Intelligence"
      count={totalCount}
      countColor="bg-teal-100 text-teal-700"
      isExpanded={isExpanded}
      onToggle={onToggle}
      onRemove={onRemove}
    >
      <p className="text-[10px] text-gray-400 leading-relaxed mb-2">
        Tag cultural observations through values, practices, narratives, and tensions.
      </p>

      {/* Lens selector */}
      <div className="flex gap-1 mb-2 flex-wrap">
        {CULTURAL_LENSES.map((l) => (
          <button
            key={l.id}
            onClick={() => setActiveLens(l.id)}
            className={`px-2 py-0.5 text-[10px] font-medium rounded-full transition-colors ${
              activeLens === l.id ? l.color + " ring-1 ring-offset-0 ring-current" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            }`}
          >
            {l.label}
            {tags[l.id].length > 0 && <span className="ml-1 font-bold">{tags[l.id].length}</span>}
          </button>
        ))}
      </div>

      {/* Mini tag cloud across all lenses */}
      {totalCount > 0 && (
        <div className="flex flex-wrap gap-1 mb-2 p-2 bg-gray-50 rounded-md">
          {CULTURAL_LENSES.flatMap((l) =>
            tags[l.id].map((t) => (
              <span key={`${l.id}-${t}`} className={`px-1.5 py-0.5 text-[9px] rounded-full ${l.color}`}>{t}</span>
            ))
          )}
        </div>
      )}

      <TagInput
        tags={tags[activeLens]}
        onAdd={(t) => addTag(activeLens, t)}
        onRemove={(t) => removeTag(activeLens, t)}
        placeholder={`Add ${lens.label.toLowerCase()} observation…`}
        color={lens.color}
      />
    </AccordionShell>
  );
}

// ── Ecological Intelligence ───────────────────────────────────────────────────

const ECO_LEVELS = [
  { id: "low",      label: "Low",      bar: "w-1/4",  color: "bg-green-400",  light: "bg-green-100 text-green-700" },
  { id: "medium",   label: "Medium",   bar: "w-2/4",  color: "bg-amber-400",  light: "bg-amber-100 text-amber-700" },
  { id: "high",     label: "High",     bar: "w-3/4",  color: "bg-orange-400", light: "bg-orange-100 text-orange-700" },
  { id: "critical", label: "Critical", bar: "w-full", color: "bg-red-500",    light: "bg-red-100 text-red-700" },
];

const ECO_AREAS = [
  { id: "climate",       label: "Climate",       color: "bg-sky-100 text-sky-700" },
  { id: "biodiversity",  label: "Biodiversity",  color: "bg-green-100 text-green-700" },
  { id: "resources",     label: "Resources",     color: "bg-amber-100 text-amber-700" },
  { id: "social",        label: "Social",        color: "bg-violet-100 text-violet-700" },
];

function EcologicalCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [level, setLevel] = useState<string | null>(null);
  const [areaSignals, setAreaSignals] = useState<Record<string, string[]>>({
    climate: [], biodiversity: [], resources: [], social: [],
  });
  const [activeArea, setActiveArea] = useState("climate");

  const sync = useCallback((l: string | null, s: Record<string, string[]>) => {
    const parts = [];
    if (l) parts.push(`Impact level: ${l}`);
    ECO_AREAS.forEach((a) => {
      if (s[a.id].length) parts.push(`${a.label}: ${s[a.id].join(", ")}`);
    });
    setIntegrationText("ecological-intel", parts.length ? `Ecological Intelligence\n${parts.join("\n")}` : "");
  }, [setIntegrationText]);

  const pickLevel = (id: string) => {
    const next = level === id ? null : id;
    setLevel(next);
    sync(next, areaSignals);
  };

  const addSignal = (area: string, tag: string) => {
    setAreaSignals((prev) => { const next = { ...prev, [area]: [...prev[area], tag] }; sync(level, next); return next; });
  };

  const removeSignal = (area: string, tag: string) => {
    setAreaSignals((prev) => { const next = { ...prev, [area]: prev[area].filter((t) => t !== tag) }; sync(level, next); return next; });
  };

  const totalSignals = Object.values(areaSignals).reduce((a, b) => a + b.length, 0);
  const count = (level ? 1 : 0) + totalSignals;
  const activeLevel = ECO_LEVELS.find((l) => l.id === level);
  const area = ECO_AREAS.find((a) => a.id === activeArea)!;

  return (
    <AccordionShell
      icon={<Leaf size={12} className="text-green-500 shrink-0" />}
      label="Ecological Intelligence"
      count={count}
      countColor="bg-green-100 text-green-700"
      isExpanded={isExpanded}
      onToggle={onToggle}
      onRemove={onRemove}
    >
      <p className="text-[10px] text-gray-400 leading-relaxed mb-2">
        Assess environmental impact and tag signals across climate, biodiversity, resources, and society.
      </p>

      {/* Impact level */}
      <div className="mb-3">
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Impact Level</p>
        <div className="flex gap-1.5">
          {ECO_LEVELS.map((l) => (
            <button
              key={l.id}
              onClick={() => pickLevel(l.id)}
              className={`flex-1 py-1.5 rounded-md text-[9px] font-semibold transition-all ${
                level === l.id ? l.light + " ring-1 ring-current" : "bg-gray-100 text-gray-400 hover:bg-gray-200"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
        {/* Impact bar */}
        <div className="mt-1.5 h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              activeLevel ? `${activeLevel.bar} ${activeLevel.color}` : "w-0"
            }`}
          />
        </div>
      </div>

      {/* Area tabs */}
      <div className="flex gap-1 mb-2 flex-wrap">
        {ECO_AREAS.map((a) => (
          <button
            key={a.id}
            onClick={() => setActiveArea(a.id)}
            className={`px-2 py-0.5 text-[10px] font-medium rounded-full transition-colors ${
              activeArea === a.id ? a.color + " ring-1 ring-offset-0 ring-current" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            }`}
          >
            {a.label}
            {areaSignals[a.id].length > 0 && <span className="ml-1 font-bold">{areaSignals[a.id].length}</span>}
          </button>
        ))}
      </div>

      <TagInput
        tags={areaSignals[activeArea]}
        onAdd={(t) => addSignal(activeArea, t)}
        onRemove={(t) => removeSignal(activeArea, t)}
        placeholder={`Add ${area.label.toLowerCase()} signal…`}
        color={area.color}
      />
    </AccordionShell>
  );
}

// ── Shared accordion shell ────────────────────────────────────────────────────

interface CardProps {
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
}

function AccordionShell({
  icon, label, count, countColor, isExpanded, onToggle, onRemove, children,
}: {
  icon: React.ReactNode;
  label: string;
  count: number;
  countColor: string;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          {icon}
          <span className="text-xs font-semibold text-gray-800">{label}</span>
          {count > 0 && (
            <span className={`ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold rounded-full leading-none ${countColor}`}>
              {count}
            </span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={12} />
        </button>
      </div>
      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2">
          {children}
        </div>
      )}
    </div>
  );
}

// ── Dispatcher ────────────────────────────────────────────────────────────────

export function EcosystemAccordionCard({
  card,
  isExpanded,
  onToggle,
  onRemove,
}: {
  card: EcosystemCard;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  if (card.type === "business")   return <BusinessCard   isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  if (card.type === "community")  return <CommunityCard  isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  if (card.type === "cultural")   return <CulturalCard   isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  if (card.type === "ecological") return <EcologicalCard isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  return null;
}
