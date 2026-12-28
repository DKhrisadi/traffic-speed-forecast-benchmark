"""Adapter for real PEMS-BAY / METR-LA 5-minute traffic speed benchmarks (Zenodo 10.5281/zenodo.5146275)."""

from datetime import datetime
from pathlib import Path

import httpx
import pandas as pd

from flowcast.ingestion.base import payload_sha256
from flowcast.schemas import QualityStatus

MPH_TO_KMH = 1.60934
PEMS_BAY_CSV_URL = "https://zenodo.org/api/records/5146275/files/PEMS-BAY.csv/content"
PEMS_BAY_META_URL = "https://zenodo.org/api/records/5146275/files/PEMS-BAY-META.csv/content"


def download_file_if_missing(url: str, dest_path: Path, timeout_seconds: float = 180.0) -> Path:
    """Stream-download a public CC-BY-4.0 archive file if not already cached locally."""
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    if dest_path.exists() and dest_path.stat().st_size > 0:
        return dest_path
    with (
        httpx.Client(timeout=timeout_seconds, follow_redirects=True) as client,
        client.stream("GET", url) as response,
    ):
        response.raise_for_status()
        tmp_path = dest_path.with_suffix(dest_path.suffix + ".part")
        with tmp_path.open("wb") as fh:
            for chunk in response.iter_bytes(chunk_size=1024 * 128):
                fh.write(chunk)
        tmp_path.replace(dest_path)
    return dest_path


class ZenodoPemsBayAdapter:
    """Loads real 5-minute PEMS-BAY loop detector speeds + coordinates into canonical FlowCast format.

    Explicitly tagged `pems_bay_zenodo_5146275` (Bay Area, USA pipeline benchmark — NOT Indonesian validation).
    Raw speeds in `mph` are explicitly converted to `speed_kmh = mph * 1.60934`.
    """

    source_id = "pems_bay_zenodo_5146275"

    def __init__(
        self,
        csv_path: Path | str,
        meta_path: Path | str | None = None,
        max_sensors: int = 12,
        max_days: int = 14,
    ) -> None:
        self.csv_path = Path(csv_path)
        self.meta_path = Path(meta_path) if meta_path is not None else None
        self.max_sensors = max_sensors
        self.max_days = max_days

    def load_canonical(self) -> pd.DataFrame:
        """Load a deterministic contiguous multi-day slice of real PEMS-BAY 5-minute observations."""
        if not self.csv_path.exists():
            raise FileNotFoundError(
                f"PEMS-BAY CSV not found at {self.csv_path}. Run `scripts/fetch_real_data.py` first."
            )

        meta_lookup: dict[str, dict[str, float | str]] = {}
        if self.meta_path is not None and self.meta_path.exists():
            meta_df = pd.read_csv(self.meta_path)
            for row in meta_df.itertuples(index=False):
                sid = str(row.sensor_id)
                fwy = getattr(row, "Fwy", "")
                direction = getattr(row, "Dir", "")
                loc_name = getattr(row, "Name", "")
                meta_lookup[sid] = {
                    "road_name": f"I-{fwy} {direction} ({loc_name})".strip(),
                    "latitude": float(row.Latitude),
                    "longitude": float(row.Longitude),
                }

        # Read header first so we only load the selected sensors + contiguous time window cleanly
        header = pd.read_csv(self.csv_path, nrows=0)
        ts_col = header.columns[0]
        all_sensors = [str(c) for c in header.columns[1:]]
        # Prefer sensors that have complete metadata entries
        with_meta = [s for s in all_sensors if s in meta_lookup]
        selected_sensors = (with_meta if len(with_meta) >= self.max_sensors else all_sensors)[
            : self.max_sensors
        ]

        nrows = self.max_days * 288
        wide = pd.read_csv(self.csv_path, usecols=[ts_col, *selected_sensors], nrows=nrows)
        wide = wide.rename(columns={ts_col: "observed_at"})
        wide["observed_at"] = pd.to_datetime(wide["observed_at"], utc=True)

        melted = wide.melt(
            id_vars=["observed_at"],
            value_vars=selected_sensors,
            var_name="sensor_id",
            value_name="speed_mph",
        )
        melted["road_segment_id"] = "pems_" + melted["sensor_id"].astype(str)
        melted["speed_kmh"] = pd.to_numeric(melted["speed_mph"], errors="coerce") * MPH_TO_KMH
        melted["source_id"] = self.source_id
        melted["source_record_id"] = melted["sensor_id"].astype(str)
        melted["collected_at"] = melted["observed_at"]
        melted["road_name"] = melted["sensor_id"].map(
            lambda s: str(meta_lookup.get(str(s), {}).get("road_name", f"PeMS Sensor {s}"))
        )
        melted["latitude"] = melted["sensor_id"].map(
            lambda s: meta_lookup.get(str(s), {}).get("latitude")
        )
        melted["longitude"] = melted["sensor_id"].map(
            lambda s: meta_lookup.get(str(s), {}).get("longitude")
        )
        melted["free_flow_speed_kmh"] = None
        melted["travel_time_seconds"] = None
        melted["normal_travel_time_seconds"] = None
        melted["traffic_flow"] = None
        melted["occupancy"] = None
        melted["incident_flag"] = None
        melted["quality_status"] = QualityStatus.PENDING.value
        melted["source_payload_hash"] = [
            payload_sha256(
                {"src": self.source_id, "seg": row.road_segment_id, "t": str(row.observed_at)}
            )
            for row in melted.itertuples(index=False)
        ]

        cols = [
            "source_id",
            "source_record_id",
            "observed_at",
            "collected_at",
            "road_segment_id",
            "road_name",
            "latitude",
            "longitude",
            "speed_kmh",
            "free_flow_speed_kmh",
            "travel_time_seconds",
            "normal_travel_time_seconds",
            "traffic_flow",
            "occupancy",
            "incident_flag",
            "source_payload_hash",
            "quality_status",
        ]
        return melted[cols].sort_values(["road_segment_id", "observed_at"]).reset_index(drop=True)

    def fetch_observations(
        self,
        start_time: datetime,
        end_time: datetime,
        segment_ids: list[str] | None = None,
    ) -> pd.DataFrame:
        df = self.load_canonical()
        mask = (df["observed_at"] >= pd.Timestamp(start_time)) & (
            df["observed_at"] <= pd.Timestamp(end_time)
        )
        if segment_ids:
            mask &= df["road_segment_id"].isin(segment_ids)
        return df.loc[mask].reset_index(drop=True)
