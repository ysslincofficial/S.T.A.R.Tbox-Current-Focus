import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, X, Check, Sparkles, Database } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";

export interface FrameworkItem {
  id: string;
  label: string;
}

export interface FrameworkRegion {
  id: string;
  label: string;
  description: string;
  frameworks: FrameworkItem[];
}

export const FRAMEWORK_REGIONS: FrameworkRegion[] = [
  {
    id: "african",
    label: "African Knowledge Systems",
    description: "Philosophy, ethics, and cosmology rooted in the African continent across millennia.",
    frameworks: [
      { id: "ubuntu", label: "Ubuntu ('I am because we are')" },
      { id: "maat", label: "Maat — Ancient Egyptian cosmic order" },
      { id: "kemetic", label: "Kemetic Philosophy" },
      { id: "ifa", label: "Yoruba Ifá divination system" },
      { id: "zulu", label: "Zulu cosmology (uMvelinqangi)" },
      { id: "akan", label: "Akan philosophy (Ghana / Ivory Coast)" },
      { id: "griot", label: "Griot oral knowledge traditions" },
      { id: "pan-africanism", label: "Pan-Africanism (Nkrumah, Fanon, Du Bois)" },
      { id: "afrofuturism", label: "Afrofuturism" },
      { id: "decolonial-africa", label: "Decolonial Theory (Mbembe, Fanon)" },
      { id: "san-bushmen", label: "San / Bushmen cosmology" },
      { id: "ethiopian", label: "Ethiopian Orthodox philosophy (Zara Yaqob)" },
    ],
  },
  {
    id: "south-asian",
    label: "South Asian & Indian Subcontinent",
    description: "Vedic, Buddhist, Jain, and modern traditions from India, Pakistan, Sri Lanka, and Nepal.",
    frameworks: [
      { id: "vedic", label: "Vedic philosophy" },
      { id: "upanishadic", label: "Upanishadic thought" },
      { id: "yoga-sutra", label: "Yoga philosophy (Patanjali)" },
      { id: "ayurveda", label: "Ayurveda — holistic systems" },
      { id: "buddhism-south", label: "Buddhist philosophy (Theravada)" },
      { id: "jainism", label: "Jain philosophy (Ahimsa, Anekāntavāda)" },
      { id: "arthashastra", label: "Arthashastra (Chanakya)" },
      { id: "dharma-karma", label: "Dharma & Karma frameworks" },
      { id: "gandhi", label: "Gandhian Satyagraha" },
      { id: "ambedkar", label: "Ambedkar's social justice framework" },
      { id: "tagore", label: "Tagore's humanism" },
      { id: "kashmir-shaivism", label: "Kashmir Shaivism" },
    ],
  },
  {
    id: "east-asian",
    label: "East Asian",
    description: "Chinese, Japanese, and Korean thought traditions spanning Confucianism, Taoism, Zen, and beyond.",
    frameworks: [
      { id: "confucianism", label: "Confucian ethics (Confucius, Mencius)" },
      { id: "taoism", label: "Taoism (Laozi, Zhuangzi)" },
      { id: "zen", label: "Zen Buddhism" },
      { id: "i-ching", label: "I Ching — Book of Changes" },
      { id: "legalism", label: "Legalism (Han Fei)" },
      { id: "mohism", label: "Mohism" },
      { id: "neo-confucianism", label: "Neo-Confucianism" },
      { id: "shinto", label: "Shintoism" },
      { id: "bushido", label: "Bushido — Japanese warrior ethics" },
      { id: "feng-shui", label: "Feng Shui & Chinese cosmology" },
      { id: "sun-tzu", label: "Sun Tzu's Art of War" },
      { id: "korean-confucianism", label: "Korean Confucianism (Joseon)" },
      { id: "wabi-sabi", label: "Wabi-Sabi — Japanese aesthetics" },
      { id: "ikigai", label: "Ikigai" },
    ],
  },
  {
    id: "southeast-asian",
    label: "Southeast Asian",
    description: "Knowledge traditions from Indonesia, Philippines, Thailand, Vietnam, and neighbouring nations.",
    frameworks: [
      { id: "theravada", label: "Theravada Buddhist ethics" },
      { id: "adat", label: "Adat — Malay/Indonesian customary law" },
      { id: "loob", label: "Filipino Loob philosophy" },
      { id: "sufficiency-economy", label: "Thai Sufficiency Economy (Bhumibol)" },
      { id: "pancasila", label: "Pancasila — Indonesian state philosophy" },
      { id: "tri-hita-karana", label: "Balinese Tri Hita Karana" },
      { id: "engaged-buddhism", label: "Engaged Buddhism (Thich Nhat Hanh)" },
    ],
  },
  {
    id: "indigenous-pacific",
    label: "Indigenous Australian & Pacific",
    description: "Aboriginal, Māori, Pacific Island, and Hawaiian traditions of knowledge and governance.",
    frameworks: [
      { id: "dreamtime", label: "Aboriginal Dreamtime" },
      { id: "country-kinship", label: "Country & Kinship systems" },
      { id: "tapu-noa", label: "Pacific Island Tapu/Noa" },
      { id: "maori-tikanga", label: "Māori Tikanga" },
      { id: "maori-te-ao", label: "Te Ao Māori — Māori worldview" },
      { id: "hawaiian-aloha", label: "Hawaiian Aloha spirit" },
      { id: "pacific-navigation", label: "Pacific Island wayfinding wisdom" },
      { id: "indigenous-science", label: "Indigenous ecological knowledge" },
    ],
  },
  {
    id: "middle-eastern",
    label: "Middle Eastern & Islamic",
    description: "Islamic philosophy, Sufism, Arab logic traditions, and regional cosmologies.",
    frameworks: [
      { id: "al-farabi", label: "Islamic philosophy (Al-Farabi)" },
      { id: "averroes", label: "Averroes (Ibn Rushd)" },
      { id: "ibn-khaldun", label: "Ibn Khaldun — social science" },
      { id: "sufism", label: "Sufism (Rumi, Al-Ghazali)" },
      { id: "arab-logic", label: "Arab logic & algebra traditions" },
      { id: "zoroastrian", label: "Zoroastrian ethics" },
      { id: "ottoman", label: "Ottoman administrative thought" },
      { id: "persian-poetry", label: "Persian poetic philosophy (Hafiz, Omar Khayyam)" },
    ],
  },
  {
    id: "latin-american",
    label: "Latin American & Caribbean",
    description: "Andean, Mesoamerican, Caribbean, and liberation traditions from South and Central America.",
    frameworks: [
      { id: "buen-vivir", label: "Buen Vivir / Sumak Kawsay (Andean)" },
      { id: "liberation-theology", label: "Liberation Theology (Gutiérrez)" },
      { id: "pedagogy-oppressed", label: "Pedagogy of the Oppressed (Freire)" },
      { id: "zapatismo", label: "Zapatismo" },
      { id: "magical-realism", label: "Magical Realism as worldview" },
      { id: "candomble", label: "Candomblé & Afro-Brazilian traditions" },
      { id: "aztec-philosophy", label: "Aztec / Mexica philosophy (Toltecayotl)" },
      { id: "maya-cosmology", label: "Maya cosmology" },
      { id: "inca-cosmosvision", label: "Inca cosmovision (Pacha Mama)" },
      { id: "creolization", label: "Caribbean Creolization (Édouard Glissant)" },
    ],
  },
  {
    id: "north-american-indigenous",
    label: "North American Indigenous",
    description: "Knowledge systems of First Nations, Native American, and Inuit peoples.",
    frameworks: [
      { id: "seventh-generation", label: "Seventh Generation Principle (Haudenosaunee)" },
      { id: "medicine-wheel", label: "Medicine Wheel" },
      { id: "two-eyed-seeing", label: "Two-Eyed Seeing (Mi'kmaw)" },
      { id: "mitakuye-oyasin", label: "Lakota Mitákuye Oyásʼiŋ — All My Relations" },
      { id: "pueblo", label: "Pueblo worldview" },
      { id: "potlatch", label: "Pacific Northwest potlatch ethics" },
      { id: "inuit-qaujimajatuqangit", label: "Inuit Qaujimajatuqangit (IQ)" },
    ],
  },
  {
    id: "united-states",
    label: "United States",
    description: "Pragmatism, transcendentalism, critical theory, and contemporary American thought.",
    frameworks: [
      { id: "pragmatism", label: "Pragmatism (Dewey, James, Peirce)" },
      { id: "transcendentalism", label: "Transcendentalism (Emerson, Thoreau)" },
      { id: "african-american-thought", label: "African-American thought (Du Bois, Baldwin, hooks)" },
      { id: "feminist-theory-us", label: "Feminist theory (Butler, Haraway)" },
      { id: "critical-race-theory", label: "Critical Race Theory" },
      { id: "growth-mindset", label: "Growth mindset & Silicon Valley epistemology" },
      { id: "democratic-experimentalism", label: "Democratic Experimentalism (Unger)" },
      { id: "intersectionality", label: "Intersectionality (Crenshaw)" },
    ],
  },
  {
    id: "canadian",
    label: "Canadian",
    description: "Multicultural, First Nations, Métis, and media ecology traditions from Canada.",
    frameworks: [
      { id: "mosaic-multiculturalism", label: "Mosaic multiculturalism" },
      { id: "first-nations-treaty", label: "First Nations treaty philosophies" },
      { id: "metis-worldview", label: "Métis worldview" },
      { id: "mcluhan", label: "McLuhan's media ecology" },
      { id: "inuit-iq", label: "Inuit Qaujimajatuqangit" },
    ],
  },
  {
    id: "european",
    label: "European Continental",
    description: "German idealism, French existentialism, phenomenology, and critical theory.",
    frameworks: [
      { id: "german-idealism", label: "German Idealism (Kant, Hegel)" },
      { id: "existentialism", label: "French Existentialism (Sartre, Camus, de Beauvoir)" },
      { id: "phenomenology", label: "Phenomenology (Husserl, Heidegger, Merleau-Ponty)" },
      { id: "frankfurt-school", label: "Frankfurt School Critical Theory (Adorno, Habermas)" },
      { id: "post-structuralism", label: "Post-Structuralism (Foucault, Derrida, Deleuze)" },
      { id: "italian-humanism", label: "Italian Renaissance Humanism" },
      { id: "nordic-social-democracy", label: "Nordic social democracy" },
      { id: "jante-law", label: "Scandinavian Jante Law" },
      { id: "solidarity", label: "Polish solidarity movement" },
      { id: "structuralism", label: "Structuralism (Lévi-Strauss, Saussure)" },
    ],
  },
  {
    id: "uk-celtic",
    label: "United Kingdom & Celtic",
    description: "Scottish Enlightenment, British empiricism, utilitarianism, and Celtic cosmology.",
    frameworks: [
      { id: "scottish-enlightenment", label: "Scottish Enlightenment (Hume, Smith, Ferguson)" },
      { id: "british-empiricism", label: "British Empiricism (Locke, Berkeley, Hume)" },
      { id: "utilitarianism", label: "Utilitarianism (Bentham, Mill)" },
      { id: "celtic-cosmology", label: "Celtic cosmology & Druidry" },
      { id: "welsh-nonconformism", label: "Welsh Nonconformism" },
      { id: "fabian-socialism", label: "Fabian socialism" },
      { id: "common-law", label: "English Common Law tradition" },
    ],
  },
  {
    id: "western-classical",
    label: "Western Classical Philosophy",
    description: "Ancient Greek and Roman thought, Stoicism, medieval scholasticism.",
    frameworks: [
      { id: "plato", label: "Platonism" },
      { id: "aristotle", label: "Aristotelianism" },
      { id: "pre-socratics", label: "Pre-Socratic philosophy" },
      { id: "stoicism", label: "Stoicism (Marcus Aurelius, Epictetus, Seneca)" },
      { id: "epicureanism", label: "Epicureanism" },
      { id: "cynicism", label: "Cynicism (Diogenes)" },
      { id: "roman-philosophy", label: "Roman philosophy (Cicero, Lucretius)" },
      { id: "scholasticism", label: "Medieval Scholasticism (Aquinas)" },
      { id: "neoplatonism", label: "Neoplatonism (Plotinus)" },
    ],
  },
  {
    id: "systems-complexity",
    label: "Systems & Complexity Thinking",
    description: "Cybernetics, systems theory, complexity science, and regenerative design.",
    frameworks: [
      { id: "systems-thinking", label: "Systems Thinking (Senge, Meadows)" },
      { id: "complexity-theory", label: "Complexity Theory (Santa Fe Institute)" },
      { id: "cybernetics", label: "Cybernetics (Wiener, Beer)" },
      { id: "chaos-theory", label: "Chaos Theory" },
      { id: "biomimicry", label: "Biomimicry" },
      { id: "regenerative-design", label: "Regenerative Design" },
      { id: "spiral-dynamics", label: "Spiral Dynamics (Graves, Beck, Cowan)" },
      { id: "integral-theory", label: "Integral Theory (Ken Wilber)" },
      { id: "theory-of-change", label: "Theory of Change" },
      { id: "appreciative-inquiry", label: "Appreciative Inquiry" },
    ],
  },
  {
    id: "spiritual-esoteric",
    label: "Spiritual & Esoteric Traditions",
    description: "Hermetic, mystical, shamanic, and perennial philosophy traditions.",
    frameworks: [
      { id: "hermeticism", label: "Hermeticism" },
      { id: "gnosticism", label: "Gnosticism" },
      { id: "theosophy", label: "Theosophy" },
      { id: "anthroposophy", label: "Anthroposophy (Steiner)" },
      { id: "perennial-philosophy", label: "Perennial Philosophy (Aldous Huxley)" },
      { id: "shamanic", label: "Shamanic traditions (pan-cultural)" },
      { id: "kabbalah", label: "Kabbalah" },
      { id: "rosicrucianism", label: "Rosicrucianism" },
    ],
  },
  {
    id: "economic-political",
    label: "Economic & Political Frameworks",
    description: "Political economy, governance, and alternative economic models.",
    frameworks: [
      { id: "marxism", label: "Marxism & Neo-Marxism" },
      { id: "keynesianism", label: "Keynesianism" },
      { id: "libertarianism", label: "Libertarianism" },
      { id: "social-democracy", label: "Social Democracy" },
      { id: "anarchism", label: "Anarchism (Kropotkin, Bakunin)" },
      { id: "post-colonial-economics", label: "Post-colonial economics (Fanon, Prebisch)" },
      { id: "doughnut-economics", label: "Doughnut Economics (Raworth)" },
      { id: "degrowth", label: "Degrowth / Post-growth economics" },
      { id: "islamic-finance", label: "Islamic finance principles" },
    ],
  },
  {
    id: "psychological",
    label: "Psychological Frameworks",
    description: "Schools of psychology and human development models.",
    frameworks: [
      { id: "jungian", label: "Jungian archetypes & collective unconscious" },
      { id: "freudian", label: "Freudian psychoanalysis" },
      { id: "adlerian", label: "Adlerian individual psychology" },
      { id: "maslow", label: "Maslow's hierarchy of needs" },
      { id: "cbt", label: "Cognitive behavioural frameworks" },
      { id: "positive-psychology", label: "Positive psychology (Seligman)" },
      { id: "attachment-theory", label: "Attachment theory" },
      { id: "narrative-therapy", label: "Narrative therapy" },
    ],
  },
];

export function FrameworkAccordionCard({
  region,
  isExpanded,
  onToggle,
  onRemove,
  activeFilters,
  onToggleFilter,
  autoIntegrate,
}: {
  region: FrameworkRegion;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  activeFilters: string[];
  onToggleFilter: (id: string) => void;
  autoIntegrate: boolean;
}) {
  const { documentEntries, documentCorpus, integrationTexts, notes, location, setActiveFrameworkIds } = useWorkspace();
  const activeCount = region.frameworks.filter((f) => activeFilters.includes(f.id)).length;
  const [aiSuggestedIds, setAiSuggestedIds] = useState<string[]>([]);
  const [aiRationale, setAiRationale] = useState("");
  const [categorizing, setCategorizing] = useState(false);
  const lastTriggeredRef = useRef("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Build full corpus from Document Store + notes + live integrations + location
  const integrationParts = Object.entries(integrationTexts)
    .filter(([, t]) => t.trim())
    .map(([id, t]) => `=== Live: ${id} ===\n${t}`)
    .join("\n\n");
  const locationPart = location
    ? `=== Workspace Location ===\n${location.display}`
    : "";
  const storeFullText = [documentCorpus, notes.trim(), integrationParts, locationPart]
    .filter(Boolean).join("\n\n");

  useEffect(() => {
    if (!autoIntegrate) return;
    if (!storeFullText.trim()) return;
    if (storeFullText === lastTriggeredRef.current) return;

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      lastTriggeredRef.current = storeFullText;
      setCategorizing(true);

      try {
        const response = await fetch("/api/categorize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: storeFullText,
            region: {
              id: region.id,
              label: region.label,
              frameworks: region.frameworks,
            },
          }),
        });

        if (!response.ok) { setCategorizing(false); return; }
        const data = await response.json() as { suggestedIds: string[]; rationale: string };
        if (data.suggestedIds?.length > 0) {
          setAiSuggestedIds(data.suggestedIds);
          setAiRationale(data.rationale ?? "");
          // Merge suggested IDs into active filters without removing user-selected ones
          setActiveFrameworkIds([
            ...activeFilters.filter((id) => !region.frameworks.some((f) => f.id === id)),
            ...data.suggestedIds,
          ]);
        }
      } catch { /* ignore */ } finally {
        setCategorizing(false);
      }
    }, 2200);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [autoIntegrate, storeFullText, region, activeFilters, setActiveFrameworkIds]);

  const totalDocWords = documentEntries.reduce((s, e) => s + e.wordCount, 0);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800">{region.label}</span>
          {categorizing && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-700 rounded-full leading-none">
              categorising…
            </span>
          )}
          {!categorizing && activeCount > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {activeCount}
            </span>
          )}
          {autoIntegrate && !categorizing && !storeFullText.trim() && (
            <span className="ml-1.5 text-[10px] text-gray-400 italic">waiting for content…</span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={12} />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100">
          {/* Document Store connection indicator */}
          {documentEntries.length > 0 && (
            <div className="mx-3 mt-2 flex items-center gap-1.5 px-2.5 py-1.5 bg-[#f0f8e8] border border-[#c8e89a] rounded-md">
              <Database size={9} className="text-[#6aaa1e] shrink-0" />
              <span className="text-[9px] font-semibold text-[#4a7a10]">
                Document Store connected —
              </span>
              <span className="text-[9px] text-[#6aaa1e]">
                {documentEntries.length} file{documentEntries.length !== 1 ? "s" : ""} · {totalDocWords.toLocaleString()} words · every line included
              </span>
            </div>
          )}
          <p className="px-3 pt-2 pb-1 text-[10px] text-gray-400 leading-relaxed">{region.description}</p>
          {aiRationale && (
            <div className="mx-3 mb-2 flex items-start gap-1.5 px-2 py-1.5 bg-[#f8fdf0] border border-[#d4edaa] rounded-md">
              <Sparkles size={9} className="text-[#8dc63f] mt-0.5 shrink-0" />
              <span className="text-[10px] text-[#4a8a10] leading-snug">{aiRationale}</span>
            </div>
          )}
          <div className="px-2 pb-2 max-h-52 overflow-y-auto">
            {region.frameworks.map((fw) => {
              const active = activeFilters.includes(fw.id);
              const aiSuggested = aiSuggestedIds.includes(fw.id);
              return (
                <button
                  key={fw.id}
                  onClick={() => onToggleFilter(fw.id)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-colors ${
                    active ? "bg-[#f0f8e8] text-[#4a8a10]" : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                    active ? "bg-[#8dc63f] border-[#8dc63f]" : "border-gray-300"
                  }`}>
                    {active && <Check size={9} strokeWidth={3} className="text-black" />}
                  </div>
                  <span className={`text-[11px] leading-snug flex-1 ${active ? "font-medium" : ""}`}>{fw.label}</span>
                  {aiSuggested && (
                    <span className="text-[9px] px-1 py-0.5 bg-[#8dc63f] text-black rounded font-semibold shrink-0">AI</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
