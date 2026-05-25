---
name: Default profile and session persistence
description: No-auth default user/project seeded at server startup; sessions/documents/notes persist to PostgreSQL via Drizzle ORM
---

## The rule
The app operates without login. A default user (UUID `00000000-0000-0000-0000-000000000001`) and default project (same UUID) are upserted on every API server startup via `artifacts/api-server/src/lib/seed.ts`. The frontend auto-creates or resumes the most recent session on mount.

**Why:** Auth/paywall is deferred. Internal logic (file processing, inventory, cross-session reference) must be tested first. When auth is added, swap the hardcoded UUID for the authenticated user's ID — no schema changes needed.

**How to apply:**
- All API routes that need a user or project scope use `DEFAULT_USER_ID` / `DEFAULT_PROJECT_ID` from `lib/seed.ts`
- `WorkspaceContext.tsx` calls `GET /api/session/current` on mount, loads documents + notes from DB, persists changes automatically
- `newSession()` in context starts a fresh session and clears workspace state

## DB schema tables added
`users`, `projects`, `sessions`, `documents`, `session_notes`, `inventory_items` — all in `lib/db/src/schema/`

## Session API
- `GET /api/session/current` — get or create today's session
- `POST /api/session/new` — explicit new session
- `PUT /api/session/:id/documents/:docId` — upsert document
- `DELETE /api/session/:id/documents/:docId` — remove document
- `GET/PUT /api/session/:id/notes` — get/save notes

## Inventory API
- `GET /api/inventory` — all items for default project
- `PUT /api/inventory/:id` — upsert item
- `DELETE /api/inventory/:id` — remove item
