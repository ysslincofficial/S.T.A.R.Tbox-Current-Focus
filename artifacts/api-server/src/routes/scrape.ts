import { Router } from "express";
import { db, scrapedPages } from "@workspace/db";
import { randomUUID } from "crypto";

const router = Router();

// ── Types ──────────────────────────────────────────────────────────────────────

interface ScrapedImage {
  url: string;
  alt?: string;
  filename?: string;
  dataUrl?: string;
  mimeType?: string;
  size?: number;
}

interface ScrapedMedia {
  url: string;
  label?: string;
  mimeType?: string;
}

interface FeedEntry {
  title: string;
  url: string;
  summary: string;
  publishedAt?: string;
}

interface ScrapedFeed {
  url: string;
  title: string;
  entries: FeedEntry[];
}

interface SubPage {
  url: string;
  title: string;
  text: string;
  wordCount: number;
}

interface LinkedFile {
  url: string;
  filename: string;
  type: "json" | "csv" | "xml" | "rss";
  content: string;
  wordCount: number;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function resolveUrl(base: string, href: string): string {
  if (!href || href.startsWith("data:")) return "";
  try { return new URL(href.trim(), base).href; } catch { return ""; }
}

function audioMime(url: string): string {
  const ext = url.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    mp3: "audio/mpeg", ogg: "audio/ogg", wav: "audio/wav",
    aac: "audio/aac", m4a: "audio/mp4", flac: "audio/flac",
    opus: "audio/opus", webm: "audio/webm",
  };
  return map[ext] ?? "audio/mpeg";
}

function videoMime(url: string): string {
  const ext = url.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    mp4: "video/mp4", webm: "video/webm", ogg: "video/ogg",
    mov: "video/quicktime", m4v: "video/mp4", mkv: "video/x-matroska",
    avi: "video/x-msvideo",
  };
  return map[ext] ?? "video/mp4";
}

const BASE_HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; STARTbox/1.0; +https://startbox.app)",
  "Accept": "text/html,application/xhtml+xml,application/xml,application/json,text/plain;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.5",
};

async function safeFetch(url: string, timeoutMs = 8000, extraHeaders: Record<string, string> = {}): Promise<Response | null> {
  try {
    return await fetch(url, {
      headers: { ...BASE_HEADERS, ...extraHeaders },
      signal: AbortSignal.timeout(timeoutMs),
      redirect: "follow",
    });
  } catch {
    return null;
  }
}

async function safeText(url: string, timeoutMs = 8000, extraHeaders: Record<string, string> = {}): Promise<string | null> {
  const res = await safeFetch(url, timeoutMs, extraHeaders);
  if (!res || !res.ok) return null;
  try { return await res.text(); } catch { return null; }
}

// ── Image fetching ──────────────────────────────────────────────────────────────

async function fetchImageAsBase64(url: string): Promise<{ dataUrl: string; mimeType: string; size: number } | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": BASE_HEADERS["User-Agent"] },
    });
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    if (buffer.byteLength < 512 || buffer.byteLength > 3 * 1024 * 1024) return null;
    const mimeType = (res.headers.get("content-type") ?? "image/jpeg").split(";")[0].trim();
    if (!mimeType.startsWith("image/")) return null;
    const base64 = Buffer.from(buffer).toString("base64");
    return { dataUrl: `data:${mimeType};base64,${base64}`, mimeType, size: buffer.byteLength };
  } catch {
    return null;
  }
}

// ── HTML helpers ───────────────────────────────────────────────────────────────

function innerText(tag: string): string {
  return tag
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
    .replace(/&#\d+;/gi, " ").replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ").trim();
}

function extractImages(html: string, base: string): Array<{ url: string; alt?: string }> {
  const seen = new Set<string>();
  const results: Array<{ url: string; alt?: string }> = [];
  const addUrl = (url: string, alt?: string) => {
    const resolved = resolveUrl(base, url);
    if (!resolved || seen.has(resolved)) return;
    seen.add(resolved);
    results.push({ url: resolved, alt });
  };
  const ogM = html.match(/<meta[^>]+(?:property=["']og:image["'][^>]+content=["']([^"']+)["']|content=["']([^"']+)["'][^>]+property=["']og:image["'])[^>]*\/?>/i);
  if (ogM) addUrl(ogM[1] ?? ogM[2] ?? "", "OG Image");
  const twM = html.match(/<meta[^>]+(?:name=["']twitter:image["'][^>]+content=["']([^"']+)["']|content=["']([^"']+)["'][^>]+name=["']twitter:image["'])[^>]*\/?>/i);
  if (twM) addUrl(twM[1] ?? twM[2] ?? "", "Twitter Card");
  for (const imgTag of html.matchAll(/<img\b[^>]+>/gi)) {
    const tag = imgTag[0];
    const srcM = tag.match(/\bsrc=["']([^"'\s>]+)["']/i);
    const altM = tag.match(/\balt=["']([^"']*)["']/i);
    const alt = altM?.[1] || undefined;
    if (srcM?.[1]) addUrl(srcM[1], alt);
    else {
      const ssM = tag.match(/\bsrcset=["']([^"']+)["']/i);
      if (ssM?.[1]) addUrl(ssM[1].trim().split(/[\s,]+/)[0], alt);
    }
  }
  return results.filter((r) => /\.(jpg|jpeg|png|gif|webp|svg|avif|bmp|ico)(\?|$)/i.test(r.url) || r.alt === "OG Image" || r.alt === "Twitter Card");
}

function extractAudio(html: string, base: string): ScrapedMedia[] {
  const seen = new Set<string>(); const results: ScrapedMedia[] = [];
  const audioExts = /\.(mp3|ogg|wav|aac|m4a|flac|opus|webm)(\?|$)/i;
  for (const m of html.matchAll(/<audio\b[^>]+src=["']([^"']+)["'][^>]*>/gi)) {
    const url = resolveUrl(base, m[1]);
    if (url && !seen.has(url)) { seen.add(url); results.push({ url, mimeType: audioMime(url) }); }
  }
  for (const m of html.matchAll(/<source\b[^>]+src=["']([^"']+)["'][^>]*>/gi)) {
    if (!audioExts.test(m[1])) continue;
    const url = resolveUrl(base, m[1]);
    if (url && !seen.has(url)) { seen.add(url); results.push({ url, mimeType: audioMime(url) }); }
  }
  return results.slice(0, 6);
}

function extractVideos(html: string, base: string): ScrapedMedia[] {
  const seen = new Set<string>(); const results: ScrapedMedia[] = [];
  const videoExts = /\.(mp4|webm|ogg|mov|m4v|mkv|avi)(\?|$)/i;
  for (const m of html.matchAll(/<video\b[^>]+src=["']([^"']+)["'][^>]*>/gi)) {
    const url = resolveUrl(base, m[1]);
    if (url && !seen.has(url)) { seen.add(url); results.push({ url, mimeType: videoMime(url) }); }
  }
  for (const m of html.matchAll(/<source\b[^>]+src=["']([^"']+)["'][^>]*>/gi)) {
    if (!videoExts.test(m[1])) continue;
    const url = resolveUrl(base, m[1]);
    if (url && !seen.has(url)) { seen.add(url); results.push({ url, mimeType: videoMime(url) }); }
  }
  for (const m of html.matchAll(/<iframe\b[^>]+src=["']([^"']+)["'][^>]*>/gi)) {
    const iframeSrc = m[1];
    if (/youtube\.com\/embed|youtu\.be|vimeo\.com\/video|player\.vimeo/i.test(iframeSrc)) {
      const url = resolveUrl(base, iframeSrc);
      if (url && !seen.has(url)) {
        seen.add(url);
        const label = /youtube/i.test(url) ? "YouTube Video" : /vimeo/i.test(url) ? "Vimeo Video" : "Embedded Video";
        results.push({ url, label, mimeType: "video/mp4" });
      }
    }
  }
  return results.slice(0, 6);
}

function extractArticleContent(html: string): string {
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(nav|header|footer|aside)[^>]*>[\s\S]*?<\/\1>/gi, "");
  const articleM = cleaned.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  const mainM = cleaned.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const region = articleM?.[1] ?? mainM?.[1] ?? cleaned;
  const headings: string[] = [];
  for (const m of region.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi)) {
    const t = innerText(m[2]);
    if (t.length > 1) headings.push(t);
  }
  const paragraphs: string[] = [];
  for (const m of region.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
    const t = innerText(m[1]);
    if (t.length >= 30) paragraphs.push(t);
  }
  const listItems: string[] = [];
  for (const m of region.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)) {
    const t = innerText(m[1]);
    if (t.length >= 15) listItems.push(`• ${t}`);
  }
  const parts: string[] = [];
  if (headings.length > 0) parts.push("=== Headings ===\n" + headings.join("\n"));
  if (paragraphs.length > 0) parts.push("=== Content ===\n" + paragraphs.join("\n\n"));
  if (listItems.length > 0) parts.push("=== Lists ===\n" + listItems.join("\n"));
  if (parts.length > 0) return parts.join("\n\n");
  return region.replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

// ── Deep extraction: structured data ──────────────────────────────────────────

function extractJsonLd(html: string): string | null {
  const blocks: unknown[] = [];
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(m[1].trim());
      blocks.push(parsed);
    } catch { /* skip malformed */ }
  }
  if (!blocks.length) return null;
  return JSON.stringify(blocks.length === 1 ? blocks[0] : blocks, null, 2);
}

function extractMeta(html: string): Record<string, string> {
  const meta: Record<string, string> = {};
  for (const m of html.matchAll(/<meta\b[^>]+>/gi)) {
    const tag = m[0];
    const nameM = tag.match(/\b(?:name|property)=["']([^"']+)["']/i);
    const contentM = tag.match(/\bcontent=["']([^"']+)["']/i);
    if (nameM?.[1] && contentM?.[1]) {
      meta[nameM[1].toLowerCase()] = contentM[1];
    }
  }
  return meta;
}

function metaToText(meta: Record<string, string>): string {
  const lines: string[] = [];
  const keys = [
    "description", "keywords", "author", "og:title", "og:description",
    "og:site_name", "og:type", "twitter:title", "twitter:description",
    "article:author", "article:published_time", "article:section",
  ];
  for (const k of keys) {
    if (meta[k]) lines.push(`${k}: ${meta[k]}`);
  }
  return lines.join("\n");
}

// ── Feed URLs from HTML ────────────────────────────────────────────────────────

function extractFeedUrls(html: string, base: string): string[] {
  const seen = new Set<string>();
  const results: string[] = [];
  for (const m of html.matchAll(/<link\b[^>]+type=["']application\/(?:rss|atom)\+xml["'][^>]*>/gi)) {
    const hrefM = m[0].match(/\bhref=["']([^"']+)["']/i);
    if (!hrefM?.[1]) continue;
    const url = resolveUrl(base, hrefM[1]);
    if (url && !seen.has(url)) { seen.add(url); results.push(url); }
  }
  // Also try common feed paths
  const origin = new URL(base).origin;
  for (const path of ["/feed", "/feed.xml", "/rss.xml", "/atom.xml", "/blog/feed", "/news/feed", "/feed/rss"]) {
    const url = `${origin}${path}`;
    if (!seen.has(url)) { seen.add(url); results.push(url); }
  }
  return results.slice(0, 5);
}

// ── RSS/Atom feed parser ───────────────────────────────────────────────────────

function parseFeed(xml: string, feedUrl: string): ScrapedFeed | null {
  const isRss = /<rss\b/i.test(xml) || /<channel>/i.test(xml);
  const isAtom = /<feed\b/i.test(xml);
  if (!isRss && !isAtom) return null;

  const title = innerText(xml.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "") || new URL(feedUrl).hostname;

  const entries: FeedEntry[] = [];
  const itemRe = isAtom
    ? /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi
    : /<item\b[^>]*>([\s\S]*?)<\/item>/gi;

  for (const m of xml.matchAll(itemRe)) {
    const chunk = m[1];
    const entryTitle = innerText(chunk.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
    const linkM = isAtom
      ? chunk.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/)
      : chunk.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    const entryUrl = isAtom ? (linkM?.[1] ?? "") : innerText(linkM?.[1] ?? "");
    const summary = innerText(
      chunk.match(/<(?:description|summary|content(?::encoded)?)[^>]*>([\s\S]*?)<\/(?:description|summary|content(?::encoded)?)>/i)?.[1] ?? ""
    ).slice(0, 400);
    const pubDate = innerText(
      chunk.match(/<(?:pubDate|published|updated)[^>]*>([\s\S]*?)<\/(?:pubDate|published|updated)>/i)?.[1] ?? ""
    );
    if (entryTitle || summary) {
      entries.push({ title: entryTitle, url: entryUrl, summary, publishedAt: pubDate || undefined });
    }
    if (entries.length >= 12) break;
  }

  return entries.length > 0 ? { url: feedUrl, title, entries } : null;
}

function feedToText(feed: ScrapedFeed): string {
  const lines = [`Feed: ${feed.title}`, `Source: ${feed.url}`, ""];
  for (const e of feed.entries) {
    if (e.title) lines.push(`## ${e.title}`);
    if (e.publishedAt) lines.push(`Published: ${e.publishedAt}`);
    if (e.url) lines.push(`URL: ${e.url}`);
    if (e.summary) lines.push(e.summary);
    lines.push("");
  }
  return lines.join("\n");
}

// ── Sitemap parser ─────────────────────────────────────────────────────────────

function parseSitemap(xml: string): string[] {
  const urls: string[] = [];
  for (const m of xml.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)) {
    const url = m[1].trim().replace(/&amp;/g, "&");
    if (url.startsWith("http")) urls.push(url);
  }
  return urls;
}

function sitemapToText(sitemapUrl: string, urls: string[]): string {
  const lines = [`Sitemap: ${sitemapUrl}`, `Total pages found: ${urls.length}`, ""];
  // Group by path depth
  const roots: string[] = [];
  const sections = new Map<string, string[]>();
  for (const url of urls.slice(0, 200)) {
    try {
      const parsed = new URL(url);
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (parts.length === 0) {
        roots.push(url);
      } else {
        const section = parts[0];
        if (!sections.has(section)) sections.set(section, []);
        sections.get(section)!.push(url);
      }
    } catch { /* skip */ }
  }
  if (roots.length) lines.push("Root pages:\n" + roots.join("\n"));
  for (const [section, sectionUrls] of sections.entries()) {
    lines.push(`\nSection /${section} (${sectionUrls.length} pages):`);
    lines.push(sectionUrls.slice(0, 10).join("\n"));
    if (sectionUrls.length > 10) lines.push(`  ... and ${sectionUrls.length - 10} more`);
  }
  return lines.join("\n");
}

// ── Robots.txt parser ──────────────────────────────────────────────────────────

function robotsToText(robotsTxt: string, origin: string): string {
  const lines = [`robots.txt for ${origin}`, ""];
  const sitemapLines = robotsTxt.match(/^sitemap:.*$/gim) ?? [];
  if (sitemapLines.length) lines.push("Sitemaps declared:\n" + sitemapLines.join("\n"), "");
  const disallowLines = robotsTxt.match(/^Disallow:.*$/gim) ?? [];
  if (disallowLines.length) lines.push("Disallowed paths (private/protected areas):\n" + disallowLines.slice(0, 40).join("\n"), "");
  const allowLines = robotsTxt.match(/^Allow:.*$/gim) ?? [];
  if (allowLines.length) lines.push("Explicitly allowed paths:\n" + allowLines.slice(0, 20).join("\n"));
  return lines.join("\n");
}

// ── Sub-page discovery ─────────────────────────────────────────────────────────

function discoverSubPageUrls(html: string, base: string): string[] {
  const origin = new URL(base).origin;
  const seen = new Set<string>();
  const results: string[] = [];

  // Priority path patterns to look for
  const PRIORITY_PATTERNS = [
    /\/about/i, /\/team/i, /\/people/i, /\/staff/i,
    /\/services/i, /\/products/i, /\/solutions/i, /\/offerings/i,
    /\/blog/i, /\/news/i, /\/articles/i, /\/press/i, /\/media/i,
    /\/contact/i, /\/mission/i, /\/values/i, /\/impact/i, /\/work/i,
    /\/projects/i, /\/portfolio/i, /\/programmes/i, /\/programs/i,
  ];

  const hrefRe = /\bhref=["']([^"'#?]+)["']/gi;
  for (const m of html.matchAll(hrefRe)) {
    const href = m[1].trim();
    let resolved: string;
    try {
      resolved = new URL(href, base).href;
    } catch { continue; }
    if (!resolved.startsWith(origin)) continue;  // same domain only
    if (resolved === base || seen.has(resolved)) continue;
    seen.add(resolved);
    if (PRIORITY_PATTERNS.some((p) => p.test(resolved))) {
      results.push(resolved);
    }
  }

  // Also try common paths even if not linked
  for (const path of ["/about", "/team", "/services", "/blog", "/news", "/contact", "/products", "/mission", "/impact"]) {
    const url = `${origin}${path}`;
    if (!seen.has(url)) { seen.add(url); results.push(url); }
  }

  return results.slice(0, 8);
}

async function fetchSubPage(url: string): Promise<SubPage | null> {
  const raw = await safeText(url, 6000);
  if (!raw) return null;
  if (!raw.includes("<html") && !raw.includes("<body") && !raw.includes("<p")) return null;
  const titleM = raw.match(/<title[^>]*>([^<]+)<\/title>/i);
  const title = titleM ? innerText(titleM[1]).slice(0, 120) : url;
  const text = extractArticleContent(raw);
  if (!text || text.length < 100) return null;
  const wordCount = text.trim().split(/\s+/).length;
  return { url, title, text: text.slice(0, 8000), wordCount };
}

// ── Linked data file discovery ──────────────────────────────────────────────────

function discoverDataFiles(html: string, base: string): string[] {
  const seen = new Set<string>();
  const results: string[] = [];
  const dataExts = /\.(json|csv|xml|geojson|jsonld)(\?|$)/i;
  for (const m of html.matchAll(/href=["']([^"']+)["']/gi)) {
    const url = resolveUrl(base, m[1]);
    if (url && dataExts.test(url) && !seen.has(url)) {
      seen.add(url);
      results.push(url);
    }
  }
  return results.slice(0, 5);
}

async function fetchDataFile(url: string): Promise<LinkedFile | null> {
  const ext = url.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  const type = (["json", "csv", "xml", "rss"].includes(ext) ? ext : "json") as LinkedFile["type"];
  const raw = await safeText(url, 6000);
  if (!raw || raw.length < 20) return null;
  let content = raw.slice(0, 20000);
  if (type === "json") {
    try {
      content = JSON.stringify(JSON.parse(raw), null, 2).slice(0, 20000);
    } catch { /* keep raw */ }
  }
  const filename = url.split("/").pop()?.split("?")[0] || `data-file.${ext}`;
  const wordCount = content.trim().split(/\s+/).length;
  return { url, filename, type, content, wordCount };
}

// ── Sitemap URL discovery ──────────────────────────────────────────────────────

function extractSitemapUrlFromRobots(robotsTxt: string, origin: string): string | null {
  const m = robotsTxt.match(/^sitemap:\s*(.+)$/im);
  if (m?.[1]) {
    const url = m[1].trim();
    try { new URL(url); return url; } catch { return `${origin}${url}`; }
  }
  return null;
}

// ── Main route ────────────────────────────────────────────────────────────────

router.post("/scrape", async (req, res) => {
  const { url, apiKey, endpointUrl } = req.body as {
    url?: string;
    apiKey?: string;
    endpointUrl?: string;
  };

  const targetUrl = endpointUrl ?? url;
  if (!targetUrl) return res.status(400).json({ error: "url or endpointUrl required" });

  let parsedUrl: URL;
  try { parsedUrl = new URL(targetUrl); }
  catch { return res.status(400).json({ error: "Invalid URL" }); }

  const origin = parsedUrl.origin;
  const extraHeaders: Record<string, string> = {};
  if (apiKey) extraHeaders["Authorization"] = `Bearer ${apiKey}`;

  // ── Phase 1: Fetch the main page ────────────────────────────────────────────
  const mainRes = await safeFetch(targetUrl, 20000, extraHeaders);
  if (!mainRes) return res.status(502).json({ error: "Fetch failed: connection timeout or refused" });
  if (!mainRes.ok) return res.status(502).json({ error: `HTTP ${mainRes.status} from ${targetUrl}` });

  const contentType = mainRes.headers.get("content-type") ?? "";
  let rawText: string;
  try { rawText = await mainRes.text(); }
  catch (e) { return res.status(502).json({ error: `Failed to read body: ${(e as Error).message}` }); }

  let text: string;
  let title: string = parsedUrl.hostname;
  let images: ScrapedImage[] = [];
  let audioItems: ScrapedMedia[] = [];
  let videoItems: ScrapedMedia[] = [];

  const isJson =
    contentType.includes("application/json") ||
    rawText.trimStart().startsWith("{") ||
    rawText.trimStart().startsWith("[");

  if (isJson) {
    try { text = JSON.stringify(JSON.parse(rawText), null, 2); }
    catch { text = rawText; }
  } else {
    const titleM = rawText.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (titleM) title = innerText(titleM[1]).slice(0, 120);

    const rawImageUrls = extractImages(rawText, targetUrl);
    audioItems = extractAudio(rawText, targetUrl);
    videoItems = extractVideos(rawText, targetUrl);

    const downloadCandidates = rawImageUrls.filter((img) => !/\.svg(\?|$)/i.test(img.url)).slice(0, 10);
    const downloadResults = await Promise.allSettled(downloadCandidates.map((img) => fetchImageAsBase64(img.url)));
    for (let i = 0; i < downloadCandidates.length; i++) {
      const candidate = downloadCandidates[i];
      const result = downloadResults[i];
      if (result.status === "fulfilled" && result.value) {
        images.push({
          url: candidate.url, alt: candidate.alt,
          filename: candidate.url.split("/").pop()?.split("?")[0] || `image-${i + 1}`,
          dataUrl: result.value.dataUrl, mimeType: result.value.mimeType, size: result.value.size,
        });
      }
    }
    for (const img of rawImageUrls.filter((r) => /\.svg(\?|$)/i.test(r.url)).slice(0, 3)) {
      images.push({ url: img.url, alt: img.alt, mimeType: "image/svg+xml" });
    }
    text = extractArticleContent(rawText);
  }

  if (text.length > 200000) text = text.slice(0, 200000) + "\n\n[truncated]";
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;

  // ── Phase 2: Deep extraction (parallel) ────────────────────────────────────
  // Only for HTML pages — skip JSON/API responses
  let structuredData: string | null = null;
  let metaText: string | null = null;
  let robotsText: string | null = null;
  let sitemapResult: { url: string; urls: string[]; text: string } | null = null;
  let feeds: ScrapedFeed[] = [];
  let subPages: SubPage[] = [];
  let linkedFiles: LinkedFile[] = [];

  if (!isJson && rawText.includes("<html")) {
    // JSON-LD structured data — from the already-fetched page (synchronous)
    structuredData = extractJsonLd(rawText);
    const meta = extractMeta(rawText);
    metaText = metaToText(meta);

    const feedUrls = extractFeedUrls(rawText, targetUrl);
    const subPageUrls = discoverSubPageUrls(rawText, targetUrl);
    const dataFileUrls = discoverDataFiles(rawText, targetUrl);

    // All deep fetches in parallel
    const [
      robotsRaw,
      sitemapRaw,
      ...parallelResults
    ] = await Promise.all([
      // robots.txt
      safeText(`${origin}/robots.txt`, 6000),
      // sitemap.xml (first try /sitemap.xml, then /sitemap_index.xml)
      safeText(`${origin}/sitemap.xml`, 8000).then((r) => r ?? safeText(`${origin}/sitemap_index.xml`, 6000)),
      // RSS/Atom feeds (max 3)
      ...feedUrls.slice(0, 3).map((fu) => safeText(fu, 6000)),
      // Sub-pages (max 6)
      ...subPageUrls.slice(0, 6).map((su) => fetchSubPage(su)),
      // Data files (max 4)
      ...dataFileUrls.slice(0, 4).map((du) => fetchDataFile(du)),
    ]);

    // Parse robots.txt
    if (robotsRaw) {
      robotsText = robotsToText(robotsRaw, origin);
      // Check robots.txt for sitemap reference if /sitemap.xml failed
      if (!sitemapRaw) {
        const altSitemapUrl = extractSitemapUrlFromRobots(robotsRaw, origin);
        if (altSitemapUrl) {
          const altRaw = await safeText(altSitemapUrl, 6000);
          if (altRaw) {
            const urls = parseSitemap(altRaw);
            if (urls.length > 0) {
              sitemapResult = { url: altSitemapUrl, urls, text: sitemapToText(altSitemapUrl, urls) };
            }
          }
        }
      }
    }

    // Parse sitemap
    if (sitemapRaw && !sitemapResult) {
      const sitemapUrl = `${origin}/sitemap.xml`;
      const urls = parseSitemap(sitemapRaw);
      if (urls.length > 0) {
        sitemapResult = { url: sitemapUrl, urls, text: sitemapToText(sitemapUrl, urls) };
      }
    }

    // Parse feeds, sub-pages, data files from parallel results
    let idx = 0;
    const feedResults = parallelResults.slice(idx, idx + feedUrls.slice(0, 3).length) as (string | null)[];
    idx += feedUrls.slice(0, 3).length;
    const subPageResults = parallelResults.slice(idx, idx + subPageUrls.slice(0, 6).length) as (SubPage | null)[];
    idx += subPageUrls.slice(0, 6).length;
    const dataFileResults = parallelResults.slice(idx) as (LinkedFile | null)[];

    for (let i = 0; i < feedResults.length; i++) {
      const raw = feedResults[i];
      if (!raw) continue;
      const parsed = parseFeed(raw, feedUrls[i]);
      if (parsed) feeds.push(parsed);
    }

    subPages = subPageResults.filter((p): p is SubPage => !!p);
    linkedFiles = dataFileResults.filter((f): f is LinkedFile => !!f);
  }

  // ── Persist main scrape to SQLite ───────────────────────────────────────────
  try {
    await db.insert(scrapedPages).values({
      id: randomUUID(),
      url: targetUrl,
      title,
      fullText: text,
      wordCount,
      charCount,
      contentType: contentType || null,
      images: JSON.stringify(images.map(({ dataUrl: _d, ...rest }) => rest)),
      audio: JSON.stringify(audioItems),
      videos: JSON.stringify(videoItems),
    }).onConflictDoUpdate({
      target: scrapedPages.url,
      set: {
        title, fullText: text, wordCount, charCount,
        contentType: contentType || null,
        images: JSON.stringify(images.map(({ dataUrl: _d, ...rest }) => rest)),
        audio: JSON.stringify(audioItems),
        videos: JSON.stringify(videoItems),
        scrapedAt: new Date().toISOString(),
      },
    });
  } catch (dbErr) {
    console.error("[scrape] DB save failed:", dbErr);
  }

  return res.json({
    text, title, wordCount, charCount, contentType, targetUrl,
    images, audio: audioItems, videos: videoItems,
    // Deep extraction results
    structuredData,
    metaText,
    robotsText,
    sitemap: sitemapResult ? {
      url: sitemapResult.url,
      pageCount: sitemapResult.urls.length,
      text: sitemapResult.text,
    } : null,
    feeds: feeds.map((f) => ({ ...f, text: feedToText(f) })),
    subPages,
    linkedFiles,
  });
});

export default router;
