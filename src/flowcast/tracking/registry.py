"""Local reproducible experiment registry with optional MLflow integration."""

import json
import subprocess
import sys
from datetime import UTC, datetime
from importlib.metadata import version as pkg_version
from pathlib import Path
from typing import Any


def get_git_commit() -> str | None:
    """Return current short git commit hash if inside a repository."""
    try:
        out = subprocess.check_output(
            ["git", "rev-parse", "--short", "HEAD"],
            stderr=subprocess.DEVNULL,
            text=True,
        ).strip()
        return out or None
    except Exception:
        return None


def collect_environment_versions() -> dict[str, str]:
    """Capture key package versions for experiment reproducibility."""
    pkgs = ("numpy", "pandas", "polars", "scikit-learn", "lightgbm", "statsforecast", "pydantic")
    versions: dict[str, str] = {"python": sys.version.split()[0]}
    for pkg in pkgs:
        try:
            versions[pkg] = pkg_version(pkg)
        except Exception:
            continue
    return versions


class LocalExperimentRegistry:
    """Stores reproducible experiment runs, metrics, and predictions on disk."""

    def __init__(self, artifacts_dir: Path = Path("artifacts/experiments")) -> None:
        self.artifacts_dir = Path(artifacts_dir)
        self.artifacts_dir.mkdir(parents=True, exist_ok=True)
        self.index_path = self.artifacts_dir / "index.json"

    def save_run(self, record: dict[str, Any]) -> Path:
        run_id = str(record["experiment_id"])
        run_dir = self.artifacts_dir / run_id
        run_dir.mkdir(parents=True, exist_ok=True)

        summary_path = run_dir / "summary.json"
        summary_path.write_text(json.dumps(record, indent=2, default=str), encoding="utf-8")

        index = self.list_runs()
        index = [r for r in index if r.get("experiment_id") != run_id]
        index.append(
            {
                "experiment_id": run_id,
                "experiment_name": record.get("experiment_name"),
                "dataset_version": record.get("dataset_version"),
                "model_group": record.get("model_group"),
                "model_family": record.get("model_family"),
                "model_name": record.get("model_name"),
                "seed": record.get("seed"),
                "created_at": record.get("created_at", datetime.now(UTC).isoformat()),
                "overall_metrics": record.get("overall_metrics", {}),
                "metrics_by_horizon": record.get("metrics_by_horizon", {}),
                "operational": record.get("operational", {}),
                "git_commit": record.get("git_commit"),
            }
        )
        self.index_path.write_text(json.dumps(index, indent=2, default=str), encoding="utf-8")
        return run_dir

    def list_runs(self) -> list[dict[str, Any]]:
        if not self.index_path.exists():
            return []
        data = json.loads(self.index_path.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []

    def load_run(self, experiment_id: str) -> dict[str, Any]:
        summary_path = self.artifacts_dir / experiment_id / "summary.json"
        if not summary_path.exists():
            raise FileNotFoundError(f"Experiment summary not found: {summary_path}")
        loaded = json.loads(summary_path.read_text(encoding="utf-8"))
        return loaded if isinstance(loaded, dict) else {}
