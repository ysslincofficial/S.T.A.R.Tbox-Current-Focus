import { timingSafeEqual } from "node:crypto";
import { Router, type IRouter } from "express";
import {
  abortError,
  getAiProvider,
  getAiStatus,
  normalizeAiError,
} from "../lib/ai-provider.js";
import { validate } from "../lib/validate.js";
import { synthesizeSchema } from "../lib/validation.js";

const router: IRouter = Router();

interface InsightCard {
  id: string;
  title: string;
  lens: string;
  finding: string;
  action: string;
  tension: string;
}

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function sanitizeCards(value: unknown): InsightCard[] {
  if (!Array.isArray(value)) return [];
  const cards: InsightCard[] = [];

  for (const item of value) {
    if (cards.length >= 18) break;
    if (typeof item !== "object" || item === null) continue;
    const record = item as Record<string, unknown>;
    const title = asText(record.title).slice(0, 160);
    const finding = asText(record.finding).slice(0, 1200);
    if (!title || !finding) continue;

    cards.push({
      id: asText(record.id).slice(0, 120) || `card-${cards.length + 1}`,
      title,
      lens: asText(record.lens).slice(0, 120) || "Analysis",
      finding,
      action: asText(record.action).slice(0, 800),
      tension: asText(record.tension).slice(0, 800),
    });
  }

  return cards;
}

function parseCards(response: string): InsightCard[] {
  const trimmed = response.trim();
  if (trimmed.startsWith("[")) {
    try {
      const cards = sanitizeCards(JSON.parse(trimmed));
      if (cards.length > 0) return cards;
    } catch {}
  }

  for (const match of response.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)) {
    try {
      const cards = sanitizeCards(JSON.parse(match[1] ?? ""));
      if (cards.length > 0) return cards;
    } catch {
      continue;
    }
  }

  const start = response.indexOf("[");
  const end = response.lastIndexOf("]");
  if (start !== -1 && end > start) {
    try {
      return sanitizeCards(JSON.parse(response.slice(start, end + 1)));
    } catch {
      return [];
    }
  }

  return [];
}

const CULTURAL_FRAMEWORKS: Record<string, string> = {
  "Systems Thinking": "Analyse through the lens of interconnected systems, feedback loops, leverage points, and emergent behaviour. Look for non-linear relationships and unintended consequences.",
  "Ubuntu": "Apply the African philosophical framework of Ubuntu — 'I am because we are'. Centre communal identity, collective wellbeing, relational ethics, and shared humanity over individualism.",
  "Ikigai": "Use the Japanese concept of Ikigai — the intersection of what you love, what you are good at, what the world needs, and what you can be paid for — to find purpose and sustainable direction.",
  "Indigenous Knowledge Systems": "Ground analysis in indigenous epistemologies: oral traditions, place-based knowledge, intergenerational wisdom, reciprocal relationships with land and community, and non-linear conceptions of time.",
  "Spiral Dynamics": "Apply the developmental psychology framework of Spiral Dynamics, examining the value systems (vMemes) present — from survival/tribal through to systemic/holistic — and how they shape collective behaviour.",
  "Appreciative Inquiry": "Use Appreciative Inquiry — focus on what is working, what gives life, and what is possible. Identify the positive core and build from strength rather than deficit.",
  "Cultural Dimensions (Hofstede)": "Analyse through Hofstede's cultural dimensions: power distance, individualism vs collectivism, uncertainty avoidance, long-term orientation, and indulgence vs restraint.",
  "Regenerative Design": "Apply regenerative design principles — move beyond sustainability to actively restoring social, ecological, and economic systems. Look for patterns that renew and evolve.",
  "Confucian Ethics": "Apply Confucian frameworks of relational ethics, social harmony, hierarchical respect, continuous self-improvement, and the role of ritual in maintaining social order.",
  "Complexity Theory": "Use complexity theory — examine the system as a complex adaptive system with emergent properties, self-organisation, non-linearity, and sensitivity to initial conditions.",
  "Decolonial Analysis": "Apply a decolonial lens — identify colonial structures, power asymmetries, epistemic hierarchies, and extractive relationships. Centre voices and knowledge systems that have been historically marginalised.",
  "Feminist Economics": "Analyse through feminist economics — surface unpaid care work, gendered labour markets, reproductive economies, and the intersectional impacts of economic structures on different communities.",
};

// Backward-compatible: also accepts a single `framework` string.

router.post("/synthesize", validate(synthesizeSchema), async (req, res) => {
  const { content, frameworks, framework, context } = req.body;

  const frameworkList: string[] =
    frameworks?.length
      ? frameworks
      : framework
      ? [framework]
      : ["Systems Thinking"];

  if (!content) {
    res.status(400).json({ error: "content is required" });
    return;
  }

  const frameworkBlocks = frameworkList
    .map((fw) => {
      const instruction =
        CULTURAL_FRAMEWORKS[fw] ?? `Apply the ${fw} analytical framework.`;
      return `=== ${fw} ===\n${instruction}`;
    })
    .join("\n\n");

  const systemPrompt = `You are a cultural intelligence synthesis engine for a regional community development platform.
Your role is to analyse information through multiple cultural, philosophical, and sociological frameworks simultaneously.

Return ONLY a valid JSON array of insight cards. No other text, no markdown, no explanation.

Each card must follow this exact shape:
{
  "id": "unique-kebab-string",
  "title": "short insight title (5-8 words)",
  "lens": "the exact framework name as provided",
  "finding": "2-3 sentence key finding from this cultural perspective",
  "action": "concrete recommended action (1-2 sentences)",
  "tension": "a tension or complexity this lens surfaces (1 sentence)"
}

Return 2-3 cards per framework. Each card must surface a genuinely different insight — not repetitions.
Total: ${frameworkList.length * 2}–${frameworkList.length * 3} cards covering ALL frameworks listed.`;

  // Content budget: cap per framework to stay within token limits
  const charBudget = Math.min(6000, Math.floor(9000 / frameworkList.length) * frameworkList.length);
  const truncatedContent = content.slice(0, charBudget);

  const userPrompt = `Analyse the content below through ALL of the following frameworks. Return cards for every framework listed.

FRAMEWORKS TO APPLY:
${frameworkBlocks}
${context ? `\nAdditional context: ${context.slice(0, 400)}\n` : ""}
CONTENT TO ANALYSE:
${truncatedContent}

Return all insight cards as a single JSON array covering every framework above.`;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const provider = getAiProvider();
  const controller = new AbortController();
  const onClose = (): void => {
    if (!res.writableEnded) controller.abort(abortError(provider.name));
  };
  res.on("close", onClose);

  try {
    const maxTokens = Math.min(4096, frameworkList.length * 500 + 500);

    let fullResponse = "";
    for await (const event of provider.streamCompletion({
      model: provider.model,
      maxTokens,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      signal: controller.signal,
    })) {
      fullResponse += event.delta;
      res.write(`data: ${JSON.stringify({ chunk: event.delta })}\n\n`);
    }

    const cards = parseCards(fullResponse);
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ done: true, cards })}\n\n`);
      res.end();
    }
  } catch (err) {
    const normalized = normalizeAiError(err, provider.name);
    if (normalized.code === "ai_aborted") {
      req.log.info({ code: normalized.code }, "Synthesis request aborted");
      if (!res.writableEnded) res.end();
      return;
    }

    req.log.error({ err, code: normalized.code }, "Synthesis error");
    const event: { error: string; code: string; retryAfterMs?: number } = {
      error: normalized.message,
      code: normalized.code,
    };
    if (typeof normalized.retryAfterMs === "number" && Number.isFinite(normalized.retryAfterMs)) {
      event.retryAfterMs = Math.min(30_000, Math.max(100, Math.round(normalized.retryAfterMs)));
    }
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
      res.end();
    }
  } finally {
    res.off("close", onClose);
  }
});

function statusAuthorized(req: { get(name: string): string | undefined }): boolean {
  const token = process.env["API_ACCESS_TOKEN"]?.trim();
  if (!token) return true;
  const header = req.get("authorization");
  const presented = header?.startsWith("Bearer ")
    ? header.slice(7).trim()
    : req.get("x-api-key")?.trim();
  if (!presented) return false;
  const a = Buffer.from(presented);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

router.get("/ai/status", (req, res) => {
  if (!statusAuthorized(req)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  res.json(getAiStatus());
});

router.get("/frameworks", (_req, res) => {
  res.json({ frameworks: Object.keys(CULTURAL_FRAMEWORKS) });
});

export default router;
