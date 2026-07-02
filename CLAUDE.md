# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**GRIPS** (Gemini Resale Intelligence & Procurement System): a full-stack app that analyzes garment photos with Gemini, generates Poshmark/Depop liquidation strategies, and runs a self-replenishing "revolving fund" that buys to fill wardrobe gaps. `specs/info.md` is the original design doc.

> ⚠️ `specs/info.md` was written against the **deprecated** `@google/generative-ai` SDK (`getGenerativeModel`, `generateContent`, `gemini-1.5-*`). The actual code uses the **new Interactions API** (`@google/genai` v2, `client.interactions.create`, `gemini-3.5-flash`). Treat the spec as the product/architecture reference, **not** the SDK reference — following its code snippets verbatim reintroduces the old API.

## Commands

```bash
npm install
npm run dev      # full-stack dev server (Express + Vite middleware) on http://localhost:3001
npm run build    # note the --config flag: vite root is client/, so plain `vite build` fails
npm start        # production: NODE_ENV=production, serves prebuilt dist/
npm test         # runs tests/e2e.test.js on port 3005
```

Run a single test group (node:test name filter):
```bash
node --test-name-pattern="Liquidation" tests/e2e.test.js
```

Requires `GEMINI_API_KEY` in `.env` for the live vision route (`npm test` mocks it, so tests need no key).

## Architecture

**Single-port full-stack.** `server/index.js` is the only entry point for both `dev` and `start`. In dev it mounts Vite in middleware mode (loading `client/vite.config.ts` for the React + Tailwind plugins) and serves `client/index.html` via `transformIndexHtml` as an SPA fallback; in prod it serves the static `dist/` build. API routes are registered under `/api` **before** the SPA fallback, and both fallbacks skip `/api/*` so API 404s stay JSON.

**All state is in-memory** — there is no database. `inventoryDB` and `fundBalance` (`server/services/procurementService.js`) and `systemLogs` (`server/services/loggingService.js`) are module-level `let` bindings. State resets on every server restart; the starting fund balance is `124.50`. When adding features, follow this pattern rather than introducing a DB unless asked.

**Request flow is layered:** `routes/*.js` → `controllers/*.js` → `services/*.js`. Controllers handle HTTP + validation; services hold business logic and own the mutable state. `LoggingService.addLog(type, message, metadata)` is the shared audit sink used by every service (types: `INFO | ACTION | WARNING | FINANCIAL`).

**The closed economic loop** (the core domain concept, spread across services):
- `liquidationService.processLiquidation(item)` — routes to Depop (vintage/trendy tags) vs Poshmark, tiers the action (`individual_listing` / `bundle` / `donation`) by condition + value, prices at `estimatedValue * 1.2`, and emits a serialized `puppeteerScriptMock` string.
- `procurementService.identifyGaps()` — compares active inventory against `TARGET_WARDROBE_MODEL` to propose purchases; `authorizePurchase()` **debits** the fund (rejects if insufficient); `reconcileSaleRevenue()` marks an item `sold` and **credits** the fund. Sales fund future purchases.

**Vision pipeline:** `visionService.analyzeImage(base64)` calls the Interactions API with `response_format` JSON schema (`server/config/gemini.js`) → `analysisController` validates the output with `AnalysisSchema.safeParse` before returning. The frontend (`client/src/hooks/useGripsStore.ts`) orchestrates the full intake: `analyze-image` → `generate-strategy` → `POST /api/inventory`, then refetches inventory/proposals/logs.

## Conventions & gotchas

- **Two Zod schema files must stay in sync:** `server/utils/schema.js` (backend validation) and `client/src/types/schema.ts` (frontend types). The garment field is spelled `category` (an earlier `catagory` typo caused bugs).
- **ESM everywhere** (`"type": "module"`): relative imports need explicit `.js` extensions in `server/`.
- `response_format` makes Gemini return clean JSON in `interaction.output_text`; `utils/jsonParser.js` is a fence-stripping safety net, not the primary parser.
- Tests mock Gemini by overriding `client.interactions` on the exported `client` (see `tests/e2e.test.js`), so the vision route runs without network/keys.
