# FlowCast

> **An open research platform for Indonesian traffic forecasting, lawful data acquisition, and reproducible benchmarking.**

FlowCast investigates how **framework-based**, **custom-built**, and **hybrid** spatio-temporal forecasting systems perform under identical chronological splits, forecast horizons, input information, and evaluation metrics. It combines a provenance-aware real-data pipeline, leakage-tested evaluation, a FastAPI service, and an interactive Streamlit research workbench.

---

## Verified Real Data Architecture

FlowCast strictly enforces Phase 0 legal/reuse gates (zero unauthorized scraping, zero secret commits, zero fabricated sensor variables):

| Stream | Source & License | Role in FlowCast |
|---|---|---|
| **Jakarta Spatial Registry & Congestion Baseline** | Zenodo `10.5281/zenodo.18650760` (`CC-BY-4.0 / MIT`, v2 `19211072`) | **14,549 real Jakarta road segments** (plus Bandung & Semarang), WGS84 geometries, and 8 time-of-day `jam_factor` profiles from 206M+ HERE observations |
| **Live Prospective Jakarta Collector** | TomTom Flow Segment Data v4 (free 2,500 req/day) & HERE Traffic v7 + Open-Meteo (`CC-BY-4.0`) | Continuous 5-minute real `speed_kmh`, `free_flow_speed_kmh`, travel times on 8 high-congestion Central/South Jakarta segments anchored to real Zenodo coordinates, plus live Jakarta rainfall/weather |
| **Real 5-Minute Pipeline Benchmark** | PEMS-BAY (`10.5281/zenodo.5146275`, `CC-BY-4.0`) | Continuous 5-minute loop detector speed benchmark (`mph` converted explicitly to `km/h`) for end-to-end model and statistical validation |

> **Geographic honesty disclaimer:** `PEMS-BAY` is a California highway dataset used strictly for pipeline validation and fair cross-group benchmarking per the project protocol. It is **not** Indonesian road validation. Live Jakarta time-series benchmarks accumulate prospectively via `scripts/collect.py` once `TOMTOM_API_KEY` or `HERE_API_KEY` is placed in local `.env`.

---

## Initial Real-Data Benchmark (`pems_bay_5min_v1`)

Evaluated on **48,384 real 5-minute speed observations** (12 Bay Area sensors × 14 days, chronological `70% / 15% / 15%` split, 12 rolling test origins across horizons `15, 30, 60, 120` minutes, `seed = 42`):

| Group | Model | MAE (km/h) | RMSE (km/h) | WAPE | MASE | 80% Cov | Train (s) | p95 Inf (ms) |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| **hybrid** | `validation_weighted_ensemble` | **3.443** | **7.709** | **0.0342** | **2.586** | — | 2.689 | 299.7 |
| **custom** | `lightgbm_global` | 3.580 | 7.948 | 0.0356 | 2.689 | 0.755 | 2.680 | 185.4 |
| **baseline** | `historical_mean` | 4.007 | 8.107 | 0.0398 | 3.010 | — | 0.028 | 61.8 |
| **baseline** | `persistence` | 5.052 | 13.012 | 0.0502 | 3.795 | — | <0.001 | 70.2 |
| **framework** | `statsforecast_auto_theta` | 5.442 | 13.160 | 0.0541 | 4.087 | **0.911** | 0.005 | 735.8 |
| **hybrid** | `hybrid_residual_historical_mean` | 6.642 | 13.004 | 0.0660 | 4.989 | — | 1.722 | 145.7 |
| **baseline** | `seasonal_naive_288` | 7.666 | 16.427 | 0.0762 | 5.758 | — | 0.004 | 88.6 |

Key empirical takeaways:
- A validation-weighted simplex ensemble combining `historical_mean`, `persistence`, and `lightgbm_global` achieved the lowest point error (`3.443 km/h` MAE), closely followed by standalone custom `lightgbm_global` (`3.580 km/h`).
- Simple `historical_mean` (`4.007 km/h`, `0.028 s` train) outperformed more complex models on speed/accuracy ratio, while `statsforecast_auto_theta` produced the widest, highest-coverage 80% prediction intervals (`91.1%`).
- Out-of-fold residual correction (`6.642 km/h`) demonstrated real overfitting when early expanding folds lacked full weekend coverage — matching the blueprint's hypothesis that hybrid complexity does not automatically win.

---

## Quickstart

```bash
# 1. Install dependencies (Python 3.11 via uv)
uv sync --python 3.11 --extra dev --extra framework --extra app

# 2. Fetch real open datasets (Zenodo Jakarta 14,549 segments + PEMS-BAY 5-min speed benchmark)
uv run python scripts/fetch_real_data.py

# 3. Collect live Jakarta weather (Open-Meteo) and live traffic (if TOMTOM_API_KEY / HERE_API_KEY is in .env)
cp .env.example .env
uv run python scripts/collect.py --config configs/data/jakarta.yaml --once

# 4. Validate raw data, build chronological dataset & spatial graph, and run Group A–D benchmarks
uv run python scripts/validate_data.py --config configs/data/pems_bay.yaml --snapshot pems_bay_raw
uv run python scripts/build_dataset.py --config configs/data/pems_bay.yaml --snapshot pems_bay_raw_validated --dataset-version pems_bay_5min_v1
uv run python scripts/run_benchmark_suite.py --dataset-version pems_bay_5min_v1 --max-origins 12
uv run python scripts/export_results.py

# 5. Launch FastAPI service (10 endpoints) and 6-page Streamlit workbench
uv run uvicorn flowcast.api.app:app --reload --port 8000
uv run streamlit run app/streamlit_app.py
```

## Verification & Quality Gates

```bash
uv run ruff check src tests scripts app
uv run ruff format --check src tests scripts app
uv run mypy src
uv run pytest --cov=flowcast
```

## Repository Structure

```text
flowcast/
├── configs/                # Data & experiment YAML configs (Jakarta, PEMS-BAY, Groups A–D)
├── docs/                   # Architecture, Phase 0 scorecard, governance, dataset/model cards, limitations
├── notebooks/              # 01_source_feasibility .. 04_error_analysis
├── src/flowcast/
│   ├── config/             # Pydantic Settings & YAML schemas
│   ├── schemas/            # 19-field canonical TrafficObservation & quality report models
│   ├── storage/            # Versioned Parquet snapshots + 14-table SQLAlchemy ORM
│   ├── ingestion/          # Zenodo Jakarta, PEMS-BAY, TomTom v4, HERE v7, Open-Meteo, Collector
│   ├── validation/         # Domain-informed quality control (valid/suspect/rejected)
│   ├── preprocessing/      # Regular grid alignment & strictly causal ffill
│   ├── spatial/            # Directed road graph, adjacency matrix, GeoJSON
│   ├── datasets/           # Chronological split, rolling origins, causal weather join
│   ├── features/           # Causal lags, trailing rolling stats, train-only scaler
│   ├── models/             # Group A baselines, Group B StatsForecast/LibCity, Group C LightGBM/GRU, Group D Hybrids
│   ├── evaluation/         # MAE/RMSE/WAPE/MASE, Pinball/Coverage, Block Bootstrap CI, Diebold-Mariano, Profiler
│   ├── experiments/        # Reproducible rolling-origin runner & statistical comparison
│   ├── tracking/           # Local artifact registry + environment/commit capture
│   ├── api/                # 10-route FastAPI backend with rate limiting & provenance metadata
│   └── visualization/      # Plotly builders (matte graphite tokens)
├── scripts/                # CLI pipeline entrypoints
├── app/streamlit_app.py    # 6-page interactive Streamlit research workbench
├── tests/                  # unit/, data/, leakage/, integration/
├── docker-compose.yml      # PostgreSQL + PostGIS + optional API/Dashboard services
└── .github/workflows/      # Automated CI (tests.yml, lint.yml)
```

## Documentation

- [Architecture](docs/architecture.md)
- [Data Sources & Phase 0 Feasibility Scorecard](docs/data_sources.md)
- [Data Governance & Legal Compliance](docs/data_governance.md)
- [Dataset Card](docs/dataset_card.md)
- [Model Card](docs/model_card.md)
- [Methodology](docs/methodology.md)
- [Experiment Protocol](docs/experiment_protocol.md)
- [Limitations](docs/limitations.md)

## License

Code is released under the [MIT License](LICENSE). External datasets remain subject to their respective open licenses (CC-BY-4.0 / MIT / ODbL).
