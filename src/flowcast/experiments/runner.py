"""Reproducible chronological walk-forward benchmark runner."""

from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from uuid import uuid4

import numpy as np
import pandas as pd

from flowcast.config import ExperimentConfig
from flowcast.datasets import generate_rolling_origins, split_chronological
from flowcast.evaluation import (
    block_bootstrap_ci,
    compute_all_point_metrics,
    diebold_mariano_test,
    interval_coverage,
    mean_interval_width,
    pinball_loss,
    profile_call,
    summarize_latencies_ms,
)
from flowcast.models import (
    ForecastModel,
    HistoricalMeanModel,
    LightGBMGlobalForecaster,
    MovingAverageModel,
    PersistenceModel,
    ResidualCorrectionHybrid,
    SeasonalNaiveModel,
    StatsForecastAdapter,
)
from flowcast.tracking import (
    LocalExperimentRegistry,
    collect_environment_versions,
    get_git_commit,
)


def build_model_from_config(cfg: ExperimentConfig) -> ForecastModel:
    """Instantiate a ForecastModel from an ExperimentConfig."""
    family = cfg.model.family
    params = cfg.model.parameters
    target = cfg.experiment.target
    max_h = max(cfg.experiment.horizons)

    if family == "persistence":
        return PersistenceModel(target_col=target)
    if family == "seasonal_naive":
        return SeasonalNaiveModel(
            season_length_steps=int(params.get("season_length_steps", 288)),
            target_col=target,
        )
    if family == "historical_mean":
        return HistoricalMeanModel(target_col=target)
    if family == "moving_average":
        return MovingAverageModel(window=int(params.get("window", 6)), target_col=target)
    if family in (
        "statsforecast_auto_theta",
        "statsforecast_auto_ets",
        "statsforecast_seasonal_naive",
    ):
        model_type = family.replace("statsforecast_", "")
        return StatsForecastAdapter(
            model_type=model_type,
            season_length_steps=int(params.get("season_length_steps", 12)),
            freq=cfg.experiment.frequency,
            target_col=target,
        )
    if family == "lightgbm_global":
        return LightGBMGlobalForecaster(
            horizons=tuple(cfg.experiment.horizons),
            n_estimators=int(params.get("n_estimators", 200)),
            learning_rate=float(params.get("learning_rate", 0.04)),
            num_leaves=int(params.get("num_leaves", 31)),
            seed=cfg.experiment.seed,
            target_col=target,
        )
    if family == "residual_correction":
        base_family = str(params.get("base_family", "historical_mean"))
        if base_family == "persistence":
            base_model: ForecastModel = PersistenceModel(target_col=target)
        elif base_family == "historical_mean":
            base_model = HistoricalMeanModel(target_col=target)
        else:
            base_model = SeasonalNaiveModel(
                season_length_steps=int(params.get("season_length_steps", 288)),
                target_col=target,
            )
        return ResidualCorrectionHybrid(
            base_model=base_model,
            max_horizon=max_h,
            n_estimators=int(params.get("n_estimators", 160)),
            learning_rate=float(params.get("learning_rate", 0.04)),
            seed=cfg.experiment.seed,
            target_col=target,
        )
    raise ValueError(f"Unsupported model family in config: {family}")


class ExperimentRunner:
    """Runs chronological backtests on identical splits and logs reproducible artifacts."""

    def __init__(self, registry: LocalExperimentRegistry | None = None) -> None:
        self.registry = registry or LocalExperimentRegistry()

    def run(
        self,
        cfg: ExperimentConfig,
        df: pd.DataFrame,
        model: ForecastModel | None = None,
        max_test_origins: int = 12,
    ) -> dict[str, Any]:
        np.random.seed(cfg.experiment.seed)
        target = cfg.experiment.target
        max_h = max(cfg.experiment.horizons)

        split = split_chronological(
            df,
            train_ratio=cfg.validation.train_ratio,
            val_ratio=cfg.validation.val_ratio,
            test_ratio=cfg.validation.test_ratio,
            timestamp_col=cfg.data.timestamp_column,
        )
        active_model = model or build_model_from_config(cfg)

        _, train_prof = profile_call(lambda: active_model.fit(split.train))

        full_sorted = df.copy()
        full_sorted["observed_at"] = pd.to_datetime(full_sorted["observed_at"], utc=True)
        full_sorted = full_sorted.sort_values(["road_segment_id", "observed_at"]).reset_index(
            drop=True
        )

        test_times = sorted(split.test["observed_at"].unique())
        candidate_origins = generate_rolling_origins(
            pd.Series(test_times),
            min_train_steps=1,
            horizon_steps=max_h,
            step_stride=max(1, len(test_times) // max(1, max_test_origins)),
        )
        if not candidate_origins and len(test_times) > 1:
            candidate_origins = [pd.Timestamp(test_times[0])]

        pred_frames: list[pd.DataFrame] = []
        infer_durations: list[float] = []
        infer_peaks: list[float] = []

        for origin in candidate_origins[:max_test_origins]:
            context = full_sorted.loc[full_sorted["observed_at"] <= origin]

            def _predict_step(ctx: pd.DataFrame = context) -> pd.DataFrame:
                return active_model.predict(ctx, horizon=max_h)

            preds_df, prof = profile_call(_predict_step)
            infer_durations.append(prof.duration_seconds)
            infer_peaks.append(prof.peak_memory_mb)
            pred_frames.append(preds_df)

        if not pred_frames:
            raise ValueError("Test split too short to evaluate requested forecast horizons.")

        all_preds = pd.concat(pred_frames, ignore_index=True)
        all_preds = all_preds.loc[all_preds["horizon_steps"].isin(cfg.experiment.horizons)].copy()

        actuals = full_sorted[["road_segment_id", "observed_at", target]].rename(
            columns={"observed_at": "target_at", target: "y_true"}
        )
        eval_df = all_preds.merge(actuals, on=["road_segment_id", "target_at"], how="inner").dropna(
            subset=["y_true", "y_pred"]
        )
        if eval_df.empty:
            raise ValueError("No overlapping ground-truth targets found for forecast horizons.")

        train_series = (
            pd.to_numeric(split.train[target], errors="coerce").dropna().to_numpy(dtype=float)
        )
        overall = compute_all_point_metrics(
            eval_df["y_true"].to_numpy(dtype=float),
            eval_df["y_pred"].to_numpy(dtype=float),
            train_series=train_series,
            season_length=1,
        )
        if "lower_bound" in eval_df.columns and "upper_bound" in eval_df.columns:
            has_bounds = eval_df["lower_bound"].notna() & eval_df["upper_bound"].notna()
            if has_bounds.any():
                sub = eval_df.loc[has_bounds]
                yt = sub["y_true"].to_numpy(dtype=float)
                lo = sub["lower_bound"].to_numpy(dtype=float)
                hi = sub["upper_bound"].to_numpy(dtype=float)
                overall["coverage_80"] = interval_coverage(yt, lo, hi)
                overall["mean_interval_width"] = mean_interval_width(lo, hi)
                overall["pinball_p10"] = pinball_loss(yt, lo, 0.10)
                overall["pinball_p90"] = pinball_loss(yt, hi, 0.90)

        by_horizon: dict[str, dict[str, float]] = {}
        for h, h_grp in eval_df.groupby("horizon_steps"):
            by_horizon[str(int(h))] = compute_all_point_metrics(
                h_grp["y_true"].to_numpy(dtype=float),
                h_grp["y_pred"].to_numpy(dtype=float),
                train_series=train_series,
                season_length=1,
            )

        by_segment: dict[str, dict[str, float]] = {}
        for seg_id, s_grp in eval_df.groupby("road_segment_id"):
            by_segment[str(seg_id)] = compute_all_point_metrics(
                s_grp["y_true"].to_numpy(dtype=float),
                s_grp["y_pred"].to_numpy(dtype=float),
            )

        lat_stats = summarize_latencies_ms(infer_durations)
        run_id = f"{cfg.experiment.name}_{datetime.now(UTC).strftime('%Y%m%dT%H%M%SZ')}_{uuid4().hex[:6]}"
        record: dict[str, Any] = {
            "experiment_id": run_id,
            "experiment_name": cfg.experiment.name,
            "dataset_version": cfg.data.dataset_version,
            "model_group": cfg.model.group,
            "model_family": cfg.model.family,
            "model_name": active_model.name,
            "seed": cfg.experiment.seed,
            "horizons": cfg.experiment.horizons,
            "split_boundaries": {
                "train_end": split.train_end.isoformat(),
                "val_end": split.val_end.isoformat(),
                "n_eval_rows": len(eval_df),
                "n_origins": len(candidate_origins[:max_test_origins]),
            },
            "overall_metrics": overall,
            "metrics_by_horizon": by_horizon,
            "metrics_by_segment": by_segment,
            "operational": {
                "train_duration_seconds": round(train_prof.duration_seconds, 4),
                "train_peak_mb": round(train_prof.peak_memory_mb, 3),
                "infer_median_ms": round(lat_stats["median_ms"], 3),
                "infer_p95_ms": round(lat_stats["p95_ms"], 3),
                "infer_peak_mb": round(max(infer_peaks) if infer_peaks else 0.0, 3),
            },
            "config": cfg.model_dump(mode="json"),
            "git_commit": get_git_commit(),
            "environment": collect_environment_versions(),
            "created_at": datetime.now(UTC).isoformat(),
        }

        run_dir = self.registry.save_run(record)
        eval_df.to_parquet(Path(run_dir) / "predictions.parquet", index=False)
        return record


def compare_runs_statistically(
    registry: LocalExperimentRegistry,
    baseline_id: str,
    candidate_id: str,
    horizon_steps: int | None = None,
) -> dict[str, Any]:
    """Compute paired block-bootstrap CI and Diebold-Mariano test between two saved runs."""
    base_df = pd.read_parquet(registry.artifacts_dir / baseline_id / "predictions.parquet")
    cand_df = pd.read_parquet(registry.artifacts_dir / candidate_id / "predictions.parquet")
    if horizon_steps is not None:
        base_df = base_df.loc[base_df["horizon_steps"] == horizon_steps]
        cand_df = cand_df.loc[cand_df["horizon_steps"] == horizon_steps]

    keys = ["road_segment_id", "origin_at", "target_at", "horizon_steps"]
    merged = base_df[[*keys, "y_true", "y_pred"]].merge(
        cand_df[[*keys, "y_pred"]],
        on=keys,
        suffixes=("_base", "_cand"),
    )
    if merged.empty:
        return {"n_pairs": 0}

    err_base = merged["y_true"].to_numpy(dtype=float) - merged["y_pred_base"].to_numpy(dtype=float)
    err_cand = merged["y_true"].to_numpy(dtype=float) - merged["y_pred_cand"].to_numpy(dtype=float)
    boot = block_bootstrap_ci(err_cand, err_base)
    dm = diebold_mariano_test(err_cand, err_base, horizon=horizon_steps or 1)
    return {
        "baseline_id": baseline_id,
        "candidate_id": candidate_id,
        "n_pairs": len(merged),
        "bootstrap_mae_diff_cand_minus_base": boot,
        "diebold_mariano": dm,
    }
