import { useState, useCallback, useEffect } from "react";
import { ChevronDown, ChevronRight, X, Sparkles, RefreshCw, Zap } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import type { PersonalStyleCard, GeoLocation } from "./WorkspaceContext";
import { FRAMEWORK_REGIONS } from "./FrameworkPanel";

export interface DesignOption {
  id: string;
  label: string;
  description: string;
  cardType: string;
}

export const DESIGN_OPTIONS: DesignOption[] = [
  {
    id: "cultural-intelligence",
    label: "Cultural Intelligence",
    description: "Design direction rooted in your active cultural frameworks and knowledge traditions.",
    cardType: "cultural-intelligence",
  },
  {
    id: "personal-style",
    label: "Personal Style",
    description: "Visual identity recommendations that reflect who you are and what you care about.",
    cardType: "personal-style",
  },
  {
    id: "tone-voice",
    label: "Tone & Voice",
    description: "Typography, hierarchy, and visual grammar that matches how you communicate.",
    cardType: "tone-voice",
  },
  {
    id: "location-standards",
    label: "Location",
    description: "Design standards and aesthetic conventions grounded in your cultural geography.",
    cardType: "location-standards",
  },
];

function getLabelForId(id: string): string {
  for (const region of FRAMEWORK_REGIONS) {
    const fw = region.frameworks.find((f) => f.id === id);
    if (fw) return fw.label;
  }
  return id;
}

// ── Framework aesthetic lookup ─────────────────────────────────────────────────

const FRAMEWORK_AESTHETICS: Record<string, { palette: string; typography: string; form: string; density: string }> = {
  "Ubuntu": {
    palette: "Warm earth tones — terracotta, ochre, forest green. Avoid cold blues and stark white.",
    typography: "Rounded humanist sans-serif (Nunito, Poppins). Generous line height for communal readability.",
    form: "Circular, organic shapes. Connective lines and overlapping elements that show relationship.",
    density: "Open and welcoming. Content should breathe — avoid dense information grids.",
  },
  "Ikigai": {
    palette: "Minimal — dominant white space with a single soft accent (indigo, sage, or clay).",
    typography: "Clean, precise, purposeful (Inter, Helvetica Neue). Small sizes with precise hierarchy.",
    form: "Venn-like overlapping circles, purposeful negative space. Every element earns its place.",
    density: "Sparse. The absence of content is as meaningful as its presence.",
  },
  "Systems Thinking": {
    palette: "Structured cool tones — slate blue, neutral grey, with amber or teal as accent.",
    typography: "Technical but legible — IBM Plex Sans, Source Sans. Clear hierarchy for layered information.",
    form: "Grids, diagrams, node-link structures. Feedback loops and interconnection motifs.",
    density: "Dense but organised. Information should show relationships, not hide them.",
  },
  "Decolonial Analysis": {
    palette: "Bold, reclaiming — rich jewel tones, deep reds, warm golds. Reject colonial neutrality.",
    typography: "Expressive, intentionally diverse. Mix cultural typefaces deliberately.",
    form: "Non-Western compositional structures. Asymmetry, layering, collage aesthetics.",
    density: "Layered and textured. Multiple voices visible simultaneously.",
  },
  "Indigenous Knowledge Systems": {
    palette: "Land-connected — red ochre, clay, sky blue, burnt sienna, deep earth greens.",
    typography: "Grounded, tactile — serif or slab typefaces with cultural weight.",
    form: "Circular, cyclical, non-linear. Patterns that reference land, seasons, and relationality.",
    density: "Ceremonial and intentional. Not crowded — space holds meaning.",
  },
  "Spiral Dynamics": {
    palette: "Gradient spectrum — from warm survival reds through to integrative turquoise and coral.",
    typography: "Evolving hierarchy — different weights for different value-system layers.",
    form: "Upward spiral, stages, progressive complexity in visual structure.",
    density: "Layered by level — simple at base, increasingly complex toward the top.",
  },
  "Appreciative Inquiry": {
    palette: "Energetic and positive — sunrise oranges, golden yellows, vibrant greens.",
    typography: "Friendly, warm, accessible — Lato, Nunito. Generous size for optimism.",
    form: "Upward arcs, growing curves, bright spots. Visual metaphors of strength and possibility.",
    density: "Open and generative. Highlight what is working, not gaps.",
  },
  "Regenerative Design": {
    palette: "Living systems — deep forest green, mycelium brown, water blue, dark soil.",
    typography: "Organic and flowing — typefaces with natural variation, not rigid geometry.",
    form: "Circular economy motifs, growing spirals, rhizome networks. Nothing is linear.",
    density: "Interconnected — every element feeds back into something else.",
  },
  "Confucian Ethics": {
    palette: "Classic and harmonious — ink black, parchment white, imperial red, jade green.",
    typography: "Structured hierarchy — clear heading levels. Classic serif for gravitas.",
    form: "Balanced, symmetrical compositions. Ritual structure visible in layout.",
    density: "Precise and ordered. Everything in its rightful place.",
  },
  "Complexity Theory": {
    palette: "Dynamic — monochrome base with a single unpredictable accent. Black, white, electric blue.",
    typography: "Clean geometric — Futura, Montserrat. Precision and emergence in tension.",
    form: "Emergent patterns — particle systems, network graphs, cellular automata aesthetics.",
    density: "Data-rich but self-organising. Apparent chaos with underlying order.",
  },
  "Feminist Economics": {
    palette: "Inclusive and accessible — warm coral, soft lavender, neutral beige.",
    typography: "Readable at all sizes — accessible, WCAG-compliant. Intersectional legibility.",
    form: "Non-hierarchical layout — horizontal rather than vertical power structures.",
    density: "Human-scaled. Information that respects attention and care.",
  },
  "Cultural Dimensions (Hofstede)": {
    palette: "Region-adaptive — no universal palette. Derive from detected cultural geography.",
    typography: "Cross-cultural legibility — multilingual-ready, flexible script support.",
    form: "Adaptable — power distance visible in hierarchy, collectivism in grouping.",
    density: "Context-dependent — high-context cultures prefer density; low-context prefer clarity.",
  },
};

// ── Algorithmic card generator ─────────────────────────────────────────────────

function generateAlgorithmicDesign(
  cardType: string,
  frameworkLabels: string[],
  fullText: string,
  location: GeoLocation | null,
  topPriorityLens: string | null,
): PersonalStyleCard[] {
  const primaryFw = topPriorityLens || frameworkLabels[0] || null;
  const aesthetics = primaryFw ? FRAMEWORK_AESTHETICS[primaryFw] : null;

  switch (cardType) {
    case "cultural-intelligence": {
      if (!frameworkLabels.length || !aesthetics || !primaryFw) {
        return [{
          id: "ci-empty",
          dimension: "Framework Required",
          recommendation: "Select at least one framework in the Framework panel to generate culturally-grounded design direction.",
          rationale: "Design recommendations are derived algorithmically from your active cultural lenses.",
          signals: [],
        }];
      }
      const allA = frameworkLabels.map((fw) => ({ fw, a: FRAMEWORK_AESTHETICS[fw] })).filter((x) => x.a);
      const dims: Array<{ key: keyof typeof aesthetics; label: string; id: string }> = [
        { key: "palette",    label: "Colour & Palette",    id: "ci-colour" },
        { key: "typography", label: "Typography",          id: "ci-typography" },
        { key: "form",       label: "Form & Composition",  id: "ci-form" },
        { key: "density",    label: "Information Density", id: "ci-density" },
      ];
      return dims.map(({ key, label, id }) => ({
        id,
        dimension: label,
        recommendation: aesthetics[key],
        rationale: frameworkLabels.length > 1
          ? `Primary lens: ${primaryFw}. Informed by ${frameworkLabels.slice(0, 3).join(", ")}.`
          : `Derived from the ${primaryFw} philosophical tradition.`,
        signals: allA.slice(0, 3).map((x) => `${x.fw}: ${x.a![key].slice(0, 80)}`),
      }));
    }

    case "personal-style": {
      const sentences = fullText.split(/[.!?]+/).filter((s) => s.trim().length > 10);
      const avgLen = sentences.reduce((a, s) => a + s.trim().split(/\s+/).length, 0) / Math.max(1, sentences.length);
      const isFirstPerson = (fullText.match(/\b(I |my |me |we |our )\b/g) || []).length > 3;
      const hasActionVerbs = /\b(build|create|launch|implement|develop|grow|change|lead|start)\b/i.test(fullText);
      const hasTechnical = /\b(data|analysis|framework|system|process|strategy|model|research)\b/i.test(fullText);
      return [
        {
          id: "ps-presence",
          dimension: "Visual Presence",
          recommendation: hasActionVerbs
            ? "Bold, action-forward visual presence. High contrast, decisive typography, clear call-to-action hierarchy."
            : "Considered, thoughtful visual presence. Subtle sophistication, generous white space, reader-first hierarchy.",
          rationale: `Your writing ${hasActionVerbs ? "uses action-oriented language" : "favours reflection and analysis"} — your visual identity should match this posture.`,
          signals: [
            `Avg sentence: ${Math.round(avgLen)} words (${avgLen > 20 ? "analytical" : "direct"})`,
            isFirstPerson ? "First-person voice — personal brand potential" : "Third-person — institutional framing",
            hasActionVerbs ? "Action verbs dominant — builder/maker identity" : "Analytical verbs — thinker/advisor identity",
          ],
        },
        {
          id: "ps-brand",
          dimension: "Brand Character",
          recommendation: hasTechnical
            ? "Professional credibility with cultural depth. Pair technical rigour with human warmth — avoid sterile corporate aesthetics."
            : "Values-led, human-centred identity. Lead with impact and relationship, not credentials.",
          rationale: hasTechnical
            ? "Technical vocabulary combined with cultural frameworks suggests a bridge-builder role."
            : "People-focused language suggests a relational, not transactional, brand.",
          signals: [
            hasTechnical ? "Technical/analytical vocabulary" : "Relational/human vocabulary",
            primaryFw ? `Primary lens: ${primaryFw}` : "No framework filter active",
            `${fullText.split(/\s+/).filter((w) => w.length > 0).length} words analysed`,
          ],
        },
        ...(aesthetics ? [{
          id: "ps-texture",
          dimension: "Visual Texture",
          recommendation: aesthetics.form,
          rationale: `The ${primaryFw} tradition shapes how your visual world should feel and move.`,
          signals: [aesthetics.palette.slice(0, 100)],
        }] : []),
      ];
    }

    case "tone-voice": {
      const sentences = fullText.split(/[.!?]+/).filter((s) => s.trim().length > 5);
      const avgLen = sentences.reduce((a, s) => a + s.trim().split(/\s+/).length, 0) / Math.max(1, sentences.length);
      const uniqueWords = new Set(fullText.toLowerCase().split(/\W+/).filter((w) => w.length > 4)).size;
      const totalWords = fullText.split(/\s+/).filter((w) => w.length > 0).length;
      const lexicalDensity = uniqueWords / Math.max(1, totalWords);
      const isComplex = avgLen > 20;
      const isRich = lexicalDensity > 0.4;
      return [
        {
          id: "tv-scale",
          dimension: "Typographic Scale",
          recommendation: isComplex
            ? "Multi-level type hierarchy (H1/H2/H3/body/caption). Use size variation to guide readers through layered content. 16–18px body text."
            : "Tight, decisive type scale — two or three levels maximum. 15–16px body text. Let white space carry the breathing room.",
          rationale: `Average sentence length of ${Math.round(avgLen)} words indicates ${isComplex ? "layered content requiring clear typographic navigation" : "direct content where simplicity wins"}.`,
          signals: [
            `Avg sentence: ${Math.round(avgLen)} words`,
            isRich ? `High vocabulary variety (${Math.round(lexicalDensity * 100)}% unique)` : "Focused vocabulary — consistent, accessible language",
            isComplex ? "Long-form, structured thinking" : "Short, punchy communication style",
          ],
        },
        {
          id: "tv-rhythm",
          dimension: "Visual Rhythm",
          recommendation: isComplex
            ? "Generous line-height (1.7–1.9×). Paragraph spacing 1.5× line height. Let analytical content breathe."
            : "Tighter rhythm (1.4–1.6×). Closer paragraph spacing. High-energy, fast-paced reading experience.",
          rationale: "Typographic rhythm should match how your content wants to move — not fight it.",
          signals: [
            aesthetics ? `Framework: ${aesthetics.density.slice(0, 80)}` : "",
            `${sentences.length} sentences analysed`,
          ].filter(Boolean),
        },
        {
          id: "tv-weight",
          dimension: "Font Weight Strategy",
          recommendation: isRich
            ? "Use weight contrast deliberately — bold for key concepts, regular for supporting text. Let vocabulary richness mirror visual hierarchy."
            : "Light to regular weight spectrum. Avoid heavy bold — clean, uncluttered weight tells your direct story better.",
          rationale: `Vocabulary density of ${Math.round(lexicalDensity * 100)}% signals ${isRich ? "a precise, concept-rich communicator" : "a clear, accessible communicator"}.`,
          signals: [`Lexical density: ${Math.round(lexicalDensity * 100)}%`, `${uniqueWords} unique words`],
        },
      ];
    }

    case "location-standards": {
      const FW_REGIONS: Record<string, string> = {
        "Ubuntu": "Sub-Saharan Africa",
        "Indigenous Knowledge Systems": "Global Indigenous Communities",
        "Confucian Ethics": "East Asia",
        "Cultural Dimensions (Hofstede)": "Global Cross-Cultural",
        "Decolonial Analysis": "Global South",
        "Feminist Economics": "Global",
        "Regenerative Design": "Bioregional",
      };
      const inferredRegion = primaryFw ? FW_REGIONS[primaryFw] : null;
      const regionLabel = location?.display || inferredRegion || "Global";
      const isAfrica = location?.country?.toLowerCase().includes("south africa") || inferredRegion === "Sub-Saharan Africa";
      const isEastAsia = inferredRegion === "East Asia";
      return [
        {
          id: "loc-colour",
          dimension: "Regional Colour Meaning",
          recommendation: isAfrica
            ? "Red, green, black, and gold carry strong pan-African identity. White can signal absence of identity — use deliberately. Warm earth tones resonate with land relationships."
            : isEastAsia
            ? "Red signals prosperity and celebration (not danger). White carries mourning associations. Gold and jade signal prestige and longevity."
            : "Research the specific colour associations of your target community before finalising your palette. Colour meaning is culturally constructed and varies significantly.",
          rationale: `Based on ${location?.display ? `detected location (${location.display})` : `active framework: ${primaryFw || "none"}`}.`,
          signals: [
            location?.display ? `Location: ${location.display}` : "No location set — using framework inference",
            inferredRegion ? `Inferred region: ${inferredRegion}` : "",
            primaryFw || "",
          ].filter(Boolean),
        },
        {
          id: "loc-layout",
          dimension: "Layout Conventions",
          recommendation: isEastAsia
            ? "Dense information presentation and precise grid systems align with East Asian design conventions. Consider bidirectionality for mixed scripts."
            : isAfrica
            ? "Bold, expressive layouts with strong visual identity. Community-forward imagery and localised photography over generic stock."
            : "Ensure layout adapts for bidirectionality if serving multilingual audiences. Test with local users — global assumptions rarely translate cleanly.",
          rationale: `Layout conventions are culturally specific and must be tested with real users in ${regionLabel}.`,
          signals: [regionLabel],
        },
        {
          id: "loc-type",
          dimension: "Typographic Localisation",
          recommendation: "Choose typefaces that support the character sets of your target languages. Latin-only fonts fail non-Latin script communities. Google Fonts Noto family supports 1000+ languages.",
          rationale: "Typographic localisation is often the last thing considered and the most alienating thing to get wrong.",
          signals: [
            "Check Unicode coverage for all target scripts",
            "Test line-height with different script heights (CJK, Arabic, Devanagari are taller)",
            "RTL/LTR bidirectionality if serving Arabic, Hebrew, or Urdu audiences",
          ],
        },
      ];
    }

    default:
      return [];
  }
}

// ── Algorithmic design hook ────────────────────────────────────────────────────

function useAlgorithmicDesign(cardType: string) {
  const { fullText, activeFrameworkIds, location, topPriorityLens, setDesignSignal } = useWorkspace();
  const [cards, setCards] = useState<PersonalStyleCard[]>([]);

  const generate = useCallback(() => {
    const frameworkLabels = activeFrameworkIds.map(getLabelForId);
    const result = generateAlgorithmicDesign(cardType, frameworkLabels, fullText, location, topPriorityLens);
    setCards(result);
    const primaryFw = topPriorityLens || frameworkLabels[0] || null;
    if (primaryFw) {
      setDesignSignal(primaryFw.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""));
    }
  }, [cardType, activeFrameworkIds, fullText, location, topPriorityLens, setDesignSignal]);

  return { generate, loading: false, error: null as string | null, cards };
}

// ── Sub-card component ─────────────────────────────────────────────────────────

function RecommendationCard({ card }: { card: PersonalStyleCard }) {
  const [expanded, setExpanded] = useState(true);
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={() => setExpanded((v) => !v)} className="flex items-center gap-1.5 flex-1 text-left">
          {expanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800 leading-snug">{card.dimension}</span>
        </button>
      </div>
      {expanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2 space-y-2.5">
          <div>
            <p className="text-[9px] font-semibold text-[#6aaa1e] uppercase tracking-wider mb-0.5">Recommendation</p>
            <p className="text-[11px] text-gray-700 leading-relaxed">{card.recommendation}</p>
          </div>
          <div>
            <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">Rationale</p>
            <p className="text-[11px] text-gray-500 leading-relaxed italic">{card.rationale}</p>
          </div>
          {card.signals?.length > 0 && (
            <div>
              <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Signals from your content</p>
              <ul className="space-y-0.5">
                {card.signals.map((signal, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-[#8dc63f] font-bold text-[10px] mt-0.5 shrink-0">·</span>
                    <p className="text-[10px] text-gray-500 leading-relaxed">{signal}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Accordion card ─────────────────────────────────────────────────────────────

function DesignAccordionCard({
  option,
  isExpanded,
  onToggle,
  onRemove,
  autoIntegrate,
}: {
  option: DesignOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  autoIntegrate: boolean;
}) {
  const { fullText, activeFrameworkIds } = useWorkspace();
  const { generate, cards } = useAlgorithmicDesign(option.cardType);
  const hasContent = !!fullText.trim();
  const hasCards = cards.length > 0;

  // Auto-integrate: re-generate when content or frameworks change
  useEffect(() => {
    if (!autoIntegrate || !fullText.trim()) return;
    generate();
  }, [autoIntegrate, fullText, activeFrameworkIds.join(",")]);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800">{option.label}</span>
          {hasCards && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {cards.length}
            </span>
          )}
          {autoIntegrate && (
            <span className="ml-1.5 flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-medium bg-[#f0f8e8] text-[#4a8a10] rounded-full leading-none">
              <Zap size={8} />Live
            </span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={12} />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2">
          {!hasContent && (
            <p className="text-[11px] text-gray-400 italic mb-3 leading-relaxed">{option.description}</p>
          )}

          <button
            onClick={generate}
            disabled={!hasContent}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors mb-3 ${
              hasContent
                ? "bg-[#8dc63f] hover:bg-[#7ab535] text-black"
                : "bg-gray-100 text-gray-400 cursor-not-allowed"
            }`}
          >
            {hasCards ? <RefreshCw size={11} /> : <Sparkles size={11} />}
            {hasCards ? "Re-generate" : "Generate"}
          </button>

          {hasCards && (
            <div>
              <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
                {cards.length} Recommendation{cards.length !== 1 ? "s" : ""}
              </p>
              {cards.map((card) => (
                <RecommendationCard key={card.id} card={card} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Container ──────────────────────────────────────────────────────────────────

export function DesignPanelContainer({
  activeOptions,
  expandedCards,
  onToggle,
  onRemove,
  autoIntegrate,
}: {
  activeOptions: DesignOption[];
  expandedCards: string[];
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  autoIntegrate: boolean;
}) {
  return (
    <>
      {activeOptions.map((option) => (
        <DesignAccordionCard
          key={option.id}
          option={option}
          isExpanded={expandedCards.includes(option.id)}
          onToggle={() => onToggle(option.id)}
          onRemove={() => onRemove(option.id)}
          autoIntegrate={autoIntegrate}
        />
      ))}
    </>
  );
}
