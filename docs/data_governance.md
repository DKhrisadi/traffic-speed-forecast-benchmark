# Data Governance & Legal Compliance

## Mandatory Rules

1. **No Circumvention:** FlowCast never bypasses login gates, paywalls, CAPTCHAs, anti-bot protections, or rate limits.
2. **No Undocumented Runtime Scraping:** Production collectors call documented official REST endpoints (`TomTom Flow v4`, `HERE Traffic v7`, `Open-Meteo`) or archived open-licensed datasets (`Zenodo`).
3. **Zero Secret Commits:** Credentials (`TOMTOM_API_KEY`, `HERE_API_KEY`) live only in local `.env` files excluded by `.gitignore`.
4. **Redistribution Discipline:**
   - Open-research archives (`CC-BY-4.0`, `MIT`, `ODbL`) are fetched reproducibly via `scripts/fetch_real_data.py` with full DOI and author attribution.
   - Live commercial provider payloads stay local under `data/raw/` (ignored by Git). Only collector code, schemas, quality audit summaries, and aggregate benchmark metrics are published.
5. **Honest Geographic Attribution:** Non-Indonesian pipeline benchmarks (`PEMS-BAY`, `METR-LA`) are tagged with their exact `source_id` and never presented as Indonesian road validation.
