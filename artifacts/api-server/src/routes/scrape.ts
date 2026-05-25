import { Router } from "express";

const router = Router();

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

    text = rawText
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/&#\d+;/gi, " ")
      .replace(/&[a-z]+;/gi, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  if (text.length > 200000) {
    text = text.slice(0, 200000) + "\n\n[truncated — content exceeded 200 KB]";
  }

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;

  return res.json({ text, title, wordCount, charCount, contentType, targetUrl });
});

export default router;
