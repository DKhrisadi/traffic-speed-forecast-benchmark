"""Fetch and extract verified real open-research datasets (Zenodo Jakarta + Zenodo PEMS-BAY)."""

import argparse

from flowcast.config import get_settings
from flowcast.ingestion.clients import (
    PEMS_BAY_CSV_URL,
    PEMS_BAY_META_URL,
    ZenodoJakartaGpkgAdapter,
    ZenodoPemsBayAdapter,
    download_file_if_missing,
    download_zenodo_archive,
)
from flowcast.storage import ParquetSnapshotStore


def main() -> None:
    parser = argparse.ArgumentParser(description="Fetch real Jakarta Zenodo and PEMS-BAY datasets.")
    parser.add_argument("--city", default="jkt", choices=["jkt", "bdg", "smg"])
    parser.add_argument("--max-pems-sensors", type=int, default=12)
    parser.add_argument("--max-pems-days", type=int, default=14)
    args = parser.parse_args()

    settings = get_settings()
    raw_store = ParquetSnapshotStore(settings.raw_dir)

    # 1. Real Indonesian spatial & 8-period congestion archive (Zenodo 10.5281/zenodo.18650760)
    jkt_archive = settings.external_dir / "zenodo_data.zip"
    download_zenodo_archive(jkt_archive)
    jkt_adapter = ZenodoJakartaGpkgAdapter(archive_path=jkt_archive, city_code=args.city)
    periods_df = jkt_adapter.load_period_summaries()
    segments_df = jkt_adapter.extract_segment_registry(reference_period="evening_peak")
    p_path, p_manifest = raw_store.write_snapshot(
        periods_df,
        name=f"zenodo_{args.city}_periods",
        metadata={"doi": "10.5281/zenodo.18650760", "license": "CC-BY-4.0 / MIT"},
    )
    s_path, s_manifest = raw_store.write_snapshot(
        segments_df,
        name=f"zenodo_{args.city}_segments",
        metadata={"doi": "10.5281/zenodo.18650760", "reference_period": "evening_peak"},
    )
    print(f"Jakarta Zenodo periods: {p_manifest['row_count']} rows -> {p_path}")
    print(f"Jakarta Zenodo segments: {s_manifest['row_count']} rows -> {s_path}")

    # 2. Real 5-minute continuous speed benchmark (PEMS-BAY, Zenodo 10.5281/zenodo.5146275)
    pems_csv = download_file_if_missing(PEMS_BAY_CSV_URL, settings.external_dir / "PEMS-BAY.csv")
    pems_meta = download_file_if_missing(
        PEMS_BAY_META_URL, settings.external_dir / "PEMS-BAY-META.csv"
    )
    pems_adapter = ZenodoPemsBayAdapter(
        csv_path=pems_csv,
        meta_path=pems_meta,
        max_sensors=args.max_pems_sensors,
        max_days=args.max_pems_days,
    )
    pems_df = pems_adapter.load_canonical()
    pb_path, pb_manifest = raw_store.write_snapshot(
        pems_df,
        name="pems_bay_raw",
        metadata={
            "doi": "10.5281/zenodo.5146275",
            "license": "CC-BY-4.0",
            "role": "Real 5-min pipeline validation benchmark (NOT Indonesian local validation)",
            "unit_conversion": "speed_kmh = speed_mph * 1.60934",
        },
    )
    print(
        f"PEMS-BAY real 5-min benchmark: {pb_manifest['row_count']} rows "
        f"({pems_df['road_segment_id'].nunique()} sensors) -> {pb_path}"
    )


if __name__ == "__main__":
    main()
