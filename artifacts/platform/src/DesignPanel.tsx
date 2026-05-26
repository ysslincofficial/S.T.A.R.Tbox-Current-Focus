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
    description: "Photography direction, illustration style, image treatment, and visual subject matter for your project.",
    cardType: "images",
  },
  {
    id: "fonts",
    label: "Fonts",
    description: "Typeface pairings, typographic scale, weights, and spacing tailored to your content and audience.",
    cardType: "fonts",
  },
  {
    id: "layouts",
    label: "Layouts",
    description: "Grid system, spacing rhythm, visual hierarchy, and layout patterns for your digital product.",
    cardType: "layouts",
  },
  {
    id: "styles",
    label: "Styles",
    description: "Colour palette, border radius, shadows, icon style, and your overall visual design system.",
    cardType: "styles",
  },
];

// ── AI design hook ─────────────────────────────────────────────────────────────

function useAIDesign(cardType: string) {
  const { fullText, activeFrameworkIds } = useWorkspace();
  const [cards, setCards] = useState<PersonalStyleCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const generate = useCallback(async () => {
    if (!fullText.trim()) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setLoading(true);
    setError(null);
    setCards([]);

    try {
      const res = await fetch("/api/design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          content: fullText,
          frameworks: activeFrameworkIds,
          cardType,
        }),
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
            if (payload.error) {
              setError(payload.error);
              setLoading(false);
              return;
            }
            if (payload.done && payload.cards) {
              setCards(payload.cards);
              setLoading(false);
              return;
            }
          } catch {
            // partial chunk — ignore
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setLoading(false);
    }
  }, [cardType, fullText, activeFrameworkIds]);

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
              <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Signals from your content</p>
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
  const { fullText, activeFrameworkIds } = useWorkspace();
  const { generate, loading, error, cards } = useAIDesign(option.cardType);
  const hasContent = !!fullText.trim();
  const hasCards = cards.length > 0;
  const prevDepsRef = useRef("");

  // Auto-integrate: re-generate when content or frameworks change
  useEffect(() => {
    if (!autoIntegrate || !fullText.trim()) return;
    const deps = `${fullText.slice(0, 200)}|${activeFrameworkIds.join(",")}`;
    if (deps === prevDepsRef.current) return;
    prevDepsRef.current = deps;
    generate();
  }, [autoIntegrate, fullText, activeFrameworkIds.join(",")]);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800">{option.label}</span>
          {loading && (
            <Loader2 size={10} className="ml-1.5 text-gray-400 animate-spin shrink-0" />
          )}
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
            title="Regenerate"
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
            <p className="text-[11px] text-gray-400 italic mb-3 leading-relaxed">{option.description}</p>
          )}

          {hasContent && !hasCards && !loading && !error && (
            <div className="flex flex-col items-center py-4 gap-2">
              <p className="text-[11px] text-gray-400 text-center leading-relaxed">{option.description}</p>
              <button
                onClick={generate}
                className="mt-1 px-3 py-1.5 text-[11px] font-semibold bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded-md transition-colors"
              >
                Generate
              </button>
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center py-6 gap-2 text-gray-400">
              <Loader2 size={14} className="animate-spin" />
              <span className="text-[11px]">Generating recommendations…</span>
            </div>
          )}

          {error && !loading && (
            <div className="py-3 space-y-2">
              <p className="text-[11px] text-red-400 leading-relaxed">{error}</p>
              <button
                onClick={generate}
                className="px-3 py-1.5 text-[11px] font-semibold bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-md transition-colors"
              >
                Retry
              </button>
            </div>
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
