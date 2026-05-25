import { Router, type IRouter } from "express";
import OpenAI from "openai";
import {
  extractTopics,
  detectRegion,
  fetchWikipedia,
  fetchDuckDuckGo,
  fetchWorldBank,
  fetchCountryData,
  formatForAI,
  type FetchedSource,
} from "../lib/web-fetch.js";

const router: IRouter = Router();

function getOpenAI() {
  return new OpenAI({
    apiKey: process.env["GROQ_API_KEY"],
    baseURL: "https://api.groq.com/openai/v1",
  });
}

// ── Gather real web data per integration type ────────────────────────────────

async function gatherRealData(
  topics: string[],
  sourceType: string,
  content: string,
): Promise<FetchedSource[]> {
  const primary = topics[0] ?? "community development";
  const secondary = topics[1] ?? primary;

  // Detect geographic region from content for region-aware data pulls
  const region = detectRegion(content);
  const regionLabel = region?.label ?? "";
  const wbCode = region?.wbCode ?? "WLD";

  // Build region-aware queries
  const regionalQuery = regionLabel
    ? `${primary} ${regionLabel}`
    : primary;

  switch (sourceType) {
    case "pulse": {
      // Live signals & trends: Wikipedia current + DuckDuckGo news + regional wiki
      const [wiki1, ddg, wiki2] = await Promise.all([
        fetchWikipedia(primary),
        fetchDuckDuckGo(`${regionalQuery} news trends 2024 2025`),
        regionLabel ? fetchWikipedia(`${secondary} ${regionLabel}`) : Promise.resolve([] as FetchedSource[]),
      ]);
      return [...wiki1, ...ddg, ...wiki2].slice(0, 8);
    }

    case "scraper": {
      // Structured data & statistics: Wikipedia + DuckDuckGo stats + World Bank
      const [wiki1, ddg, wb] = await Promise.all([
        fetchWikipedia(regionalQuery),
        fetchDuckDuckGo(`${regionalQuery} statistics data research facts`),
        fetchWorldBank(wbCode),
      ]);
      return [...wiki1, ...ddg, ...wb].slice(0, 8);
    }

    case "webhooks": {
      // Programs, initiatives & events: Wikipedia orgs + DuckDuckGo programs
      const [wiki1, ddg, wiki2] = await Promise.all([
        fetchWikipedia(`${primary} organizations programs`),
        fetchDuckDuckGo(`${regionalQuery} community programs initiatives funding`),
        fetchWikipedia(secondary),
      ]);
      return [...wiki1, ...ddg, ...wiki2].slice(0, 8);
    }

    case "data-sync": {
      // Market metrics & economic data: World Bank regional + DuckDuckGo market data
      const [wiki, ddg, wb, country] = await Promise.all([
        fetchWikipedia(`${primary} economy market`),
        fetchDuckDuckGo(`${regionalQuery} market data economic indicators metrics`),
        fetchWorldBank(wbCode),
        // If we detected a specific country, get its profile too
        region && content.length > 50
          ? fetchCountryData(regionLabel.split(" ")[0])
          : Promise.resolve([] as FetchedSource[]),
      ]);
      return [...wiki, ...ddg, ...wb, ...country].slice(0, 9);
    }

    case "auth": {
      // Key organizations & stakeholders
      const [wiki1, ddg, wiki2] = await Promise.all([
        fetchWikipedia(`${primary} organizations leaders stakeholders`),
        fetchDuckDuckGo(`${regionalQuery} key organizations NGO government stakeholders`),
        fetchWikipedia(secondary),
      ]);
      return [...wiki1, ...ddg, ...wiki2].slice(0, 8);
    }

    default: {
      const [wiki, ddg] = await Promise.all([
        fetchWikipedia(regionalQuery),
        fetchDuckDuckGo(regionalQuery),
      ]);
      return [...wiki, ...ddg].slice(0, 7);
    }
  }
}

// ── Source type labels ────────────────────────────────────────────────────────

const TYPE_LABEL: Record<string, string> = {
  pulse: "Live Signals & Current Trends",
  scraper: "Data, Statistics & Research",
  webhooks: "Programs, Initiatives & Events",
  "data-sync": "Market Metrics & Economic Data",
  auth: "Key Organizations & Stakeholders",
};

// ── POST /integrate ───────────────────────────────────────────────────────────

router.post("/integrate", async (req, res) => {
  const { content, sourceType, sourceName } = req.body as {
    content: string;
    sourceType: string;
    sourceName: string;
  };

  if (!content || !sourceType) {
    res.status(400).json({ error: "content and sourceType are required" });
    return;
  }

  // Special types that analyse workspace content rather than fetching web data
  const internalTypes = new Set(["org-structure", "marketplace"]);
  if (internalTypes.has(sourceType)) {
    return handleInternalType(req, res, content, sourceType, sourceName);
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    // 1. Extract key topics from user content
    const topics = extractTopics(content);

    // 2. Fetch REAL data from free public sources
    const realData = await gatherRealData(topics, sourceType, content);
    const sourcesText = formatForAI(realData);
    const typeLabel = TYPE_LABEL[sourceType] ?? sourceName;
    const region = detectRegion(content);

    const systemPrompt = `You are an intelligence analyst for a cultural intelligence platform. You synthesize VERIFIED data fetched in real time from public sources including Wikipedia, World Bank, DuckDuckGo, and REST Countries.

Your rules:
1. Only state facts that appear in the provided source data. Do NOT invent statistics, names, organisations, or claims.
2. Write 4–6 short intelligence findings as plain paragraphs (no bullet points, no headers).
3. Each finding MUST cite its source by name: e.g. "According to Wikipedia…", "World Bank data (${region?.label ?? "global"}) shows…", "REST Countries confirms…"
4. Make each finding actionable — explain what it means for the user's specific project and context.
5. If source data is limited for a topic, acknowledge that and work with what was retrieved.
6. Where data is regionally specific (African, Asian, Latin American, etc.), prioritise that regional context over generic Western defaults.`;

    const userPrompt = `REAL DATA RETRIEVED FROM PUBLIC SOURCES
Topics searched: ${topics.join(", ")}${region ? `\nRegion detected: ${region.label} (World Bank code: ${region.wbCode})` : ""}

${sourcesText}

---
USER PROJECT CONTENT:
${content.slice(0, 900)}

---
Intelligence type needed: ${typeLabel}

Synthesize the retrieved data above into 4–6 actionable ${typeLabel} intelligence findings for this project. Every factual claim must be grounded in the source data above and cite the source.`;

    const stream = await getOpenAI().chat.completions.create({
      model: "llama-3.3-70b-versatile",
      max_completion_tokens: 900,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        res.write(`data: ${JSON.stringify({ chunk: delta })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    req.log.error({ err }, "Integration error");
    res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
    res.end();
  }
});

// ── Internal / AI-only types (no web fetch needed) ───────────────────────────

async function handleInternalType(
  req: Parameters<Parameters<typeof router.post>[1]>[0],
  res: Parameters<Parameters<typeof router.post>[1]>[1],
  content: string,
  sourceType: string,
  sourceName: string,
) {
  const INTERNAL_PROMPTS: Record<string, string> = {
    "org-structure": `Analyse the workspace content — including what frameworks this person uses, how they think, what they store, and how they interact with information — and recommend exactly ONE of the following three organisational sort modes for their inventory: 'alpha' (A-Z alphabetical), 'date' (chronological, newest first), or 'type' (grouped by file/item type). You MUST include the exact word 'alpha', 'date', or 'type' in lowercase in your response. Explain in 2–3 sentences why this specific mode fits how this person processes and organises their world, referencing their actual content and active frameworks.`,
    "marketplace": `Analyse the workspace content and surface 3–4 specific actionable marketplace or partnership opportunities directly relevant to the project. Be specific about organisations, platforms, or networks that would be a natural fit.`,
  };

  const instruction = INTERNAL_PROMPTS[sourceType] ??
    `Generate 3–4 relevant intelligence findings for source type: ${sourceName}.`;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = await getOpenAI().chat.completions.create({
      model: "llama-3.3-70b-versatile",
      max_completion_tokens: 600,
      messages: [
        { role: "system", content: instruction },
        { role: "user", content: content.slice(0, 3000) },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) res.write(`data: ${JSON.stringify({ chunk: delta })}\n\n`);
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    req.log.error({ err }, "Internal integration error");
    res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
    res.end();
  }
}

// ── POST /categorize ─────────────────────────────────────────────────────────

router.post("/categorize", async (req, res) => {
  const { content, region } = req.body as {
    content: string;
    region: { id: string; label: string; frameworks: Array<{ id: string; label: string }> };
  };

  if (!content || !region) {
    res.status(400).json({ error: "content and region are required" });
    return;
  }

  const frameworkList = region.frameworks
    .map((f) => `  - id: "${f.id}", label: "${f.label}"`)
    .join("\n");

  const systemPrompt = `You are a cultural framework categorisation AI.
Given content, identify which specific frameworks from the provided list are most relevant.
Return ONLY valid JSON — no other text, no markdown.
Shape: {"suggestedIds": ["id1", "id2"], "rationale": "one concise sentence explaining relevance"}
Select 2–4 most relevant framework IDs. Only include IDs that are in the provided list.`;

  const userPrompt = `Region: ${region.label}

Available frameworks:
${frameworkList}

Content to categorise:
${content.slice(0, 5000)}

Return JSON with suggestedIds and rationale.`;

  try {
    const response = await getOpenAI().chat.completions.create({
      model: "llama-3.3-70b-versatile",
      max_completion_tokens: 300,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: false,
    });

    const raw = response.choices[0]?.message?.content ?? "{}";
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      res.json({ suggestedIds: [], rationale: "" });
      return;
    }
    const parsed = JSON.parse(jsonMatch[0]) as { suggestedIds: string[]; rationale: string };
    const validIds = (parsed.suggestedIds ?? []).filter((id: string) =>
      region.frameworks.some((f) => f.id === id)
    );
    res.json({ suggestedIds: validIds, rationale: parsed.rationale ?? "" });
  } catch (err) {
    req.log.error({ err }, "Categorise error");
    res.status(500).json({ suggestedIds: [], rationale: "" });
  }
});

export default router;
