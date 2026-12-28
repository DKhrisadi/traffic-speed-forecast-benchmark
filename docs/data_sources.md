# Data Sources & Phase 0 Feasibility Scorecard

> **Phase 0 Gate Outcome:** **GO** using three empirically verified, lawful real-data streams with strictly separated roles.

## 1. Empirical Source Feasibility Scorecard (0–5)

| Dimension | Zenodo ID Traffic (`10.5281/zenodo.18650760` / v2 `19211072`) | TomTom Flow Segment Data API v4 | HERE Traffic API v7 | Open-Meteo Jakarta Weather | PEMS-BAY / METR-LA (`10.5281/zenodo.5146275`) | Satu Data Jakarta |
|---|---|---|---|---|---|---|
| Legal permission | 5 (CC-BY-4.0 / MIT / ODbL) | 4 (Free tier 2,500 req/day, no CC) | 4 (Freemium Base Plan) | 5 (CC-BY-4.0 non-commercial) | 5 (CC-BY-4.0 open research) | 5 (Open govt portal) |
| Numeric traffic variable | 4 (`jam_factor` mean/std/min/max) | 5 (`currentSpeed`, `freeFlowSpeed`, `travelTime`) | 5 (`speed`, `freeFlow`, `jamFactor`) | N/A (weather covariate) | 5 (real 5-min loop speed mph -> km/h) | 2 (static congestion lists) |
| Temporal resolution | 1 (8 static daily periods, NOT raw 15m timestamps) | 5 (live continuous 1–5 min polling) | 5 (live continuous polling) | 5 (hourly / 15-min) | 5 (continuous 5-minute intervals) | 1 (annual/periodic) |
| Historical archive | 4 (11–12 months aggregated) | 1 (live only; prospective collection) | 1 (live only; prospective) | 5 (ERA5 archive + forecast) | 5 (months of continuous 5-min history) | 2 (static reports) |
| Spatial coverage | 5 (14,549–14,912 Jakarta segments + BDG + SMG) | 5 (Greater Jakarta corridors) | 5 (Jabodetabek corridors) | 5 (Jakarta grid) | 0 (Bay Area / LA — NOT Indonesia) | 3 (point lists) |
| Retention & publication | 5 (open archive, attribution) | 1 (local only; no raw redistribution) | 1 (local only; no raw redistribution) | 5 (CC-BY-4.0) | 5 (CC-BY-4.0) | 4 (open) |
| **Role in FlowCast** | **Jakarta spatial registry & 8-period baseline** | **Primary live Jakarta time-series collector** | **Secondary live Jakarta collector** | **Jakarta weather covariates** | **Real 5-min pipeline & model benchmark sanity check** | **Contextual reference** |

## 2. Why This Multi-Stream Design Is Necessary

1. **Direct inspection of `zenodo_data.zip` (`10.5281/zenodo.18650760`) and v2 metadata (`19211072`)** confirmed that the published Indonesian GeoPackages aggregate 206M–316M raw HERE observations into **8 daily time-of-day periods** (not raw sequential timestamps). Commercial providers prohibit redistributing raw live probe archives, and Uber Movement Jakarta has been shut down.
2. **Direct inspection of `satudata.jakarta.go.id`** confirmed no public continuous road-speed time-series API exists.
3. **Therefore, strictly following Blueprint Section 4.1:**
   - **Indonesian Spatial & Congestion Analysis:** uses real **Zenodo Jakarta** (14,549 road segments, WGS84 geometries, 8-period `jam_factor`).
   - **Prospective Indonesian Time-Series Forecasting:** uses **TomTom Flow v4** (`8 real Jakarta Zenodo segments × 288 5-min slots/day = 2,304 req/day < 2,500 free limit`) + **HERE Traffic v7** + **Open-Meteo Jakarta weather**.
   - **Immediate Real 5-Minute Time-Series Benchmark Verification:** uses real **PEMS-BAY** (`PEMS-BAY.csv` + `PEMS-BAY-META.csv`, 325 loop sensors, 5-min continuous speed, CC-BY-4.0) explicitly labeled as a **non-Indonesian pipeline validation benchmark** so every model group (A–D), statistical test, API route, and dashboard chart is verified on real traffic dynamics from day one.
