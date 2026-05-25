import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, X, Zap, Loader, Database } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";

export interface IntegrationOption {
  id: string;
  label: string;
  description: string;
  placeholder: string;
}

export const INTEGRATION_OPTIONS: IntegrationOption[] = [
  {
    id: "pulse",
    label: "Pulse",
    description: "Monitors live signals — news, trends, social discourse — and auto-populates when brainstorm content is present.",
    placeholder: "Paste live data, news, or research findings here… or enable Auto Integrate.",
  },
  {
    id: "scraper",
    label: "Scraper",
    description: "Extracts structured intelligence from web sources relevant to brainstorm content.",
    placeholder: "Paste scraped content, CSV rows, or structured data here… or enable Auto Integrate.",
  },
  {
    id: "webhooks",
    label: "Webhooks",
    description: "Surfaces real-time event signals from systems relevant to brainstorm content.",
    placeholder: "Paste webhook payload or event data here… or enable Auto Integrate.",
  },
  {
    id: "data-sync",
    label: "Data Sync",
    description: "Syncs external records and metrics relevant to brainstorm content.",
    placeholder: "Paste synced data or records here… or enable Auto Integrate.",
  },
  {
    id: "auth",
    label: "Third-party Auth",
    description: "Identifies access patterns and stakeholder signals relevant to brainstorm content.",
    placeholder: "Paste user or access data here… or enable Auto Integrate.",
  },
];

export function IntegrationAccordionCard({
  option,
  isExpanded,
  onToggle,
  onRemove,
  autoIntegrate,
}: {
  option: IntegrationOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  autoIntegrate: boolean;
}) {
  const { integrationTexts, setIntegrationText, documentEntries, documentCorpus, notes } = useWorkspace();
  const text = integrationTexts[option.id] ?? "";
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const [loading, setLoading] = useState(false);
  const lastTriggeredRef = useRef("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Full corpus from Document Store + any typed notes
  const storeCorpus = [documentCorpus, notes.trim()].filter(Boolean).join("\n\n");

  // Stagger each card's trigger so they don't all fire simultaneously.
  // Pulse fires first at base delay; each subsequent card waits an extra 2 s.
  // Content is truncated to ~2 000 chars to stay well within Groq's TPM limit.
  const cardIndex = INTEGRATION_OPTIONS.findIndex((o) => o.id === option.id);
  const BASE_DELAY = 1800;
  const STAGGER = 2000;
  const triggerDelay = BASE_DELAY + cardIndex * STAGGER;
  const CONTENT_LIMIT = 2000;

  useEffect(() => {
    if (!autoIntegrate) return;
    if (!storeCorpus.trim()) return;
    if (storeCorpus === lastTriggeredRef.current) return;

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {

      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      lastTriggeredRef.current = storeCorpus;

      setLoading(true);
      let accumulated = "";

      try {
        const response = await fetch("/api/integrate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: storeCorpus.slice(0, CONTENT_LIMIT),
            sourceType: option.id,
            sourceName: option.label,
          }),
          signal: controller.signal,
        });

        if (!response.body) { setLoading(false); return; }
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
            const line = part.replace(/^data: /, "").trim();
            if (!line) continue;
            try {
              const parsed = JSON.parse(line) as { chunk?: string; done?: boolean; error?: string };
              if (parsed.error) { setLoading(false); return; }
              if (parsed.chunk) {
                accumulated += parsed.chunk;
                setIntegrationText(option.id, accumulated);
              }
              if (parsed.done) { setLoading(false); return; }
            } catch { /* ignore parse errors */ }
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") setLoading(false);
      } finally {
        setLoading(false);
      }
    }, triggerDelay);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [autoIntegrate, storeCorpus, option.id, option.label, setIntegrationText, triggerDelay]);

  const totalDocWords = documentEntries.reduce((s, e) => s + e.wordCount, 0);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          {loading
            ? <Loader size={12} className="text-[#8dc63f] shrink-0 animate-spin" />
            : <Zap size={12} className="text-[#8dc63f] shrink-0" />}
          <span className="text-xs font-semibold text-gray-800">{option.label}</span>
          {loading && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-700 rounded-full leading-none">
              searching…
            </span>
          )}
          {!loading && wordCount > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {wordCount}w
            </span>
          )}
          {autoIntegrate && !loading && !storeCorpus.trim() && (
            <span className="ml-1.5 text-[10px] text-gray-400 italic">waiting for documents…</span>
          )}
        </button>
        <button
          onClick={onRemove}
          className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0"
        >
          <X size={12} />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 p-3">
          {/* Document Store connection indicator */}
          {documentEntries.length > 0 && (
            <div className="flex items-center gap-1.5 mb-2 px-2.5 py-1.5 bg-[#f0f8e8] border border-[#c8e89a] rounded-md">
              <Database size={9} className="text-[#6aaa1e] shrink-0" />
              <span className="text-[9px] font-semibold text-[#4a7a10]">
                Document Store connected —
              </span>
              <span className="text-[9px] text-[#6aaa1e]">
                {documentEntries.length} file{documentEntries.length !== 1 ? "s" : ""} · {totalDocWords.toLocaleString()} words · every line included
              </span>
            </div>
          )}
          <p className="text-[10px] text-gray-400 leading-relaxed mb-2">{option.description}</p>
          {loading && (
            <div className="flex items-center gap-2 mb-2 px-2.5 py-1.5 bg-amber-50 border border-amber-200 rounded-md">
              <Loader size={10} className="text-amber-500 animate-spin shrink-0" />
              <span className="text-[10px] text-amber-700">Searching for {option.label} intelligence…</span>
            </div>
          )}
          <textarea
            value={text}
            onChange={(e) => setIntegrationText(option.id, e.target.value)}
            placeholder={option.placeholder}
            className="w-full h-36 text-[11px] text-gray-700 placeholder-gray-300 resize-none border border-gray-200 rounded-md px-2.5 py-2 leading-relaxed focus:outline-none focus:border-[#8dc63f] transition-colors"
          />
          {text.trim() && (
            <div className="flex items-center justify-between mt-1.5">
              <span className="text-[9px] text-gray-400">{wordCount} word{wordCount !== 1 ? "s" : ""} — live data</span>
              <button
                onClick={() => { setIntegrationText(option.id, ""); lastTriggeredRef.current = ""; }}
                className="text-[9px] text-gray-400 hover:text-gray-600 transition-colors"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
