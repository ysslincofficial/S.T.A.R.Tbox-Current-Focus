import { Router, type IRouter } from "express";
import { Mistral } from "@mistralai/mistralai";

const router: IRouter = Router();

function getMistral() {
  return new Mistral({ apiKey: process.env["MISTRAL_API_KEY"] });
}

const CARD_PROMPTS: Record<string, string> = {
  "images": `You are a visual art director for digital products. You receive synthesised intelligence pulled from multiple workspace panels — brainstorm content, cultural framework insights, ecosystem scores, integration data, and location context. Use ALL of it to generate highly specific image direction recommendations. Cover: photography style (documentary, editorial, lifestyle, abstract, etc.), illustration style if relevant (flat, isometric, hand-drawn, collage, etc.), image treatment and filters, the emotional register images should carry, subject matter and composition, what to avoid. Every recommendation must cite which panel signal informed it.`,

  "fonts": `You are a typography director for digital products. You receive synthesised intelligence from multiple workspace panels — brainstorm content, cultural framework insights, ecosystem scores, integration data, and location context. Use ALL of it to recommend specific font pairings and a typographic system. For each recommendation, name actual font families (use Google Fonts or widely available typefaces). Cover: display/heading typeface with weight recommendations, body text typeface with size and line-height, accent typeface if needed, typographic scale, letter-spacing guidance. Every recommendation must cite which panel signal informed it.`,

  "layouts": `You are a digital product layout director. You receive synthesised intelligence from multiple workspace panels — brainstorm content, cultural framework insights, ecosystem scores, integration data, and location context. Use ALL of it to generate specific layout system recommendations. Cover: grid system (columns, gutters, margins), primary layout pattern, spacing scale and rhythm, visual hierarchy approach, how content should flow, responsive priorities, what layout patterns to avoid. Every recommendation must cite which panel signal informed it.`,

  "styles": `You are a visual design systems director. You receive synthesised intelligence from multiple workspace panels — brainstorm content, cultural framework insights, ecosystem scores, integration data, and location context. Use ALL of it to define a specific visual style system. Cover: primary colour palette (provide specific hex values), secondary and accent colours, colour usage rules, border radius system (with specific values), shadow and elevation style, icon style direction, overall aesthetic system name and description, what visual styles to avoid. Every recommendation must cite which panel signal informed it.`,
};

const BASE_SYSTEM_PROMPT = `You must return ONLY a valid JSON array of recommendation cards. No other text, no markdown, no code fences.

Each card has this exact shape:
{
  "id": "unique-kebab-string",
  "dimension": "short name for this specific design dimension (3-5 words)",
  "recommendation": "specific, actionable recommendation with real values, font names, hex codes, or examples (2-3 sentences)",
  "rationale": "why this fits — cite the specific panel signal that informed it (1-2 sentences)",
  "signals": ["panel signal that informed this", "another specific signal", "another specific signal"]
}

Return between 4 and 6 cards. Each card must cover a distinctly different aspect. Be specific — no generic advice.`;

router.post("/design", async (req, res) => {
  const { context, cardType } = req.body as {
    context: string;
    cardType: string;
  };

  if (!context || !context.trim()) {
    res.status(400).json({ error: "context is required" });
    return;
  }

  const roleInstruction = CARD_PROMPTS[cardType] ?? CARD_PROMPTS["styles"];
  const systemPrompt = `${roleInstruction}\n\n${BASE_SYSTEM_PROMPT}`;

  const userPrompt = `Here is the synthesised workspace intelligence from all panels:

${context}

Generate ${cardType} design recommendation cards as a JSON array. Cite the specific panel signals (framework insights, ecosystem scores, integration data, location, etc.) that informed each recommendation.`;

  try {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await getMistral().chat.stream({
      model: "mistral-large-latest",
      maxTokens: 2048,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    let fullResponse = "";
    for await (const event of stream) {
      const delta = event.data.choices[0]?.delta?.content;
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
