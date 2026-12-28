import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { ArchitectureDiagram } from "./components/ArchitectureDiagram";
import { ForecastCompareChart } from "./components/ForecastCompareChart";
import { HorizonBenchmarkChart } from "./components/HorizonBenchmarkChart";
import { StatCard } from "./components/StatCard";
import { REPORT_COPY } from "./content/narratives";
import rawBundle from "./data/benchmarkData.json";
import {
  MODEL_META,
  type ComparisonEntry,
  type StaticBenchmarkBundle,
} from "./types";

const DATA = rawBundle as StaticBenchmarkBundle;

const NAV_SECTIONS = [
  { id: "ringkasan", label: "Ringkasan" },
  { id: "benchmark", label: "Benchmark" },
  { id: "prediksi", label: "Bedah prediksi" },
  { id: "metodologi", label: "Metodologi" },
];

export function App() {
  const [metric, setMetric] = useState<"mae" | "rmse" | "wape">("mae");
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [segmentId, setSegmentId] = useState<string>(DATA.segments[0]?.id ?? "pems_400001");
  const [horizon, setHorizon] = useState<number>(12);
  const [visibleSeries, setVisibleSeries] = useState({
    framework: true,
    custom: true,
    hybrid_fusion: true,
    hybrid_residual: false,
    band: "framework" as "none" | "custom" | "framework",
  });

  const ranked = [...DATA.runs].sort(
    (a, b) => (a.overall_metrics?.[metric] ?? 1e9) - (b.overall_metrics?.[metric] ?? 1e9)
  );
  const maxP95 = Math.max(...DATA.runs.map((r) => r.operational.infer_p95_ms), 1);

  const compVsFw = new Map<string, ComparisonEntry>();
  for (const c of DATA.comparisons.vs_framework ?? []) {
    compVsFw.set(c.candidate_id, c);
  }

  const hybridFusion = DATA.runs.find((r) => r.role_key === "hybrid_fusion");
  const customRun = DATA.runs.find((r) => r.role_key === "custom");
  const frameworkRun = DATA.runs.find((r) => r.role_key === "framework");

  const activeForecastPts = DATA.forecast_series?.[segmentId]?.[String(horizon)] ?? [];

  return (
    <div className="min-h-screen bg-[#141415] text-[#ededed]">
      {/* Quiet sticky editorial header */}
      <header className="sticky top-0 z-30 h-14 bg-[#141415]/95 backdrop-blur-sm border-b border-[rgba(237,237,237,0.08)]">
        <div className="max-w-[1160px] mx-auto h-full px-6 flex items-center justify-between gap-6">
          <a href="#ringkasan" className="focus-ring inline-flex items-center gap-2.5 rounded-md">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M3 14.5L7.5 10L11 12.5L17 5.5"
                stroke="#e5a024"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="17" cy="5.5" r="2" fill="#ededed" />
              <circle cx="3" cy="14.5" r="1.75" fill="#85858b" />
            </svg>
            <span className="text-[16px] leading-none font-medium tracking-[-0.01em] text-[#ededed]">
              FlowCast
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_SECTIONS.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="focus-ring px-3 py-1.5 rounded-lg text-[13px] text-[#a1a1a6] hover:text-[#ededed] hover:bg-[#19191b] transition-colors duration-150"
              >
                {sec.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline font-mono text-[12px] text-[#85858b] tabular-nums">
              {DATA.dataset.total_observations.toLocaleString()} obs · 4 horizon
            </span>
            <a
              href="https://github.com/DKhrisadi/flowcast"
              target="_blank"
              rel="noreferrer"
              className="focus-ring inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.1)] text-[12px] text-[#ededed] hover:bg-[#232325] transition-colors duration-150"
            >
              <span>GitHub</span>
              <ExternalLink size={12} strokeWidth={1.5} className="text-[#85858b]" />
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-[1160px] mx-auto px-6 py-12 space-y-20 page-enter">
        {/* SECTION 1: RINGKASAN & ARSITEKTUR */}
        <section id="ringkasan" className="space-y-8">
          <div className="max-w-[760px] space-y-3">
            <div className="font-mono text-[12px] text-[#e5a024]">{REPORT_COPY.hero.eyebrow}</div>
            <h1 className="text-[36px] sm:text-[44px] leading-[1.08] font-medium tracking-[-0.025em] text-[#ededed]">
              {REPORT_COPY.hero.title}
            </h1>
            <p className="text-[16px] leading-[1.65] text-[#a1a1a6]">{REPORT_COPY.hero.subtitle}</p>
          </div>

          {/* 4 Verdict stat cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Error terendah (MAE)"
              value={`${(hybridFusion?.overall_metrics.mae ?? 0).toFixed(3)} km/h`}
              delta="Hybrid Fusion · -34,3% vs Framework"
              deltaTone="accent"
            />
            <StatCard
              label="Model tunggal terbaik"
              value={`${(customRun?.overall_metrics.mae ?? 0).toFixed(3)} km/h`}
              delta="Custom LightGBM · 4,1× lebih cepat"
              deltaTone="positive"
            />
            <StatCard
              label="Cakupan interval 80%"
              value={`${((frameworkRun?.overall_metrics.coverage_80 ?? 0) * 100).toFixed(1)}%`}
              delta="Framework AutoTheta · paling aman"
            />
            <StatCard
              label="Data uji berpasangan"
              value={DATA.dataset.total_observations.toLocaleString()}
              delta={`${DATA.dataset.n_sensors} sensor · interval 5 menit`}
            />
          </div>

          {/* 3-pillar architecture visual */}
          <ArchitectureDiagram />

          {/* Fixed editorial verdict narrative */}
          <article className="surface-card rounded-2xl p-6 sm:p-7 border-l-2 border-l-[#e5a024]">
            <h2 className="text-[19px] font-medium text-[#ededed] mb-4">
              {REPORT_COPY.verdict.heading}
            </h2>
            <div className="space-y-3.5 text-[14.5px] leading-[1.7] text-[#c2c2c7] max-w-[78ch]">
              {REPORT_COPY.verdict.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </article>
        </section>

        {/* SECTION 2: BENCHMARK & PERBANDINGAN */}
        <section id="benchmark" className="space-y-6">
          <div className="flex flex-wrap lg:flex-nowrap items-end justify-between gap-4">
            <div className="max-w-[70ch] space-y-2">
              <div className="font-mono text-[12px] text-[#85858b]">02 · Hasil Benchmark</div>
              <h2 className="text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
                {REPORT_COPY.benchmarkSection.title}
              </h2>
              <p className="text-[14.5px] leading-[1.65] text-[#a1a1a6]">
                {REPORT_COPY.benchmarkSection.intro}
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

          {/* Asymmetric 2/3 horizon curve + 1/3 latency ranking */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 surface-card rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-[15px] font-medium text-[#ededed]">
                      Degradasi kesalahan dari horizon 15 menit ke 120 menit
                    </h3>
                    <p className="text-[12px] text-[#85858b] mt-0.5">
                      Garis solid = 3 pendekatan utama · garis putus-putus = baseline referensi
                    </p>
                  </div>
                  {selectedRole && (
                    <button
                      type="button"
                      onClick={() => setSelectedRole(null)}
                      className="focus-ring text-[12px] text-[#a1a1a6] hover:text-[#ededed] px-2.5 py-1 rounded-md bg-[#232325]"
                    >
                      Tampilkan semua
                    </button>
                  )}
                </div>

                <HorizonBenchmarkChart
                  runs={DATA.runs}
                  metric={metric}
                  selectedKey={selectedRole}
                  onSelectKey={setSelectedRole}
                />
              </div>

              <p className="mt-4 pt-4 border-t border-[rgba(237,237,237,0.07)] text-[13.5px] leading-[1.65] text-[#a1a1a6]">
                {REPORT_COPY.benchmarkSection.horizonNarrative}
              </p>
            </div>

            <div className="lg:col-span-4 surface-card rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-[15px] font-medium text-[#ededed]">Kecepatan prediksi (p95)</h3>
                  <span className="font-mono text-[11px] text-[#85858b]">ms / origin</span>
                </div>
                <p className="text-[12px] text-[#85858b] mb-4">
                  Makin pendek batang, makin cepat model menjawab
                </p>

                <div className="space-y-3.5">
                  {ranked.map((r) => {
                    const meta = MODEL_META[r.role_key];
                    const pct = Math.max(4, (r.operational.infer_p95_ms / maxP95) * 100);
                    return (
                      <div key={r.role_key}>
                        <div className="flex items-center justify-between text-[13px] mb-1.5">
                          <span className="text-[#c2c2c7]">{meta.shortLabel}</span>
                          <span className="font-mono text-[12px] text-[#ededed] tabular-nums">
                            {r.operational.infer_p95_ms.toFixed(1)} ms
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#232325] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, backgroundColor: meta.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <p className="mt-5 pt-4 border-t border-[rgba(237,237,237,0.07)] text-[13px] leading-[1.6] text-[#a1a1a6]">
                {REPORT_COPY.benchmarkSection.costNarrative}
              </p>
            </div>
          </div>

          {/* Full benchmark table */}
          <div className="surface-card rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[rgba(237,237,237,0.08)] space-y-1">
              <h3 className="text-[15px] font-medium text-[#ededed]">
                Tabel perbandingan lengkap seluruh model
              </h3>
              <p className="text-[13px] leading-[1.55] text-[#85858b] max-w-[85ch]">
                {REPORT_COPY.benchmarkSection.tableGuide}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[rgba(237,237,237,0.08)] text-[12px] text-[#85858b]">
                    <th className="py-3 pl-5 pr-3 font-normal">Model</th>
                    <th className="py-3 px-3 font-normal">Pendekatan</th>
                    <th className="py-3 px-3 font-normal text-right">MAE (km/h)</th>
                    <th className="py-3 px-3 font-normal text-right">RMSE (km/h)</th>
                    <th className="py-3 px-3 font-normal text-right">WAPE</th>
                    <th className="py-3 px-3 font-normal text-right">Interval 80%</th>
                    <th className="py-3 px-3 font-normal text-right">Latih (dtk)</th>
                    <th className="py-3 pl-3 pr-5 font-normal text-right">vs Framework</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(237,237,237,0.06)] text-[13px]">
                  {ranked.map((r) => {
                    const meta = MODEL_META[r.role_key];
                    const comp = compVsFw.get(r.experiment_id);
                    const dmP = comp?.diebold_mariano?.p_value;
                    const diff = comp?.bootstrap_mae_diff_cand_minus_base?.mean_mae_diff;
                    const cov = r.overall_metrics.coverage_80;
                    const isSelected = selectedRole === r.role_key;

                    return (
                      <tr
                        key={r.role_key}
                        onClick={() => setSelectedRole(isSelected ? null : r.role_key)}
                        className={`cursor-pointer transition-colors duration-150 ${
                          isSelected ? "bg-[#232325]" : "hover:bg-[#1e1e21]"
                        }`}
                      >
                        <td className="py-3.5 pl-5 pr-3">
                          <span className="inline-flex items-center gap-2.5">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: meta.color }}
                            />
                            <span className="text-[#ededed] font-medium">{meta.label}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-[#a1a1a6]">{meta.category}</td>
                        <td className="py-3.5 px-3 text-right font-mono text-[#ededed] tabular-nums">
                          {r.overall_metrics.mae.toFixed(3)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-[#a1a1a6] tabular-nums">
                          {r.overall_metrics.rmse.toFixed(3)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-[#a1a1a6] tabular-nums">
                          {(r.overall_metrics.wape * 100).toFixed(2)}%
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-[#a1a1a6] tabular-nums">
                          {cov !== undefined ? `${(cov * 100).toFixed(1)}%` : "—"}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-[#a1a1a6] tabular-nums">
                          {r.operational.train_duration_seconds.toFixed(2)}
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right font-mono tabular-nums">
                          {r.role_key === "framework" ? (
                            <span className="text-[#85858b]">Acuan</span>
                          ) : diff !== undefined && dmP !== undefined ? (
                            <span className={diff < 0 ? "text-[#4cc38a]" : "text-[#e5484d]"}>
                              {diff > 0 ? "+" : ""}
                              {diff.toFixed(2)} ({dmP < 0.001 ? "p<0.001" : `p=${dmP.toFixed(3)}`})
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
        </section>

        {/* SECTION 3: BEDAH PREDIKSI NYATA */}
        <section id="prediksi" className="space-y-6">
          <div className="max-w-[74ch] space-y-2">
            <div className="font-mono text-[12px] text-[#85858b]">
              03 · Perbandingan Prediksi Langsung
            </div>
            <h2 className="text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
              {REPORT_COPY.forecastSection.title}
            </h2>
            <p className="text-[14.5px] leading-[1.65] text-[#a1a1a6]">
              {REPORT_COPY.forecastSection.intro}
            </p>
          </div>

          <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
            {/* Controls bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[rgba(237,237,237,0.08)]">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Pilih ruas sensor"
                  value={segmentId}
                  onChange={(e) => setSegmentId(e.target.value)}
                  className="focus-ring h-9 px-3 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed]"
                >
                  {DATA.segments.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id} — {s.name}
                    </option>
                  ))}
                </select>

                <div className="inline-flex p-1 rounded-[10px] bg-[#141415] border border-[rgba(237,237,237,0.08)]">
                  {[3, 6, 12, 24].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHorizon(h)}
                      className={`focus-ring h-7 px-2.5 rounded-[6px] font-mono text-[12px] transition-colors duration-150 ${
                        horizon === h
                          ? "bg-[#e5a024] text-[#141415] font-medium"
                          : "text-[#85858b] hover:text-[#ededed]"
                      }`}
                    >
                      +{h * 5}m
                    </button>
                  ))}
                </div>
              </div>

              {/* Layer toggles */}
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                {(
                  [
                    ["framework", "Framework", "#5ea3c9"],
                    ["custom", "Custom", "#ededed"],
                    ["hybrid_fusion", "Hybrid Fusion", "#e5a024"],
                    ["hybrid_residual", "Hybrid Residual", "#d47276"],
                  ] as const
                ).map(([key, label, color]) => {
                  const on = visibleSeries[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }))}
                      className={`focus-ring inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border transition-colors duration-150 ${
                        on
                          ? "bg-[#232325] border-[rgba(237,237,237,0.14)] text-[#ededed]"
                          : "bg-transparent border-[rgba(237,237,237,0.06)] text-[#85858b]"
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: on ? color : "#525258" }}
                      />
                      <span>{label}</span>
                    </button>
                  );
                })}

                <select
                  aria-label="Pilih pita ketidakpastian 80 persen"
                  value={visibleSeries.band}
                  onChange={(e) =>
                    setVisibleSeries((prev) => ({
                      ...prev,
                      band: e.target.value as "none" | "custom" | "framework",
                    }))
                  }
                  className="focus-ring h-8 px-2.5 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.1)] text-[12px] text-[#a1a1a6]"
                >
                  <option value="framework">Pita 80%: Framework</option>
                  <option value="custom">Pita 80%: Custom</option>
                  <option value="none">Tanpa pita</option>
                </select>
              </div>
            </div>

            <ForecastCompareChart points={activeForecastPts} visible={visibleSeries} />

            {/* Fixed analysis narrative below chart */}
            <div className="pt-4 border-t border-[rgba(237,237,237,0.07)] grid grid-cols-1 md:grid-cols-2 gap-6 text-[13.5px] leading-[1.68] text-[#a1a1a6]">
              {REPORT_COPY.forecastSection.analysisParagraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: METODOLOGI & BATASAN */}
        <section id="metodologi" className="space-y-6">
          <div className="max-w-[74ch] space-y-2">
            <div className="font-mono text-[12px] text-[#85858b]">04 · Metodologi & Batasan</div>
            <h2 className="text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
              {REPORT_COPY.methodologySection.title}
            </h2>
            <p className="text-[14.5px] leading-[1.65] text-[#a1a1a6]">
              {REPORT_COPY.methodologySection.intro}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {REPORT_COPY.methodologySection.cards.map((card) => (
              <div key={card.title} className="surface-card rounded-2xl p-5 space-y-2.5">
                <h3 className="text-[15px] font-medium text-[#ededed]">{card.title}</h3>
                <p className="text-[13.5px] leading-[1.68] text-[#a1a1a6]">{card.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[rgba(237,237,237,0.08)] mt-12">
        <div className="max-w-[1160px] mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-[12px] text-[#85858b]">
          <div className="font-mono">
            FlowCast · MIT License · Dataset {DATA.dataset.version} (DOI {DATA.dataset.source_doi})
          </div>
          <div className="font-mono">
            Reproducible static build · Commit {DATA.git_commit ?? "main"}
          </div>
        </div>
      </footer>
    </div>
  );
}
