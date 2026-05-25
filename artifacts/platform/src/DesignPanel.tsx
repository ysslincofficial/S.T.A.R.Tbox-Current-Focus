import { useState, useCallback, useRef } from "react";
import { ChevronDown, ChevronRight, X, Sparkles, Loader2, RefreshCw, AlertCircle } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import type { DesignDirection } from "./WorkspaceContext";
import { FRAMEWORK_REGIONS } from "./FrameworkPanel";

export interface DesignOption {
  id: string;
  label: string;
  description: string;
}

export const DESIGN_OPTIONS: DesignOption[] = [
  { id: "wireframes",  label: "Wireframes",        description: "Layout direction, information hierarchy, and grid philosophy." },
  { id: "style-guide", label: "Style Guide",        description: "Colour palette, typography, visual tone, and cultural motifs." },
  { id: "components",  label: "Component Library",  description: "Component philosophy, UI patterns, and interaction principles." },
  { id: "prototypes",  label: "Prototypes",         description: "Interaction direction, transitions, and flow philosophy." },
  { id: "user-flows",  label: "User Flows",         description: "Journey philosophy, touchpoints, and decision logic." },
];

function getLabelForId(id: string): string {
  for (const region of FRAMEWORK_REGIONS) {
    const fw = region.frameworks.find((f) => f.id === id);
    if (fw) return fw.label;
  }
  return id;
}

// ── Shared generate hook ────────────────────────────────────────────────────

function useDesignGenerate() {
  const { fullText, activeFrameworkIds, insightCards, setDesignDirection } = useWorkspace();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadingRef = useRef(false);

  const generate = useCallback(async () => {
    if (!fullText.trim() || loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    setDesignDirection(null);

    const frameworks = activeFrameworkIds.map(getLabelForId);
    const insights = insightCards.map((c) => ({
      title: c.title,
      lens: c.lens,
      finding: c.finding,
      action: c.action,
    }));

    try {
      const response = await fetch("/api/design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: fullText, frameworks, insights }),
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
            if (data.done && data.direction) {
              setDesignDirection(data.direction as DesignDirection);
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
  }, [fullText, activeFrameworkIds, insightCards, setDesignDirection]);

  return { generate, loading, error };
}

// ── Generate trigger (shared across cards) ────────────────────────────────────

function GenerateTrigger({
  loading,
  error,
  hasDirection,
  onGenerate,
}: {
  loading: boolean;
  error: string | null;
  hasDirection: boolean;
  onGenerate: () => void;
}) {
  const { fullText } = useWorkspace();
  const hasContent = !!fullText.trim();

  return (
    <div className="mb-3">
      <button
        onClick={onGenerate}
        disabled={!hasContent || loading}
        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
          hasContent && !loading
            ? "bg-[#8dc63f] hover:bg-[#7ab535] text-black"
            : "bg-gray-100 text-gray-400 cursor-not-allowed"
        }`}
      >
        {loading
          ? <Loader2 size={11} className="animate-spin" />
          : hasDirection
          ? <RefreshCw size={11} />
          : <Sparkles size={11} />}
        {loading ? "Generating…" : hasDirection ? "Re-generate" : "Generate Design Direction"}
      </button>
      {!hasContent && (
        <p className="mt-2 text-[11px] text-gray-400 italic leading-relaxed">
          Add content in the Brainstorm or Integrations panel to generate design direction.
        </p>
      )}
      {error && (
        <div className="flex items-start gap-1.5 mt-2 p-2 bg-red-50 rounded-md">
          <AlertCircle size={12} className="text-red-400 shrink-0 mt-0.5" />
          <p className="text-[11px] text-red-600 leading-relaxed">{error}</p>
        </div>
      )}
    </div>
  );
}

// ── Wireframes card ───────────────────────────────────────────────────────────

function WireframesContent({ direction }: { direction: DesignDirection }) {
  const { wireframes } = direction;
  return (
    <div className="space-y-3">
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Layout</p>
        <p className="text-[11px] text-gray-700 leading-relaxed">{wireframes.layout}</p>
      </div>
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Information Hierarchy</p>
        <p className="text-[11px] text-gray-700 leading-relaxed">{wireframes.hierarchy}</p>
      </div>
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Grid System</p>
        <p className="text-[11px] text-gray-700 leading-relaxed">{wireframes.grid}</p>
      </div>
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Principles</p>
        <ul className="space-y-1">
          {wireframes.principles.map((p, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <span className="text-[#8dc63f] font-bold text-[10px] mt-0.5 shrink-0">·</span>
              <p className="text-[11px] text-gray-600 leading-relaxed">{p}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ── Style Guide card ──────────────────────────────────────────────────────────

function StyleGuideContent({ direction }: { direction: DesignDirection }) {
  const { styleGuide } = direction;
  return (
    <div className="space-y-3">
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Colour Palette</p>
        <div className="space-y-1.5">
          {styleGuide.palette.map((color, i) => (
            <div key={i} className="flex items-center gap-2">
              <div
                className="w-7 h-7 rounded shrink-0 border border-black/10"
                style={{ backgroundColor: color.hex }}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-semibold text-gray-800">{color.name}</span>
                  <span className="text-[9px] text-gray-400 font-mono">{color.hex}</span>
                </div>
                <p className="text-[10px] text-gray-500 leading-tight truncate">{color.usage}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Typography</p>
        <p className="text-[11px] text-gray-700 leading-relaxed">{styleGuide.typography}</p>
      </div>
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Visual Tone</p>
        <p className="text-[11px] text-gray-700 leading-relaxed">{styleGuide.tone}</p>
      </div>
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Cultural Motifs</p>
        <p className="text-[11px] text-gray-700 leading-relaxed">{styleGuide.motifs}</p>
      </div>
    </div>
  );
}

// ── Component Library card ────────────────────────────────────────────────────

function ComponentsContent({ direction }: { direction: DesignDirection }) {
  const { components } = direction;
  return (
    <div className="space-y-3">
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Philosophy</p>
        <p className="text-[11px] text-gray-700 leading-relaxed">{components.philosophy}</p>
      </div>
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Patterns</p>
        <div className="grid grid-cols-2 gap-1">
          {components.patterns.map((pat, i) => (
            <div key={i} className="px-2 py-1.5 bg-gray-50 rounded text-[10px] text-gray-700 border border-gray-100 leading-snug">
              {pat}
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Principles</p>
        <ul className="space-y-1">
          {components.principles.map((p, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <span className="text-[#8dc63f] font-bold text-[10px] mt-0.5 shrink-0">·</span>
              <p className="text-[11px] text-gray-600 leading-relaxed">{p}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ── Prototypes card ───────────────────────────────────────────────────────────

function PrototypesContent({ direction }: { direction: DesignDirection }) {
  const { prototypes } = direction;
  return (
    <div className="space-y-3">
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Interaction Direction</p>
        <p className="text-[11px] text-gray-700 leading-relaxed">{prototypes.interactions}</p>
      </div>
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Flow & Transitions</p>
        <p className="text-[11px] text-gray-700 leading-relaxed">{prototypes.flow}</p>
      </div>
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Principles</p>
        <ul className="space-y-1">
          {prototypes.principles.map((p, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <span className="text-[#8dc63f] font-bold text-[10px] mt-0.5 shrink-0">·</span>
              <p className="text-[11px] text-gray-600 leading-relaxed">{p}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ── User Flows card ───────────────────────────────────────────────────────────

function UserFlowsContent({ direction }: { direction: DesignDirection }) {
  const { userFlows } = direction;
  return (
    <div className="space-y-3">
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Journey Philosophy</p>
        <p className="text-[11px] text-gray-700 leading-relaxed">{userFlows.journey}</p>
      </div>
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Touchpoints</p>
        <ol className="space-y-1">
          {userFlows.touchpoints.map((tp, i) => (
            <li key={i} className="flex items-start gap-2">
              <span
                className="shrink-0 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold mt-0.5"
                style={{ backgroundColor: "#f0f8e8", color: "#4a8a10" }}
              >
                {i + 1}
              </span>
              <p className="text-[11px] text-gray-700 leading-snug">{tp}</p>
            </li>
          ))}
        </ol>
      </div>
      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Principles</p>
        <ul className="space-y-1">
          {userFlows.principles.map((p, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <span className="text-[#8dc63f] font-bold text-[10px] mt-0.5 shrink-0">·</span>
              <p className="text-[11px] text-gray-600 leading-relaxed">{p}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ── Card body dispatcher ──────────────────────────────────────────────────────

function CardBody({
  optionId,
  description,
  loading,
  error,
  onGenerate,
}: {
  optionId: string;
  description: string;
  loading: boolean;
  error: string | null;
  onGenerate: () => void;
}) {
  const { designDirection } = useWorkspace();

  return (
    <>
      <GenerateTrigger
        loading={loading}
        error={error}
        hasDirection={!!designDirection}
        onGenerate={onGenerate}
      />
      {!designDirection && !loading && (
        <p className="text-[11px] text-gray-400 leading-relaxed">{description}</p>
      )}
      {loading && (
        <p className="text-[11px] text-gray-400 italic leading-relaxed">
          Analysing workspace content and cultural frameworks…
        </p>
      )}
      {designDirection && optionId === "wireframes"  && <WireframesContent direction={designDirection} />}
      {designDirection && optionId === "style-guide" && <StyleGuideContent direction={designDirection} />}
      {designDirection && optionId === "components"  && <ComponentsContent direction={designDirection} />}
      {designDirection && optionId === "prototypes"  && <PrototypesContent direction={designDirection} />}
      {designDirection && optionId === "user-flows"  && <UserFlowsContent direction={designDirection} />}
    </>
  );
}

// ── Accordion card (exported) ─────────────────────────────────────────────────

export function DesignAccordionCard({
  option,
  isExpanded,
  onToggle,
  onRemove,
  sharedGenerate,
  sharedLoading,
  sharedError,
}: {
  option: DesignOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  sharedGenerate: () => void;
  sharedLoading: boolean;
  sharedError: string | null;
}) {
  const { designDirection } = useWorkspace();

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
          <CardBody
            optionId={option.id}
            description={option.description}
            loading={sharedLoading}
            error={sharedError}
            onGenerate={sharedGenerate}
          />
        </div>
      )}
    </div>
  );
}

// ── Design panel container — holds shared generate state ──────────────────────

export function DesignPanelContainer({
  options,
  expandedCards,
  onToggle,
  onRemove,
}: {
  options: DesignOption[];
  expandedCards: string[];
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const { generate, loading, error } = useDesignGenerate();

  return (
    <>
      {options.map((opt) => (
        <DesignAccordionCard
          key={opt.id}
          option={opt}
          isExpanded={expandedCards.includes(opt.id)}
          onToggle={() => onToggle(opt.id)}
          onRemove={() => onRemove(opt.id)}
          sharedGenerate={generate}
          sharedLoading={loading}
          sharedError={error}
        />
      ))}
    </>
  );
}
