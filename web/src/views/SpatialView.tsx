import { useEffect, useState } from "react";
import { api, type SpatialGraphResponse } from "../api";
import { CorridorMap, type MapMarkerPoint } from "../components/CorridorMap";
import { ChartNote, GlossaryGrid, NarrativePanel } from "../components/Narrative";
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
  const slowest = [...graph.nodes].sort((a, b) => a.mean_speed_kmh - b.mean_speed_kmh)[0];
  const fastest = [...graph.nodes].sort((a, b) => b.mean_speed_kmh - a.mean_speed_kmh)[0];
  const activeNodeObj = selectedNode ? nodeMap.get(selectedNode) : null;
  const activeLinks = selectedNode
    ? graph.edges.filter((e) => e.source_segment_id === selectedNode)
    : [];

  return (
    <div className="space-y-6 view-enter">
      <div>
        <h1 className="text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
          Spatial graph <span className="text-[#85858b] font-normal">{graph.dataset_version}</span>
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

      <NarrativePanel
        eyebrow="Analisis struktur spasial · menjawab RQ3 (pengaruh informasi spasial)"
        heading="Bagaimana relasi antarsegmen jalan direpresentasikan dalam graf FlowCast"
        summary={
          <>
            Lalu lintas bukan deret waktu terisolasi: perlambatan di ruas hilir merambat ke ruas
            hulu dalam hitungan menit. Graf ini memetakan{" "}
            <span className="font-mono text-[#ededed]">{graph.nodes.length}</span> simpul sensor
            yang dihubungkan oleh{" "}
            <span className="font-mono text-[#e5a024]">{graph.edges.length}</span> sisi berarah (
            <span className="font-mono text-[#ededed]">k = 3</span> tetangga terdekat dengan jarak
            rata-rata <span className="font-mono text-[#ededed]">{(avgDist / 1000).toFixed(2)} km</span>
            ). Ruas dengan kecepatan rata-rata paling padat adalah{" "}
            <span className="font-mono text-[#e5484d]">{slowest.road_segment_id}</span> (
            {slowest.road_name}, rata-rata{" "}
            <span className="font-mono text-[#ededed]">{slowest.mean_speed_kmh.toFixed(1)} km/h</span>
            ), sedangkan ruas paling lancar adalah{" "}
            <span className="font-mono text-[#4cc38a]">{fastest.road_segment_id}</span> (
            {fastest.road_name}, rata-rata{" "}
            <span className="font-mono text-[#ededed]">{fastest.mean_speed_kmh.toFixed(1)} km/h</span>
            ).
          </>
        }
        sections={[
          {
            title: "1. Pemanfaatan graf di fitur kausal custom (Group C) tanpa leakage",
            body: (
              <>
                Pada <span className="font-mono text-[#ededed]">CausalFeatureBuilder</span>, sisi
                graf digunakan untuk menghitung fitur{" "}
                <span className="font-mono text-[#ededed]">neighbor_mean_origin</span>: rata-rata
                kecepatan seluruh tetangga terhubung pada tepat waktu origin (
                <span className="font-mono text-[#ededed]">t ≤ origin</span>). Fitur ini hanya
                memakai pembacaan masa lalu/saat ini — dibuktikan oleh{" "}
                <span className="font-mono text-[#ededed]">test_leakage_checklist.py</span> bahwa
                mengubah kecepatan tetangga di masa depan tidak mengubah satu bit pun nilai fitur di
                origin.
              </>
            ),
          },
          {
            title: "2. Jembatan otomatis ke model Spatio-Temporal GNN (LibCity / GPU)",
            body: (
              <>
                Struktur simpul dan sisi yang terlihat di peta ini dapat langsung diekspor oleh{" "}
                <span className="font-mono text-[#ededed]">LibCityExporter</span> ke format atomik{" "}
                <span className="font-mono text-[#ededed]">.geo</span> (koordinat),{" "}
                <span className="font-mono text-[#ededed]">.rel</span> (jarak antarsimpul dalam
                meter), dan <span className="font-mono text-[#ededed]">.dyna</span> (kecepatan
                5-menit) untuk melatih DCRNN, STGCN, atau Graph WaveNet di desktop GPU RTX 4060 Ti.
              </>
            ),
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 surface-card rounded-2xl p-5 flex flex-col">
          <h2 className="text-[15px] font-medium text-[#ededed] mb-3">Sensor topology map</h2>
          <CorridorMap
            points={points}
            edges={edges}
            unit="km/h"
            selectedId={selectedNode}
            onSelect={(id) => setSelectedNode((prev) => (prev === id ? null : id))}
            height={420}
          />
          <ChartNote title="Inspeksi simpul">
            {activeNodeObj ? (
              <>
                Simpul terpilih{" "}
                <span className="font-mono text-[#e5a024]">{activeNodeObj.road_segment_id}</span> (
                {activeNodeObj.road_name}) memiliki kecepatan rata-rata{" "}
                <span className="font-mono text-[#ededed]">
                  {activeNodeObj.mean_speed_kmh.toFixed(1)} km/h
                </span>{" "}
                dan terhubung langsung ke{" "}
                <span className="font-mono text-[#ededed]">{activeLinks.length}</span> tetangga
                terdekat (
                {activeLinks
                  .map((l) => `${l.target_segment_id} (${(l.distance_meters / 1000).toFixed(2)} km)`)
                  .join(", ")}
                ).
              </>
            ) : (
              <>
                Garis putus-putus menandakan sisi graf berarah antarsensor. Warna titik mencerminkan
                kecepatan rata-rata: hijau = arus cepat, amber = moderat, merah = koridor paling
                sering melambat. Klik salah satu titik untuk memfilter daftar sisi di kanan.
              </>
            )}
          </ChartNote>
        </div>

        <div className="lg:col-span-4 surface-card rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-[15px] font-medium text-[#ededed]">Directed links</h2>
            <span className="font-mono text-[11px] text-[#85858b]">Distance</span>
          </div>
          <p className="text-[12px] text-[#85858b] mb-3">
            {selectedNode
              ? `Menampilkan sisi terkait ${selectedNode}. Klik titik ulang untuk tampilkan semua.`
              : "Daftar pasangan simpul sumber → tujuan dan jarak Haversine."}
          </p>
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

      <GlossaryGrid
        title="Konsep graf spasial & keterbatasan representasi"
        items={[
          {
            term: "Jarak Haversine",
            formula: "Great-circle (m)",
            explanation:
              "Jarak geodesik antarkoordinat WGS84 di permukaan bumi. Dipakai sebagai pendekatan awal saat peta konektivitas arah jalur tol penuh belum tersedia.",
          },
          {
            term: "Bobot Inverse-Distance",
            formula: "w = 1 / max(d, 1)",
            explanation:
              "Tetangga yang lebih dekat diberi bobot pengaruh lebih tinggi di matriks ketetanggaan (adjacency matrix) dibanding sensor yang lebih jauh.",
          },
          {
            term: "Catatan Konektivitas Nyata",
            formula: "Road topology",
            explanation:
              "Dua jalan berdekatan secara geografis bisa berlawanan arah (misal lajur Utara vs Selatan). Untuk fase lanjut di Jakarta, sisi graf idealnya memakai graf berarah jalan OSMnx.",
          },
        ]}
      />
    </div>
  );
}
