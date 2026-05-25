import { useState, useCallback } from "react";
import { ChevronDown, ChevronRight, X, TrendingUp, Users, Compass, Leaf, BarChart2, Zap, DollarSign, HeartHandshake, Wind, Flower2, Droplets, Globe2, Mic, GraduationCap, BookOpen, Baby, Tv, Building2 } from "lucide-react";
import { motion } from "framer-motion";
import { useWorkspace } from "./WorkspaceContext";

export interface EcosystemCard {
  id: string;
  label: string;
  type: "business" | "community" | "cultural" | "ecological";
  description: string;
}

export const ECOSYSTEM_CARDS: EcosystemCard[] = [
  { id: "business-intel",   label: "Business Intelligence",   type: "business",   description: "Track signals across market, competition, revenue, and customer domains." },
  { id: "community-intel",  label: "Community Intelligence",  type: "community",  description: "Gauge community sentiment and surface key voices and signals." },
  { id: "cultural-intel",   label: "Cultural Intelligence",   type: "cultural",   description: "Map cultural values, practices, narratives, and tensions." },
  { id: "ecological-intel", label: "Ecological Intelligence", type: "ecological", description: "Assess environmental impact across climate, biodiversity, resources, and society." },
];

// ── Accordion shell ────────────────────────────────────────────────────────────

interface CardProps { isExpanded: boolean; onToggle: () => void; onRemove: () => void; }

function AccordionShell({ icon, label, badge, badgeColor, isExpanded, onToggle, onRemove, children }: {
  icon: React.ReactNode; label: string; badge?: string; badgeColor?: string;
  isExpanded: boolean; onToggle: () => void; onRemove: () => void; children: React.ReactNode;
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
          {badge && (
            <span className={`ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold rounded-full leading-none ${badgeColor}`}>
              {badge}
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

// ── Business Intelligence ──────────────────────────────────────────────────────
// 4 signal-strength tiles (Market / Competition / Revenue / Customer)
// Click a tile to cycle signal: 0 → 1 → 2 → 3 → 4 → 0

const BIZ_DOMAINS = [
  { id: "market",      label: "Market",      Icon: BarChart2,      from: "from-blue-400",   to: "to-blue-600",   glow: "shadow-blue-200",   badge: "bg-blue-100 text-blue-700" },
  { id: "competition", label: "Competition", Icon: Zap,            from: "from-purple-400", to: "to-purple-600", glow: "shadow-purple-200", badge: "bg-purple-100 text-purple-700" },
  { id: "revenue",     label: "Revenue",     Icon: DollarSign,     from: "from-emerald-400",to: "to-emerald-600",glow: "shadow-emerald-200",badge: "bg-emerald-100 text-emerald-700" },
  { id: "customer",    label: "Customer",    Icon: HeartHandshake, from: "from-amber-400",  to: "to-amber-600",  glow: "shadow-amber-200",  badge: "bg-amber-100 text-amber-700" },
];

const SIGNAL_LABELS = ["None", "Weak", "Low", "Strong", "Peak"];

function BusinessCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [levels, setLevels] = useState<Record<string, number>>({ market: 0, competition: 0, revenue: 0, customer: 0 });

  const cycle = useCallback((id: string) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: (prev[id] + 1) % 5 };
      const parts = BIZ_DOMAINS
        .filter((d) => next[d.id] > 0)
        .map((d) => `${d.label}: ${SIGNAL_LABELS[next[d.id]]} signal`);
      setIntegrationText("business-intel", parts.length ? `Business Intelligence\n${parts.join("\n")}` : "");
      return next;
    });
  }, [setIntegrationText]);

  const active = Object.values(levels).filter(Boolean).length;

  return (
    <AccordionShell icon={<TrendingUp size={12} className="text-blue-400 shrink-0" />} label="Business Intelligence"
      badge={active > 0 ? String(active) : undefined} badgeColor="bg-blue-100 text-blue-700"
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      <div className="grid grid-cols-2 gap-2">
        {BIZ_DOMAINS.map(({ id, label, Icon, from, to, glow }) => {
          const lvl = levels[id];
          const pct = (lvl / 4) * 100;
          return (
            <motion.button
              key={id}
              onClick={() => cycle(id)}
              whileTap={{ scale: 0.95 }}
              className={`relative rounded-xl overflow-hidden p-3 text-left transition-all duration-300 ${
                lvl > 0 ? `shadow-lg ${glow}` : "shadow-sm"
              } bg-gray-50 border border-gray-100 hover:border-gray-200 cursor-pointer`}
            >
              {/* fill layer */}
              <div
                className={`absolute inset-0 bg-gradient-to-br ${from} ${to} transition-all duration-500`}
                style={{ opacity: pct / 200 }}
              />
              <div className="relative z-10">
                <div className={`inline-flex p-1.5 rounded-lg mb-1.5 bg-gradient-to-br ${from} ${to}`}>
                  <Icon size={12} className="text-white" />
                </div>
                <div className="text-[10px] font-bold text-gray-700 mb-1.5">{label}</div>
                {/* signal bars */}
                <div className="flex gap-0.5">
                  {[1,2,3,4].map((bar) => (
                    <div key={bar} className={`flex-1 h-1.5 rounded-full transition-all duration-300 ${
                      lvl >= bar
                        ? `bg-gradient-to-r ${from} ${to}`
                        : "bg-gray-200"
                    }`} />
                  ))}
                </div>
                {lvl > 0 && (
                  <div className={`mt-1 text-[9px] font-semibold bg-gradient-to-r ${from} ${to} bg-clip-text text-transparent`}>
                    {SIGNAL_LABELS[lvl]}
                  </div>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>
    </AccordionShell>
  );
}

// ── Community Intelligence ────────────────────────────────────────────────────
// Top: 3 large sentiment orbs (Struggling / Mixed / Thriving) with pulse glow
// Bottom: 6 voice archetype icon toggles

const SENTIMENTS = [
  { id: "negative", emoji: "😰", label: "Struggling", bg: "bg-red-500",    glow: "shadow-red-300",   ring: "ring-red-400",   light: "bg-red-50" },
  { id: "mixed",    emoji: "😐", label: "Mixed",      bg: "bg-amber-400",  glow: "shadow-amber-300", ring: "ring-amber-400", light: "bg-amber-50" },
  { id: "positive", emoji: "🌱", label: "Thriving",   bg: "bg-emerald-500",glow: "shadow-emerald-300",ring:"ring-emerald-400",light:"bg-emerald-50" },
];

const VOICES = [
  { id: "leaders",  Icon: Mic,           label: "Leaders",  bg: "bg-violet-500", hex: "#8b5cf6" },
  { id: "youth",    Icon: Baby,          label: "Youth",    bg: "bg-pink-500",   hex: "#ec4899" },
  { id: "elders",   Icon: GraduationCap, label: "Elders",   bg: "bg-amber-500",  hex: "#f59e0b" },
  { id: "media",    Icon: Tv,            label: "Media",    bg: "bg-blue-500",   hex: "#3b82f6" },
  { id: "ngos",     Icon: BookOpen,      label: "NGOs",     bg: "bg-teal-500",   hex: "#14b8a6" },
  { id: "business", Icon: Building2,     label: "Business", bg: "bg-indigo-500", hex: "#6366f1" },
];

function CommunityCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [sentiment, setSentiment] = useState<string | null>(null);
  const [voices, setVoices] = useState<Set<string>>(new Set());

  const sync = useCallback((s: string | null, v: Set<string>) => {
    const parts: string[] = [];
    if (s) { const found = SENTIMENTS.find((x) => x.id === s); if (found) parts.push(`Sentiment: ${found.label}`); }
    if (v.size) parts.push(`Active voices: ${[...v].join(", ")}`);
    setIntegrationText("community-intel", parts.length ? `Community Intelligence\n${parts.join("\n")}` : "");
  }, [setIntegrationText]);

  const toggleSentiment = (id: string) => {
    const next = sentiment === id ? null : id;
    setSentiment(next);
    sync(next, voices);
  };

  const toggleVoice = (id: string) => {
    setVoices((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      sync(sentiment, next);
      return next;
    });
  };

  const count = (sentiment ? 1 : 0) + voices.size;

  return (
    <AccordionShell icon={<Users size={12} className="text-purple-400 shrink-0" />} label="Community Intelligence"
      badge={count > 0 ? String(count) : undefined} badgeColor="bg-purple-100 text-purple-700"
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>

      {/* Sentiment orbs */}
      <div className="flex gap-2 mb-3">
        {SENTIMENTS.map((s) => (
          <motion.button
            key={s.id}
            onClick={() => toggleSentiment(s.id)}
            whileTap={{ scale: 0.9 }}
            className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-xl transition-all duration-300 ${
              sentiment === s.id
                ? `${s.light} ring-2 ${s.ring} shadow-lg ${s.glow}`
                : "bg-gray-50 border border-gray-100 hover:bg-gray-100"
            }`}
          >
            <motion.span
              className="text-xl leading-none"
              animate={sentiment === s.id ? { scale: [1, 1.2, 1] } : { scale: 1 }}
              transition={{ repeat: sentiment === s.id ? Infinity : 0, duration: 2 }}
            >
              {s.emoji}
            </motion.span>
            <span className="text-[9px] font-bold text-gray-600">{s.label}</span>
            {sentiment === s.id && (
              <motion.div
                className={`w-1.5 h-1.5 rounded-full ${s.bg}`}
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ repeat: Infinity, duration: 1.2 }}
              />
            )}
          </motion.button>
        ))}
      </div>

      {/* Voice archetypes */}
      <div className="grid grid-cols-3 gap-1.5">
        {VOICES.map(({ id, Icon, label, bg, hex }) => {
          const on = voices.has(id);
          return (
            <motion.button
              key={id}
              onClick={() => toggleVoice(id)}
              whileTap={{ scale: 0.92 }}
              className={`flex flex-col items-center gap-1 py-2 rounded-xl transition-all duration-300 ${
                on ? "shadow-md" : "bg-gray-50 border border-gray-100 hover:bg-gray-100"
              }`}
              style={on ? { backgroundColor: `${hex}18` } : {}}
            >
              <div className={`p-1.5 rounded-lg transition-all duration-300 ${on ? bg : "bg-gray-200"}`}>
                <Icon size={11} className="text-white" />
              </div>
              <span className="text-[9px] font-semibold text-gray-600">{label}</span>
            </motion.button>
          );
        })}
      </div>
    </AccordionShell>
  );
}

// ── Cultural Intelligence ─────────────────────────────────────────────────────
// 4 lens tiles (Values / Practices / Narratives / Tensions)
// Click to cycle intensity: 0 → 1 → 2 → 3 → 0
// Shows as radial ring fill + icon glow

const CULTURAL_LENSES = [
  { id: "values",     label: "Values",     emoji: "✨", from: "from-indigo-400", to: "to-violet-500", glow: "shadow-indigo-200", ring: "#818cf8" },
  { id: "practices",  label: "Practices",  emoji: "🔄", from: "from-pink-400",   to: "to-rose-500",   glow: "shadow-pink-200",   ring: "#f472b6" },
  { id: "narratives", label: "Narratives", emoji: "📖", from: "from-teal-400",   to: "to-cyan-500",   glow: "shadow-teal-200",   ring: "#2dd4bf" },
  { id: "tensions",   label: "Tensions",   emoji: "⚡", from: "from-orange-400", to: "to-red-500",    glow: "shadow-orange-200", ring: "#fb923c" },
];

const INTENSITY_LABELS = ["", "Low", "Medium", "High"];

function CulturalCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [levels, setLevels] = useState<Record<string, number>>({ values: 0, practices: 0, narratives: 0, tensions: 0 });

  const cycle = useCallback((id: string) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: (prev[id] + 1) % 4 };
      const parts = CULTURAL_LENSES
        .filter((l) => next[l.id] > 0)
        .map((l) => `${l.label}: ${INTENSITY_LABELS[next[l.id]]}`);
      setIntegrationText("cultural-intel", parts.length ? `Cultural Intelligence\n${parts.join("\n")}` : "");
      return next;
    });
  }, [setIntegrationText]);

  const active = Object.values(levels).filter(Boolean).length;

  return (
    <AccordionShell icon={<Compass size={12} className="text-teal-400 shrink-0" />} label="Cultural Intelligence"
      badge={active > 0 ? String(active) : undefined} badgeColor="bg-teal-100 text-teal-700"
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      <div className="grid grid-cols-2 gap-2">
        {CULTURAL_LENSES.map(({ id, label, emoji, from, to, glow, ring }) => {
          const lvl = levels[id];
          const pct = lvl / 3;
          const circumference = 2 * Math.PI * 16;
          const dash = circumference * pct;
          return (
            <motion.button
              key={id}
              onClick={() => cycle(id)}
              whileTap={{ scale: 0.93 }}
              className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border transition-all duration-300 cursor-pointer ${
                lvl > 0
                  ? `border-transparent shadow-lg ${glow} bg-white`
                  : "border-gray-100 bg-gray-50 hover:bg-gray-100"
              }`}
            >
              {/* Ring dial */}
              <div className="relative w-10 h-10 flex items-center justify-center">
                <svg className="absolute inset-0 -rotate-90" width="40" height="40" viewBox="0 0 40 40">
                  <circle cx="20" cy="20" r="16" fill="none" stroke="#e5e7eb" strokeWidth="4" />
                  <motion.circle
                    cx="20" cy="20" r="16"
                    fill="none"
                    stroke={ring}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={`${circumference}`}
                    animate={{ strokeDashoffset: circumference - dash }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                  />
                </svg>
                <motion.span
                  className="text-base leading-none z-10"
                  animate={lvl > 0 ? { scale: [1, 1.15, 1] } : { scale: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  {emoji}
                </motion.span>
              </div>
              <div className="text-[10px] font-bold text-gray-700">{label}</div>
              {lvl > 0 && (
                <div className={`text-[9px] font-semibold bg-gradient-to-r ${from} ${to} bg-clip-text text-transparent`}>
                  {INTENSITY_LABELS[lvl]}
                </div>
              )}
            </motion.button>
          );
        })}
      </div>
    </AccordionShell>
  );
}

// ── Ecological Intelligence ───────────────────────────────────────────────────
// 4 area gauges (Climate / Biodiversity / Resources / Social)
// Click to cycle impact: 0 → 1 → 2 → 3 → 4 → 0
// Shown as vertical fill bars that animate upward, color shifts green→red

const ECO_AREAS = [
  { id: "climate",      label: "Climate",      Icon: Wind,    colors: ["#34d399","#fbbf24","#f97316","#ef4444"] },
  { id: "biodiversity", label: "Biodiversity", Icon: Flower2, colors: ["#34d399","#fbbf24","#f97316","#ef4444"] },
  { id: "resources",    label: "Resources",    Icon: Droplets,colors: ["#34d399","#fbbf24","#f97316","#ef4444"] },
  { id: "social",       label: "Social",       Icon: Globe2,  colors: ["#34d399","#fbbf24","#f97316","#ef4444"] },
];

const ECO_IMPACT = ["None", "Low", "Medium", "High", "Critical"];

function EcologicalCard({ onRemove, isExpanded, onToggle }: CardProps) {
  const { setIntegrationText } = useWorkspace();
  const [levels, setLevels] = useState<Record<string, number>>({ climate: 0, biodiversity: 0, resources: 0, social: 0 });

  const cycle = useCallback((id: string) => {
    setLevels((prev) => {
      const next = { ...prev, [id]: (prev[id] + 1) % 5 };
      const parts = ECO_AREAS
        .filter((a) => next[a.id] > 0)
        .map((a) => `${a.label}: ${ECO_IMPACT[next[a.id]]} impact`);
      setIntegrationText("ecological-intel", parts.length ? `Ecological Intelligence\n${parts.join("\n")}` : "");
      return next;
    });
  }, [setIntegrationText]);

  const active = Object.values(levels).filter(Boolean).length;
  const maxLevel = Math.max(...Object.values(levels));
  const badgeColor = maxLevel >= 4 ? "bg-red-100 text-red-700" : maxLevel >= 3 ? "bg-orange-100 text-orange-700" : "bg-green-100 text-green-700";

  return (
    <AccordionShell icon={<Leaf size={12} className="text-green-500 shrink-0" />} label="Ecological Intelligence"
      badge={active > 0 ? ECO_IMPACT[maxLevel] : undefined} badgeColor={badgeColor}
      isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove}>
      <div className="grid grid-cols-4 gap-2">
        {ECO_AREAS.map(({ id, label, Icon, colors }) => {
          const lvl = levels[id];
          const fillPct = (lvl / 4) * 100;
          const color = lvl > 0 ? colors[lvl - 1] : "#e5e7eb";
          return (
            <motion.button
              key={id}
              onClick={() => cycle(id)}
              whileTap={{ scale: 0.93 }}
              className="flex flex-col items-center gap-1.5 cursor-pointer"
            >
              {/* Vertical fill gauge */}
              <div className="relative w-9 h-16 bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                <motion.div
                  className="absolute bottom-0 left-0 right-0 rounded-full"
                  animate={{ height: `${fillPct}%`, backgroundColor: color }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Icon size={13} className={lvl > 0 ? "text-white drop-shadow" : "text-gray-400"} />
                </div>
              </div>
              <div className="text-[9px] font-bold text-gray-600 text-center leading-tight">{label}</div>
              <div
                className="text-[8px] font-semibold transition-colors duration-300"
                style={{ color: lvl > 0 ? color : "#9ca3af" }}
              >
                {ECO_IMPACT[lvl]}
              </div>
            </motion.button>
          );
        })}
      </div>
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
