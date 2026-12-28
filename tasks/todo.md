# FlowCast Implementation Task Tracker

## Phase 0: Real Data Audit & Gate Verification
- [x] Audited Zenodo Jakarta (`10.5281/zenodo.18650760` v1 & `19211072` v2): verified 14,549–14,912 real Jakarta segments aggregated across 8 daily periods
- [x] Audited Zenodo PEMS-BAY (`10.5281/zenodo.5146275`): verified real continuous 5-minute speeds + 325 sensor WGS84 coordinates (CC-BY-4.0)
- [x] Audited Open-Meteo Jakarta weather API (`CC-BY-4.0` non-commercial) and TomTom Flow v4 / HERE Traffic v7 schemas

## Phase 1–2: Clean Repo Foundation, Real Ingestion & Domain Validation
- [x] Clean repository structure, `pyproject.toml`, `uv.lock`, `LICENSE` (MIT), `CITATION.cff`, `Makefile`, `docs/*.md`, `configs/`
- [x] Canonical 19-field `TrafficObservation`, 14-table SQLAlchemy ORM, versioned Parquet snapshot store
- [x] Real source adapters (`ZenodoJakartaGpkgAdapter`, `ZenodoPemsBayAdapter`, `TomTomFlowAdapter`, `HereTrafficFlowAdapter`, `OpenMeteoWeatherAdapter`, `CsvParquetFileAdapter`) + quota-aware idempotent collector
- [x] Domain-informed validator (`valid`/`suspect`/`rejected`) verified on 48,384 real PEMS-BAY rows

## Phase 3–4: Causal Features, Leakage Gate & Group A–D Benchmarks
- [x] Causal preprocessing (`ffill` only), directed spatial road graph + GeoJSON, chronological splits & rolling origins
- [x] `CausalFeatureBuilder`, `CausalScaler`, and `tests/leakage/` checklist suite
- [x] Group A Baselines, Group B StatsForecast + LibCity exporter, Group C LightGBM + optional PyTorch GRU, Group D Residual Hybrid + Validation-Weighted Ensemble
- [x] Full 7-model benchmark suite executed on real 5-minute PEMS-BAY data with paired Block Bootstrap CI & Diebold-Mariano HAC tests

## Phase 5: FastAPI, Unslop Dashboard, Notebooks, Docker, CI & Git Ready
- [x] 10-route FastAPI backend with rate limiting, pagination, and provenance metadata
- [x] 6-page Streamlit workbench crafted with `unslop` matte graphite tokens (`app/streamlit_app.py`)
- [x] Starter notebooks (`notebooks/01`–`04`), `Dockerfile`, `docker-compose.yml`, `.github/workflows/{tests,lint}.yml`
- [x] Full verification (`ruff`, `mypy`, `pytest --cov`, live API & dashboard smoke check) and clean local git repo ready to push
