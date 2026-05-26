import { useState, useEffect, useRef } from "react";
import { ChevronDown, ChevronRight, X, RefreshCw } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import { generateDesignCards } from "./designEngine";
import type { DesignCard } from "./designEngine";

export interface DesignOption {
  id: string;
  label: string;
  description: string;
  cardType: "images" | "fonts" | "layouts" | "styles";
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

// ── Sub-card component ──────────────────────────────────────────────────────────

function RecommendationCard({ card }: { card: DesignCard }) {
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
          <span className="text-xs font-semibold text-gray-800 leading-snug">
            {card.dimension}
          </span>
        </button>
      </div>
      {expanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2 space-y-2.5">
          <div>
            <p className="text-[9px] font-semibold text-[#6aaa1e] uppercase tracking-wider mb-0.5">
              Recommendation
            </p>
            <p className="text-[11px] text-gray-700 leading-relaxed">{card.recommendation}</p>
          </div>
          <div>
            <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">
              Rationale
            </p>
            <p className="text-[11px] text-gray-500 leading-relaxed italic">{card.rationale}</p>
          </div>
          {card.signals.length > 0 && (
            <div>
              <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                Informed by
              </p>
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

// ── Accordion card ──────────────────────────────────────────────────────────────

function DesignAccordionCard({
  option,
  isExpanded,
  onToggle,
  onRemove,
}: {
  option: DesignOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  autoIntegrate: boolean;
}) {
  const {
    fullText,
    notes,
    activeFrameworkIds,
    insightCards,
    ecosystemScores,
    location,
  } = useWorkspace();

  const [cards, setCards] = useState<DesignCard[]>([]);
  const prevKeyRef = useRef("");

  const hasContent = !!fullText.trim() || activeFrameworkIds.length > 0 || insightCards.length > 0;

  function compute() {
    const result = generateDesignCards(option.cardType, {
      activeFrameworkIds,
      ecosystemScores,
      insightCards,
      fullText,
      notes,
      location,
    });
    setCards(result);
  }

  // Derive a stable dep key from all signals
  const depKey = [
    activeFrameworkIds.join(","),
    insightCards.length,
    Object.values(ecosystemScores).join(","),
    fullText.slice(0, 200),
    notes.slice(0, 100),
  ].join("|");

  // Recompute when expanded and signals change
  useEffect(() => {
    if (!isExpanded) return;
    if (depKey === prevKeyRef.current) return;
    prevKeyRef.current = depKey;
    compute();
  }, [isExpanded, depKey]);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800">{option.label}</span>
          {cards.length > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {cards.length}
            </span>
          )}
        </button>
        {hasContent && (
          <button
            onClick={(e) => { e.stopPropagation(); prevKeyRef.current = ""; compute(); }}
            className="mr-1 text-gray-300 hover:text-[#8dc63f] transition-colors shrink-0"
            title="Refresh"
          >
            <RefreshCw size={11} />
          </button>
        )}
        <button
          onClick={onRemove}
          className="ml-1 text-gray-300 hover:text-gray-500 transition-colors shrink-0"
        >
          <X size={12} />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2">
          {!hasContent ? (
            <p className="text-[11px] text-gray-400 italic leading-relaxed">
              {option.description}
            </p>
          ) : cards.length === 0 ? (
            <p className="text-[11px] text-gray-400 italic leading-relaxed">
              Add content, frameworks, or run Recommendations to generate design direction.
            </p>
          ) : (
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

// ── Container ───────────────────────────────────────────────────────────────────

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
