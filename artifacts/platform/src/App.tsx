import { useState, useRef, useEffect } from "react";
import {
  User, BarChart2, Puzzle, Lightbulb, GitMerge,
  Globe, Star, Pen, ShoppingBag, Package,
  RefreshCw, MapPin, Search, FileText, Save,
  ChevronDown, ChevronRight, X, GripVertical, Zap, ArrowRight,
} from "lucide-react";
import { FrameworkAccordionCard, FRAMEWORK_REGIONS } from "./FrameworkPanel";
import { BrainstormAccordionCard, BRAINSTORM_CATEGORIES } from "./BrainstormPanel";
import { IntegrationAccordionCard, INTEGRATION_OPTIONS } from "./IntegrationsPanel";
import { EcosystemAccordionCard, ECOSYSTEM_CARDS } from "./EcosystemPanel";
import { GenerateCard } from "./SynthesizePanel";
import { WorkspaceProvider, useWorkspace } from "./WorkspaceContext";

// ── Tool definitions ──────────────────────────────────────────────────────────

const TOOLS = [
  {
    name: "Identity", icon: User, autoFill: true,
    description: "Your identity profile is built automatically as you work — the system reads across your panels and fills these cards for you.",
    options: [
      { id: "brand-voice",      label: "Brand Voice",       action: "", content: "" },
      { id: "visual-identity",  label: "Visual Identity",   action: "", content: "" },
      { id: "mission",          label: "Mission Statement", action: "", content: "" },
      { id: "values",           label: "Core Values",       action: "", content: "" },
      { id: "personas",         label: "Personas",          action: "", content: "" },
    ],
  },
  {
    name: "Framework", icon: BarChart2, customCard: "framework",
    description: "Select knowledge traditions as filters to inform your decision-making process.",
    options: FRAMEWORK_REGIONS.map((r) => ({ id: r.id, label: r.label, action: "", content: "" })),
  },
  {
    name: "Integrations", icon: Puzzle, customCard: "integrations",
    description: "Enter live data from external sources. Each card feeds directly into the Framework and Synthesize pipeline.",
    options: INTEGRATION_OPTIONS.map((o) => ({ id: o.id, label: o.label, action: "", content: "" })),
  },
  {
    name: "Brainstorm", icon: Lightbulb, customCard: "brainstorm",
    description: "Load any file type to ingest into the workspace. Every word and line is captured in full — no summarisation.",
    options: BRAINSTORM_CATEGORIES.map((c) => ({ id: c.id, label: c.label, action: "", content: "" })),
  },
  {
    name: "Synthesize", icon: GitMerge,
    description: "Distil all workspace information into clear, actionable insights.",
    options: [
      { id: "generate", label: "Generate", action: "Generate", content: "" },
    ],
  },
  {
    name: "Ecosystem", icon: Globe, customCard: "ecosystem",
    description: "Map intelligence across business, community, cultural, and ecological dimensions.",
    options: ECOSYSTEM_CARDS.map((c) => ({ id: c.id, label: c.label, action: "", content: "" })),
  },
  {
    name: "Recommendations", icon: Star,
    description: "Surface prioritised actions and strategic next steps.",
    options: [
      { id: "quick-wins", label: "Quick Wins",      action: "View Wins",     content: "High-impact, low-effort actions you can act on immediately." },
      { id: "strategic",  label: "Strategic Moves", action: "Plan Move",     content: "Longer-horizon decisions that reshape your competitive position." },
      { id: "priority",   label: "Priority Actions",action: "Prioritise",    content: "The most important next steps ranked by impact." },
      { id: "next-steps", label: "Next Steps",      action: "Set Next Steps",content: "A clear, sequential list of what happens after this session." },
      { id: "roadmap",    label: "Roadmap Items",   action: "Add to Roadmap",content: "Initiatives to add to your product or strategic roadmap." },
    ],
  },
  {
    name: "Design", icon: Pen,
    description: "Create wireframes, style guides, and component systems.",
    options: [
      { id: "wireframes",  label: "Wireframes",        action: "New Wireframe", content: "Low-fidelity layouts that define structure before visual design." },
      { id: "style-guide", label: "Style Guide",       action: "Build Guide",   content: "Document the rules that keep your visual language consistent." },
      { id: "components",  label: "Component Library", action: "Add Component", content: "A catalogue of reusable UI elements and patterns." },
      { id: "prototypes",  label: "Prototypes",        action: "Prototype",     content: "Interactive mockups to test and validate ideas quickly." },
      { id: "user-flows",  label: "User Flows",        action: "Map Flow",      content: "Map the paths users take to complete key tasks." },
    ],
  },
  {
    name: "Marketplace", icon: ShoppingBag,
    description: "Manage listings, pricing, and go-to-market planning.",
    options: [
      { id: "listings",             label: "Listings",            action: "Add Listing",  content: "Create and manage the products or services you offer." },
      { id: "pricing",              label: "Pricing Strategy",    action: "Model Pricing",content: "Model and optimise how you price for different segments." },
      { id: "competitor-analysis",  label: "Competitor Analysis", action: "Analyse",      content: "Benchmark your offer against what the market already provides." },
      { id: "demand",               label: "Demand Signals",      action: "Track Signals",content: "Monitor indicators that tell you what buyers are looking for." },
      { id: "launch",               label: "Launch Plan",         action: "Plan Launch",  content: "Coordinate all the steps needed to bring something new to market." },
    ],
  },
  {
    name: "Inventory", icon: Package,
    description: "Catalogue your assets, capabilities, tools, and knowledge.",
    options: [
      { id: "assets",       label: "Assets",               action: "Add Asset",       content: "Catalogue all the digital and physical assets at your disposal." },
      { id: "capabilities", label: "Capabilities",         action: "Map Capabilities",content: "Document the skills and competencies your team possesses." },
      { id: "tools-tech",   label: "Tools & Tech",         action: "Log Tool",        content: "Track the software, platforms, and infrastructure you rely on." },
      { id: "knowledge",    label: "Knowledge Base",       action: "Add Entry",       content: "Centralise documentation, research, and institutional know-how." },
      { id: "ip",           label: "Intellectual Property",action: "Register IP",     content: "Log patents, trademarks, licences, and proprietary methods." },
    ],
  },
];

// ── Types ─────────────────────────────────────────────────────────────────────

interface PanelState {
  toolName: string;
  optionsOpen: boolean;
  checkedItems: string[];
  autoIntegrate: boolean;
  expandedCards: string[];
}

// ── Options Popover ────────────────────────────────────────────────────────────

function OptionsPopover({
  tool, panel, onCheckItem, onToggleAutoIntegrate, onClose,
}: {
  tool: (typeof TOOLS)[0];
  panel: PanelState;
  onCheckItem: (id: string) => void;
  onToggleAutoIntegrate: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  const allChecked = tool.options.every((o) => panel.checkedItems.includes(o.id));
  const someChecked = tool.options.some((o) => panel.checkedItems.includes(o.id)) && !allChecked;

  return (
    <div ref={ref} className="absolute left-0 top-full mt-1 z-50 w-52 bg-white border border-gray-200 rounded-lg shadow-lg py-2">
      <p className="px-3 pb-1.5 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Add Cards</p>
      <div className="px-3 space-y-2 pb-2">
        {/* Select All */}
        <label className="flex items-center gap-2 cursor-pointer group pb-1.5 border-b border-gray-100">
          <input
            type="checkbox"
            checked={allChecked}
            ref={(el) => { if (el) el.indeterminate = someChecked; }}
            onChange={() => {
              tool.options.forEach((o) => {
                const isChecked = panel.checkedItems.includes(o.id);
                if (allChecked ? isChecked : !isChecked) onCheckItem(o.id);
              });
            }}
            className="w-3.5 h-3.5 rounded border-gray-300 accent-[#8dc63f] cursor-pointer"
          />
          <span className="text-xs font-semibold text-gray-700 group-hover:text-gray-900">Select All</span>
        </label>

        {tool.options.map((opt) => (
          <label key={opt.id} className="flex items-center gap-2 cursor-pointer group">
            <input
              type="checkbox"
              checked={panel.checkedItems.includes(opt.id)}
              onChange={() => onCheckItem(opt.id)}
              className="w-3.5 h-3.5 rounded border-gray-300 accent-[#8dc63f] cursor-pointer"
            />
            <span className="text-xs text-gray-700 group-hover:text-gray-900">{opt.label}</span>
          </label>
        ))}
      </div>
      <div className="border-t border-gray-100 pt-2 px-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Zap size={11} className="text-[#8dc63f]" />
          <span className="text-xs text-gray-600">Auto Integrate</span>
        </div>
        <button
          onClick={onToggleAutoIntegrate}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${panel.autoIntegrate ? "bg-[#8dc63f]" : "bg-gray-200"}`}
        >
          <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${panel.autoIntegrate ? "translate-x-4" : "translate-x-1"}`} />
        </button>
      </div>
    </div>
  );
}

// ── Accordion Card ─────────────────────────────────────────────────────────────

function AccordionCard({ label, action, content, isExpanded, onToggle, onRemove, autoFill = false, autoIntegrate = false }: {
  label: string; action: string; content: string;
  isExpanded: boolean; onToggle: () => void; onRemove: () => void;
  autoFill?: boolean;
  autoIntegrate?: boolean;
}) {
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800">{label}</span>
          {autoFill && autoIntegrate && (
            <span className="ml-1.5 flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-medium bg-[#f0f8e8] text-[#4a8a10] rounded-full leading-none">
              <Zap size={8} />Live
            </span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors">
          <X size={12} />
        </button>
      </div>
      {isExpanded && (
        <div className="px-3 pb-3 pt-1 border-t border-gray-100">
          {autoFill ? (
            autoIntegrate ? (
              <p className="text-xs text-gray-400 italic leading-relaxed">
                Listening from workspace — will update automatically as you work…
              </p>
            ) : (
              <p className="text-xs text-gray-400 italic leading-relaxed">
                Enable <span className="font-semibold text-gray-500">Auto Integrate</span> in Options to auto-fill this card from your workspace.
              </p>
            )
          ) : (
            <>
              <button className="mb-2.5 px-3 py-1 text-xs font-medium bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded-md transition-colors">
                {action}
              </button>
              <p className="text-xs text-gray-500 leading-relaxed">{content}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ── Panel pipeline strip ───────────────────────────────────────────────────────

function PanelPipelineStrip({ panelType }: { panelType: "brainstorm" | "integrations" | "framework" | "synthesize" | "ecosystem" | null }) {
  const { ingestedFiles, notes, integrationTexts, brainstormWordCount, integrationWordCount, activeFrameworkIds, fullText } = useWorkspace();

  if (!panelType) return null;

  const readyFiles = ingestedFiles.filter((f) => f.status === "ready").length;
  const hasNotes = notes.trim().length > 0;
  const liveSources = Object.values(integrationTexts).filter((t) => t.trim()).length;
  const totalWords = brainstormWordCount + integrationWordCount;
  const fwCount = activeFrameworkIds.length;

  const dot = (active: boolean) => (
    <span className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${active ? "bg-[#8dc63f]" : "bg-gray-200"}`} />
  );

  if (panelType === "brainstorm") {
    const active = brainstormWordCount > 0;
    return (
      <div className={`flex items-center gap-2 px-3 py-1.5 border-b text-[10px] ${active ? "bg-[#f8fdf0] border-[#d4edaa]" : "bg-gray-50 border-gray-100"}`}>
        {dot(active)}
        <span className={active ? "text-[#4a8a10] font-medium" : "text-gray-400"}>
          {active
            ? `${readyFiles} file${readyFiles !== 1 ? "s" : ""}${hasNotes ? " + notes" : ""} · ${brainstormWordCount}w → Framework`
            : "No content yet — add files or notes"}
        </span>
        {active && <ArrowRight size={9} className="text-[#8dc63f] ml-auto shrink-0" />}
      </div>
    );
  }

  if (panelType === "integrations") {
    const active = integrationWordCount > 0;
    return (
      <div className={`flex items-center gap-2 px-3 py-1.5 border-b text-[10px] ${active ? "bg-[#f8fdf0] border-[#d4edaa]" : "bg-gray-50 border-gray-100"}`}>
        {dot(active)}
        <span className={active ? "text-[#4a8a10] font-medium" : "text-gray-400"}>
          {active
            ? `${liveSources} source${liveSources !== 1 ? "s" : ""} active · ${integrationWordCount}w → Framework`
            : "No live data yet — paste content into a source"}
        </span>
        {active && <ArrowRight size={9} className="text-[#8dc63f] ml-auto shrink-0" />}
      </div>
    );
  }

  if (panelType === "ecosystem") {
    const ecoSources = Object.entries(integrationTexts).filter(([k, t]) => k.endsWith("-intel") && t.trim()).length;
    const ecoWords = Object.entries(integrationTexts).filter(([k]) => k.endsWith("-intel")).reduce((acc, [, t]) => acc + (t.trim() ? t.trim().split(/\s+/).length : 0), 0);
    const active = ecoWords > 0;
    return (
      <div className={`flex items-center gap-2 px-3 py-1.5 border-b text-[10px] ${active ? "bg-[#f8fdf0] border-[#d4edaa]" : "bg-gray-50 border-gray-100"}`}>
        {dot(active)}
        <span className={active ? "text-[#4a8a10] font-medium" : "text-gray-400"}>
          {active
            ? `${ecoSources} intelligence stream${ecoSources !== 1 ? "s" : ""} · ${ecoWords}w → Framework`
            : "No intelligence tagged yet"}
        </span>
        {active && <ArrowRight size={9} className="text-[#8dc63f] ml-auto shrink-0" />}
      </div>
    );
  }

  if (panelType === "framework") {
    const hasInput = totalWords > 0;
    const hasLenses = fwCount > 0;
    return (
      <div className={`border-b text-[10px] ${hasInput ? "bg-[#f8fdf0] border-[#d4edaa]" : "bg-gray-50 border-gray-100"}`}>
        <div className="flex items-center gap-3 px-3 py-1.5">
          <div className="flex items-center gap-1.5">
            {dot(brainstormWordCount > 0)}
            <span className={brainstormWordCount > 0 ? "text-[#4a8a10]" : "text-gray-400"}>
              Brainstorm {brainstormWordCount > 0 ? `${brainstormWordCount}w` : "empty"}
            </span>
          </div>
          <span className="text-gray-300">·</span>
          <div className="flex items-center gap-1.5">
            {dot(integrationWordCount > 0)}
            <span className={integrationWordCount > 0 ? "text-[#4a8a10]" : "text-gray-400"}>
              Live {integrationWordCount > 0 ? `${integrationWordCount}w` : "empty"}
            </span>
          </div>
          <span className="text-gray-300">·</span>
          <div className="flex items-center gap-1.5">
            {dot(hasLenses)}
            <span className={hasLenses ? "text-[#4a8a10]" : "text-gray-400"}>
              {hasLenses ? `${fwCount} lens${fwCount !== 1 ? "es" : ""}` : "no lenses"}
            </span>
          </div>
          {hasInput && <ArrowRight size={9} className="text-[#8dc63f] ml-auto shrink-0" />}
        </div>
      </div>
    );
  }

  if (panelType === "synthesize") {
    const active = fullText.trim().length > 0;
    const inputWords = fullText.trim() ? fullText.trim().split(/\s+/).length : 0;
    return (
      <div className={`flex items-center gap-2 px-3 py-1.5 border-b text-[10px] ${active ? "bg-[#f8fdf0] border-[#d4edaa]" : "bg-gray-50 border-gray-100"}`}>
        {dot(active)}
        <span className={active ? "text-[#4a8a10] font-medium" : "text-gray-400"}>
          {active
            ? `${inputWords}w input · ${fwCount > 0 ? `${fwCount} lens${fwCount !== 1 ? "es" : ""}` : "default lens"} ready`
            : "Waiting for content from Brainstorm or Integrations"}
        </span>
      </div>
    );
  }

  return null;
}

// ── Window ────────────────────────────────────────────────────────────────────

function ToolWindow({
  panel, tool, onClose, onToggleOptions,
  onCheckItem, onToggleAutoIntegrate, onToggleCard, onRemoveCard,
}: {
  panel: PanelState;
  tool: (typeof TOOLS)[0];
  onClose: () => void;
  onToggleOptions: () => void;
  onCheckItem: (id: string) => void;
  onToggleAutoIntegrate: () => void;
  onToggleCard: (id: string) => void;
  onRemoveCard: (id: string) => void;
}) {
  const { activeFrameworkIds, toggleFrameworkFilter } = useWorkspace();
  const Icon = tool.icon;
  const activeOptions = tool.options.filter((o) => panel.checkedItems.includes(o.id));
  const isFramework = "customCard" in tool && tool.customCard === "framework";
  const isBrainstorm = "customCard" in tool && tool.customCard === "brainstorm";
  const isIntegrations = "customCard" in tool && tool.customCard === "integrations";
  const isEcosystem = "customCard" in tool && tool.customCard === "ecosystem";
  const isSynthesize = tool.name === "Synthesize";

  const stripType: "brainstorm" | "integrations" | "framework" | "synthesize" | "ecosystem" | null =
    isBrainstorm ? "brainstorm"
    : isIntegrations ? "integrations"
    : isFramework ? "framework"
    : isSynthesize ? "synthesize"
    : isEcosystem ? "ecosystem"
    : null;

  return (
    <div className="flex flex-col h-full">
      {/* Window title bar */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-gray-200 bg-white shrink-0">
        <div className="w-4 h-4 rounded-full border-2 border-gray-300 shrink-0" />
        <GripVertical size={13} className="text-gray-300 shrink-0 cursor-grab" />
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <Icon size={13} strokeWidth={1.75} className="text-gray-500 shrink-0" />
          <span className="text-xs font-semibold text-gray-800 truncate">{panel.toolName}</span>
        </div>
        <button onClick={onClose} className="text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={13} />
        </button>
      </div>

      {/* Options bar */}
      <div className="px-3 py-2 border-b border-gray-100 bg-white shrink-0">
        <div className="relative inline-block">
          <button
            onClick={onToggleOptions}
            className="flex items-center gap-1 px-3 py-1 text-xs font-medium bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded-md transition-colors"
          >
            Options
            <ChevronDown size={10} className={`transition-transform ${panel.optionsOpen ? "rotate-180" : ""}`} />
          </button>
          {panel.optionsOpen && (
            <OptionsPopover
              tool={tool}
              panel={panel}
              onCheckItem={onCheckItem}
              onToggleAutoIntegrate={onToggleAutoIntegrate}
              onClose={onToggleOptions}
            />
          )}
        </div>
      </div>

      {/* Pipeline strip — always visible, updates live */}
      <PanelPipelineStrip panelType={stripType} />

      {/* Window body */}
      <div className="flex-1 overflow-y-auto bg-white">
        {activeOptions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-6 text-center">
            <p className="text-sm font-semibold text-gray-600 mb-1">{tool.name}</p>
            <p className="text-xs text-gray-400 leading-relaxed">{tool.description}</p>
          </div>
        ) : (
          <div className="p-3">
            <div className="px-0 pb-0">
              {activeOptions.map((opt) => {
                if (isFramework) {
                  const region = FRAMEWORK_REGIONS.find((r) => r.id === opt.id);
                  if (!region) return null;
                  return (
                    <FrameworkAccordionCard
                      key={opt.id}
                      region={region}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                      activeFilters={activeFrameworkIds}
                      onToggleFilter={toggleFrameworkFilter}
                    />
                  );
                }
                if (isIntegrations) {
                  const option = INTEGRATION_OPTIONS.find((o) => o.id === opt.id);
                  if (!option) return null;
                  return (
                    <IntegrationAccordionCard
                      key={opt.id}
                      option={option}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                    />
                  );
                }
                if (isEcosystem) {
                  const card = ECOSYSTEM_CARDS.find((c) => c.id === opt.id);
                  if (!card) return null;
                  return (
                    <EcosystemAccordionCard
                      key={opt.id}
                      card={card}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                    />
                  );
                }
                if (isBrainstorm) {
                  const category = BRAINSTORM_CATEGORIES.find((c) => c.id === opt.id);
                  if (!category) return null;
                  return (
                    <BrainstormAccordionCard
                      key={opt.id}
                      category={category}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                    />
                  );
                }
                if (isSynthesize) {
                  return (
                    <GenerateCard
                      key={opt.id}
                      isExpanded={panel.expandedCards.includes(opt.id)}
                      onToggle={() => onToggleCard(opt.id)}
                      onRemove={() => onRemoveCard(opt.id)}
                      autoIntegrate={panel.autoIntegrate}
                    />
                  );
                }
                return (
                  <AccordionCard
                    key={opt.id}
                    label={opt.label}
                    action={opt.action}
                    content={opt.content}
                    isExpanded={panel.expandedCards.includes(opt.id)}
                    onToggle={() => onToggleCard(opt.id)}
                    onRemove={() => onRemoveCard(opt.id)}
                    autoFill={"autoFill" in tool && !!tool.autoFill}
                    autoIntegrate={panel.autoIntegrate}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  return <WorkspaceProvider><AppInner /></WorkspaceProvider>;
}

function AppInner() {
  const [openPanels, setOpenPanels] = useState<PanelState[]>([]);

  const toggleTool = (toolName: string) => {
    setOpenPanels((prev) => {
      const exists = prev.find((p) => p.toolName === toolName);
      if (exists) return prev.filter((p) => p.toolName !== toolName);
      const isSynthesize = toolName === "Synthesize";
      return [...prev, {
        toolName,
        optionsOpen: false,
        checkedItems: isSynthesize ? ["generate"] : [],
        autoIntegrate: false,
        expandedCards: isSynthesize ? ["generate"] : [],
      }];
    });
  };

  const updatePanel = (toolName: string, updater: (p: PanelState) => PanelState) => {
    setOpenPanels((prev) => prev.map((p) => (p.toolName === toolName ? updater(p) : p)));
  };

  const N = openPanels.length;
  const GAP = 8; // px gap between windows

  return (
    <div className="h-screen bg-white flex flex-col font-sans overflow-hidden">

      {/* ── Toolbar ── */}
      <div className="flex items-start gap-4 px-6 pt-4 pb-2 flex-wrap shrink-0">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = openPanels.some((p) => p.toolName === tool.name);
          return (
            <button key={tool.name} onClick={() => toggleTool(tool.name)} className="flex flex-col items-center gap-1.5 group">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-150 ${isActive ? "bg-[#6aaa1e] ring-2 ring-[#6aaa1e] ring-offset-1" : "bg-[#8dc63f] group-hover:bg-[#7ab535]"}`}>
                <Icon size={22} strokeWidth={1.75} color="#000" />
              </div>
              <span className={`text-[11px] leading-tight ${isActive ? "font-semibold text-[#5a9a18]" : "text-gray-700"}`}>
                {tool.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Workspace ── */}
      <div className="mx-4 mb-4 border border-gray-200 rounded flex flex-col flex-1 min-h-0">

        {/* Workspace header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200 shrink-0 bg-white">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border border-gray-300 rounded-sm" />
            <span className="text-sm font-semibold text-gray-800">Your Workspace</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button className="flex items-center gap-1 px-2.5 py-1 text-xs border border-gray-200 rounded hover:bg-gray-50 text-gray-600">
              <RefreshCw size={11} className="text-blue-500" /> Syncing...
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1 text-xs border border-gray-200 rounded hover:bg-gray-50 text-gray-600">
              <MapPin size={11} /> Set location
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1 text-xs border border-gray-200 rounded hover:bg-gray-50 bg-[#f0f8e8] text-gray-600">
              <Search size={11} /> Search
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1 text-xs border border-gray-200 rounded hover:bg-gray-50 bg-[#f0f8e8] text-gray-600">
              <FileText size={11} /> Document <ChevronDown size={10} />
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1 text-xs border border-gray-200 rounded hover:bg-gray-50 bg-[#f0f8e8] text-gray-600">
              <Save size={11} /> Save <ChevronDown size={10} />
            </button>
          </div>
        </div>

        {/* Canvas — gray desktop where windows live */}
        <div className="relative flex-1 min-h-0 bg-gray-100 overflow-hidden">
          {N === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-sm text-gray-400">Select a tool or action to get started</p>
            </div>
          ) : (
            openPanels.map((panel, i) => {
              const tool = TOOLS.find((t) => t.name === panel.toolName)!;
              // Each window: equal share of width minus gaps and edge padding
              // Total padding: 6px (3px each side). Total gaps: (N-1)*GAP
              const extraPerWindow = (6 + (N - 1) * GAP) / N;
              const leftOffset = 3 + i * GAP - i * extraPerWindow;

              return (
                <div
                  key={panel.toolName}
                  className="absolute top-3 bottom-3 bg-white border border-gray-200 rounded-lg shadow-md overflow-hidden"
                  style={{
                    width: `calc(${100 / N}% - ${extraPerWindow}px)`,
                    left: `calc(${i * (100 / N)}% + ${leftOffset}px)`,
                    transition: "left 0.2s ease, width 0.2s ease",
                  }}
                >
                  <ToolWindow
                    panel={panel}
                    tool={tool}
                    onClose={() => toggleTool(panel.toolName)}
                    onToggleOptions={() => updatePanel(panel.toolName, (p) => ({ ...p, optionsOpen: !p.optionsOpen }))}
                    onCheckItem={(id) =>
                      updatePanel(panel.toolName, (p) => ({
                        ...p,
                        checkedItems: p.checkedItems.includes(id)
                          ? p.checkedItems.filter((i) => i !== id)
                          : [...p.checkedItems, id],
                        expandedCards: p.checkedItems.includes(id)
                          ? p.expandedCards.filter((i) => i !== id)
                          : [...p.expandedCards, id],
                      }))
                    }
                    onToggleAutoIntegrate={() => updatePanel(panel.toolName, (p) => ({ ...p, autoIntegrate: !p.autoIntegrate }))}
                    onToggleCard={(id) =>
                      updatePanel(panel.toolName, (p) => ({
                        ...p,
                        expandedCards: p.expandedCards.includes(id)
                          ? p.expandedCards.filter((i) => i !== id)
                          : [...p.expandedCards, id],
                      }))
                    }
                    onRemoveCard={(id) =>
                      updatePanel(panel.toolName, (p) => ({
                        ...p,
                        checkedItems: p.checkedItems.filter((i) => i !== id),
                        expandedCards: p.expandedCards.filter((i) => i !== id),
                      }))
                    }
                  />
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
