import { useState, useCallback } from "react";
import {
  ChevronDown, ChevronRight, X,
  TrendingUp, Users, Compass, Leaf,
  BarChart2, Zap, DollarSign, HandshakeIcon, FlaskConical,
  Wind, Flower2, Droplets, Globe2,
  Mic, GraduationCap, BookOpen, Baby, Tv, Building2,
} from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";

export interface EcosystemCard {
  id: string;
  label: string;
  type: "business" | "community" | "cultural" | "ecological";
  description: string;
}

export const ECOSYSTEM_CARDS: EcosystemCard[] = [
  { id: "business-intel",   label: "Business Intelligence",   type: "business",   description: "" },
  { id: "community-intel",  label: "Community Intelligence",  type: "community",  description: "" },
  { id: "cultural-intel",   label: "Cultural Intelligence",   type: "cultural",   description: "" },
  { id: "ecological-intel", label: "Ecological Intelligence", type: "ecological", description: "" },
];

// ── Shared accordion shell ─────────────────────────────────────────────────────

interface CardProps { isExpanded: boolean; onToggle: () => void; onRemove: () => void; }

function AccordionShell({ icon, label, meta, isExpanded, onToggle, onRemove, children }: {
  icon: React.ReactNode; label: string; meta?: React.ReactNode;
  isExpanded: boolean; onToggle: () => void; onRemove: () => void; children: React.ReactNode;
}) {
  return (
    <div className="border border-gray-200 rounded-md overflow-hidden mb-2 bg-white">
      <div className="flex items-center px-3 py-2 gap-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left min-w-0">
          {isExpanded
            ? <ChevronDown size={12} className="text-gray-400 shrink-0" />
            : <ChevronRight size={12} className="text-gray-400 shrink-0" />}
          {icon}
          <span className="text-[11px] font-semibold text-gray-800 truncate">{label}</span>
        </button>
        {meta}
        <button onClick={onRemove} className="text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={11} />
        </button>
      </div>
      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2 space-y-1">
          {children}
        </div>
      )}
    </div>
  );
}

// ── Segmented signal bar ───────────────────────────────────────────────────────
// Click a segment to set level (1-4). Click active segment again to reset to 0.

const SIGNAL_LABELS = ["—", "Low", "Moderate", "High", "Peak"];
const SIGNAL_COLORS: Record<number, string> = {
  1: "#64748b",
  2: "#2563eb",
  3: "#0284c7",
  4: "#0f172a",
};

function SignalBar({ level, onChange }: { level: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4].map((seg) => (
        <button
          key={seg}
          onClick={() => onChange(level === seg ? 0 : seg)}
          className="w-4 h-[14px] rounded-[2px] transition-colors duration-150 cursor-pointer"
          style={{
            backgroundColor: seg <= level ? SIGNAL_COLORS[level] : "#e2e8f0",
          }}
        />
      ))}
    </div>
  );
}

// ── Business Intelligence ──────────────────────────────────────────────────────

const BIZ_DOMAINS = [
  { id: "market",      label: "Market",             Icon: BarChart2 },
  { id: "validation",  label: "Market Validation",  Icon: FlaskConical },
  { id: "competition", label: "Competition",         Icon: Zap },
  { id: "revenue",     label: "Revenue",             Icon: DollarSign },
  { id: "customer",    label: "Customer",            Icon: HandshakeIcon },
];

function BusinessCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [levels, setLevels] = useState<Record<string, number>>(
    Object.fromEntries(BIZ_DOMAINS.map((d) => [d.id, 0]))
  );

  const setLevel = useCallback((id: string, val: number) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: val };
      const parts = BIZ_DOMAINS
        .filter((d) => next[d.id] > 0)
        .map((d) => `${d.label}: ${SIGNAL_LABELS[next[d.id]]}`);
      setIntegrationText("business-intel", parts.length ? `Business Intelligence\n${parts.join("\n")}` : "");
      return next;
    });
  }, [setIntegrationText]);

  const active = Object.values(levels).filter(Boolean).length;

  return (
    <AccordionShell
      icon={<TrendingUp size={11} className="text-slate-500 shrink-0" />}
      label="Business Intelligence"
      meta={active > 0 ? <span className="text-[10px] font-medium text-slate-500 shrink-0">{active} signal{active !== 1 ? "s" : ""}</span> : undefined}
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}
    >
      {BIZ_DOMAINS.map(({ id, label, Icon }) => (
        <div key={id} className="flex items-center gap-2 py-1 border-b border-gray-50 last:border-0">
          <Icon size={10} className="text-gray-400 shrink-0" />
          <span className="text-[11px] text-gray-700 flex-1 min-w-0 truncate">{label}</span>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] text-gray-400 w-14 text-right tabular-nums">
              {levels[id] > 0 ? SIGNAL_LABELS[levels[id]] : "—"}
            </span>
            <SignalBar level={levels[id]} onChange={(v) => setLevel(id, v)} />
          </div>
        </div>
      ))}
    </AccordionShell>
  );
}

// ── Community Intelligence ────────────────────────────────────────────────────

const SENTIMENTS = [
  { id: "declining", label: "Declining" },
  { id: "neutral",   label: "Neutral" },
  { id: "growing",   label: "Growing" },
];

const SENTIMENT_ACTIVE: Record<string, string> = {
  declining: "bg-red-600 text-white border-red-600",
  neutral:   "bg-amber-500 text-white border-amber-500",
  growing:   "bg-emerald-600 text-white border-emerald-600",
};

const STAKEHOLDERS = [
  { id: "leaders",   Icon: Mic,           label: "Leaders" },
  { id: "youth",     Icon: Baby,          label: "Youth" },
  { id: "elders",    Icon: GraduationCap, label: "Elders" },
  { id: "media",     Icon: Tv,            label: "Media" },
  { id: "ngos",      Icon: BookOpen,      label: "NGOs" },
  { id: "business",  Icon: Building2,     label: "Business" },
];

function CommunityCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [sentiment, setSentiment] = useState<string | null>(null);
  const [active, setActive] = useState<Set<string>>(new Set());

  const sync = useCallback((s: string | null, a: Set<string>) => {
    const parts: string[] = [];
    if (s) parts.push(`Sentiment: ${s}`);
    if (a.size) parts.push(`Stakeholders: ${[...a].join(", ")}`);
    setIntegrationText("community-intel", parts.length ? `Community Intelligence\n${parts.join("\n")}` : "");
  }, [setIntegrationText]);

  const pickSentiment = (id: string) => {
    const next = sentiment === id ? null : id;
    setSentiment(next);
    sync(next, active);
  };

  const toggleStakeholder = (id: string) => {
    setActive((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      sync(sentiment, next);
      return next;
    });
  };

  const count = (sentiment ? 1 : 0) + active.size;

  return (
    <AccordionShell
      icon={<Users size={11} className="text-slate-500 shrink-0" />}
      label="Community Intelligence"
      meta={count > 0 ? <span className="text-[10px] font-medium text-slate-500 shrink-0">{count} selected</span> : undefined}
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}
    >
      {/* Sentiment — segmented control */}
      <div className="mb-2">
        <div className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Sentiment</div>
        <div className="flex rounded-md border border-gray-200 overflow-hidden">
          {SENTIMENTS.map((s) => (
            <button
              key={s.id}
              onClick={() => pickSentiment(s.id)}
              className={`flex-1 py-1.5 text-[10px] font-semibold border-r last:border-r-0 border-gray-200 transition-colors duration-150 ${
                sentiment === s.id
                  ? SENTIMENT_ACTIVE[s.id]
                  : "bg-white text-gray-500 hover:bg-gray-50"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stakeholders */}
      <div>
        <div className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Stakeholder Exposure</div>
        <div className="grid grid-cols-3 gap-1">
          {STAKEHOLDERS.map(({ id, Icon, label }) => {
            const on = active.has(id);
            return (
              <button
                key={id}
                onClick={() => toggleStakeholder(id)}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-sm border text-[10px] font-medium transition-colors duration-150 ${
                  on
                    ? "bg-slate-800 text-white border-slate-800"
                    : "bg-white text-gray-600 border-gray-200 hover:border-gray-400 hover:text-gray-800"
                }`}
              >
                <Icon size={9} className="shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </AccordionShell>
  );
}

// ── Cultural Intelligence ─────────────────────────────────────────────────────

const CULTURAL_LENSES = [
  { id: "values",     label: "Values",     Icon: Compass },
  { id: "practices",  label: "Practices",  Icon: TrendingUp },
  { id: "narratives", label: "Narratives", Icon: BookOpen },
  { id: "tensions",   label: "Tensions",   Icon: Zap },
];

const INTENSITY = ["—", "Low", "Med", "High"];

function CulturalCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [levels, setLevels] = useState<Record<string, number>>(
    Object.fromEntries(CULTURAL_LENSES.map((l) => [l.id, 0]))
  );

  const setLevel = useCallback((id: string, val: number) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: val };
      const parts = CULTURAL_LENSES
        .filter((l) => next[l.id] > 0)
        .map((l) => `${l.label}: ${INTENSITY[next[l.id]]}`);
      setIntegrationText("cultural-intel", parts.length ? `Cultural Intelligence\n${parts.join("\n")}` : "");
      return next;
    });
  }, [setIntegrationText]);

  const active = Object.values(levels).filter(Boolean).length;

  return (
    <AccordionShell
      icon={<Compass size={11} className="text-slate-500 shrink-0" />}
      label="Cultural Intelligence"
      meta={active > 0 ? <span className="text-[10px] font-medium text-slate-500 shrink-0">{active} active</span> : undefined}
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}
    >
      {CULTURAL_LENSES.map(({ id, label, Icon }) => {
        const lvl = levels[id];
        return (
          <div key={id} className="flex items-center gap-2 py-1 border-b border-gray-50 last:border-0">
            <Icon size={10} className="text-gray-400 shrink-0" />
            <span className="text-[11px] text-gray-700 flex-1">{label}</span>
            <div className="flex rounded-sm border border-gray-200 overflow-hidden shrink-0">
              {[1, 2, 3].map((seg) => (
                <button
                  key={seg}
                  onClick={() => setLevel(id, lvl === seg ? 0 : seg)}
                  className={`px-2 py-0.5 text-[9px] font-semibold border-r last:border-r-0 border-gray-200 transition-colors duration-150 ${
                    lvl === seg
                      ? "bg-slate-800 text-white border-slate-800"
                      : "bg-white text-gray-400 hover:bg-gray-50 hover:text-gray-600"
                  }`}
                >
                  {INTENSITY[seg]}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </AccordionShell>
  );
}

// ── Ecological Intelligence ───────────────────────────────────────────────────

const ECO_AREAS = [
  { id: "climate",      label: "Climate",      Icon: Wind },
  { id: "biodiversity", label: "Biodiversity", Icon: Flower2 },
  { id: "resources",    label: "Resources",    Icon: Droplets },
  { id: "social",       label: "Social",       Icon: Globe2 },
];

const ECO_LEVELS = ["—", "Low", "Medium", "High", "Critical"];
const ECO_BAR_COLOR = ["", "#16a34a", "#ca8a04", "#ea580c", "#dc2626"];
const ECO_TEXT: Record<number, string> = {
  0: "text-gray-400",
  1: "text-emerald-700",
  2: "text-amber-700",
  3: "text-orange-700",
  4: "text-red-700",
};

function EcologicalCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [levels, setLevels] = useState<Record<string, number>>(
    Object.fromEntries(ECO_AREAS.map((a) => [a.id, 0]))
  );

  const cycle = useCallback((id: string) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: (prev[id] + 1) % 5 };
      const parts = ECO_AREAS
        .filter((a) => next[a.id] > 0)
        .map((a) => `${a.label}: ${ECO_LEVELS[next[a.id]]} impact`);
      setIntegrationText("ecological-intel", parts.length ? `Ecological Intelligence\n${parts.join("\n")}` : "");
      return next;
    });
  }, [setIntegrationText]);

  const active = Object.values(levels).filter(Boolean).length;

  return (
    <AccordionShell
      icon={<Leaf size={11} className="text-slate-500 shrink-0" />}
      label="Ecological Intelligence"
      meta={active > 0 ? <span className="text-[10px] font-medium text-slate-500 shrink-0">{active} tracked</span> : undefined}
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}
    >
      {ECO_AREAS.map(({ id, label, Icon }) => {
        const lvl = levels[id];
        const pct = (lvl / 4) * 100;
        return (
          <div key={id} className="flex items-center gap-2 py-1 border-b border-gray-50 last:border-0">
            <Icon size={10} className="text-gray-400 shrink-0" />
            <span className="text-[11px] text-gray-700 flex-1">{label}</span>
            <span className={`text-[10px] font-semibold w-12 text-right shrink-0 ${ECO_TEXT[lvl]}`}>
              {ECO_LEVELS[lvl]}
            </span>
            <button
              onClick={() => cycle(id)}
              className="w-24 shrink-0 h-2 bg-gray-100 rounded-full overflow-hidden border border-gray-200 cursor-pointer"
              title={`Click to increase impact level (${ECO_LEVELS[lvl]})`}
            >
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{ width: `${pct}%`, backgroundColor: lvl > 0 ? ECO_BAR_COLOR[lvl] : "transparent" }}
              />
            </button>
          </div>
        );
      })}
    </AccordionShell>
  );
}

// ── Dispatcher ────────────────────────────────────────────────────────────────

export function EcosystemAccordionCard({ card, isExpanded, onToggle, onRemove }: {
  card: EcosystemCard; isExpanded: boolean; onToggle: () => void; onRemove: () => void;
}) {
  if (card.type === "business")   return <BusinessCard   isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  if (card.type === "community")  return <CommunityCard  isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  if (card.type === "cultural")   return <CulturalCard   isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  if (card.type === "ecological") return <EcologicalCard isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  return null;
}
