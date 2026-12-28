import { useState } from "react";
import {
  formatModelName,
  type BenchmarkRun,
  type StatisticalComparison,
} from "../api";
import { HorizonChart } from "../components/HorizonChart";
import { ChartNote, GlossaryGrid, NarrativePanel } from "../components/Narrative";
import { StatCard } from "../components/StatCard";

interface BenchmarkViewProps {
  runs: BenchmarkRun[];
  comparisons: StatisticalComparison[];
  datasetVersion: string;
}

export function BenchmarkView({ runs, comparisons, datasetVersion }: BenchmarkViewProps) {
  const [metric, setMetric] = useState<"mae" | "rmse" | "wape">("mae");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (runs.length === 0) {
    return (
      <div className="surface-card rounded-xl p-6 text-[14px] text-[#a1a1a6]">
        No benchmark experiments recorded yet. Run{" "}
        <code className="text-[#ededed]">uv run python scripts/run_benchmark_suite.py</code>.
      </div>
    );
  }

  const ranked = [...runs].sort(
    (a, b) => (a.overall_metrics?.[metric] ?? 1e9) - (b.overall_metrics?.[metric] ?? 1e9)
  );
  const leader = ranked[0];
  const persistence = runs.find((r) => r.model_family === "persistence");
  const histMean = runs.find((r) => r.model_family === "historical_mean");
  const lgbRun = runs.find((r) => r.model_family === "lightgbm_global");
  const sfRun = runs.find((r) => r.model_group === "framework");
  const resHybrid = runs.find((r) => r.model_family === "residual_correction");
  const seasonalNaive = runs.find((r) => r.model_family === "seasonal_naive");

  const bestCov = runs.reduce<BenchmarkRun | null>((best, r) => {
    const cov = r.overall_metrics?.coverage_80;
    if (cov === undefined) return best;
    if (!best || cov > (best.overall_metrics?.coverage_80 ?? -1)) return r;
    return best;
  }, null);

  const leaderMae = leader.overall_metrics?.mae ?? 0;
  const persMae = persistence?.overall_metrics?.mae ?? leaderMae;
  const maeDiff = leaderMae - persMae;
  const pctImprove = persMae > 0 ? ((persMae - leaderMae) / persMae) * 100 : 0;

  const compByCandidate = new Map<string, StatisticalComparison>();
  for (const c of comparisons) {
    compByCandidate.set(c.candidate_id, c);
  }

  const maxP95 = Math.max(...runs.map((r) => r.operational?.infer_p95_ms ?? 1), 1);

  const leaderH15 = leader.metrics_by_horizon?.["3"]?.mae;
  const leaderH120 = leader.metrics_by_horizon?.["24"]?.mae;
  const persH15 = persistence?.metrics_by_horizon?.["3"]?.mae;
  const persH120 = persistence?.metrics_by_horizon?.["24"]?.mae;

  return (
    <div className="space-y-6 view-enter">
      {/* Header + metric switcher */}
      <div className="flex flex-wrap lg:flex-nowrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
            Model benchmark{" "}
            <span className="text-[#85858b] font-normal">{datasetVersion}</span>
          </h1>
          <p className="mt-1.5 text-[14px] text-[#a1a1a6]">
            Groups A to D evaluated on identical chronological splits across 15m, 30m, 60m, and
            120m horizons
          </p>
        </div>

        <div className="shrink-0 inline-flex p-1 rounded-[10px] bg-[#19191b] border border-[rgba(237,237,237,0.08)]">
          {(["mae", "rmse", "wape"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMetric(m)}
              className={`focus-ring h-8 px-3.5 rounded-[7px] font-mono text-[12px] transition-colors duration-150 ${
                metric === m
                  ? "bg-[#27272a] text-[#ededed] font-medium"
                  : "text-[#85858b] hover:text-[#ededed]"
              }`}
            >
              {m.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Stat row — pure tabular numbers with comparison references */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Lowest overall MAE"
          value={`${leaderMae.toFixed(3)} km/h`}
          delta={`${maeDiff.toFixed(2)} km/h (-${pctImprove.toFixed(1)}%) vs persistence`}
          deltaTone="positive"
        />
        <StatCard
          label="Lowest overall RMSE"
          value={`${(leader.overall_metrics?.rmse ?? 0).toFixed(3)} km/h`}
          delta={`${formatModelName(leader.model_name)} · ${leader.model_group}`}
          deltaTone="accent"
        />
        <StatCard
          label="Best 80% coverage"
          value={
            bestCov?.overall_metrics?.coverage_80 !== undefined
              ? `${(bestCov.overall_metrics.coverage_80 * 100).toFixed(1)}%`
              : "—"
          }
          delta={bestCov ? formatModelName(bestCov.model_name) : "Point models only"}
        />
        <StatCard
          label="Fastest p95 inference"
          value={`${Math.min(...runs.map((r) => r.operational?.infer_p95_ms ?? 0)).toFixed(1)} ms`}
          delta={`Across ${runs.length} benchmarked models`}
        />
      </div>

      {/* Detailed Research Findings Narrative */}
      <NarrativePanel
        eyebrow="Ringkasan temuan riset · menjawab RQ1–RQ5 & Hipotesis H1–H5"
        heading="Apakah pendekatan framework, custom, atau hybrid paling unggul pada protokol evaluasi setara?"
        summary={
          <>
            Pada 48.384 observasi kecepatan 5-menit nyata (
            <span className="font-mono text-[#ededed]">{datasetVersion}</span>, 12 sensor × 14
            hari, pembagian kronologis ketat 70% latih / 15% validasi / 15% uji, 12 titik origin
            rolling di test set), pemenang akurasi titik adalah{" "}
            <span className="text-[#e5a024] font-medium">
              {formatModelName(leader.model_name)}
            </span>{" "}
            (Group {leader.model_group}) dengan MAE{" "}
            <span className="font-mono text-[#ededed]">{leaderMae.toFixed(3)} km/h</span> — lebih
            akurat{" "}
            <span className="font-mono text-[#4cc38a]">
              {Math.abs(maeDiff).toFixed(2)} km/h ({pctImprove.toFixed(1)}%)
            </span>{" "}
            dibanding baseline <span className="font-mono text-[#ededed]">Persistence</span>. Namun
            hasil ini juga membuktikan bahwa kompleksitas model tidak otomatis menang: tidak semua
            model hybrid unggul, dan baseline sederhana terbukti sangat kompetitif secara biaya
            komputasi.
          </>
        }
        sections={[
          {
            title: "1. Mengapa Hybrid Ensemble (3,44 km/h) dan LightGBM Global (3,58 km/h) memimpin",
            body: (
              <>
                <span className="text-[#ededed] font-medium">LightGBM global</span> (Group C, MAE{" "}
                <span className="font-mono text-[#ededed]">
                  {(lgbRun?.overall_metrics?.mae ?? 0).toFixed(3)} km/h
                </span>
                ) dilatih serentak lintas seluruh segmen memakai fitur kausal (lag kecepatan,
                trailing rolling mean/std, dan kalender siklikal jam/hari) sehingga mampu menangkap
                penurunan kecepatan jam sibuk secara nonlinear. Ketika digabung dalam{" "}
                <span className="text-[#ededed] font-medium">Hybrid ensemble</span> bersama{" "}
                <span className="font-mono text-[#ededed]">Historical mean</span> dan{" "}
                <span className="font-mono text-[#ededed]">Persistence</span> menggunakan bobot
                simplex yang dioptimasi ketat hanya di validation split, error turun lebih jauh ke{" "}
                <span className="font-mono text-[#e5a024]">{leaderMae.toFixed(3)} km/h</span> karena
                kesalahan acak antar-famili model saling meredam.
              </>
            ),
          },
          {
            title: "2. Kejutan Baseline Sederhana (konfirmasi Hipotesis H1)",
            body: (
              <>
                <span className="text-[#ededed] font-medium">Historical mean</span> (Group A) hanya
                menghitung rata-rata kecepatan tiap segmen berdasarkan jam dan hari kerja/akhir
                pekan di data latih, namun mencetak MAE{" "}
                <span className="font-mono text-[#ededed]">
                  {(histMean?.overall_metrics?.mae ?? 0).toFixed(3)} km/h
                </span>{" "}
                dengan waktu latih{" "}
                <span className="font-mono text-[#4cc38a]">
                  {(histMean?.operational?.train_duration_seconds ?? 0).toFixed(3)} dtk
                </span>{" "}
                dan latency p95{" "}
                <span className="font-mono text-[#4cc38a]">
                  {(histMean?.operational?.infer_p95_ms ?? 0).toFixed(1)} ms
                </span>
                . Ia bahkan mengalahkan model statistik framework{" "}
                <span className="font-mono text-[#ededed]">StatsForecast AutoTheta</span> (MAE{" "}
                <span className="font-mono text-[#ededed]">
                  {(sfRun?.overall_metrics?.mae ?? 0).toFixed(3)} km/h
                </span>
                ). Untuk skenario sumber daya terbatas, baseline ini memberi rasio akurasi/biaya
                tertinggi.
              </>
            ),
          },
          {
            title: "3. Trade-off ketidakpastian: AutoTheta paling terkalibrasi, Hybrid Residual overfit (H3)",
            body: (
              <>
                Meski error titik <span className="text-[#ededed]">StatsForecast AutoTheta</span>{" "}
                lebih tinggi, pita prediksi 80%-nya menangkap{" "}
                <span className="font-mono text-[#4cc38a]">
                  {((sfRun?.overall_metrics?.coverage_80 ?? 0) * 100).toFixed(1)}%
                </span>{" "}
                kejadian aktual (dibanding LightGBM{" "}
                <span className="font-mono text-[#ededed]">
                  {((lgbRun?.overall_metrics?.coverage_80 ?? 0) * 100).toFixed(1)}%
                </span>
                ), sangat berguna untuk sistem peringatan dini. Sebaliknya,{" "}
                <span className="text-[#ededed]">Hybrid residual</span> (MAE{" "}
                <span className="font-mono text-[#e5484d]">
                  {(resHybrid?.overall_metrics?.mae ?? 0).toFixed(3)} km/h
                </span>
                ) justru lebih buruk dari model dasarnya — membuktikan secara empiris bahwa korektor
                residual out-of-fold rentan overfit bila fold awal belum memuat pola akhir pekan
                penuh, sementara{" "}
                <span className="text-[#ededed]">Seasonal naive 24h</span> (
                <span className="font-mono text-[#e5484d]">
                  {(seasonalNaive?.overall_metrics?.mae ?? 0).toFixed(3)} km/h
                </span>
                ) meleset parah saat transisi hari kerja ke akhir pekan.
              </>
            ),
          },
          {
            title: "4. Catatan kejujuran geografis (PEMS-BAY ≠ validasi jalan Jakarta)",
            body: (
              <>
                Seluruh angka di halaman ini menggunakan dataset sensor loop 5-menit nyata{" "}
                <span className="font-mono text-[#ededed]">PEMS-BAY</span> (Bay Area, California,
                Zenodo <span className="font-mono text-[#ededed]">10.5281/zenodo.5146275</span>)
                sesuai Blueprint Section 4.1 untuk memverifikasi integritas kode, metrik, dan
                anti-leakage. Angka ini <span className="text-[#ededed]">tidak boleh diklaim</span>{" "}
                sebagai akurasi jalan Jakarta sampai data live 5-menit Jakarta terakumulasi melalui{" "}
                <span className="font-mono text-[#ededed]">TomTomFlowAdapter</span>.
              </>
            ),
          },
        ]}
      />

      {/* Asymmetric row: wide horizon curve (2/3) + narrow latency ranking (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 surface-card rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[15px] font-medium text-[#ededed]">
                Error degradation by forecast horizon
              </h2>
              <p className="text-[12px] text-[#85858b] mt-0.5">
                Arahkan kursor ke sumbu horizon (15m–120m) untuk membandingkan angka persis; klik
                nama model untuk isolasi kurva
              </p>
            </div>
            {selectedId && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="focus-ring text-[12px] text-[#a1a1a6] hover:text-[#ededed] px-2.5 py-1 rounded-md bg-[#232325]"
              >
                Show all
              </button>
            )}
          </div>

          <HorizonChart
            runs={runs}
            metric={metric}
            selectedId={selectedId}
            onSelectRun={(id) => setSelectedId((prev) => (prev === id ? null : id))}
          />

          <ChartNote title="Cara membaca degradasi horizon">
            Sumbu X menunjukkan seberapa jauh ke depan model memprediksi (15, 30, 60, dan 120 menit).
            Perhatikan kontras tajamnya: di horizon pendek{" "}
            <span className="font-mono text-[#ededed]">15 menit</span>,{" "}
            <span className="text-[#ededed]">Persistence</span> masih cukup kompetitif (MAE{" "}
            <span className="font-mono text-[#ededed]">
              {persH15 !== undefined ? `${persH15.toFixed(2)} km/h` : "—"}
            </span>
            ) karena kecepatan jalan jarang berubah drastis dalam 15 menit. Namun di{" "}
            <span className="font-mono text-[#ededed]">120 menit</span>, error Persistence melonjak
            ke{" "}
            <span className="font-mono text-[#e5484d]">
              {persH120 !== undefined ? `${persH120.toFixed(2)} km/h` : "—"}
            </span>
            , sedangkan kurva amber{" "}
            <span className="text-[#e5a024]">{formatModelName(leader.model_name)}</span> bertahan
            jauh lebih datar dari{" "}
            <span className="font-mono text-[#ededed]">
              {leaderH15 !== undefined ? `${leaderH15.toFixed(2)}` : "—"}
            </span>{" "}
            ke{" "}
            <span className="font-mono text-[#ededed]">
              {leaderH120 !== undefined ? `${leaderH120.toFixed(2)} km/h` : "—"}
            </span>{" "}
            karena memanfaatkan pola jam dan fitur lag jangka menengah.
          </ChartNote>
        </div>

        <div className="lg:col-span-4 surface-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-[15px] font-medium text-[#ededed]">Inference cost (p95)</h2>
              <span className="font-mono text-[11px] text-[#85858b]">ms / origin</span>
            </div>
            <p className="text-[12px] text-[#85858b] mb-4">
              Waktu komputasi persentil ke-95 untuk memprediksi seluruh 12 sensor × 24 langkah pada
              satu titik origin.
            </p>
            <div className="flex flex-col gap-3.5">
              {ranked.map((r) => {
                const p95 = r.operational?.infer_p95_ms ?? 0;
                const pct = Math.max(4, (p95 / maxP95) * 100);
                const isLeader = r.experiment_id === leader.experiment_id;
                return (
                  <div key={r.experiment_id}>
                    <div className="flex items-center justify-between text-[13px] mb-1.5">
                      <span className={isLeader ? "text-[#ededed] font-medium" : "text-[#a1a1a6]"}>
                        {formatModelName(r.model_name)}
                      </span>
                      <span className="font-mono text-[12px] text-[#ededed] tabular-nums">
                        {p95.toFixed(1)} ms
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#232325] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isLeader ? "#e5a024" : "#68686e",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <ChartNote title="Makna biaya operasional">
            <span className="text-[#ededed]">StatsForecast AutoTheta</span> memakan latency terbesar
            ({(sfRun?.operational?.infer_p95_ms ?? 0).toFixed(0)} ms) karena melakukan refit state
            space seri per segmen di setiap origin.{" "}
            <span className="text-[#ededed]">LightGBM global</span> jauh lebih cepat (
            {(lgbRun?.operational?.infer_p95_ms ?? 0).toFixed(0)} ms) karena satu model memprediksi
            semua segmen dalam satu batch.
          </ChartNote>
        </div>
      </div>

      {/* Full comparison table with statistical significance */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[rgba(237,237,237,0.08)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-medium text-[#ededed]">
              Paired benchmark results vs persistence baseline
            </h2>
            <p className="text-[12px] text-[#85858b] mt-0.5">
              Klik baris mana pun untuk menyorot kurvanya di grafik atas. Warna hijau pada p-value
              menandakan selisih akurasi signifikan secara statistik (p &lt; 0,05).
            </p>
          </div>
          <span className="font-mono text-[12px] text-[#85858b]">
            576 paired test predictions · Newey-West HAC DM test
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[rgba(237,237,237,0.08)] text-[12px] text-[#85858b] font-normal">
                <th className="py-3 pl-5 pr-3 font-normal">Model</th>
                <th className="py-3 px-3 font-normal">Group</th>
                <th className="py-3 px-3 font-normal text-right">MAE (km/h)</th>
                <th className="py-3 px-3 font-normal text-right">RMSE (km/h)</th>
                <th className="py-3 px-3 font-normal text-right">WAPE</th>
                <th className="py-3 px-3 font-normal text-right">80% cov</th>
                <th className="py-3 px-3 font-normal text-right">Train (s)</th>
                <th className="py-3 pl-3 pr-5 font-normal text-right">DM p-value vs persist</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(237,237,237,0.06)] text-[13px]">
              {ranked.map((r, idx) => {
                const isSelected = selectedId === r.experiment_id;
                const comp = compByCandidate.get(r.experiment_id);
                const dmP = comp?.diebold_mariano?.p_value;
                const cov = r.overall_metrics?.coverage_80;
                return (
                  <tr
                    key={r.experiment_id}
                    onClick={() =>
                      setSelectedId((prev) => (prev === r.experiment_id ? null : r.experiment_id))
                    }
                    className={`cursor-pointer transition-colors duration-150 ${
                      isSelected ? "bg-[#232325]" : "hover:bg-[#1e1e21]"
                    }`}
                  >
                    <td className="py-3.5 pl-5 pr-3">
                      <span className="inline-flex items-center gap-2.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: idx === 0 ? "#e5a024" : "#525258" }}
                        />
                        <span className="text-[#ededed] font-medium">
                          {formatModelName(r.model_name)}
                        </span>
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-[#a1a1a6] capitalize">{r.model_group}</td>
                    <td className="py-3.5 px-3 text-right font-mono text-[#ededed] tabular-nums">
                      {(r.overall_metrics?.mae ?? 0).toFixed(3)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-[#a1a1a6] tabular-nums">
                      {(r.overall_metrics?.rmse ?? 0).toFixed(3)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-[#a1a1a6] tabular-nums">
                      {((r.overall_metrics?.wape ?? 0) * 100).toFixed(2)}%
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-[#a1a1a6] tabular-nums">
                      {cov !== undefined ? `${(cov * 100).toFixed(1)}%` : "—"}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-[#a1a1a6] tabular-nums">
                      {(r.operational?.train_duration_seconds ?? 0).toFixed(3)}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right font-mono tabular-nums">
                      {r.model_family === "persistence" ? (
                        <span className="text-[#85858b]">Reference</span>
                      ) : dmP !== undefined ? (
                        <span className={dmP < 0.05 ? "text-[#4cc38a]" : "text-[#85858b]"}>
                          {dmP < 0.001 ? "< 0.001" : dmP.toFixed(3)}
                        </span>
                      ) : (
                        <span className="text-[#85858b]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Comprehensive Metrics & Statistics Glossary */}
      <GlossaryGrid
        title="Panduan lengkap metrik evaluasi & uji statistik FlowCast"
        items={[
          {
            term: "MAE (Mean Absolute Error)",
            formula: "mean(|y - ŷ|)",
            explanation:
              "Rata-rata selisih absolut prediksi dalam satuan km/h. MAE 3,44 km/h berarti prediksi meleset rata-rata ±3,44 km/h dari kecepatan nyata. Semakin kecil semakin akurat.",
          },
          {
            term: "RMSE (Root Mean Squared Error)",
            formula: "√mean((y - ŷ)²)",
            explanation:
              "Menghukum error besar jauh lebih berat dibanding MAE. Bila RMSE jauh lebih besar dari MAE (misal 13 vs 5 km/h), artinya model sering meleset tajam saat kemacetan mendadak.",
          },
          {
            term: "WAPE (Weighted Abs. % Error)",
            formula: "Σ|y - ŷ| / Σ|y|",
            explanation:
              "Persentase error agregat yang aman terhadap kecepatan nol (0 km/h saat macet total), berbeda dengan MAPE klasik yang meledak menuju tak hingga saat y mendekati nol.",
          },
          {
            term: "80% Prediction Coverage",
            formula: "P(lo ≤ y ≤ hi)",
            explanation:
              "Persentase observasi aktual yang jatuh di dalam rentang prediksi kuantil p10–p90. Target kalibrasi idealnya mendekati 80% — terlalu rendah berarti model terlalu percaya diri.",
          },
          {
            term: "Diebold-Mariano (DM p-value)",
            formula: "HAC Newey-West",
            explanation:
              "Uji hipotesis berpasangan apakah selisih akurasi dua model pada origin & horizon yang identik nyata secara statistik (p < 0,05), memperhitungkan autokorelasi deret waktu.",
          },
          {
            term: "Grup A / B / C / D",
            formula: "Protokol Adil",
            explanation:
              "Group A = baseline wajib; Group B = library/framework siap pakai (StatsForecast, LibCity); Group C = pipeline kausal milik FlowCast (LightGBM/GRU); Group D = kombinasi hybrid.",
          },
        ]}
      />
    </div>
  );
}
