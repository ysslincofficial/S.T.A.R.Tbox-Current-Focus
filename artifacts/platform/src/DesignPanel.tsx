import { useState, useCallback, useRef } from "react";
import { ChevronDown, ChevronRight, X, Sparkles, Loader2, RefreshCw, AlertCircle, Zap } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import type { PersonalStyleCard } from "./WorkspaceContext";
import { FRAMEWORK_REGIONS } from "./FrameworkPanel";

export interface DesignOption {
  id: string;
  label: string;
  description: string;
}

export const DESIGN_OPTIONS: DesignOption[] = [
  {
    id: "personal-style",
    label: "Personal Style",
    description: "Design recommendations derived from your workspace content and cultural frameworks.",
  },
];

function getLabelForId(id: string): string {
  for (const region of FRAMEWORK_REGIONS) {
    const fw = region.frameworks.find((f) => f.id === id);
    if (fw) return fw.label;
  }
  return id;
}

function usePersonalStyleGenerate() {
  const { fullText, activeFrameworkIds, setPersonalStyleCards } = useWorkspace();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localCards, setLocalCards] = useState<PersonalStyleCard[]>([]);
  const loadingRef = useRef(false);

  const generate = useCallback(async () => {
    if (!fullText.trim() || loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    setLocalCards([]);
    setPersonalStyleCards([]);

    const frameworks = activeFrameworkIds.map(getLabelForId);

    try {
      const response = await fetch("/api/design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: fullText, frameworks }),
      });

      if (!response.ok || !response.body) {
        setError(`API error: ${response.status}`);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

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
            if (data.done && data.cards) {
              const cards = data.cards as PersonalStyleCard[];
              setLocalCards(cards);
              setPersonalStyleCards(cards);
            }
            if (data.error) setError(data.error);
          } catch {}
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [fullText, activeFrameworkIds, setPersonalStyleCards]);

  return { generate, loading, error, localCards };
}

function RecommendationCard({ card }: { card: PersonalStyleCard }) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 flex-1 text-left"
        >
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

export function PersonalStyleAccordionCard({
  isExpanded,
  onToggle,
  onRemove,
  autoIntegrate,
}: {
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  autoIntegrate: boolean;
}) {
  const { fullText } = useWorkspace();
  const { generate, loading, error, localCards } = usePersonalStyleGenerate();
  const hasContent = !!fullText.trim();
  const hasCards = localCards.length > 0;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800">Personal Style</span>
          {hasCards && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {localCards.length}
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
            <p className="text-[11px] text-gray-400 italic mb-3 leading-relaxed">
              Add content in Brainstorm or Integrations, then generate your personal design profile.
            </p>
          )}

          <button
            onClick={generate}
            disabled={!hasContent || loading}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors mb-3 ${
              hasContent && !loading
                ? "bg-[#8dc63f] hover:bg-[#7ab535] text-black"
                : "bg-gray-100 text-gray-400 cursor-not-allowed"
            }`}
          >
            {loading
              ? <Loader2 size={11} className="animate-spin" />
              : hasCards
              ? <RefreshCw size={11} />
              : <Sparkles size={11} />}
            {loading ? "Analysing…" : hasCards ? "Re-generate" : "Generate"}
          </button>

          {error && (
            <div className="flex items-start gap-1.5 mb-3 p-2 bg-red-50 rounded-md">
              <AlertCircle size={12} className="text-red-400 shrink-0 mt-0.5" />
              <p className="text-[11px] text-red-600 leading-relaxed">{error}</p>
            </div>
          )}

          {loading && (
            <p className="text-[11px] text-gray-400 italic leading-relaxed mb-3">
              Reading your content through the active frameworks…
            </p>
          )}

          {hasCards && (
            <div>
              <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
                {localCards.length} Recommendation{localCards.length !== 1 ? "s" : ""}
              </p>
              {localCards.map((card) => (
                <RecommendationCard key={card.id} card={card} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function DesignPanelContainer({
  expandedCards,
  onToggle,
  onRemove,
  autoIntegrate,
}: {
  expandedCards: string[];
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  autoIntegrate: boolean;
}) {
  return (
    <PersonalStyleAccordionCard
      isExpanded={expandedCards.includes("personal-style")}
      onToggle={() => onToggle("personal-style")}
      onRemove={() => onRemove("personal-style")}
      autoIntegrate={autoIntegrate}
    />
  );
}
