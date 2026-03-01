# Repository Context: `github-rss-monitor`

## Overview
`github-rss-monitor` is an automated TypeScript application built to routinely monitor and fetch specified GitHub XML/RSS feeds (such as the Solana Improvement Documents PRs). It processes new items through OpenAI to generate concise summaries of their content and broadcasts the finalized, summarized updates directly to a Telegram channel/chat via a bot. 

## Core Technologies
- **Runtime Environment:** [Bun](https://bun.sh/) (Fast, all-in-one JS runtime)
- **Language:** TypeScript (`^5.0.0`)
- **Database ORM:** Drizzle ORM (`drizzle-orm`, `drizzle-kit`) for typed DB interactions
- **Database System:** PostgreSQL (`postgres` driver, PostgreSQL 15 deployed via Docker)
- **AI Integration:** Vercel AI SDK (`ai`, `@ai-sdk/openai`) to parse new feed events and derive natural language summaries of item contents
- **RSS Parsing:** `rss-parser` for deserializing RSS/Atom feeds
- **Task Scheduling:** `node-cron` orchestrating repeated polling loops
- **Messaging/Bot Integration:** `node-telegram-bot-api` to push alerts to Telegram
- **Logging:** Structured JSON and formatted CLI logging utilizing `pino` and `pino-pretty`

## Project Structure & Architecture
- **`src/index.ts` (Entry Point):** Defines and configures the core `node-cron` routines executed in cycles:
  1. `fetchFeedsJob`: Fetches raw XML/RSS data over configured feed URLs, validates new items via their GUIDs, and persists new entries to the database.
  2. `generateSummariesJob`: Finds new records without an AI summary, feeds them to the OpenAI chat model for condensation, and updates the rows.
  3. `sendNotificationsJob`: Finds ready elements, packages their updates into a readable Telegram HTML/Markdown payload, and broadcasts them, flagging them as `notified: true` in the DB.
- **`src/services/`:** Segregated service modules handling RSS parsing (`rss`), AI generation (`ai`), and external WebHook pushes (`telegram`).
- **`src/db/`:** Tracks database configuration (`index.ts`) and database schema references via Drizzle (`schema.ts`).
- **`src/utils/`:** Contains core structured logging configurations (`logger.ts`).

## Tooling & Configuration

### Docker Setup
- **`Dockerfile`:** Built efficiently from the `oven/bun:1` image. It caches dependencies utilizing `bun install --frozen-lockfile` and triggers `bun run src/index.ts` natively in the container without heavy node wrappers.
- **`docker-compose.yml`:** Defines a multi-container architecture.
  - `db`: Launches a `postgres:15-alpine` container running a persistent layer managed under a Docker volume (`pgdata`). Includes automatic restart policies (`always`).
  - `app`: Builds the local Docker image, sets `unless-stopped` restart protocols, guarantees it spins up dynamically after the `db`, and sources environment variables automatically from `.env`.

### Code Quality (Prettier + ESLint + TS)
- **Formatter (`.prettierrc`):** Incorporates standard 2-space tabs and robust line printing but uniquely extends using the `@trivago/prettier-plugin-sort-imports`. Import syntax is actively sorted via grouping policies: native node (`^node:`), third-party assets (`<THIRD_PARTY_MODULES>`), and localized relative imports (`^[./]`).
- **Linter (`eslint.config.js`):** Fully leverages the modern Flat Config structure (ESLint v9+) mapping `@eslint/js` base targets, extending `tseslint.configs.recommended`, integrating with `eslint-config-prettier` to negate layout conflicts, and utilizing strict global exclusion paths for lockfiles (`bun.lockb`) and `dist/`.
- **TypeScript (`tsconfig.json`)**: Configured strictly to leverage the bundled capabilities inside Bun, guaranteeing correct typing interfaces with external API parameters.

### Build and Package Ecosystem
- **`package.json`**: Wraps vital commands allowing execution bounds for `bun x drizzle-kit push|studio`, continuous execution (`dev`), formatting, and robust linting configurations (`lint`, `lint:fix`).
- **`.gitignore`**: Effectively blocks heavy asset caches (`node_modules`), temporary artifacts (`tmp`, `.bun`), localized environment credentials (`.env*`), operational database journals (SQLite variations if debugged locally), bundled distributions (`dist`), macOS `DS_Store`, and traditional IDE state directories (`.vscode`, `.idea`). 

### Environment (`.env`)
The program references a `.env` schema (`.env.example` available) generally spanning database credentials (`DATABASE_URL`), the optional OpenAI API key targeting AI abstraction, structural Telegram setup (bot token + chat ID), and customizable cron-interval settings for fetching latency logic.
