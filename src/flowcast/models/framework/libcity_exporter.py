"""LibCity atomic dataset exporter (`.geo`, `.rel`, `.dyna`, `config.json`) for GPU experiments."""

import json
from pathlib import Path
from typing import Any

import networkx as nx
import pandas as pd


class LibCityExporter:
    """Exports FlowCast spatio-temporal datasets into Bigscity-LibCity atomic format."""

    def export(
        self,
        observations_df: pd.DataFrame,
        graph: nx.DiGraph,
        output_dir: Path | str,
        dataset_name: str = "FLOWCAST_JKT",
        target_col: str = "speed_kmh",
    ) -> dict[str, Path]:
        out_dir = Path(output_dir) / dataset_name
        out_dir.mkdir(parents=True, exist_ok=True)

        segments = sorted(str(n) for n in graph.nodes())
        seg_to_int = {seg: idx for idx, seg in enumerate(segments)}

        geo_rows = [
            {
                "geo_id": seg_to_int[seg],
                "type": "Point",
                "coordinates": json.dumps(
                    [
                        float(graph.nodes[seg].get("longitude", 0.0)),
                        float(graph.nodes[seg].get("latitude", 0.0)),
                    ]
                ),
                "segment_id": seg,
            }
            for seg in segments
        ]
        geo_path = out_dir / f"{dataset_name}.geo"
        pd.DataFrame(geo_rows).to_csv(geo_path, index=False)

        rel_rows = [
            {
                "rel_id": rel_id,
                "type": "geo",
                "origin_id": seg_to_int[str(u)],
                "destination_id": seg_to_int[str(v)],
                "cost": float(data.get("distance_meters", 1.0)),
            }
            for rel_id, (u, v, data) in enumerate(graph.edges(data=True))
        ]
        rel_path = out_dir / f"{dataset_name}.rel"
        pd.DataFrame(rel_rows).to_csv(rel_path, index=False)

        work = observations_df.copy()
        work["observed_at"] = pd.to_datetime(work["observed_at"], utc=True)
        work = work.loc[work["road_segment_id"].isin(seg_to_int)].sort_values(
            ["observed_at", "road_segment_id"]
        )
        dyna_rows = [
            {
                "dyna_id": dyna_id,
                "type": "state",
                "time": pd.Timestamp(row.observed_at).strftime("%Y-%m-%dT%H:%M:%SZ"),
                "entity_id": seg_to_int[str(row.road_segment_id)],
                "traffic_speed": float(getattr(row, target_col)),
            }
            for dyna_id, row in enumerate(work.itertuples(index=False))
        ]
        dyna_path = out_dir / f"{dataset_name}.dyna"
        pd.DataFrame(dyna_rows).to_csv(dyna_path, index=False)

        cfg: dict[str, Any] = {
            "geo": {"including_types": ["Point"], "Point": {"segment_id": "other"}},
            "rel": {"including_types": ["geo"], "geo": {"cost": "num"}},
            "dyna": {
                "including_types": ["state"],
                "state": {"entity_id": "geo_id", "traffic_speed": "num"},
            },
            "info": {
                "data_col": ["traffic_speed"],
                "weight_col": "cost",
                "data_files": [dataset_name],
                "geo_file": dataset_name,
                "rel_file": dataset_name,
                "output_dim": 1,
                "time_intervals": 300,
                "init_weight_inf_or_zero": "inf",
                "set_weight_link_or_dist": "dist",
                "calculate_weight_adj": True,
                "weight_adj_epsilon": 0.1,
            },
        }
        cfg_path = out_dir / "config.json"
        cfg_path.write_text(json.dumps(cfg, indent=2), encoding="utf-8")
        return {"geo": geo_path, "rel": rel_path, "dyna": dyna_path, "config": cfg_path}
