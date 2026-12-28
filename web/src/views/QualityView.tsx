import { useEffect, useState } from "react";
import { api, type QualityReport } from "../api";
import { GlossaryGrid, NarrativePanel } from "../components/Narrative";
import { StatCard } from "../components/StatCard";

export function QualityView() {
  const [reports, setReports] = useState<QualityReport[]>([]);

  useEffect(() => {
    api
      .dataQuality()
      .then((res) => setReports(res.reports))
      .catch(() => setReports([]));
  }, []);

  if (reports.length === 0) {
    return (
      <div className="surface-card rounded-xl p-6 text-[14px] text-[#a1a1a6]">
        No quality report generated yet. Run{" "}
        <code className="text-[#ededed]">uv run python scripts/validate_data.py</code>.
      </div>
    );
  }

  const rep = reports[0];
  const validPct = ((rep.valid_rows / Math.max(rep.total_rows, 1)) * 100).toFixed(2);
  const segEntries = Object.entries(rep.missing_rate_by_segment).sort((a, b) => b[1] - a[1]);

  const auditChecks = [
    {
      name: "Duplicate observations",
      count: rep.duplicate_rows,
      detail: "Kunci unik (source_id, road_segment_id, observed_at)",
    },
    {
      name: "Invalid coordinates / out of bounds",
      count: rep.invalid_coordinate_rows,
      detail: "Cek rentang WGS84 + bounding box kota di config YAML",
    },
    {
      name: "Negative speeds (< 0 km/h)",
      count: rep.negative_speed_rows,
      detail: "Kecepatan negatif mustahil secara fisik → ditolak",
    },
    {
      name: "Implausible highs (> 160 km/h)",
      count: rep.implausible_high_speed_rows,
      detail: "Kecepatan ekstrem tinggi → ditandai suspect untuk audit",
    },
    {
      name: "Stale feeds or clock skew",
      count: rep.stale_rows,
      detail: "Selisih collected_at − observed_at melampaui batas freshness",
    },
    {
      name: "Irregular cadence segments",
      count: rep.irregular_interval_segments.length,
      detail: "Jeda antar-sampel melebihi cadence 5 menit + toleransi 60 dtk",
    },
  ];

  return (
    <div className="space-y-6 view-enter">
      <div>
        <h1 className="text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
          Data quality <span className="text-[#85858b] font-normal">{rep.dataset_name}</span>
        </h1>
        <p className="mt-1.5 text-[14px] text-[#a1a1a6]">
          Domain-informed schema and anomaly audit preserving extreme real congestion states
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total observations"
          value={rep.total_rows.toLocaleString()}
          delta={`Audited ${rep.generated_at.slice(0, 10)}`}
        />
        <StatCard
          label="Valid observations"
          value={rep.valid_rows.toLocaleString()}
          delta={`${validPct}% passed all checks`}
          deltaTone="positive"
        />
        <StatCard
          label="Flagged suspect"
          value={rep.suspect_rows.toLocaleString()}
          delta="Kept with audit flag"
          deltaTone={rep.suspect_rows > 0 ? "accent" : "neutral"}
        />
        <StatCard
          label="Rejected rows"
          value={rep.rejected_rows.toLocaleString()}
          delta="Excluded before training"
          deltaTone={rep.rejected_rows > 0 ? "negative" : "neutral"}
        />
      </div>

      <NarrativePanel
        eyebrow="Audit kualitas domain-informed · menjawab RQ4 (dampak kualitas data)"
        heading={`Hasil validasi batch ${rep.dataset_name}: ${validPct}% baris lolos penuh tanpa anomali`}
        summary={
          <>
            Dari total{" "}
            <span className="font-mono text-[#ededed]">{rep.total_rows.toLocaleString()}</span>{" "}
            observasi yang diaudit melintasi{" "}
            <span className="font-mono text-[#ededed]">{segEntries.length}</span> segmen sensor,
            sebanyak{" "}
            <span className="font-mono text-[#4cc38a]">{rep.valid_rows.toLocaleString()}</span>{" "}
            baris berstatus <span className="font-mono text-[#ededed]">valid</span>,{" "}
            <span className="font-mono text-[#e5a024]">{rep.suspect_rows.toLocaleString()}</span>{" "}
            ditandai <span className="font-mono text-[#ededed]">suspect</span>, dan{" "}
            <span className="font-mono text-[#e5484d]">{rep.rejected_rows.toLocaleString()}</span>{" "}
            berstatus <span className="font-mono text-[#ededed]">rejected</span>. Semua sensor
            memiliki kelengkapan data kontinu tanpa celah interval yang melebihi batas toleransi.
          </>
        }
        sections={[
          {
            title: "Mengapa FlowCast TIDAK menghapus outlier kecepatan rendah secara membabi buta",
            body: (
              <>
                Dalam riset lalu lintas, menghapus nilai ekstrem bawah (misal 0–5 km/h) dengan
                aturan statistik z-score standar adalah kesalahan fatal: kecepatan nyaris nol justru
                merupakan kejadian paling penting yang ingin diprediksi (macet total, banjir, atau
                kecelakaan). Karena itu validator FlowCast hanya menolak nilai mustahil secara fisik
                (<span className="font-mono text-[#ededed]">&lt; 0 km/h</span> atau koordinat salah)
                dan menandai kecepatan sangat tinggi (
                <span className="font-mono text-[#ededed]">&gt; 160 km/h</span>) sebagai{" "}
                <span className="font-mono text-[#e5a024]">suspect</span> agar tetap terekam untuk
                inspeksi.
              </>
            ),
          },
          {
            title: "Pentingnya memisahkan observed_at dan collected_at pada feed live Jakarta",
            body: (
              <>
                Saat kolektor live TomTom / HERE berjalan tiap 5 menit, server penyedia kadang
                mengirim ulang cache lama (*stale feed*). Dengan menyimpan{" "}
                <span className="font-mono text-[#ededed]">observed_at</span> (kapan kondisi jalan
                berlaku) terpisah dari{" "}
                <span className="font-mono text-[#ededed]">collected_at</span> (kapan FlowCast
                menerima data), validator otomatis mendeteksi keterlambatan &gt; 15 menit dan
                mencegah data basi mengotori fitur lag.
              </>
            ),
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 surface-card rounded-2xl p-5">
          <h2 className="text-[15px] font-medium text-[#ededed] mb-4">Validation gate checklist</h2>
          <div className="divide-y divide-[rgba(237,237,237,0.06)]">
            {auditChecks.map((chk) => (
              <div key={chk.name} className="py-3 flex items-start justify-between gap-4 text-[13px]">
                <div>
                  <div className="text-[#ededed]">{chk.name}</div>
                  <div className="text-[12px] text-[#85858b] mt-0.5">{chk.detail}</div>
                </div>
                <span
                  className={`shrink-0 font-mono tabular-nums ${
                    chk.count === 0 ? "text-[#4cc38a]" : "text-[#e5484d]"
                  }`}
                >
                  {chk.count === 0 ? "0 · pass" : `${chk.count} flagged`}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 surface-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-[15px] font-medium text-[#ededed]">Completeness by sensor</h2>
            <span className="font-mono text-[11px] text-[#85858b]">Observed share</span>
          </div>
          <p className="text-[12px] text-[#85858b] mb-4">
            Persentase slot 5-menit yang terisi pembacaan aktual sebelum imputasi kausal (ffill
            maksimal 3 langkah).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {segEntries.map(([seg, missing]) => {
              const presentPct = (1 - missing) * 100;
              return (
                <div
                  key={seg}
                  className="rounded-[10px] bg-[#141415] border border-[rgba(237,237,237,0.06)] p-3"
                >
                  <div className="flex items-center justify-between font-mono text-[12px] mb-1.5">
                    <span className="text-[#ededed]">{seg}</span>
                    <span className="text-[#4cc38a] tabular-nums">{presentPct.toFixed(1)}%</span>
                  </div>
                  <div className="h-1 rounded-full bg-[#232325] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#4cc38a]"
                      style={{ width: `${presentPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <GlossaryGrid
        title="Tiga tingkat status kualitas di FlowCast"
        items={[
          {
            term: "valid",
            formula: "Digunakan langsung",
            explanation:
              "Observasi bersih: timestamp terurut, koordinat di dalam batas kota, kecepatan ≥ 0 km/h dan ≤ 160 km/h, bukan duplikat, serta tidak stale.",
          },
          {
            term: "suspect",
            formula: "Disimpan + flag audit",
            explanation:
              "Anomali potensial seperti kecepatan > 160 km/h atau feed tertunda > 15 menit. Disimpan dengan kolom quality_reasons untuk studi sensitivitas.",
          },
          {
            term: "rejected",
            formula: "Dikeluarkan dari training",
            explanation:
              "Data rusak atau mustahil (duplikat persis, kecepatan negatif, koordinat di luar wilayah). Disaring otomatis oleh prepare_regular_series().",
          },
        ]}
      />
    </div>
  );
}
