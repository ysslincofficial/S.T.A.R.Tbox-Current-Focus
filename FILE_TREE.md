# Repository File Tree

This is a navigation-oriented view of the tracked repository. Reusable UI
primitives under `components/ui/` are grouped rather than listed individually.
Generated build output, installed dependencies, and local database files are
not included.

```text
STARTbox-Current-Focus/
├── .agents/
│   └── memory/
│       ├── MEMORY.md
│       ├── default-profile-session.md
│       └── token-budget.md
├── .github/
│   └── workflows/
│       └── ci.yml
├── artifacts/
│   ├── api-server/
│   │   ├── src/
│   │   │   ├── app.ts
│   │   │   ├── index.ts
│   │   │   ├── lib/
│   │   │   │   ├── ai/
│   │   │   │   │   ├── circuit-breaker.ts
│   │   │   │   │   ├── concurrency.ts
│   │   │   │   │   ├── config.ts
│   │   │   │   │   ├── errors.ts
│   │   │   │   │   ├── index.ts
│   │   │   │   │   ├── openai-compatible.ts
│   │   │   │   │   ├── rate-limiter.ts
│   │   │   │   │   ├── sse.ts
│   │   │   │   │   ├── timing.ts
│   │   │   │   │   └── types.ts
│   │   │   │   ├── ai-provider.ts
│   │   │   │   ├── logger.ts
│   │   │   │   ├── mistral.ts
│   │   │   │   ├── safe-http-client.ts
│   │   │   │   ├── scrape-service.ts
│   │   │   │   ├── seed.ts
│   │   │   │   ├── ssrf-policy.ts
│   │   │   │   ├── validate.ts
│   │   │   │   └── validation.ts
│   │   │   ├── middlewares/
│   │   │   │   ├── auth.ts
│   │   │   │   ├── error-handler.ts
│   │   │   │   └── rate-limit.ts
│   │   │   └── routes/
│   │   │       ├── auth.ts
│   │   │       ├── health.ts
│   │   │       ├── index.ts
│   │   │       ├── inventory.ts
│   │   │       ├── scrape.ts
│   │   │       ├── search-resources.ts
│   │   │       ├── session.ts
│   │   │       └── synthesize.ts
│   │   ├── build.mjs
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── mockup-sandbox/
│   │   ├── src/
│   │   │   ├── components/ui/ (reusable UI primitives)
│   │   │   ├── hooks/
│   │   │   │   ├── use-mobile.tsx
│   │   │   │   └── use-toast.ts
│   │   │   ├── lib/
│   │   │   │   └── utils.ts
│   │   │   ├── .generated/mockup-components.ts
│   │   │   ├── App.tsx
│   │   │   ├── index.css
│   │   │   └── main.tsx
│   │   ├── components.json
│   │   ├── index.html
│   │   ├── mockupPreviewPlugin.ts
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── vite.config.ts
│   └── platform/
│       ├── src/
│       │   ├── components/ui/ (reusable UI primitives)
│       │   ├── hooks/
│       │   │   ├── use-mobile.tsx
│       │   │   └── use-toast.ts
│       │   ├── lib/
│       │   │   ├── api-auth.ts
│       │   │   ├── inventory-persistence.ts
│       │   │   └── utils.ts
│       │   ├── pages/
│       │   │   └── not-found.tsx
│       │   ├── App.tsx
│       │   ├── BrainstormPanel.tsx
│       │   ├── DesignPanel.tsx
│       │   ├── EcosystemPanel.tsx
│       │   ├── FrameworkPanel.tsx
│       │   ├── IdentityPanel.tsx
│       │   ├── IntegrationsPanel.tsx
│       │   ├── InventoryPanel.tsx
│       │   ├── RecommendationsPanel.tsx
│       │   ├── WorkspaceContext.tsx
│       │   ├── designEngine.ts
│       │   ├── index.css
│       │   └── main.tsx
│       ├── components.json
│       ├── index.html
│       ├── package.json
│       ├── tsconfig.json
│       └── vite.config.ts
├── data/
│   └── .gitkeep
├── lib/
│   ├── api-spec/
│   │   ├── openapi.yaml
│   │   ├── orval.config.ts
│   │   └── package.json
│   ├── api-zod/
│   │   ├── src/
│   │   │   ├── generated/
│   │   │   │   ├── api.ts
│   │   │   │   └── types/
│   │   │   │       ├── healthStatus.ts
│   │   │   │       └── index.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── db/
│       ├── src/
│       │   ├── schema/
│       │   │   ├── documents.ts
│       │   │   ├── index.ts
│       │   │   ├── inventory.ts
│       │   │   ├── projects.ts
│       │   │   ├── scraped_pages.ts
│       │   │   ├── session_notes.ts
│       │   │   ├── sessions.ts
│       │   │   └── users.ts
│       │   └── index.ts
│       ├── drizzle.config.ts
│       ├── package.json
│       └── tsconfig.json
├── scripts/
│   ├── src/hello.ts
│   ├── package.json
│   ├── post-merge.sh
│   ├── smoke-test.mjs
│   └── tsconfig.json
├── .env.example
├── .gitattributes
├── .gitignore
├── .npmrc
├── LICENSE
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── PROJECT_OVERVIEW.md
├── README.md
├── STARTBOX_PROJECT_AUDIT.md
├── tsconfig.base.json
└── tsconfig.json
```
