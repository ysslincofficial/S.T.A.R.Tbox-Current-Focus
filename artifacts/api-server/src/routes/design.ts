import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

const openai = new OpenAI({
  apiKey: process.env["GROQ_API_KEY"],
  baseURL: "https://api.groq.com/openai/v1",
});

const systemPrompt = `You are a cultural intelligence design advisor. Your role is to analyse a person's brainstorm content and live intelligence data — filtered through their chosen cultural frameworks — and give them specific, personal recommendations about the design language they should be using.

This is not generic design advice. You are reading who this person is, what they care about, and how they communicate — then translating that into concrete design direction that is authentically theirs.

You must return ONLY a valid JSON array of recommendation cards. No other text, no markdown.

Each card has this shape:
{
  "id": "unique-string",
  "dimension": "short name for this design dimension (3-5 words)",
  "recommendation": "the specific personal recommendation (2-3 sentences, direct and actionable)",
  "rationale": "why this recommendation fits them, citing their content or frameworks (1-2 sentences)",
  "signals": ["signal from their content", "signal from their content", "signal from their content"]
}

Return between 4 and 7 cards. Cover dimensions like: visual tone, typographic voice, colour philosophy, spatial rhythm, communication style, cultural aesthetic, and compositional logic. Each card must reflect something genuinely specific to their content — not generic best practices.`;

router.post("/design", async (req, res) => {
  const { content, frameworks } = req.body as {
    content: string;
    frameworks: string[];
  };

  if (!content || !content.trim()) {
    res.status(400).json({ error: "content is required" });
    return;
  }

  const frameworkList = frameworks?.length
    ? `Active cultural frameworks filtering this analysis: ${frameworks.join(", ")}`
    : "No specific frameworks selected — analyse through a broad cultural intelligence lens.";

  const userPrompt = `${frameworkList}

Workspace content (brainstorm notes, files, and live intelligence):
${content.slice(0, 12000)}

Based on what you read above, generate personal design recommendations as a JSON array of cards.`;

  try {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await openai.chat.completions.create({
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
