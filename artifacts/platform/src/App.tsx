import { useState } from "react";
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
  ToggleLeft,
  ToggleRight,
} from "lucide-react";

// ── Tool definitions ──────────────────────────────────────────────────────────

const TOOLS = [
  {
    name: "Identity",
    icon: User,
    options: [
      { id: "brand-voice", label: "Brand Voice", content: "Define the tone, personality, and language your brand uses across all communications." },
      { id: "visual-identity", label: "Visual Identity", content: "Manage your logo, color palette, typography, and visual system." },
      { id: "mission", label: "Mission Statement", content: "Articulate the core purpose and direction of your organisation." },
      { id: "values", label: "Core Values", content: "Establish the principles that guide every decision and behaviour." },
      { id: "personas", label: "Personas", content: "Build detailed profiles of your key audience segments." },
    ],
  },
  {
    name: "Framework",
    icon: BarChart2,
    options: [
      { id: "biz-model", label: "Business Model", content: "Map out how you create, deliver, and capture value." },
      { id: "value-prop", label: "Value Proposition", content: "Clarify the unique benefit you offer each customer segment." },
      { id: "revenue", label: "Revenue Streams", content: "Identify and model the ways your business generates income." },
      { id: "activities", label: "Key Activities", content: "List the critical tasks required to deliver your value proposition." },
      { id: "costs", label: "Cost Structure", content: "Understand the major costs involved in operating your model." },
    ],
  },
  {
    name: "Integrations",
    icon: Puzzle,
    options: [
      { id: "api", label: "API Connections", content: "Configure and monitor external API endpoints your platform relies on." },
      { id: "webhooks", label: "Webhooks", content: "Set up event-driven triggers that notify external systems in real time." },
      { id: "data-sync", label: "Data Sync", content: "Keep your data consistent across connected services automatically." },
      { id: "auth", label: "Third-party Auth", content: "Manage authentication flows with external identity providers." },
      { id: "automation", label: "Automation Rules", content: "Create if-this-then-that logic to reduce manual work." },
    ],
  },
  {
    name: "Brainstorm",
    icon: Lightbulb,
    options: [
      { id: "idea-canvas", label: "Idea Canvas", content: "A freeform space to capture and organise emerging ideas." },
      { id: "swot", label: "SWOT Analysis", content: "Evaluate strengths, weaknesses, opportunities, and threats." },
      { id: "opportunity", label: "Opportunity Matrix", content: "Plot and prioritise opportunities by impact and feasibility." },
      { id: "problem", label: "Problem Statement", content: "Define the core problem you are solving with precision." },
      { id: "hmw", label: "How Might We", content: "Turn problems into open-ended questions that inspire solutions." },
    ],
  },
  {
    name: "Synthesize",
    icon: GitMerge,
    options: [
      { id: "insights", label: "Insights Summary", content: "Distil research and data into clear, actionable insights." },
      { id: "themes", label: "Theme Clustering", content: "Group related findings into meaningful patterns and themes." },
      { id: "patterns", label: "Data Patterns", content: "Surface recurring signals across your datasets." },
      { id: "findings", label: "Key Findings", content: "Highlight the most important conclusions from your analysis." },
      { id: "actions", label: "Action Items", content: "Convert findings directly into next steps with owners and deadlines." },
    ],
  },
  {
    name: "Plan",
    icon: ClipboardList,
    options: [
      { id: "tasks", label: "Task List", content: "Manage and prioritise the work items that move the project forward." },
      { id: "milestones", label: "Milestones", content: "Define the key checkpoints that mark meaningful progress." },
      { id: "timeline", label: "Timeline", content: "Visualise the sequence and duration of all planned activities." },
      { id: "resources", label: "Resource Allocation", content: "Assign people, budget, and tools to each piece of work." },
      { id: "risks", label: "Risk Assessment", content: "Identify, evaluate, and plan responses to potential risks." },
    ],
  },
  {
    name: "Ecosystem",
    icon: Globe,
    options: [
      { id: "market-map", label: "Market Map", content: "Plot the key players, segments, and dynamics of your market." },
      { id: "stakeholders", label: "Stakeholders", content: "Identify and manage relationships with everyone who matters." },
      { id: "partnerships", label: "Partnerships", content: "Track and develop strategic alliances that extend your reach." },
      { id: "competitive", label: "Competitive Landscape", content: "Monitor competitors and understand your differentiated position." },
      { id: "trends", label: "Trends", content: "Stay ahead of macro and micro shifts shaping your ecosystem." },
    ],
  },
  {
    name: "Recommendations",
    icon: Star,
    options: [
      { id: "quick-wins", label: "Quick Wins", content: "High-impact, low-effort actions you can act on immediately." },
      { id: "strategic", label: "Strategic Moves", content: "Longer-horizon decisions that reshape your competitive position." },
      { id: "priority", label: "Priority Actions", content: "The most important next steps ranked by impact." },
      { id: "next-steps", label: "Next Steps", content: "A clear, sequential list of what happens after this session." },
      { id: "roadmap", label: "Roadmap Items", content: "Initiatives to add to your product or strategic roadmap." },
    ],
  },
  {
    name: "Design",
    icon: Pen,
    options: [
      { id: "wireframes", label: "Wireframes", content: "Low-fidelity layouts that define structure before visual design." },
      { id: "style-guide", label: "Style Guide", content: "Document the rules that keep your visual language consistent." },
      { id: "components", label: "Component Library", content: "A catalogue of reusable UI elements and patterns." },
      { id: "prototypes", label: "Prototypes", content: "Interactive mockups to test and validate ideas quickly." },
      { id: "user-flows", label: "User Flows", content: "Map the paths users take to complete key tasks." },
    ],
  },
  {
    name: "Marketplace",
    icon: ShoppingBag,
    options: [
      { id: "listings", label: "Listings", content: "Create and manage the products or services you offer." },
      { id: "pricing", label: "Pricing Strategy", content: "Model and optimise how you price for different segments." },
      { id: "competitor-analysis", label: "Competitor Analysis", content: "Benchmark your offer against what the market already provides." },
      { id: "demand", label: "Demand Signals", content: "Track indicators that tell you what buyers are looking for." },
      { id: "launch", label: "Launch Plan", content: "Coordinate all the steps needed to bring something new to market." },
    ],
  },
  {
    name: "Inventory",
    icon: Package,
    options: [
      { id: "assets", label: "Assets", content: "Catalogue all the digital and physical assets at your disposal." },
      { id: "capabilities", label: "Capabilities", content: "Map the skills and competencies your team possesses." },
      { id: "tools-tech", label: "Tools & Tech", content: "Track the software, platforms, and infrastructure you rely on." },
      { id: "knowledge", label: "Knowledge Base", content: "Centralise documentation, research, and institutional know-how." },
      { id: "ip", label: "Intellectual Property", content: "Log patents, trademarks, licences, and proprietary methods." },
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

// ── AccordionCard ─────────────────────────────────────────────────────────────

function AccordionCard({
  id,
  label,
  content,
  isExpanded,
  onToggle,
}: {
  id: string;
  label: string;
  content: string;
  isExpanded: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <div className="border border-gray-200 rounded-md overflow-hidden mb-2">
      <button
        onClick={() => onToggle(id)}
        className="w-full flex items-center justify-between px-3 py-2.5 bg-white hover:bg-gray-50 text-left transition-colors"
      >
        <span className="text-sm font-medium text-gray-800">{label}</span>
        {isExpanded ? (
          <ChevronDown size={14} className="text-gray-400 shrink-0" />
        ) : (
          <ChevronRight size={14} className="text-gray-400 shrink-0" />
        )}
      </button>
      {isExpanded && (
        <div className="px-3 py-3 bg-gray-50 border-t border-gray-200">
          <p className="text-xs text-gray-600 leading-relaxed">{content}</p>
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
}: {
  panel: PanelState;
  tool: (typeof TOOLS)[0];
  onClose: () => void;
  onToggleOptions: () => void;
  onCheckItem: (id: string) => void;
  onToggleAutoIntegrate: () => void;
  onToggleCard: (id: string) => void;
}) {
  const Icon = tool.icon;

  const activeOptions = tool.options.filter((o) =>
    panel.checkedItems.includes(o.id)
  );

  return (
    <div className="flex flex-col h-full border-r border-gray-200 last:border-r-0 min-w-0">
      {/* Panel header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200 bg-white shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-[#8dc63f] flex items-center justify-center">
            <Icon size={13} strokeWidth={1.75} color="#000" />
          </div>
          <span className="text-sm font-semibold text-gray-800">
            {panel.toolName}
          </span>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      {/* Options dropdown trigger */}
      <div className="px-3 pt-3 shrink-0">
        <button
          onClick={onToggleOptions}
          className="w-full flex items-center justify-between px-3 py-2 border border-gray-200 rounded-md bg-white hover:bg-gray-50 transition-colors"
        >
          <span className="text-xs font-medium text-gray-700">Options</span>
          <ChevronDown
            size={13}
            className={`text-gray-400 transition-transform ${panel.optionsOpen ? "rotate-180" : ""}`}
          />
        </button>

        {/* Options panel */}
        {panel.optionsOpen && (
          <div className="border border-gray-200 border-t-0 rounded-b-md bg-white px-3 pt-2 pb-3">
            {/* Auto-integrate toggle */}
            <div className="flex items-center justify-between py-2 mb-1 border-b border-gray-100">
              <span className="text-xs text-gray-600">Auto-integrate</span>
              <button
                onClick={onToggleAutoIntegrate}
                className="flex items-center gap-1 text-xs font-medium transition-colors"
              >
                {panel.autoIntegrate ? (
                  <>
                    <ToggleRight size={20} className="text-[#8dc63f]" />
                    <span className="text-[#6aaa1e]">On</span>
                  </>
                ) : (
                  <>
                    <ToggleLeft size={20} className="text-gray-400" />
                    <span className="text-gray-400">Off</span>
                  </>
                )}
              </button>
            </div>

            {/* Checklist */}
            <div className="space-y-1 mt-2">
              {tool.options.map((opt) => (
                <label
                  key={opt.id}
                  className="flex items-center gap-2 cursor-pointer group"
                >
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
          </div>
        )}
      </div>

      {/* Cards area */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {activeOptions.length === 0 ? (
          <p className="text-xs text-gray-400 text-center mt-8">
            Select options above to add cards
          </p>
        ) : (
          activeOptions.map((opt) => (
            <AccordionCard
              key={opt.id}
              id={opt.id}
              label={opt.label}
              content={opt.content}
              isExpanded={panel.expandedCards.includes(opt.id)}
              onToggle={onToggleCard}
            />
          ))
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
      if (exists) {
        return prev.filter((p) => p.toolName !== toolName);
      }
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
              <span
                className={`text-[11px] leading-tight ${isActive ? "font-semibold text-[#5a9a18]" : "text-gray-700"}`}
              >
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
            <span className="text-sm font-semibold text-gray-800">
              Your Workspace
            </span>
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

        {/* Panel area */}
        <div className="flex flex-1 min-h-0">
          {openPanels.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-sm text-gray-400">
                Select a tool or action to get started
              </p>
            </div>
          ) : (
            openPanels.map((panel) => {
              const tool = TOOLS.find((t) => t.name === panel.toolName)!;
              return (
                <div
                  key={panel.toolName}
                  className="flex-1 min-w-0 flex flex-col"
                  style={{ width: `${100 / openPanels.length}%`, flex: "none" }}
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
                          : p.expandedCards,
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
