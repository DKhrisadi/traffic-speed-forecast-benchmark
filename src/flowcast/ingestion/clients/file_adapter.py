"""Local CSV/Parquet adapter for open benchmark datasets."""

from datetime import datetime
from pathlib import Path

import pandas as pd

from flowcast.ingestion.base import payload_sha256


class CsvParquetFileAdapter:
    """Loads pre-downloaded open datasets conforming to FlowCast columns."""

    def __init__(self, source_id: str, file_path: Path | str) -> None:
        self.source_id = source_id
        self.file_path = Path(file_path)

    def fetch_observations(
        self,
        start_time: datetime,
        end_time: datetime,
        segment_ids: list[str] | None = None,
    ) -> pd.DataFrame:
        if not self.file_path.exists():
            raise FileNotFoundError(f"Dataset file not found: {self.file_path}")
        if self.file_path.suffix == ".parquet":
            df = pd.read_parquet(self.file_path)
        else:
            df = pd.read_csv(self.file_path)

        df["observed_at"] = pd.to_datetime(df["observed_at"], utc=True)
        if "collected_at" not in df.columns:
            df["collected_at"] = df["observed_at"]
        else:
            df["collected_at"] = pd.to_datetime(df["collected_at"], utc=True)
        if "source_id" not in df.columns:
            df["source_id"] = self.source_id
        if "source_payload_hash" not in df.columns:
            df["source_payload_hash"] = [
                payload_sha256(
                    {"src": self.source_id, "seg": row.road_segment_id, "t": str(row.observed_at)}
                )
                for row in df.itertuples(index=False)
            ]

        mask = (df["observed_at"] >= pd.Timestamp(start_time)) & (
            df["observed_at"] <= pd.Timestamp(end_time)
        )
        if segment_ids:
            mask &= df["road_segment_id"].isin(segment_ids)
        return df.loc[mask].reset_index(drop=True)
