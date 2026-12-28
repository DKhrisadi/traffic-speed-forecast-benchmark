import { ArrowLeft, Check, Copy } from "lucide-react";
import { useState } from "react";
import { COPY, type Lang } from "../content/i18n";
import { MODEL_META, type ComparisonEntry, type StaticBenchmarkBundle } from "../types";
import { ForecastCompareChart } from "./ForecastCompareChart";
import { HorizonBenchmarkChart } from "./HorizonBenchmarkChart";
import { StatCard } from "./StatCard";

interface TechnicalModeProps {
  data: StaticBenchmarkBundle;
  lang: Lang;
  onBackToStory: () => void;
}

const REPRO_COMMANDS = `uv sync --extra dev
uv run python scripts/fetch_real_data.py
uv run python scripts/run_benchmark_suite.py
uv run python scripts/export_static_site_data.py
uv run pytest -q`;

export function TechnicalMode({ data, lang, onBackToStory }: TechnicalModeProps) {
  const [metric, setMetric] = useState<"mae" | "rmse" | "wape">("mae");
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [segmentId, setSegmentId] = useState<string>(data.segments[0]?.id ?? "pems_400001");
  const [horizon, setHorizon] = useState<number>(12);
  const [copied, setCopied] = useState(false);
  const [visibleSeries, setVisibleSeries] = useState({
    framework: true,
    custom: true,
    hybrid_fusion: true,
    hybrid_residual: false,
    band: "framework" as "none" | "custom" | "framework",
  });

  const copy = COPY[lang];
  const t = copy.tech;

  const ranked = [...data.runs].sort(
    (a, b) => (a.overall_metrics?.[metric] ?? 1e9) - (b.overall_metrics?.[metric] ?? 1e9)
  );
  const maxP95 = Math.max(...data.runs.map((r) => r.operational.infer_p95_ms), 1);

  const compVsFw = new Map<string, ComparisonEntry>();
  for (const c of data.comparisons.vs_framework ?? []) {
    compVsFw.set(c.candidate_id, c);
  }

  const hybridFusion = data.runs.find((r) => r.role_key === "hybrid_fusion");
  const customRun = data.runs.find((r) => r.role_key === "custom");
  const frameworkRun = data.runs.find((r) => r.role_key === "framework");
  const activeForecastPts = data.forecast_series?.[segmentId]?.[String(horizon)] ?? [];

  const handleCopyRepro = async () => {
    try {
      await navigator.clipboard.writeText(REPRO_COMMANDS);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="slide-enter max-w-[1120px] mx-auto px-5 sm:px-6 py-10 space-y-16">
      {/* Header & Top Metrics Row */}
      <section className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToStory}
            className="focus-ring inline-flex items-center gap-1.5 text-[13px] text-[#5e554a] hover:text-[#1f1b16] transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            <span>{copy.nav.backToStory}</span>
          </button>

          <div className="flex flex-wrap items-center gap-4 text-[12.5px] text-[#7b7266]">
            {(
              [
                ["#tech-arch", lang === "id" ? "Arsitektur" : "Architecture"],
                ["#tech-bench", "Benchmark"],
                ["#tech-forecast", lang === "id" ? "Prediksi" : "Forecasts"],
                ["#tech-protocol", lang === "id" ? "Protokol" : "Protocol"],
              ] as const
            ).map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="focus-ring hover:text-[#1f1b16] transition-colors duration-150"
              >
                {label}
              </a>
            ))}
          </div>
        </div>

        <div className="max-w-[760px] space-y-2.5">
          <h1 className="font-display text-[36px] sm:text-[46px] leading-[1.06] font-medium tracking-[-0.02em] text-[#1f1b16]">
            {t.title}
          </h1>
          <p className="text-[15.5px] leading-[1.68] text-[#5e554a]">{t.subtitle}</p>
        </div>

        {/* Open 4-column stat strip — zero boxed cards */}
        <div className="border-y border-[rgba(31,27,22,0.14)] py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-[rgba(31,27,22,0.12)]">
          <div className="lg:pr-6">
            <StatCard
              label={lang === "id" ? "Error terendah (MAE)" : "Lowest error (MAE)"}
              value={`${(hybridFusion?.overall_metrics.mae ?? 0).toFixed(3)} km/h`}
              delta={
                lang === "id"
                  ? "Hybrid Fusion · -34,3% vs Framework"
                  : "Hybrid Fusion · -34.3% vs Framework"
              }
              deltaTone="accent"
            />
          </div>
          <div className="lg:px-6">
            <StatCard
              label={lang === "id" ? "Model tunggal terbaik" : "Best single model"}
              value={`${(customRun?.overall_metrics.mae ?? 0).toFixed(3)} km/h`}
              delta={
                lang === "id"
                  ? "Custom LightGBM · 4,1× lebih cepat"
                  : "Custom LightGBM · 4.1× faster p95"
              }
              deltaTone="positive"
            />
          </div>
          <div className="lg:px-6">
            <StatCard
              label={lang === "id" ? "Cakupan interval 80%" : "80% interval coverage"}
              value={`${((frameworkRun?.overall_metrics.coverage_80 ?? 0) * 100).toFixed(1)}%`}
              delta={
                lang === "id"
                  ? "Framework AutoTheta · paling lebar"
                  : "Framework AutoTheta · widest margin"
              }
            />
          </div>
          <div className="lg:pl-6">
            <StatCard
              label={lang === "id" ? "Observasi uji real" : "Real sensor readings"}
              value={data.dataset.total_observations.toLocaleString("en-US")}
              delta={`${data.dataset.n_sensors} sensors · ${data.dataset.split.n_eval_rows ?? 576} test pairs`}
            />
          </div>
        </div>
      </section>

      {/* SECTION 01: REPOSITORY ARCHITECTURE & DATA INTEGRITY */}
      <section id="tech-arch" className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-[28px] leading-[1.15] font-medium tracking-[-0.015em] text-[#1f1b16]">
            {t.sections.architecture}
          </h2>
        </div>

        {/* Clean 2x2 editorial grid with hairlines — no dark rounded cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6 border-t border-[rgba(31,27,22,0.14)] pt-6">
          {t.repoLayers.map((layer) => (
            <div key={layer.stage} className="space-y-2 pb-5 border-b border-[rgba(31,27,22,0.09)]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-[#1f1b16]">{layer.stage}</h3>
                <code className="text-[11.5px] text-[#b84314]">{layer.module}</code>
              </div>
              <p className="text-[13.5px] leading-[1.68] text-[#5e554a]">{layer.summary}</p>
            </div>
          ))}
        </div>

        {/* Data Honesty editorial note */}
        <div className="border-l-2 border-[#1b5e8a] pl-5 py-1 space-y-1.5 max-w-[86ch]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-[14.5px] font-semibold text-[#1f1b16]">{t.dataHonestyTitle}</h3>
            <span className="font-mono text-[11px] text-[#7b7266]">
              PEMS-BAY ({data.dataset.source_doi}) · Jakarta (
              {data.jakarta_context.doi ?? "10.5281/zenodo.18650760"})
            </span>
          </div>
          <p className="text-[13.5px] leading-[1.68] text-[#5e554a]">{t.dataHonestyBody}</p>
        </div>
      </section>

      {/* SECTION 02: MULTI-HORIZON BENCHMARK & STATISTICS */}
      <section id="tech-bench" className="space-y-6">
        <div className="flex flex-wrap lg:flex-nowrap items-end justify-between gap-4">
          <div className="space-y-2 max-w-[72ch]">
            <h2 className="font-display text-[28px] leading-[1.15] font-medium tracking-[-0.015em] text-[#1f1b16]">
              {t.sections.benchmark}
            </h2>
            <p className="text-[14.5px] leading-[1.65] text-[#5e554a]">{t.benchmarkIntro}</p>
          </div>

          <div className="shrink-0 inline-flex p-0.5 rounded-lg bg-[#efe9df] border border-[rgba(31,27,22,0.1)]">
            {(["mae", "rmse", "wape"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetric(m)}
                className={`focus-ring h-8 px-3.5 rounded-md font-mono text-[12px] transition-colors duration-150 cursor-pointer ${
                  metric === m
                    ? "bg-[#fdfbf7] text-[#1f1b16] font-medium shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                    : "text-[#7b7266] hover:text-[#1f1b16]"
                }`}
              >
                {m.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* 8-col Horizon Curve + 4-col Latency */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 paper-frame rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <p className="text-[12.5px] text-[#7b7266]">{t.horizonCaption}</p>
                {selectedRole && (
                  <button
                    type="button"
                    onClick={() => setSelectedRole(null)}
                    className="focus-ring shrink-0 text-[12px] text-[#5e554a] hover:text-[#1f1b16] px-2.5 py-1 rounded bg-[#efe9df] cursor-pointer"
                  >
                    {lang === "id" ? "Tampilkan semua" : "Show all"}
                  </button>
                )}
              </div>

              <HorizonBenchmarkChart
                runs={data.runs}
                metric={metric}
                selectedKey={selectedRole}
                onSelectKey={setSelectedRole}
                lang={lang}
              />
            </div>
          </div>

          <div className="lg:col-span-4 paper-frame rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-[15px] font-semibold text-[#1f1b16]">{t.latencyTitle}</h3>
                <span className="font-mono text-[11px] text-[#7b7266]">ms</span>
              </div>
              <p className="text-[12px] text-[#7b7266] mb-5">{t.latencySub}</p>

              <div className="space-y-4">
                {ranked.map((r) => {
                  const meta = MODEL_META[r.role_key];
                  const pct = Math.max(5, (r.operational.infer_p95_ms / maxP95) * 100);
                  return (
                    <div key={r.role_key}>
                      <div className="flex items-center justify-between text-[13px] mb-1.5">
                        <span className="text-[#1f1b16]">{meta.shortLabel}</span>
                        <span className="font-mono text-[12px] text-[#5e554a] tabular-nums">
                          {r.operational.infer_p95_ms.toFixed(1)} ms
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#efe9df] overflow-hidden">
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
          </div>
        </div>

        {/* Full 6-Model Statistical Table */}
        <div className="paper-frame rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[rgba(31,27,22,0.1)] space-y-1">
            <h3 className="text-[15px] font-semibold text-[#1f1b16]">{t.tableTitle}</h3>
            <p className="text-[12.5px] text-[#7b7266]">{t.tableSub}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[rgba(31,27,22,0.1)] text-[11.5px] text-[#7b7266] bg-[#f7f4ee]/60">
                  <th className="py-3 pl-5 pr-3 font-medium">{t.tableHeaders.model}</th>
                  <th className="py-3 px-2.5 font-medium">{t.tableHeaders.approach}</th>
                  <th className="py-3 px-2.5 font-medium text-right">{t.tableHeaders.mae}</th>
                  <th className="py-3 px-2.5 font-medium text-right">{t.tableHeaders.rmse}</th>
                  <th className="py-3 px-2.5 font-medium text-right">{t.tableHeaders.wape}</th>
                  <th className="py-3 px-2.5 font-medium text-right">{t.tableHeaders.mase}</th>
                  <th className="py-3 px-2.5 font-medium text-right">{t.tableHeaders.cov}</th>
                  <th className="py-3 px-2.5 font-medium text-right">{t.tableHeaders.train}</th>
                  <th className="py-3 px-2.5 font-medium text-right">{t.tableHeaders.p95}</th>
                  <th className="py-3 pl-2.5 pr-5 font-medium text-right">{t.tableHeaders.vsFw}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(31,27,22,0.08)] text-[12.5px]">
                {ranked.map((r) => {
                  const meta = MODEL_META[r.role_key];
                  const comp = compVsFw.get(r.experiment_id);
                  const dmP = comp?.diebold_mariano?.p_value;
                  const boot = comp?.bootstrap_mae_diff_cand_minus_base;
                  const cov = r.overall_metrics.coverage_80;
                  const isSelected = selectedRole === r.role_key;

                  return (
                    <tr
                      key={r.role_key}
                      onClick={() => setSelectedRole(isSelected ? null : r.role_key)}
                      className={`cursor-pointer transition-colors duration-150 ${
                        isSelected ? "bg-[#efe9df]" : "hover:bg-[#f7f4ee]"
                      }`}
                    >
                      <td className="py-3.5 pl-5 pr-3">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-2.5 h-0.5 shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                          <span className="text-[#1f1b16] font-medium whitespace-nowrap">
                            {meta.shortLabel}
                          </span>
                        </span>
                      </td>
                      <td className="py-3.5 px-2.5 text-[#5e554a]">{meta.category}</td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#1f1b16] font-medium tabular-nums">
                        {r.overall_metrics.mae.toFixed(3)}
                      </td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#5e554a] tabular-nums">
                        {r.overall_metrics.rmse.toFixed(3)}
                      </td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#5e554a] tabular-nums">
                        {(r.overall_metrics.wape * 100).toFixed(2)}%
                      </td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#5e554a] tabular-nums">
                        {r.overall_metrics.mase !== undefined
                          ? r.overall_metrics.mase.toFixed(3)
                          : "—"}
                      </td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#5e554a] tabular-nums">
                        {cov !== undefined ? `${(cov * 100).toFixed(1)}%` : "—"}
                      </td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#5e554a] tabular-nums">
                        {r.operational.train_duration_seconds.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#5e554a] tabular-nums">
                        {r.operational.infer_p95_ms.toFixed(1)}
                      </td>
                      <td className="py-3.5 pl-2.5 pr-5 text-right font-mono tabular-nums whitespace-nowrap">
                        {r.role_key === "framework" ? (
                          <span className="text-[#7b7266]">{t.baseRefLabel}</span>
                        ) : boot && dmP !== undefined ? (
                          <span
                            title={`95% Block-Bootstrap CI: [${boot.ci_low.toFixed(2)}, ${boot.ci_high.toFixed(2)}] km/h`}
                            className={
                              boot.mean_mae_diff < 0 ? "text-[#15803d]" : "text-[#b91c1c]"
                            }
                          >
                            {boot.mean_mae_diff > 0 ? "+" : ""}
                            {boot.mean_mae_diff.toFixed(2)} (
                            {dmP < 0.001 ? "p<0.001" : `p=${dmP.toFixed(3)}`})
                          </span>
                        ) : (
                          <span className="text-[#7b7266]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Open 3-column metrics glossary — no heavy card boxes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-5 pt-2">
          {t.metricsGlossary.map((item) => (
            <div key={item.term} className="border-t border-[rgba(31,27,22,0.12)] pt-3 space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[13.5px] font-semibold text-[#1f1b16]">{item.term}</span>
                <code className="text-[11px] text-[#7b7266]">{item.formula}</code>
              </div>
              <p className="text-[12.5px] leading-[1.58] text-[#5e554a]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 03: PER-SENSOR ACTUAL VS FORECAST INSPECTOR */}
      <section id="tech-forecast" className="space-y-5">
        <div className="space-y-2 max-w-[74ch]">
          <h2 className="font-display text-[28px] leading-[1.15] font-medium tracking-[-0.015em] text-[#1f1b16]">
            {t.forecastTitle}
          </h2>
          <p className="text-[14.5px] leading-[1.65] text-[#5e554a]">{t.forecastIntro}</p>
        </div>

        <div className="paper-frame rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[rgba(31,27,22,0.1)]">
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label={lang === "id" ? "Pilih sensor" : "Select road sensor"}
                value={segmentId}
                onChange={(e) => setSegmentId(e.target.value)}
                className="focus-ring h-9 px-3 rounded-lg bg-[#f7f4ee] border border-[rgba(31,27,22,0.14)] text-[13px] text-[#1f1b16]"
              >
                {data.segments.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} — {s.name}
                  </option>
                ))}
              </select>

              <div className="inline-flex p-0.5 rounded-lg bg-[#efe9df] border border-[rgba(31,27,22,0.1)]">
                {[3, 6, 12, 24].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHorizon(h)}
                    className={`focus-ring h-7 px-2.5 rounded-md font-mono text-[12px] transition-colors duration-150 cursor-pointer ${
                      horizon === h
                        ? "bg-[#1f1b16] text-[#fdfbf7] font-medium"
                        : "text-[#7b7266] hover:text-[#1f1b16]"
                    }`}
                  >
                    +{h * 5}m
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              {(
                [
                  ["framework", "Framework", "#1b5e8a"],
                  ["custom", "Custom", "#1f1b16"],
                  ["hybrid_fusion", "Hybrid Fusion", "#b84314"],
                  ["hybrid_residual", "Hybrid Residual", "#a62639"],
                ] as const
              ).map(([key, label, color]) => {
                const on = visibleSeries[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }))}
                    className={`focus-ring inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border transition-colors duration-150 cursor-pointer ${
                      on
                        ? "bg-[#efe9df] border-[rgba(31,27,22,0.2)] text-[#1f1b16] font-medium"
                        : "bg-transparent border-[rgba(31,27,22,0.1)] text-[#7b7266]"
                    }`}
                  >
                    <span
                      className="w-2.5 h-0.5"
                      style={{ backgroundColor: on ? color : "#aba297" }}
                    />
                    <span>{label}</span>
                  </button>
                );
              })}

              <select
                aria-label={lang === "id" ? "Pilih pita 80%" : "Select 80% prediction band"}
                value={visibleSeries.band}
                onChange={(e) =>
                  setVisibleSeries((prev) => ({
                    ...prev,
                    band: e.target.value as "none" | "custom" | "framework",
                  }))
                }
                className="focus-ring h-8 px-2.5 rounded-md bg-[#f7f4ee] border border-[rgba(31,27,22,0.14)] text-[12px] text-[#5e554a]"
              >
                <option value="framework">{t.bandOptions.framework}</option>
                <option value="custom">{t.bandOptions.custom}</option>
                <option value="none">{t.bandOptions.none}</option>
              </select>
            </div>
          </div>

          <ForecastCompareChart points={activeForecastPts} lang={lang} visible={visibleSeries} />

          <div className="pt-4 border-t border-[rgba(31,27,22,0.09)] grid grid-cols-1 md:grid-cols-2 gap-6 text-[13px] leading-[1.65] text-[#5e554a]">
            <p>{t.forecastFootnotes[0]}</p>
            <p>{t.forecastFootnotes[1]}</p>
          </div>
        </div>
      </section>

      {/* SECTION 04: ANTI-LEAKAGE, REPRODUCIBILITY & LIMITS */}
      <section id="tech-protocol" className="space-y-8">
        <div className="space-y-2 max-w-[74ch]">
          <h2 className="font-display text-[28px] leading-[1.15] font-medium tracking-[-0.015em] text-[#1f1b16]">
            {t.leakageTitle}
          </h2>
          <p className="text-[14.5px] leading-[1.65] text-[#5e554a]">{t.leakageIntro}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-5">
          {t.leakageItems.map((item) => (
            <div key={item.title} className="border-t border-[rgba(31,27,22,0.12)] pt-3.5 space-y-1.5">
              <h3 className="text-[14px] font-semibold text-[#1f1b16]">{item.title}</h3>
              <p className="text-[13px] leading-[1.62] text-[#5e554a]">{item.body}</p>
            </div>
          ))}
        </div>

        {/* Repro CLI + Limitations */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2 border-t border-[rgba(31,27,22,0.14)]">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[15px] font-semibold text-[#1f1b16]">{t.reproTitle}</h3>
              <button
                type="button"
                onClick={handleCopyRepro}
                className="focus-ring inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-[#efe9df] text-[11.5px] font-mono text-[#5e554a] hover:text-[#1f1b16] transition-colors duration-150 cursor-pointer"
              >
                {copied ? (
                  <Check size={12} strokeWidth={1.75} className="text-[#15803d]" />
                ) : (
                  <Copy size={12} strokeWidth={1.5} />
                )}
                <span>
                  {copied
                    ? lang === "id"
                      ? "Disalin"
                      : "Copied"
                    : lang === "id"
                      ? "Salin"
                      : "Copy"}
                </span>
              </button>
            </div>
            <p className="text-[13.5px] text-[#5e554a]">{t.reproBody}</p>
            <pre className="paper-inset rounded-lg p-4 text-[12.5px] leading-[1.75] text-[#1f1b16] overflow-x-auto font-mono">
              <code>{REPRO_COMMANDS}</code>
            </pre>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-[15px] font-semibold text-[#1f1b16]">{t.limitsTitle}</h3>
            <ol className="divide-y divide-[rgba(31,27,22,0.09)] text-[13.5px] leading-[1.62] text-[#5e554a]">
              {t.limits.map((lim, idx) => (
                <li key={idx} className="py-3 first:pt-1 flex items-baseline gap-3">
                  <span className="font-mono text-[11px] text-[#7b7266] shrink-0">0{idx + 1}</span>
                  <span>{lim}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Footer Return Bar */}
        <div className="pt-6 border-t border-[rgba(31,27,22,0.12)] flex flex-wrap items-center justify-between gap-4 text-[12px] text-[#7b7266]">
          <button
            type="button"
            onClick={onBackToStory}
            className="focus-ring inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#fdfbf7] border border-[rgba(31,27,22,0.16)] text-[#1f1b16] hover:bg-[#efe9df] transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            <span>{copy.nav.backToStory}</span>
          </button>

          <div className="font-mono">
            MIT License · {data.dataset.version} · Commit {data.git_commit ?? "main"}
          </div>
        </div>
      </section>
    </div>
  );
}
