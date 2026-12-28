# FlowCast Model Card

## Benchmarked Groups (Identical Splits, Horizons & Targets)

| Group | Models Implemented | Characteristics |
|---|---|---|
| **Group A — Baselines** | `PersistenceModel`, `SeasonalNaiveModel`, `HistoricalMeanModel`, `MovingAverageModel` | Fast CPU benchmarks; mandatory lower bar before complex models |
| **Group B — Framework-based** | `StatsForecastAdapter` (`AutoTheta`, `AutoETS`, `SeasonalNaive`) + `LibCityExporter` (`.geo`/`.rel`/`.dyna`) | Standardized statistical forecasting + export bridge for RTX GPU spatio-temporal GNNs |
| **Group C — Custom-built** | `LightGBMGlobalForecaster` (point + 80% p10/p90 quantiles), optional `PyTorchGRUForecaster` | FlowCast-owned causal lag/rolling/spatial-neighbor feature pipeline |
| **Group D — Hybrid** | `ResidualCorrectionHybrid` (expanding chronological OOF residuals), `ValidationWeightedEnsemble` (validation-only simplex weights) | Interpretable combinations explicitly verified against overfitting and leakage |

## Intended Use & Boundaries
- Intended for reproducible forecasting research and accuracy-vs-latency trade-off analysis.
- Not validated for emergency routing, traffic signal control, or zero-shot transfer across cities without geographic holdout testing.
