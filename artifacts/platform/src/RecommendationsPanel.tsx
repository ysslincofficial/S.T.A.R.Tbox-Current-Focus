import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { ChevronDown, ChevronRight, X, Check, MapPin, AlertCircle, Zap, Link, ExternalLink } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import { apiFetch } from "./lib/api-auth.js";
import type { InventorySortMode, InsightCard, IngestedFile } from "./WorkspaceContext";

function InsightCardView({ card }: { card: InsightCard }) {
  const [expanded, setExpanded] = useState(true);
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 flex-1 text-left"
        >
          {expanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <span className="text-xs font-semibold text-gray-800 leading-snug">{card.title}</span>
        </button>
        <span className="ml-2 px-1.5 py-0.5 text-[9px] font-medium bg-[#f0f8e8] text-[#4a8a10] rounded shrink-0 truncate max-w-[90px]">
          {card.lens}
        </span>
      </div>
      {expanded && (
        <div className="border-t border-gray-100 px-3 pb-3 pt-2 space-y-2">
          <div>
            <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">Finding</p>
            <p className="text-[11px] text-gray-600 leading-relaxed">{card.finding}</p>
          </div>
          <div>
            <p className="text-[9px] font-semibold text-[#6aaa1e] uppercase tracking-wider mb-0.5">Action</p>
            <p className="text-[11px] text-gray-700 leading-relaxed font-medium">{card.action}</p>
          </div>
          <div>
            <p className="text-[9px] font-semibold text-amber-500 uppercase tracking-wider mb-0.5">Tension</p>
            <p className="text-[11px] text-gray-500 leading-relaxed italic">{card.tension}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function GenerateInsightsBody() {
  const {
    fullText, insightCards,
    synthesisLoading, synthesisError, synthesisStream,
  } = useWorkspace();

  const hasContent = !!fullText.trim();

  return (
    <div className="space-y-2">
      {!hasContent && !synthesisLoading && (
        <p className="text-[11px] text-gray-400 italic leading-relaxed">
          Add files or notes in the Brainstorm panel, then press Submit to generate insights.
        </p>
      )}
      {hasContent && !synthesisLoading && insightCards.length === 0 && !synthesisError && (
        <p className="text-[11px] text-gray-400 italic leading-relaxed">
          Press <span className="font-semibold text-[#4a8a10]">Submit</span> in the workspace header to run AI synthesis.
        </p>
      )}

      {synthesisError && (
        <div className="flex items-start gap-1.5 p-2 bg-red-50 rounded-md">
          <AlertCircle size={12} className="text-red-400 shrink-0 mt-0.5" />
          <p className="text-[11px] text-red-600 leading-relaxed">{synthesisError}</p>
        </div>
      )}

      {synthesisLoading && (
        <div className="p-2 bg-gray-50 rounded-md">
          <div className="flex items-center gap-1.5 mb-1">
            <Zap size={10} className="text-[#8dc63f] animate-pulse" />
            <p className="text-[10px] font-medium text-gray-500">Synthesising…</p>
          </div>
          {synthesisStream && (
            <p className="text-[10px] text-gray-400 font-mono leading-relaxed line-clamp-3">{synthesisStream}</p>
          )}
        </div>
      )}

      {insightCards.length > 0 && (
        <div>
          <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
            {insightCards.length} Insight{insightCards.length !== 1 ? "s" : ""}
          </p>
          {insightCards.map((card) => (
            <InsightCardView key={card.id} card={card} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Algorithmic Matched Resources engine ───────────────────────────────────────

const STOPWORDS = new Set([
  "a","an","the","and","or","but","in","on","at","to","for","of","with","by",
  "from","as","is","are","was","were","be","been","being","have","has","had",
  "do","does","did","will","would","could","should","may","might","shall","can",
  "not","no","nor","so","yet","both","either","neither","that","this","these",
  "those","it","its","my","your","his","her","our","their","we","you","he","she",
  "they","i","me","him","us","them","what","which","who","when","where","why",
  "how","all","each","every","few","more","most","other","some","such","than",
  "then","here","there","also","just","about","above","after","before","between",
  "into","through","during","over","under","again","further","while","although",
  "because","since","until","if","though","any","same","up","out","off","down",
  "very","only","own","too","been","its","was","are","said","they","were","would",
  "their","been","have","will","one","two","three","four","five","first","last",
  "new","old","good","great","many","much","even","well","also","back","still",
  "way","make","made","like","look","use","used","using","know","take","come",
  "get","see","need","want","help","work","go","going","done","set","put","show",
]);

function extractKeywords(text: string, topN = 25): Array<{ word: string; count: number }> {
  const words = text.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w));
  const counts: Record<string, number> = {};
  for (const w of words) counts[w] = (counts[w] || 0) + 1;
  return Object.entries(counts)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, topN);
}

function scoreItem(item: IngestedFile, keywords: Array<{ word: string; count: number }>): number {
  if (!item.content) return 0;
  const content = item.content.toLowerCase();
  const name = item.name.toLowerCase();
  let score = 0;
  for (const { word, count } of keywords) {
    const inContent = (content.match(new RegExp(word, "g")) || []).length;
    const inName = (name.match(new RegExp(word, "g")) || []).length * 3;
    score += (inContent + inName) * Math.log(count + 1);
  }
  return Math.round(score);
}

function getBestSnippet(content: string, keywords: string[]): string {
  const sentences = content.split(/(?<=[.!\n])/).map((s) => s.trim()).filter((s) => s.length > 30);
  let best = ""; let bestScore = 0;
  for (const sentence of sentences.slice(0, 60)) {
    const lc = sentence.toLowerCase();
    const score = keywords.filter((k) => lc.includes(k)).length;
    if (score > bestScore) { bestScore = score; best = sentence; }
  }
  const snippet = best || content.slice(0, 180);
  return snippet.length > 180 ? snippet.slice(0, 177) + "…" : snippet;
}

const THEME_ACTIONS: Array<{ keywords: string[]; action: string }> = [
  { keywords: ["fund","funding","grant","investment","capital","finance","loan","investor"], action: "Review funding sources from your connected integrations and identify matching eligibility criteria." },
  { keywords: ["market","customer","demand","consumer","buyer","audience","segment","sales"], action: "Cross-reference market data from your integrations with your brainstorm content to validate assumptions." },
  { keywords: ["community","partner","network","collaboration","stakeholder","alliance","coalition"], action: "Use connected sources to identify community partners and potential collaborators." },
  { keywords: ["impact","social","environment","sustainability","change","development","wellbeing"], action: "Map impact metrics from your integration sources against your stated goals." },
  { keywords: ["strategy","plan","roadmap","goal","objective","vision","mission","direction"], action: "Align strategic content from your integrations with your core brainstorm direction." },
  { keywords: ["technology","digital","platform","software","data","system","tool","innovation"], action: "Evaluate technology resources from your connected integrations for fit with your approach." },
  { keywords: ["training","learn","skill","capacity","education","knowledge","course","programme"], action: "Source learning and capacity-building materials from your connected integrations." },
  { keywords: ["policy","regulation","government","law","compliance","legal","governance","standard"], action: "Review regulatory and policy content from integrations to identify compliance requirements." },
  { keywords: ["health","wellbeing","mental","physical","care","support","clinic","medical"], action: "Connect health and wellbeing resources from your integrations to your community focus." },
  { keywords: ["youth","young","student","graduate","intern","future","generation","next"], action: "Identify youth-facing programmes and resources from your connected integrations." },
];

function deriveActions(keywords: Array<{ word: string; count: number }>): string[] {
  const words = keywords.map((k) => k.word);
  const matched = new Set<string>();
  const actions: string[] = [];
  for (const theme of THEME_ACTIONS) {
    const hits = theme.keywords.filter((k) => words.some((w) => w.includes(k) || k.includes(w)));
    if (hits.length >= 1 && !matched.has(theme.action)) {
      matched.add(theme.action);
      actions.push(theme.action);
      if (actions.length >= 4) break;
    }
  }
  return actions;
}

// ── Resource item type (mirrors backend) ───────────────────────────────────────
interface ResourceItem {
  id: string;
  title: string;
  url: string;
  type: "book" | "audio" | "video" | "image" | "article" | "resource";
  description: string;
  creator?: string;
  thumbnail?: string;
}

interface ConnSearchState {
  connId: string;
  label: string;
  siteType: string;
  status: "idle" | "loading" | "done" | "error" | "unsupported";
  items: ResourceItem[];
  query: string;
}

const TYPE_STYLE: Record<string, { label: string; color: string }> = {
  book:     { label: "Book",     color: "#6366f1" },
  audio:    { label: "Audio",    color: "#f59e0b" },
  video:    { label: "Video",    color: "#ef4444" },
  image:    { label: "Image",    color: "#8b5cf6" },
  article:  { label: "Article",  color: "#0ea5e9" },
  resource: { label: "Resource", color: "#6aaa1e" },
};

const SUPPORTED_DOMAINS = ["archive.org", "wikipedia.org", "gutenberg.org"];

function isSupportedUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace("www.", "");
    return SUPPORTED_DOMAINS.some((d) => host.includes(d));
  } catch { return false; }
}

function buildSearchTerms(text: string): string[] {
  const keywords = extractKeywords(text, 12);
  return keywords.slice(0, 6).map((k) => k.word);
}

function MatchedResourcesBody() {
  const { brainstormText, integrationConnections, addToInventory } = useWorkspace();

  const [connStates, setConnStates] = useState<ConnSearchState[]>([]);
  const searchedRef = useRef<string>("");

  // URL connections only
  const urlConns = integrationConnections.filter(
    (c) => c.type === "hyperlink" && c.url
  );

  const searchKey = `${brainstormText.slice(0, 200)}|${urlConns.map((c) => c.id).join(",")}`;

  useEffect(() => {
    if (!brainstormText.trim() || urlConns.length === 0) return;
    if (searchedRef.current === searchKey) return;
    searchedRef.current = searchKey;

    const terms = buildSearchTerms(brainstormText);
    if (terms.length === 0) return;

    // Initialise states
    const initial: ConnSearchState[] = urlConns.map((conn) => ({
      connId: conn.id,
      label: conn.label,
      siteType: "detecting",
      status: isSupportedUrl(conn.url!) ? "loading" : "unsupported",
      items: [],
      query: terms.join(" "),
    }));
    setConnStates(initial);

    // Fire searches in parallel
    urlConns.forEach((conn) => {
      if (!isSupportedUrl(conn.url!)) return;

      apiFetch("/api/search-resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: conn.url, terms }),
      })
        .then((r) => r.json())
        .then((data: { items: ResourceItem[]; siteType: string; query: string }) => {
          setConnStates((prev) =>
            prev.map((s) =>
              s.connId === conn.id
                ? { ...s, status: "done", items: data.items ?? [], siteType: data.siteType, query: data.query }
                : s
            )
          );
        })
        .catch(() => {
          setConnStates((prev) =>
            prev.map((s) => (s.connId === conn.id ? { ...s, status: "error" } : s))
          );
        });
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchKey]);

  // Save found items to Inventory
  useEffect(() => {
    for (const cs of connStates) {
      if (cs.status !== "done") continue;
      for (const item of cs.items.slice(0, 6)) {
        const content = [item.title, item.creator, item.description, item.url].filter(Boolean).join("\n");
        addToInventory({
          id: `matched-resource-${item.id}`,
          categoryId: "matched",
          name: item.title,
          mimeType: "text/plain",
          size: content.length,
          content,
          dataUrl: null,
          blobUrl: null,
          status: "ready",
          wordCount: content.split(/\s+/).length,
          charCount: content.length,
        });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connStates]);

  // ── Empty states ─────────────────────────────────────────────────────────────
  if (!brainstormText.trim()) {
    return (
      <p className="text-[11px] text-gray-400 leading-relaxed">
        Add files or notes to the Brainstorm panel — this card will search your connected sources for matching books, audio, video, and images.
      </p>
    );
  }

  if (urlConns.length === 0) {
    return (
      <p className="text-[11px] text-gray-400 leading-relaxed">
        Connect a resource library (archive.org, Wikipedia, Project Gutenberg) in the Integrations panel — this card will search it for content matching your project.
      </p>
    );
  }

  const terms = buildSearchTerms(brainstormText);
  const actions = deriveActions(extractKeywords(brainstormText, 25));
  const allItems = connStates.flatMap((cs) => cs.items);
  const loading = connStates.some((cs) => cs.status === "loading");

  return (
    <div className="space-y-4">
      {/* Search query pill */}
      {terms.length > 0 && (
        <div>
          <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Searching for</p>
          <div className="flex flex-wrap gap-1">
            {terms.map((t) => (
              <span key={t} className="px-2 py-0.5 text-[10px] bg-[#f0f8e8] text-[#4a7a10] rounded-full font-medium border border-[#c8e8a0]">
                {t}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Per-connection results */}
      {connStates.map((cs) => (
        <div key={cs.connId}>
          <div className="flex items-center gap-1.5 mb-2">
            <Link size={9} className="text-gray-400 shrink-0" />
            <p className="text-[9px] font-semibold text-gray-500 uppercase tracking-wider truncate flex-1">{cs.label}</p>
            {cs.status === "loading" && (
              <span className="text-[9px] text-gray-300 animate-pulse">Searching…</span>
            )}
            {cs.status === "unsupported" && (
              <span className="text-[9px] text-amber-400 italic">Not yet searchable</span>
            )}
            {cs.status === "error" && (
              <span className="text-[9px] text-red-400">Search failed</span>
            )}
            {cs.status === "done" && (
              <span className="text-[9px] text-gray-300">{cs.items.length} found</span>
            )}
          </div>

          {cs.status === "unsupported" && (
            <p className="text-[10px] text-gray-400 italic pl-3.5">
              Deep search works with archive.org, Wikipedia, and Project Gutenberg. This site's homepage content was used instead.
            </p>
          )}

          {cs.status === "done" && cs.items.length === 0 && (
            <p className="text-[10px] text-gray-400 italic pl-3.5">No items found for these terms.</p>
          )}

          {cs.items.length > 0 && (
            <div className="space-y-2">
              {cs.items.slice(0, 6).map((item) => {
                const ts = TYPE_STYLE[item.type] ?? TYPE_STYLE.resource;
                return (
                  <div key={item.id} className="border border-gray-200 rounded-lg p-2.5 bg-gray-50 space-y-1">
                    <div className="flex items-start gap-2">
                      <span
                        className="shrink-0 text-[8px] font-bold px-1.5 py-0.5 rounded mt-0.5 leading-none"
                        style={{ backgroundColor: ts.color + "18", color: ts.color }}
                      >
                        {ts.label}
                      </span>
                      <p className="text-[11px] font-semibold text-gray-800 leading-snug flex-1 min-w-0">{item.title}</p>
                    </div>

                    {item.creator && (
                      <p className="text-[9px] text-gray-400 leading-snug">{item.creator}</p>
                    )}

                    {item.description && (
                      <p className="text-[10px] text-gray-500 leading-relaxed line-clamp-2">{item.description}</p>
                    )}

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[9px] font-medium text-[#6aaa1e] hover:underline mt-0.5"
                    >
                      <ExternalLink size={9} />
                      Open
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}

      {/* Loading skeleton */}
      {loading && connStates.every((cs) => cs.items.length === 0) && (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="border border-gray-100 rounded-lg p-2.5 bg-gray-50 space-y-1.5 animate-pulse">
              <div className="h-2.5 bg-gray-200 rounded w-3/4" />
              <div className="h-2 bg-gray-100 rounded w-full" />
              <div className="h-2 bg-gray-100 rounded w-2/3" />
            </div>
          ))}
        </div>
      )}

      {/* Suggested actions */}
      {!loading && allItems.length > 0 && actions.length > 0 && (
        <div>
          <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Suggested next steps</p>
          <ol className="space-y-2">
            {actions.map((action, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-[10px] font-bold text-[#6aaa1e] shrink-0 mt-0.5">{i + 1}.</span>
                <p className="text-[11px] text-gray-700 leading-relaxed">{action}</p>
              </li>
            ))}
          </ol>
        </div>
      )}

      {!loading && allItems.length > 0 && (
        <p className="text-[9px] text-gray-300 italic">{allItems.length} item{allItems.length !== 1 ? "s" : ""} saved to Inventory</p>
      )}
    </div>
  );
}

export interface RecommendationOption {
  id: string;
  label: string;
  content: string;
}

export const RECOMMENDATION_OPTIONS: RecommendationOption[] = [
  { id: "matched-resources", label: "Matched Resources",      content: "Algorithmically matches your brainstorm content against connected integrations and surfaces relevant sources and actions." },
  { id: "generate",          label: "Generate Insights",      content: "Analyse your workspace content through cultural frameworks and surface actionable intelligence." },
  { id: "quick-wins",        label: "Quick Wins",             content: "High-impact, low-effort actions you can act on immediately." },
  { id: "strategic",         label: "Strategic Moves",        content: "Longer-horizon decisions that reshape your competitive position." },
  { id: "priority",          label: "Priority Actions",       content: "The most important next steps ranked by impact." },
  { id: "next-steps",        label: "Next Steps",             content: "A clear, sequential list of what happens after this session." },
  { id: "roadmap",           label: "Roadmap Items",          content: "Initiatives to add to your product or strategic roadmap." },
  { id: "launch-plan",       label: "Launch Plan",            content: "A phased plan for bringing your idea, product, or initiative to market." },
  { id: "org-structure",     label: "Organizational Structure", content: "How your information should be sorted and structured — personalized to how you think and work." },
  { id: "geo-support",       label: "Regional Support",       content: "Support organisations and funding sources specific to your location." },
];

// ── Org-structure body — fully algorithmic ─────────────────────────────────────

const SORT_META: Record<string, { label: string; icon: string }> = {
  alpha: { label: "A–Z (Alphabetical)", icon: "🔤" },
  date:  { label: "By Date",            icon: "📅" },
  type:  { label: "By File Type",       icon: "🗂️" },
};

function OrgStructureBody({ description }: { description: string }) {
  const { fullText, setInventorySortMode, inventorySortMode, insightCards, integrationTexts } = useWorkspace();
  const [result, setResult] = useState<{ mode: InventorySortMode; reasoning: string } | null>(null);
  const [applied, setApplied] = useState(false);

  const generate = useCallback(() => {
    // 1. Date/timeline density in content
    const datePatterns = /\b(january|february|march|april|may|june|july|august|september|october|november|december|\b\d{4}\b|q[1-4]\b|phase \d|timeline|schedule|roadmap|deadline|milestone)\b/gi;
    const dateMatches = (fullText.match(datePatterns) || []).length;

    // 2. File-type diversity from inventory integration texts
    const inventoryText = Object.entries(integrationTexts)
      .filter(([key]) => key.startsWith("inventory"))
      .map(([, v]) => v)
      .join("\n");
    const typeMatches = inventoryText.match(/\[(document|image|video|audio|product|file|note|link|other)\]/g) || [];
    const uniqueTypes = new Set(typeMatches.map((t) => t.slice(1, -1))).size;

    // 3. Framework lens diversity
    const lensCount = new Set(insightCards.map((c) => c.lens)).size;

    let mode: InventorySortMode;
    let reasoning: string;

    if (uniqueTypes >= 3) {
      mode = "type";
      reasoning = `Your inventory contains ${uniqueTypes} different file types — grouping by type makes it easier to find what you need at a glance.`;
    } else if (dateMatches >= 4) {
      mode = "date";
      reasoning = `Your workspace references timelines and phases ${dateMatches} times — chronological sorting tracks the natural progression of your work.`;
    } else if (lensCount > 2) {
      mode = "alpha";
      reasoning = `With ${lensCount} analytical frameworks active, alphabetical sorting provides a consistent, neutral reference point across diverse knowledge traditions.`;
    } else {
      mode = "alpha";
      reasoning = "Alphabetical sorting gives quick, predictable access — ideal for a focused collection where you know what you're looking for.";
    }

    setResult({ mode, reasoning });
    setApplied(false);
  }, [fullText, insightCards, integrationTexts]);

  const apply = () => {
    if (!result) return;
    setInventorySortMode(result.mode);
    setApplied(true);
  };

  const reset = () => {
    setInventorySortMode(null);
    setApplied(false);
    setResult(null);
  };

  useEffect(() => {
    if (!fullText.trim()) return;
    generate();
  }, [generate]);

  useEffect(() => {
    if (!result) return;
    apply();
  }, [result]);

  if (!fullText.trim()) {
    return <p className="text-[11px] text-gray-400 leading-relaxed">{description}</p>;
  }

  if (!result) {
    return <p className="text-[11px] text-gray-400 italic leading-relaxed">Analysing structure…</p>;
  }

  return (
    <div className="space-y-3">
      <div className="border border-gray-200 rounded-lg p-3 space-y-3">
        <p className="text-[11px] text-gray-700 leading-relaxed">{result.reasoning}</p>
        <div className="border-t border-gray-100 pt-3 space-y-2">
          <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Recommended structure</p>
          <div className="flex items-center gap-2 p-2 rounded-md bg-gray-50">
            <span className="text-[14px]">{SORT_META[result.mode]?.icon}</span>
            <span className="text-[11px] font-semibold text-gray-800">{SORT_META[result.mode]?.label}</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#f0f8e8] text-[#4a8a10] rounded-md border border-[#c8e89a]">
            <Check size={11} />
            Applied — Inventory is now sorted {SORT_META[result.mode]?.label}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────────

function EmptyPipelineNote({ description }: { description: string }) {
  const { brainstormText } = useWorkspace();
  if (!brainstormText.trim()) {
    return <p className="text-[11px] text-gray-400 leading-relaxed">{description}</p>;
  }
  return (
    <p className="text-[11px] text-gray-400 italic leading-relaxed">
      Press <span className="font-semibold text-[#4a8a10]">Submit</span> and open the Generate Insights card to surface recommendations here.
    </p>
  );
}

// ── Algorithmic recommendation engine (no AI, fires on content change) ────────

const THEME_CLUSTERS: Array<{ theme: string; keys: string[] }> = [
  { theme: "Funding & Finance",       keys: ["fund","grant","investment","capital","finance","loan","investor","revenue","budget"] },
  { theme: "Market & Customers",      keys: ["market","customer","demand","consumer","buyer","audience","segment","sales","growth"] },
  { theme: "Community & Partnership", keys: ["community","partner","network","collaborat","stakeholder","alliance","coalition","trust"] },
  { theme: "Impact & Sustainability", keys: ["impact","social","environment","sustain","development","wellbeing","ecolog","regenerat"] },
  { theme: "Strategy & Direction",    keys: ["strategy","plan","roadmap","goal","objective","vision","mission","framework","model"] },
  { theme: "Technology & Innovation", keys: ["technolog","digital","platform","software","data","system","tool","innovation","automat"] },
  { theme: "Learning & Capacity",     keys: ["training","learn","skill","capacity","education","knowledge","course","programme"] },
  { theme: "Governance & Compliance", keys: ["policy","regulat","government","law","compliance","legal","governance","standard","risk"] },
];

function deriveAlgoRecs(text: string): Array<{ theme: string; action: string; weight: number }> {
  const lower = text.toLowerCase();
  const results: Array<{ theme: string; action: string; weight: number }> = [];
  for (const cluster of THEME_CLUSTERS) {
    const weight = cluster.keys.filter((k) => lower.includes(k)).length;
    if (weight === 0) continue;
    const matched = THEME_ACTIONS.find((ta) =>
      ta.keywords.some((k) => cluster.keys.some((ck) => ck.includes(k) || k.includes(ck)))
    );
    const action = matched?.action
      ?? `Review ${cluster.theme.toLowerCase()} priorities from your workspace content.`;
    results.push({ theme: cluster.theme, action, weight });
  }
  return results.sort((a, b) => b.weight - a.weight);
}

function AlgoCardBody({ optionId }: { optionId: string }) {
  const { brainstormText } = useWorkspace();
  const recs = useMemo(() => deriveAlgoRecs(brainstormText), [brainstormText]);

  const note = (
    <p className="text-[9px] text-[#6aaa1e] italic mb-2 leading-relaxed">
      ⚡ Algorithmic preview — press <span className="font-semibold">Submit</span> for AI-powered insights
    </p>
  );

  if (!brainstormText.trim()) {
    return <p className="text-[11px] text-gray-400 italic leading-relaxed">Add content in Brainstorm — this card will populate immediately.</p>;
  }
  if (recs.length === 0) {
    return <p className="text-[11px] text-gray-400 italic leading-relaxed">Add more specific content — themes and recommendations will appear automatically.</p>;
  }

  if (optionId === "quick-wins" || optionId === "next-steps") {
    return (
      <div className="space-y-1">
        {note}
        <ol className="space-y-1.5">
          {recs.slice(0, 5).map(({ action }, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-[10px] font-bold text-[#6aaa1e] shrink-0 mt-0.5">{i + 1}.</span>
              <p className="text-[11px] text-gray-700 leading-relaxed">{action}</p>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (optionId === "strategic") {
    return (
      <div className="space-y-2">
        {note}
        {recs.slice(0, 5).map(({ theme, action }) => (
          <div key={theme} className="border-l-2 border-gray-200 pl-2.5">
            <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-0.5">{theme}</p>
            <p className="text-[11px] text-gray-700 leading-relaxed">{action}</p>
          </div>
        ))}
      </div>
    );
  }

  if (optionId === "priority") {
    return (
      <div className="space-y-1.5">
        {note}
        {recs.map(({ theme, action }, i) => (
          <div key={theme} className="flex items-start gap-2 p-2 rounded bg-gray-50">
            <span className="text-[10px] font-bold text-gray-400 shrink-0 w-4 text-right mt-0.5">{i + 1}</span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-gray-800 leading-snug">{theme}</p>
              <p className="text-[10px] text-gray-500 leading-snug mt-0.5">{action}</p>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (optionId === "roadmap") {
    return (
      <div className="space-y-2">
        {note}
        {recs.slice(0, 5).map(({ theme, action }) => (
          <div key={theme} className="border border-gray-200 rounded px-2.5 py-2">
            <p className="text-[11px] font-semibold text-gray-800 leading-snug">{theme}</p>
            <p className="text-[10px] text-gray-500 mt-0.5 leading-snug">{action}</p>
          </div>
        ))}
      </div>
    );
  }

  if (optionId === "launch-plan") {
    const third = Math.ceil(recs.length / 3);
    const phases = [
      { label: "Phase 1 — Discover", color: "#6366f1", items: recs.slice(0, third) },
      { label: "Phase 2 — Build",    color: "#8dc63f", items: recs.slice(third, third * 2) },
      { label: "Phase 3 — Scale",    color: "#f59e0b", items: recs.slice(third * 2) },
    ];
    return (
      <div className="space-y-3">
        {note}
        {phases.map((phase) => (
          <div key={phase.label}>
            <div className="flex items-center gap-1.5 mb-1.5">
              <div className="h-px flex-1" style={{ backgroundColor: phase.color + "40" }} />
              <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: phase.color }}>{phase.label}</span>
              <div className="h-px flex-1" style={{ backgroundColor: phase.color + "40" }} />
            </div>
            {phase.items.length === 0 && <p className="text-[10px] text-gray-300 text-center italic">—</p>}
            <div className="space-y-1">
              {phase.items.map(({ theme, action }, i) => (
                <div key={theme} className="flex gap-2 items-start p-1.5 rounded" style={{ backgroundColor: phase.color + "08" }}>
                  <span className="text-[9px] font-bold shrink-0 mt-0.5" style={{ color: phase.color }}>{i + 1}.</span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-gray-800 leading-snug">{theme}</p>
                    <p className="text-[9px] text-gray-400 mt-0.5 leading-snug">{action}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return null;
}

// ── Geo support lookup ─────────────────────────────────────────────────────────

const GEO_SUPPORT: Record<string, { region: string; focus: string; orgs: string[] }> = {
  "south africa":        { region: "Southern Africa",  focus: "SMME development, development finance, youth entrepreneurship", orgs: ["SEDA (Small Enterprise Development Agency)", "IDC (Industrial Development Corporation)", "NEF (National Empowerment Fund)", "NYDA (National Youth Development Agency)", "Business Partners Limited", "Absa Enterprise Development"] },
  "zimbabwe":            { region: "Southern Africa",  focus: "Trade promotion, SME support, investment",                    orgs: ["ZimTrade", "SMEDCO", "AFC Holdings", "ZIDA (Zimbabwe Investment & Development Agency)"] },
  "botswana":            { region: "Southern Africa",  focus: "Citizen entrepreneurship, development finance",               orgs: ["CEDA (Citizen Entrepreneurial Development Agency)", "Local Enterprise Authority (LEA)", "Botswana Development Corporation"] },
  "mozambique":          { region: "Southern Africa",  focus: "Microfinance, rural development",                             orgs: ["IPEME (SME Institute)", "BNI (National Investment Bank)", "CTA Technical Assistance Centre"] },
  "zambia":              { region: "Southern Africa",  focus: "SME support, value chains",                                   orgs: ["CEEC (Citizens Economic Empowerment Commission)", "ZABS (Standards Bureau)", "ZDA (Development Agency)"] },
  "kenya":               { region: "East Africa",      focus: "Youth enterprise, industrial development, microfinance",      orgs: ["Kenya Industrial Estates (KIE)", "KIRDI", "Youth Enterprise Development Fund", "Equity Bank Foundation", "KCB Foundation", "Uwezo Fund"] },
  "ethiopia":            { region: "East Africa",      focus: "Investment attraction, industrial parks",                     orgs: ["EIC (Ethiopian Investment Commission)", "Development Bank of Ethiopia", "IPDC (Industrial Parks Development Corp)"] },
  "tanzania":            { region: "East Africa",      focus: "Small industry, rural enterprise",                           orgs: ["SIDO (Small Industries Development Org)", "TIB Development Bank", "NEDF", "BRELA Business Registrations"] },
  "uganda":              { region: "East Africa",      focus: "Private sector development, youth employment",               orgs: ["Uganda Development Corporation", "UEPB (Export Promotion Board)", "Private Sector Foundation Uganda"] },
  "rwanda":              { region: "East Africa",      focus: "Innovation, export, investment",                             orgs: ["Rwanda Development Board (RDB)", "Business Development Fund (BDF)", "Rwanda ICT Chamber"] },
  "nigeria":             { region: "West Africa",      focus: "Industrial finance, SME development, philanthropy",          orgs: ["Bank of Industry (BOI)", "SMEDAN", "Tony Elumelu Foundation", "FATE Foundation", "LAPO Microfinance"] },
  "ghana":               { region: "West Africa",      focus: "SME support, agribusiness, innovation",                     orgs: ["NBSSI (National Board for SMEs)", "Agricultural Development Bank", "Ghana Enterprises Agency", "Stanbic Enterprise Programme"] },
  "senegal":             { region: "West Africa",      focus: "Entrepreneurship, Francophone finance",                      orgs: ["ADEPME (Agency for SME Promotion)", "DER/FJ (Youth Entrepreneurship Fund)", "FONSIS (Sovereign Investment Fund)"] },
  "ivory coast":         { region: "West Africa",      focus: "Business facilitation, investment",                          orgs: ["CEPICI (Investment Promotion Centre)", "Fonds PME Côte d'Ivoire", "SFI Côte d'Ivoire"] },
  "côte d'ivoire":       { region: "West Africa",      focus: "Business facilitation, investment",                          orgs: ["CEPICI (Investment Promotion Centre)", "Fonds PME Côte d'Ivoire", "SFI Côte d'Ivoire"] },
  "egypt":               { region: "North Africa",     focus: "MSME development, tech, export",                             orgs: ["MSMEDA (MSME Development Agency)", "ITIDA (Information Technology Agency)", "TIEC (Tech Innovation Centre)"] },
  "morocco":             { region: "North Africa",     focus: "SME upgrading, guarantee schemes",                           orgs: ["ANPME (National SME Agency)", "CCG (Central Guarantee Fund)", "Maroc PME", "InnovInvest Fund"] },
  "tunisia":             { region: "North Africa",     focus: "Startup ecosystem, investment",                              orgs: ["APII (Industrial Promotion Agency)", "BFPME (SME Financing Bank)", "Smart Capital", "Flat6Labs Tunis"] },
  "india":               { region: "South Asia",       focus: "MSME development, startup ecosystem, microfinance",          orgs: ["SIDBI (Small Industries Dev Bank)", "MUDRA Bank", "Startup India Initiative", "NASSCOM Foundation", "Ministry of MSME"] },
  "bangladesh":          { region: "South Asia",       focus: "Microfinance, garment sector, rural enterprise",             orgs: ["BRAC Enterprise", "Grameen Bank", "SME Foundation Bangladesh", "IDCOL"] },
  "pakistan":            { region: "South Asia",       focus: "SME development, technology",                                orgs: ["SMEDA (SME Development Authority)", "TEVTA (Technical Education)", "SECP (Securities Commission)"] },
  "indonesia":           { region: "Southeast Asia",   focus: "Cooperative economy, rural enterprise",                      orgs: ["SMESCO (SME Export House)", "BRI (Bank Rakyat Indonesia)", "Ministry of Cooperatives & SMEs"] },
  "philippines":         { region: "Southeast Asia",   focus: "SME development, barangay enterprise",                       orgs: ["DTI MSME Development", "SB Corp (Small Business Corp)", "DOST-PCIEERD", "TESDA"] },
  "vietnam":             { region: "Southeast Asia",   focus: "SME support, export, tech startup",                         orgs: ["VCCI (Chamber of Commerce)", "Vietnam Silicon Valley", "NATEC (National Tech Agency)"] },
  "brazil":              { region: "Latin America",    focus: "SME support, national development, innovation",              orgs: ["SEBRAE (SME Support Service)", "BNDES (National Dev Bank)", "FINEP (Innovation Funding)", "Empreender+"] },
  "colombia":            { region: "Latin America",    focus: "Innovation, entrepreneurship, export",                       orgs: ["iNNpulsa Colombia", "Bancóldex (Development Bank)", "ProColombia", "Ruta N Medellín"] },
  "mexico":              { region: "Latin America",    focus: "SME development, national development",                      orgs: ["Nacional Financiera (NAFIN)", "ProMéxico", "CONACYT Innovation Fund"] },
  "peru":                { region: "Latin America",    focus: "SME, rural enterprise, export",                             orgs: ["PRODUCE (Ministry of Production)", "Cofide (Development Corp)", "PromPerú", "Innovate Perú"] },
  "united arab emirates":{ region: "Middle East",      focus: "Innovation, startup ecosystem",                              orgs: ["Dubai SME", "Khalifa Fund for Enterprise Development", "Hub71 Abu Dhabi", "DIFC FinTech Hive"] },
  "uae":                 { region: "Middle East",      focus: "Innovation, startup ecosystem",                              orgs: ["Dubai SME", "Khalifa Fund for Enterprise Development", "Hub71 Abu Dhabi"] },
  "saudi arabia":        { region: "Middle East",      focus: "Vision 2030, SME development",                               orgs: ["Monshaat (SME Authority)", "SVC (Saudi Venture Capital)", "Badir Technology Incubator", "PIF Programme Office"] },
  "jordan":              { region: "Middle East",      focus: "Youth employment, SME, tech",                                orgs: ["JEDCO (Enterprise Development Corp)", "Oasis500", "INTAJ ICT Association"] },
  "united kingdom":      { region: "United Kingdom",   focus: "SME funding, startup support, R&D",                          orgs: ["British Business Bank", "Innovate UK", "Start Up Loans Company", "UKRI"] },
  "uk":                  { region: "United Kingdom",   focus: "SME funding, startup support, R&D",                          orgs: ["British Business Bank", "Innovate UK", "Start Up Loans Company"] },
  "united states":       { region: "North America",    focus: "SBA programs, venture capital, CDFI",                        orgs: ["SBA (Small Business Administration)", "SBDC Network", "ICA Fund", "Accion US"] },
  "usa":                 { region: "North America",    focus: "SBA programs, venture capital, CDFI",                        orgs: ["SBA (Small Business Administration)", "SBDC Network", "ICA Fund"] },
  "canada":              { region: "North America",    focus: "BDC programs, innovation, export",                           orgs: ["BDC (Business Development Bank of Canada)", "EDC (Export Development Canada)", "NRC-IRAP", "Futurpreneur Canada"] },
  "australia":           { region: "Oceania",          focus: "Small business grants, innovation, R&D",                     orgs: ["Business Enterprise Centres Australia", "AusIndustry", "CSIRO", "Australian Small Business Advisory Services"] },
};

function lookupGeoSupport(location: { country?: string; display?: string; city?: string } | null) {
  if (!location) return null;
  const needle = `${(location.country || "").toLowerCase()} ${(location.display || "").toLowerCase()}`;
  for (const [key, data] of Object.entries(GEO_SUPPORT)) {
    if (needle.includes(key)) return { ...data };
  }
  return null;
}

// ── Regional support body — geo-aware ─────────────────────────────────────────

function RegionalSupportBody({ description }: { description: string }) {
  const { location, insightCards, ecosystemScores } = useWorkspace();
  const geoData = lookupGeoSupport(location);
  const priorityDomain = Object.entries(ecosystemScores)
    .filter(([, v]) => v > 0)
    .sort(([, a], [, b]) => b - a)[0]?.[0] ?? null;

  if (!location) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 p-2 rounded-md bg-gray-50 border border-gray-100">
          <MapPin size={11} className="text-gray-300 shrink-0" />
          <p className="text-[11px] text-gray-400 italic leading-relaxed">Set your location in the workspace header to surface regional support organisations.</p>
        </div>
        <p className="text-[10px] text-gray-400 leading-relaxed pt-1">{description}</p>
      </div>
    );
  }

  const GLOBAL_FALLBACK = [
    "IFC (International Finance Corporation)",
    "World Bank SME Finance",
    "UNDP SDG Finance Hub",
    "OECD SME Policy Network",
    "African Development Bank (AfDB)",
    "Asian Development Bank (ADB)",
  ];

  return (
    <div className="space-y-3">
      <div className="p-2 rounded-md bg-[#f0f8e8] border border-[#c8e89a]">
        <div className="flex items-center gap-1.5 mb-0.5">
          <MapPin size={10} className="text-[#4a8a10] shrink-0" />
          <p className="text-[9px] font-bold text-[#4a8a10] uppercase tracking-wider">
            {geoData ? `${geoData.region} — ` : ""}{location.display}
          </p>
        </div>
        {geoData && <p className="text-[10px] text-gray-600 leading-relaxed">{geoData.focus}</p>}
      </div>

      <div>
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
          {geoData ? "Support Organisations" : "Global Resources"}
        </p>
        <ul className="space-y-1.5">
          {(geoData ? geoData.orgs : GLOBAL_FALLBACK).map((org) => (
            <li key={org} className="flex items-start gap-1.5">
              <span className="text-[#8dc63f] font-bold text-[10px] mt-0.5 shrink-0">·</span>
              <p className="text-[11px] text-gray-700 leading-snug">{org}</p>
            </li>
          ))}
        </ul>
      </div>

      {insightCards.length > 0 && (
        <div className="border-t border-gray-100 pt-2">
          <p className="text-[10px] text-gray-400 italic leading-relaxed">
            {insightCards.length} insight{insightCards.length !== 1 ? "s" : ""} from your synthesis
            {priorityDomain ? ` · Priority domain: ${priorityDomain}` : ""}.
            Match these organisations to your top action items.
          </p>
        </div>
      )}
    </div>
  );
}

// ── Ecosystem → Recommendations weighting ─────────────────────────────────────

function weightCard(card: InsightCard, scores: Record<string, number>): number {
  const lens = card.lens.toLowerCase();
  let s = 0;
  const biz = scores.business || 0;
  const com = scores.community || 0;
  const cul = scores.cultural || 0;
  const eco = scores.ecological || 0;
  if (biz > 0 && (lens.includes("system") || lens.includes("complex") || lens.includes("market") || lens.includes("economics"))) s += biz;
  if (com > 0 && (lens.includes("ubuntu") || lens.includes("feminist") || lens.includes("decolonial") || lens.includes("appreciative"))) s += com;
  if (cul > 0 && (lens.includes("confucian") || lens.includes("spiral") || lens.includes("ikigai") || lens.includes("cultural") || lens.includes("indigenous"))) s += cul;
  if (eco > 0 && (lens.includes("indigenous") || lens.includes("regenerative") || lens.includes("ecological"))) s += eco;
  return s;
}

// ── Card body — all view modes ─────────────────────────────────────────────────

function CardBody({ optionId, description }: { optionId: string; description: string }) {
  const { insightCards, ecosystemScores, setTopPriorityLens } = useWorkspace();

  // Wire Ecosystem → Recommendations → topPriorityLens signal
  useEffect(() => {
    if (optionId !== "priority" || !insightCards.length) return;
    const sorted = [...insightCards].sort((a, b) => weightCard(b, ecosystemScores) - weightCard(a, ecosystemScores));
    setTopPriorityLens(sorted[0]?.lens ?? null);
  }, [optionId, insightCards, ecosystemScores, setTopPriorityLens]);

  if (!insightCards.length) {
    return <AlgoCardBody optionId={optionId} />;
  }

  if (optionId === "quick-wins") {
    return (
      <ol className="space-y-2">
        {insightCards.map((card, i) => (
          <li key={card.id} className="flex gap-2">
            <span className="text-[10px] font-bold text-[#6aaa1e] shrink-0 mt-0.5">{i + 1}.</span>
            <div>
              <p className="text-[11px] font-semibold text-gray-700 leading-snug">{card.action}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">{card.lens}</p>
            </div>
          </li>
        ))}
      </ol>
    );
  }

  if (optionId === "strategic") {
    return (
      <div className="space-y-2.5">
        {insightCards.map((card) => (
          <div key={card.id} className="border-l-2 border-gray-200 pl-2.5">
            <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-0.5">{card.lens}</p>
            <p className="text-[11px] text-gray-700 leading-relaxed">{card.finding}</p>
          </div>
        ))}
      </div>
    );
  }

  if (optionId === "priority") {
    const sorted = [...insightCards].sort((a, b) => weightCard(b, ecosystemScores) - weightCard(a, ecosystemScores));
    const hasEcosystem = Object.values(ecosystemScores).some((v) => v > 0);
    return (
      <div className="space-y-1.5">
        {hasEcosystem && (
          <p className="text-[9px] text-[#4a8a10] italic mb-2 leading-relaxed">Weighted by your Ecosystem signals</p>
        )}
        {sorted.map((card, i) => (
          <div key={card.id} className="flex items-start gap-2 p-2 rounded bg-gray-50">
            <span className="text-[10px] font-bold text-gray-400 shrink-0 w-4 text-right mt-0.5">{i + 1}</span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-gray-800 leading-snug truncate">{card.title}</p>
              <p className="text-[10px] text-gray-500 leading-snug mt-0.5">{card.action}</p>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (optionId === "next-steps") {
    return (
      <ol className="space-y-2">
        {insightCards.map((card, i) => (
          <li key={card.id} className="flex gap-2 items-start">
            <span
              className="shrink-0 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold mt-0.5"
              style={{ backgroundColor: "#f0f8e8", color: "#4a8a10" }}
            >
              {i + 1}
            </span>
            <p className="text-[11px] text-gray-700 leading-snug">{card.action}</p>
          </li>
        ))}
      </ol>
    );
  }

  if (optionId === "roadmap") {
    return (
      <div className="space-y-2">
        {insightCards.map((card) => (
          <div key={card.id} className="border border-gray-200 rounded px-2.5 py-2">
            <p className="text-[11px] font-semibold text-gray-800 leading-snug">{card.title}</p>
            <p className="text-[10px] text-gray-500 mt-0.5 leading-snug">{card.action}</p>
            {card.tension && (
              <p className="text-[10px] text-amber-500 italic mt-1 leading-snug">{card.tension}</p>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (optionId === "org-structure") {
    return <OrgStructureBody description={description} />;
  }

  if (optionId === "geo-support") {
    return <RegionalSupportBody description={description} />;
  }

  if (optionId === "launch-plan") {
    const phases = [
      { label: "Phase 1 — Prepare", color: "#6366f1", cards: insightCards.slice(0, Math.ceil(insightCards.length / 3)) },
      { label: "Phase 2 — Launch",  color: "#8dc63f", cards: insightCards.slice(Math.ceil(insightCards.length / 3), Math.ceil(insightCards.length * 2 / 3)) },
      { label: "Phase 3 — Scale",   color: "#f59e0b", cards: insightCards.slice(Math.ceil(insightCards.length * 2 / 3)) },
    ];
    return (
      <div className="space-y-3">
        {phases.map((phase) => (
          <div key={phase.label}>
            <div className="flex items-center gap-1.5 mb-1.5">
              <div className="h-px flex-1" style={{ backgroundColor: phase.color + "40" }} />
              <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: phase.color }}>{phase.label}</span>
              <div className="h-px flex-1" style={{ backgroundColor: phase.color + "40" }} />
            </div>
            {phase.cards.length === 0 && <p className="text-[10px] text-gray-300 text-center italic">—</p>}
            <div className="space-y-1">
              {phase.cards.map((card, i) => (
                <div key={card.id} className="flex gap-2 items-start p-1.5 rounded" style={{ backgroundColor: phase.color + "08" }}>
                  <span className="text-[9px] font-bold shrink-0 mt-0.5" style={{ color: phase.color }}>{i + 1}.</span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-gray-800 leading-snug">{card.action}</p>
                    <p className="text-[9px] text-gray-400 mt-0.5 leading-snug">{card.lens}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return null;
}

// ── Accordion card ─────────────────────────────────────────────────────────────

export function RecommendationsAccordionCard({
  option,
  isExpanded,
  onToggle,
  onRemove,
}: {
  option: RecommendationOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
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
          {option.id === "generate"
            ? <GenerateInsightsBody />
            : option.id === "matched-resources"
            ? <MatchedResourcesBody />
            : <CardBody optionId={option.id} description={option.content} />}
        </div>
      )}
    </div>
  );
}
