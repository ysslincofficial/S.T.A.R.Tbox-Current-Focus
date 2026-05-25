import { useState, useRef, useCallback } from "react";
import { ChevronDown, ChevronRight, X, Sparkles, Loader2, Check } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import type { InventorySortMode } from "./WorkspaceContext";

export interface RecommendationOption {
  id: string;
  label: string;
  content: string;
}

export const RECOMMENDATION_OPTIONS: RecommendationOption[] = [
  { id: "quick-wins",    label: "Quick Wins",              content: "High-impact, low-effort actions you can act on immediately." },
  { id: "strategic",     label: "Strategic Moves",         content: "Longer-horizon decisions that reshape your competitive position." },
  { id: "priority",      label: "Priority Actions",        content: "The most important next steps ranked by impact." },
  { id: "next-steps",    label: "Next Steps",              content: "A clear, sequential list of what happens after this session." },
  { id: "roadmap",       label: "Roadmap Items",           content: "Initiatives to add to your product or strategic roadmap." },
  { id: "launch-plan",   label: "Launch Plan",             content: "A phased plan for bringing your idea, product, or initiative to market." },
  { id: "org-structure", label: "Organizational Structure",content: "How your information should be sorted and structured — personalized to how you think and work." },
];

// ── Organizational Structure body ─────────────────────────────────────────────

const SORT_META: Record<string, { label: string; icon: string; color: string }> = {
  alpha: { label: "A–Z (Alphabetical)", icon: "🔤", color: "#6366f1" },
  date:  { label: "By Date",            icon: "📅", color: "#0ea5e9" },
  type:  { label: "By File Type",       icon: "🗂️", color: "#f59e0b" },
};

function OrgStructureBody({ description }: { description: string }) {
  const { fullText, setInventorySortMode, inventorySortMode } = useWorkspace();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [suggestedMode, setSuggestedMode] = useState<InventorySortMode | null>(null);
  const [applied, setApplied] = useState(false);
  const loadingRef = useRef(false);

  const generate = useCallback(async () => {
    if (!fullText.trim() || loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setResult("");
    setSuggestedMode(null);
    setApplied(false);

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
            if (data.chunk) { full += data.chunk; setResult(full); }
            if (data.done) {
              const m = full.match(/\b(alpha|date|type)\b/i);
              if (m) setSuggestedMode(m[1].toLowerCase() as InventorySortMode);
            }
          } catch {}
        }
      }
    } catch (e) { console.error(e); }
    finally { loadingRef.current = false; setLoading(false); }
  }, [fullText]);

  const apply = () => {
    if (!suggestedMode) return;
    setInventorySortMode(suggestedMode);
    setApplied(true);
  };

  const reset = () => {
    setInventorySortMode(null);
    setApplied(false);
  };

  if (!fullText.trim()) {
    return <p className="text-[11px] text-gray-400 leading-relaxed">{description}</p>;
  }

  return (
    <div className="space-y-3">
      <button onClick={generate} disabled={loading}
        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
          !loading ? "bg-[#8dc63f] hover:bg-[#7ab535] text-black" : "bg-gray-100 text-gray-400 cursor-not-allowed"
        }`}>
        {loading ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />}
        {loading ? "Analysing…" : "Generate Recommendation"}
      </button>

      {result && (
        <div className="border border-gray-200 rounded-lg p-3 space-y-3">
          <p className="text-[11px] text-gray-700 leading-relaxed">{result}</p>

          {suggestedMode && (
            <div className="border-t border-gray-100 pt-3 space-y-2">
              <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Recommended structure</p>
              <div className="flex items-center gap-2 p-2 rounded-md bg-gray-50">
                <span className="text-[14px]">{SORT_META[suggestedMode]?.icon}</span>
                <span className="text-[11px] font-semibold text-gray-800">{SORT_META[suggestedMode]?.label}</span>
              </div>

              {!applied ? (
                <button onClick={apply}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded-md transition-colors w-full justify-center">
                  Apply to Inventory
                </button>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#f0f8e8] text-[#4a8a10] rounded-md border border-[#c8e89a]">
                    <Check size={11} />
                    Applied — Inventory is now sorted {SORT_META[suggestedMode]?.label}
                  </div>
                  <button onClick={reset} className="text-[10px] text-gray-400 hover:text-gray-600 transition-colors w-full text-center">
                    Reset to manual sorting
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {inventorySortMode && !result && (
        <div className="flex items-center justify-between p-2 rounded-md bg-[#f0f8e8] border border-[#c8e89a]">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px]">{SORT_META[inventorySortMode]?.icon}</span>
            <span className="text-[10px] font-semibold text-[#4a8a10]">Active: {SORT_META[inventorySortMode]?.label}</span>
          </div>
          <button onClick={reset} className="text-[9px] text-gray-400 hover:text-gray-600 transition-colors">Reset</button>
        </div>
      )}
    </div>
  );
}

function EmptyPipelineNote({ description }: { description: string }) {
  const { brainstormText, fullText } = useWorkspace();
  if (fullText.trim()) {
    return (
      <p className="text-[11px] text-gray-400 italic leading-relaxed">
        Run Generate in the Synthesize panel to surface recommendations here.
      </p>
    );
  }
  if (!brainstormText.trim()) {
    return <p className="text-[11px] text-gray-400 leading-relaxed">{description}</p>;
  }
  return (
    <p className="text-[11px] text-gray-400 italic leading-relaxed">
      Run Generate in the Synthesize panel to surface recommendations here.
    </p>
  );
}

function CardBody({ optionId, description }: { optionId: string; description: string }) {
  const { insightCards } = useWorkspace();

  if (!insightCards.length) {
    return <EmptyPipelineNote description={description} />;
  }

  if (optionId === "quick-wins") {
    return (
      <ol className="space-y-2">
        {insightCards.map((card, i) => (
          <li key={card.id} className="flex gap-2">
            <span className="text-[10px] font-bold text-[#6aaa1e] shrink-0 mt-0.5">{i + 1}.</span>
            <div>
              <p className="text-[11px] font-semibold text-gray-700 leading-snug">{card.action}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">{card.lens}</p>
            </div>
          </li>
        ))}
      </ol>
    );
  }

  if (optionId === "strategic") {
    return (
      <div className="space-y-2.5">
        {insightCards.map((card) => (
          <div key={card.id} className="border-l-2 border-gray-200 pl-2.5">
            <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-0.5">{card.lens}</p>
            <p className="text-[11px] text-gray-700 leading-relaxed">{card.finding}</p>
          </div>
        ))}
      </div>
    );
  }

  if (optionId === "priority") {
    const sorted = [...insightCards];
    return (
      <div className="space-y-1.5">
        {sorted.map((card, i) => (
          <div key={card.id} className="flex items-start gap-2 p-2 rounded bg-gray-50">
            <span className="text-[10px] font-bold text-gray-400 shrink-0 w-4 text-right mt-0.5">{i + 1}</span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-gray-800 leading-snug truncate">{card.title}</p>
              <p className="text-[10px] text-gray-500 leading-snug mt-0.5">{card.action}</p>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (optionId === "next-steps") {
    return (
      <ol className="space-y-2">
        {insightCards.map((card, i) => (
          <li key={card.id} className="flex gap-2 items-start">
            <span
              className="shrink-0 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold mt-0.5"
              style={{ backgroundColor: "#f0f8e8", color: "#4a8a10" }}
            >
              {i + 1}
            </span>
            <p className="text-[11px] text-gray-700 leading-snug">{card.action}</p>
          </li>
        ))}
      </ol>
    );
  }

  if (optionId === "roadmap") {
    return (
      <div className="space-y-2">
        {insightCards.map((card) => (
          <div key={card.id} className="border border-gray-200 rounded px-2.5 py-2">
            <p className="text-[11px] font-semibold text-gray-800 leading-snug">{card.title}</p>
            <p className="text-[10px] text-gray-500 mt-0.5 leading-snug">{card.action}</p>
            {card.tension && (
              <p className="text-[10px] text-amber-500 italic mt-1 leading-snug">{card.tension}</p>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (optionId === "org-structure") {
    return <OrgStructureBody description={description} />;
  }

  if (optionId === "launch-plan") {
    const phases = [
      { label: "Phase 1 — Prepare", color: "#6366f1", cards: insightCards.slice(0, Math.ceil(insightCards.length / 3)) },
      { label: "Phase 2 — Launch",  color: "#8dc63f", cards: insightCards.slice(Math.ceil(insightCards.length / 3), Math.ceil(insightCards.length * 2 / 3)) },
      { label: "Phase 3 — Scale",   color: "#f59e0b", cards: insightCards.slice(Math.ceil(insightCards.length * 2 / 3)) },
    ];
    return (
      <div className="space-y-3">
        {phases.map((phase) => (
          <div key={phase.label}>
            <div className="flex items-center gap-1.5 mb-1.5">
              <div className="h-px flex-1" style={{ backgroundColor: phase.color + "40" }} />
              <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: phase.color }}>{phase.label}</span>
              <div className="h-px flex-1" style={{ backgroundColor: phase.color + "40" }} />
            </div>
            {phase.cards.length === 0 && (
              <p className="text-[10px] text-gray-300 text-center italic">—</p>
            )}
            <div className="space-y-1">
              {phase.cards.map((card, i) => (
                <div key={card.id} className="flex gap-2 items-start p-1.5 rounded" style={{ backgroundColor: phase.color + "08" }}>
                  <span className="text-[9px] font-bold shrink-0 mt-0.5" style={{ color: phase.color }}>{i + 1}.</span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-gray-800 leading-snug">{card.action}</p>
                    <p className="text-[9px] text-gray-400 mt-0.5 leading-snug">{card.lens}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return null;
}

export function RecommendationsAccordionCard({
  option,
  isExpanded,
  onToggle,
  onRemove,
}: {
  option: RecommendationOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800">{option.label}</span>
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={12} />
        </button>
      </div>
      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2">
          <CardBody optionId={option.id} description={option.content} />
        </div>
      )}
    </div>
  );
}
