# S.T.A.R.Tbox Development Repository

This repository contains the active TypeScript workspace for the S.T.A.R.Tbox software prototype. For the project mission, MAPS relationship, related repositories, and support priorities, see [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md).

## Requirements

Use Node.js 24 and pnpm 12, as configured by the CI workflow. From the repository root:

```sh
pnpm install --frozen-lockfile
```

Copy `.env.example` to `.env` and add a `GROQ_API_KEY` to enable AI synthesis. An AI provider key is not required for the rest of the app to start; synthesis will be unavailable until configured. Do not commit `.env` or share API keys.

## Run locally

Start the API server:

```sh
pnpm --filter @workspace/api-server dev
```

In another terminal, start the web interface:

```sh
PORT=3000 BASE_PATH=/ pnpm --filter @workspace/platform dev
```

Open `http://localhost:3000`. The web interface proxies `/api` requests to the API server on port 8080. For a shared or public deployment, configure `API_ACCESS_TOKEN` and review the security and environment guidance in `.env.example` first.

## Checks

```sh
pnpm typecheck
pnpm build
pnpm test
```

The CI workflow runs install, typecheck, build, and smoke tests on pushes and pull requests to `main` and `dev`.

## Current implementation

The active workspace includes a React/Vite web interface and an Express API server. Implemented prototype areas include session and inventory flows, resource search and scraping, and optional AI-assisted synthesis when a provider is configured. The broader S.T.A.R.Tbox vision and planned capabilities are described separately in [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md); they are not all implemented in this workspace.

## What support enables

Support helps us develop and test the active S.T.A.R.Tbox prototype, including information gathering, inventory, resource search and scraping, and optional AI-assisted synthesis. Provider-dependent features require configuration, and the platform is not presented as a finished service.

We share what is working, what remains experimental, and what we are working toward.

**[Sponsor YSSL on GitHub Sponsors](https://github.com/sponsors/ysslincofficial)** to support our company-level work. For partnership inquiries or other support arrangements, contact [hi@yoursweetspot.life](mailto:hi@yoursweetspot.life).
## License

Original S.T.A.R.Tbox project materials are governed by the single [STARTbox project MIT License](LICENSE). The license applies to materials YSSL Inc. owns or is authorized to license; third-party software and materials remain subject to their own terms.
