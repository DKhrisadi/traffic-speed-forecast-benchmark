"""Pure-Python adapter for Zenodo Indonesia Traffic Congestion GeoPackages (10.5281/zenodo.18650760)."""

import sqlite3
import struct
import tempfile
import zipfile
from pathlib import Path
from typing import Any

import httpx
import pandas as pd

from flowcast.schemas import SegmentPeriodSummary

ZENODO_RECORD_URL = "https://zenodo.org/api/records/18650760/files/zenodo_data.zip/content"
ORDERED_PERIODS: tuple[str, ...] = (
    "night",
    "morning_peak",
    "morning_offpeak",
    "lunch_hours",
    "afternoon_offpeak",
    "evening_peak",
    "evening_offpeak",
    "late_night",
)


def parse_gpkg_geometry(
    blob: bytes | None,
) -> tuple[float, float, tuple[float, float, float, float] | None]:
    """Extract representative (lat, lon) and bbox from an OGC GeoPackage WKB geometry blob."""
    if not blob or len(blob) < 16 or blob[:2] != b"GP":
        raise ValueError("Invalid GeoPackage geometry header")

    flags = blob[3]
    envelope_indicator = (flags >> 1) & 0x07
    envelope_bytes = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}.get(envelope_indicator)
    if envelope_bytes is None:
        raise ValueError(f"Unsupported GeoPackage envelope indicator: {envelope_indicator}")

    bbox: tuple[float, float, float, float] | None = None
    if envelope_indicator >= 1 and len(blob) >= 8 + 32:
        endian_flag = "<" if (flags & 0x01) == 1 else ">"
        minx, maxx, miny, maxy = struct.unpack(endian_flag + "dddd", blob[8:40])
        bbox = (minx, miny, maxx, maxy)
        return ((miny + maxy) / 2.0, (minx + maxx) / 2.0, bbox)

    wkb = blob[8 + envelope_bytes :]
    if len(wkb) < 21:
        raise ValueError("Truncated WKB payload")
    endian = "<" if wkb[0] == 1 else ">"
    geom_type = struct.unpack(endian + "I", wkb[1:5])[0]
    if geom_type == 1:
        x, y = struct.unpack(endian + "dd", wkb[5:21])
        return (y, x, (x, y, x, y))
    if geom_type == 2:
        x, y = struct.unpack(endian + "dd", wkb[9:25])
        return (y, x, bbox)
    if geom_type == 5:
        sub = wkb[9:]
        sub_endian = "<" if sub[0] == 1 else ">"
        x, y = struct.unpack(sub_endian + "dd", sub[9:25])
        return (y, x, bbox)
    raise ValueError(f"Unsupported WKB geometry type: {geom_type}")


def download_zenodo_archive(dest_path: Path, timeout_seconds: float = 120.0) -> Path:
    """Download the CC-BY-4.0 / MIT Zenodo dataset archive if not already present."""
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    if dest_path.exists() and dest_path.stat().st_size > 0:
        return dest_path
    with (
        httpx.Client(timeout=timeout_seconds, follow_redirects=True) as client,
        client.stream("GET", ZENODO_RECORD_URL) as response,
    ):
        response.raise_for_status()
        tmp_path = dest_path.with_suffix(".zip.part")
        with tmp_path.open("wb") as fh:
            for chunk in response.iter_bytes(chunk_size=1024 * 128):
                fh.write(chunk)
        tmp_path.replace(dest_path)
    return dest_path


class ZenodoJakartaGpkgAdapter:
    """Reads period-aggregated Jakarta/Bandung/Semarang GeoPackages from `zenodo_data.zip`."""

    source_id = "zenodo_id_traffic_2026"

    def __init__(self, archive_path: Path | str, city_code: str = "jkt") -> None:
        self.archive_path = Path(archive_path)
        self.city_code = city_code

    def load_period_summaries(
        self,
        periods: tuple[str, ...] = ORDERED_PERIODS,
        limit_per_period: int | None = None,
    ) -> pd.DataFrame:
        """Load real road segment congestion summaries across the requested daily periods."""
        if not self.archive_path.exists():
            raise FileNotFoundError(
                f"Zenodo archive not found at {self.archive_path}. "
                "Run `uv run python scripts/fetch_real_data.py` first."
            )

        records: list[dict[str, Any]] = []
        with zipfile.ZipFile(self.archive_path) as zf, tempfile.TemporaryDirectory() as tmpdir:
            for period in periods:
                member = (
                    f"zenodo_data/traffic_{self.city_code}_output/{period}_{self.city_code}.gpkg"
                )
                if member not in zf.namelist():
                    raise FileNotFoundError(f"Expected GeoPackage member missing in zip: {member}")
                extracted = Path(zf.extract(member, tmpdir))
                table_name = f"{period}_{self.city_code}"
                query = (
                    f"SELECT fid, geom, jam_factor_mean, jam_factor_std, "
                    f"jam_factor_count, jam_factor_min, jam_factor_max FROM {table_name}"
                )
                if limit_per_period is not None:
                    query += f" LIMIT {int(limit_per_period)}"

                conn = sqlite3.connect(extracted)
                try:
                    for fid, geom_blob, jf_mean, jf_std, jf_cnt, jf_min, jf_max in conn.execute(
                        query
                    ):
                        lat, lon, bbox = parse_gpkg_geometry(geom_blob)
                        summary = SegmentPeriodSummary(
                            source_id=self.source_id,
                            city_code=self.city_code,
                            period=period,
                            road_segment_id=f"{self.city_code}_fid_{fid}",
                            zenodo_fid=int(fid),
                            latitude=lat,
                            longitude=lon,
                            jam_factor_mean=float(jf_mean),
                            jam_factor_std=float(jf_std),
                            jam_factor_count=int(jf_cnt),
                            jam_factor_min=float(jf_min),
                            jam_factor_max=float(jf_max),
                            geometry_wkt_bbox=bbox,
                        )
                        records.append(summary.model_dump())
                finally:
                    conn.close()

        return pd.DataFrame(records)

    def extract_segment_registry(self, reference_period: str = "evening_peak") -> pd.DataFrame:
        """Return unique Jakarta road segments with real coordinates and baseline jam factor."""
        df = self.load_period_summaries(periods=(reference_period,))
        return df.sort_values(
            ["jam_factor_count", "jam_factor_mean"], ascending=[False, False]
        ).reset_index(drop=True)
