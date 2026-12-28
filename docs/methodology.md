# Methodology

1. **Continuous Primary Target:** Forecast `speed_kmh` directly across multi-step horizons (`3, 6, 12, 24` steps = `15, 30, 60, 120` minutes on 5-minute data).
2. **Causal Feature Engineering:** All lag, trailing rolling, neighbor-mean, and weather joins enforce `feature_available_at <= forecast_origin`.
3. **Domain-Informed Quality Control:** Extreme low speeds (`0–5 km/h`) may represent real congestion or incidents and are preserved as `valid` (not silently dropped). Negative speeds and out-of-bounds coordinates are marked `rejected`; implausible highs (`> 160 km/h`) and stale feeds are flagged `suspect`.
4. **Fair Evaluation & Statistical Rigor:** All models are evaluated on identical `(origin_at, road_segment_id, horizon_steps)` pairs using MAE, RMSE, WAPE, sMAPE, MASE (train-only denominator), 80% coverage, Pinball loss, paired moving-block bootstrap CIs, Diebold-Mariano HAC tests, and wall-clock/memory profiling.
