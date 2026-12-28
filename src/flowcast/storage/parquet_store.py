"""Versioned Parquet storage with SHA-256 provenance manifests."""

import hashlib
import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pandas as pd


def sha256_file(path: Path) -> str:
    """Compute SHA-256 hex digest of a file."""
    hasher = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            hasher.update(chunk)
    return hasher.hexdigest()


class ParquetSnapshotStore:
    """Reads and writes immutable Parquet snapshots alongside JSON provenance manifests."""

    def __init__(self, base_dir: Path) -> None:
        self.base_dir = Path(base_dir)
        self.base_dir.mkdir(parents=True, exist_ok=True)

    def write_snapshot(
        self,
        df: pd.DataFrame,
        name: str,
        metadata: dict[str, Any] | None = None,
    ) -> tuple[Path, dict[str, Any]]:
        """Write a Parquet snapshot and a sibling `.manifest.json` file."""
        parquet_path = self.base_dir / f"{name}.parquet"
        parquet_path.parent.mkdir(parents=True, exist_ok=True)
        df.to_parquet(parquet_path, index=False)

        checksum = sha256_file(parquet_path)
        manifest = {
            "name": name,
            "file": parquet_path.name,
            "row_count": len(df),
            "columns": list(df.columns),
            "sha256": checksum,
            "created_at": datetime.now(UTC).isoformat(),
            "metadata": metadata or {},
        }
        manifest_path = self.base_dir / f"{name}.manifest.json"
        manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        return parquet_path, manifest

    def append_deduplicated_observations(
        self,
        new_df: pd.DataFrame,
        name: str,
        dedup_subset: list[str] | None = None,
    ) -> tuple[Path, int, int]:
        """Append new rows to an existing Parquet snapshot while deduplicating."""
        parquet_path = self.base_dir / f"{name}.parquet"
        subset = dedup_subset or ["source_id", "road_segment_id", "observed_at"]

        if parquet_path.exists():
            existing = pd.read_parquet(parquet_path)
            before_count = len(existing)
            combined = pd.concat([existing, new_df], ignore_index=True)
        else:
            before_count = 0
            combined = new_df.copy()

        if not combined.empty and all(col in combined.columns for col in subset):
            combined = combined.drop_duplicates(subset=subset, keep="first").reset_index(drop=True)

        self.write_snapshot(combined, name)
        written = len(combined) - before_count
        skipped = len(new_df) - written
        return parquet_path, max(0, written), max(0, skipped)

    def read_snapshot(self, name: str) -> pd.DataFrame:
        """Read a Parquet snapshot by name."""
        parquet_path = self.base_dir / f"{name}.parquet"
        if not parquet_path.exists():
            raise FileNotFoundError(f"Snapshot not found: {parquet_path}")
        return pd.read_parquet(parquet_path)
