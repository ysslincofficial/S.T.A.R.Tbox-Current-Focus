import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

const openai = new OpenAI({
  apiKey: process.env["GROQ_API_KEY"],
  baseURL: "https://api.groq.com/openai/v1",
});

const SOURCE_PROMPTS: Record<string, string> = {
  pulse: "Monitor the internet for live signals — news headlines, social media trends, emerging discourse, public sentiment, and current events. Surface what is happening right now that is relevant to the content.",
  scraper: "Extract structured intelligence from web sources — statistics, quotes, data points, organizational mentions, and factual claims that appear in public sources related to the content.",
  webhooks: "Identify real-time event signals — triggers, state changes, notifications, and system events that are occurring in systems relevant to this content.",
  "data-sync": "Surface data-layer intelligence — records, patterns, metrics, and synced information from external systems relevant to this content.",
  auth: "Identify access patterns, identity signals, and stakeholder information relevant to this content.",
  "org-structure": `Analyse the workspace content — including what frameworks this person uses, how they think, what they store, and how they interact with information — and recommend exactly ONE of the following three organizational sort modes for their inventory: 'alpha' (A-Z alphabetical), 'date' (chronological, newest first), or 'type' (grouped by file/item type). You MUST include the exact word 'alpha', 'date', or 'type' in lowercase in your response. Explain in 2-3 sentences why this specific mode fits how this person processes and organizes their world, referencing their actual content and active frameworks. Be specific and personal — not generic.`,
};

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

  const sourceInstruction = SOURCE_PROMPTS[sourceType] ??
    `Generate relevant live intelligence findings for this source type: ${sourceName}.`;

  const systemPrompt = `You are a live intelligence gathering AI for a cultural intelligence platform.
Given brainstorm content about a topic, you generate relevant live intelligence findings as if you had just searched the web and monitored live data streams.

Source type: ${sourceName}
Instruction: ${sourceInstruction}

Generate 4-6 concrete, specific findings. Write as plain paragraphs, one per finding. Be specific, current, and grounded in what would realistically be found for this source type given the content. Do not use bullet points or headers — just clear paragraph intelligence entries.`;

  const userPrompt = `Brainstorm content to find intelligence for:

${content.slice(0, 6000)}

Generate live ${sourceName} intelligence findings relevant to this content.`;

  try {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await openai.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      max_completion_tokens: 1500,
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

router.post("/categorize", async (req, res) => {
  const { content, region } = req.body as {
    content: string;
    region: { id: string; label: string; frameworks: Array<{ id: string; label: string }> };
  };

  if (!content || !region) {
    res.status(400).json({ error: "content and region are required" });
    return;
  }

  const frameworkList = region.frameworks.map((f) => `  - id: "${f.id}", label: "${f.label}"`).join("\n");

  const systemPrompt = `You are a cultural framework categorization AI. 
Given content, identify which specific frameworks from the provided list are most relevant.
Return ONLY valid JSON — no other text, no markdown.
Shape: {"suggestedIds": ["id1", "id2"], "rationale": "one concise sentence explaining relevance"}
Select 2-4 most relevant framework IDs. Only include IDs that are in the provided list.`;

  const userPrompt = `Region: ${region.label}

Available frameworks:
${frameworkList}

Content to categorize:
${content.slice(0, 5000)}

Return JSON with suggestedIds and rationale.`;

  try {
    const response = await openai.chat.completions.create({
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
    req.log.error({ err }, "Categorize error");
    res.status(500).json({ suggestedIds: [], rationale: "" });
  }
});

export default router;
