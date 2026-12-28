# FlowCast Data Directory

This directory stores local datasets and pipeline outputs. **Large files and restricted raw provider data are excluded by `.gitignore`.**

## Subdirectories

- `external/`: Downloaded open-research archives (`zenodo_data.zip` from `10.5281/zenodo.18650760`, `PEMS-BAY.csv` & `PEMS-BAY-META.csv` from `10.5281/zenodo.5146275`).
- `raw/`: Immutable raw Parquet snapshots (`zenodo_jkt_periods`, `zenodo_jkt_segments`, `pems_bay_raw`, `jakarta_open_meteo_weather`, and local live TomTom/HERE captures).
- `interim/`: Domain-validated Parquet tables (`quality_status` in `valid`/`suspect`/`rejected`) and JSON quality reports.
- `processed/`: Chronologically aligned datasets, spatial road graph edges, and GeoJSON exports ready for modeling.

## Redistribution Rules

- Open-research datasets (`CC-BY-4.0` / `MIT` / `ODbL`) can be fetched programmatically via `scripts/fetch_real_data.py` with full provenance and attribution.
- Live commercial API observations (TomTom / HERE) must stay local and are ignored by Git.
