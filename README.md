# Traffic Speed Forecast Benchmark

> **An open, reproducible research benchmark comparing Framework, Custom, and Hybrid road-traffic forecasting systems on real sensor data.**

**Live Interactive Report (GitHub Pages):** https://dkhrisadi.github.io/traffic-speed-forecast-benchmark/

This repository evaluates how **framework-based** (`StatsForecast AutoTheta`), **custom-built** (`LightGBM Global`), and **hybrid** (keeping the framework system while embedding our custom model via validation-weighted fusion or out-of-fold residual correction) forecasting systems perform under identical chronological splits, horizons (`15, 30, 60, 120` minutes), inputs, and statistical metrics.

It ships a provenance-aware real-data pipeline (`src/flowcast/`), six automated anti-leakage test gates (`tests/leakage/`), a FastAPI service, and a 100% static bilingual (`ID | EN`) React + TypeScript showcase deployed directly on GitHub Pages.

---

## Verified Real Data Architecture

Zero unauthorized scraping, zero committed secrets, and zero fabricated sensor data:

| Stream | Source & License | Role in Benchmark |
|---|---|---|
| **Jakarta Spatial Registry & Congestion Baseline** | Zenodo `10.5281/zenodo.18650760` (`CC-BY-4.0 / MIT`, v2 `19211072`) | **14,549 real Jakarta road segments** (plus Bandung & Semarang), WGS84 geometries, and 8 daily period `jam_factor` profiles from 206M+ HERE observations |
| **Live Prospective Jakarta Collector** | TomTom Flow Segment Data v4 (free 2,500 req/day) & HERE Traffic v7 + Open-Meteo (`CC-BY-4.0`) | Continuous 5-minute real `speed_kmh`, `free_flow_speed_kmh`, and travel times on 8 Central/South Jakarta segments anchored to Zenodo coordinates, plus live Jakarta weather |
| **Real 5-Minute Pipeline Benchmark** | PEMS-BAY (`10.5281/zenodo.5146275`, `CC-BY-4.0`) | Continuous 5-minute highway loop detector speeds (`mph` explicitly converted to `km/h`) for end-to-end model and statistical validation |

> **Geographic honesty disclaimer:** `PEMS-BAY` is a California highway benchmark used strictly for pipeline verification and fair cross-model comparison because open Indonesian archives are aggregated into 8 daily time blocks rather than continuous 5-minute series. It is **not** claimed as Jakarta road accuracy. Continuous Jakarta time-series benchmarks accumulate prospectively via `scripts/collect.py` once `TOMTOM_API_KEY` or `HERE_API_KEY` is configured in local `.env`.

---

## Real-Data Benchmark Results (`pems_bay_5min_v1`)

Evaluated on **48,384 real 5-minute speed observations** (12 highway sensors × 14 days, strict chronological `70% / 15% / 15%` split, 12 rolling test origins, 576 paired test points across `+15, +30, +60, +120` min horizons, `seed = 42`):

| Approach | Model | MAE (km/h) | RMSE (km/h) | WAPE | MASE | 80% Cov | Train (s) | p95 Inf (ms) | vs Framework |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| **Hybrid (Fusion)** | `hybrid_framework_custom_fusion` | **3.576** | **7.935** | **3.55%** | **2.686** | — | 2.63 | 467.1 | **-1.87 km/h** (`p < 0.001`) |
| **Custom** | `lightgbm_global` | 3.580 | 7.948 | 3.56% | 2.689 | 75.5% | 2.65 | **186.0** | **-1.86 km/h** (`p < 0.001`) |
| **Baseline** | `historical_mean` | 4.007 | 8.107 | 3.98% | 3.010 | — | 0.05 | 61.3 | -1.44 km/h (`p < 0.001`) |
| **Baseline** | `persistence` | 5.052 | 13.012 | 5.02% | 3.795 | — | <0.01 | 70.9 | -0.39 km/h (`p = 0.025`) |
| **Framework** | `statsforecast_auto_theta` | 5.442 | 13.160 | 5.41% | 4.088 | **91.1%** | 0.00 | 763.4 | Base |
| **Hybrid (Residual)** | `hybrid_framework_custom_residual` | 5.832 | 12.970 | 5.79% | 4.381 | — | 2.87 | 247.1 | +0.39 km/h (overfit) |

*Paired significance uses Newey-West HAC Diebold-Mariano tests and moving-block bootstrap 95% confidence intervals.*

### Key Empirical Findings

- **Hybrid Fusion (Framework + Custom)** achieved the lowest point error (`3.576 km/h` MAE, `-34.3%` vs pure Framework), with validation-only SLSQP weights assigning `98.64%` to Custom and `1.36%` to Framework.
- **Custom (`lightgbm_global`)** trailed by only `0.004 km/h` (`3.580 km/h`) while cutting inference latency by **2.5×** compared to Hybrid Fusion (`186.0 ms` vs `467.1 ms`) and **4.1×** compared to Framework (`763.4 ms`).
- **Framework (`statsforecast_auto_theta`)** required minimal feature engineering and produced the most conservative 80% uncertainty band (`91.1%` coverage), though error climbed steeply at the `+120 min` horizon (`8.84 km/h` vs `4.17 km/h`).
- **Hybrid Residual (`Framework + Custom OOF Corrector`)** slightly reduced RMSE (`13.16 → 12.97`) but degraded MAE to `5.832 km/h`, demonstrating that naive residual stacking overfits across weekday-to-weekend regime shifts.

---

## Interactive Static Showcase (`web/`)

The web frontend under `web/` builds into a **100% static GitHub Pages bundle** (zero runtime backend calls) powered by real exported results in `web/src/data/benchmarkData.json` and fixed bilingual (`ID | EN`) copy in `web/src/content/i18n.ts`:

1. **Overview Mode (8 interactive slides):** Accessible walkthrough covering the forecasting problem, real sensor data, chronological anti-leakage rules, Framework vs Custom vs Hybrid comparison, 6-model ranking, Fusion vs Residual behavior, and short- vs long-horizon divergence.
2. **Technical Deep Dive Mode:** Full repository architecture map, interactive multi-horizon SVG curve explorer (`MAE`/`RMSE`/`WAPE`), p95 inference latency comparison, complete 10-column statistical table, per-sensor actual-vs-forecast inspector with 80% prediction intervals, 6 anti-leakage CI gates, and terminal reproduction commands.

Pushing to `main` builds and deploys `web/dist` automatically via `.github/workflows/deploy-pages.yml`.

---

## Quickstart & Reproduction

```bash
# 1. Install Python dependencies (Python 3.11 via uv)
uv sync --python 3.11 --extra dev --extra framework --extra app

# 2. Download real open datasets (Zenodo Jakarta 14,549 segments + PEMS-BAY 5-min speeds)
uv run python scripts/fetch_real_data.py

# 3. Optional: collect live Jakarta weather (Open-Meteo) & traffic (if TOMTOM_API_KEY / HERE_API_KEY set)
cp .env.example .env
uv run python scripts/collect.py --config configs/data/jakarta.yaml --once

# 4. Validate, build chronological dataset + spatial graph, run full 6-model benchmark, and export static data
uv run python scripts/validate_data.py --config configs/data/pems_bay.yaml --snapshot pems_bay_raw
uv run python scripts/build_dataset.py --config configs/data/pems_bay.yaml --snapshot pems_bay_raw_validated --dataset-version pems_bay_5min_v1
uv run python scripts/run_benchmark_suite.py --dataset-version pems_bay_5min_v1 --max-origins 12
uv run python scripts/export_results.py
uv run python scripts/export_static_site_data.py

# 5. Build static React + TypeScript web showcase and serve locally on http://localhost:8000
cd web && npm install && npm run build && cd ..
uv run uvicorn flowcast.api.app:app --reload --port 8000
```

---

## Verification & Anti-Leakage Gates

```bash
uv run ruff check src tests scripts
uv run ruff format --check src tests scripts
uv run mypy src
uv run pytest --cov=flowcast
cd web && npm run build
```

All six leakage invariants in `tests/leakage/` execute in GitHub Actions CI:
1. Strict chronological split ordering (`train_end < val_start < val_end < test_start`).
2. Train-only `CausalScaler` invariance to test-set mutations.
3. Strictly causal forward-fill (`ffill`, max 3 steps) with `was_imputed` flags; backward-fill prohibited.
4. Future-mutation invariance for lag, rolling, and spatial-neighbor features.
5. Causal weather join enforcing `available_at <= observed_at`.
6. Expanding out-of-fold residual generation and validation-only hybrid simplex weighting.

---

## Repository Structure

```text
traffic-speed-forecast-benchmark/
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
│   ├── spatial/            # Directed road graph (k=3 Haversine), adjacency matrix, GeoJSON
│   ├── datasets/           # Chronological split, rolling origins, causal weather join
│   ├── features/           # Causal lags, trailing rolling stats, train-only scaler
│   ├── models/             # Group A baselines, Group B StatsForecast/LibCity, Group C LightGBM/GRU, Group D Hybrids
│   ├── evaluation/         # MAE/RMSE/WAPE/MASE, Pinball/Coverage, Block Bootstrap CI, Diebold-Mariano, Profiler
│   ├── experiments/        # Reproducible rolling-origin runner & statistical comparison
│   ├── tracking/           # Local artifact registry + environment/commit capture
│   └── api/                # FastAPI service & static web bundle hosting
├── scripts/                # CLI pipeline & static-site export scripts
├── web/                    # Static React 19 + TypeScript + Tailwind v4 bilingual interactive showcase
├── tests/                  # unit/, data/, leakage/, integration/
├── docker-compose.yml      # PostgreSQL + PostGIS + optional API/Web service
└── .github/workflows/      # Automated CI (tests.yml, lint.yml, deploy-pages.yml)
```

---

## Documentation

- [Architecture](docs/architecture.md)
- [Data Sources & Phase 0 Feasibility Scorecard](docs/data_sources.md)
- [Data Governance & Legal Compliance](docs/data_governance.md)
- [Dataset Card](docs/dataset_card.md)
- [Model Card](docs/model_card.md)
- [Methodology](docs/methodology.md)
- [Experiment Protocol](docs/experiment_protocol.md)
- [Limitations](docs/limitations.md)

---

## License

Code is released under the [MIT License](LICENSE). External datasets remain subject to their respective open licenses (`CC-BY-4.0` / `MIT` / `ODbL`).
