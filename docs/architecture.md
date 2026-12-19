# Architecture

This document describes how Kiro Travel works end to end, as implemented in this repository.

## Components

| Component | Location | Responsibility |
| --- | --- | --- |
| Next.js UI | `app/`, `components/kiro/` | Home screen, trip sessions, sidebar search, artifact drawer |
| Eve agent | `agent/` | Model config, instructions, skills, tools, channel auth |
| Local database | `lib/db/`, `data/kiro-travel.db` | Trips, messages, artifacts, search cache, FTS5 index |
| Search providers | `agent/lib/live-search.ts` | Exa search, Gemini Google Search grounding, FX rates |
| Rate limiting | `agent/lib/rate-limit.ts` | Sliding-window throttle over all outbound provider calls |

## Agent configuration

`agent/agent.ts` defines the Eve agent:

- Model: `google("gemini-4-hydrogen")` through `@ai-sdk/google`, using `GEMINI_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY`.
- Context window: 1,048,576 tokens; reasoning effort `medium`.
- `better-sqlite3` is declared as an external dependency so the native module is available to tools at runtime.

Eve integrates with Next.js in three places:

- `next.config.ts` wraps the config with `withEve` (wiring the agent endpoints and build pipeline) and marks `better-sqlite3` as a `serverExternalPackages` entry.
- `agent/channels/eve.ts` defines the channel with auth providers `vercelOidc()`, `localDev()`, and `none()`; local development authenticates through the local-dev provider.
- The browser binds to the agent with `useEveAgent` from `eve/react` and turn events from `eve/events`.

## Trip lifecycle

1. **Home screen** (`app/page.tsx` -> `components/kiro/home-screen.tsx`): the user picks a mode pill (`full_plan`, `visa_permits`, `housing`, `lifestyle_events`, `cost_fx`, `relocation`), types a prompt, and may attach up to 3 files (images, PDF, `.txt`, `.md`).
2. **Trip creation**: `handleStartTrip` in `components/kiro/travel-workspace.tsx` `POST`s `{ title, mode, purpose }` to `/api/trips`, stores the pending prompt and attachments in component state, and rewrites the URL to `/s/{tripId}`. No Eve session exists yet.
3. **Session page** (`app/s/[tripId]/page.tsx`): server-renders the workspace with the trip, its persisted messages, and its artifacts already loaded from SQLite.
4. **Agent binding** (`components/kiro/conversation-view.tsx`): `useEveAgent` resumes a saved Eve session (`eve_session_json` / `session_id`) when one exists, so reloading a trip resumes the same durable conversation. Every send goes through `prepareSend`, which attaches `clientContext: { tripId, mode, destination, passportCountry }`. The pending home-screen prompt (plus file parts) is sent once, automatically.
5. **Session persistence**: `onSessionChange` `PATCH`es `{ sessionId, eveSession }` to `/api/trips/{tripId}`; message changes are debounced (500 ms) and `PATCH`ed as `messages`, which also refreshes the FTS5 index and the trip's `updated_at`.
6. **Agent turn**: instructions in `agent/instructions.md` route by intent to one of the skills; the model clarifies with `ask_traveler_questions` (which ends the turn so the UI can render quick-reply chips) when passport, dates, budget, or purpose are missing, then runs focused research tools sequentially, citing source URLs.
7. **Artifacts**: research results are persisted with `save_travel_artifact`; the conversation view renders them as clickable cards, and `components/kiro/artifact-drawer.tsx` renders a detail drawer per artifact type (checklist rendering for `relocation_checklist`, bar chart from `data.chartSeries` for `budget_chart`, tabbed switching across artifacts).
8. **Follow-ups**: the agent reads prior artifacts with `get_trip_artifacts`, researches only the delta, and updates an existing artifact in place by reusing its `artifactId`.

## Live search strategy

`agent/lib/live-search.ts` centralizes outbound research:

- **Exa** (`runExaSearch`) is the primary path when `EXA_API_KEY` is set. It issues `exa.search` with optional domain include/exclude lists and highlight contents, mapping results to `{ title, url, snippet, publishedDate }` sources.
- **Gemini Google Search grounding** runs as a fallback whenever Exa returns no sources, is unavailable, or `ENABLE_GEMINI_SEARCH_GROUNDING=true` requests grounding in addition to Exa. It calls `@google/genai` interactions with the `google_search` tool on `gemini-4-hydrogen` and extracts both a grounded summary and result URLs.
- **FX** (`fetchExchangeRate`) calls `https://open.er-api.com/v6/latest/{FROM}` and returns rate, inverse rate, and converted amount.
- All three cache into the SQLite `search_cache` table keyed by a SHA-256 hash of the request payload (Exa and FX with a 30-minute TTL). Expired entries are deleted on read. The cache also absorbs repeat questions: an identical search inside the TTL window costs zero outbound requests.

## Outbound request throttling

Providers enforce a requests-per-second allowance (10 by default), while a single agent turn can trigger several searches at once. `agent/lib/rate-limit.ts` therefore funnels every outbound call — the Exa search, the Gemini grounding interaction, and the FX `fetch` — through one serialized queue guarded by a trailing 1000 ms sliding window:

- Each call reserves a slot; a slot is only granted while fewer than `OUTBOUND_RATE_LIMIT_RPS` (default `10`) outbound calls occurred in the trailing second.
- Calls beyond the allowance are delayed until the oldest timestamp leaves the window, so bursts are phased out over time rather than failing with provider 429 responses. Calls are queued, never dropped.
- Only external provider traffic is throttled. Local SQLite reads/writes and the app's own `/api/trips*` endpoints are unaffected, and the client already debounces its message-sync `PATCH`es (500 ms).
- The throttle state is per Node process; because Eve tools run inside the Next.js server that compiled the agent, one queue covers all concurrent tool calls in practice.

## Trip and session resolution

Tools never receive a guaranteed `tripId` — the Eve session may predate trip creation. `agent/lib/trip-context.ts` resolves the trip by: lookup by `tripId`, then lookup by Eve `sessionId` (stamping the session onto the trip when found), then creating a new trip row as a fallback. This keeps agent-side writes attached to the correct sidebar entry.

## Database and search

See [api.md](api.md) for the table-by-table schema, the FTS5 query pipeline (prefix-token AND queries with bm25 ranking, degrading to a `LIKE` fallback), and endpoint contracts.

## Runtime details

- SQLite runs in WAL mode with `busy_timeout = 5000` and foreign keys ON; the handle is cached on `globalThis` to survive Next.js module reloads.
- The schema is ensured idempotently at startup (`CREATE TABLE IF NOT EXISTS`, plus the `trip_search_fts` virtual table), so `drizzle-kit` (`drizzle.config.ts`) exists for schema iteration rather than as a required boot step.
- Trip pages and the home page are `dynamic = "force-dynamic"` because they read SQLite at request time.
- `.eve/` and `.output/` hold Eve build/compile artifacts and are gitignored, as is `data/*.db*`.
