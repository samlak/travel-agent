# Kiro Travel: Architecture & Implementation Plan

> Historical planning document. Current behavior is documented in `README.md` and `docs/` (architecture.md, agent.md, api.md). The shipped agent model is `gemini-4-hydrogen`, not `gemini-helium` as stated below, and outbound provider calls are throttled to 10 requests/second by default.

Target Workspace: `/Users/samlak/Projects/aws/kiro-hackathon/travel-agent`
Existing Starter Detected: Next.js 16.5.1, React 19.3.1, Tailwind CSS v4, shadcn (`@base-ui/react`, `lucide-react`), `next-themes`, and `GEMINI_API_KEY` in `.env`.

Kiro Travel is a **step-by-step cross-border travel, lifestyle, and relocation agent** built on **Vercel's Eve framework (`eve.dev`)**, powered by **`gemini-helium`**, dual live search (**Gemini Google Search Grounding + Exa API**), and a **local SQLite database**.

Instead of a single one-shot query, the agent orchestrates a multi-step tool workflow that adapts its questions and research depth to the traveler's goal (leisure vacation, conference/business trip, or permanent relocation).

---

## 1. Agent Architecture: Eve (`eve.dev`) + `gemini-helium`

Using Eve's filesystem-first, durable agent architecture integrated directly into `travel-agent/` (`withEve` in `next.config.ts` and `useEveAgent` on the client):

```text
travel-agent/
├── agent/
│   ├── agent.ts                   # defineAgent({ model: "google/gemini-helium", ... })
│   ├── instructions.md            # Core Kiro Travel agent behavior & step-by-step rules
│   ├── skills/                    # Loaded on demand by travel intent
│   │   ├── leisure-travel.md      # Solo/vacation questions, spots, events, hotels
│   │   ├── business-conference.md # Conference venue proximity, short visas, hotels, transit
│   │   └── relocation-permanent.md # Residency permits, medicals, monthly rent, banking
│   └── tools/                     # 18 typed defineTool() files auto-discovered by Eve
├── app/                           # Next.js App Router UI + /eve/v1/* proxy
├── components/                    # Sidebar, search list, composer, step trace, artifact cards
├── lib/
│   └── db/                        # Local SQLite (Drizzle ORM + FTS5 search)
└── data/
    └── kiro-travel.db             # Local SQLite database file
```

### Adaptive Intent Flow (No One-Shot Searches)
1. **Skill-Driven Discovery**:
   - **Leisure / Vacation / Solo Travel**: Asks dates, budget tier, vibe/interests, solo vs. group, hotel vs. short-stay.
   - **Conference / Business**: Asks event/venue location, dates, passport for business visa check, commute tolerance.
   - **Permanent Relocation / Settling Down**: Asks target timeline, work/sponsorship path, residency permit eligibility, medical requirements, monthly housing budget, and upfront move-in capital.
2. **Sequential & Multi-Tool Execution**: Runs multiple focused tools one after another (e.g., `search_visa_options` -> `search_medical_and_entry_rules` -> `search_monthly_rentals` -> `estimate_move_in_costs` -> `get_exchange_rate` -> `save_travel_artifact`), streaming each step live to the chat UI.

---

## 2. Live Search Strategy: Gemini Search + Exa API

- **`gemini-helium`** (`GEMINI_API_KEY`, already present in `.env`):
  - Powers the main agent reasoning loop, tool orchestration, 1M context handling, configurable thinking levels, and **Gemini Google Search grounding** (`googleSearch` tool) for fast, up-to-date general web verification (entry updates, events, exchange context).
- **Exa API** (`EXA_API_KEY`, to be added to `.env` if using Exa alongside Gemini Search):
  - Powers targeted, structured, source-cited searches (`search` + `getContents`) with domain filtering for official government/embassy visa pages, property portals (monthly rentals & hotels), and cost-of-living sources.

---

## 3. Modular Tool Suite (18 Tools in `agent/tools/`)

Each file in `agent/tools/` uses Eve's `defineTool` with Zod input validation:

### Discovery & Trip Profile (2)
1. `ask_traveler_questions.ts`: Sends structured clarifying questions with clickable quick-reply chips tailored to leisure, conference, or relocation.
2. `update_trip_profile.ts`: Saves/updates structured trip context (`passport_country`, `origin_country`, `destination`, `purpose`, `duration`, `budget`, `currency`) in local SQLite.

### Visa, Permits & Medical (3)
3. `search_visa_options.ts`: Researches visa types (1-month, 2-month, business, freelance/work), fees, and processing times by passport.
4. `search_residency_permits.ts`: Researches long-term residence permits, sponsorship paths, renewals, and dependent rules for relocations.
5. `search_medical_and_entry_rules.ts`: Checks required medical tests, vaccinations, travel/health insurance mandates, and entry forms.

### Accommodation, Hotels & Real Estate (3)
6. `search_hotels_and_short_stays.ts`: Searches hotels, serviced apartments, and short-lets (nightly/weekly rates, distance to venues/spots).
7. `search_monthly_rentals.ts`: Searches real monthly/annual house and apartment rentals, neighborhood price ranges, and furnished vs. unfurnished samples.
8. `estimate_move_in_costs.ts`: Calculates upfront relocation housing costs (deposits, agency fees, advance rent/cheques, utilities, internet, starter/feeder setup).

### Money, Currency & Living Costs (3)
9. `get_exchange_rate.ts`: Live FX conversion between home currency and destination currency.
10. `estimate_living_costs.ts`: Breaks down food, groceries, dining, transit, SIM/data, and monthly burn rate.
11. `search_banking_and_setup.ts`: Researches local bank/fintech account rules, SIM cards, and essential newcomer setup steps.

### Lifestyle, Events & Experiences (4)
12. `search_local_events.ts`: Finds concerts, conferences, festivals, and seasonal events happening during the user's travel window.
13. `search_experiences_and_spots.ts`: Finds vacation spots, cultural landmarks, neighborhoods, and solo-friendly activities.
14. `search_food_and_lifestyle.ts`: Covers food scenes, dietary options (e.g., halal/vegan), coworking, gyms, and local etiquette.
15. `search_local_transport.ts`: Covers airport transfers, metro/transit passes, ride-hailing apps, and intercity travel.

### Artifacts & Local Memory (3)
16. `save_travel_artifact.ts`: Saves structured UI cards/charts (`visa_pack`, `housing_samples`, `budget_chart`, `events_itinerary`) to local SQLite.
17. `get_trip_artifacts.ts`: Reads existing trip artifacts so follow-up prompts can refine them (e.g., *"Switch to cheaper neighborhoods"* or *"Compare 1-month vs 2-month visa"*).
18. `search_saved_trips.ts`: Queries past trips and saved packs in local SQLite.

---

## 4. UI & Sidebar Conversation Search

Visual reference screenshots are saved in `docs/ui-reference/home-screen.jpg` and `docs/ui-reference/conversation-screen.jpg`.

- **Left Sidebar**:
  - `+ New Trip` button
  - **Conversation Search (`Search` input + `Cmd+K`)**: Queries local SQLite across trip titles, destinations, messages, and saved artifacts, showing a clean **clickable list of matching items** (Title, Destination, Mode badge, Matched info snippet, Date).
  - Categorized trip history (`Visa & Entry`, `Housing & Stays`, `Events & Lifestyle`, `Relocation`, `Trip Plans`).
- **Home / New Trip Screen**:
  - Mode pills (`Full Plan`, `Visa & Permits`, `Housing`, `Lifestyle & Events`, `Cost & FX`, `Relocation`)
  - Prompt box with `+` attachment upload + starter prompt chips.
- **Conversation Thread**:
  - Quick-reply chips for clarifying questions
  - Collapsible Eve step trace (`Worked for 14s · 5 steps`)
  - Clickable Artifact Cards (Visa Checklist, Housing Comparison, Cost Breakdown Charts, Local Events) that open a detail view/side drawer
  - Follow-up suggestion chips + persistent composer.

---

## 5. Local Database Setup (SQLite First)

Everything runs **100% locally** with zero external database hosting required:
- **Engine**: Local SQLite file (`./data/kiro-travel.db`) via Drizzle ORM (`drizzle-orm` + `better-sqlite3` or `@libsql/client` local file) + SQLite **FTS5** virtual table for fast sidebar conversation & information search.
- **Upgrade Path**: Because Drizzle defines the schema cleanly in TypeScript, it can also target a local Docker Postgres instance later if needed, while SQLite works immediately with zero setup.

### Core Tables
- `trips` (`id`, `title`, `mode`, `purpose`, `passport_country`, `origin_country`, `destination`, `duration`, `budget_json`, `created_at`, `updated_at`)
- `messages` (`id`, `trip_id`, `role`, `parts_json`, `steps_json`, `quick_replies_json`, `follow_ups_json`, `created_at`)
- `travel_artifacts` (`id`, `trip_id`, `type`, `title`, `summary`, `data_json`, `sources_json`, `updated_at`)
- `search_cache` (`cache_key`, `provider`, `results_json`, `expires_at`)
- `trip_search_fts` (SQLite FTS5 index over `trips.title`, `trips.destination`, `messages.text`, and `travel_artifacts.title`)

---

## 6. Build Sequence

1. **Step 1: Dependencies & Config**
   Install `eve`, `@ai-sdk/google`, `@google/genai`, `exa-js`, `drizzle-orm`, `better-sqlite3`, `zod` in `travel-agent/`. Configure `withEve` in `next.config.ts` and verify `GEMINI_API_KEY` (+ optional `EXA_API_KEY`).
2. **Step 2: Local SQLite Schema & Sidebar Search API**
   Set up Drizzle migrations, `data/kiro-travel.db`, FTS5 search index, and `/api/trips/search` returning the scannable conversation/information list.
3. **Step 3: Eve Agent, Skills & 18 Tools**
   Implement `agent/agent.ts` (`gemini-helium`), `agent/instructions.md`, the 3 trip-type `skills/*.md`, and all 18 `agent/tools/*.ts`.
4. **Step 4: UI Workspace, Sidebar Search & Artifact Views**
   Build the sidebar (with live conversation search list), mode pills home screen, streaming `useEveAgent` thread with step traces, quick-reply chips, and interactive Visa/Housing/Cost/Events cards & charts matching `docs/ui-reference/`.
5. **Step 5: End-to-End Local Verification**
   Run locally and test Leisure (Dubai vacation + events), Conference, and Permanent Relocation (residency, medical, monthly housing + move-in cost breakdown) flows.
