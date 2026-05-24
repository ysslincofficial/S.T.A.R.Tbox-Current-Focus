import { useState } from "react";
import { ChevronDown, ChevronRight, X } from "lucide-react";

const FRAMEWORKS = [
  "Systems Thinking",
  "Ubuntu",
  "Ikigai",
  "Indigenous Knowledge Systems",
  "Spiral Dynamics",
  "Appreciative Inquiry",
  "Cultural Dimensions (Hofstede)",
  "Regenerative Design",
  "Confucian Ethics",
  "Complexity Theory",
  "Decolonial Analysis",
  "Feminist Economics",
];

interface InsightCard {
  id: string;
  title: string;
  lens: string;
  finding: string;
  action: string;
  tension: string;
}

interface SynthesizePanelProps {
  onCardsGenerated?: (cards: InsightCard[]) => void;
}

function InsightCardItem({ card, onRemove }: { card: InsightCard; onRemove: () => void }) {
  const [expanded, setExpanded] = useState(true);
  return (
    <div className="border border-[#8dc63f]/40 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2 bg-[#f8fdf0]">
        <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-1.5 flex-1 text-left">
          {expanded
            ? <ChevronDown size={13} className="text-[#6aaa1e] shrink-0" />
            : <ChevronRight size={13} className="text-[#6aaa1e] shrink-0" />}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-gray-800 truncate">{card.title}</p>
            <p className="text-[10px] text-[#6aaa1e] font-medium">{card.lens}</p>
          </div>
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={12} />
        </button>
      </div>
      {expanded && (
        <div className="px-3 pb-3 pt-2 border-t border-[#8dc63f]/20 space-y-2">
          <div>
            <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Finding</p>
            <p className="text-xs text-gray-700 leading-relaxed">{card.finding}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Action</p>
            <p className="text-xs text-gray-700 leading-relaxed">{card.action}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold text-amber-500 uppercase tracking-wide mb-0.5">Tension</p>
            <p className="text-xs text-gray-500 leading-relaxed italic">{card.tension}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function SynthesizeContent({ onCardsGenerated }: SynthesizePanelProps) {
  const [cards] = useState<InsightCard[]>([]);

  void onCardsGenerated;

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="p-4 space-y-2">
        <h2 className="text-sm font-semibold text-gray-800">Synthesize</h2>
        <p className="text-xs text-gray-500 leading-relaxed">
          Distil insights from your workspace content by applying diverse cultural and analytical frameworks to surface patterns, tensions, and actionable findings.
        </p>
      </div>

      {cards.length > 0 && (
        <div className="p-3">
          {cards.map((card) => (
            <InsightCardItem
              key={card.id}
              card={card}
              onRemove={() => {}}
            />
          ))}
        </div>
      )}
    </div>
  );
}
