"""Build clean chronological dataset snapshots and spatial road graph from validated Parquet."""

import argparse
import json
from pathlib import Path

from flowcast.config import get_settings, load_data_config
from flowcast.datasets import join_causal_weather
from flowcast.preprocessing import prepare_regular_series
from flowcast.spatial import build_road_graph, graph_to_edges_df, segments_to_geojson
from flowcast.storage import ParquetSnapshotStore


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Build processed dataset snapshot and spatial graph."
    )
    parser.add_argument("--config", type=Path, default=Path("configs/data/pems_bay.yaml"))
    parser.add_argument("--snapshot", default="pems_bay_raw_validated")
    parser.add_argument("--dataset-version", default="pems_bay_5min_v1")
    parser.add_argument("--frequency", default="5min")
    args = parser.parse_args()

    cfg = load_data_config(args.config)
    settings = get_settings()
    interim_store = ParquetSnapshotStore(settings.interim_dir)
    raw_store = ParquetSnapshotStore(settings.raw_dir)
    processed_store = ParquetSnapshotStore(settings.processed_dir)

    df = interim_store.read_snapshot(args.snapshot)
    regular_df = prepare_regular_series(df, frequency=args.frequency)

    weather_name = f"{cfg.city.lower()}_open_meteo_weather"
    if (settings.raw_dir / f"{weather_name}.parquet").exists():
        weather_df = raw_store.read_snapshot(weather_name)
        regular_df = join_causal_weather(regular_df, weather_df)

    _, manifest = processed_store.write_snapshot(
        regular_df,
        name=args.dataset_version,
        metadata={"city": cfg.city, "frequency": args.frequency, "source_snapshot": args.snapshot},
    )

    graph = build_road_graph(regular_df)
    edges_df = graph_to_edges_df(graph)
    processed_store.write_snapshot(edges_df, name=f"{args.dataset_version}_edges")
    geojson = segments_to_geojson(regular_df)
    geojson_path = settings.processed_dir / f"{args.dataset_version}_segments.geojson"
    geojson_path.write_text(json.dumps(geojson, indent=2), encoding="utf-8")

    print(
        f"Built dataset {args.dataset_version}: {manifest['row_count']} rows, "
        f"{graph.number_of_nodes()} nodes, {graph.number_of_edges()} edges"
    )


if __name__ == "__main__":
    main()
