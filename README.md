# Overview
[S.T.A.R.Tbox](https://github.com/ysslincofficial/S.T.A.R.Tbox) (Systematic Training and Restoration Toolbox) is an analytical and software system for understanding how people, organizations, institutions, and resources connect within larger economic, social, and regional ecosystems. It brings fragmented information into a broader picture to identify relationships, conditions, gaps, and opportunities for development.

## Purpose
S.T.A.R.Tbox is being developed to connect information across businesses, industries, institutions, and communities; examine workforce, education, infrastructure, demographics, and resources; and support organizational, economic, community, and regional development through practical analysis, policy development, and decision-making.

## Relationship to Other Projects
S.T.A.R.Tbox is the Structural pillar of [YSSL Inc.](https://yoursweetspot.life), connecting information, analytical frameworks, and developing software in support of organizational, economic, and regional development, alongside the company's Physical and Experiential work.

## Repository Contents
The project is maintained across three related repositories:
- [S.T.A.R.Tbox MAPS Guide](https://github.com/ysslincofficial/S.T.A.R.Tbox-MAPS-Guide) — A standalone HTML analytical guide that can be used independently or alongside an LLM.
- [S.T.A.R.Tbox Current Focus](https://github.com/ysslincofficial/S.T.A.R.Tbox-Current-Focus) — The active software workspace, containing document processing, resource search, web scraping, and optional AI-assisted synthesis.
- [S.T.A.R.Tbox To Be Consolidated](https://github.com/ysslincofficial/S.T.A.R.Tbox-To-Be-Consolidated) — An earlier development codebase retained for reference and future consolidation, not the active development repository.

## Setup and Running
Requirements: Node.js 24 and pnpm 12. See the [Current Focus README](https://github.com/ysslincofficial/S.T.A.R.Tbox-Current-Focus/blob/main/README.md) and [environment configuration](https://github.com/ysslincofficial/S.T.A.R.Tbox-Current-Focus/blob/main/.env.example).

```bash
git clone https://github.com/ysslincofficial/S.T.A.R.Tbox-Current-Focus.git
cd S.T.A.R.Tbox-Current-Focus
pnpm install --frozen-lockfile
``
Copy `.env.example` to `.env` and configure the environment. Add `GROQ_API_KEY` for AI synthesis.

```bash
pnpm --filter @workspace/api-server dev
```
In a second terminal:

```bash
PORT=3000 BASE_PATH=/ pnpm --filter @workspace/platform dev
```
Open `http://localhost:3000`. The interface proxies API requests to port 8080. Available checks: `pnpm typecheck`, `pnpm build`, and `pnpm test`.

## Using the System
S.T.A.R.Tbox is organized as a shared analytical workspace with a collection of interconnected tools. The workspace is where information is gathered, examined, organized, and developed into useful findings.

The interface uses circular tool selectors. Clicking a circle opens its corresponding panel. Within each panel, the Options control lets you choose which cards to display. Each card provides a particular function or area of work within that panel. You select the cards relevant to the information or task you are working on, then use them to add material, examine information, or work with the results.

Information brought into one part of the system can be used by other parts. Notes, uploaded material, connected web resources, selected analytical frameworks, and other workspace information provide the material for internal analysis. When you select Submit in the workspace header, the synthesis process examines the available material and, when an AI provider is configured, generates insights. Results and related information can then be examined through the relevant panels rather than remaining isolated in the tool where they were first entered.

The panels have different purposes within this process:
- [Brainstorm](https://github.com/ysslincofficial/S.T.A.R.Tbox-Current-Focus/blob/main/artifacts/platform/src/BrainstormPanel.tsx) is where you introduce information.
- [Framework](https://github.com/ysslincofficial/S.T.A.R.Tbox-Current-Focus/blob/main/artifacts/platform/src/FrameworkPanel.tsx) provides the analytical perspectives used to examine that content.
- [Integrations](https://github.com/ysslincofficial/S.T.A.R.Tbox-Current-Focus/blob/main/artifacts/platform/src/IntegrationsPanel.tsx) brings external reference material into the workspace.
- [Ecosystem](https://github.com/ysslincofficial/S.T.A.R.Tbox-Current-Focus/blob/main/artifacts/platform/src/EcosystemPanel.tsx) examines the conditions surrounding the subject being analyzed.
- [Recommendations](https://github.com/ysslincofficial/S.T.A.R.Tbox-Current-Focus/blob/main/artifacts/platform/src/RecommendationsPanel.tsx) brings information and analysis together.
- [Design](https://github.com/ysslincofficial/S.T.A.R.Tbox-Current-Focus/blob/main/artifacts/platform/src/DesignPanel.tsx) applies workspace information to visual development.
- [Inventory](https://github.com/ysslincofficial/S.T.A.R.Tbox-Current-Focus/blob/main/artifacts/platform/src/InventoryPanel.tsx) organizes the material and assets associated with the workspace.
- [Identity](https://github.com/ysslincofficial/S.T.A.R.Tbox-Current-Focus/blob/main/artifacts/platform/src/IdentityPanel.tsx) provides an overview of the information and outputs associated with the workspace.

## Development Status
The Current Focus repository is a working software prototype with the following functionality:
- Information input: notes and file uploads, with text extraction from supported formats including PDF, Word, spreadsheets, presentations, OpenDocument files, EPUB, and text/code files. Images, audio, and video can be stored and viewed or played, but their contents are not analyzed.
- Framework analysis: select analytical frameworks and pass them into AI synthesis to generate findings, actions, and tensions.
- Web research: connect public URLs and scrape page content, metadata, structured data, feeds, selected subpages, and linked data files. Matched-resource searches currently cover Archive.org, Wikipedia, and Project Gutenberg.
- Ecosystem analysis: enter and adjust business, community, cultural, and ecological indicators. Some scores can be informed by generated insights, but geographic baselines are preset data, not live regional datasets. Competitor, pricing, and demand inputs are currently manually selected rather than gathered from live market sources.
- Recommendations: generate AI-assisted insight cards when a provider is configured, match brainstorm content against supported resource sources, and produce rule-based action, priority, roadmap, launch, and organizational suggestions.
- Design: generate rule-based recommendations for imagery, fonts, layouts, and visual styles from workspace content, frameworks, and ecosystem scores. It does not create finished visual assets or websites.
- Inventory and Identity: add, browse, search, sort, and remove workspace items; retain inventory and session information through the application's database; and view a summary of workspace content, frameworks, intelligence, insights, style, and inventory.

The prototype does not yet provide authenticated live API or external database integrations, automatic analysis of image/audio/video content, comprehensive live market or regional data, or a public individual profile and web presence. It also does not provide community networking, messaging, product listings for sale, checkout, or e-commerce functionality. AI synthesis depends on a configured provider; without one, the application can still run its non-AI functions.

## Development Direction
Development is moving toward three connected parts:
- Analytical layer: develop the existing tools into a more complete system for analyzing businesses, organizations, communities, resources, infrastructure, and regional conditions. This includes moving beyond preset indicators toward connected, usable information that can reveal relationships, gaps, capacity, and opportunities across a region.
- Inventory layer: develop the existing workspace inventory into a more complete way for individuals and organizations to organize and manage their resources, assets, products, services, and experiences.
- Front-facing interface: develop an individual profile and web presence, with a social-media-style interface where people can continue their analysis and work, connect with others in their communities, and present or sell the products, services, and experiences they choose to offer.

The larger purpose is to connect these parts into a regional development system: using individual and organizational information, resources, activity, and connections to build a clearer picture of what exists in a region, what it can do, what is missing, and where opportunities for development can be created.

## Licensing
Original S.T.A.R.Tbox materials owned by or authorized for licensing by YSSL Inc. are governed by the [S.T.A.R.Tbox MIT License](https://github.com/ysslincofficial/S.T.A.R.Tbox/blob/main/LICENSE). Third-party materials retain their respective terms.

## Support
Support contributes to software development, MAPS maintenance, analytical tools, and practical applications. [Sponsor YSSL on GitHub Sponsors](https://github.com/sponsors/ysslincofficial) or contact [hi@yoursweetspot.life](mailto:hi@yoursweetspot.life).
