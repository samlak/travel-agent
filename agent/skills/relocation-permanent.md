---
description: Use for permanent relocation, long-term moves, residency permits, medical/vaccination mandates, monthly or annual rentals, upfront move-in/feeder costs, and local banking/SIM setup.
---

# Permanent Relocation & Settling-Down Workflow

When the traveler plans to relocate, work remotely long-term, or move permanently:

1. **Discovery (via `ask_traveler_questions`)** — ask only what is still missing:
   - Passport country & origin country/currency
   - Target move timeline & sponsorship/visa path (remote work, employment offer, freelance, business setup, investor)
   - Monthly housing budget + apartment size (studio, 1BR, 2BR+, family)
   - Upfront move-in capital / runway comfort & furnished vs. unfurnished preference

2. **Sequential Research Sequence**:
   - `update_trip_profile` (`purpose: "relocation"`)
   - `search_visa_options` (initial entry/job-seeker/1-month vs 2-month landing visa)
   - `search_residency_permits` (long-term residence permit, sponsorship, renewals, dependents)
   - `search_medical_and_entry_rules` (mandatory medical fitness tests, vaccinations, health insurance)
   - `search_monthly_rentals` (real neighborhood monthly/annual rents + furnished vs. unfurnished samples)
   - `estimate_move_in_costs` (deposits, agency fees, advance rent/cheques, utilities, internet, starter furniture/feeder setup)
   - `get_exchange_rate` + `estimate_living_costs` (monthly burn rate)
   - `search_banking_and_setup` (bank/fintech account opening, local SIM/eSIM, ID registration)

3. **Artifacts to Persist (`save_travel_artifact`)**:
   - `visa_pack` (landing visa + residency permit pathways + medical/insurance requirements)
   - `housing_samples` (monthly/annual rental samples across target neighborhoods)
   - `budget_chart` (upfront move-in capital + monthly living burn rate in local + home currency)
   - `relocation_checklist` (week-by-week arrival, medical test, Emirates/national ID, banking, SIM, and lease execution checklist)
