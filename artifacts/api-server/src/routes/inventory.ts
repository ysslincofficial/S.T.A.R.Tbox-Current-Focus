import { Router } from "express";
import { db, inventoryItems } from "@workspace/db";
import { eq, and, or, isNull, desc } from "drizzle-orm";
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

router.get("/inventory", async (req, res) => {
  const sessionId = typeof req.query.sessionId === "string" ? req.query.sessionId : null;
  const scope = sessionId
    ? and(
        eq(inventoryItems.projectId, DEFAULT_PROJECT_ID),
        or(eq(inventoryItems.sessionId, sessionId), isNull(inventoryItems.sessionId)),
      )
    : eq(inventoryItems.projectId, DEFAULT_PROJECT_ID);

  const rows = await db
    .select()
    .from(inventoryItems)
    .where(scope)
    .orderBy(desc(inventoryItems.createdAt));

  res.json(rows.map(parseRow));
});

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
      set: { type, frameworkId: frameworkId ?? null, title, content: contentStr, tags: tagsStr, sessionId: sessionId ?? null },
    })
    .returning();

  res.json(parseRow(row));
});

router.delete("/inventory/:id", async (req, res) => {
  const sessionId = typeof req.query.sessionId === "string" ? req.query.sessionId : null;
  const scope = sessionId
    ? and(
        eq(inventoryItems.id, req.params.id as string),
        eq(inventoryItems.projectId, DEFAULT_PROJECT_ID),
        or(eq(inventoryItems.sessionId, sessionId), isNull(inventoryItems.sessionId)),
      )
    : and(eq(inventoryItems.id, req.params.id as string), eq(inventoryItems.projectId, DEFAULT_PROJECT_ID));

  await db.delete(inventoryItems).where(scope);
  res.json({ ok: true });
});

export default router;
