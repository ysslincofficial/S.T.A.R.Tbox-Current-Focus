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
  CheckSquare,
} from "lucide-react";

const tools = [
  { name: "Identity", icon: User },
  { name: "Framework", icon: BarChart2 },
  { name: "Integrations", icon: Puzzle },
  { name: "Brainstorm", icon: Lightbulb },
  { name: "Synthesize", icon: GitMerge },
  { name: "Plan", icon: ClipboardList },
  { name: "Ecosystem", icon: Globe },
  { name: "Recommendations", icon: Star },
  { name: "Design", icon: Pen },
  { name: "Marketplace", icon: ShoppingBag },
  { name: "Inventory", icon: Package },
];

export default function App() {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      {/* Top navigation - tool circles */}
      <div className="flex items-start gap-4 px-6 pt-5 pb-3 flex-wrap">
        {tools.map((tool) => {
          const Icon = tool.icon;
          const isActive = selected === tool.name;
          return (
            <button
              key={tool.name}
              onClick={() => setSelected(isActive ? null : tool.name)}
              className="flex flex-col items-center gap-1.5 group"
            >
              <div
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-150 ${
                  isActive
                    ? "bg-[#6aaa1e] shadow-md"
                    : "bg-[#8dc63f] group-hover:bg-[#7ab535]"
                }`}
              >
                <Icon size={22} strokeWidth={1.75} color="#000" />
              </div>
              <span className="text-[11px] text-gray-700 leading-tight">
                {tool.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Workspace panel */}
      <div className="mx-4 mb-4 border border-gray-200 rounded flex flex-col flex-1">
        {/* Workspace header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border border-gray-400 rounded-sm flex items-center justify-center">
              <CheckSquare size={12} className="text-gray-400" />
            </div>
            <span className="text-sm font-semibold text-gray-800">
              Your Workspace
            </span>
          </div>

          {/* Action buttons */}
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

        {/* Workspace content */}
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm text-gray-400">
            Select a tool or action to get started
          </p>
        </div>
      </div>
    </div>
  );
}
