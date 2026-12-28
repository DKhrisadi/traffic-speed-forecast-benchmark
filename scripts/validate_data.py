"""Validate raw FlowCast Parquet snapshots and emit JSON quality reports."""

import argparse
import json
from pathlib import Path

from flowcast.config import get_settings, load_data_config
from flowcast.storage import ParquetSnapshotStore
from flowcast.validation import summarize_quality_report, validate_observations


def main() -> None:
    parser = argparse.ArgumentParser(description="Validate raw FlowCast Parquet snapshots.")
    parser.add_argument("--config", type=Path, default=Path("configs/data/pems_bay.yaml"))
    parser.add_argument("--snapshot", default="pems_bay_raw")
    args = parser.parse_args()

    cfg = load_data_config(args.config)
    settings = get_settings()
    raw_store = ParquetSnapshotStore(settings.raw_dir)
    interim_store = ParquetSnapshotStore(settings.interim_dir)

    df = raw_store.read_snapshot(args.snapshot)
    validated_df, report = validate_observations(
        df,
        dataset_name=args.snapshot,
        bbox=cfg.bbox,
        thresholds=cfg.validation,
    )
    interim_store.write_snapshot(
        validated_df,
        name=f"{args.snapshot}_validated",
        metadata={"quality_summary": summarize_quality_report(report)},
    )
    report_path = settings.interim_dir / f"{args.snapshot}_quality_report.json"
    report_path.write_text(json.dumps(summarize_quality_report(report), indent=2), encoding="utf-8")
    print(f"Validation complete -> {report_path}")
    print(json.dumps(summarize_quality_report(report), indent=2))


if __name__ == "__main__":
    main()
