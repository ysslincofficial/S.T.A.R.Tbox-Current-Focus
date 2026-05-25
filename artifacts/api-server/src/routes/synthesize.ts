import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

function getOpenAI() {
  return new OpenAI({
    apiKey: process.env["GROQ_API_KEY"],
    baseURL: "https://api.groq.com/openai/v1",
  });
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

// ── POST /synthesize ──────────────────────────────────────────────────────────
// Accepts an array of frameworks and makes ONE batched AI call for all of them.
// Backward-compatible: also accepts a single `framework` string.

router.post("/synthesize", async (req, res) => {
  const { content, frameworks, framework, context } = req.body as {
    content: string;
    frameworks?: string[];
    framework?: string;
    context?: string;
  };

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

  // Build one combined prompt block for all frameworks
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

  try {
    const maxTokens = Math.min(4096, frameworkList.length * 500 + 500);

    const stream = await getOpenAI().chat.completions.create({
      model: "llama-3.3-70b-versatile",
      max_completion_tokens: maxTokens,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: true,
    });

    let fullResponse = "";
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        fullResponse += delta;
        res.write(`data: ${JSON.stringify({ chunk: delta })}\n\n`);
      }
    }

    const jsonMatch = fullResponse.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      try {
        const cards = JSON.parse(jsonMatch[0]);
        res.write(`data: ${JSON.stringify({ done: true, cards })}\n\n`);
      } catch {
        res.write(`data: ${JSON.stringify({ done: true, cards: [] })}\n\n`);
      }
    } else {
      res.write(`data: ${JSON.stringify({ done: true, cards: [] })}\n\n`);
    }
    res.end();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    req.log.error({ err }, "Synthesis error");
    res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
    res.end();
  }
});

router.get("/frameworks", (_req, res) => {
  res.json({ frameworks: Object.keys(CULTURAL_FRAMEWORKS) });
});

export default router;
