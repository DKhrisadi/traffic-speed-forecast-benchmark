"""Run a single reproducible FlowCast forecasting experiment from YAML."""

import argparse
import json
from pathlib import Path

from flowcast.config import get_settings, load_experiment_config
from flowcast.experiments import ExperimentRunner
from flowcast.storage import ParquetSnapshotStore


def main() -> None:
    parser = argparse.ArgumentParser(description="Run one FlowCast experiment.")
    parser.add_argument("--config", type=Path, required=True)
    parser.add_argument("--max-origins", type=int, default=12)
    args = parser.parse_args()

    cfg = load_experiment_config(args.config)
    settings = get_settings()
    df = ParquetSnapshotStore(settings.processed_dir).read_snapshot(cfg.data.dataset_version)

    runner = ExperimentRunner()
    record = runner.run(cfg, df, max_test_origins=args.max_origins)
    print(json.dumps(record, indent=2, default=str))


if __name__ == "__main__":
    main()
