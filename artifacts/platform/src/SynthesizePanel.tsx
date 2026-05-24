import { useState, useCallback, useEffect, useRef } from "react";
import { ChevronDown, ChevronRight, X, Sparkles, Loader2, AlertCircle, RefreshCw, Zap } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import { FRAMEWORK_REGIONS } from "./FrameworkPanel";

interface InsightCard {
  id: string;
  title: string;
  lens: string;
  finding: string;
  action: string;
  tension: string;
}

function getLabelForId(id: string): string {
  for (const region of FRAMEWORK_REGIONS) {
    const fw = region.frameworks.find((f) => f.id === id);
    if (fw) return fw.label;
  }
  return id;
}

function InsightCardView({ card }: { card: InsightCard }) {
  const [expanded, setExpanded] = useState(true);
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={() => setExpanded((v) => !v)} className="flex items-center gap-1.5 flex-1 text-left">
          {expanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800 leading-snug">{card.title}</span>
        </button>
        <span className="ml-2 px-1.5 py-0.5 text-[9px] font-medium bg-[#f0f8e8] text-[#4a8a10] rounded shrink-0 truncate max-w-[90px]">
          {card.lens}
        </span>
      </div>
      {expanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2 space-y-2">
          <div>
            <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">Finding</p>
            <p className="text-[11px] text-gray-600 leading-relaxed">{card.finding}</p>
          </div>
          <div>
            <p className="text-[9px] font-semibold text-[#6aaa1e] uppercase tracking-wider mb-0.5">Action</p>
            <p className="text-[11px] text-gray-700 leading-relaxed font-medium">{card.action}</p>
          </div>
          <div>
            <p className="text-[9px] font-semibold text-amber-500 uppercase tracking-wider mb-0.5">Tension</p>
            <p className="text-[11px] text-gray-500 leading-relaxed italic">{card.tension}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function SynthesizeAccordionCard({
  label,
  action,
  content,
  isExpanded,
  onToggle,
  onRemove,
  autoIntegrate,
}: {
  label: string;
  action: string;
  content: string;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  autoIntegrate: boolean;
}) {
  const { fullText, activeFrameworkIds, ingestedFiles } = useWorkspace();
  const [cards, setCards] = useState<InsightCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streamText, setStreamText] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadingRef = useRef(false);

  const fileCount = ingestedFiles.filter((f) => f.status === "ready").length;
  const fwCount = activeFrameworkIds.length;

  const runSynthesis = useCallback(async () => {
    if (!fullText.trim() || loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setCards([]);
    setError(null);
    setStreamText("");

    const frameworks = activeFrameworkIds.length > 0
      ? activeFrameworkIds.slice(0, 6).map(getLabelForId)
      : ["Systems Thinking"];

    try {
      for (const fw of frameworks) {
        const response = await fetch("/api/synthesize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: fullText.slice(0, 12000), framework: fw }),
        });

        if (!response.ok || !response.body) {
          setError(`API error: ${response.status}`);
          break;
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
              if (data.chunk) setStreamText((t) => t + data.chunk);
              if (data.done && data.cards?.length) {
                setCards((prev) => [...prev, ...data.cards]);
                setStreamText("");
              }
              if (data.error) setError(data.error);
            } catch {}
          }
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      loadingRef.current = false;
      setLoading(false);
      setStreamText("");
    }
  }, [fullText, activeFrameworkIds]);

  // Auto-trigger only when Auto Integrate is ON
  useEffect(() => {
    if (!autoIntegrate) return;
    if (!fullText.trim()) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      runSynthesis();
    }, 1800);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [autoIntegrate, fullText, activeFrameworkIds.join(",")]);

  const canRun = fileCount > 0 && !loading;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800">{label}</span>
          {cards.length > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {cards.length}
            </span>
          )}
          {autoIntegrate && (
            <span className="ml-1.5 flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-medium bg-[#f0f8e8] text-[#4a8a10] rounded-full leading-none">
              <Zap size={8} />
              Live
            </span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={12} />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2">
          {/* Status row */}
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${fileCount > 0 ? "bg-[#f0f8e8] text-[#4a8a10]" : "bg-gray-100 text-gray-400"}`}>
              {fileCount} file{fileCount !== 1 ? "s" : ""} loaded
            </span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${fwCount > 0 ? "bg-[#f0f8e8] text-[#4a8a10]" : "bg-gray-100 text-gray-400"}`}>
              {fwCount > 0 ? `${fwCount} framework${fwCount !== 1 ? "s" : ""} selected` : "default framework"}
            </span>
          </div>

          {/* Auto integrate notice */}
          {autoIntegrate ? (
            <div className="flex items-start gap-1.5 mb-3 p-2 bg-[#f0f8e8] rounded-md">
              <Zap size={11} className="text-[#6aaa1e] shrink-0 mt-0.5" />
              <p className="text-[10px] text-[#4a8a10] leading-relaxed">
                Auto Integrate is on — synthesis re-runs automatically whenever your files or frameworks change.
              </p>
            </div>
          ) : (
            !fileCount && (
              <p className="text-[11px] text-gray-400 italic mb-3 leading-relaxed">
                Add files in the Brainstorm panel, then click Synthesise — or enable Auto Integrate to update automatically.
              </p>
            )
          )}

          {/* Manual button — always visible, user always in control */}
          <button
            onClick={runSynthesis}
            disabled={!canRun}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors mb-3 ${
              canRun
                ? "bg-[#8dc63f] hover:bg-[#7ab535] text-black"
                : "bg-gray-100 text-gray-400 cursor-not-allowed"
            }`}
          >
            {loading
              ? <Loader2 size={11} className="animate-spin" />
              : cards.length > 0
              ? <RefreshCw size={11} />
              : <Sparkles size={11} />}
            {loading ? "Synthesising…" : cards.length > 0 ? "Re-synthesise" : action}
          </button>

          {error && (
            <div className="flex items-start gap-1.5 mb-3 p-2 bg-red-50 rounded-md">
              <AlertCircle size={12} className="text-red-400 shrink-0 mt-0.5" />
              <p className="text-[11px] text-red-600 leading-relaxed">{error}</p>
            </div>
          )}

          {loading && streamText && (
            <div className="mb-3 p-2 bg-gray-50 rounded-md">
              <p className="text-[10px] text-gray-400 font-mono leading-relaxed line-clamp-3">{streamText}</p>
            </div>
          )}

          {cards.length > 0 && (
            <div>
              <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
                {cards.length} Insight{cards.length !== 1 ? "s" : ""} Generated
              </p>
              {cards.map((card) => (
                <InsightCardView key={card.id} card={card} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
