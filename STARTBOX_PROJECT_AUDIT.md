# STARTbox (S.T.A.R.Tbox) — Project Audit / Handover Reference

**Status:** Reference snapshot for decommissioning  
**Project root audited:** `/home/orion/Desktop/STARTBOX/STARTbox`  
**Audit date:** 2026-12-21  
**Git state at audit:** `main` @ `23406e7` (`origin git@github.com:ysslincofficial/STARTbox.git`)

---

## 1. Executive Summary

STARTbox is a **pnpm monorepo prototype** for an "adaptive intelligence / operational development" workspace. In practice, it is a small **Express + React** app that:

- accepts brainstorm items and external integration URLs,
- auto-enriches/syncs those inputs,
- derives an "identity", scores 5 dimensions, generates recommendations/resources/design profile,
- stores everything as **local JSON files** (`local-data/`),
- exposes a minimal 4-panel UI (Brainstorm, Integrations, Cultural Frameworks, Analyze).

This is **not** the broader platform described in the README. Most of the README vision (public marketplace/community environment, autonomous ops, policy conflict reporting, mature inventory/knowledge system, etc.) is **aspirational**. The implemented system is a local single-user prototype with heuristic analysis and placeholder/optional AI layer.

**Why this is safe to treat as disposable / "junk layer":**
- Overlaps with your newer consolidated system (per your note).
- Hybrid/incomplete architecture: unused Postgres/Drizzle schema, generated API zod/spec artifacts not driving runtime, large unused UI component surface.
- Data persistence is ad-hoc JSON on disk (`local-data/`) with no auth/multi-user model.
- Some documented flows are stubbed (Mistral AI key flow is client-side/incomplete; UI "Submit" calls `/api/analyze/ai` with no key).
- Replit-era residue remains (README positioning, index.html meta text, lockfile/platform history), though local dev was partially de-Replitized.

---

## 2. What the Product Actually Does (Current Behavior)

### User-facing workspace (only 4 panels exposed)
UI config: `artifacts/workspace-ui/src/types/workspace.ts`
- **Brainstorm**: Notes + File Upload cards.
- **Integrations**: URL Scraper / API Keys / Database cards (UI labels; backend supports integration records/sync).
- **Cultural Frameworks**: Regional/Industry/Community/Creative/Global (display of auto-derived frameworks).
- **Analyze**: Latest analysis view.

`artifacts/workspace-ui/src/App.tsx` renders a tile launcher + workspace window. "Submit" button POSTs `/api/analyze/ai` (no body/apiKey). Search/location UI controls exist in header state.

### Core backend flow
1. User adds **brainstorm** item (`POST /api/brainstorm`) or **integration** (`POST /api/integrations`).
2. Server enriches input (URL fetch/sync, tag/entity extraction).
3. Server runs `runAnalysis()` (`artifacts/api-server/src/lib/algorithm/index.ts`).
4. Analysis rebuilds derived state:
   - builds Identity from content,
   - auto-populates Cultural Frameworks,
   - scores 5 dimensions (`business/community/cultural/regional/creative`),
   - auto-populates Ecosystem resources for gaps,
   - regenerates algorithmic Recommendations (preserves manual ones),
   - generates Design Profile,
   - computes Insights,
   - persists "latest-analysis" singleton.
5. UI reads latest analysis/entities/tags/inventory via API.

### Layer model (as implemented)
- **Layer 1 (deterministic, always used):** `artifacts/api-server/src/lib/algorithm/*` (scorer/recommender/identity-builder/insights/design/auto-populate).
- **Layer 2 (optional AI interpretation):** `POST /api/analyze/ai` (`routes/ai-analyze.ts`, `lib/algorithm/ai-analyzer.ts`) calls Mistral (`mistral-large-latest`) **only if apiKey provided**; otherwise returns placeholder report structure. AI outputs are fed back into recommendations/frameworks/ecosystem collections.

---

## 3. Repository / Tech Stack

### Monorepo (pnpm workspaces)
- Root: `package.json` (`name: workspace`, private)
- Workspaces: `pnpm-workspace.yaml` includes `artifacts/*`, `lib/*`, `lib/integrations/*`, `scripts`.
- Package manager: pnpm (lockfile `pnpm-lock.yaml`, v9 lock format). Node modules present locally.
- TS config: `tsconfig.base.json`, root `tsconfig.json`.

### Runtime pieces
- **API server:** `@workspace/api-server` (`artifacts/api-server`)
  - Express 5, CORS, pino/pino-http, cookie-parser (installed), cheerio, rss-parser, drizzle-orm (installed but not used by runtime storage).
  - Build: esbuild (`build.mjs` implied by scripts); dev script builds then starts (`PORT=8180`).
  - Entry: `src/index.ts` -> listens on `PORT` (required), boots `app.ts`, triggers `reindexAll()` async.
- **Web UI:** `@workspace/workspace-ui` (`artifacts/workspace-ui`)
  - React 19 + Vite + Tailwind v4 + Radix/shadcn-style component set + lucide + recharts + wouter installed.
  - Dev server: Vite on `0.0.0.0:3000` (default), proxies `/api` -> `http://localhost:8180`.
- **Shared libs (present but lightly/partially used):**
  - `@workspace/db` (`lib/db`): Drizzle schema/config (schema is effectively empty/export {}), pg driver.
  - `@workspace/api-zod` (`lib/api-zod`): generated zod schemas (used for health response).
  - `@workspace/api-spec` (`lib/api-spec`): OpenAPI + orval config/codegen target.
- **Scripts:** `@workspace/scripts` hello script only.

### Root scripts
- `pnpm dev` = concurrently run api-server + workspace-ui dev.
- `pnpm build` = typecheck then build all packages.
- `pnpm typecheck` = build libs then typecheck artifacts/scripts.

### Local run helper (Windows)
- `start-local.bat` opens two cmd windows: API on 8180, UI on 3000. (No Linux equivalent script in repo.)

---

## 4. Directory Map (Important Paths)

```text
STARTbox/
├── README.md                         # Vision/marketing-style project description (aspirational)
├── package.json / pnpm-workspace.yaml / pnpm-lock.yaml
├── .env                              # local DATABASE_URL (not used by JSON storage runtime)
├── .gitignore                        # ignores node_modules, dist, .env, .local, .cache etc.
├── start-local.bat                   # Windows launcher
├── artifacts/
│   ├── api-server/src/
│   │   ├── index.ts                  # boots server + startup reindex
│   │   ├── app.ts                    # express app, mounts /api
│   │   ├── routes/                   # health, identity, brainstorm, integrations, cultural-frameworks,
│   │   │                             # ecosystem, recommendations, design, inventory, analyze, ai-analyze,
│   │   │                             # search, files
│   │   └── lib/
│   │       ├── storage.ts            # JSON collection/singleton persistence in local-data/
│   │       ├── file-storage.ts       # uploaded file bytes + files-index.json in local-data/files/
│   │       ├── search/               # local inverted index + reindex + integration-search
│   │       ├── sync/                 # URL/RSS fetch + extraction/tag/entity/authority/specialty
│   │       └── algorithm/            # deterministic scoring/insights/recs/design + ai-analyzer
│   └── workspace-ui/src/
│       ├── App.tsx                   # main workspace shell (4 panels)
│       ├── types/workspace.ts        # exposed panel definitions
│       ├── components/TileWindow.tsx
│       ├── cards/*                   # Notes, FileUploader, UrlScraper, ApiKeys, Database, AnalysisFeedback
│       ├── pages/not-found.tsx       # unused by App router (App has no router)
│       ├── components/ui/*           # large shadcn/radix UI kit (mostly unused)
│       └── lib/useFetch.ts, utils.ts
├── lib/
│   ├── db/src/schema/index.ts        # EMPTY schema (export {})
│   ├── api-spec/openapi.yaml         # API spec (broader than actual runtime behavior)
│   └── api-zod/src/generated/api.ts  # generated zod schemas
└── scripts/src/hello.ts
```

---

## 5. Data Persistence Model (Actual)

### Primary persistence: JSON files on disk
Implemented in `artifacts/api-server/src/lib/storage.ts`.
- Base dir: `process.cwd()/local-data` (created on demand).
- Collections stored as `local-data/<collection>.json` (arrays).
- Singletons stored as `local-data/__singleton_<key>.json`.

### Known collections/singletons used
- Collections: `brainstorm`, `integrations`, `cultural-frameworks`, `ecosystem`, `recommendations` (and search/index may read others defensively).
- Singletons: `identity`, `design`, `latest-analysis`, `last-analyzed`, `latest-ai-analysis`.

### Uploaded files
`artifacts/api-server/src/lib/file-storage.ts`
- Files saved to `local-data/files/<id><ext>`.
- Metadata index: `local-data/files-index.json`.
- `POST /api/files` also creates/updates a `brainstorm` item with extracted text (for text-like files) and runs analysis.
- `GET /api/files/:id` serves original file bytes.

### Search index
`artifacts/api-server/src/lib/search/index.ts` + `reindex.ts`
- Persisted inverted index at `local-data/__search-index.json`.
- Rebuilt/updated incrementally; startup `reindexAll()` indexes existing collection records.
- No truncation of stored source content (index stores terms/freq/meta; source remains in collections).

### Unused DB layer
- `.env` contains `DATABASE_URL=postgresql://startbox:startbox_local@localhost:5433/startbox`.
- `lib/db/drizzle.config.ts` loads env and points to `lib/db/src/schema/index.ts`.
- `lib/db/src/schema/index.ts` is empty placeholder (`export {}`) — **no tables/models defined**.
- Runtime server does not use DB for storage.

---

## 6. API Surface (Implemented)

Mounted under `/api` (`artifacts/api-server/src/routes/index.ts`).

### Health
- `GET /api/healthz` -> `{status:"ok"}` via `@workspace/api-zod`.

### Identity (derived, read-only)
- `GET /api/identity` (auto-builds via analysis if missing)

### Brainstorm
- `GET /api/brainstorm`
- `POST /api/brainstorm` (enrich + save + index + run analysis)
- `GET /api/brainstorm/:id`
- `PATCH /api/brainstorm/:id` (re-enrich on content/notes/type change)
- `DELETE /api/brainstorm/:id` (also supported per code pattern)

### Integrations
- `GET/POST/GET:id/PATCH:id/DELETE:id`
- `POST /api/integrations/:id/sync` (manual re-sync; preserves tags on failed sync)
- POST creates then auto-syncs URL/RSS/specialty source, extracts tags/entities/authority/freshness.

### Cultural Frameworks / Ecosystem / Recommendations (mostly algorithm-managed)
- Cultural frameworks: `GET /api/cultural-frameworks`, `GET /:id` (no manual create; auto-derived)
- Ecosystem: `GET /api/ecosystem`, `GET /:id` (auto-seeded for gaps)
- Recommendations: `GET`, `GET/:id`, `PATCH/:id` (status/priority/notes only; content regenerated algorithmically)

### Analysis
- `POST /api/analyze` (manual run)
- `GET /api/analyze/latest`
- `GET /api/analyze/insights`
- `GET /api/analyze/tags`
- `GET /api/analyze/entities`

### AI Analysis (Layer 2)
- `POST /api/analyze/ai` body `{ apiKey?: string }` (requires latest Layer 1 result)
- `GET /api/analyze/ai/latest`
- Feedback loop writes AI recommendations/frameworks/resources back to collections.

### Search / Inventory / Files / Design
- `GET /api/search?q=...&collection=&mode=and|or&limit=&offset=`
- `GET /api/search/integration/:id?q=...` (live pass-through search)
- `GET /api/inventory` (counts + storage stats)
- `GET /api/inventory/items?...` (paginated indexed browse, hydrates full items)
- `GET /api/inventory/items/:collection/:id`
- `GET /api/inventory/rounds`
- `GET /api/files`, `POST /api/files`, `GET /api/files/:id`, `GET /api/files/:id/info`
- `GET /api/design`

*Note:* `openapi.yaml` exists and is broader/partially mismatched vs actual routes/behavior (e.g., identity PUT in spec vs read-only derived identity in code; no files/search/ai endpoints fully reflected in the excerpted spec). Treat code as source of truth.

---

## 7. Analysis Engine Details (Deterministic)

Core orchestrator: `artifacts/api-server/src/lib/algorithm/index.ts` (`runAnalysis()`).
- Builds identity from brainstorm+integration text (`identity-builder.ts`).
- Auto-derives cultural frameworks (`auto-populate.ts`).
- Scores 5 fixed dimensions (`scorer.ts`, `types.ts`): `business, community, cultural, regional, creative`.
- Auto-populates ecosystem resources for gap dimensions.
- Generates recommendations from templates (`recommender.ts`); preserves manual recs.
- Generates design profile (`design.ts`) from sector/region/scores/frameworks.
- Computes insights (`insights.ts`): confidence/coherence/momentum/source diversity/tag co-occurrence/entity summary.

### Important implementation notes / caveats
- Scoring uses keyword/phrase heuristics + framework/sector/region signals + recency weighting.
- Identity/goals extraction is heuristic (simple pattern matching), not semantic/NLP.
- "Cultural frameworks / ecosystem / recommendations" are mostly machine-generated artifacts; quality depends on sparse keyword matches.
- Search index is local JSON (not scalable; no locking/concurrency guarantees).
- Storage is synchronous file I/O (`fs.*Sync`) and whole-file rewrites.

---

## 8. Frontend Notes

- Main UI is a custom single-page workspace (`App.tsx`) with floating panel windows/cards; **no route tree** is used in `App.tsx` (despite `wouter` dependency and `pages/not-found.tsx` existing).
- Exposed panels are intentionally limited to 4; code/comments note other backend/domain areas remain but are not surfaced.
- `FileUploaderCard.tsx` uploads file as base64 JSON to `/api/files`, shows preview iframe/image/link.
- UI component library under `components/ui/*` is a large shadcn/Radix set (many files likely unused in current screen).
- Vite proxy sends `/api` to localhost:8180.

---

## 9. Environment / Config / Security Notes

- `.env` (local, currently present): `DATABASE_URL=postgresql://startbox:startbox_local@localhost:5433/startbox` (DB not used by runtime).
- Server requires `PORT` env var (`index.ts` throws if missing). Dev script sets `PORT=8180`.
- No authentication/authorization on API routes.
- CORS enabled broadly.
- File upload endpoint accepts base64 payloads and writes to disk; no explicit size/rate limits shown in route.
- `sync/fetcher` and integration sync fetch remote URLs (SSRF/egress considerations if ever exposed beyond local trusted use).
- AI endpoint can accept an API key in request body and forwards to Mistral (do not log/store secrets).

---

## 10. Known "Junk / Redundant / Cleanup" Signals

1. **Aspirational README vs actual implementation**: README describes a much larger platform than exists.
2. **Unused Postgres/Drizzle path**: DB package + env + config present; schema empty; runtime uses JSON files.
3. **Generated/spec artifacts not authoritative**: `api-spec`/`api-zod` exist but runtime is mostly hand-rolled and partially divergent.
4. **Large unused frontend surface**: many shadcn UI components, unused router/page, unused deps.
5. **Replit residue**: `.replit`, `.replitignore`, Replit-era messaging in UI meta; lockfile includes Replit-specific entries/history.
6. **Duplicate/overlapping concepts**: identity/cultural/ecosystem/recommendations are auto-derived but also have routes/types/spec entries suggesting earlier manual CRUD design.
7. **Local-only prototype persistence**: sync JSON files, no migrations, no concurrency control, no tests visible.
8. **Windows-only helper script** (`start-local.bat`) while repo is used on Linux.
9. **Product overlap**: this project duplicates functionality now consolidated elsewhere (user-confirmed reason for deletion).

---

## 11. How to Run (for archival reference)

### Prereqs
- Node + pnpm installed.
- No DB required for current runtime (JSON storage). `.env` DATABASE_URL is unused by app logic.

### Dev (Linux/manual)
```bash
cd /home/orion/Desktop/STARTBOX/STARTbox
pnpm install
PORT=8180 pnpm --filter @workspace/api-server dev   # terminal 1
pnpm --filter @workspace/workspace-ui dev            # terminal 2 (port 3000)
```
Or `pnpm dev` from root (runs both; API script sets PORT=8180 internally).

### Build/typecheck
```bash
pnpm typecheck
pnpm build
```

### Runtime data locations (created at runtime)
- `local-data/*.json` (collections/singletons/index)
- `local-data/files/*` (uploaded files)
- `local-data/files-index.json`

---

## 12. Decommission / Delete Checklist (Recommended)

Before deleting this repo/folder:
- Confirm no needed data in `local-data/` (brainstorm items, integrations, uploaded files, generated analysis).
- Export/copy `local-data/` if any records matter.
- Confirm no secrets beyond local `.env` DB URL / any API keys used ad hoc.
- If the GitHub repo `ysslincofficial/STARTbox` is no longer needed, archive/delete it separately (this folder deletion does not remove remote).
- Remove any local shell aliases/scripts pointing to `/home/orion/Desktop/STARTBOX/STARTbox`.

Safe local removal target (after confirmation): `/home/orion/Desktop/STARTBOX/STARTbox`

---

## 13. Bottom Line

STARTbox is a **working prototype skeleton** for an input-ingest + heuristic-analysis workspace, not the full platform described in README. It contains useful reference patterns (sync/extraction/indexing/analysis pipeline) but is structurally redundant for your current setup and carries schema/spec/UI/storage drift. Keep this audit as the reference; deleting the project is reasonable.
