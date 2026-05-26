# STARTbox

A cultural intelligence platform that helps entrepreneurs and changemakers synthesise workspace knowledge through diverse analytical frameworks and surface prioritised, actionable recommendations.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/platform run dev` — run the frontend (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-server run build` — bundle the API server via esbuild
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `GROQ_API_KEY` — Groq API key for AI synthesis, design, and intelligence routes

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite 7 + Tailwind CSS
- API: Express 5 (port 8080 in dev)
- DB: SQLite via `@libsql/client` + Drizzle ORM (`data/startbox.db`)
- AI: Groq SDK (`llama-3.3-70b-versatile`) for synthesis, design intelligence, and integration analysis
- Build: esbuild (CJS bundle) — bundles all `@workspace/*` packages; `@libsql` native binaries symlinked into `dist/node_modules/@libsql/`

## Where things live

```
artifacts/
  api-server/
    src/
      routes/
        synthesize.ts     — SSE streaming synthesis route (/api/synthesize)
        intelligence.ts   — integration intelligence route (/api/intelligence/integrate)
        design.ts         — design intelligence route (/api/design/generate)
        session.ts        — session CRUD (/api/session/*)
        scrape.ts         — URL scraping (/api/scrape)
      index.ts            — Express app entry point
    build.mjs             — esbuild bundler config (source of truth for build)
  platform/
    src/
      App.tsx             — root layout, toolbar, TOOLS array, PipelineBridge
      WorkspaceContext.tsx — global state (files, notes, insightCards, submitCount, …)
      BrainstormPanel.tsx  — file/note ingestion (no AI)
      IntegrationsPanel.tsx — URL scraping + live data connections
      FrameworkPanel.tsx   — knowledge framework filter selection
      SynthesizePanel.tsx  — GenerateCard logic (now embedded in Recommendations)
      RecommendationsPanel.tsx — Generate Insights card + all recommendation views
      EcosystemPanel.tsx   — business/community/cultural/ecological scoring
      DesignPanel.tsx      — AI-powered personal design recommendations
      IdentityPanel.tsx    — user profile aggregation
      MarketplacePanel.tsx — buy/sell marketplace
      InventoryPanel.tsx   — file inventory with sort modes
  db/
    src/schema.ts         — Drizzle schema (source of truth for DB shape)
```

## Architecture decisions

- **Submit gates all AI.** Brainstorm and Integrations are purely data-collection — no AI calls fire until the user clicks Submit. Submit increments `submitCount` in WorkspaceContext and enables `autoIntegrate` across all panels. `GenerateInsightsBody` in Recommendations watches `submitCount` via `useEffect` and only runs synthesis when the count changes.
- **SSE streaming for synthesis.** The `/api/synthesize` route streams JSON chunks (`data: {...}`) so the UI can show live streaming text before the final card array arrives. The frontend reads the `ReadableStream` manually without a helper library.
- **Groq instead of OpenAI.** The app uses `groq-sdk` with `llama-3.3-70b-versatile`. All three AI routes (synthesize, intelligence, design) use the same pattern: system prompt + user content → streamed completion → JSON parsed from the final accumulated text.
- **esbuild bundles `@workspace/*`.** Because the api-server uses monorepo-local packages, `build.mjs` marks them as bundled (not external) so the compiled `dist/index.cjs` is fully self-contained. Only the `@libsql` native `.node` binary is kept external and symlinked post-build.
- **Algorithmic pipeline (no AI) for Ecosystem and Recommendations.** The lens-to-domain scoring (PipelineBridge in App.tsx) and recommendation weighting (`weightCard` in RecommendationsPanel) are fully deterministic — they derive scores from the AI-generated insight cards without making additional API calls.

## Product

STARTbox is a multi-panel workspace for cultural intelligence. Users open panels from the toolbar and arrange them as floating windows side-by-side.

**Data collection (no AI):**
- **Brainstorm** — upload any file type or write notes; all text is captured in full with no summarisation
- **Integrations** — connect URLs, APIs, databases, and webhooks; live scraping populates the workspace corpus
- **Framework** — select knowledge traditions (Systems Thinking, Ubuntu, Ikigai, Confucian Ethics, etc.) to act as analytical lenses

**Submit triggers AI:**
- **Recommendations → Generate Insights** — streams a multi-card synthesis through each active framework lens; each card has a finding, an action, and a tension
- **Design** — generates personal design language recommendations based on workspace content and active frameworks
- **Integrations** — intelligence cards activate and analyse connected data sources

**Derived insights (algorithmic):**
- **Ecosystem** — scores your intelligence across business, community, cultural, and ecological domains based on which framework lenses fired
- **Recommendations** — surfaces Quick Wins, Strategic Moves, Priority Actions, Next Steps, Roadmap Items, Launch Plan, Org Structure, and Regional Support based on the synthesised insight cards
- **Identity** — aggregates your full profile from all panels into one place
- **Marketplace / Inventory** — buy/sell board and personal asset inventory with sort modes

## User preferences

- **Hard rule — accordion cards everywhere:** Every panel, without exception, uses the same structure: header + description sentence in the empty state, an Options dropdown (checklist with Select All + Auto-integrate toggle), and accordion cards when options are active. Accordion cards always have the expand/collapse chevron on the left and a close (×) on the right. No panel ever deviates from this pattern.
- **Hard rule — no status strips, ever:** Do not add status strips, pipeline strips, data-flow banners, badge bars, or any persistent indicator rows outside of cards. The empty state shows only the panel name and its one-sentence description — nothing else. All data/status information belongs inside the accordion cards themselves.

## Gotchas

- **GROQ_API_KEY must be set** before any AI feature works. Without it, synthesis, design, and intelligence routes return a 500. Set it as a secret in the environment.
- **Always restart the "Start application" workflow** after changing API server code — the API runs as a separate process and Vite HMR does not restart it.
- **libsql native binary.** The `@libsql/linux-x64-gnu` and `@libsql/linux-x64-musl` packages are marked external in `build.mjs` and symlinked into `dist/node_modules/@libsql/` post-build. If the symlinks are missing the server will crash on startup with a binary load error.
- **Port 8080 for API, 5000 for frontend.** The Vite dev server proxies `/api/*` to `http://localhost:8080`. In production the API server must be on 8080.
- **`artifacts/api-server: API Server` workflow conflicts** with "Start application" — both try to bind port 8080. Only run one at a time; use "Start application" for normal development.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- DB schema: `artifacts/db/src/schema.ts`
- AI routes: `artifacts/api-server/src/routes/`
- Global state contract: `artifacts/platform/src/WorkspaceContext.tsx`
