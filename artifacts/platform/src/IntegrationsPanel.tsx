import { ChevronDown, ChevronRight, X, Zap } from "lucide-react";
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
    description: "Monitor the internet and paste findings into the workspace.",
    placeholder: "Paste live data, news, or research findings here…",
  },
  {
    id: "scraper",
    label: "Scraper",
    description: "Extract structured data from URLs or RSS feeds and enter it below.",
    placeholder: "Paste scraped content, CSV rows, or structured data here…",
  },
  {
    id: "webhooks",
    label: "Webhooks",
    description: "Paste event payloads received from external webhook triggers.",
    placeholder: "Paste webhook payload or event data here…",
  },
  {
    id: "data-sync",
    label: "Data Sync",
    description: "Keep external data consistent — paste synced records below.",
    placeholder: "Paste synced data or records here…",
  },
  {
    id: "auth",
    label: "Third-party Auth",
    description: "Paste identity or access data received from external providers.",
    placeholder: "Paste user or access data here…",
  },
];

export function IntegrationAccordionCard({
  option,
  isExpanded,
  onToggle,
  onRemove,
}: {
  option: IntegrationOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const { integrationTexts, setIntegrationText } = useWorkspace();
  const text = integrationTexts[option.id] ?? "";
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <Zap size={12} className="text-[#8dc63f] shrink-0" />
          <span className="text-xs font-semibold text-gray-800">{option.label}</span>
          {wordCount > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {wordCount}w
            </span>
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
          <p className="text-[10px] text-gray-400 leading-relaxed mb-2">{option.description}</p>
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
                onClick={() => setIntegrationText(option.id, "")}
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
