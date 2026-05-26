import { Router, type IRouter } from "express";
import { Mistral } from "@mistralai/mistralai";

const router: IRouter = Router();

function getMistral() {
  return new Mistral({ apiKey: process.env["MISTRAL_API_KEY"] });
}

const CARD_PROMPTS: Record<string, string> = {
  "images": `You are a visual art direction advisor for digital products. Analyse the workspace content and generate highly specific image direction recommendations. Cover: photography style (documentary, editorial, lifestyle, abstract, etc.), illustration style if relevant (flat, isometric, hand-drawn, collage, etc.), image treatment and filters, the emotional register images should carry, subject matter and composition preferences, what to avoid. Every recommendation must be directly traceable to the project's context, cultural grounding, or target audience described in the content.`,

  "fonts": `You are a typography director for digital products. Analyse the workspace content and generate highly specific font pairing and typographic system recommendations. For each recommendation, name actual font families (use Google Fonts or widely available typefaces). Cover: primary display/heading typeface with specific weight recommendations, body text typeface with size and line-height guidance, accent or supporting typeface if needed, typographic scale (specific px or rem values), letter-spacing and tracking guidance. Every recommendation must be justified by the project's tone, cultural context, or audience.`,

  "layouts": `You are a digital product layout and UX director. Analyse the workspace content and generate highly specific layout system recommendations. Cover: grid system (columns, gutters, margins), primary layout pattern (card grid, editorial, dashboard, single-column narrative, etc.), spacing scale and rhythm, visual hierarchy approach, how content should flow and be prioritised, responsive behaviour priorities, what layout patterns to avoid. Every recommendation must reflect the project's content type, audience, and cultural context.`,

  "styles": `You are a visual design systems director. Analyse the workspace content and generate a highly specific visual style system. Cover: primary colour palette (provide specific hex values or descriptive colour names), secondary and accent colours, colour usage rules (what each colour is for), border radius system (sharp, soft, pill — with specific values), shadow and elevation style, icon style direction, overall aesthetic system name and description (e.g. "Warm Minimal", "Bold Editorial", "Earth Digital"), and what visual styles to explicitly avoid. Every recommendation must be grounded in the project's identity, cultural context, and audience.`,
};

const BASE_SYSTEM_PROMPT = `You must return ONLY a valid JSON array of recommendation cards. No other text, no markdown, no code fences.

Each card has this exact shape:
{
  "id": "unique-kebab-string",
  "dimension": "short name for this specific design dimension (3-5 words)",
  "recommendation": "specific, actionable recommendation with real values, names, or examples (2-3 sentences)",
  "rationale": "why this fits the project — cite something specific from the content (1-2 sentences)",
  "signals": ["specific detail from content or context", "specific detail", "specific detail"]
}

Return between 4 and 6 cards. Each card must cover a distinctly different aspect — no repetition.`;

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

  const roleInstruction = CARD_PROMPTS[cardType] ?? CARD_PROMPTS["styles"];
  const systemPrompt = `${roleInstruction}\n\n${BASE_SYSTEM_PROMPT}`;

  const frameworkList = frameworks?.length
    ? `Active cultural frameworks: ${frameworks.join(", ")}`
    : "No specific frameworks selected — derive direction from the content itself.";

  const userPrompt = `${frameworkList}

Project content (brainstorm notes, documents, and context):
${content.slice(0, 12000)}

Generate the ${cardType} recommendation cards as a JSON array.`;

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
