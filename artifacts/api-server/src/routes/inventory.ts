import { Router } from "express";
import { db, inventoryItems } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { DEFAULT_PROJECT_ID } from "../lib/seed";
import { validate } from "../lib/validate.js";
import { inventoryItemSchema } from "../lib/validation.js";

const router = Router();

function parseRow(row: typeof inventoryItems.$inferSelect) {
  return {
    ...row,
    content: (() => { try { return JSON.parse(row.content); } catch { return {}; } })(),
    tags: (() => { try { return JSON.parse(row.tags); } catch { return []; } })(),
  };
}

// ── GET /api/inventory ─────────────────────────────────────────────────────
router.get("/inventory", async (_req, res) => {
  const rows = await db
    .select()
    .from(inventoryItems)
    .where(eq(inventoryItems.projectId, DEFAULT_PROJECT_ID))
    .orderBy(desc(inventoryItems.createdAt));

  res.json(rows.map(parseRow));
});

// ── PUT /api/inventory/:id ─────────────────────────────────────────────────
// Upsert an inventory item (insight card, integration output, etc.)
router.put(
  "/inventory/:id",
  validate(inventoryItemSchema),
  async (req, res) => {
    const { type, frameworkId, title, content, tags, sessionId } = req.body;

  const contentStr = JSON.stringify(content ?? {});
  const tagsStr = JSON.stringify(tags ?? []);

  const [row] = await db
    .insert(inventoryItems)
    .values({
      id: req.params.id as string,
      projectId: DEFAULT_PROJECT_ID,
      sessionId: sessionId ?? null,
      type,
      frameworkId: frameworkId ?? null,
      title,
      content: contentStr,
      tags: tagsStr,
    })
    .onConflictDoUpdate({
      target: inventoryItems.id,
      set: { type, frameworkId: frameworkId ?? null, title, content: contentStr, tags: tagsStr },
    })
    .returning();

  res.json(parseRow(row));
});

// ── DELETE /api/inventory/:id ──────────────────────────────────────────────
router.delete("/inventory/:id", async (req, res) => {
  await db.delete(inventoryItems).where(and(eq(inventoryItems.id, req.params.id as string), eq(inventoryItems.projectId, DEFAULT_PROJECT_ID)));
  res.json({ ok: true });
});

export default router;
