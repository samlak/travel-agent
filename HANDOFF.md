# Conversation Handoff: Kiro Travel

> Historical planning document. Current behavior is documented in `README.md` and `docs/` (architecture.md, agent.md, api.md). The shipped agent model is `gemini-4-hydrogen`, not `gemini-helium` as stated below, and outbound provider calls are throttled to 10 requests/second by default.

This file captures the full requirements and decisions from the initial planning conversation so work can continue seamlessly in `/Users/samlak/Projects/aws/kiro-hackathon/travel-agent`.

## Project Overview
- **Product Name**: **Kiro Travel**
- **Core Purpose**: A step-by-step cross-border travel, lifestyle, and relocation AI agent (not a one-shot search).
- **Target Directory**: `/Users/samlak/Projects/aws/kiro-hackathon/travel-agent` (already initialized with Next.js 16.5.1, React 19.3.1, Tailwind CSS v4, shadcn / `@base-ui/react`, `lucide-react`, and `.env` containing `GEMINI_API_KEY`).

## Agreed Technical Decisions
1. **Model**: `gemini-helium` (Google DeepMind's high-efficiency model with 1M context, configurable thinking levels, function calling, structured JSON outputs, and Google Search grounding).
2. **Agent Architecture**: **Eve (`https://eve.dev/`)**
   - Filesystem-first durable agent framework (`agent/agent.ts`, `agent/instructions.md`, `agent/skills/*.md`, `agent/tools/*.ts`).
   - Integrated with Next.js via `withEve` (`next.config.ts`) and `useEveAgent` (`eve/react`).
3. **Live Search**: Dual search via **Gemini Google Search grounding** (`GEMINI_API_KEY`) and **Exa API** (`EXA_API_KEY`) for deep structured retrieval and page extraction.
4. **Tool Count & Scope**: **15 to 20 modular tools** (18 planned in `PLAN.md`):
   - Adaptive clarifying questions (different questions for leisure/solo vacation vs. business/conference vs. permanent relocation).
   - Visas (1-month, 2-month, business, work), residency permits, medical/vaccination rules.
   - Hotels & short-stays vs. real monthly/permanent house rentals + upfront move-in/feeder costs + sample listings.
   - Currency exchange (FX), food/dining, local transportation, banking/setup, local events, lifestyle, and vacation experiences.
   - Structured artifact persistence & retrieval.
5. **UI Direction**:
   - Modeled after the two reference screenshots copied to:
     - `docs/ui-reference/home-screen.jpg`
     - `docs/ui-reference/conversation-screen.jpg`
   - Includes left sidebar with categorized trip threads + **Sidebar Conversation Search** displaying a clickable list of matching conversations and saved information.
   - Includes mode pills above the composer, starter prompt chips, quick-reply option chips, collapsible step progress (`Worked for Xs · N steps`), clickable artifact cards/charts, and follow-up chips.
6. **Database**: **Local-only database**, starting with **local SQLite** (`./data/kiro-travel.db` via Drizzle ORM + FTS5 full-text search) so everything runs locally with zero external DB setup.

## Suggested First Prompt in the New Chat
> Read `PLAN.md`, `HANDOFF.md`, and the UI screenshots in `docs/ui-reference/`. Let's build Step 1 and Step 2 here in `travel-agent/`: install Eve, Drizzle SQLite, and Gemini/Exa dependencies, set up the local SQLite database + sidebar conversation search list, and scaffold the Eve `gemini-helium` agent structure.
