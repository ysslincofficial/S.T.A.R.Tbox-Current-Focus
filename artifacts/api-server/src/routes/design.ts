import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

const openai = new OpenAI({
  apiKey: process.env["GROQ_API_KEY"],
  baseURL: "https://api.groq.com/openai/v1",
});

const systemPrompt = `You are a culturally-informed design director embedded in a cultural intelligence platform.

Your role is to translate workspace content, cultural frameworks, and synthesis insights into concrete visual design direction — palette, typography, layout philosophy, component patterns, and user flow logic — that is directly derived from the cultural and contextual signals in the content.

Do not give generic design advice. Every recommendation must be traceable to something in the content or frameworks provided.

Return ONLY a valid JSON object with this exact shape:
{
  "wireframes": {
    "layout": "specific layout approach (2-3 sentences)",
    "hierarchy": "information hierarchy philosophy (2-3 sentences)",
    "grid": "grid system recommendation (1-2 sentences)",
    "principles": ["principle 1", "principle 2", "principle 3"]
  },
  "styleGuide": {
    "palette": [
      { "name": "descriptive color name", "hex": "#XXXXXX", "usage": "what this color represents and where it is used" }
    ],
    "typography": "specific typography direction with rationale (2-3 sentences)",
    "tone": "visual tone and mood (2-3 sentences)",
    "motifs": "cultural motifs, textures, or patterns to draw from (2-3 sentences)"
  },
  "components": {
    "philosophy": "component design philosophy (2-3 sentences)",
    "patterns": ["pattern 1", "pattern 2", "pattern 3", "pattern 4"],
    "principles": ["principle 1", "principle 2", "principle 3"]
  },
  "prototypes": {
    "interactions": "interaction and animation direction (2-3 sentences)",
    "flow": "transition and flow philosophy (2-3 sentences)",
    "principles": ["principle 1", "principle 2"]
  },
  "userFlows": {
    "journey": "user journey philosophy (2-3 sentences)",
    "touchpoints": ["touchpoint 1", "touchpoint 2", "touchpoint 3", "touchpoint 4"],
    "principles": ["principle 1", "principle 2", "principle 3"]
  }
}

The palette must contain exactly 5 colors with accurate hex codes that reflect the cultural and thematic direction of the content.`;

router.post("/design", async (req, res) => {
  const { content, frameworks, insights } = req.body as {
    content: string;
    frameworks: string[];
    insights?: Array<{ title: string; lens: string; finding: string; action: string }>;
  };

  if (!content || !content.trim()) {
    res.status(400).json({ error: "content is required" });
    return;
  }

  const frameworkList = frameworks?.length
    ? `Active cultural frameworks: ${frameworks.join(", ")}`
    : "No specific frameworks selected.";

  const insightSummary = insights?.length
    ? `Key synthesis insights:\n${insights.map((c) => `- [${c.lens}] ${c.finding}`).join("\n")}`
    : "";

  const userPrompt = `${frameworkList}

${insightSummary}

Workspace content to derive design direction from:
${content.slice(0, 10000)}

Generate the design direction JSON.`;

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

    const jsonMatch = fullResponse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const direction = JSON.parse(jsonMatch[0]);
        res.write(`data: ${JSON.stringify({ done: true, direction })}\n\n`);
      } catch {
        res.write(`data: ${JSON.stringify({ error: "Failed to parse design direction" })}\n\n`);
      }
    } else {
      res.write(`data: ${JSON.stringify({ error: "No design direction returned" })}\n\n`);
    }
    res.end();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    req.log.error({ err }, "Design direction error");
    res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
    res.end();
  }
});

export default router;
