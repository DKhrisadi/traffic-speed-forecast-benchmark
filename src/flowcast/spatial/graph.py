"""Road-network spatial graph construction and GeoJSON export."""

import math
from typing import Any

import networkx as nx
import numpy as np
import pandas as pd


def haversine_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance in meters between two WGS84 coordinates."""
    r = 6_371_000.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlam = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlam / 2.0) ** 2
    return 2.0 * r * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


def build_road_graph(
    segments_df: pd.DataFrame,
    k_neighbors: int = 3,
    max_distance_meters: float = 10_000.0,
) -> nx.DiGraph:
    """Build a directed spatial proximity graph from road segment coordinates."""
    graph = nx.DiGraph()
    unique_segs = (
        segments_df[["road_segment_id", "latitude", "longitude"]]
        .dropna()
        .drop_duplicates(subset=["road_segment_id"])
        .reset_index(drop=True)
    )
    for row in unique_segs.itertuples(index=False):
        graph.add_node(
            str(row.road_segment_id),
            latitude=float(row.latitude),
            longitude=float(row.longitude),
        )

    nodes = list(graph.nodes(data=True))
    for i, (src_id, src_attr) in enumerate(nodes):
        candidates: list[tuple[str, float]] = []
        for j, (dst_id, dst_attr) in enumerate(nodes):
            if i == j:
                continue
            dist = haversine_meters(
                src_attr["latitude"],
                src_attr["longitude"],
                dst_attr["latitude"],
                dst_attr["longitude"],
            )
            if dist <= max_distance_meters:
                candidates.append((dst_id, dist))
        candidates.sort(key=lambda item: item[1])
        for dst_id, dist in candidates[:k_neighbors]:
            weight = 1.0 / max(dist, 1.0)
            graph.add_edge(src_id, dst_id, distance_meters=round(dist, 2), weight=weight)

    return graph


def graph_to_adjacency(
    graph: nx.DiGraph, segment_order: list[str] | None = None
) -> tuple[list[str], np.ndarray]:
    """Return ordered segment IDs and dense weight matrix."""
    order = segment_order or sorted(str(n) for n in graph.nodes())
    mat = nx.to_numpy_array(graph, nodelist=order, weight="weight", dtype=float)
    return order, mat


def graph_to_edges_df(graph: nx.DiGraph) -> pd.DataFrame:
    """Return graph edges as a DataFrame."""
    rows = [
        {
            "source_segment_id": str(u),
            "target_segment_id": str(v),
            "distance_meters": float(data.get("distance_meters", 0.0)),
            "weight": float(data.get("weight", 1.0)),
        }
        for u, v, data in graph.edges(data=True)
    ]
    return pd.DataFrame(rows)


def segments_to_geojson(segments_df: pd.DataFrame) -> dict[str, Any]:
    """Export road segment locations as a GeoJSON FeatureCollection."""
    features: list[dict[str, Any]] = []
    for row in segments_df.drop_duplicates(subset=["road_segment_id"]).itertuples(index=False):
        lat = getattr(row, "latitude", None)
        lon = getattr(row, "longitude", None)
        if lat is None or lon is None or pd.isna(lat) or pd.isna(lon):
            continue
        props: dict[str, Any] = {
            "road_segment_id": str(row.road_segment_id),
            "road_name": getattr(row, "road_name", None),
        }
        if hasattr(row, "speed_kmh") and not pd.isna(row.speed_kmh):
            props["speed_kmh"] = float(row.speed_kmh)
        if hasattr(row, "jam_factor_mean") and not pd.isna(row.jam_factor_mean):
            props["jam_factor_mean"] = float(row.jam_factor_mean)
        features.append(
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [float(lon), float(lat)]},
                "properties": props,
            }
        )
    return {"type": "FeatureCollection", "features": features}
