# Experiment Protocol

1. **Chronological Splits Only:** Earliest 70% train, middle 15% validation, latest 15% test — strictly ordered by timestamp, never randomly shuffled.
2. **Rolling-Origin Walk-Forward Evaluation:** At each forecast origin in the test window, models receive only causal context `observed_at <= origin_at` and forecast `1..max_horizon`.
3. **Leakage Checklist Gate (`tests/leakage/`):** Automated tests enforce:
   - Strict chronological splits
   - Train-only scaler fitting
   - Strictly causal imputation (`ffill` only, no `bfill`/centered fill)
   - Strictly trailing rolling windows (verified by future-mutation invariance)
   - Forecast-time weather availability (`available_at <= observed_at`)
   - Chronological out-of-fold residual training for hybrids
   - Validation-only weight optimization for ensembles (never touching test)
4. **Reproducibility:** Every experiment saves its YAML config, dataset version, split boundaries, random seed, short git commit hash, package versions, predictions Parquet, and operational profile under `artifacts/experiments/<experiment_id>/`.
