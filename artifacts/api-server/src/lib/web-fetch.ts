const UA = "STARTbox/1.0 (cultural-intelligence-platform)";

export interface FetchedSource {
  title: string;
  excerpt: string;
  url: string;
  source: string;
}

// ── Topic extraction ──────────────────────────────────────────────────────────

const STOPWORDS = new Set([
  "the","a","an","is","are","was","were","in","on","at","to","for","of","with",
  "by","from","as","and","or","but","not","this","that","it","its","be","been",
  "have","has","had","do","does","did","will","would","could","should","may",
  "might","their","our","we","they","he","she","you","i","my","your","about",
  "when","what","how","who","which","where","very","more","also","just","than",
  "into","out","up","so","if","then","can","these","those","some","there","here",
]);

const SKIP_CAPS = new Set([
  "The","A","An","This","That","These","Those","When","What","How","Who",
  "Which","Where","And","Or","But","If","So","Its","Been","Have","Will",
]);

export function extractTopics(content: string, max = 4): string[] {
  const text = content.slice(0, 800);

  const multiWord = text.match(/\b[A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,})+/g) ?? [];
  const singleCap = text.match(/\b[A-Z][a-z]{3,}/g) ?? [];
  const properNouns: string[] = [];
  for (const p of [...multiWord, ...singleCap]) {
    if (!SKIP_CAPS.has(p) && !properNouns.includes(p)) properNouns.push(p);
  }

  const tokens = text.toLowerCase().split(/\W+/).filter(w => w.length > 5 && !STOPWORDS.has(w));
  const freq: Record<string, number> = {};
  for (const t of tokens) freq[t] = (freq[t] ?? 0) + 1;
  const topWords = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w]) => w);

  const topics = [...new Set([...properNouns.slice(0, 4), ...topWords])].slice(0, max);
  return topics.length > 0 ? topics : ["community development", "cultural intelligence"];
}

// ── Geographic region detection ───────────────────────────────────────────────

// Maps keywords to World Bank regional codes + ISO country codes
const GEO_MAP: Array<{ keywords: string[]; wbCode: string; label: string }> = [
  { keywords: ["nigeria","ghana","kenya","south africa","ethiopia","tanzania","senegal","cameroon","uganda","rwanda","ivory coast","côte d'ivoire","mozambique","zimbabwe","zambia","botswana","namibia","mali","burkina","sierra leone","liberia","guinea","togo","benin","niger","chad","sudan","somalia","eritrea","djibouti","comoros","mauritius","seychelles","africa","african","sub-saharan","west africa","east africa","southern africa","central africa"], wbCode: "SSF", label: "Sub-Saharan Africa" },
  { keywords: ["egypt","morocco","algeria","tunisia","libya","mauritania","middle east","north africa","arab","mena","bahrain","jordan","iraq","iran","iran","kuwait","lebanon","oman","qatar","saudi","syria","uae","united arab","yemen"], wbCode: "MEA", label: "Middle East & North Africa" },
  { keywords: ["china","japan","korea","south korea","north korea","mongolia","taiwan","hong kong","east asia","northeast asia","beijing","shanghai","tokyo","seoul"], wbCode: "EAS", label: "East Asia & Pacific" },
  { keywords: ["india","pakistan","bangladesh","sri lanka","nepal","bhutan","maldives","south asia","subcontinent","mumbai","delhi","karachi","dhaka"], wbCode: "SAS", label: "South Asia" },
  { keywords: ["indonesia","philippines","thailand","vietnam","malaysia","myanmar","cambodia","laos","singapore","brunei","timor","papua","southeast asia","asean","pacific","oceania","australia","new zealand","fiji","samoa","tonga","vanuatu"], wbCode: "EAP", label: "East Asia & Pacific" },
  { keywords: ["brazil","mexico","colombia","argentina","chile","peru","venezuela","ecuador","bolivia","paraguay","uruguay","cuba","haiti","dominican","jamaica","trinidad","barbados","belize","guatemala","honduras","el salvador","nicaragua","costa rica","panama","latin america","caribbean","south america","central america"], wbCode: "LCN", label: "Latin America & Caribbean" },
  { keywords: ["russia","ukraine","poland","czech","slovakia","hungary","romania","bulgaria","serbia","croatia","bosnia","albania","turkey","kazakhstan","uzbekistan","turkmenistan","kyrgyzstan","tajikistan","azerbaijan","georgia","armenia","moldova","belarus","eastern europe","central asia","caucasus"], wbCode: "ECS", label: "Europe & Central Asia" },
];

export function detectRegion(content: string): { wbCode: string; label: string } | null {
  const lower = content.toLowerCase();
  for (const entry of GEO_MAP) {
    if (entry.keywords.some(k => lower.includes(k))) {
      return { wbCode: entry.wbCode, label: entry.label };
    }
  }
  return null;
}

// ── Wikipedia (multilingual-aware) ───────────────────────────────────────────

export async function fetchWikipedia(query: string): Promise<FetchedSource[]> {
  try {
    const searchURL =
      `https://en.wikipedia.org/w/api.php?action=query&list=search` +
      `&srsearch=${encodeURIComponent(query)}&format=json&srlimit=4&srprop=snippet`;

    const sr = await fetch(searchURL, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(8000),
    });
    if (!sr.ok) return [];

    const sd = await sr.json() as {
      query?: { search?: Array<{ title: string; snippet: string }> };
    };
    const hits = sd.query?.search ?? [];
    if (!hits.length) return [];

    const results: FetchedSource[] = [];

    // Full summary of top result
    const summaryURL =
      `https://en.wikipedia.org/api/rest_v1/page/summary/` +
      encodeURIComponent(hits[0].title.replace(/ /g, "_"));

    const sumRes = await fetch(summaryURL, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(8000),
    });
    if (sumRes.ok) {
      const s = await sumRes.json() as {
        title?: string;
        extract?: string;
        content_urls?: { desktop?: { page?: string } };
      };
      if (s.extract && s.extract.length > 60) {
        results.push({
          title: s.title ?? hits[0].title,
          excerpt: s.extract.slice(0, 700),
          url: s.content_urls?.desktop?.page ??
            `https://en.wikipedia.org/wiki/${hits[0].title.replace(/ /g, "_")}`,
          source: "Wikipedia",
        });
      }
    }

    // Snippets from remaining hits
    for (const hit of hits.slice(1, 4)) {
      const clean = hit.snippet
        .replace(/<[^>]+>/g, "")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&amp;/g, "&")
        .trim();
      if (clean.length > 50) {
        results.push({
          title: hit.title,
          excerpt: clean,
          url: `https://en.wikipedia.org/wiki/${hit.title.replace(/ /g, "_")}`,
          source: "Wikipedia",
        });
      }
    }

    return results;
  } catch {
    return [];
  }
}

// ── DuckDuckGo Instant Answer ─────────────────────────────────────────────────

export async function fetchDuckDuckGo(query: string): Promise<FetchedSource[]> {
  try {
    const url =
      `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}` +
      `&format=json&no_html=1&skip_disambig=1`;

    const res = await fetch(url, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];

    const d = await res.json() as {
      AbstractText?: string;
      AbstractSource?: string;
      AbstractURL?: string;
      Answer?: string;
      AnswerType?: string;
      RelatedTopics?: Array<{
        Text?: string;
        FirstURL?: string;
        Name?: string;
        Topics?: Array<{ Text?: string; FirstURL?: string }>;
      }>;
    };

    const results: FetchedSource[] = [];

    if (d.AbstractText && d.AbstractText.length > 60) {
      results.push({
        title: query,
        excerpt: d.AbstractText.slice(0, 600),
        url: d.AbstractURL ?? "",
        source: d.AbstractSource && d.AbstractSource.length > 0
          ? d.AbstractSource
          : "DuckDuckGo",
      });
    }

    if (d.Answer && d.Answer.length > 20) {
      results.push({
        title: d.AnswerType ?? "Instant Answer",
        excerpt: d.Answer,
        url: "",
        source: "DuckDuckGo",
      });
    }

    for (const t of (d.RelatedTopics ?? []).slice(0, 5)) {
      if (t.Text && t.Text.length > 50) {
        results.push({
          title: (t.Name ?? t.Text.split(" - ")[0] ?? query).slice(0, 100),
          excerpt: t.Text.slice(0, 400),
          url: t.FirstURL ?? "",
          source: "DuckDuckGo",
        });
      }
      for (const nt of (t.Topics ?? []).slice(0, 2)) {
        if (nt.Text && nt.Text.length > 50) {
          results.push({
            title: nt.Text.slice(0, 100),
            excerpt: nt.Text.slice(0, 400),
            url: nt.FirstURL ?? "",
            source: "DuckDuckGo",
          });
        }
      }
    }

    return results.slice(0, 6);
  } catch {
    return [];
  }
}

// ── World Bank Open Data (region-aware) ──────────────────────────────────────

const WB_INDICATORS = [
  { id: "NY.GDP.MKTP.CD",        label: "GDP (current US$)" },
  { id: "SP.POP.TOTL",           label: "Total Population" },
  { id: "SL.UEM.TOTL.ZS",        label: "Unemployment Rate (%)" },
  { id: "SE.XPD.TOTL.GD.ZS",    label: "Education Expenditure (% of GDP)" },
  { id: "SI.POV.GINI",           label: "GINI Inequality Index" },
  { id: "SH.XPD.CHEX.GD.ZS",    label: "Health Expenditure (% of GDP)" },
  { id: "NY.GDP.PCAP.CD",        label: "GDP per Capita (current US$)" },
];

export async function fetchWorldBank(regionOrCountry = "WLD"): Promise<FetchedSource[]> {
  try {
    const results: FetchedSource[] = [];
    // Fetch 3 indicators in parallel
    const fetches = WB_INDICATORS.slice(0, 4).map(async (ind) => {
      const url =
        `https://api.worldbank.org/v2/country/${regionOrCountry}/indicator/${ind.id}` +
        `?format=json&per_page=1&mrv=1`;
      const res = await fetch(url, {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;

      const data = await res.json() as [
        unknown,
        Array<{ value?: number | null; date?: string; country?: { value: string } }>
      ];
      if (!Array.isArray(data) || !data[1]?.length) return null;

      const entry = data[1].find(e => e.value != null);
      if (!entry || entry.value == null) return null;

      return {
        title: `${ind.label} — ${entry.country?.value ?? regionOrCountry}`,
        excerpt:
          `${ind.label}: ${Number(entry.value).toLocaleString()} ` +
          `(${entry.date ?? "latest available"}). ` +
          `Official World Bank Open Data statistic for ${entry.country?.value ?? regionOrCountry}.`,
        url: `https://data.worldbank.org/indicator/${ind.id}`,
        source: "World Bank",
      } satisfies FetchedSource;
    });

    const settled = await Promise.allSettled(fetches);
    for (const r of settled) {
      if (r.status === "fulfilled" && r.value) results.push(r.value);
    }
    return results;
  } catch {
    return [];
  }
}

// ── REST Countries (geographic & demographic context) ─────────────────────────

export async function fetchCountryData(countryName: string): Promise<FetchedSource[]> {
  try {
    const url =
      `https://restcountries.com/v3.1/name/${encodeURIComponent(countryName)}` +
      `?fields=name,capital,population,region,subregion,languages,currencies,continents,flags,area,gini,unMember`;

    const res = await fetch(url, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return [];

    const data = await res.json() as Array<{
      name?: { common?: string; official?: string };
      capital?: string[];
      population?: number;
      region?: string;
      subregion?: string;
      languages?: Record<string, string>;
      currencies?: Record<string, { name?: string; symbol?: string }>;
      continents?: string[];
      area?: number;
      gini?: Record<string, number>;
      unMember?: boolean;
    }>;

    if (!Array.isArray(data) || !data.length) return [];

    const c = data[0];
    const langs = Object.values(c.languages ?? {}).join(", ") || "N/A";
    const currencies = Object.values(c.currencies ?? {}).map(cu => cu.name).join(", ") || "N/A";
    const giniEntry = Object.entries(c.gini ?? {}).sort((a, b) => Number(b[0]) - Number(a[0]))[0];

    const excerpt = [
      `Official name: ${c.name?.official ?? c.name?.common ?? countryName}.`,
      `Region: ${c.region ?? "N/A"}, Sub-region: ${c.subregion ?? "N/A"}.`,
      `Capital: ${c.capital?.[0] ?? "N/A"}.`,
      `Population: ${c.population?.toLocaleString() ?? "N/A"}.`,
      `Languages: ${langs}.`,
      `Currencies: ${currencies}.`,
      giniEntry ? `GINI Inequality (${giniEntry[0]}): ${giniEntry[1]}.` : "",
      c.unMember ? "UN Member State." : "",
    ].filter(Boolean).join(" ");

    return [{
      title: `${c.name?.common ?? countryName} — Country Profile`,
      excerpt,
      url: `https://restcountries.com`,
      source: "REST Countries",
    }];
  } catch {
    return [];
  }
}

// ── Format sources for AI context ─────────────────────────────────────────────

export function formatForAI(sources: FetchedSource[]): string {
  if (!sources.length) {
    return "No external data could be retrieved. Use only well-established public knowledge and clearly state it is general knowledge rather than live-fetched data.";
  }
  return sources
    .map(
      (s, i) =>
        `[${i + 1}] SOURCE: ${s.source}\nTITLE: ${s.title}\nCONTENT: ${s.excerpt}\nURL: ${s.url || "n/a"}`,
    )
    .join("\n\n---\n\n");
}
