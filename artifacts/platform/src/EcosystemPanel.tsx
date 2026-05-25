import { useState, useCallback } from "react";
import { ChevronDown, ChevronRight, X, TrendingUp, Users, Compass, Leaf } from "lucide-react";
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

function RadarChart({
  levels,
  onSet,
}: {
  levels: Record<string, number>;
  onSet: (id: string, lvl: number) => void;
}) {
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

  const polyPoints = BIZ_DOMAINS.map((d, i) => {
    const p = pt(i, levels[d.id] || 0);
    return `${p.x},${p.y}`;
  }).join(" ");

  const gridRings = [1, 2, 3, 4];

  return (
    <svg width="180" height="180" viewBox="0 0 180 180" className="mx-auto block">
      {/* Grid rings */}
      {gridRings.map((lvl) => {
        const pts = BIZ_DOMAINS.map((_, i) => {
          const p = pt(i, lvl);
          return `${p.x},${p.y}`;
        }).join(" ");
        return (
          <polygon key={lvl} points={pts} fill="none" stroke="#e2e8f0" strokeWidth={lvl === 4 ? 1.5 : 1} />
        );
      })}

      {/* Axis spokes */}
      {BIZ_DOMAINS.map((d, i) => {
        const outer = pt(i, 4);
        return <line key={d.id} x1={CX} y1={CY} x2={outer.x} y2={outer.y} stroke="#e2e8f0" strokeWidth="1" />;
      })}

      {/* Filled area */}
      <polygon
        points={polyPoints}
        fill="rgba(37,99,235,0.12)"
        stroke="#2563eb"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Active dots */}
      {BIZ_DOMAINS.map((d, i) => {
        const lvl = levels[d.id] || 0;
        if (lvl === 0) return null;
        const p = pt(i, lvl);
        return <circle key={d.id} cx={p.x} cy={p.y} r="4" fill="#2563eb" stroke="white" strokeWidth="1.5" />;
      })}

      {/* Invisible click targets along each axis */}
      {BIZ_DOMAINS.map((d, i) =>
        [1, 2, 3, 4].map((lvl) => {
          const p = pt(i, lvl);
          const current = levels[d.id] || 0;
          return (
            <circle
              key={`${d.id}-${lvl}`}
              cx={p.x}
              cy={p.y}
              r="9"
              fill="transparent"
              className="cursor-pointer"
              onClick={() => onSet(d.id, current === lvl ? 0 : lvl)}
            />
          );
        })
      )}

      {/* Axis labels */}
      {BIZ_DOMAINS.map((d, i) => {
        const lp = labelPt(i);
        const lvl = levels[d.id] || 0;
        return (
          <text
            key={d.id}
            x={lp.x}
            y={lp.y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="9"
            fontWeight={lvl > 0 ? "700" : "500"}
            fill={lvl > 0 ? "#1e40af" : "#94a3b8"}
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            {d.label}
          </text>
        );
      })}

      {/* Center label */}
      <text x={CX} y={CY - 6} textAnchor="middle" fontSize="8" fill="#94a3b8" fontFamily="ui-sans-serif, system-ui, sans-serif">
        Signal
      </text>
      <text x={CX} y={CY + 6} textAnchor="middle" fontSize="8" fill="#94a3b8" fontFamily="ui-sans-serif, system-ui, sans-serif">
        Strength
      </text>
    </svg>
  );
}

function BusinessCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [levels, setLevels] = useState<Record<string, number>>(
    Object.fromEntries(BIZ_DOMAINS.map((d) => [d.id, 0]))
  );

  const handleSet = useCallback((id: string, val: number) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: val };
      const parts = BIZ_DOMAINS.filter((d) => next[d.id] > 0)
        .map((d) => `${d.label}: ${SIGNAL_LABELS[next[d.id]]}`);
      setIntegrationText("business-intel", parts.length ? `Business Intelligence\n${parts.join("\n")}` : "");
      return next;
    });
  }, [setIntegrationText]);

  const active = Object.values(levels).filter(Boolean).length;

  return (
    <AccordionShell icon={<TrendingUp size={11} className="text-slate-500 shrink-0" />}
      label="Business Intelligence" isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      <RadarChart levels={levels} onSet={handleSet} />
      {/* Legend */}
      <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1">
        {BIZ_DOMAINS.map((d) => {
          const lvl = levels[d.id];
          return lvl > 0 ? (
            <span key={d.id} className="text-[9px] text-slate-600 font-medium">
              <span className="text-blue-700 font-bold">{d.label}</span> · {SIGNAL_LABELS[lvl]}
            </span>
          ) : null;
        })}
        {active === 0 && (
          <span className="text-[9px] text-gray-400">Click an axis point to set signal strength</span>
        )}
      </div>
    </AccordionShell>
  );
}

// ── Community Intelligence — Donut + Stakeholder Heatmap ──────────────────────

const SENTIMENT_SEGMENTS = [
  { id: "declining", label: "Declining", color: "#dc2626", dim: "#fca5a5" },
  { id: "neutral",   label: "Neutral",   color: "#d97706", dim: "#fcd34d" },
  { id: "growing",   label: "Growing",   color: "#059669", dim: "#6ee7b7" },
];

const STAKEHOLDERS = [
  { id: "leaders",  label: "Leaders" },
  { id: "youth",    label: "Youth" },
  { id: "elders",   label: "Elders" },
  { id: "media",    label: "Media" },
  { id: "ngos",     label: "NGOs" },
  { id: "business", label: "Business" },
];

function DonutChart({
  selected,
  onSelect,
}: {
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const CX = 70, CY = 70, OR = 58, IR = 32;
  const total = 3;
  const gap = 2; // degrees gap between segments

  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;

  const arcPath = (startDeg: number, endDeg: number, active: boolean) => {
    const oR = active ? OR + 4 : OR;
    const s = toRad(startDeg + gap / 2);
    const e = toRad(endDeg - gap / 2);
    const x1 = CX + oR * Math.cos(s),  y1 = CY + oR * Math.sin(s);
    const x2 = CX + oR * Math.cos(e),  y2 = CY + oR * Math.sin(e);
    const x3 = CX + IR * Math.cos(e),  y3 = CY + IR * Math.sin(e);
    const x4 = CX + IR * Math.cos(s),  y4 = CY + IR * Math.sin(s);
    const large = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${oR} ${oR} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${IR} ${IR} 0 ${large} 0 ${x4} ${y4} Z`;
  };

  const segDeg = 360 / total;
  const activeSeg = SENTIMENT_SEGMENTS.find((s) => s.id === selected);

  return (
    <svg width="140" height="140" viewBox="0 0 140 140" className="mx-auto block">
      {SENTIMENT_SEGMENTS.map((seg, i) => {
        const start = i * segDeg;
        const end = start + segDeg;
        const isActive = selected === seg.id;
        return (
          <path
            key={seg.id}
            d={arcPath(start, end, isActive)}
            fill={isActive ? seg.color : seg.dim}
            className="cursor-pointer transition-all duration-200"
            style={{ filter: isActive ? "drop-shadow(0 2px 4px rgba(0,0,0,0.2))" : undefined }}
            onClick={() => onSelect(seg.id)}
          />
        );
      })}
      {/* Label rings */}
      {SENTIMENT_SEGMENTS.map((seg, i) => {
        const midDeg = i * segDeg + segDeg / 2;
        const midRad = toRad(midDeg);
        const lr = (OR + IR) / 2 + 2;
        const lx = CX + lr * Math.cos(midRad);
        const ly = CY + lr * Math.sin(midRad);
        return (
          <text key={seg.id} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle"
            fontSize="8.5" fontWeight="600" fill="white" fontFamily="ui-sans-serif, system-ui, sans-serif"
            className="pointer-events-none select-none">
            {seg.label}
          </text>
        );
      })}
      {/* Center */}
      <circle cx={CX} cy={CY} r={IR - 2} fill="white" />
      <text x={CX} y={CY - 4} textAnchor="middle" fontSize="9" fill={activeSeg?.color ?? "#94a3b8"}
        fontWeight="700" fontFamily="ui-sans-serif, system-ui, sans-serif" className="pointer-events-none">
        {activeSeg ? "●" : "○"}
      </text>
      <text x={CX} y={CY + 7} textAnchor="middle" fontSize="8" fill="#6b7280"
        fontFamily="ui-sans-serif, system-ui, sans-serif" className="pointer-events-none">
        {activeSeg ? activeSeg.label : "Sentiment"}
      </text>
    </svg>
  );
}

function StakeholderHeatmap({
  active,
  onToggle,
}: {
  active: Set<string>;
  onToggle: (id: string) => void;
}) {
  return (
    <div>
      <div className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5 text-center">
        Stakeholder Exposure
      </div>
      <div className="grid grid-cols-3 gap-1">
        {STAKEHOLDERS.map(({ id, label }) => {
          const on = active.has(id);
          return (
            <button
              key={id}
              onClick={() => onToggle(id)}
              className="rounded-sm py-2 text-[9px] font-semibold transition-all duration-150 cursor-pointer border"
              style={{
                backgroundColor: on ? "#1e3a8a" : "#f1f5f9",
                color: on ? "#fff" : "#64748b",
                borderColor: on ? "#1e3a8a" : "#e2e8f0",
              }}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CommunityCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [sentiment, setSentiment] = useState<string | null>(null);
  const [active, setActive] = useState<Set<string>>(new Set());

  const sync = useCallback((s: string | null, a: Set<string>) => {
    const parts: string[] = [];
    if (s) parts.push(`Sentiment: ${SENTIMENT_SEGMENTS.find((x) => x.id === s)?.label}`);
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

  return (
    <AccordionShell icon={<Users size={11} className="text-slate-500 shrink-0" />}
      label="Community Intelligence" isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      <div className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5 text-center">
        Community Sentiment
      </div>
      <DonutChart selected={sentiment} onSelect={pickSentiment} />
      <div className="mt-3">
        <StakeholderHeatmap active={active} onToggle={toggleStakeholder} />
      </div>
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

function VennDiagram({
  levels,
  onCycle,
}: {
  levels: Record<string, number>;
  onCycle: (id: string) => void;
}) {
  const R = 36;

  return (
    <svg width="180" height="155" viewBox="0 0 180 155" className="mx-auto block">
      {/* Circles */}
      {CULTURAL_LENSES.map((lens, i) => {
        const lvl = levels[lens.id];
        const color = LENS_COLORS[i];
        return (
          <g key={lens.id}>
            <circle
              cx={lens.cx}
              cy={lens.cy}
              r={R}
              fill={color}
              fillOpacity={lvl === 0 ? 0.06 : lvl === 1 ? 0.2 : lvl === 2 ? 0.38 : 0.58}
              stroke={color}
              strokeOpacity={lvl === 0 ? 0.3 : 0.85}
              strokeWidth={lvl > 0 ? 2 : 1}
              className="cursor-pointer transition-all duration-200"
              onClick={() => onCycle(lens.id)}
            />
            <text
              x={lens.cx}
              y={lens.cy - 5}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="9"
              fontWeight="600"
              fill={lvl > 0 ? color : "#94a3b8"}
              fontFamily="ui-sans-serif, system-ui, sans-serif"
              className="pointer-events-none select-none"
            >
              {lens.label}
            </text>
            {lvl > 0 && (
              <text
                x={lens.cx}
                y={lens.cy + 9}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="8"
                fontWeight="700"
                fill={color}
                fontFamily="ui-sans-serif, system-ui, sans-serif"
                className="pointer-events-none select-none"
              >
                {INTENSITY_LABELS[lvl]}
              </text>
            )}
          </g>
        );
      })}
      {/* Center intersection label */}
      <text x={90} y={148} textAnchor="middle" fontSize="8" fill="#cbd5e1"
        fontFamily="ui-sans-serif, system-ui, sans-serif" className="select-none">
        Click a circle to set intensity
      </text>
    </svg>
  );
}

function CulturalCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [levels, setLevels] = useState<Record<string, number>>(
    Object.fromEntries(CULTURAL_LENSES.map((l) => [l.id, 0]))
  );

  const cycle = useCallback((id: string) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: (prev[id] + 1) % 4 };
      const parts = CULTURAL_LENSES.filter((l) => next[l.id] > 0)
        .map((l) => `${l.label}: ${INTENSITY_LABELS[next[l.id]]}`);
      setIntegrationText("cultural-intel", parts.length ? `Cultural Intelligence\n${parts.join("\n")}` : "");
      return next;
    });
  }, [setIntegrationText]);

  return (
    <AccordionShell icon={<Compass size={11} className="text-slate-500 shrink-0" />}
      label="Cultural Intelligence" isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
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

// Cell colors: col 0 = empty, 1-4 = gradient green→red
const CELL_COLORS: Record<number, string> = {
  0: "#f1f5f9",
  1: "#d1fae5",
  2: "#fef9c3",
  3: "#fed7aa",
  4: "#fecaca",
};

const CELL_TEXT: Record<number, string> = {
  0: "#cbd5e1",
  1: "#065f46",
  2: "#854d0e",
  3: "#9a3412",
  4: "#991b1b",
};

function EcologicalHeatmap({
  levels,
  onSet,
}: {
  levels: Record<string, number>;
  onSet: (id: string, val: number) => void;
}) {
  return (
    <div>
      {/* Column headers */}
      <div className="grid mb-1" style={{ gridTemplateColumns: "72px repeat(5, 1fr)" }}>
        <div />
        {ECO_COLS.map((col) => (
          <div key={col} className="text-[8px] font-semibold text-gray-400 text-center uppercase tracking-wide py-0.5">
            {col}
          </div>
        ))}
      </div>

      {/* Rows */}
      <div className="space-y-1">
        {ECO_AREAS.map(({ id, label }) => {
          const selected = levels[id];
          return (
            <div key={id} className="grid items-center gap-0.5" style={{ gridTemplateColumns: "72px repeat(5, 1fr)" }}>
              <div className="text-[10px] font-semibold text-gray-600 truncate pr-1">{label}</div>
              {[0, 1, 2, 3, 4].map((col) => (
                <button
                  key={col}
                  onClick={() => onSet(id, selected === col ? 0 : col)}
                  className="h-7 rounded-sm border transition-all duration-150 cursor-pointer text-[8px] font-bold"
                  style={{
                    backgroundColor: selected === col ? CELL_COLORS[col] : col === 0 ? "#f8fafc" : "#f8fafc",
                    borderColor: selected === col ? (col === 0 ? "#e2e8f0" : CELL_TEXT[col]) : "#e2e8f0",
                    color: selected === col ? CELL_TEXT[col] : "#d1d5db",
                    boxShadow: selected === col && col > 0 ? `inset 0 0 0 1px ${CELL_TEXT[col]}30` : undefined,
                  }}
                >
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
  const { setIntegrationText } = useWorkspace();
  const [levels, setLevels] = useState<Record<string, number>>(
    Object.fromEntries(ECO_AREAS.map((a) => [a.id, 0]))
  );

  const handleSet = useCallback((id: string, val: number) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: val };
      const parts = ECO_AREAS.filter((a) => next[a.id] > 0)
        .map((a) => `${a.label}: ${ECO_COLS[next[a.id]]} impact`);
      setIntegrationText("ecological-intel", parts.length ? `Ecological Intelligence\n${parts.join("\n")}` : "");
      return next;
    });
  }, [setIntegrationText]);

  return (
    <AccordionShell icon={<Leaf size={11} className="text-slate-500 shrink-0" />}
      label="Ecological Intelligence" isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      <EcologicalHeatmap levels={levels} onSet={handleSet} />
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
