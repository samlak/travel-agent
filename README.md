# Kiro Travel

Kiro Travel is a step-by-step cross-border travel, lifestyle, and relocation agent. Instead of answering a travel question with a one-shot search dump, it clarifies the traveler's goal, runs a multi-step live-research workflow, and saves inspectable artifact cards (visa packs, housing samples, budget charts, event itineraries, relocation checklists) into a local SQLite trip memory that is searchable from the sidebar.

## Stack

- **Next.js 16.5.1 (App Router) + React 19 + Tailwind CSS v4 + shadcn / `@base-ui/react`** — UI and API routes
- **Eve (`eve` npm package, `eve.dev`)** — filesystem-first durable agent framework: `withEve` in `next.config.ts`, `useEveAgent` on the client
- **Google Gemini via `@ai-sdk/google`** — agent model `gemini-4-hydrogen` (1M context window, medium reasoning)
- **Exa API (`exa-js`)** — primary live web search with domain filters and highlights
- **Gemini Google Search grounding (`@google/genai`)** — search fallback / optional parallel grounding
- **open.er-api.com** — live FX rates for `get_exchange_rate`
- **SQLite (`better-sqlite3`) + Drizzle ORM + FTS5** — local trip database at `data/kiro-travel.db` (WAL mode)

## Quick start

```bash
# Node 24 (see .nvmrc)
nvm use

npm install

# Required env (.env is gitignored):
#   GEMINI_API_KEY=...      # Gemini model + search grounding
#   EXA_API_KEY=...         # optional; enables Exa search, Gemini grounding is the fallback
cp /dev/null .env   # then add the keys

npm run dev         # http://localhost:3000
```

Environment variables:

| Variable | Effect |
| --- | --- |
| `GEMINI_API_KEY` | Required. Gemini model access and search-grounding fallback. |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Alternative name accepted for the Gemini key. |
| `EXA_API_KEY` | Enables Exa search; without it every search falls back to Gemini grounding. |
| `ENABLE_GEMINI_SEARCH_GROUNDING` | Set to `true` to always run Gemini grounding in addition to Exa. |
| `KIRO_DB_PATH` | Overrides the SQLite database path (default `./data/kiro-travel.db`). |
| `OUTBOUND_RATE_LIMIT_RPS` | Sliding-window cap on outbound provider requests (Exa, Gemini grounding, FX). Defaults to `10` requests per second; excess calls are delayed, never dropped. |

The database file and schema are created automatically on first run (`lib/db/index.ts` runs `CREATE TABLE IF NOT EXISTS`, including the FTS5 virtual table), so no migration step is needed to start developing.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js dev server (also compiles the Eve agent from `agent/`) |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` / `npm run format` | ESLint / Prettier |

## How it works (short version)

1. The home screen (`/`) offers mode pills (Full Plan, Visa & Permits, Housing, Lifestyle & Events, Cost & FX, Relocation) and starter prompts. Starting a trip `POST`s a new trip to `/api/trips` and routes to `/s/[tripId]`.
2. The conversation view binds an Eve agent session to the trip (`useEveAgent` with `clientContext: { tripId, mode, ... }`) and streams turns, tool steps (`Worked for Xs · N steps`), quick-reply question chips, and artifact cards.
3. The Eve agent loads one of three skills by intent (leisure, business/conference, permanent relocation) and calls its 18 typed tools in `agent/tools/` covering visas, permits, medical rules, hotels, monthly rentals, move-in costs, FX, living costs, banking, events, experiences, food, transport, and artifact persistence.
4. Live search results come from Exa (cached 30 minutes in `search_cache`), falling back to Gemini Google Search grounding; FX quotes come from open.er-api.com. All outbound provider calls are throttled to at most 10 requests per second by default.
5. Everything durable lives in local SQLite: trip profiles, messages, artifacts, search cache, and an FTS5 index that powers sidebar conversation search (`Cmd/Ctrl+K`).

## Repository layout

```
agent/
  agent.ts              # Eve agent definition (model gemini-4-hydrogen, 1M context)
  instructions.md       # Core agent behavior rules
  channels/eve.ts       # Eve channel auth (vercelOidc / localDev / none)
  skills/               # leisure-travel, business-conference, relocation-permanent
  tools/                # 18 defineTool() files, auto-discovered by Eve
  lib/                  # live-search.ts (Exa/Gemini/FX), rate-limit.ts, trip-context.ts
app/
  page.tsx              # Home screen (server-rendered sidebar trips)
  s/[tripId]/page.tsx   # Trip session page (loads trip, messages, artifacts)
  api/trips/...         # REST endpoints for trips, search, messages, artifacts
components/
  kiro/                 # Product UI: sidebar, home screen, conversation, artifact drawer
  ui/                   # shadcn primitives
lib/
  db/                   # Drizzle schema, queries, SQLite bootstrap
data/                   # kiro-travel.db (gitignored)
docs/
  architecture.md       # End-to-end system walkthrough
  agent.md              # Agent, skills, and full tool reference
  api.md                # HTTP API, database schema, and search behavior
  ui-reference/         # Original design reference screenshots
```

## Documentation

- [docs/architecture.md](docs/architecture.md) — how a trip flows from UI to agent tools to SQLite, plus outbound request throttling
- [docs/agent.md](docs/agent.md) — agent model config, skills, tool catalog, artifact types
- [docs/api.md](docs/api.md) — REST endpoints, database tables, FTS5 search, env vars

`PLAN.md` and `HANDOFF.md` are historical planning documents kept for context; where they disagree with the code (they describe the model as `gemini-helium`, while the shipped agent runs `gemini-4-hydrogen`), the code and `docs/` are authoritative.
