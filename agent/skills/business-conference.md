---
description: Use for conferences, trade shows, corporate trips, short business visas, venue-proximate hotels, and airport/city transit planning.
---

# Business & Conference Travel Workflow

When the traveler is attending a conference, summit, client meetings, or short work trip:

1. **Discovery (via `ask_traveler_questions`)** — ask only what is still missing:
   - Event name or venue/district + exact dates
   - Passport country (for business/e-visa or visa-on-arrival rules)
   - Commute tolerance (walkable to venue vs. 15-25 min metro/taxi)
   - Accommodation & workspace needs (hotel with desk/quiet Wi-Fi, coworking, meeting spots)
   - Budget / per-diem tier

2. **Sequential Research Sequence** — only run when the user asks to check, find, or research:
   - `update_trip_profile` (`purpose: "business_conference"`)
   - `search_visa_options` (specifically short-term / business visa & invitation requirements)
   - `search_medical_and_entry_rules`
   - `search_hotels_and_short_stays` (prioritize proximity to the conference venue & metro)
   - `search_local_transport` (airport transfer, metro pass, ride-hailing apps)
   - `search_food_and_lifestyle` (business-friendly dining, coworking, coffee spots)
   - `get_exchange_rate` + `estimate_living_costs`

3. **Artifacts to Persist (`save_travel_artifact`)**:
   - `visa_pack` (business entry & required invitation/insurance docs)
   - `housing_samples` (venue-proximate hotels with commute times)
   - `events_itinerary` (conference schedule context + evening networking/dining spots)
   - `budget_chart` (hotel + flights/transit + per-diem estimate)
