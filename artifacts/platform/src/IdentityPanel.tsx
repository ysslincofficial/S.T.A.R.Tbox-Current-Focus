import { useState } from "react";
import { ChevronDown, ChevronRight, Sparkles } from "lucide-react";

interface IdentitySection {
  id: string;
  label: string;
  source: string;
  value: string | null;
}

const IDENTITY_SECTIONS: IdentitySection[] = [
  { id: "brand-voice",  label: "Brand Voice",   source: "Brainstorm · Framework",  value: null },
  { id: "mission",      label: "Mission",        source: "Plan · Brainstorm",       value: null },
  { id: "values",       label: "Core Values",    source: "Framework · Synthesize",  value: null },
  { id: "audience",     label: "Audience",       source: "Ecosystem · Marketplace", value: null },
  { id: "positioning",  label: "Positioning",    source: "Framework · Ecosystem",   value: null },
  { id: "personality",  label: "Personality",    source: "Brainstorm · Design",     value: null },
];

function AccordionCard({ section }: { section: IdentitySection }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-1.5 flex-1 text-left">
          {expanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800">{section.label}</span>
        </button>
        {section.value && <Sparkles size={11} className="text-[#8dc63f] shrink-0 ml-2" />}
      </div>
      {expanded && (
        <div className="px-3 pb-3 pt-1 border-t border-gray-100">
          {section.value ? (
            <p className="text-xs text-gray-600 leading-relaxed">{section.value}</p>
          ) : (
            <p className="text-xs text-gray-400 italic leading-relaxed">
              Listening from {section.source}…
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function IdentityContent() {
  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="p-4 pb-3 space-y-1.5 border-b border-gray-100">
        <h2 className="text-sm font-semibold text-gray-800">Identity</h2>
        <p className="text-xs text-gray-500 leading-relaxed">
          Your identity profile is assembled automatically as you work — the system listens across your panels and surfaces your brand voice, mission, values, and positioning without you having to set it up manually.
        </p>
      </div>

      <div className="p-3">
        {IDENTITY_SECTIONS.map((section) => (
          <AccordionCard key={section.id} section={section} />
        ))}
      </div>

      <div className="mx-3 mb-3 flex items-start gap-2 p-2.5 bg-[#f8fdf0] border border-[#8dc63f]/30 rounded-lg">
        <Sparkles size={12} className="text-[#8dc63f] shrink-0 mt-0.5" />
        <p className="text-[10px] text-gray-500 leading-relaxed">
          Open other panels and start working — Identity will update here as patterns emerge.
        </p>
      </div>
    </div>
  );
}
