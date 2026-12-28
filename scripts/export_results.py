"""Export FlowCast benchmark comparison tables to CSV and Markdown."""

import argparse
from pathlib import Path

import pandas as pd

from flowcast.tracking import LocalExperimentRegistry


def main() -> None:
    parser = argparse.ArgumentParser(description="Export benchmark comparison table.")
    parser.add_argument("--artifacts-dir", type=Path, default=Path("artifacts/experiments"))
    parser.add_argument("--out-dir", type=Path, default=Path("artifacts/benchmarks"))
    args = parser.parse_args()

    registry = LocalExperimentRegistry(args.artifacts_dir)
    runs = registry.list_runs()
    args.out_dir.mkdir(parents=True, exist_ok=True)
    if not runs:
        print("No experiment runs recorded yet.")
        return

    rows = []
    for run in runs:
        metrics = run.get("overall_metrics", {})
        ops = run.get("operational", {})
        rows.append(
            {
                "group": run.get("model_group"),
                "model": run.get("model_name") or run.get("model_family"),
                "dataset": run.get("dataset_version"),
                "mae_kmh": round(float(metrics.get("mae", float("nan"))), 3),
                "rmse_kmh": round(float(metrics.get("rmse", float("nan"))), 3),
                "wape": round(float(metrics.get("wape", float("nan"))), 4),
                "mase": round(float(metrics.get("mase", float("nan"))), 3),
                "cov_80": round(float(metrics["coverage_80"]), 3)
                if "coverage_80" in metrics
                else None,
                "train_s": ops.get("train_duration_seconds"),
                "p95_ms": ops.get("infer_p95_ms"),
            }
        )
    df = pd.DataFrame(rows).sort_values("mae_kmh", na_position="last").reset_index(drop=True)
    csv_path = args.out_dir / "latest_benchmark.csv"
    md_path = args.out_dir / "latest_benchmark.md"
    df.to_csv(csv_path, index=False)
    md_path.write_text(df.to_markdown(index=False) or "", encoding="utf-8")
    print(df.to_markdown(index=False))
    print(f"\nExported benchmark table -> {csv_path} and {md_path}")


if __name__ == "__main__":
    main()
