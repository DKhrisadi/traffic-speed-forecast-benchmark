"""Run the fair Framework vs Custom vs Hybrid (Framework+Custom) benchmark suite on real data."""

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
    ResidualCorrectionHybrid,
    StatsForecastAdapter,
    ValidationWeightedEnsemble,
)
from flowcast.storage import ParquetSnapshotStore
from flowcast.tracking import LocalExperimentRegistry


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Run fair Baseline, Framework, Custom, and Hybrid (Framework+Custom) benchmarks."
    )
    parser.add_argument("--dataset-version", default="pems_bay_5min_v1")
    parser.add_argument("--max-origins", type=int, default=12)
    args = parser.parse_args()

    settings = get_settings()
    df = ParquetSnapshotStore(settings.processed_dir).read_snapshot(args.dataset_version)
    registry = LocalExperimentRegistry(Path("artifacts/experiments"))
    runner = ExperimentRunner(registry=registry)

    base_cfg = load_experiment_config(Path("configs/experiments/baseline.yaml"))
    base_cfg.data.dataset_version = args.dataset_version
    fw_cfg = load_experiment_config(Path("configs/experiments/framework.yaml"))
    fw_cfg.data.dataset_version = args.dataset_version
    custom_cfg = load_experiment_config(Path("configs/experiments/custom.yaml"))
    custom_cfg.data.dataset_version = args.dataset_version

    horizons = tuple(base_cfg.experiment.horizons)
    max_h = max(horizons)
    target = base_cfg.experiment.target

    results = []

    # 1. Group A — Reference Baselines
    for name, model in [
        ("pems_bay_baseline_persistence", PersistenceModel(target_col=target)),
        ("pems_bay_baseline_historical_mean", HistoricalMeanModel(target_col=target)),
    ]:
        cfg_copy = base_cfg.model_copy(deep=True)
        cfg_copy.experiment.name = name
        cfg_copy.model.family = model.name
        results.append(runner.run(cfg_copy, df, model=model, max_test_origins=args.max_origins))

    # 2. Group B — Framework (StatsForecast AutoTheta)
    fw_model = StatsForecastAdapter(
        model_type="auto_theta",
        season_length_steps=int(fw_cfg.model.parameters.get("season_length_steps", 12)),
        freq=fw_cfg.experiment.frequency,
        target_col=target,
    )
    results.append(runner.run(fw_cfg, df, model=fw_model, max_test_origins=args.max_origins))

    # 3. Group C — Custom (FlowCast causal features + LightGBM Global)
    custom_model = LightGBMGlobalForecaster(
        horizons=horizons,
        n_estimators=int(custom_cfg.model.parameters.get("n_estimators", 250)),
        learning_rate=float(custom_cfg.model.parameters.get("learning_rate", 0.04)),
        num_leaves=int(custom_cfg.model.parameters.get("num_leaves", 31)),
        seed=custom_cfg.experiment.seed,
        target_col=target,
    )
    results.append(
        runner.run(custom_cfg, df, model=custom_model, max_test_origins=args.max_origins)
    )

    # 4a. Group D — Hybrid (Framework + Custom Residual Corrector)
    # Base framework forecast (StatsForecast AutoTheta) + Custom LightGBM out-of-fold residual corrector
    fw_res_model = ResidualCorrectionHybrid(
        base_model=StatsForecastAdapter(
            model_type="auto_theta",
            season_length_steps=12,
            freq=fw_cfg.experiment.frequency,
            max_context_steps=288,
            target_col=target,
        ),
        max_horizon=max_h,
        n_estimators=180,
        learning_rate=0.04,
        seed=42,
        target_col=target,
    )
    fw_res_model.name = "hybrid_framework_custom_residual"
    res_cfg = base_cfg.model_copy(deep=True)
    res_cfg.experiment.name = "pems_bay_hybrid_fw_custom_residual"
    res_cfg.model.group = "hybrid"
    res_cfg.model.family = "framework_custom_residual"
    res_cfg.model.parameters = {
        "framework_base": "statsforecast_auto_theta",
        "custom_corrector": "lightgbm_causal_oof",
        "n_estimators": 180,
    }
    results.append(runner.run(res_cfg, df, model=fw_res_model, max_test_origins=args.max_origins))

    # 4b. Group D — Hybrid (Framework + Custom Validation-Weighted Fusion)
    # Combines StatsForecast AutoTheta (Framework) + LightGBM Global (Custom) with weights fitted strictly on split.val
    split = split_chronological(df)
    m_fw = StatsForecastAdapter(
        model_type="auto_theta",
        season_length_steps=12,
        freq=fw_cfg.experiment.frequency,
        target_col=target,
    ).fit(split.train)
    m_custom = LightGBMGlobalForecaster(
        horizons=horizons, n_estimators=250, learning_rate=0.04, seed=42, target_col=target
    ).fit(split.train)

    val_times = sorted(split.val["observed_at"].unique())
    val_origins = val_times[
        0 : max(1, len(val_times) - max_h) : max(1, (len(val_times) - max_h) // 6)
    ][:6]
    val_preds_per_model: list[list[pd.DataFrame]] = [[], []]
    for vo in val_origins:
        val_ctx = df.loc[df["observed_at"] <= vo]
        for idx_m, comp_m in enumerate((m_fw, m_custom)):
            p = comp_m.predict(val_ctx, max_h)
            val_preds_per_model[idx_m].append(p.loc[p["horizon_steps"].isin(horizons)])

    hybrid_fusion = ValidationWeightedEnsemble([m_fw, m_custom])
    hybrid_fusion.name = "hybrid_framework_custom_fusion"
    weights = hybrid_fusion.fit_weights_on_validation(
        [pd.concat(frames, ignore_index=True) for frames in val_preds_per_model],
        split.val,
    )

    fusion_cfg = base_cfg.model_copy(deep=True)
    fusion_cfg.experiment.name = "pems_bay_hybrid_fw_custom_fusion"
    fusion_cfg.model.group = "hybrid"
    fusion_cfg.model.family = "framework_custom_fusion"
    fusion_cfg.model.parameters = {
        "framework_weight": round(float(weights[0]), 4),
        "custom_weight": round(float(weights[1]), 4),
    }
    results.append(
        runner.run(fusion_cfg, df, model=hybrid_fusion, max_test_origins=args.max_origins)
    )

    # Paired statistical comparisons against Persistence baseline AND against Framework
    persistence_id = results[0]["experiment_id"]
    framework_id = results[2]["experiment_id"]
    comparisons = [
        compare_runs_statistically(
            registry, baseline_id=persistence_id, candidate_id=r["experiment_id"]
        )
        for r in results[1:]
    ]
    vs_framework = [
        compare_runs_statistically(
            registry, baseline_id=framework_id, candidate_id=r["experiment_id"]
        )
        for r in results[3:]
    ]

    out_dir = Path("artifacts/benchmarks")
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "statistical_comparisons.json").write_text(
        json.dumps(
            {"vs_persistence": comparisons, "vs_framework": vs_framework},
            indent=2,
            default=str,
        ),
        encoding="utf-8",
    )
    print(f"Completed {len(results)} experiments (Baseline, Framework, Custom, Hybrid).")


if __name__ == "__main__":
    main()
