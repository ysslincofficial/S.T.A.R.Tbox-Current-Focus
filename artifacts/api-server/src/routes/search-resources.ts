import { Router } from "express";

const router = Router();

interface ResourceItem {
  id: string;
  title: string;
  url: string;
  type: "book" | "audio" | "video" | "image" | "article" | "resource";
  description: string;
  creator?: string;
  thumbnail?: string;
}

interface SearchResult {
  items: ResourceItem[];
  siteType: string;
  query: string;
}

// ── Archive.org ─────────────────────────────────────────────────────────────────
async function searchArchiveOrg(terms: string, rows = 12): Promise<ResourceItem[]> {
  const query = encodeURIComponent(`(${terms}) AND mediatype:(texts OR audio OR movies OR image)`);
  const fields = ["title", "identifier", "mediatype", "description", "creator", "subject"];
  const flParams = fields.map((f) => `fl[]=${f}`).join("&");
  const apiUrl = `https://archive.org/advancedsearch.php?q=${query}&${flParams}&output=json&rows=${rows}&sort[]=downloads+desc`;

  const res = await fetch(apiUrl, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) return [];

  const data = await res.json() as { response?: { docs?: Record<string, unknown>[] } };
  const docs = data?.response?.docs ?? [];

  const typeMap: Record<string, ResourceItem["type"]> = {
    texts: "book",
    audio: "audio",
    movies: "video",
    image: "image",
    images: "image",
  };

  return docs
    .filter((doc) => doc.identifier)
    .map((doc) => {
      const id = String(doc.identifier ?? "");
      const rawTitle = doc.title;
      const title = (Array.isArray(rawTitle) ? rawTitle[0] : rawTitle) as string || "Untitled";
      const rawDesc = doc.description;
      const desc = (Array.isArray(rawDesc) ? rawDesc[0] : rawDesc) as string || "";
      const rawCreator = doc.creator;
      const creator = (Array.isArray(rawCreator) ? rawCreator[0] : rawCreator) as string | undefined;
      const mediatype = String(doc.mediatype ?? "");
      return {
        id,
        title: title.slice(0, 120),
        url: `https://archive.org/details/${id}`,
        type: typeMap[mediatype] ?? "resource",
        description: desc.replace(/<[^>]+>/g, "").slice(0, 200),
        creator: creator ? String(creator).slice(0, 80) : undefined,
        thumbnail: `https://archive.org/services/img/${id}`,
      };
    });
}

// ── Wikipedia ──────────────────────────────────────────────────────────────────
async function searchWikipedia(terms: string): Promise<ResourceItem[]> {
  const query = encodeURIComponent(terms);
  const apiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${query}&format=json&srlimit=8&origin=*&srprop=snippet|titlesnippet`;

  const res = await fetch(apiUrl, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) return [];

  const data = await res.json() as { query?: { search?: Record<string, unknown>[] } };
  const results = data?.query?.search ?? [];

  return results.map((item) => ({
    id: `wiki-${String(item.pageid ?? "")}`,
    title: String(item.title ?? "Untitled").slice(0, 120),
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(item.title ?? "").replace(/ /g, "_"))}`,
    type: "article" as ResourceItem["type"],
    description: String(item.snippet ?? "").replace(/<[^>]+>/g, "").slice(0, 200),
    creator: "Wikipedia",
  }));
}

// ── Project Gutenberg ──────────────────────────────────────────────────────────
async function searchGutenberg(terms: string): Promise<ResourceItem[]> {
  const query = encodeURIComponent(terms);
  const apiUrl = `https://gutendex.com/books?search=${query}&topic=`;

  const res = await fetch(apiUrl, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) return [];

  const data = await res.json() as { results?: Record<string, unknown>[] };
  const results = (data?.results ?? []).slice(0, 8);

  return results.map((book) => {
    const id = String(book.id ?? "");
    const rawAuthors = book.authors as Array<{ name: string }> | undefined;
    const author = rawAuthors?.[0]?.name ?? undefined;
    const formats = book.formats as Record<string, string> | undefined;
    const htmlUrl = formats?.["text/html"] || formats?.["application/epub+zip"] || `https://www.gutenberg.org/ebooks/${id}`;
    return {
      id: `gutenberg-${id}`,
      title: String(book.title ?? "Untitled").slice(0, 120),
      url: htmlUrl,
      type: "book" as ResourceItem["type"],
      description: `A public domain book${author ? ` by ${author}` : ""}.`,
      creator: author,
    };
  });
}

// ── Site type detection ────────────────────────────────────────────────────────
type SiteType = "archive.org" | "wikipedia" | "gutenberg" | "unknown";

function detectSiteType(url: string): SiteType {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.includes("archive.org")) return "archive.org";
    if (host.includes("wikipedia.org")) return "wikipedia";
    if (host.includes("gutenberg.org") || host.includes("gutendex.com")) return "gutenberg";
    return "unknown";
  } catch {
    return "unknown";
  }
}

// ── Route ──────────────────────────────────────────────────────────────────────
router.post("/search-resources", async (req, res) => {
  const { url, terms } = req.body as { url?: string; terms?: string[] };

  if (!url || !Array.isArray(terms) || terms.length === 0) {
    res.status(400).json({ error: "url and terms[] are required" });
    return;
  }

  const query = terms.slice(0, 6).join(" ");
  const siteType = detectSiteType(url);

  try {
    let items: ResourceItem[] = [];

    if (siteType === "archive.org") {
      items = await searchArchiveOrg(query, 12);
    } else if (siteType === "wikipedia") {
      items = await searchWikipedia(query);
    } else if (siteType === "gutenberg") {
      items = await searchGutenberg(query);
    }

    const result: SearchResult = { items, siteType, query };
    res.json(result);
  } catch {
    res.status(500).json({ error: "Search failed", items: [], siteType, query });
  }
});

export default router;
