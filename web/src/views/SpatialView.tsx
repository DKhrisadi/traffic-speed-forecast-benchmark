import { useEffect, useState } from "react";
import { api, type SpatialGraphResponse } from "../api";
import { CorridorMap, type MapMarkerPoint } from "../components/CorridorMap";
import { StatCard } from "../components/StatCard";

export function SpatialView() {
  const [graph, setGraph] = useState<SpatialGraphResponse | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  useEffect(() => {
    api.spatialGraph().then(setGraph).catch(() => setGraph(null));
  }, []);

  if (!graph || graph.nodes.length === 0) {
    return (
      <div className="surface-card rounded-xl p-6 text-[14px] text-[#a1a1a6]">
        No processed spatial graph available. Run{" "}
        <code className="text-[#ededed]">uv run python scripts/build_dataset.py</code>.
      </div>
    );
  }

  const nodeMap = new Map(graph.nodes.map((n) => [n.road_segment_id, n]));
  const points: MapMarkerPoint[] = graph.nodes.map((n) => ({
    id: n.road_segment_id,
    label: n.road_name,
    latitude: n.latitude,
    longitude: n.longitude,
    value: n.mean_speed_kmh,
    detail: `Latest ${n.latest_speed_kmh.toFixed(1)} km/h`,
  }));

  const edges = graph.edges
    .map((e) => {
      const a = nodeMap.get(e.source_segment_id);
      const b = nodeMap.get(e.target_segment_id);
      if (!a || !b) return null;
      return { fromLat: a.latitude, fromLon: a.longitude, toLat: b.latitude, toLon: b.longitude };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const avgDist =
    graph.edges.reduce((acc, e) => acc + e.distance_meters, 0) / Math.max(graph.edges.length, 1);

  return (
    <div className="space-y-6 view-enter">
      <div>
        <h1 className="text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
          Spatial graph{" "}
          <span className="text-[#85858b] font-normal">{graph.dataset_version}</span>
        </h1>
        <p className="mt-1.5 text-[14px] text-[#a1a1a6]">
          Directed k-nearest neighbor sensor topology used for causal spatial neighbor features and
          LibCity `.rel` export
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Graph nodes"
          value={String(graph.nodes.length)}
          delta="Active sensor vertices"
        />
        <StatCard
          label="Directed edges"
          value={String(graph.edges.length)}
          delta="k = 3 nearest corridors"
          deltaTone="accent"
        />
        <StatCard
          label="Mean link distance"
          value={`${(avgDist / 1000).toFixed(2)} km`}
          delta="Haversine inverse-distance weight"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 surface-card rounded-2xl p-5">
          <h2 className="text-[15px] font-medium text-[#ededed] mb-3">Sensor topology map</h2>
          <CorridorMap
            points={points}
            edges={edges}
            unit="km/h"
            selectedId={selectedNode}
            onSelect={(id) => setSelectedNode((prev) => (prev === id ? null : id))}
            height={420}
          />
        </div>

        <div className="lg:col-span-4 surface-card rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[15px] font-medium text-[#ededed]">Directed links</h2>
            <span className="font-mono text-[11px] text-[#85858b]">Distance</span>
          </div>
          <div className="overflow-y-auto max-h-[400px] divide-y divide-[rgba(237,237,237,0.06)] text-[12px] font-mono">
            {graph.edges
              .filter(
                (e) =>
                  !selectedNode ||
                  e.source_segment_id === selectedNode ||
                  e.target_segment_id === selectedNode
              )
              .slice(0, 24)
              .map((e, i) => (
                <div
                  key={`${e.source_segment_id}-${e.target_segment_id}-${i}`}
                  className="py-2 flex items-center justify-between"
                >
                  <span className="text-[#a1a1a6]">
                    {e.source_segment_id} → {e.target_segment_id}
                  </span>
                  <span className="text-[#ededed] tabular-nums">
                    {(e.distance_meters / 1000).toFixed(2)} km
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
