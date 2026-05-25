import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

function getOpenAI() {
  return new OpenAI({
    apiKey: process.env["GROQ_API_KEY"],
    baseURL: "https://api.groq.com/openai/v1",
  });
}

const CARD_PROMPTS: Record<string, string> = {
  "cultural-intelligence": `You are a cultural intelligence design advisor. Analyse the workspace content through the active cultural frameworks and generate design recommendations that are rooted in the specific cultural traditions, philosophies, and knowledge systems the user has selected. Every recommendation must be traceable to a cultural framework — Ubuntu, Confucian ethics, Indigenous knowledge, Spiral Dynamics, etc. Surface how those traditions should shape the user's visual choices.`,

  "personal-style": `You are a personal design intelligence advisor. Analyse the workspace content to understand who this person is — their values, how they think, what they care about — and generate design recommendations that express their authentic personal aesthetic. This is about their individual visual identity, not generic best practice. Every recommendation must reflect something specific you read in their content.`,

  "tone-voice": `You are a communication and typographic design advisor. Analyse the workspace content to understand how this person communicates — the register they use, the rhythm of their language, the complexity of their ideas — and generate design recommendations for how their visual language should express that voice. Cover typographic choices, content hierarchy, density, pacing, and the visual grammar that reflects how they speak and write.`,

  "location-standards": `You are a culturally-informed regional design advisor. Based on the workspace content and any location or regional context you can infer, generate design recommendations grounded in the visual standards, aesthetic conventions, and cultural norms of the relevant place(s). Consider colour meaning by region, typographic conventions, spatial preferences, and what reads as appropriate and resonant in that cultural geography.`,
};

const BASE_SYSTEM_PROMPT = `You must return ONLY a valid JSON array of recommendation cards. No other text, no markdown.

Each card has this shape:
{
  "id": "unique-string",
  "dimension": "short name for this design dimension (3-5 words)",
  "recommendation": "the specific personal recommendation (2-3 sentences, direct and actionable)",
  "rationale": "why this recommendation fits them, citing their content or frameworks (1-2 sentences)",
  "signals": ["signal from their content", "signal from their content", "signal from their content"]
}

Return between 4 and 6 cards. Each card must surface a genuinely different insight — not repetitions of the same point.`;

router.post("/design", async (req, res) => {
  const { content, frameworks, cardType } = req.body as {
    content: string;
    frameworks: string[];
    cardType: string;
  };

  if (!content || !content.trim()) {
    res.status(400).json({ error: "content is required" });
    return;
  }

  const roleInstruction = CARD_PROMPTS[cardType] ?? CARD_PROMPTS["personal-style"];
  const systemPrompt = `${roleInstruction}\n\n${BASE_SYSTEM_PROMPT}`;

  const frameworkList = frameworks?.length
    ? `Active cultural frameworks: ${frameworks.join(", ")}`
    : "No specific frameworks selected — analyse through a broad cultural intelligence lens.";

  const userPrompt = `${frameworkList}

Workspace content (brainstorm notes, files, and live intelligence):
${content.slice(0, 12000)}

Generate the recommendation cards as a JSON array.`;

  try {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await getOpenAI().chat.completions.create({
      model: "llama-3.3-70b-versatile",
      max_completion_tokens: 4096,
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
        res.write(`data: ${JSON.stringify({ error: "Failed to parse recommendations" })}\n\n`);
      }
    } else {
      res.write(`data: ${JSON.stringify({ error: "No recommendations returned" })}\n\n`);
    }
    res.end();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    req.log.error({ err }, "Design intelligence error");
    res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
    res.end();
  }
});

export default router;
