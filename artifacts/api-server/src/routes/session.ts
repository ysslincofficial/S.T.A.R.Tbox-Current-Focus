import { Router } from "express";
import { db, sessions, documents, sessionNotes } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { randomUUID } from "crypto";
import { DEFAULT_PROJECT_ID } from "../lib/seed";
import { validate } from "../lib/validate.js";
import { seedSessionDocumentsDocIdSchema, sessionIdParamSchema, sessionNotesSchema } from "../lib/validation.js";

const router = Router();

// ── GET /api/session/current ────────────────────────────────────────────────
// Returns the most recent session for the default project, or creates one.
router.get("/session/current", async (_req, res) => {
  const existing = await db
    .select()
    .from(sessions)
    .where(eq(sessions.projectId, DEFAULT_PROJECT_ID))
    .orderBy(desc(sessions.updatedAt))
    .limit(1);

  if (existing.length > 0) {
    res.json(existing[0]);
    return;
  }

  const label = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const [created] = await db
    .insert(sessions)
    .values({
      id: randomUUID(),
      projectId: DEFAULT_PROJECT_ID,
      name: `Session — ${label}`,
      type: "analysis",
    })
    .returning();

  res.json(created);
});

// ── POST /api/session/new ───────────────────────────────────────────────────
// Explicitly start a fresh session.
router.post("/session/new", async (_req, res) => {
  const label = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const [created] = await db
    .insert(sessions)
    .values({
      id: randomUUID(),
      projectId: DEFAULT_PROJECT_ID,
      name: `Session — ${label}`,
      type: "analysis",
    })
    .returning();

  res.json(created);
});

// ── GET /api/session/:id/documents ─────────────────────────────────────────
router.get("/session/:id/documents", validate(sessionIdParamSchema), async (req, res) => {
  const rows = await db
    .select()
    .from(documents)
    .where(eq(documents.sessionId, req.params.id as string));

  res.json(rows);
});

// ── PUT /api/session/:id/documents/:docId ──────────────────────────────────
// Upsert a document (called when a file is added to the workspace).
router.put(
  "/session/:id/documents/:docId",
  validate(seedSessionDocumentsDocIdSchema),
  async (req, res) => {
  const { id: sessionId, docId } = req.params as { id: string; docId: string };
  const { name, mimeType, size, wordCount, charCount, content, isText } =
    req.body;

  const [row] = await db
    .insert(documents)
    .values({ id: docId, sessionId, name, mimeType, size, wordCount, charCount, content, isText })
    .onConflictDoUpdate({
      target: documents.id,
      set: { name, mimeType, size, wordCount, charCount, content, isText },
    })
    .returning();

  res.json(row);
});

// ── DELETE /api/session/:id/documents/:docId ───────────────────────────────
router.delete("/session/:id/documents/:docId", validate(seedSessionDocumentsDocIdSchema), async (req, res) => {
  await db
    .delete(documents)
    .where(
      and(
        eq(documents.id, req.params.docId as string),
        eq(documents.sessionId, req.params.id as string),
      ),
    );

  res.json({ ok: true });
});

// ── GET /api/session/:id/notes ─────────────────────────────────────────────
router.get("/session/:id/notes", validate(sessionIdParamSchema), async (req, res) => {
  const [row] = await db
    .select()
    .from(sessionNotes)
    .where(eq(sessionNotes.sessionId, req.params.id as string))
    .limit(1);

  res.json({ content: row?.content ?? "" });
});

// ── PUT /api/session/:id/notes ─────────────────────────────────────────────
router.put("/session/:id/notes", validate(sessionNotesSchema), async (req, res) => {
  const { content } = req.body;
  const sessionId = req.params.id as string;

  const existing = await db
    .select({ id: sessionNotes.id })
    .from(sessionNotes)
    .where(eq(sessionNotes.sessionId, sessionId))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(sessionNotes)
      .set({ content, updatedAt: new Date().toISOString() })
      .where(eq(sessionNotes.id, existing[0].id));
  } else {
    await db.insert(sessionNotes).values({ id: randomUUID(), sessionId, content });
  }

  res.json({ ok: true });
});

export default router;
