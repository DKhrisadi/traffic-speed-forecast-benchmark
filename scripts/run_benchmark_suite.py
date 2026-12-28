"""Run the full fair Group A/B/C/D benchmark suite on identical splits and compare statistically."""

import argparse
import json
from pathlib import Path

import pandas as pd

from flowcast.config import get_settings, load_experiment_config
from flowcast.datasets import split_chronological
from flowcast.experiments import ExperimentRunner, compare_runs_statistically
from flowcast.models import (
    HistoricalMeanModel,
    LightGBMGlobalForecaster,
    PersistenceModel,
    ValidationWeightedEnsemble,
)
from flowcast.storage import ParquetSnapshotStore
from flowcast.tracking import LocalExperimentRegistry


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Groups A-D benchmark suite on real data.")
    parser.add_argument("--dataset-version", default="pems_bay_5min_v1")
    parser.add_argument("--max-origins", type=int, default=12)
    args = parser.parse_args()

    settings = get_settings()
    df = ParquetSnapshotStore(settings.processed_dir).read_snapshot(args.dataset_version)
    registry = LocalExperimentRegistry(Path("artifacts/experiments"))
    runner = ExperimentRunner(registry=registry)

    config_files = [
        Path("configs/experiments/baseline.yaml"),
        Path("configs/experiments/framework.yaml"),
        Path("configs/experiments/custom.yaml"),
        Path("configs/experiments/hybrid.yaml"),
    ]

    results = []
    # Also run Persistence and HistoricalMean baselines alongside SeasonalNaive
    base_cfg = load_experiment_config(config_files[0])
    base_cfg.data.dataset_version = args.dataset_version

    for extra_name, extra_model in [
        ("pems_bay_baseline_persistence", PersistenceModel(target_col=base_cfg.experiment.target)),
        (
            "pems_bay_baseline_historical_mean",
            HistoricalMeanModel(target_col=base_cfg.experiment.target),
        ),
    ]:
        cfg_copy = base_cfg.model_copy(deep=True)
        cfg_copy.experiment.name = extra_name
        cfg_copy.model.family = extra_model.name
        results.append(
            runner.run(cfg_copy, df, model=extra_model, max_test_origins=args.max_origins)
        )

    for cfg_path in config_files:
        cfg = load_experiment_config(cfg_path)
        cfg.data.dataset_version = args.dataset_version
        results.append(runner.run(cfg, df, max_test_origins=args.max_origins))

    # Validation-weighted ensemble (HistoricalMean + Persistence + LightGBM)
    # Weights optimized strictly across multiple chronological origins inside split.val (never test)
    split = split_chronological(df)
    m_hm = HistoricalMeanModel(target_col=base_cfg.experiment.target).fit(split.train)
    m_pers = PersistenceModel(target_col=base_cfg.experiment.target).fit(split.train)
    m_lgb = LightGBMGlobalForecaster(
        horizons=tuple(base_cfg.experiment.horizons),
        n_estimators=250,
        learning_rate=0.04,
        seed=42,
    ).fit(split.train)
    val_times = sorted(split.val["observed_at"].unique())
    max_h = max(base_cfg.experiment.horizons)
    val_origins = val_times[
        0 : max(1, len(val_times) - max_h) : max(1, (len(val_times) - max_h) // 6)
    ][:6]
    val_preds_per_model: list[list[pd.DataFrame]] = [[], [], []]
    for vo in val_origins:
        val_ctx = df.loc[df["observed_at"] <= vo]
        for idx_m, comp_m in enumerate((m_hm, m_pers, m_lgb)):
            p = comp_m.predict(val_ctx, max_h)
            val_preds_per_model[idx_m].append(
                p.loc[p["horizon_steps"].isin(base_cfg.experiment.horizons)]
            )

    ensemble = ValidationWeightedEnsemble([m_hm, m_pers, m_lgb])
    weights = ensemble.fit_weights_on_validation(
        [pd.concat(frames, ignore_index=True) for frames in val_preds_per_model],
        split.val,
    )

    ens_cfg = base_cfg.model_copy(deep=True)
    ens_cfg.experiment.name = "pems_bay_hybrid_val_ensemble"
    ens_cfg.model.group = "hybrid"
    ens_cfg.model.family = "validation_weighted_ensemble"
    ens_cfg.model.parameters = {"weights": [round(float(w), 4) for w in weights]}
    results.append(runner.run(ens_cfg, df, model=ensemble, max_test_origins=args.max_origins))

    # Paired statistical comparisons against Persistence baseline
    persistence_id = results[0]["experiment_id"]
    comparisons = [
        compare_runs_statistically(
            registry, baseline_id=persistence_id, candidate_id=r["experiment_id"]
        )
        for r in results[1:]
    ]
    out_dir = Path("artifacts/benchmarks")
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "statistical_comparisons.json").write_text(
        json.dumps(comparisons, indent=2, default=str), encoding="utf-8"
    )
    print(f"Completed {len(results)} experiments across Groups A-D.")


if __name__ == "__main__":
    main()
