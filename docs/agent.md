# Agent reference

How the Eve agent in `agent/` is configured and what it can do.

## Definition (`agent/agent.ts`)

- Model: `gemini-4-hydrogen` via `@ai-sdk/google` (`GEMINI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY`).
- Context window: 1,048,576 tokens; reasoning effort `medium`.
- `better-sqlite3` is listed under `build.externalDependencies` so tools can use the native SQLite driver at runtime.
- Channel (`agent/channels/eve.ts`): `eveChannel` with auth providers `vercelOidc()`, `localDev()`, and `none()`; local development authenticates via the local-dev provider.

## Instructions (`agent/instructions.md`)

The agent is **Kiro Travel**, a step-by-step cross-border travel, lifestyle, and relocation advisor. Core rules:

1. **Adapt, never dump** — no one-shot answers; load the matching skill for the intent (leisure, business/conference, relocation).
2. **Clarify before heavy research** — if passport, destination, dates/duration, or budget are missing, call `update_trip_profile` with what is known, then `ask_traveler_questions` with 2–4 questions and clickable chips. Skip redundant questions when the traveler already answered or asked to start researching.
3. **Keep trip memory synchronized** — call `update_trip_profile` whenever passport, origin, destination, dates, purpose, or budget change, so the sidebar title/category and search index stay accurate. The turn's `clientContext` carries `{ tripId, mode }`; pass `tripId` to the persistence tools when present.
4. **Multi-step live research** — run focused tools step-by-step and always cite real source URLs returned by the search tools; never invent fees, prices, or dates.
5. **Save artifacts and refine on follow-ups** — persist research outcomes with `save_travel_artifact`; on follow-ups read existing artifacts first (`get_trip_artifacts`), research only the delta, and update in place by reusing `artifactId`.
6. **Response style** — clear, structured, scannable; show prices in destination and home currency via `get_exchange_rate`; end completed turns with 2–3 suggested next steps.

## Skills (`agent/skills/`)

Each skill file carries a front-matter `description` used for on-demand loading:

| Skill | When it loads | Workflow summary |
| --- | --- | --- |
| `leisure-travel.md` | Vacations, solo travel, city breaks, sightseeing, hotels/short stays | Ask dates, passport, vibe, party/stay preference, budget tier; then visa + entry rules, hotels/short stays, events, experiences, food/lifestyle, transport; save visa/housing/budget/events artifacts |
| `business-conference.md` | Conferences, trade shows, client meetings, short business visas | Ask event/venue + dates, passport, commute tolerance; then business visa options, venue-proximate hotels, airport/city transit; save artifacts |
| `relocation-permanent.md` | Permanent relocation, settling down | Ask timeline, sponsorship path, residency eligibility, monthly housing budget, upfront capital; then entry visa, residency permits, medical tests, monthly rentals, move-in costs, banking/setup; save relocation checklist artifacts |

## Tool catalog (`agent/tools/`, 18 files)

All tools use Eve `defineTool` with Zod-validated inputs and human-readable `label.start` / `label.complete` strings that surface in the UI step trace.

### Discovery & trip profile
| Tool | Purpose |
| --- | --- |
| `ask_traveler_questions` | Ends the turn with 1–4 tailored questions plus clickable quick-reply chips (per-intent `leisure` / `business_conference` / `relocation` / `general` question sets). `endsTurn: true`. |
| `update_trip_profile` | Creates or updates the active trip (title, destination, passport/origin country, duration, purpose, mode, budget, free-form profile metadata) in SQLite. |

### Visa, permits & medical
| Tool | Purpose |
| --- | --- |
| `search_visa_options` | Live visa options/durations (30/60-day, e-visa, VOA, business), government fees, and processing times by passport and destination. |
| `search_residency_permits` | Long-term permits, work/freelance/remote/golden visa paths, sponsorship, income criteria, renewals, dependent rules. |
| `search_medical_and_entry_rules` | Mandatory medical tests, vaccinations, insurance mandates, digital entry/customs forms. |

### Accommodation, hotels & real estate
| Tool | Purpose |
| --- | --- |
| `search_hotels_and_short_stays` | Hotels, boutique stays, serviced apartments: nightly/weekly ranges, neighborhood vibe, venue/transit proximity. |
| `search_monthly_rentals` | Real monthly/annual rentals: neighborhood price ranges, furnished vs unfurnished, lease terms. |
| `estimate_move_in_costs` | Itemized upfront move-in capital (deposit, agency fee, advance rent/cheques, utility deposits, internet, starter furniture) in local and home currency. |

### Money, currency & living costs
| Tool | Purpose |
| --- | --- |
| `get_exchange_rate` | Live FX rate and amount conversion between any two currencies. |
| `estimate_living_costs` | Groceries, dining, transit, utilities, SIM/data, lifestyle buffer for a destination over N days, in local and home currency. |
| `search_banking_and_setup` | Newcomer banking/fintech accounts, SIM/eSIM plans, residency ID steps, arrival setup. |

### Lifestyle, events & experiences
| Tool | Purpose |
| --- | --- |
| `search_local_events` | Concerts, conferences, festivals, exhibitions during the traveler's window. |
| `search_experiences_and_spots` | Vacation spots, landmarks, neighborhoods, day trips, solo/group experiences. |
| `search_food_and_lifestyle` | Food culture, dietary options (halal/vegan/allergies), cafes/coworking, gyms, etiquette. |
| `search_local_transport` | Airport transfers, transit passes, ride-hailing apps, intercity travel, license conversion. |

### Artifacts & local memory
| Tool | Purpose |
| --- | --- |
| `save_travel_artifact` | Persists a clickable artifact card/chart; reuses `artifactId` to update in place on follow-ups. |
| `get_trip_artifacts` | Reads the active trip's profile and saved artifacts (optionally filtered by type) for comparison/refinement. |
| `search_saved_trips` | FTS5 search over past trips, conversations, destinations, and artifacts. |

Search-type tools take a natural-language query plus domain filters where relevant and return source lists with URLs; cost-type tools additionally perform FX conversion so results carry both currencies. All outbound provider traffic goes through the shared rate limiter (`agent/lib/rate-limit.ts`, default 10 requests/second — see [architecture.md](architecture.md)).

## Artifact types (`travel_artifacts.type`)

`visa_pack`, `housing_samples`, `budget_chart`, `events_itinerary`, `relocation_checklist`, `local_guide`. The UI renders each type with its own icon; `budget_chart` reads `data.chartSeries` (`label`, `amountLocal`, `amountHome`, `category`) into a bar chart, and `relocation_checklist` renders as a checklist. Sources attached to an artifact are shown in the drawer.

## Trip vocabulary (shared with `lib/db/schema.ts`)

- **Modes** (`trips.mode`): `full_plan`, `visa_permits`, `housing`, `lifestyle_events`, `cost_fx`, `relocation` — selected via the home-screen mode pills.
- **Purposes** (`trips.purpose`): `leisure`, `business_conference`, `relocation` — derived by the agent and used to choose the skill.
- **Categories** (`trips.category`): `visa_entry`, `housing_stays`, `events_lifestyle`, `relocation`, `trip_plans` — the sidebar grouping, derived from mode/purpose by `categoryForModeOrPurpose`.

## Trip resolution

`agent/lib/trip-context.ts` resolves the active trip for a tool call: by `tripId` when provided, else by Eve `sessionId` (stamping the session onto the trip if missing), else it creates a fallback trip row. Session-scoped tools therefore keep working even when the Eve session started before the trip existed.
