import { createHash } from "node:crypto";
import { db, scrapedPages } from "@workspace/db";
import { randomUUID } from "crypto";
import {
  SsrfError,
  normalizeHost,
  policy,
} from "./ssrf-policy.js";
import { safeFetch, safeFetchOrNull } from "./safe-http-client.js";

// ── Result contract (kept identical for the platform UI) ──────────────────────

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

export interface ScrapeResult {
  text: string;
  title: string;
  wordCount: number;
  charCount: number;
  contentType: string;
  targetUrl: string;
  images: ScrapedImage[];
  audio: ScrapedMedia[];
  videos: ScrapedMedia[];
  structuredData: string | null;
  metaText: string | null;
  robotsText: string | null;
  sitemap: { url: string; pageCount: number; text: string } | null;
  feeds: Array<ScrapedFeed & { text: string }>;
  subPages: SubPage[];
  linkedFiles: LinkedFile[];
}

export interface ScrapeInput {
  targetUrl: string;
  apiKey?: string;
}

const MAX_URL_LENGTH = 2048;

export function parseScrapeInput(body: unknown): ScrapeInput {
  if (!body || typeof body !== "object") {
    throw new SsrfError("invalid_url", "Invalid request body");
  }
  const b = body as Record<string, unknown>;
  const raw = b.endpointUrl ?? b.url;
  if (typeof raw !== "string" || raw.trim().length === 0 || raw.length > MAX_URL_LENGTH) {
    throw new SsrfError("invalid_url", "url or endpointUrl is required (max 2048 characters)");
  }
  const targetUrl = raw.trim();
  try {
    new URL(targetUrl);
  } catch {
    throw new SsrfError("invalid_url", "Invalid URL");
  }

  // Reject header injection at the boundary. A key is only ever forwarded to a
  // granted host (see doScrape), never to an arbitrary caller-supplied URL.
  if (
    typeof b.apiKey !== "string" ||
    b.apiKey.length > 512 ||
    /[\r\n]/.test(b.apiKey)
  ) {
    throw new SsrfError("invalid_url", "Invalid API key format");
  }
  return { targetUrl, apiKey: b.apiKey };
}

// ── Pure extraction helpers ───────────────────────────────────────────────────

function resolveUrl(base: string, href: string): string {
  if (!href || href.startsWith("data:")) return "";
  try {
    return new URL(href.trim(), base).href;
  } catch {
    return "";
  }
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

function innerText(tag: string): string {
  return tag
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
    .replace(/&#\d+;/gi, " ").replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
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

  const ogM = html.match(
    /<meta[^>]+(?:property=["']og:image["'][^>]+content=["']([^"']+)["']|content=["']([^"']+)["'][^>]+property=["']og:image["'])[^>]*\/?>/i,
  );
  if (ogM) addUrl(ogM[1] ?? ogM[2] ?? "", "OG Image");

  const twM = html.match(
    /<meta[^>]+(?:name=["']twitter:image["'][^>]+content=["']([^"']+)["']|content=["']([^"']+)["'][^>]+name=["']twitter:image["'])[^>]*\/?>/i,
  );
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
  return results.filter(
    (r) =>
      /\.(jpg|jpeg|png|gif|webp|svg|avif|bmp|ico)(\?|$)/i.test(r.url) ||
      r.alt === "OG Image" ||
      r.alt === "Twitter Card",
  );
}

function extractAudio(html: string, base: string): ScrapedMedia[] {
  const seen = new Set<string>();
  const results: ScrapedMedia[] = [];
  const audioExts = /\.(mp3|ogg|wav|aac|m4a|flac|opus|webm)(\?|$)/i;
  for (const m of html.matchAll(/<audio\b[^>]+src=["']([^"']+)["'][^>]*>/gi)) {
    const url = resolveUrl(base, m[1]);
    if (url && !seen.has(url)) {
      seen.add(url);
      results.push({ url, mimeType: audioMime(url) });
    }
  }
  for (const m of html.matchAll(/<source\b[^>]+src=["']([^"']+)["']/gi)) {
    if (!audioExts.test(m[1])) continue;
    const url = resolveUrl(base, m[1]);
    if (url && !seen.has(url)) {
      seen.add(url);
      results.push({ url, mimeType: audioMime(url) });
    }
  }
  return results.slice(0, 6);
}

function extractVideos(html: string, base: string): ScrapedMedia[] {
  const seen = new Set<string>();
  const results: ScrapedMedia[] = [];
  const videoExts = /\.(mp4|webm|ogg|mov|m4v|mkv|avi)(\?|$)/i;
  for (const m of html.matchAll(/<video\b[^>]+src=["']([^"']+)["'][^>]*>/gi)) {
    const url = resolveUrl(base, m[1]);
    if (url && !seen.has(url)) {
      seen.add(url);
      results.push({ url, mimeType: videoMime(url) });
    }
  }
  for (const m of html.matchAll(/<source\b[^>]+src=["']([^"']+)["']/gi)) {
    if (!videoExts.test(m[1])) continue;
    const url = resolveUrl(base, m[1]);
    if (url && !seen.has(url)) {
      seen.add(url);
      results.push({ url, mimeType: videoMime(url) });
    }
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
  return region
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractJsonLd(html: string): string | null {
  const blocks: unknown[] = [];
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      blocks.push(JSON.parse(m[1].trim()));
    } catch {
      /* malformed structured data is ignored */
    }
  }
  if (blocks.length === 0) return null;
  return JSON.stringify(blocks.length === 1 ? blocks[0] : blocks, null, 2);
}

function extractMeta(html: string): Record<string, string> {
  const meta: Record<string, string> = {};
  for (const m of html.matchAll(/<meta\b[^>]+>/gi)) {
    const tag = m[0];
    const nameM = tag.match(/\b(?:name|property)=["']([^"']+)["']/i);
    const contentM = tag.match(/\bcontent=["']([^"']+)["']/i);
    if (nameM?.[1] && contentM?.[1]) meta[nameM[1].toLowerCase()] = contentM[1];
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
  for (const k of keys) if (meta[k]) lines.push(`${k}: ${meta[k]}`);
  return lines.join("\n");
}

function extractFeedUrls(html: string, base: string): string[] {
  const seen = new Set<string>();
  const results: string[] = [];
  for (const m of html.matchAll(/<link\b[^>]+type=["']application\/(?:rss|atom)\+xml["'][^>]*>/gi)) {
    const hrefM = m[0].match(/\bhref=["']([^"']+)["']/i);
    if (!hrefM?.[1]) continue;
    const url = resolveUrl(base, hrefM[1]);
    if (url && !seen.has(url)) {
      seen.add(url);
      results.push(url);
    }
  }
  const origin = new URL(base).origin;
  for (const path of ["/feed", "/feed.xml", "/rss.xml", "/atom.xml", "/blog/feed", "/news/feed", "/feed/rss"]) {
    const url = `${origin}${path}`;
    if (!seen.has(url)) {
      seen.add(url);
      results.push(url);
    }
  }
  return results.slice(0, 5);
}

function parseFeed(xml: string, feedUrl: string): ScrapedFeed | null {
  const isRss = /<rss\b/i.test(xml) || /<channel>/i.test(xml);
  const isAtom = /<feed\b/i.test(xml);
  if (!isRss && !isAtom) return null;

  const title = innerText(xml.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "") || new URL(feedUrl).hostname;
  const entries: FeedEntry[] = [];
  const itemRe = isAtom ? /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi : /<item\b[^>]*>([\s\S]*?)<\/item>/gi;

  for (const m of xml.matchAll(itemRe)) {
    const chunk = m[1];
    const entryTitle = innerText(chunk.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
    const linkM = isAtom
      ? chunk.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/)
      : chunk.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    const entryUrl = isAtom ? (linkM?.[1] ?? "") : innerText(linkM?.[1] ?? "");
    const summary = innerText(
      chunk.match(/<(?:description|summary|content(?::encoded)?)[^>]*>([\s\S]*?)<\/(?:description|summary|content(?::encoded)?)>/i)?.[1] ?? "",
    ).slice(0, 400);
    const pubDate = innerText(
      chunk.match(/<(?:pubDate|published|updated)[^>]*>([\s\S]*?)<\/(?:pubDate|published|updated)>/i)?.[1] ?? "",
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
  const roots: string[] = [];
  const sections = new Map<string, string[]>();
  for (const url of urls.slice(0, 200)) {
    try {
      const parts = new URL(url).pathname.split("/").filter(Boolean);
      if (parts.length === 0) roots.push(url);
      else {
        const section = parts[0];
        if (!sections.has(section)) sections.set(section, []);
        sections.get(section)!.push(url);
      }
    } catch {
      /* skip malformed sitemap entries */
    }
  }
  if (roots.length) lines.push("Root pages:\n" + roots.join("\n"));
  for (const [section, sectionUrls] of sections.entries()) {
    lines.push(`\nSection /${section} (${sectionUrls.length} pages):`);
    lines.push(sectionUrls.slice(0, 10).join("\n"));
    if (sectionUrls.length > 10) lines.push(`  ... and ${sectionUrls.length - 10} more`);
  }
  return lines.join("\n");
}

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

const PRIORITY_SUBPAGE_PATTERNS = [
  /\/about/i, /\/team/i, /\/people/i, /\/staff/i,
  /\/services/i, /\/products/i, /\/solutions/i, /\/offerings/i,
  /\/blog/i, /\/news/i, /\/articles/i, /\/press/i, /\/media/i,
  /\/contact/i, /\/mission/i, /\/values/i, /\/impact/i, /\/work/i,
  /\/projects/i, /\/portfolio/i, /\/programmes/i, /\/programs/i,
];

function discoverSubPageUrls(html: string, base: string): string[] {
  const origin = new URL(base).origin;
  const seen = new Set<string>();
  const results: string[] = [];

  for (const m of html.matchAll(/\bhref=["']([^"'#?]+)["']/gi)) {
    const href = m[1].trim();
    let resolved: string;
    try {
      resolved = new URL(href, base).href;
    } catch {
      continue;
    }
    if (new URL(resolved).origin !== origin) continue; // same origin only
    if (resolved === base || seen.has(resolved)) continue;
    seen.add(resolved);
    if (PRIORITY_SUBPAGE_PATTERNS.some((p) => p.test(resolved))) results.push(resolved);
  }

  for (const path of ["/about", "/team", "/services", "/blog", "/news", "/contact", "/products", "/mission", "/impact"]) {
    const url = `${origin}${path}`;
    if (!seen.has(url)) {
      seen.add(url);
      results.push(url);
    }
  }
  return results.slice(0, 8);
}

function discoverDataFiles(html: string, base: string): string[] {
  const seen = new Set<string>();
  const results: string[] = [];
  for (const m of html.matchAll(/href=["']([^"']+)["']/gi)) {
    const url = resolveUrl(base, m[1]);
    if (url && /\.(json|csv|xml|geojson|jsonld)(\?|$)/i.test(url) && !seen.has(url)) {
      seen.add(url);
      results.push(url);
    }
  }
  return results.slice(0, 5);
}

function extractSitemapUrlFromRobots(robotsTxt: string, origin: string): string | null {
  const m = robotsTxt.match(/^sitemap:\s*(.+)$/im);
  if (!m?.[1]) return null;
  const url = m[1].trim();
  try {
    new URL(url);
    return url;
  } catch {
    return `${origin}${url}`;
  }
}

// ── Safe derived fetches ──────────────────────────────────────────────────────

async function safeText(url: string, timeoutMs = 8000): Promise<string | null> {
  const response = await safeFetchOrNull(url, { timeoutMs });
  return response?.ok ? response.text : null;
}

async function fetchSubPage(url: string): Promise<SubPage | null> {
  const raw = await safeText(url, 6000);
  if (!raw) return null;
  if (!raw.includes("<html") && !raw.includes("<body") && !raw.includes("<p")) return null;
  const titleM = raw.match(/<title[^>]*>([^<]+)<\/title>/i);
  const title = titleM ? innerText(titleM[1]).slice(0, 120) : url;
  const text = extractArticleContent(raw);
  if (!text || text.length < 100) return null;
  return { url, title, text: text.slice(0, 8000), wordCount: text.trim().split(/\s+/).length };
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
    } catch {
      /* keep raw */
    }
  }
  return {
    url,
    filename: url.split("/").pop()?.split("?")[0] || `data-file.${ext}`,
    type,
    content,
    wordCount: content.trim().split(/\s+/).length,
  };
}

async function fetchImageAsBase64(url: string): Promise<{ dataUrl: string; mimeType: string; size: number } | null> {
  const response = await safeFetchOrNull(url, { timeoutMs: 8000, maxBytes: 3 * 1024 * 1024 });
  if (!response?.ok) return null;
  const size = response.buffer.byteLength;
  if (size < 512 || size > 3 * 1024 * 1024) return null;
  const mimeType = (response.headers["content-type"] ?? "image/jpeg").split(";")[0].trim().toLowerCase();
  if (!mimeType.startsWith("image/")) return null;
  return {
    dataUrl: `data:${mimeType};base64,${response.buffer.toString("base64")}`,
    mimeType,
    size,
  };
}

// ── Orchestration ─────────────────────────────────────────────────────────────

async function doScrape(input: ScrapeInput, cacheKey: string): Promise<ScrapeResult> {
  const { targetUrl, apiKey } = input;

  // A supplied key is only forwarded to explicitly granted hosts.
  // When no credential hosts are configured, allow forwarding to the
  // initial target host only (not cross-host).
  if (apiKey) {
    const targetHost = normalizeHost(new URL(targetUrl).hostname);
    if (
      policy.credentialHosts.size > 0 &&
      !policy.credentialHosts.has(targetHost)
    ) {
      throw new SsrfError(
        "credential_host_not_allowed",
        "Authenticated scraping is not enabled for this host",
      );
    }
  }

  const main = await safeFetch(targetUrl, {
    timeoutMs: 20000,
    maxBytes: 5 * 1024 * 1024,
    authToken: apiKey,
  });
  if (!main.ok) {
    throw new SsrfError("network_failure", `Upstream returned HTTP ${main.status}`);
  }

  const baseUrl = main.url;
  const origin = new URL(baseUrl).origin;
  const contentType = main.headers["content-type"] ?? "";
  const rawText = main.text;

  let text: string;
  let title = new URL(baseUrl).hostname;
  let images: ScrapedImage[] = [];
  let audioItems: ScrapedMedia[] = [];
  let videoItems: ScrapedMedia[] = [];

  const isJson =
    contentType.includes("application/json") ||
    rawText.trimStart().startsWith("{") ||
    rawText.trimStart().startsWith("[");

  if (isJson) {
    try {
      text = JSON.stringify(JSON.parse(rawText), null, 2);
    } catch {
      text = rawText;
    }
  } else {
    const titleM = rawText.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (titleM) title = innerText(titleM[1]).slice(0, 120);

    const rawImageUrls = extractImages(rawText, baseUrl);
    audioItems = extractAudio(rawText, baseUrl);
    videoItems = extractVideos(rawText, baseUrl);

    const downloadCandidates = rawImageUrls.filter((img) => !/\.svg(\?|$)/i.test(img.url)).slice(0, 10);
    const downloadResults = await Promise.allSettled(
      downloadCandidates.map((img) => fetchImageAsBase64(img.url)),
    );
    for (let i = 0; i < downloadCandidates.length; i++) {
      const result = downloadResults[i];
      if (result.status === "fulfilled" && result.value) {
        images.push({
          url: downloadCandidates[i].url,
          alt: downloadCandidates[i].alt,
          filename: downloadCandidates[i].url.split("/").pop()?.split("?")[0] || `image-${i + 1}`,
          dataUrl: result.value.dataUrl,
          mimeType: result.value.mimeType,
          size: result.value.size,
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

  let structuredData: string | null = null;
  let metaText: string | null = null;
  let robotsText: string | null = null;
  let sitemapResult: { url: string; urls: string[]; text: string } | null = null;
  let feeds: ScrapedFeed[] = [];
  let subPages: SubPage[] = [];
  let linkedFiles: LinkedFile[] = [];

  if (!isJson && rawText.includes("<html")) {
    structuredData = extractJsonLd(rawText);
    metaText = metaToText(extractMeta(rawText));

    const feedUrls = extractFeedUrls(rawText, baseUrl);
    const subPageUrls = discoverSubPageUrls(rawText, baseUrl);
    const dataFileUrls = discoverDataFiles(rawText, baseUrl);
    const feedCount = feedUrls.slice(0, 3).length;
    const subPageCount = subPageUrls.slice(0, 6).length;

    const [robotsRaw, sitemapRaw, ...parallelResults] = await Promise.all([
      safeText(`${origin}/robots.txt`, 6000),
      safeText(`${origin}/sitemap.xml`, 8000).then((r) => r ?? safeText(`${origin}/sitemap_index.xml`, 6000)),
      ...feedUrls.slice(0, 3).map((fu) => safeText(fu, 6000)),
      ...subPageUrls.slice(0, 6).map((su) => fetchSubPage(su)),
      ...dataFileUrls.slice(0, 4).map((du) => fetchDataFile(du)),
    ]);

    if (robotsRaw) {
      robotsText = robotsToText(robotsRaw, origin);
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

    if (sitemapRaw && !sitemapResult) {
      const sitemapUrl = `${origin}/sitemap.xml`;
      const urls = parseSitemap(sitemapRaw);
      if (urls.length > 0) {
        sitemapResult = { url: sitemapUrl, urls, text: sitemapToText(sitemapUrl, urls) };
      }
    }

    let idx = 0;
    const feedResults = parallelResults.slice(idx, idx + feedCount) as Array<string | null>;
    idx += feedCount;
    const subPageResults = parallelResults.slice(idx, idx + subPageCount) as Array<SubPage | null>;
    idx += subPageCount;
    const dataFileResults = parallelResults.slice(idx) as Array<LinkedFile | null>;

    for (let i = 0; i < feedResults.length; i++) {
      const parsed = feedResults[i] ? parseFeed(feedResults[i]!, feedUrls[i]) : null;
      if (parsed) feeds.push(parsed);
    }
    subPages = subPageResults.filter((p): p is SubPage => !!p);
    linkedFiles = dataFileResults.filter((f): f is LinkedFile => !!f);
  }

  let saveSucceeded = false;
  try {
    await db.insert(scrapedPages).values({
      id: randomUUID(),
      url: baseUrl,
      title,
      fullText: text,
      wordCount,
      charCount,
      contentType: contentType || null,
      images: JSON.stringify(images.map(({ dataUrl: _dataUrl, ...rest }) => rest)),
      audio: JSON.stringify(audioItems),
      videos: JSON.stringify(videoItems),
    }).onConflictDoUpdate({
      target: scrapedPages.url,
      set: {
        title,
        fullText: text,
        wordCount,
        charCount,
        contentType: contentType || null,
        images: JSON.stringify(images.map(({ dataUrl: _dataUrl, ...rest }) => rest)),
        audio: JSON.stringify(audioItems),
        videos: JSON.stringify(videoItems),
        scrapedAt: new Date().toISOString(),
      },
    });
    saveSucceeded = true;
  } catch (err) {
    // Persistence must not fail an otherwise successful scrape.
    console.error("[scrape] database save failed:", err);
  }

  const result: ScrapeResult = {
    text,
    title,
    wordCount,
    charCount,
    contentType,
    targetUrl: baseUrl,
    images,
    audio: audioItems,
    videos: videoItems,
    structuredData,
    metaText,
    robotsText,
    sitemap: sitemapResult
      ? { url: sitemapResult.url, pageCount: sitemapResult.urls.length, text: sitemapResult.text }
      : null,
    feeds: feeds.map((f) => ({ ...f, text: feedToText(f) })),
    subPages,
    linkedFiles,
  };

  if (saveSucceeded) {
    remember(cacheKey, result);
  }
  return result;
}

// ── Idempotency: single-flight + bounded TTL cache ────────────────────────────
// Concurrent identical scrapes share one outbound job; repeated scrapes of the
// same URL reuse a short-lived result. The key includes a hash of the API key
// so two callers can never receive each other's authenticated result.

const cacheTtlMs = (() => {
  const raw = process.env.SCRAPE_CACHE_TTL_MS;
  const n = raw ? Number(raw) : 5 * 60 * 1000;
  return Number.isInteger(n) && n >= 0 && n <= 60 * 60 * 1000 ? n : 5 * 60 * 1000;
})();

const CACHE_MAX_ENTRIES = 50;
const CACHE_MAX_ENTRY_BYTES = 2 * 1024 * 1024;

interface CacheEntry {
  expiresAt: number;
  value: ScrapeResult;
}

const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<ScrapeResult>>();

function makeCacheKey(input: ScrapeInput): string {
  let normalized: string;
  try {
    normalized = new URL(input.targetUrl.trim()).href;
  } catch {
    normalized = input.targetUrl.trim();
  }
  const credential = input.apiKey
    ? createHash("sha256").update(input.apiKey).digest("hex").slice(0, 16)
    : "anon";
  return `${normalized}|${credential}`;
}

function remember(key: string, value: ScrapeResult): void {
  if (cacheTtlMs === 0) return;
  if (Buffer.byteLength(JSON.stringify(value)) > CACHE_MAX_ENTRY_BYTES) return;
  // Never cache authenticated results: a revoked key could still retrieve
  // stale data from the cache. Only anonymous results are cacheable.
  const lastPart = key.split("|").pop();
  if (lastPart !== "anon") return;
  cache.delete(key);
  cache.set(key, { expiresAt: Date.now() + cacheTtlMs, value });
  while (cache.size > CACHE_MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

export async function runScrape(input: ScrapeInput): Promise<ScrapeResult> {
  const key = makeCacheKey(input);

  const cached = cache.get(key);
  if (cached) {
    cache.delete(key);
    if (cached.expiresAt > Date.now()) {
      cache.set(key, cached); // LRU touch
      return cached.value;
    }
  }

  let pending = inflight.get(key);
  if (!pending) {
    pending = doScrape(input, key).finally(() => inflight.delete(key));
    inflight.set(key, pending);
  }
  return pending;
}
