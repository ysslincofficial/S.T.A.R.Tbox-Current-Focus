import { useState, useCallback } from "react";
import { ChevronDown, ChevronRight, X, Loader2, Sparkles, AlertCircle } from "lucide-react";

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
  const [content, setContent] = useState("");
  const [framework, setFramework] = useState(FRAMEWORKS[0]);
  const [context, setContext] = useState("");
  const [cards, setCards] = useState<InsightCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showInput, setShowInput] = useState(true);

  const runSynthesis = useCallback(async () => {
    if (!content.trim()) return;
    setLoading(true);
    setError(null);
    setCards([]);

    try {
      const response = await fetch("/api/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, framework, context }),
      });

      if (!response.ok || !response.body) {
        throw new Error("Server error");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const json = JSON.parse(line.slice(6));
          if (json.error) { setError(json.error); setLoading(false); return; }
          if (json.done && json.cards) {
            setCards(json.cards);
            setShowInput(false);
            onCardsGenerated?.(json.cards);
          }
        }
      }
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [content, framework, context, onCardsGenerated]);

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Input section */}
      {showInput ? (
        <div className="p-3 space-y-2">
          <div>
            <label className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide block mb-1">
              Cultural Framework
            </label>
            <select
              value={framework}
              onChange={(e) => setFramework(e.target.value)}
              className="w-full text-xs border border-gray-200 rounded-md px-2 py-1.5 bg-white text-gray-800 focus:outline-none focus:ring-1 focus:ring-[#8dc63f]"
            >
              {FRAMEWORKS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide block mb-1">
              Content to Analyse
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste text, a URL, a document excerpt, research notes, or describe your topic..."
              rows={6}
              className="w-full text-xs border border-gray-200 rounded-md px-2 py-2 bg-white text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#8dc63f] resize-none leading-relaxed"
            />
          </div>

          <div>
            <label className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide block mb-1">
              Additional Context <span className="text-gray-400 normal-case font-normal">(optional)</span>
            </label>
            <textarea
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="Region, community, project focus, or any guiding questions..."
              rows={2}
              className="w-full text-xs border border-gray-200 rounded-md px-2 py-2 bg-white text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#8dc63f] resize-none leading-relaxed"
            />
          </div>

          <button
            onClick={runSynthesis}
            disabled={!content.trim() || loading}
            className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold bg-[#8dc63f] hover:bg-[#7ab535] disabled:opacity-50 disabled:cursor-not-allowed text-black rounded-md transition-colors"
          >
            {loading ? (
              <><Loader2 size={13} className="animate-spin" /> Synthesising...</>
            ) : (
              <><Sparkles size={13} /> Run Synthesis</>
            )}
          </button>

          {error && (
            <div className="flex items-start gap-2 p-2 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle size={13} className="text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs text-red-600">{error}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="px-3 pt-2 pb-1 flex items-center justify-between border-b border-gray-100">
          <p className="text-[10px] text-gray-500 font-medium">{framework} · {cards.length} insight{cards.length !== 1 ? "s" : ""}</p>
          <button
            onClick={() => { setShowInput(true); setCards([]); }}
            className="text-[10px] text-[#6aaa1e] hover:underline font-medium"
          >
            New analysis
          </button>
        </div>
      )}

      {/* Insight cards */}
      {cards.length > 0 && (
        <div className="p-3">
          {cards.map((card) => (
            <InsightCardItem
              key={card.id}
              card={card}
              onRemove={() => setCards((prev) => prev.filter((c) => c.id !== card.id))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
