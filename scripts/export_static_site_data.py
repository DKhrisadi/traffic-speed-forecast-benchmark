"""Export real benchmark artifacts into a compact static JSON bundle for GitHub Pages."""

import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pandas as pd

from flowcast.config import get_settings
from flowcast.tracking import LocalExperimentRegistry, get_git_commit

MODEL_ROLE_KEY: dict[str, str] = {
    "hybrid_framework_custom_fusion": "hybrid_fusion",
    "hybrid_framework_custom_residual": "hybrid_residual",
    "lightgbm_global": "custom",
    "statsforecast_auto_theta": "framework",
    "historical_mean": "baseline_mean",
    "persistence": "baseline_persistence",
}


def main() -> None:
    settings = get_settings()
    registry = LocalExperimentRegistry(Path("artifacts/experiments"))
    runs = registry.list_runs()
    if not runs:
        raise RuntimeError("No experiment runs found. Run `scripts/run_benchmark_suite.py` first.")

    detailed_runs: list[dict[str, Any]] = []
    pred_tables: dict[str, pd.DataFrame] = {}

    for item in runs:
        exp_id = str(item["experiment_id"])
        full = registry.load_run(exp_id)
        model_name = str(full.get("model_name") or full.get("model_family"))
        role_key = MODEL_ROLE_KEY.get(model_name, model_name)
        detailed_runs.append(
            {
                "role_key": role_key,
                "experiment_id": exp_id,
                "model_group": full.get("model_group"),
                "model_family": full.get("model_family"),
                "model_name": model_name,
                "parameters": full.get("config", {}).get("model", {}).get("parameters", {}),
                "seed": full.get("seed"),
                "overall_metrics": full.get("overall_metrics", {}),
                "metrics_by_horizon": full.get("metrics_by_horizon", {}),
                "operational": full.get("operational", {}),
                "split_boundaries": full.get("split_boundaries", {}),
            }
        )
        p_path = registry.artifacts_dir / exp_id / "predictions.parquet"
        if p_path.exists():
            pred_tables[role_key] = pd.read_parquet(p_path)

    detailed_runs.sort(key=lambda r: float(r["overall_metrics"].get("mae", 1e9)))

    # Load statistical comparisons
    comp_path = Path("artifacts/benchmarks/statistical_comparisons.json")
    comparisons = json.loads(comp_path.read_text(encoding="utf-8")) if comp_path.exists() else {}

    # Build overlaid multi-model forecast series for 4 representative real highway sensors
    dataset_path = settings.processed_dir / "pems_bay_5min_v1.parquet"
    seg_names: dict[str, str] = {}
    total_obs = 48384
    n_sensors = 12
    if dataset_path.exists():
        ds_df = pd.read_parquet(dataset_path)
        total_obs = len(ds_df)
        n_sensors = int(ds_df["road_segment_id"].nunique())
        for row in (
            ds_df[["road_segment_id", "road_name"]]
            .drop_duplicates("road_segment_id")
            .itertuples(index=False)
        ):
            seg_names[str(row.road_segment_id)] = str(row.road_name)

    sample_segments = sorted(seg_names.keys())[:4] if seg_names else ["pems_400001"]
    horizons = [3, 6, 12, 24]
    forecast_series: dict[str, dict[str, list[dict[str, Any]]]] = {}

    ref_df = pred_tables.get("custom")
    if ref_df is not None:
        for seg_id in sample_segments:
            forecast_series[seg_id] = {}
            for h in horizons:
                base = (
                    ref_df.loc[
                        (ref_df["road_segment_id"] == seg_id) & (ref_df["horizon_steps"] == h)
                    ]
                    .sort_values("target_at")
                    .copy()
                )
                keys = ["road_segment_id", "origin_at", "target_at", "horizon_steps"]
                merged = base[[*keys, "y_true", "y_pred", "lower_bound", "upper_bound"]].rename(
                    columns={
                        "y_pred": "custom",
                        "lower_bound": "custom_lo",
                        "upper_bound": "custom_hi",
                    }
                )
                for rk in (
                    "framework",
                    "hybrid_fusion",
                    "hybrid_residual",
                    "baseline_persistence",
                    "baseline_mean",
                ):
                    other = pred_tables.get(rk)
                    if other is None:
                        continue
                    cols_to_take = [*keys, "y_pred"]
                    rename_map = {"y_pred": rk}
                    if rk == "framework" and "lower_bound" in other.columns:
                        cols_to_take.extend(["lower_bound", "upper_bound"])
                        rename_map["lower_bound"] = "framework_lo"
                        rename_map["upper_bound"] = "framework_hi"
                    sub = other.loc[
                        (other["road_segment_id"] == seg_id) & (other["horizon_steps"] == h),
                        cols_to_take,
                    ].rename(columns=rename_map)
                    merged = merged.merge(sub, on=keys, how="left")

                points = []
                for row_dict in merged.to_dict(orient="records"):
                    pt: dict[str, Any] = {
                        "origin_at": pd.Timestamp(row_dict["origin_at"]).strftime(
                            "%Y-%m-%dT%H:%M:%SZ"
                        ),
                        "target_at": pd.Timestamp(row_dict["target_at"]).strftime(
                            "%Y-%m-%dT%H:%M:%SZ"
                        ),
                        "actual": round(float(row_dict["y_true"]), 2),
                    }
                    for field in (
                        "framework",
                        "framework_lo",
                        "framework_hi",
                        "custom",
                        "custom_lo",
                        "custom_hi",
                        "hybrid_fusion",
                        "hybrid_residual",
                        "baseline_persistence",
                        "baseline_mean",
                    ):
                        val = row_dict.get(field)
                        if val is not None and pd.notna(val):
                            pt[field] = round(float(val), 2)
                    points.append(pt)
                forecast_series[seg_id][str(h)] = points

    # Compact Jakarta Zenodo context
    jkt_path = settings.raw_dir / "zenodo_jkt_periods.parquet"
    jkt_summary: dict[str, Any] = {"available": False}
    if jkt_path.exists():
        jdf = pd.read_parquet(jkt_path)
        jkt_summary = {
            "available": True,
            "doi": "10.5281/zenodo.18650760",
            "total_segments": int(jdf["road_segment_id"].nunique()),
            "total_period_rows": len(jdf),
            "evening_peak_mean_jf": round(
                float(jdf.loc[jdf["period"] == "evening_peak", "jam_factor_mean"].mean()), 2
            ),
            "night_mean_jf": round(
                float(jdf.loc[jdf["period"] == "night", "jam_factor_mean"].mean()), 2
            ),
        }

    bundle = {
        "generated_at": datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "git_commit": get_git_commit(),
        "dataset": {
            "version": "pems_bay_5min_v1",
            "source_doi": "10.5281/zenodo.5146275",
            "total_observations": total_obs,
            "n_sensors": n_sensors,
            "frequency_minutes": 5,
            "horizons_steps": horizons,
            "split": detailed_runs[0].get("split_boundaries", {}),
        },
        "segments": [{"id": sid, "name": seg_names.get(sid, sid)} for sid in sample_segments],
        "runs": detailed_runs,
        "comparisons": comparisons,
        "forecast_series": forecast_series,
        "jakarta_context": jkt_summary,
    }

    out_path = Path("web/src/data/benchmarkData.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(bundle, indent=2), encoding="utf-8")
    print(f"Exported static site data ({out_path.stat().st_size / 1024:.1f} KB) -> {out_path}")


if __name__ == "__main__":
    main()
