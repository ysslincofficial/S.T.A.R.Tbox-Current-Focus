import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

// Groq is OpenAI-compatible — just swap base URL and key
const openai = new OpenAI({
  apiKey: process.env["GROQ_API_KEY"],
  baseURL: "https://api.groq.com/openai/v1",
});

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

router.post("/synthesize", async (req, res) => {
  const { content, framework, context } = req.body as {
    content: string;
    framework: string;
    context?: string;
  };

  if (!content || !framework) {
    res.status(400).json({ error: "content and framework are required" });
    return;
  }

  const frameworkInstruction = CULTURAL_FRAMEWORKS[framework] ?? `Apply the ${framework} analytical framework.`;

  const systemPrompt = `You are a cultural intelligence synthesis engine for a regional community development platform. 
Your role is to analyse information through diverse cultural, philosophical, and sociological frameworks — drawing from the full breadth of human experience across traditions, geographies, languages, and time.

You must return ONLY a valid JSON array of insight cards. No other text.

Each card has this shape:
{
  "id": "unique-string",
  "title": "short insight title (5-8 words)",
  "lens": "the framework name",
  "finding": "2-3 sentence key finding from this cultural perspective",
  "action": "concrete recommended action (1-2 sentences)",
  "tension": "a tension or complexity this lens surfaces (1 sentence)"
}

Return between 3 and 6 cards. Each card should surface a genuinely different insight — not repetitions of the same point.`;

  // Keep well within Groq free-tier limits (12 000 TPM total = input + output).
  // System prompt ≈ 200 tokens, framework instruction ≈ 100, content budget ≈ 2 500 tokens
  // (~3 500 chars), max output 1 500 tokens → total request ≈ 4 300 tokens.
  const truncatedContent = content.slice(0, 3500);

  const userPrompt = `Framework: ${framework}
Framework instruction: ${frameworkInstruction}
${context ? `Additional context: ${context.slice(0, 500)}` : ""}

Content to analyse:
${truncatedContent}

Return the insight cards as a JSON array.`;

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

    let fullResponse = "";
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        fullResponse += delta;
        res.write(`data: ${JSON.stringify({ chunk: delta })}\n\n`);
      }
    }

    // Parse and send the final cards
    const jsonMatch = fullResponse.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const cards = JSON.parse(jsonMatch[0]);
      res.write(`data: ${JSON.stringify({ done: true, cards })}\n\n`);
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
