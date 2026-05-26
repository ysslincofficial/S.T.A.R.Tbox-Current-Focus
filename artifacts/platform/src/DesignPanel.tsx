import { useState, useCallback, useEffect, useRef } from "react";
import { ChevronDown, ChevronRight, X, Zap, Loader2, RefreshCw } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import type { PersonalStyleCard } from "./WorkspaceContext";

export interface DesignOption {
  id: string;
  label: string;
  description: string;
  cardType: string;
}

export const DESIGN_OPTIONS: DesignOption[] = [
  {
    id: "images",
    label: "Images",
    description: "Photography direction, illustration style, image treatment, and visual subject matter.",
    cardType: "images",
  },
  {
    id: "fonts",
    label: "Fonts",
    description: "Typeface pairings, typographic scale, weights, and spacing for your project.",
    cardType: "fonts",
  },
  {
    id: "layouts",
    label: "Layouts",
    description: "Grid system, spacing rhythm, visual hierarchy, and layout patterns.",
    cardType: "layouts",
  },
  {
    id: "styles",
    label: "Styles",
    description: "Colour palette, border radius, shadows, icon style, and overall visual system.",
    cardType: "styles",
  },
];

// ── Build rich cross-panel context ────────────────────────────────────────────

function buildDesignContext(params: {
  fullText: string;
  notes: string;
  activeFrameworkIds: string[];
  insightCards: { lens: string; finding: string; action: string }[];
  ecosystemScores: Record<string, number>;
  integrationTexts: Record<string, string>;
  location: { display?: string } | null;
  topPriorityLens: string | null;
}): string {
  const parts: string[] = [];

  if (params.fullText.trim()) {
    parts.push(`=== WORKSPACE CONTENT ===\n${params.fullText.slice(0, 4000)}`);
  }

  if (params.notes.trim()) {
    parts.push(`=== USER NOTES ===\n${params.notes.slice(0, 1000)}`);
  }

  if (params.activeFrameworkIds.length) {
    const label = params.topPriorityLens
      ? `Primary lens: ${params.topPriorityLens}. All active: ${params.activeFrameworkIds.join(", ")}`
      : params.activeFrameworkIds.join(", ");
    parts.push(`=== ACTIVE CULTURAL FRAMEWORKS ===\n${label}`);
  }

  if (params.insightCards.length) {
    const summary = params.insightCards
      .slice(0, 6)
      .map((c) => `[${c.lens}] ${c.finding} → ${c.action}`)
      .join("\n");
    parts.push(`=== SYNTHESIS INSIGHTS (from Recommendations panel) ===\n${summary}`);
  }

  const scoreEntries = Object.entries(params.ecosystemScores).filter(([, v]) => v > 0);
  if (scoreEntries.length) {
    const scoreLines = scoreEntries.map(([k, v]) => `${k}: ${v}/4`).join(", ");
    parts.push(`=== ECOSYSTEM SCORES ===\n${scoreLines}`);
  }

  const integrationEntries = Object.entries(params.integrationTexts)
    .filter(([, v]) => v?.trim())
    .slice(0, 3);
  if (integrationEntries.length) {
    const integrationSummary = integrationEntries
      .map(([k, v]) => `[${k}]: ${v.slice(0, 400)}`)
      .join("\n");
    parts.push(`=== INTELLIGENCE FROM OTHER PANELS ===\n${integrationSummary}`);
  }

  if (params.location?.display) {
    parts.push(`=== LOCATION ===\n${params.location.display}`);
  }

  return parts.join("\n\n");
}

// ── AI design hook ─────────────────────────────────────────────────────────────

function useAIDesign(cardType: string) {
  const {
    fullText,
    notes,
    activeFrameworkIds,
    insightCards,
    ecosystemScores,
    integrationTexts,
    location,
    topPriorityLens,
  } = useWorkspace();

  const [cards, setCards] = useState<PersonalStyleCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const generate = useCallback(async () => {
    if (!fullText.trim() && !insightCards.length) return;

    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setLoading(true);
    setError(null);
    setCards([]);

    const context = buildDesignContext({
      fullText,
      notes,
      activeFrameworkIds,
      insightCards,
      ecosystemScores,
      integrationTexts,
      location,
      topPriorityLens,
    });

    try {
      const res = await fetch("/api/design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({ context, cardType }),
      });

      if (!res.ok || !res.body) {
        setError("Request failed");
        setLoading(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const payload = JSON.parse(line.slice(6));
            if (payload.error) { setError(payload.error); setLoading(false); return; }
            if (payload.done && payload.cards) { setCards(payload.cards); setLoading(false); return; }
          } catch { /* partial chunk */ }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setLoading(false);
    }
  }, [cardType, fullText, notes, activeFrameworkIds, insightCards, ecosystemScores, integrationTexts, location, topPriorityLens]);

  return { generate, loading, error, cards };
}

// ── Sub-card component ─────────────────────────────────────────────────────────

function RecommendationCard({ card }: { card: PersonalStyleCard }) {
  const [expanded, setExpanded] = useState(true);
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={() => setExpanded((v) => !v)} className="flex items-center gap-1.5 flex-1 text-left">
          {expanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800 leading-snug">{card.dimension}</span>
        </button>
      </div>
      {expanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2 space-y-2.5">
          <div>
            <p className="text-[9px] font-semibold text-[#6aaa1e] uppercase tracking-wider mb-0.5">Recommendation</p>
            <p className="text-[11px] text-gray-700 leading-relaxed">{card.recommendation}</p>
          </div>
          <div>
            <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">Rationale</p>
            <p className="text-[11px] text-gray-500 leading-relaxed italic">{card.rationale}</p>
          </div>
          {card.signals?.length > 0 && (
            <div>
              <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Informed by</p>
              <ul className="space-y-0.5">
                {card.signals.map((signal, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-[#8dc63f] font-bold text-[10px] mt-0.5 shrink-0">·</span>
                    <p className="text-[10px] text-gray-500 leading-relaxed">{signal}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Accordion card ─────────────────────────────────────────────────────────────

function DesignAccordionCard({
  option,
  isExpanded,
  onToggle,
  onRemove,
  autoIntegrate,
}: {
  option: DesignOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  autoIntegrate: boolean;
}) {
  const { fullText, activeFrameworkIds, insightCards, ecosystemScores } = useWorkspace();
  const { generate, loading, error, cards } = useAIDesign(option.cardType);
  const hasContent = !!fullText.trim() || insightCards.length > 0;
  const hasCards = cards.length > 0;
  const prevDepsRef = useRef("");

  // Build a dep key from all cross-panel signals
  const depKey = [
    fullText.slice(0, 200),
    activeFrameworkIds.join(","),
    insightCards.length,
    Object.values(ecosystemScores).join(","),
  ].join("|");

  // Auto-generate when expanded and any content is present
  useEffect(() => {
    if (!isExpanded || !hasContent) return;
    if (depKey === prevDepsRef.current) return;
    prevDepsRef.current = depKey;
    generate();
  }, [isExpanded, hasContent, depKey]);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800">{option.label}</span>
          {loading && <Loader2 size={10} className="ml-1.5 text-gray-400 animate-spin shrink-0" />}
          {!loading && hasCards && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {cards.length}
            </span>
          )}
          {autoIntegrate && (
            <span className="ml-1.5 flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-medium bg-[#f0f8e8] text-[#4a8a10] rounded-full leading-none">
              <Zap size={8} />Live
            </span>
          )}
        </button>
        {hasContent && !loading && (
          <button
            onClick={(e) => { e.stopPropagation(); generate(); }}
            className="mr-1 text-gray-300 hover:text-[#8dc63f] transition-colors shrink-0"
            title="Refresh"
          >
            <RefreshCw size={11} />
          </button>
        )}
        <button onClick={onRemove} className="ml-1 text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={12} />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2">
          {!hasContent && (
            <p className="text-[11px] text-gray-400 italic leading-relaxed">{option.description}</p>
          )}

          {loading && (
            <div className="flex items-center justify-center py-6 gap-2 text-gray-400">
              <Loader2 size={14} className="animate-spin" />
              <span className="text-[11px]">Analysing your workspace…</span>
            </div>
          )}

          {error && !loading && (
            <p className="text-[11px] text-red-400 leading-relaxed py-2">{error}</p>
          )}

          {hasCards && !loading && (
            <div>
              <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
                {cards.length} Recommendation{cards.length !== 1 ? "s" : ""}
              </p>
              {cards.map((card) => (
                <RecommendationCard key={card.id} card={card} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Container ──────────────────────────────────────────────────────────────────

export function DesignPanelContainer({
  activeOptions,
  expandedCards,
  onToggle,
  onRemove,
  autoIntegrate,
}: {
  activeOptions: DesignOption[];
  expandedCards: string[];
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  autoIntegrate: boolean;
}) {
  return (
    <>
      {activeOptions.map((option) => (
        <DesignAccordionCard
          key={option.id}
          option={option}
          isExpanded={expandedCards.includes(option.id)}
          onToggle={() => onToggle(option.id)}
          onRemove={() => onRemove(option.id)}
          autoIntegrate={autoIntegrate}
        />
      ))}
    </>
  );
}
