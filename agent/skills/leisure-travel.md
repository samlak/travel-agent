---
description: Use for vacations, solo travel, city breaks, sightseeing, local events, food/lifestyle, and hotel or short-stay planning.
---

# Leisure & Vacation Travel Workflow

When the traveler is planning a vacation, solo trip, or cultural getaway:

1. **Discovery (via `ask_traveler_questions`)** — ask only what is still missing:
   - Travel dates or month + trip length (e.g., 5 days, 2 weeks, 1 month)
   - Passport country (for visa/entry checks) & origin city
   - Vibe & interests (beaches, desert/adventure, nightlife, museums, luxury vs. local food)
   - Party & stay preference (solo vs. couple/group; boutique hotel vs. serviced apartment)
   - Budget tier (backpacker, mid-range, upscale, luxury)

2. **Sequential Research Sequence**:
   - `update_trip_profile` (`purpose: "leisure"`)
   - `search_visa_options` + `search_medical_and_entry_rules` (if cross-border)
   - `search_hotels_and_short_stays` (neighborhoods suited to their vibe & budget)
   - `search_local_events` + `search_experiences_and_spots` (matched to travel window)
   - `search_food_and_lifestyle` + `search_local_transport`
   - `get_exchange_rate` + `estimate_living_costs`

3. **Artifacts to Persist (`save_travel_artifact`)**:
   - `visa_pack` (if visa/entry check was needed)
   - `housing_samples` (short-stay / hotel picks by neighborhood)
   - `events_itinerary` (day-by-day spots + events during their dates)
   - `budget_chart` (daily/trip cost breakdown in local + home currency)
