"""Run live real-data collection for configured Jakarta traffic and weather sources."""

import argparse
import json
import logging
import time
from pathlib import Path

from flowcast.config import get_settings, load_data_config
from flowcast.ingestion import TrafficCollector, summarize_runs
from flowcast.ingestion.clients import (
    HereTrafficFlowAdapter,
    OpenMeteoWeatherAdapter,
    TomTomFlowAdapter,
)
from flowcast.schemas import CollectionRunRecord
from flowcast.storage import ParquetSnapshotStore

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("flowcast.collect")


def run_collection_cycle(config_path: Path) -> list[CollectionRunRecord]:
    cfg = load_data_config(config_path)
    settings = get_settings()
    store = ParquetSnapshotStore(settings.raw_dir)
    collector = TrafficCollector(store=store)
    runs: list[CollectionRunRecord] = []

    for src in cfg.sources:
        if not src.enabled:
            continue
        if src.kind == "tomtom_flow":
            if not settings.tomtom_api_key:
                logger.warning("Skipping tomtom_flow_v4: TOMTOM_API_KEY is not configured.")
                continue
            adapter = TomTomFlowAdapter(
                api_key=settings.tomtom_api_key.get_secret_value(),
                segments=cfg.segments,
                daily_quota=src.daily_quota_limit or settings.tomtom_daily_quota,
                timeout_seconds=settings.http_timeout_seconds,
            )
            runs.append(
                collector.collect_once(adapter, snapshot_name=f"{cfg.city.lower()}_tomtom_live")
            )
        elif src.kind == "here_traffic":
            if not settings.here_api_key:
                logger.warning("Skipping here_traffic_v7: HERE_API_KEY is not configured.")
                continue
            here_adapter = HereTrafficFlowAdapter(
                api_key=settings.here_api_key.get_secret_value(),
                bbox=cfg.bbox,
                daily_quota=src.daily_quota_limit or settings.here_daily_quota,
                timeout_seconds=settings.http_timeout_seconds,
            )
            runs.append(
                collector.collect_once(here_adapter, snapshot_name=f"{cfg.city.lower()}_here_live")
            )
        elif src.kind == "open_meteo":
            center_lat = (cfg.bbox.south + cfg.bbox.north) / 2.0
            center_lon = (cfg.bbox.west + cfg.bbox.east) / 2.0
            weather_adapter = OpenMeteoWeatherAdapter(
                latitude=center_lat,
                longitude=center_lon,
                timeout_seconds=settings.http_timeout_seconds,
            )
            wdf = weather_adapter.fetch_weather(forecast_days=1)
            _, written, skipped = store.append_deduplicated_observations(
                wdf,
                name=f"{cfg.city.lower()}_open_meteo_weather",
                dedup_subset=["source_id", "observed_at"],
            )
            logger.info(
                "Open-Meteo weather collected: fetched=%d written=%d skipped=%d",
                len(wdf),
                written,
                skipped,
            )

    return runs


def main() -> None:
    parser = argparse.ArgumentParser(description="Collect real traffic and weather data.")
    parser.add_argument("--config", type=Path, default=Path("configs/data/jakarta.yaml"))
    parser.add_argument("--once", action="store_true")
    parser.add_argument("--interval-seconds", type=int, default=300)
    args = parser.parse_args()

    while True:
        runs = run_collection_cycle(args.config)
        print(json.dumps(summarize_runs(runs), indent=2))
        if args.once:
            break
        time.sleep(args.interval_seconds)


if __name__ == "__main__":
    main()
