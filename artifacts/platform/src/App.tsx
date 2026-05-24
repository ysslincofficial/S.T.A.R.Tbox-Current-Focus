import { useState, useRef, useEffect } from "react";
import {
  User,
  BarChart2,
  Puzzle,
  Lightbulb,
  GitMerge,
  ClipboardList,
  Globe,
  Star,
  Pen,
  ShoppingBag,
  Package,
  RefreshCw,
  MapPin,
  Search,
  FileText,
  Save,
  ChevronDown,
  ChevronRight,
  X,
  GripVertical,
} from "lucide-react";

// ── Tool definitions ──────────────────────────────────────────────────────────

const TOOLS = [
  {
    name: "Identity",
    icon: User,
    description: "Use Options to add cards for your profile sections.",
    options: [
      { id: "brand-voice", label: "Brand Voice", action: "Define Voice", content: "Set the tone, personality, and language your brand uses across all communications." },
      { id: "visual-identity", label: "Visual Identity", action: "Upload Assets", content: "Manage your logo, colour palette, typography, and visual system." },
      { id: "mission", label: "Mission Statement", action: "Write Mission", content: "Articulate the core purpose and direction of your organisation." },
      { id: "values", label: "Core Values", action: "Add Values", content: "Establish the principles that guide every decision and behaviour." },
      { id: "personas", label: "Personas", action: "Create Persona", content: "Build detailed profiles of your key audience segments." },
    ],
  },
  {
    name: "Framework",
    icon: BarChart2,
    description: "Apply strategic lenses and analysis frameworks to your workspace.",
    options: [
      { id: "library", label: "Library", action: "Browse Library", content: "Access a curated collection of proven strategic frameworks and models." },
      { id: "cultural", label: "Cultural", action: "Run Analysis", content: "Analyse cultural context and market dynamics that shape your strategy." },
      { id: "templates", label: "Templates", action: "Use Template", content: "Apply pre-built templates to structure your strategic thinking quickly." },
      { id: "value-prop", label: "Value Proposition", action: "Build Canvas", content: "Clarify the unique benefit you offer each customer segment." },
      { id: "biz-model", label: "Business Model", action: "Map Model", content: "Map out how you create, deliver, and capture value." },
    ],
  },
  {
    name: "Integrations",
    icon: Puzzle,
    description: "Connect external tools and automate data flows into your workspace.",
    options: [
      { id: "pulse", label: "Pulse", action: "Run Pulse", content: "Monitor the internet and integrate findings across your workspace." },
      { id: "scraper", label: "Scraper", action: "Add URL", content: "Extract structured CSV data from any URL or RSS feed." },
      { id: "webhooks", label: "Webhooks", action: "Add Webhook", content: "Set up event-driven triggers that notify external systems in real time." },
      { id: "data-sync", label: "Data Sync", action: "Sync Now", content: "Keep your data consistent across connected services automatically." },
      { id: "auth", label: "Third-party Auth", action: "Connect", content: "Manage authentication flows with external identity providers." },
    ],
  },
  {
    name: "Brainstorm",
    icon: Lightbulb,
    description: "Generate and organise ideas to unlock new directions.",
    options: [
      { id: "idea-canvas", label: "Idea Canvas", action: "Open Canvas", content: "A freeform space to capture and organise emerging ideas." },
      { id: "swot", label: "SWOT Analysis", action: "Run SWOT", content: "Evaluate strengths, weaknesses, opportunities, and threats." },
      { id: "opportunity", label: "Opportunity Matrix", action: "Build Matrix", content: "Plot and prioritise opportunities by impact and feasibility." },
      { id: "problem", label: "Problem Statement", action: "Define Problem", content: "Define the core problem you are solving with precision." },
      { id: "hmw", label: "How Might We", action: "Start Session", content: "Turn problems into open-ended questions that inspire solutions." },
    ],
  },
  {
    name: "Synthesize",
    icon: GitMerge,
    description: "Distil research and data into clear, actionable conclusions.",
    options: [
      { id: "insights", label: "Insights Summary", action: "Summarise", content: "Distil research and data into clear, actionable insights." },
      { id: "themes", label: "Theme Clustering", action: "Cluster Now", content: "Group related findings into meaningful patterns and themes." },
      { id: "patterns", label: "Data Patterns", action: "Detect Patterns", content: "Surface recurring signals across your datasets." },
      { id: "findings", label: "Key Findings", action: "Extract Findings", content: "Highlight the most important conclusions from your analysis." },
      { id: "actions", label: "Action Items", action: "Generate Actions", content: "Convert findings directly into next steps with owners and deadlines." },
    ],
  },
  {
    name: "Plan",
    icon: ClipboardList,
    description: "Organise tasks, milestones, and resources to move work forward.",
    options: [
      { id: "tasks", label: "Task List", action: "Add Tasks", content: "Manage and prioritise the work items that move the project forward." },
      { id: "milestones", label: "Milestones", action: "Set Milestone", content: "Define the key checkpoints that mark meaningful progress." },
      { id: "timeline", label: "Timeline", action: "View Timeline", content: "Visualise the sequence and duration of all planned activities." },
      { id: "resources", label: "Resource Allocation", action: "Allocate", content: "Assign people, budget, and tools to each piece of work." },
      { id: "risks", label: "Risk Assessment", action: "Assess Risks", content: "Identify, evaluate, and plan responses to potential risks." },
    ],
  },
  {
    name: "Ecosystem",
    icon: Globe,
    description: "Map the players, forces, and relationships shaping your market.",
    options: [
      { id: "market-map", label: "Market Map", action: "Build Map", content: "Plot the key players, segments, and dynamics of your market." },
      { id: "stakeholders", label: "Stakeholders", action: "Add Stakeholder", content: "Identify and manage relationships with everyone who matters." },
      { id: "partnerships", label: "Partnerships", action: "Log Partner", content: "Track and develop strategic alliances that extend your reach." },
      { id: "competitive", label: "Competitive Landscape", action: "Analyse", content: "Monitor competitors and understand your differentiated position." },
      { id: "trends", label: "Trends", action: "Track Trends", content: "Stay ahead of macro and micro shifts shaping your ecosystem." },
    ],
  },
  {
    name: "Recommendations",
    icon: Star,
    description: "Surface prioritised actions and strategic next steps.",
    options: [
      { id: "quick-wins", label: "Quick Wins", action: "View Wins", content: "High-impact, low-effort actions you can act on immediately." },
      { id: "strategic", label: "Strategic Moves", action: "Plan Move", content: "Longer-horizon decisions that reshape your competitive position." },
      { id: "priority", label: "Priority Actions", action: "Prioritise", content: "The most important next steps ranked by impact." },
      { id: "next-steps", label: "Next Steps", action: "Set Next Steps", content: "A clear, sequential list of what happens after this session." },
      { id: "roadmap", label: "Roadmap Items", action: "Add to Roadmap", content: "Initiatives to add to your product or strategic roadmap." },
    ],
  },
  {
    name: "Design",
    icon: Pen,
    description: "Create wireframes, style guides, and component systems.",
    options: [
      { id: "wireframes", label: "Wireframes", action: "New Wireframe", content: "Low-fidelity layouts that define structure before visual design." },
      { id: "style-guide", label: "Style Guide", action: "Build Guide", content: "Document the rules that keep your visual language consistent." },
      { id: "components", label: "Component Library", action: "Add Component", content: "A catalogue of reusable UI elements and patterns." },
      { id: "prototypes", label: "Prototypes", action: "Prototype", content: "Interactive mockups to test and validate ideas quickly." },
      { id: "user-flows", label: "User Flows", action: "Map Flow", content: "Map the paths users take to complete key tasks." },
    ],
  },
  {
    name: "Marketplace",
    icon: ShoppingBag,
    description: "Manage listings, pricing, and go-to-market planning.",
    options: [
      { id: "listings", label: "Listings", action: "Add Listing", content: "Create and manage the products or services you offer." },
      { id: "pricing", label: "Pricing Strategy", action: "Model Pricing", content: "Model and optimise how you price for different segments." },
      { id: "competitor-analysis", label: "Competitor Analysis", action: "Analyse", content: "Benchmark your offer against what the market already provides." },
      { id: "demand", label: "Demand Signals", action: "Track Signals", content: "Monitor indicators that tell you what buyers are looking for." },
      { id: "launch", label: "Launch Plan", action: "Plan Launch", content: "Coordinate all the steps needed to bring something new to market." },
    ],
  },
  {
    name: "Inventory",
    icon: Package,
    description: "Catalogue your assets, capabilities, tools, and knowledge.",
    options: [
      { id: "assets", label: "Assets", action: "Add Asset", content: "Catalogue all the digital and physical assets at your disposal." },
      { id: "capabilities", label: "Capabilities", action: "Map Capabilities", content: "Document the skills and competencies your team possesses." },
      { id: "tools-tech", label: "Tools & Tech", action: "Log Tool", content: "Track the software, platforms, and infrastructure you rely on." },
      { id: "knowledge", label: "Knowledge Base", action: "Add Entry", content: "Centralise documentation, research, and institutional know-how." },
      { id: "ip", label: "Intellectual Property", action: "Register IP", content: "Log patents, trademarks, licences, and proprietary methods." },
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
  tool,
  panel,
  onCheckItem,
  onToggleAutoIntegrate,
  onClose,
}: {
  tool: (typeof TOOLS)[0];
  panel: PanelState;
  onCheckItem: (id: string) => void;
  onToggleAutoIntegrate: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute right-0 top-full mt-1 z-50 w-52 bg-white border border-gray-200 rounded-lg shadow-lg py-2"
    >
      <p className="px-3 pb-1 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
        Add Cards
      </p>

      <div className="px-3 space-y-1.5 pb-2">
        {tool.options.map((opt) => (
          <label key={opt.id} className="flex items-center gap-2 cursor-pointer group">
            <input
              type="checkbox"
              checked={panel.checkedItems.includes(opt.id)}
              onChange={() => onCheckItem(opt.id)}
              className="w-3.5 h-3.5 rounded border-gray-300 accent-[#8dc63f] cursor-pointer"
            />
            <span className="text-xs text-gray-700 group-hover:text-gray-900">
              {opt.label}
            </span>
          </label>
        ))}
      </div>

      <div className="border-t border-gray-100 mt-1 pt-2 px-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 text-[#8dc63f]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="text-xs text-gray-600">Auto Integrate</span>
        </div>
        <button
          onClick={onToggleAutoIntegrate}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
            panel.autoIntegrate ? "bg-[#8dc63f]" : "bg-gray-200"
          }`}
        >
          <span
            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
              panel.autoIntegrate ? "translate-x-4" : "translate-x-1"
            }`}
          />
        </button>
      </div>
    </div>
  );
}

// ── Accordion Card ─────────────────────────────────────────────────────────────

function AccordionCard({
  label,
  action,
  content,
  isExpanded,
  onToggle,
  onRemove,
}: {
  label: string;
  action: string;
  content: string;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="border border-gray-200 rounded-md overflow-hidden mb-2">
      {/* Card header */}
      <div className="flex items-center justify-between px-3 py-2 bg-white">
        <button
          onClick={onToggle}
          className="flex items-center gap-1.5 flex-1 text-left"
        >
          {isExpanded ? (
            <ChevronDown size={13} className="text-gray-500 shrink-0" />
          ) : (
            <ChevronRight size={13} className="text-gray-500 shrink-0" />
          )}
          <span className="text-xs font-semibold text-gray-800">{label}</span>
        </button>
        <button
          onClick={onRemove}
          className="text-gray-300 hover:text-gray-500 transition-colors ml-2"
        >
          <X size={12} />
        </button>
      </div>

      {/* Card body */}
      {isExpanded && (
        <div className="px-3 pb-3 pt-1 bg-white border-t border-gray-100">
          <button className="mb-2.5 px-3 py-1 text-xs font-medium bg-[#8dc63f] hover:bg-[#7ab535] text-black rounded-md transition-colors">
            {action}
          </button>
          <p className="text-xs text-gray-500 leading-relaxed">{content}</p>
        </div>
      )}
    </div>
  );
}

// ── Panel ─────────────────────────────────────────────────────────────────────

function Panel({
  panel,
  tool,
  onClose,
  onToggleOptions,
  onCheckItem,
  onToggleAutoIntegrate,
  onToggleCard,
  onRemoveCard,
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
  const Icon = tool.icon;
  const activeOptions = tool.options.filter((o) =>
    panel.checkedItems.includes(o.id)
  );

  return (
    <div className="flex flex-col h-full border-r border-gray-200 last:border-r-0 min-w-0 bg-white">
      {/* Panel header */}
      <div className="flex items-center gap-2 px-2 py-2 border-b border-gray-200 shrink-0">
        <div className="w-4 h-4 border border-gray-300 rounded-sm shrink-0" />
        <GripVertical size={13} className="text-gray-300 shrink-0" />
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <Icon size={13} strokeWidth={1.75} className="text-gray-600 shrink-0" />
          <span className="text-xs font-semibold text-gray-800 truncate">
            {panel.toolName}
          </span>
        </div>

        {/* Options button */}
        <div className="relative shrink-0">
          <button
            onClick={onToggleOptions}
            className="flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium border border-gray-200 rounded-md bg-[#f4fbe8] hover:bg-[#eaf7d4] text-gray-700 transition-colors"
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

        <button
          onClick={onClose}
          className="text-gray-300 hover:text-gray-500 transition-colors shrink-0"
        >
          <X size={13} />
        </button>
      </div>

      {/* Panel body */}
      <div className="flex-1 overflow-y-auto">
        {activeOptions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-4 text-center">
            <p className="text-sm font-semibold text-gray-600 mb-1">{tool.name}</p>
            <p className="text-xs text-gray-400 leading-relaxed">{tool.description}</p>
          </div>
        ) : (
          <div className="p-3">
            {activeOptions.map((opt) => (
              <AccordionCard
                key={opt.id}
                label={opt.label}
                action={opt.action}
                content={opt.content}
                isExpanded={panel.expandedCards.includes(opt.id)}
                onToggle={() => onToggleCard(opt.id)}
                onRemove={() => onRemoveCard(opt.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  const [openPanels, setOpenPanels] = useState<PanelState[]>([]);

  const toggleTool = (toolName: string) => {
    setOpenPanels((prev) => {
      const exists = prev.find((p) => p.toolName === toolName);
      if (exists) return prev.filter((p) => p.toolName !== toolName);
      return [
        ...prev,
        {
          toolName,
          optionsOpen: false,
          checkedItems: [],
          autoIntegrate: false,
          expandedCards: [],
        },
      ];
    });
  };

  const updatePanel = (toolName: string, updater: (p: PanelState) => PanelState) => {
    setOpenPanels((prev) =>
      prev.map((p) => (p.toolName === toolName ? updater(p) : p))
    );
  };

  return (
    <div className="h-screen bg-white flex flex-col font-sans overflow-hidden">
      {/* Top navigation */}
      <div className="flex items-start gap-4 px-6 pt-4 pb-2 flex-wrap shrink-0">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = openPanels.some((p) => p.toolName === tool.name);
          return (
            <button
              key={tool.name}
              onClick={() => toggleTool(tool.name)}
              className="flex flex-col items-center gap-1.5 group"
            >
              <div
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-150 ${
                  isActive
                    ? "bg-[#6aaa1e] ring-2 ring-[#6aaa1e] ring-offset-1"
                    : "bg-[#8dc63f] group-hover:bg-[#7ab535]"
                }`}
              >
                <Icon size={22} strokeWidth={1.75} color="#000" />
              </div>
              <span className={`text-[11px] leading-tight ${isActive ? "font-semibold text-[#5a9a18]" : "text-gray-700"}`}>
                {tool.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Workspace */}
      <div className="mx-4 mb-4 border border-gray-200 rounded flex flex-col flex-1 min-h-0">
        {/* Workspace header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border border-gray-300 rounded-sm" />
            <span className="text-sm font-semibold text-gray-800">Your Workspace</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button className="flex items-center gap-1 px-2.5 py-1 text-xs border border-gray-200 rounded hover:bg-gray-50 text-gray-600">
              <RefreshCw size={11} className="text-blue-500" />
              Syncing...
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1 text-xs border border-gray-200 rounded hover:bg-gray-50 text-gray-600">
              <MapPin size={11} />
              Set location
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1 text-xs border border-gray-200 rounded hover:bg-gray-50 text-gray-600 bg-[#f0f8e8]">
              <Search size={11} />
              Search
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1 text-xs border border-gray-200 rounded hover:bg-gray-50 text-gray-600 bg-[#f0f8e8]">
              <FileText size={11} />
              Document
              <ChevronDown size={10} />
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1 text-xs border border-gray-200 rounded hover:bg-gray-50 text-gray-600 bg-[#f0f8e8]">
              <Save size={11} />
              Save
              <ChevronDown size={10} />
            </button>
          </div>
        </div>

        {/* Panel area — gray canvas with floating window cards */}
        <div className="flex flex-1 min-h-0 bg-gray-100 p-3 gap-3 overflow-hidden">
          {openPanels.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-sm text-gray-400">Select a tool or action to get started</p>
            </div>
          ) : (
            openPanels.map((panel) => {
              const tool = TOOLS.find((t) => t.name === panel.toolName)!;
              return (
                <div
                  key={panel.toolName}
                  className="flex flex-col min-w-0 bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden transition-all duration-200"
                  style={{ width: `calc(${100 / openPanels.length}% - ${(openPanels.length - 1) * 12 / openPanels.length}px)` }}
                >
                  <Panel
                    panel={panel}
                    tool={tool}
                    onClose={() => toggleTool(panel.toolName)}
                    onToggleOptions={() =>
                      updatePanel(panel.toolName, (p) => ({
                        ...p,
                        optionsOpen: !p.optionsOpen,
                      }))
                    }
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
                    onToggleAutoIntegrate={() =>
                      updatePanel(panel.toolName, (p) => ({
                        ...p,
                        autoIntegrate: !p.autoIntegrate,
                      }))
                    }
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
