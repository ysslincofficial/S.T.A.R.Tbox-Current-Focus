import { Router } from "express";
import { db, scrapedPages } from "@workspace/db";
import { randomUUID } from "crypto";

const router = Router();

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

async function fetchImageAsBase64(url: string): Promise<{ dataUrl: string; mimeType: string; size: number } | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; STARTbox/1.0)" },
    });
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    if (buffer.byteLength < 512) return null;
    if (buffer.byteLength > 3 * 1024 * 1024) return null;
    const mimeType = (res.headers.get("content-type") ?? "image/jpeg").split(";")[0].trim();
    if (!mimeType.startsWith("image/")) return null;
    const base64 = Buffer.from(buffer).toString("base64");
    return { dataUrl: `data:${mimeType};base64,${base64}`, mimeType, size: buffer.byteLength };
  } catch {
    return null;
  }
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

  const ogMatch = html.match(
    /<meta[^>]+(?:property=["']og:image["'][^>]+content=["']([^"']+)["']|content=["']([^"']+)["'][^>]+property=["']og:image["'])[^>]*\/?>/i
  );
  if (ogMatch) addUrl(ogMatch[1] ?? ogMatch[2] ?? "", "OG Image");

  const twitterMatch = html.match(
    /<meta[^>]+(?:name=["']twitter:image["'][^>]+content=["']([^"']+)["']|content=["']([^"']+)["'][^>]+name=["']twitter:image["'])[^>]*\/?>/i
  );
  if (twitterMatch) addUrl(twitterMatch[1] ?? twitterMatch[2] ?? "", "Twitter Card");

  const imgTagRe = /<img\b[^>]+>/gi;
  const srcRe = /\bsrc=["']([^"'\s>]+)["']/i;
  const altRe = /\balt=["']([^"']*)["']/i;
  const srcsetRe = /\bsrcset=["']([^"']+)["']/i;
  for (const imgTag of html.matchAll(imgTagRe)) {
    const tag = imgTag[0];
    const srcM = tag.match(srcRe);
    const altM = tag.match(altRe);
    const alt = altM?.[1] || undefined;
    if (srcM?.[1]) {
      addUrl(srcM[1], alt);
    } else {
      const ssM = tag.match(srcsetRe);
      if (ssM?.[1]) {
        const firstSrc = ssM[1].trim().split(/[\s,]+/)[0];
        if (firstSrc) addUrl(firstSrc, alt);
      }
    }
  }

  const sourceRe = /<source\b[^>]+srcset=["']([^"']+)["'][^>]*>/gi;
  for (const m of html.matchAll(sourceRe)) {
    const firstSrc = m[1].trim().split(/[\s,]+/)[0];
    if (firstSrc) addUrl(firstSrc);
  }

  const relImgM = html.match(/<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["'][^>]*\/?>/i);
  if (relImgM) addUrl(relImgM[1]);

  return results.filter((r) => /\.(jpg|jpeg|png|gif|webp|svg|avif|bmp|ico)(\?|$)/i.test(r.url) || r.alt === "OG Image" || r.alt === "Twitter Card");
}

function extractAudio(html: string, base: string): ScrapedMedia[] {
  const seen = new Set<string>();
  const results: ScrapedMedia[] = [];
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

  for (const m of html.matchAll(/href=["']([^"']+\.(?:mp3|ogg|wav|aac|m4a|flac|opus)(?:\?[^"']*)?)["']/gi)) {
    const url = resolveUrl(base, m[1]);
    if (url && !seen.has(url)) { seen.add(url); results.push({ url, mimeType: audioMime(url) }); }
  }

  return results.slice(0, 6);
}

function extractVideos(html: string, base: string): ScrapedMedia[] {
  const seen = new Set<string>();
  const results: ScrapedMedia[] = [];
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

  for (const m of html.matchAll(/href=["']([^"']+\.(?:mp4|webm|mov|m4v)(?:\?[^"']*)?)["']/gi)) {
    const url = resolveUrl(base, m[1]);
    if (url && !seen.has(url)) { seen.add(url); results.push({ url, mimeType: videoMime(url) }); }
  }

  return results.slice(0, 6);
}

/**
 * Deep article content extractor.
 * Tries <article>/<main> first, then falls back to collecting headings,
 * paragraphs, and list items across the full HTML for richer output.
 */
function extractArticleContent(html: string): string {
  // Strip scripts, styles, nav, header, footer noise first
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(nav|header|footer|aside)[^>]*>[\s\S]*?<\/\1>/gi, "");

  // Try to isolate the article/main region
  const articleMatch = cleaned.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  const mainMatch = cleaned.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const region = articleMatch?.[1] ?? mainMatch?.[1] ?? cleaned;

  function innerText(tag: string): string {
    return tag
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
      .replace(/&#\d+;/gi, " ").replace(/&[a-z]+;/gi, " ")
      .replace(/\s+/g, " ").trim();
  }

  // Headings
  const headings: string[] = [];
  for (const m of region.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi)) {
    const t = innerText(m[2]);
    if (t.length > 1) headings.push(t);
  }

  // Paragraphs (min 30 chars to skip noise)
  const paragraphs: string[] = [];
  for (const m of region.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
    const t = innerText(m[1]);
    if (t.length >= 30) paragraphs.push(t);
  }

  // List items (min 15 chars)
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

  // Last resort: strip everything
  return region
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

router.post("/scrape", async (req, res) => {
  const { url, apiKey, endpointUrl } = req.body as {
    url?: string;
    apiKey?: string;
    endpointUrl?: string;
  };

  const targetUrl = endpointUrl ?? url;
  if (!targetUrl) {
    return res.status(400).json({ error: "url or endpointUrl required" });
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(targetUrl);
  } catch {
    return res.status(400).json({ error: "Invalid URL" });
  }

  const headers: Record<string, string> = {
    "User-Agent": "Mozilla/5.0 (compatible; STARTbox/1.0)",
    "Accept": "text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
  };

  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      headers,
      signal: controller.signal,
      redirect: "follow",
    });
  } catch (err) {
    clearTimeout(timeoutId);
    const msg = err instanceof Error ? err.message : String(err);
    return res.status(502).json({ error: `Fetch failed: ${msg}` });
  } finally {
    clearTimeout(timeoutId);
  }

  const contentType = response.headers.get("content-type") ?? "";
  let rawText: string;
  try {
    rawText = await response.text();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return res.status(502).json({ error: `Failed to read response body: ${msg}` });
  }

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
    try {
      const parsed = JSON.parse(rawText) as unknown;
      text = JSON.stringify(parsed, null, 2);
    } catch {
      text = rawText;
    }
  } else {
    const titleMatch = rawText.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (titleMatch) title = titleMatch[1].trim().slice(0, 120);

    // Extract media before stripping HTML
    const rawImageUrls = extractImages(rawText, targetUrl);
    audioItems = extractAudio(rawText, targetUrl);
    videoItems = extractVideos(rawText, targetUrl);

    // Download images in parallel (cap at 10, skip SVG for download)
    const downloadCandidates = rawImageUrls
      .filter((img) => !/\.svg(\?|$)/i.test(img.url))
      .slice(0, 10);

    const downloadResults = await Promise.allSettled(
      downloadCandidates.map((img) => fetchImageAsBase64(img.url))
    );

    for (let i = 0; i < downloadCandidates.length; i++) {
      const candidate = downloadCandidates[i];
      const result = downloadResults[i];
      if (result.status === "fulfilled" && result.value) {
        images.push({
          url: candidate.url,
          alt: candidate.alt,
          filename: candidate.url.split("/").pop()?.split("?")[0] || `image-${i + 1}`,
          dataUrl: result.value.dataUrl,
          mimeType: result.value.mimeType,
          size: result.value.size,
        });
      }
    }

    // Also include SVGs as URL references
    for (const img of rawImageUrls.filter((r) => /\.svg(\?|$)/i.test(r.url)).slice(0, 3)) {
      images.push({ url: img.url, alt: img.alt, mimeType: "image/svg+xml" });
    }

    // Deep article extraction (structured headings + paragraphs + lists)
    text = extractArticleContent(rawText);
  }

  if (text.length > 200000) {
    text = text.slice(0, 200000) + "\n\n[truncated — content exceeded 200 KB]";
  }

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;

  // Persist scrape results to SQLite (non-blocking — don't fail the response on DB error)
  try {
    await db
      .insert(scrapedPages)
      .values({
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
      })
      .onConflictDoUpdate({
        target: scrapedPages.url,
        set: {
          title,
          fullText: text,
          wordCount,
          charCount,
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
  });
});

export default router;
