# HTTP API, database & search

## Endpoints

All endpoints are local JSON routes under `/api/trips`. The Eve agent's own transport is wired separately by `withEve` in `next.config.ts` and is not part of this table.

### `GET /api/trips`
Sidebar list. Returns `{ trips: SidebarTripItem[] }` — up to 80 trips ordered by `updated_at DESC`, each with `id`, `sessionId`, `title`, `mode`, `category`, `purpose`, `destination`, `passportCountry`, `originCountry`, `duration`, `artifactCount`, `createdAt`, `updatedAt`.

### `POST /api/trips`
Creates a trip. Body (all fields optional): `{ id?, sessionId?, title?, mode?, category?, purpose?, passportCountry?, originCountry?, destination?, duration?, budget?, profile? }`. `mode`/`category`/`purpose` are validated against the enums below; invalid payloads return `400` with Zod error details. Responds `201` with `{ trip }`. The UI sends `{ title, mode, purpose }` when starting a trip.

### `GET /api/trips/{tripId}`
Full trip payload: `{ trip, messages, artifacts }` — the trip row, its messages ordered by `created_at`, and its artifacts ordered by `updated_at DESC`. `404` if the trip does not exist.

### `PATCH /api/trips/{tripId}`
Updates the trip and/or upserts messages in one call. Body may contain any of the create fields plus:
- `sessionId`, `eveSession` — used by the client to persist the durable Eve session.
- `messages: [{ id, role: "user" | "assistant", text, parts, steps?, quickReplies?, followUps?, createdAt? }]` — upserted by `id`; message text is also indexed into FTS5, and syncing bumps the trip's `updated_at`.

Returns `{ trip, artifacts }`. `404` unknown trip, `400` invalid payload.

### `DELETE /api/trips/{tripId}`
Deletes the trip, its messages/artifacts (cascade), and its FTS5 rows. Returns `{ ok: true }` or `404`.

### `GET /api/trips/search?q=&mode=&destination=&limit=`
Sidebar conversation search. `q` is free text; `mode` must be one of the trip modes; `destination` is a case-insensitive contains filter; `limit` clamps to 1–60 (default 25). Returns `{ results: SearchMatchItem[] }` where each item carries `tripId`, `sessionId`, `title`, `destination`, `mode`, `category`, `matchedType` (`trip` | `message` | `artifact`), `matchedId`, `matchedTitle`, `snippet`, `updatedAt`, `artifactCount`.

Search behavior (`searchTripsAndInfo` in `lib/db/queries.ts`):
- Empty `q`: lists recent trips (optionally filtered by mode/destination), snippet taken from the latest artifact summary, else latest message, else destination.
- With `q`: the query is tokenized (up to 8 alphanumeric tokens) into an FTS5 prefix `"token"*` AND-expression ranked by `bm25(trip_search_fts, 2.0, 2.0, 1.0)` (title and destination weighted above body) with a `snippet()` projection.
- If FTS returns nothing or the expression cannot be parsed, it degrades to a `LIKE` match over trip titles and destinations.

## Database (`lib/db/`)

SQLite file `data/kiro-travel.db` (override with `KIRO_DB_PATH`), opened with `better-sqlite3` in WAL mode (`busy_timeout = 5000`, foreign keys ON) and wrapped with Drizzle. The handle is memoized on `globalThis`. The full schema is created idempotently at startup in `lib/db/index.ts`; `lib/db/schema.ts` is the Drizzle source of truth and `drizzle.config.ts` targets it for `drizzle-kit` iterations.

| Table | Columns | Notes |
| --- | --- | --- |
| `trips` | `id`, `session_id`, `title`, `mode`, `category`, `purpose`, `passport_country`, `origin_country`, `destination`, `duration`, `budget_json`, `profile_json`, `eve_session_json`, `created_at`, `updated_at` | One row per trip thread. `session_id` links the trip to its durable Eve session; `budget_json`/`profile_json` hold structured budget and free-form profile metadata. |
| `messages` | `id`, `trip_id`, `role`, `text`, `parts_json`, `steps_json`, `quick_replies_json`, `follow_ups_json`, `created_at` | Client-synced transcript including raw message parts and optional step/chip payloads. Cascade-deleted with the trip. |
| `travel_artifacts` | `id`, `trip_id`, `type`, `title`, `summary`, `data_json`, `sources_json`, `created_at`, `updated_at` | Clickable cards saved by `save_travel_artifact`; `type` is one of `visa_pack`, `housing_samples`, `budget_chart`, `events_itinerary`, `relocation_checklist`, `local_guide`. |
| `search_cache` | `cache_key`, `provider`, `results_json`, `expires_at` | Provider response cache (Exa/FX, 30-minute TTL) keyed by a SHA-256 hash of the request payload; expired rows are deleted lazily on read. |
| `trip_search_fts` | `trip_id`, `item_type`, `item_id`, `title`, `destination`, `body` | FTS5 virtual table (`unicode61 remove_diacritics 2`). One row per trip/message/artifact; writes are delete-then-insert upserts keeping the index current. |

## Enumerations (`lib/db/schema.ts`)

- `TRIP_MODES`: `full_plan`, `visa_permits`, `housing`, `lifestyle_events`, `cost_fx`, `relocation`
- `TRIP_CATEGORIES`: `visa_entry`, `housing_stays`, `events_lifestyle`, `relocation`, `trip_plans`
- `TRIP_PURPOSES`: `leisure`, `business_conference`, `relocation`
- `ARTIFACT_TYPES`: `visa_pack`, `housing_samples`, `budget_chart`, `events_itinerary`, `relocation_checklist`, `local_guide`

Category derivation: purpose `relocation` forces category `relocation`; otherwise mode maps as `visa_permits -> visa_entry`, `housing -> housing_stays`, `lifestyle_events -> events_lifestyle`, `relocation -> relocation`, `full_plan`/`cost_fx -> trip_plans`.

## Environment variables

| Variable | Used by | Effect |
| --- | --- | --- |
| `GEMINI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY` | Agent model, Gemini grounding | Required for the agent and the search-grounding fallback. |
| `EXA_API_KEY` | `runExaSearch` | Enables Exa as the primary search provider; without it searches use Gemini grounding only. |
| `ENABLE_GEMINI_SEARCH_GROUNDING` | `runExaSearch` | `true` runs Gemini grounding in addition to Exa on every search. |
| `KIRO_DB_PATH` | `lib/db/index.ts` | Overrides the SQLite database file location. |
| `OUTBOUND_RATE_LIMIT_RPS` | `agent/lib/rate-limit.ts` | Cap for outbound provider requests per trailing second (default `10`); excess calls are delayed, not dropped. |
