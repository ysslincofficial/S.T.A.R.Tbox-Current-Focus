// Pure algorithmic design recommendation engine.
// No AI, no API calls. Derives recommendations from workspace signals.

export interface DesignCard {
  id: string;
  dimension: string;
  recommendation: string;
  rationale: string;
  signals: string[];
}

// ── Token types ────────────────────────────────────────────────────────────────

type ImageToken =
  | "documentary" | "editorial" | "ceremonial" | "speculative" | "minimal-photo"
  | "pattern-rich" | "land-based" | "community-portrait" | "product-clean" | "archival";

type FontToken =
  | "humanist-warmth" | "bold-geometric" | "editorial-serif" | "minimal-sans"
  | "expressive-serif" | "strong-display" | "calligraphic" | "accessible-modern";

type LayoutToken =
  | "community-cards" | "editorial-columns" | "minimal-strict" | "organic-asymmetric"
  | "golden-ratio" | "information-dense" | "bold-sections" | "generous-breathing";

type StyleToken =
  | "earth-warm" | "jewel-deep" | "tropical-vibrant" | "cool-minimal"
  | "warm-neutral" | "bold-contrast" | "teal-gold" | "saffron-natural"
  | "ochre-earth" | "nordic-clean";

type DesignToken = ImageToken | FontToken | LayoutToken | StyleToken;

type VoteMap<T extends string> = Partial<Record<T, number>>;

// ── Framework → token votes ────────────────────────────────────────────────────
// Each framework votes for design tokens with a weight of 1-3.

const FRAMEWORK_VOTES: Record<string, {
  images?: VoteMap<ImageToken>;
  fonts?: VoteMap<FontToken>;
  layouts?: VoteMap<LayoutToken>;
  styles?: VoteMap<StyleToken>;
}> = {
  // ── African communal ──
  ubuntu: {
    images: { "community-portrait": 3, "documentary": 2, "land-based": 1 },
    fonts: { "humanist-warmth": 3, "strong-display": 1 },
    layouts: { "community-cards": 3, "generous-breathing": 2 },
    styles: { "earth-warm": 3, "warm-neutral": 1 },
  },
  akan: {
    images: { "ceremonial": 3, "pattern-rich": 2, "community-portrait": 1 },
    fonts: { "strong-display": 2, "humanist-warmth": 2 },
    layouts: { "community-cards": 2, "golden-ratio": 1 },
    styles: { "earth-warm": 2, "jewel-deep": 2 },
  },
  griot: {
    images: { "documentary": 3, "community-portrait": 2, "archival": 2 },
    fonts: { "editorial-serif": 2, "humanist-warmth": 2 },
    layouts: { "editorial-columns": 2, "bold-sections": 1 },
    styles: { "earth-warm": 2, "warm-neutral": 2 },
  },
  zulu: {
    images: { "ceremonial": 2, "land-based": 2, "community-portrait": 2 },
    fonts: { "strong-display": 2, "humanist-warmth": 2 },
    layouts: { "community-cards": 2, "generous-breathing": 2 },
    styles: { "earth-warm": 3, "ochre-earth": 2 },
  },
  maat: {
    images: { "ceremonial": 3, "pattern-rich": 2, "archival": 1 },
    fonts: { "strong-display": 3, "calligraphic": 2 },
    layouts: { "golden-ratio": 3, "minimal-strict": 1 },
    styles: { "jewel-deep": 3, "teal-gold": 2 },
  },
  kemetic: {
    images: { "ceremonial": 3, "pattern-rich": 3, "archival": 1 },
    fonts: { "strong-display": 3, "calligraphic": 2 },
    layouts: { "golden-ratio": 3, "bold-sections": 1 },
    styles: { "jewel-deep": 3, "teal-gold": 3 },
  },
  ifa: {
    images: { "ceremonial": 3, "pattern-rich": 2, "community-portrait": 1 },
    fonts: { "calligraphic": 2, "humanist-warmth": 2 },
    layouts: { "community-cards": 2, "golden-ratio": 1 },
    styles: { "jewel-deep": 2, "earth-warm": 2 },
  },
  "pan-africanism": {
    images: { "documentary": 3, "community-portrait": 2, "archival": 2 },
    fonts: { "bold-geometric": 2, "strong-display": 2 },
    layouts: { "bold-sections": 2, "editorial-columns": 2 },
    styles: { "bold-contrast": 2, "earth-warm": 2 },
  },
  afrofuturism: {
    images: { "speculative": 3, "bold-contrast": 3, "pattern-rich": 2 } as any,
    fonts: { "bold-geometric": 3, "minimal-sans": 1 },
    layouts: { "bold-sections": 3, "organic-asymmetric": 2 },
    styles: { "jewel-deep": 3, "bold-contrast": 2 },
  },
  "decolonial-africa": {
    images: { "documentary": 3, "community-portrait": 2, "land-based": 2 },
    fonts: { "humanist-warmth": 2, "editorial-serif": 2 },
    layouts: { "editorial-columns": 2, "generous-breathing": 2 },
    styles: { "earth-warm": 2, "warm-neutral": 2 },
  },
  ethiopian: {
    images: { "ceremonial": 2, "pattern-rich": 2, "archival": 2 },
    fonts: { "calligraphic": 2, "strong-display": 2 },
    layouts: { "golden-ratio": 2, "editorial-columns": 1 },
    styles: { "saffron-natural": 2, "jewel-deep": 2 },
  },
  "san-bushmen": {
    images: { "land-based": 3, "documentary": 2, "pattern-rich": 2 },
    fonts: { "humanist-warmth": 2, "strong-display": 1 },
    layouts: { "generous-breathing": 3, "organic-asymmetric": 2 },
    styles: { "ochre-earth": 3, "earth-warm": 2 },
  },
  // ── South Asian ──
  vedic: {
    images: { "ceremonial": 2, "documentary": 2, "land-based": 1 },
    fonts: { "expressive-serif": 3, "calligraphic": 2 },
    layouts: { "golden-ratio": 2, "generous-breathing": 2 },
    styles: { "saffron-natural": 3, "jewel-deep": 2 },
  },
  "dharma-karma": {
    images: { "land-based": 2, "ceremonial": 2, "minimal-photo": 1 },
    fonts: { "expressive-serif": 2, "humanist-warmth": 2 },
    layouts: { "generous-breathing": 2, "golden-ratio": 2 },
    styles: { "saffron-natural": 2, "earth-warm": 2 },
  },
  gandhi: {
    images: { "documentary": 3, "community-portrait": 2, "land-based": 1 },
    fonts: { "humanist-warmth": 3, "editorial-serif": 1 },
    layouts: { "community-cards": 2, "generous-breathing": 2 },
    styles: { "earth-warm": 2, "warm-neutral": 2 },
  },
  ayurveda: {
    images: { "land-based": 3, "minimal-photo": 2 },
    fonts: { "expressive-serif": 2, "humanist-warmth": 2 },
    layouts: { "generous-breathing": 3, "golden-ratio": 1 },
    styles: { "saffron-natural": 3, "earth-warm": 2 },
  },
  // ── East Asian ──
  taoism: {
    images: { "land-based": 3, "minimal-photo": 3 },
    fonts: { "minimal-sans": 3, "calligraphic": 2 },
    layouts: { "organic-asymmetric": 3, "generous-breathing": 2 },
    styles: { "cool-minimal": 2, "warm-neutral": 2 },
  },
  zen: {
    images: { "minimal-photo": 3, "land-based": 2 },
    fonts: { "minimal-sans": 3, "expressive-serif": 1 },
    layouts: { "generous-breathing": 3, "minimal-strict": 2 },
    styles: { "cool-minimal": 3, "warm-neutral": 2 },
  },
  "wabi-sabi": {
    images: { "minimal-photo": 3, "land-based": 2, "archival": 1 },
    fonts: { "minimal-sans": 2, "expressive-serif": 2 },
    layouts: { "generous-breathing": 3, "organic-asymmetric": 2 },
    styles: { "warm-neutral": 3, "cool-minimal": 2 },
  },
  confucianism: {
    images: { "editorial": 2, "community-portrait": 2, "archival": 1 },
    fonts: { "strong-display": 2, "minimal-sans": 2 },
    layouts: { "minimal-strict": 3, "editorial-columns": 1 },
    styles: { "bold-contrast": 2, "cool-minimal": 2 },
  },
  ikigai: {
    images: { "community-portrait": 2, "minimal-photo": 2 },
    fonts: { "minimal-sans": 2, "humanist-warmth": 2 },
    layouts: { "generous-breathing": 2, "community-cards": 2 },
    styles: { "warm-neutral": 2, "cool-minimal": 2 },
  },
  "feng-shui": {
    images: { "land-based": 2, "minimal-photo": 2, "pattern-rich": 1 },
    fonts: { "minimal-sans": 2, "strong-display": 1 },
    layouts: { "golden-ratio": 3, "generous-breathing": 2 },
    styles: { "teal-gold": 2, "cool-minimal": 2 },
  },
  shinto: {
    images: { "ceremonial": 2, "land-based": 3, "minimal-photo": 2 },
    fonts: { "minimal-sans": 2, "calligraphic": 2 },
    layouts: { "generous-breathing": 2, "organic-asymmetric": 2 },
    styles: { "cool-minimal": 2, "warm-neutral": 2 },
  },
  // ── Pacific / Indigenous ──
  "maori-tikanga": {
    images: { "ceremonial": 2, "pattern-rich": 3, "land-based": 2 },
    fonts: { "strong-display": 2, "bold-geometric": 1 },
    layouts: { "community-cards": 2, "bold-sections": 2 },
    styles: { "ochre-earth": 2, "bold-contrast": 2 },
  },
  dreamtime: {
    images: { "land-based": 3, "pattern-rich": 3, "documentary": 1 },
    fonts: { "humanist-warmth": 2, "strong-display": 1 },
    layouts: { "organic-asymmetric": 3, "generous-breathing": 2 },
    styles: { "ochre-earth": 3, "earth-warm": 2 },
  },
  "hawaiian-aloha": {
    images: { "land-based": 3, "community-portrait": 2, "documentary": 1 },
    fonts: { "humanist-warmth": 2, "accessible-modern": 2 },
    layouts: { "generous-breathing": 2, "community-cards": 2 },
    styles: { "tropical-vibrant": 3, "earth-warm": 1 },
  },
  // ── Latin American ──
  "buen-vivir": {
    images: { "land-based": 3, "community-portrait": 2, "documentary": 2 },
    fonts: { "humanist-warmth": 2, "editorial-serif": 2 },
    layouts: { "community-cards": 2, "generous-breathing": 2 },
    styles: { "tropical-vibrant": 2, "earth-warm": 2 },
  },
  "magical-realism": {
    images: { "speculative": 2, "editorial": 2, "ceremonial": 1 },
    fonts: { "expressive-serif": 3, "editorial-serif": 2 },
    layouts: { "editorial-columns": 2, "organic-asymmetric": 2 },
    styles: { "tropical-vibrant": 3, "jewel-deep": 2 },
  },
  "maya-cosmology": {
    images: { "ceremonial": 3, "pattern-rich": 3, "land-based": 1 },
    fonts: { "strong-display": 2, "calligraphic": 2 },
    layouts: { "golden-ratio": 2, "bold-sections": 2 },
    styles: { "jewel-deep": 2, "earth-warm": 2 },
  },
  "inca-cosmosvision": {
    images: { "land-based": 3, "ceremonial": 2, "pattern-rich": 2 },
    fonts: { "strong-display": 2, "humanist-warmth": 1 },
    layouts: { "golden-ratio": 2, "community-cards": 1 },
    styles: { "earth-warm": 2, "saffron-natural": 2 },
  },
  "liberation-theology": {
    images: { "documentary": 3, "community-portrait": 3 },
    fonts: { "humanist-warmth": 2, "bold-geometric": 2 },
    layouts: { "bold-sections": 2, "community-cards": 2 },
    styles: { "bold-contrast": 2, "earth-warm": 1 },
  },
  // ── Islamic / Middle Eastern ──
  sufism: {
    images: { "pattern-rich": 3, "ceremonial": 2, "minimal-photo": 1 },
    fonts: { "calligraphic": 3, "expressive-serif": 2 },
    layouts: { "golden-ratio": 2, "organic-asymmetric": 2 },
    styles: { "teal-gold": 3, "jewel-deep": 2 },
  },
  "persian-poetry": {
    images: { "pattern-rich": 3, "archival": 2, "editorial": 1 },
    fonts: { "calligraphic": 3, "expressive-serif": 2 },
    layouts: { "editorial-columns": 2, "golden-ratio": 2 },
    styles: { "teal-gold": 3, "saffron-natural": 2 },
  },
  "ibn-khaldun": {
    images: { "documentary": 2, "archival": 2, "editorial": 1 },
    fonts: { "editorial-serif": 2, "strong-display": 2 },
    layouts: { "editorial-columns": 2, "information-dense": 2 },
    styles: { "teal-gold": 2, "warm-neutral": 2 },
  },
  // ── European / Western Academic ──
  existentialism: {
    images: { "editorial": 3, "minimal-photo": 2, "documentary": 1 },
    fonts: { "editorial-serif": 3, "expressive-serif": 2 },
    layouts: { "editorial-columns": 3, "generous-breathing": 1 },
    styles: { "bold-contrast": 3, "cool-minimal": 2 },
  },
  phenomenology: {
    images: { "minimal-photo": 3, "editorial": 2 },
    fonts: { "expressive-serif": 2, "minimal-sans": 2 },
    layouts: { "generous-breathing": 3, "editorial-columns": 1 },
    styles: { "cool-minimal": 3, "warm-neutral": 2 },
  },
  "frankfurt-school": {
    images: { "documentary": 3, "editorial": 2, "archival": 1 },
    fonts: { "editorial-serif": 2, "bold-geometric": 2 },
    layouts: { "editorial-columns": 3, "information-dense": 1 },
    styles: { "bold-contrast": 2, "cool-minimal": 2 },
  },
  "nordic-social-democracy": {
    images: { "minimal-photo": 3, "editorial": 2, "community-portrait": 1 },
    fonts: { "minimal-sans": 3, "accessible-modern": 2 },
    layouts: { "minimal-strict": 3, "generous-breathing": 2 },
    styles: { "nordic-clean": 3, "cool-minimal": 2 },
  },
  "german-idealism": {
    images: { "editorial": 3, "archival": 2 },
    fonts: { "editorial-serif": 3, "strong-display": 1 },
    layouts: { "information-dense": 2, "editorial-columns": 2 },
    styles: { "bold-contrast": 2, "cool-minimal": 2 },
  },
  // ── North American ──
  pragmatism: {
    images: { "product-clean": 3, "documentary": 2 },
    fonts: { "accessible-modern": 3, "minimal-sans": 2 },
    layouts: { "community-cards": 2, "minimal-strict": 2 },
    styles: { "nordic-clean": 2, "cool-minimal": 2 },
  },
  "growth-mindset": {
    images: { "product-clean": 3, "documentary": 2, "community-portrait": 1 },
    fonts: { "bold-geometric": 3, "accessible-modern": 2 },
    layouts: { "community-cards": 3, "minimal-strict": 1 },
    styles: { "nordic-clean": 2, "cool-minimal": 2 },
  },
  transcendentalism: {
    images: { "land-based": 3, "minimal-photo": 2 },
    fonts: { "expressive-serif": 3, "editorial-serif": 1 },
    layouts: { "generous-breathing": 3, "organic-asymmetric": 2 },
    styles: { "earth-warm": 2, "warm-neutral": 3 },
  },
  intersectionality: {
    images: { "documentary": 3, "community-portrait": 3 },
    fonts: { "accessible-modern": 3, "humanist-warmth": 2 },
    layouts: { "community-cards": 2, "generous-breathing": 2 },
    styles: { "warm-neutral": 2, "earth-warm": 2 },
  },
  "critical-race-theory": {
    images: { "documentary": 3, "community-portrait": 2, "archival": 1 },
    fonts: { "bold-geometric": 2, "accessible-modern": 2 },
    layouts: { "bold-sections": 2, "editorial-columns": 2 },
    styles: { "bold-contrast": 2, "earth-warm": 2 },
  },
  "feminist-theory-us": {
    images: { "documentary": 3, "community-portrait": 2, "editorial": 1 },
    fonts: { "accessible-modern": 2, "editorial-serif": 2 },
    layouts: { "editorial-columns": 2, "generous-breathing": 2 },
    styles: { "warm-neutral": 2, "cool-minimal": 2 },
  },
  "seventh-generation": {
    images: { "land-based": 3, "community-portrait": 2, "documentary": 1 },
    fonts: { "humanist-warmth": 2, "strong-display": 1 },
    layouts: { "generous-breathing": 3, "community-cards": 1 },
    styles: { "earth-warm": 3, "ochre-earth": 2 },
  },
  "medicine-wheel": {
    images: { "ceremonial": 2, "land-based": 2, "pattern-rich": 2 },
    fonts: { "humanist-warmth": 2, "strong-display": 1 },
    layouts: { "golden-ratio": 2, "organic-asymmetric": 2 },
    styles: { "earth-warm": 2, "ochre-earth": 2 },
  },
};

// ── Ecosystem score → token votes ─────────────────────────────────────────────
// Scores are 0-4. Above 2 they start voting.

function ecoscoreVotes(scores: Record<string, number>) {
  const images: VoteMap<ImageToken> = {};
  const fonts: VoteMap<FontToken> = {};
  const layouts: VoteMap<LayoutToken> = {};
  const styles: VoteMap<StyleToken> = {};

  const add = <T extends string>(map: VoteMap<T>, key: T, w: number) => {
    map[key] = ((map[key] ?? 0) as number) + w;
  };

  const biz = scores["Business"] ?? scores["business"] ?? 0;
  const comm = scores["Community"] ?? scores["community"] ?? 0;
  const cult = scores["Cultural"] ?? scores["cultural"] ?? 0;
  const eco = scores["Ecological"] ?? scores["ecological"] ?? 0;

  if (biz >= 3) { add(images, "product-clean", 2); add(fonts, "bold-geometric", 2); add(layouts, "community-cards", 2); add(styles, "nordic-clean", 2); }
  if (comm >= 3) { add(images, "community-portrait", 3); add(fonts, "humanist-warmth", 2); add(layouts, "community-cards", 2); add(styles, "earth-warm", 2); }
  if (cult >= 3) { add(images, "ceremonial", 2); add(images, "pattern-rich", 2); add(fonts, "calligraphic", 1); add(layouts, "golden-ratio", 1); add(styles, "jewel-deep", 2); }
  if (eco >= 3) { add(images, "land-based", 3); add(fonts, "humanist-warmth", 1); add(layouts, "generous-breathing", 2); add(styles, "earth-warm", 2); add(styles, "saffron-natural", 1); }

  return { images, fonts, layouts, styles };
}

// ── Content keyword → token votes ─────────────────────────────────────────────

const KEYWORD_VOTES: Array<{
  terms: string[];
  images?: VoteMap<ImageToken>;
  fonts?: VoteMap<FontToken>;
  layouts?: VoteMap<LayoutToken>;
  styles?: VoteMap<StyleToken>;
}> = [
  { terms: ["youth", "young", "students", "gen z", "millennial"],
    images: { "community-portrait": 2, "documentary": 1 },
    fonts: { "bold-geometric": 2, "accessible-modern": 1 },
    layouts: { "community-cards": 2 },
    styles: { "tropical-vibrant": 1, "cool-minimal": 1 } },
  { terms: ["health", "wellness", "healing", "medical", "wellbeing"],
    images: { "minimal-photo": 2, "land-based": 1 },
    fonts: { "humanist-warmth": 2, "minimal-sans": 1 },
    layouts: { "generous-breathing": 2 },
    styles: { "saffron-natural": 2, "warm-neutral": 1 } },
  { terms: ["tech", "technology", "digital", "software", "app", "platform", "startup"],
    images: { "product-clean": 3, "editorial": 1 },
    fonts: { "bold-geometric": 2, "minimal-sans": 2 },
    layouts: { "community-cards": 2, "minimal-strict": 2 },
    styles: { "nordic-clean": 2, "cool-minimal": 2 } },
  { terms: ["art", "creative", "design", "culture", "music", "film"],
    images: { "editorial": 2, "speculative": 2 },
    fonts: { "editorial-serif": 2, "expressive-serif": 1 },
    layouts: { "editorial-columns": 2, "organic-asymmetric": 2 },
    styles: { "bold-contrast": 2, "jewel-deep": 1 } },
  { terms: ["community", "collective", "cooperative", "social", "people"],
    images: { "community-portrait": 3, "documentary": 1 },
    fonts: { "humanist-warmth": 2 },
    layouts: { "community-cards": 3, "generous-breathing": 1 },
    styles: { "earth-warm": 2, "warm-neutral": 1 } },
  { terms: ["nature", "environment", "ecology", "sustainable", "green", "land", "earth"],
    images: { "land-based": 3, "documentary": 1 },
    fonts: { "humanist-warmth": 1, "expressive-serif": 1 },
    layouts: { "organic-asymmetric": 2, "generous-breathing": 2 },
    styles: { "earth-warm": 3, "saffron-natural": 1 } },
  { terms: ["education", "learning", "school", "university", "knowledge"],
    images: { "documentary": 2, "community-portrait": 2 },
    fonts: { "editorial-serif": 2, "accessible-modern": 1 },
    layouts: { "information-dense": 2, "editorial-columns": 1 },
    styles: { "nordic-clean": 1, "warm-neutral": 1 } },
  { terms: ["entrepreneur", "business", "enterprise", "commercial", "market"],
    images: { "product-clean": 2, "editorial": 1 },
    fonts: { "bold-geometric": 2, "minimal-sans": 1 },
    layouts: { "community-cards": 2, "minimal-strict": 1 },
    styles: { "nordic-clean": 2, "bold-contrast": 1 } },
  { terms: ["spiritual", "sacred", "ritual", "ceremony", "faith"],
    images: { "ceremonial": 3, "pattern-rich": 2 },
    fonts: { "calligraphic": 2, "expressive-serif": 2 },
    layouts: { "golden-ratio": 2, "generous-breathing": 2 },
    styles: { "jewel-deep": 2, "saffron-natural": 2 } },
  { terms: ["africa", "african", "south africa", "nigeria", "kenya", "ghana", "ethiopia"],
    images: { "community-portrait": 2, "land-based": 2, "pattern-rich": 1 },
    fonts: { "humanist-warmth": 2, "strong-display": 1 },
    layouts: { "community-cards": 2, "generous-breathing": 1 },
    styles: { "earth-warm": 2, "ochre-earth": 2 } },
  { terms: ["asia", "asian", "india", "china", "japan", "indonesia", "thailand"],
    images: { "ceremonial": 1, "minimal-photo": 1, "pattern-rich": 1 },
    fonts: { "minimal-sans": 1, "calligraphic": 1 },
    layouts: { "minimal-strict": 1, "golden-ratio": 1 },
    styles: { "saffron-natural": 1, "teal-gold": 1 } },
  { terms: ["latin", "south america", "brazil", "mexico", "colombia", "caribbean"],
    images: { "community-portrait": 2, "documentary": 1, "speculative": 1 },
    fonts: { "expressive-serif": 2, "humanist-warmth": 1 },
    layouts: { "editorial-columns": 1, "organic-asymmetric": 1 },
    styles: { "tropical-vibrant": 3, "jewel-deep": 1 } },
];

// ── Insight lens → token votes ─────────────────────────────────────────────────

const LENS_VOTES: Record<string, {
  images?: VoteMap<ImageToken>;
  fonts?: VoteMap<FontToken>;
  layouts?: VoteMap<LayoutToken>;
  styles?: VoteMap<StyleToken>;
}> = {
  ubuntu: { images: { "community-portrait": 2 }, fonts: { "humanist-warmth": 2 }, layouts: { "community-cards": 2 }, styles: { "earth-warm": 2 } },
  communal: { images: { "community-portrait": 2 }, fonts: { "humanist-warmth": 1 }, layouts: { "community-cards": 2 }, styles: { "earth-warm": 1 } },
  ecological: { images: { "land-based": 2 }, fonts: { "humanist-warmth": 1 }, layouts: { "generous-breathing": 2 }, styles: { "earth-warm": 2 } },
  spiritual: { images: { "ceremonial": 2, "pattern-rich": 1 }, fonts: { "calligraphic": 2 }, layouts: { "golden-ratio": 1 }, styles: { "jewel-deep": 2 } },
  economic: { images: { "product-clean": 1, "documentary": 1 }, fonts: { "bold-geometric": 1 }, layouts: { "community-cards": 1 }, styles: { "nordic-clean": 1 } },
  cultural: { images: { "pattern-rich": 2, "ceremonial": 1 }, fonts: { "calligraphic": 1 }, layouts: { "golden-ratio": 1 }, styles: { "jewel-deep": 1 } },
  decolonial: { images: { "documentary": 2, "community-portrait": 1 }, fonts: { "humanist-warmth": 2 }, layouts: { "editorial-columns": 1 }, styles: { "earth-warm": 1 } },
  feminist: { images: { "documentary": 2, "community-portrait": 2 }, fonts: { "accessible-modern": 2 }, layouts: { "generous-breathing": 1 }, styles: { "warm-neutral": 1 } },
  futurist: { images: { "speculative": 3 }, fonts: { "bold-geometric": 2 }, layouts: { "bold-sections": 2 }, styles: { "jewel-deep": 2 } },
};

// ── Aggregation helper ─────────────────────────────────────────────────────────

function merge<T extends string>(maps: VoteMap<T>[]): VoteMap<T> {
  const result: VoteMap<T> = {};
  for (const map of maps) {
    for (const [k, v] of Object.entries(map)) {
      result[k as T] = ((result[k as T] ?? 0) as number) + (v as number);
    }
  }
  return result;
}

function topN<T extends string>(map: VoteMap<T>, n: number): T[] {
  return (Object.entries(map) as [T, number][])
    .sort(([, a], [, b]) => b - a)
    .slice(0, n)
    .map(([k]) => k);
}

// ── Image recommendation catalogue ────────────────────────────────────────────

const IMAGE_CARDS: Record<ImageToken, { dimension: string; recommendation: string; rationale: string }> = {
  "documentary": {
    dimension: "Photography Style",
    recommendation: "Use candid, documentary-style photography. Prioritise real people in authentic moments — unposed, natural light, honest expression. Avoid stock-photo aesthetics.",
    rationale: "Your workspace content centres on real communities and lived experience, calling for photography that reflects truthfulness over polish.",
  },
  "editorial": {
    dimension: "Photography Style",
    recommendation: "Use purposeful editorial photography — thoughtfully composed, slight staging, medium contrast. Images should carry narrative weight, not just illustrate.",
    rationale: "The intellectual or cultural framing of your project calls for imagery that communicates ideas, not just scenes.",
  },
  "ceremonial": {
    dimension: "Photography Style",
    recommendation: "Feature ceremonial, ritual, and culturally significant imagery. Clothing, gestures, objects, and settings should carry symbolic meaning. Capture the sacred as visual anchor.",
    rationale: "Active cultural frameworks in your workspace emphasise ritual, sacred practice, and symbolic tradition as central to meaning-making.",
  },
  "speculative": {
    dimension: "Photography Style",
    recommendation: "Use speculative and digital-art imagery — bold, futuristic, surreal. Afrofuturist or visionary aesthetics with rich colour treatment and strong contrast.",
    rationale: "Futurist or progressive frameworks in your workspace suggest an imaginative visual register that transcends current reality.",
  },
  "minimal-photo": {
    dimension: "Photography Style",
    recommendation: "Use minimalist photography with generous negative space, natural textures, and muted tones. One strong subject per frame. Avoid busyness.",
    rationale: "Contemplative or meditative frameworks in your workspace call for imagery that breathes and invites stillness.",
  },
  "pattern-rich": {
    dimension: "Illustration Approach",
    recommendation: "Incorporate pattern-based illustration and decorative motifs drawn from your cultural context. Geometric, tessellated, or organic patterns as both background texture and foreground element.",
    rationale: "Cultural frameworks in your workspace draw on rich visual traditions where pattern carries meaning, identity, and belonging.",
  },
  "land-based": {
    dimension: "Subject Matter",
    recommendation: "Feature land, landscape, and ecological environments prominently. Natural forms — water, soil, sky, plants — as both context and protagonist. Horizon lines and wide shots.",
    rationale: "Ecological or land-based frameworks in your workspace centre relationship to place and environment as foundational.",
  },
  "community-portrait": {
    dimension: "Subject Matter",
    recommendation: "Lead with people-centred photography: groups, collaborative work, intergenerational gatherings. Subjects should be named and dignified, never anonymous or passive.",
    rationale: "Communal and relational frameworks in your workspace place people-in-relationship at the centre of the story.",
  },
  "product-clean": {
    dimension: "Subject Matter",
    recommendation: "Use clean, purpose-driven product and process imagery. White or neutral backgrounds. Demonstrate the work, the tool, or the outcome — clarity over atmosphere.",
    rationale: "Business and entrepreneurial signals in your workspace call for imagery that communicates capability and results.",
  },
  "archival": {
    dimension: "Image Treatment",
    recommendation: "Draw on archival and historical image styles: film grain, warm or sepia toning, aged paper textures. Reference the past as a source of legitimacy and depth.",
    rationale: "Historical or oral-tradition frameworks in your workspace ground authority in lineage and inherited knowledge.",
  },
};

// ── Font recommendation catalogue ──────────────────────────────────────────────

const FONT_CARDS: Record<FontToken, { dimension: string; recommendation: string; rationale: string }> = {
  "humanist-warmth": {
    dimension: "Heading Typeface",
    recommendation: "Nunito (Google Fonts) or Work Sans for headings. Both are humanist, warm, and approachable without sacrificing clarity. Use Bold (700) for primary headings, Medium (500) for subheads.",
    rationale: "Communal and relational frameworks call for type that feels welcoming and human — not corporate or cold.",
  },
  "bold-geometric": {
    dimension: "Heading Typeface",
    recommendation: "Space Grotesk or Outfit (Google Fonts) for headings. Bold geometric sans with distinctive character. Use ExtraBold (800) for hero headings, Regular (400) for subheads at larger sizes.",
    rationale: "Futurist, growth, or progressive frameworks call for typography with energy and forward momentum.",
  },
  "editorial-serif": {
    dimension: "Heading Typeface",
    recommendation: "Playfair Display or DM Serif Display (Google Fonts) for headings. High-contrast editorial serif with elegance. Use Regular (400) at large sizes — let the contrast do the weight work.",
    rationale: "Intellectual or cultural frameworks call for typography with gravitas, heritage, and editorial authority.",
  },
  "minimal-sans": {
    dimension: "Heading Typeface",
    recommendation: "Inter or Montserrat (Google Fonts) for headings. Ultra-clean, neutral geometric sans. Use SemiBold (600) for headings, Regular (400) for subheads. Let whitespace carry the weight.",
    rationale: "Minimalist or contemplative frameworks call for type that recedes — allowing content and space to speak.",
  },
  "expressive-serif": {
    dimension: "Heading Typeface",
    recommendation: "Cormorant Garamond or Libre Baskerville (Google Fonts) for headings. Refined, expressive serif with literary quality. Use Light (300) at large display sizes for maximum elegance.",
    rationale: "Spiritual, philosophical, or poetic frameworks call for type with refinement, sensitivity, and depth of character.",
  },
  "strong-display": {
    dimension: "Heading Typeface",
    recommendation: "Raleway or Josefin Sans (Google Fonts) for headings. Structured, architectural display typefaces. Use Thin (100) or ExtraBold (800) at large sizes — exploit the contrast between extremes.",
    rationale: "Ceremonial or structurally-ordered frameworks call for type with clear geometry and visual strength.",
  },
  "calligraphic": {
    dimension: "Heading Typeface",
    recommendation: "EB Garamond (Google Fonts) or Scheherazade New as display. Calligraphic or historically-rooted letterforms. Pair with generous tracking (+0.02em) and larger-than-expected sizes.",
    rationale: "Oral, sacred, or script-tradition frameworks call for type that honours the hand, the voice, and the written word.",
  },
  "accessible-modern": {
    dimension: "Body Typeface",
    recommendation: "Rubik or Source Sans 3 (Google Fonts) for body text. Optimised for screen readability across devices. Use size 16px minimum, line-height 1.6–1.7, max-width 65ch for reading comfort.",
    rationale: "Pragmatic or inclusive frameworks prioritise access and legibility over aesthetic novelty — content must reach everyone.",
  },
};

// ── Body font pairing catalogue ────────────────────────────────────────────────

const BODY_FONT_BY_DISPLAY: Record<FontToken, { dimension: string; recommendation: string; rationale: string }> = {
  "humanist-warmth": {
    dimension: "Body Typeface",
    recommendation: "Pair with Lato or Open Sans for body text. Size 15–16px, line-height 1.6, weight Regular (400). Paragraph max-width 65 characters.",
    rationale: "Humanist display type pairs best with equally warm, readable body faces that maintain approachability at small sizes.",
  },
  "bold-geometric": {
    dimension: "Body Typeface",
    recommendation: "Pair with Inter or DM Sans for body text. Size 16px, line-height 1.65, weight Regular (400). Inter's optical sizing ensures clarity at all sizes.",
    rationale: "Bold geometric display type needs a neutral, highly legible body face to balance expressiveness with readability.",
  },
  "editorial-serif": {
    dimension: "Body Typeface",
    recommendation: "Pair with Lora or Merriweather for body text. Size 17px, line-height 1.7, weight Regular (400). The serif-to-serif pairing creates editorial continuity.",
    rationale: "Editorial display serifs pair elegantly with warm body serifs that sustain readability across long-form content.",
  },
  "minimal-sans": {
    dimension: "Body Typeface",
    recommendation: "Pair with Inter or Noto Sans for body text. Size 16px, line-height 1.65, weight Regular (400). Consistent optical weight across heading and body.",
    rationale: "Minimal display type is best matched with the same clean system — consistency reinforces the minimalist intent.",
  },
  "expressive-serif": {
    dimension: "Body Typeface",
    recommendation: "Pair with Source Serif 4 or Crimson Pro for body text. Size 17px, line-height 1.75, weight Regular (400). Long-form reading comfort.",
    rationale: "Expressive serif display needs a refined, small-size-optimised serif for body to maintain the literary quality.",
  },
  "strong-display": {
    dimension: "Body Typeface",
    recommendation: "Pair with Source Sans 3 or IBM Plex Sans for body text. Size 15–16px, line-height 1.6. The neutral sans grounds the strong display contrast.",
    rationale: "Strong architectural display type requires a neutral body face to avoid visual competition and ensure readability.",
  },
  "calligraphic": {
    dimension: "Body Typeface",
    recommendation: "Pair with Noto Serif or Palatino Linotype for body text. Size 16–17px, line-height 1.75. Generous line-height honours the script tradition.",
    rationale: "Calligraphic display type calls for a body face with classical proportions that sustains the cultural aesthetic.",
  },
  "accessible-modern": {
    dimension: "Body Typeface",
    recommendation: "Pair with Open Sans or Nunito for body text. Size 16px minimum, line-height 1.65. WCAG AA contrast minimum 4.5:1 on all backgrounds.",
    rationale: "Accessible frameworks require body type optimised for legibility across all users, devices, and contexts.",
  },
};

// ── Layout recommendation catalogue ────────────────────────────────────────────

const LAYOUT_CARDS: Record<LayoutToken, { dimension: string; recommendation: string; rationale: string }> = {
  "community-cards": {
    dimension: "Grid System",
    recommendation: "3-column card grid with 24px gutters and 48px outer margins. Cards use 8px border radius, subtle shadow (0 2px 8px rgba(0,0,0,0.08)). On mobile, stack to single column.",
    rationale: "Community-centred content thrives in card patterns that place each entity — person, project, resource — at equal visual weight.",
  },
  "editorial-columns": {
    dimension: "Grid System",
    recommendation: "Two-column editorial layout: 65% content well, 35% margin/sidebar. Single-column on mobile. Column gutter 40px. Inspired by magazine and long-form reading conventions.",
    rationale: "Intellectual or narrative content benefits from the editorial column tradition — directing the eye and supporting deep reading.",
  },
  "minimal-strict": {
    dimension: "Grid System",
    recommendation: "12-column strict grid with 16px gutters. Max content width 1200px, centred. Section padding 80px top/bottom. Rigorous alignment — every element snaps to the grid.",
    rationale: "Structured or ordered frameworks call for a layout system that communicates discipline, reliability, and intentionality.",
  },
  "organic-asymmetric": {
    dimension: "Grid System",
    recommendation: "Asymmetric organic layout: vary column spans, mix full-bleed and inset sections. No single rigid grid — instead a consistent 8px spacing unit with intentional asymmetry.",
    rationale: "Contemplative or land-based frameworks reject rigid symmetry in favour of natural, breathing arrangements.",
  },
  "golden-ratio": {
    dimension: "Grid System",
    recommendation: "Golden ratio proportional layout (1:1.618). Primary content zone at 61.8% width. Feature sections use the minor column (38.2%) as accent or sidebar. Deeply balanced.",
    rationale: "Cosmological or sacred frameworks often reference the proportions found in nature — the golden ratio grounds this mathematically.",
  },
  "information-dense": {
    dimension: "Grid System",
    recommendation: "Dense information layout: 4-column at desktop, 12px gutters, compact card components. Prioritise data legibility. Tables, lists, and key-value pairs as primary layout patterns.",
    rationale: "Analytical or research-oriented content needs layouts that respect the density of information without overwhelming the reader.",
  },
  "bold-sections": {
    dimension: "Grid System",
    recommendation: "Full-width bold section layout: alternate full-bleed background sections (dark/light), large headline each section, single focused call-to-action. High visual impact scrolling.",
    rationale: "Progressive or activist frameworks call for layout with clear urgency — each section makes its point and moves on.",
  },
  "generous-breathing": {
    dimension: "Grid System",
    recommendation: "Single wide column, max 720px, with 96–128px vertical section padding. Extreme whitespace as a design element. Nothing competes — one thought, one section.",
    rationale: "Contemplative, poetic, or spiritual frameworks call for space to settle between ideas — the layout itself slows the reader.",
  },
};

const SPACING_CARDS: Record<LayoutToken, { dimension: string; recommendation: string; rationale: string } | null> = {
  "community-cards": {
    dimension: "Spacing Scale",
    recommendation: "Base unit 8px. Scale: 8, 16, 24, 32, 48, 64px. Card internal padding 20px. Component gaps 24px. Section gaps 64px.",
    rationale: "Card-based layouts need a consistent 8px grid so every component aligns and scales predictably.",
  },
  "editorial-columns": {
    dimension: "Spacing Scale",
    recommendation: "Base unit 8px. Generous paragraph spacing: 1.5em between paragraphs. Section gaps 80px. Pull-quote margins 40px left/right.",
    rationale: "Editorial reading rhythm is set by spacing — the eye needs room to finish a thought before the next begins.",
  },
  "minimal-strict": {
    dimension: "Spacing Scale",
    recommendation: "Base unit 4px. Scale: 4, 8, 12, 16, 24, 40, 64, 96px. Consistent application — no custom values outside the scale.",
    rationale: "Strict grid systems require equally strict spacing scales. Every value must be a deliberate multiple of the base unit.",
  },
  "organic-asymmetric": { dimension: "Spacing Scale", recommendation: "Base unit 8px. Intentional variety: mix tight (16px) and generous (80px) spacing. Avoid uniformity — let rhythm breathe unevenly.", rationale: "Organic layouts embrace deliberate irregularity in spacing as part of their character." },
  "golden-ratio": { dimension: "Spacing Scale", recommendation: "Spacing scale based on golden ratio: 8, 13, 21, 34, 55, 89px. Fibonacci-derived values create natural visual harmony.", rationale: "The golden ratio extends naturally into a Fibonacci spacing scale — mathematical harmony throughout the layout." },
  "information-dense": { dimension: "Spacing Scale", recommendation: "Tight base unit 4px. Scale: 4, 8, 12, 16, 24, 32px. Compact vertical rhythm: 1.4 line-height, 8px paragraph gap.", rationale: "Dense information layouts require tight spacing to maximise data per viewport without feeling cluttered." },
  "bold-sections": { dimension: "Spacing Scale", recommendation: "Generous section padding: 120px top/bottom. Headline margin-bottom: 32px. CTA margin-top: 40px. Breathe between the bold statements.", rationale: "Bold section layouts need generous vertical breathing room to give each strong statement its authority." },
  "generous-breathing": { dimension: "Spacing Scale", recommendation: "Base unit 16px. Scale: 16, 32, 64, 96, 128px. Paragraph spacing 2em. Whitespace is not empty — it is the design.", rationale: "Contemplative layouts treat space as content. Generous spacing is intentional and communicates calm." },
};

// ── Style recommendation catalogue ─────────────────────────────────────────────

type PaletteRec = { dimension: string; recommendation: string; rationale: string };

const PALETTE_CARDS: Record<StyleToken, PaletteRec> = {
  "earth-warm": {
    dimension: "Primary Colour Palette",
    recommendation: "Warm earth palette: #5C3D2E (dark brown), #D4823A (amber), #3D5A3E (forest green), #F5EDD6 (warm cream). Use the cream as background, brown for text, amber as primary accent, green as secondary.",
    rationale: "Communal, land-based, or African cultural frameworks call for colours rooted in soil, bark, leaf, and sky.",
  },
  "jewel-deep": {
    dimension: "Primary Colour Palette",
    recommendation: "Deep jewel palette: #2D1B4E (deep purple), #1B4E3C (deep teal), #C0960C (gold), #F5F0E8 (ivory). Purple and teal as primary brand colours, gold as ceremonial accent.",
    rationale: "Ceremonial, sacred, or ancient cultural frameworks call for colours with depth, richness, and royal authority.",
  },
  "tropical-vibrant": {
    dimension: "Primary Colour Palette",
    recommendation: "Vibrant tropical palette: #E84855 (coral red), #3BB273 (emerald), #F5A623 (sun orange), #1C1C2E (deep navy). Bold, warm, and energetic — temper with generous white space.",
    rationale: "Latin American or Caribbean cultural frameworks draw on the vivid colour traditions of their visual culture.",
  },
  "cool-minimal": {
    dimension: "Primary Colour Palette",
    recommendation: "Cool minimal palette: #F8F9FA (off-white), #212529 (near-black), #6C757D (mid grey), single accent #3D7EAA (steel blue). Four colours only — let form and space carry the design.",
    rationale: "Contemplative, existentialist, or minimalist frameworks resist ornament — the palette recedes so content leads.",
  },
  "warm-neutral": {
    dimension: "Primary Colour Palette",
    recommendation: "Warm neutral palette: #FAF7F2 (bone), #2C2C2C (charcoal), #C4A882 (warm tan), #7D9B76 (sage). Organic, timeless, and quietly sophisticated.",
    rationale: "Philosophical or ecological frameworks call for tones that feel unhurried, grown rather than manufactured.",
  },
  "bold-contrast": {
    dimension: "Primary Colour Palette",
    recommendation: "High-contrast palette: #0A0A0A (black), #FFFFFF (white), #E63946 (signal red) as primary accent. Three colours. Maximum contrast. No decoration — pure signal.",
    rationale: "Critical theory, activist, or futurist frameworks use visual contrast as an act of clarity and urgency.",
  },
  "teal-gold": {
    dimension: "Primary Colour Palette",
    recommendation: "Teal and gold palette: #0A7E8C (deep teal), #D4AF37 (antique gold), #F5F0E8 (cream), #1C2C2C (dark charcoal). Teal is primary, gold is ceremonial accent.",
    rationale: "Islamic, Ottoman, or Persian aesthetic traditions draw on the teal-gold pairing as a hallmark of refinement.",
  },
  "saffron-natural": {
    dimension: "Primary Colour Palette",
    recommendation: "Saffron and natural palette: #FF9933 (saffron), #138808 (deep green), #FAFAF0 (light ivory), #5B3427 (dark brown). Rooted in South Asian and spiritual visual traditions.",
    rationale: "Vedic, Ayurvedic, or dharmic frameworks draw on saffron, green, and earth tones as their primary visual language.",
  },
  "ochre-earth": {
    dimension: "Primary Colour Palette",
    recommendation: "Ochre earth palette: #CC6600 (terracotta), #8B6914 (dark ochre), #2F4538 (deep bush green), #F5ECD7 (sand). Raw, grounded, timeless — straight from the landscape.",
    rationale: "Aboriginal, Indigenous Australian, or land-first frameworks draw directly on the palette of Country — ochre, sand, green, sky.",
  },
  "nordic-clean": {
    dimension: "Primary Colour Palette",
    recommendation: "Nordic clean palette: #FFFFFF (white), #1A2332 (dark navy), #4A90D9 (Nordic blue), #E8EDF2 (light grey). Clean, functional, and trustworthy.",
    rationale: "Nordic, pragmatic, or growth-mindset frameworks value clarity and function — the palette communicates competence.",
  },
};

const RADIUS_CARDS: Record<StyleToken, PaletteRec> = {
  "earth-warm": { dimension: "Border Radius", recommendation: "Rounded: 8px for cards, 6px for buttons, 4px for inputs, 20px for tags/badges. Soft but not circular — grounded.", rationale: "Warm, communal aesthetics use gentle rounding that feels approachable without becoming playful." },
  "jewel-deep": { dimension: "Border Radius", recommendation: "Minimal radius: 2–4px for cards, 3px for buttons, 2px for inputs. Near-square corners evoke historical craft and ceremonial artefacts.", rationale: "Ceremonial aesthetics draw on the geometry of craft objects — coins, tiles, jewellery — which are angular, not soft." },
  "tropical-vibrant": { dimension: "Border Radius", recommendation: "Generous radius: 12px for cards, 8px for buttons, 24px for tags. Friendly, energetic, and tactile.", rationale: "Vibrant tropical aesthetics match their energy with soft, generous curves that feel inviting." },
  "cool-minimal": { dimension: "Border Radius", recommendation: "Zero radius: 0px everywhere. Sharp corners. Let whitespace soften — not border radius.", rationale: "Minimalist aesthetics resist decoration in all forms — sharp edges are honest about the geometry of the screen." },
  "warm-neutral": { dimension: "Border Radius", recommendation: "Gentle radius: 6px for cards, 4px for buttons, 16px for tags. Subtle — present but not prominent.", rationale: "Warm neutral aesthetics are quiet — the radius is barely noticed, which is precisely the point." },
  "bold-contrast": { dimension: "Border Radius", recommendation: "Zero radius: 0px everywhere. Hard edges reinforce the directness and urgency of the visual message.", rationale: "High-contrast activist aesthetics use graphic, hard-edged geometry — no softening." },
  "teal-gold": { dimension: "Border Radius", recommendation: "Moderate radius: 6px for cards, 4px for buttons. Slightly architectural — not soft, not sharp.", rationale: "Islamic geometric tradition balances precision and elegance — the radius reflects measured refinement." },
  "saffron-natural": { dimension: "Border Radius", recommendation: "Rounded: 8–10px for cards, 6px for buttons, 20px for tags. Warm and welcoming, consistent with the palette.", rationale: "South Asian visual traditions favour rounded forms that feel joyful and alive." },
  "ochre-earth": { dimension: "Border Radius", recommendation: "Organic radius: 10–16px for cards, 8px for buttons. Slightly imperfect — as if hand-made.", rationale: "Land-based aesthetics embrace organic imprecision — the radius mimics the non-mechanical forms of nature and craft." },
  "nordic-clean": { dimension: "Border Radius", recommendation: "Functional radius: 4px for cards, 4px for buttons, 4px for inputs. Consistent, clean, deliberate.", rationale: "Nordic functional design applies radius consistently at a single small value — order through uniformity." },
};

// ── Shadow catalogue ────────────────────────────────────────────────────────────

const SHADOW_CARDS: Record<StyleToken, PaletteRec> = {
  "earth-warm": { dimension: "Shadow & Elevation", recommendation: "Soft, warm shadow: `box-shadow: 0 2px 8px rgba(92, 61, 46, 0.12)`. On hover: `0 6px 20px rgba(92, 61, 46, 0.18)`. Coloured shadow using your dark brown.", rationale: "Warm palette benefits from coloured shadows that extend the palette into depth and elevation." },
  "jewel-deep": { dimension: "Shadow & Elevation", recommendation: "Deep, richly-coloured shadow: `box-shadow: 0 4px 16px rgba(45, 27, 78, 0.24)`. No shadow on flat cards — use border instead: `border: 1px solid rgba(192, 150, 12, 0.3)`.", rationale: "Ceremonial aesthetics use border and shadow to communicate material quality — like the edge of a coin or tile." },
  "tropical-vibrant": { dimension: "Shadow & Elevation", recommendation: "Bold, coloured shadow: `box-shadow: 4px 4px 0px #0A0A0A`. Hard offset shadow — graphic and tactile. No blur radius.", rationale: "Vibrant tropical aesthetics borrow from graphic design and folk art — the hard-offset shadow is bold and dimensional." },
  "cool-minimal": { dimension: "Shadow & Elevation", recommendation: "No shadows. Elevation through whitespace and border: `border: 1px solid #E9ECEF`. If shadow is needed: `0 1px 3px rgba(0,0,0,0.06)` only.", rationale: "Minimalist aesthetics reject decoration — shadow is the lightest possible signal, or absent entirely." },
  "warm-neutral": { dimension: "Shadow & Elevation", recommendation: "Subtle warm shadow: `box-shadow: 0 2px 12px rgba(44, 44, 44, 0.08)`. Almost imperceptible — suggests lift without drama.", rationale: "Warm neutral aesthetics are understated — shadow is felt more than seen." },
  "bold-contrast": { dimension: "Shadow & Elevation", recommendation: "Hard, flat shadow: `box-shadow: 3px 3px 0px #0A0A0A`. Black offset shadow, no blur. Graphic and intentional.", rationale: "High-contrast aesthetics use shadow as a bold graphic device — not atmospheric softness." },
  "teal-gold": { dimension: "Shadow & Elevation", recommendation: "Coloured shadow using teal: `box-shadow: 0 4px 14px rgba(10, 126, 140, 0.2)`. Gold border accent on elevated cards: `border: 1px solid rgba(212, 175, 55, 0.4)`.", rationale: "Teal-gold palettes extend their colour into shadow and border — the palette is consistent across all material properties." },
  "saffron-natural": { dimension: "Shadow & Elevation", recommendation: "Warm saffron shadow: `box-shadow: 0 3px 12px rgba(255, 153, 51, 0.16)`. Soft, glowing — evokes warmth and light.", rationale: "Saffron-based palettes associate with light and warmth — the shadow carries that association into depth." },
  "ochre-earth": { dimension: "Shadow & Elevation", recommendation: "Earthy shadow: `box-shadow: 0 3px 10px rgba(204, 102, 0, 0.14)`. Warm terracotta tint in the shadow. On focus: stronger `0 0 0 3px rgba(204, 102, 0, 0.3)`.", rationale: "Ochre-earth aesthetics extend the land palette into shadow — everything, including depth, comes from the same source." },
  "nordic-clean": { dimension: "Shadow & Elevation", recommendation: "Functional shadow: `box-shadow: 0 1px 4px rgba(26, 35, 50, 0.1)`. Small, precise, consistent. On hover: `0 4px 12px rgba(26, 35, 50, 0.15)`.", rationale: "Nordic functional design uses shadow precisely and consistently — every elevation level has one defined shadow value." },
};

// ── Main engine function ───────────────────────────────────────────────────────

export function generateDesignCards(
  cardType: "images" | "fonts" | "layouts" | "styles",
  params: {
    activeFrameworkIds: string[];
    ecosystemScores: Record<string, number>;
    insightCards: { lens: string; finding: string; action: string }[];
    fullText: string;
    notes: string;
    location: { display?: string } | null;
  }
): DesignCard[] {
  const { activeFrameworkIds, ecosystemScores, insightCards, fullText, notes, location } = params;
  const textLower = (fullText + " " + notes).toLowerCase();

  // ── 1. Collect framework votes ─────────────────────────────────────────────
  const fwImageVotes: VoteMap<ImageToken>[] = [];
  const fwFontVotes: VoteMap<FontToken>[] = [];
  const fwLayoutVotes: VoteMap<LayoutToken>[] = [];
  const fwStyleVotes: VoteMap<StyleToken>[] = [];

  for (const id of activeFrameworkIds) {
    const profile = FRAMEWORK_VOTES[id];
    if (!profile) continue;
    if (profile.images) fwImageVotes.push(profile.images);
    if (profile.fonts) fwFontVotes.push(profile.fonts);
    if (profile.layouts) fwLayoutVotes.push(profile.layouts);
    if (profile.styles) fwStyleVotes.push(profile.styles);
  }

  // ── 2. Ecosystem score votes ───────────────────────────────────────────────
  const ecoV = ecoscoreVotes(ecosystemScores);
  fwImageVotes.push(ecoV.images);
  fwFontVotes.push(ecoV.fonts);
  fwLayoutVotes.push(ecoV.layouts);
  fwStyleVotes.push(ecoV.styles);

  // ── 3. Content keyword votes ───────────────────────────────────────────────
  for (const rule of KEYWORD_VOTES) {
    if (rule.terms.some((t) => textLower.includes(t))) {
      if (rule.images) fwImageVotes.push(rule.images);
      if (rule.fonts) fwFontVotes.push(rule.fonts);
      if (rule.layouts) fwLayoutVotes.push(rule.layouts);
      if (rule.styles) fwStyleVotes.push(rule.styles);
    }
  }

  // ── 4. Insight lens votes ──────────────────────────────────────────────────
  for (const card of insightCards.slice(0, 8)) {
    const lensLower = card.lens.toLowerCase();
    for (const [lens, votes] of Object.entries(LENS_VOTES)) {
      if (lensLower.includes(lens)) {
        if (votes.images) fwImageVotes.push(votes.images);
        if (votes.fonts) fwFontVotes.push(votes.fonts);
        if (votes.layouts) fwLayoutVotes.push(votes.layouts);
        if (votes.styles) fwStyleVotes.push(votes.styles);
      }
    }
  }

  // ── 5. Aggregate votes ────────────────────────────────────────────────────
  const imageVotes = merge(fwImageVotes);
  const fontVotes = merge(fwFontVotes);
  const layoutVotes = merge(fwLayoutVotes);
  const styleVotes = merge(fwStyleVotes);

  // ── 6. Build signal list for rationale ────────────────────────────────────
  const signals: string[] = [];
  if (activeFrameworkIds.length) {
    signals.push(`Active frameworks: ${activeFrameworkIds.slice(0, 4).join(", ")}`);
  }
  const scoreEntries = Object.entries(ecosystemScores).filter(([, v]) => v >= 2);
  if (scoreEntries.length) {
    signals.push(`Ecosystem: ${scoreEntries.map(([k, v]) => `${k} ${v}/4`).join(", ")}`);
  }
  if (insightCards.length) {
    const lenses = [...new Set(insightCards.slice(0, 4).map((c) => c.lens))];
    signals.push(`Synthesis lenses: ${lenses.join(", ")}`);
  }
  if (location?.display) {
    signals.push(`Location: ${location.display}`);
  }
  const matchedKeywords = KEYWORD_VOTES
    .filter((r) => r.terms.some((t) => textLower.includes(t)))
    .map((r) => r.terms[0]);
  if (matchedKeywords.length) {
    signals.push(`Content keywords: ${matchedKeywords.slice(0, 4).join(", ")}`);
  }

  const topSignals = signals.length ? signals : ["Workspace content analysis"];

  // ── 7. Generate cards per type ────────────────────────────────────────────
  if (cardType === "images") {
    const top = topN(imageVotes, 4);
    // Always add at least 4 defaults if not enough votes
    const defaults: ImageToken[] = ["community-portrait", "documentary", "editorial", "minimal-photo"];
    const tokens = [...new Set([...top, ...defaults])].slice(0, 5) as ImageToken[];
    return tokens.map((tok, i) => {
      const cat = IMAGE_CARDS[tok];
      if (!cat) return null;
      return {
        id: `img-${tok}-${i}`,
        dimension: cat.dimension,
        recommendation: cat.recommendation,
        rationale: cat.rationale,
        signals: topSignals,
      };
    }).filter(Boolean) as DesignCard[];
  }

  if (cardType === "fonts") {
    const topDisplay = topN(fontVotes, 1)[0] as FontToken ?? "humanist-warmth";
    const displayCard = FONT_CARDS[topDisplay];
    const bodyCard = BODY_FONT_BY_DISPLAY[topDisplay];
    const scaleCard: DesignCard = {
      id: "font-scale",
      dimension: "Typographic Scale",
      recommendation: "Scale: 12, 14, 16 (base), 20, 24, 32, 48, 64px. Use 1.25 ratio (Major Third) or 1.333 (Perfect Fourth). Only 3 sizes visible on any one screen.",
      rationale: "A constrained typographic scale creates visual harmony and prevents arbitrary size decisions.",
      signals: topSignals,
    };
    const spacingCard: DesignCard = {
      id: "font-spacing",
      dimension: "Letter-Spacing & Weight",
      recommendation: "Headings: tracking -0.02em at large sizes, 0em at medium. Body: 0em tracking always. Never track body text positively. Bold = 700 for headings, 400 for body.",
      rationale: "Tight tracking at large sizes creates typographic authority; open tracking on body text hurts readability.",
      signals: topSignals,
    };
    return [
      { id: `font-display-${topDisplay}`, ...displayCard, signals: topSignals },
      { id: `font-body-${topDisplay}`, ...bodyCard, signals: topSignals },
      scaleCard,
      spacingCard,
    ];
  }

  if (cardType === "layouts") {
    const topLayout = topN(layoutVotes, 1)[0] as LayoutToken ?? "community-cards";
    const gridCard = LAYOUT_CARDS[topLayout];
    const spacingCard = SPACING_CARDS[topLayout];
    const hierarchyCard: DesignCard = {
      id: "layout-hierarchy",
      dimension: "Visual Hierarchy",
      recommendation: "Three levels only: Primary (hero/title, largest), Secondary (section/card heads, medium), Tertiary (body/caption, smallest). Never more than 3 sizes in one section.",
      rationale: "Clear hierarchy guides the eye without the user noticing. More than three levels creates visual noise.",
      signals: topSignals,
    };
    const mobileCard: DesignCard = {
      id: "layout-mobile",
      dimension: "Responsive Priority",
      recommendation: "Design for 390px (iPhone 14 Pro) first. Single column. 16px side padding. Touch targets minimum 44×44px. Stack horizontal elements vertically. Test at 320px.",
      rationale: "Mobile-first ensures the most constrained context defines the core experience — everything else is enhancement.",
      signals: topSignals,
    };
    const cards: DesignCard[] = [
      { id: `layout-grid-${topLayout}`, ...gridCard, signals: topSignals },
    ];
    if (spacingCard) cards.push({ id: `layout-spacing-${topLayout}`, ...spacingCard, signals: topSignals });
    cards.push(hierarchyCard, mobileCard);
    return cards;
  }

  if (cardType === "styles") {
    const topStyle = topN(styleVotes, 1)[0] as StyleToken ?? "earth-warm";
    return [
      { id: `style-palette-${topStyle}`, ...PALETTE_CARDS[topStyle], signals: topSignals },
      { id: `style-radius-${topStyle}`, ...RADIUS_CARDS[topStyle], signals: topSignals },
      { id: `style-shadow-${topStyle}`, ...SHADOW_CARDS[topStyle], signals: topSignals },
      {
        id: "style-icons",
        dimension: "Icon Style",
        recommendation: "Use Lucide or Phosphor Icons (consistent line weight). 20×20px at body, 24×24px at headings, 16×16px inline. Stroke width 1.5px. Never mix filled and outlined icons.",
        rationale: "Icon consistency is invisible when correct — but immediately obvious when broken. One family, one weight.",
        signals: topSignals,
      },
    ];
  }

  return [];
}
