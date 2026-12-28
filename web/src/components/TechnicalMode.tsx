import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Layers,
  ShieldCheck,
  Terminal,
} from "lucide-react";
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
    <div className="slide-enter max-w-[1160px] mx-auto px-5 sm:px-6 py-10 space-y-16">
      {/* Technical Header + Jump Links */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToStory}
            className="focus-ring inline-flex items-center gap-1.5 text-[13px] text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            <span>{copy.nav.backToStory}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11.5px]">
            {(
              [
                ["#tech-arch", "01"],
                ["#tech-bench", "02"],
                ["#tech-forecast", "03"],
                ["#tech-protocol", "04"],
              ] as const
            ).map(([href, num]) => (
              <a
                key={href}
                href={href}
                className="focus-ring px-2.5 py-1 rounded-md bg-[#19191b] border border-[rgba(237,237,237,0.08)] text-[#a1a1a6] hover:text-[#ededed] hover:bg-[#232325] transition-colors duration-150"
              >
                {num}
              </a>
            ))}
          </div>
        </div>

        <div className="max-w-[780px] space-y-2.5">
          <div className="font-mono text-[12px] text-[#e5a024]">{t.eyebrow}</div>
          <h1 className="text-[32px] sm:text-[42px] leading-[1.08] font-medium tracking-[-0.025em] text-[#ededed]">
            {t.title}
          </h1>
          <p className="text-[15.5px] leading-[1.65] text-[#a1a1a6]">{t.subtitle}</p>
        </div>

        {/* 4 Summary Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
          <StatCard
            label={lang === "id" ? "Cakupan interval 80%" : "80% interval coverage"}
            value={`${((frameworkRun?.overall_metrics.coverage_80 ?? 0) * 100).toFixed(1)}%`}
            delta={
              lang === "id"
                ? "Framework AutoTheta · paling lebar"
                : "Framework AutoTheta · widest margin"
            }
          />
          <StatCard
            label={lang === "id" ? "Observasi uji real" : "Real sensor readings"}
            value={data.dataset.total_observations.toLocaleString("en-US")}
            delta={`${data.dataset.n_sensors} sensors · ${data.dataset.split.n_eval_rows ?? 576} test pairs`}
          />
        </div>
      </section>

      {/* SECTION 01: REPOSITORY ARCHITECTURE & DATA INTEGRITY */}
      <section id="tech-arch" className="space-y-5">
        <div className="flex items-center gap-2 font-mono text-[12px] text-[#85858b]">
          <Layers size={14} strokeWidth={1.5} className="text-[#e5a024]" />
          <span>{t.sections.architecture}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {t.repoLayers.map((layer) => (
            <div key={layer.stage} className="surface-card rounded-2xl p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[15.5px] font-medium text-[#ededed]">{layer.stage}</h2>
                <code className="text-[11.5px] text-[#e5a024] bg-[#141415] border border-[rgba(237,237,237,0.08)] px-2 py-0.5 rounded-md">
                  {layer.module}
                </code>
              </div>
              <p className="text-[13.5px] leading-[1.68] text-[#a1a1a6]">{layer.summary}</p>
            </div>
          ))}
        </div>

        {/* Data Honesty Banner */}
        <div className="surface-card rounded-2xl p-5 border-l-2 border-l-[#5ea3c9] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[14.5px] font-medium text-[#ededed]">{t.dataHonestyTitle}</h3>
            <span className="font-mono text-[11px] text-[#85858b]">
              PEMS-BAY ({data.dataset.source_doi}) · Jakarta (
              {data.jakarta_context.doi ?? "10.5281/zenodo.18650760"})
            </span>
          </div>
          <p className="text-[13.5px] leading-[1.68] text-[#a1a1a6] max-w-[92ch]">
            {t.dataHonestyBody}
          </p>
        </div>
      </section>

      {/* SECTION 02: MULTI-HORIZON BENCHMARK & STATISTICS */}
      <section id="tech-bench" className="space-y-6">
        <div className="flex flex-wrap lg:flex-nowrap items-end justify-between gap-4">
          <div className="space-y-2 max-w-[72ch]">
            <div className="font-mono text-[12px] text-[#85858b]">{t.sections.benchmark}</div>
            <p className="text-[14.5px] leading-[1.65] text-[#c2c2c7]">{t.benchmarkIntro}</p>
          </div>

          <div className="shrink-0 inline-flex p-1 rounded-[10px] bg-[#19191b] border border-[rgba(237,237,237,0.08)]">
            {(["mae", "rmse", "wape"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetric(m)}
                className={`focus-ring h-8 px-3.5 rounded-[7px] font-mono text-[12px] transition-colors duration-150 cursor-pointer ${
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

        {/* 8-col Horizon Curve + 4-col Latency */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 surface-card rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <p className="text-[12.5px] text-[#85858b]">{t.horizonCaption}</p>
                {selectedRole && (
                  <button
                    type="button"
                    onClick={() => setSelectedRole(null)}
                    className="focus-ring shrink-0 text-[12px] text-[#a1a1a6] hover:text-[#ededed] px-2.5 py-1 rounded-md bg-[#232325] cursor-pointer"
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

          <div className="lg:col-span-4 surface-card rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-[15px] font-medium text-[#ededed]">{t.latencyTitle}</h3>
                <span className="font-mono text-[11px] text-[#85858b]">ms</span>
              </div>
              <p className="text-[12px] text-[#85858b] mb-4">{t.latencySub}</p>

              <div className="space-y-3.5">
                {ranked.map((r) => {
                  const meta = MODEL_META[r.role_key];
                  const pct = Math.max(5, (r.operational.infer_p95_ms / maxP95) * 100);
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
          </div>
        </div>

        {/* Full 6-Model Statistical Table */}
        <div className="surface-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[rgba(237,237,237,0.08)] space-y-1">
            <h3 className="text-[15px] font-medium text-[#ededed]">{t.tableTitle}</h3>
            <p className="text-[12.5px] text-[#85858b]">{t.tableSub}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[rgba(237,237,237,0.08)] text-[11.5px] text-[#85858b]">
                  <th className="py-3 pl-5 pr-3 font-normal">{t.tableHeaders.model}</th>
                  <th className="py-3 px-2.5 font-normal">{t.tableHeaders.approach}</th>
                  <th className="py-3 px-2.5 font-normal text-right">{t.tableHeaders.mae}</th>
                  <th className="py-3 px-2.5 font-normal text-right">{t.tableHeaders.rmse}</th>
                  <th className="py-3 px-2.5 font-normal text-right">{t.tableHeaders.wape}</th>
                  <th className="py-3 px-2.5 font-normal text-right">{t.tableHeaders.mase}</th>
                  <th className="py-3 px-2.5 font-normal text-right">{t.tableHeaders.cov}</th>
                  <th className="py-3 px-2.5 font-normal text-right">{t.tableHeaders.train}</th>
                  <th className="py-3 px-2.5 font-normal text-right">{t.tableHeaders.p95}</th>
                  <th className="py-3 pl-2.5 pr-5 font-normal text-right">{t.tableHeaders.vsFw}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(237,237,237,0.06)] text-[12.5px]">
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
                        isSelected ? "bg-[#232325]" : "hover:bg-[#1e1e21]"
                      }`}
                    >
                      <td className="py-3.5 pl-5 pr-3">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                          <span className="text-[#ededed] font-medium whitespace-nowrap">
                            {meta.shortLabel}
                          </span>
                        </span>
                      </td>
                      <td className="py-3.5 px-2.5 text-[#a1a1a6]">{meta.category}</td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#ededed] tabular-nums">
                        {r.overall_metrics.mae.toFixed(3)}
                      </td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#a1a1a6] tabular-nums">
                        {r.overall_metrics.rmse.toFixed(3)}
                      </td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#a1a1a6] tabular-nums">
                        {(r.overall_metrics.wape * 100).toFixed(2)}%
                      </td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#a1a1a6] tabular-nums">
                        {r.overall_metrics.mase !== undefined
                          ? r.overall_metrics.mase.toFixed(3)
                          : "—"}
                      </td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#a1a1a6] tabular-nums">
                        {cov !== undefined ? `${(cov * 100).toFixed(1)}%` : "—"}
                      </td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#a1a1a6] tabular-nums">
                        {r.operational.train_duration_seconds.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-2.5 text-right font-mono text-[#a1a1a6] tabular-nums">
                        {r.operational.infer_p95_ms.toFixed(1)}
                      </td>
                      <td className="py-3.5 pl-2.5 pr-5 text-right font-mono tabular-nums whitespace-nowrap">
                        {r.role_key === "framework" ? (
                          <span className="text-[#85858b]">{t.baseRefLabel}</span>
                        ) : boot && dmP !== undefined ? (
                          <span
                            title={`95% Block-Bootstrap CI: [${boot.ci_low.toFixed(2)}, ${boot.ci_high.toFixed(2)}] km/h`}
                            className={
                              boot.mean_mae_diff < 0 ? "text-[#4cc38a]" : "text-[#e5484d]"
                            }
                          >
                            {boot.mean_mae_diff > 0 ? "+" : ""}
                            {boot.mean_mae_diff.toFixed(2)} (
                            {dmP < 0.001 ? "p<0.001" : `p=${dmP.toFixed(3)}`})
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

        {/* Metrics Glossary Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {t.metricsGlossary.map((item) => (
            <div key={item.term} className="surface-card rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13.5px] font-medium text-[#ededed]">{item.term}</span>
                <code className="text-[11px] text-[#e5a024]">{item.formula}</code>
              </div>
              <p className="text-[12.5px] leading-[1.55] text-[#85858b]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 03: PER-SENSOR ACTUAL VS FORECAST INSPECTOR */}
      <section id="tech-forecast" className="space-y-5">
        <div className="space-y-2 max-w-[74ch]">
          <div className="font-mono text-[12px] text-[#85858b]">{t.sections.forecast}</div>
          <h2 className="text-[26px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
            {t.forecastTitle}
          </h2>
          <p className="text-[14px] leading-[1.65] text-[#a1a1a6]">{t.forecastIntro}</p>
        </div>

        <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[rgba(237,237,237,0.08)]">
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label={lang === "id" ? "Pilih sensor" : "Select road sensor"}
                value={segmentId}
                onChange={(e) => setSegmentId(e.target.value)}
                className="focus-ring h-9 px-3 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed]"
              >
                {data.segments.map((s) => (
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
                    className={`focus-ring h-7 px-2.5 rounded-[6px] font-mono text-[12px] transition-colors duration-150 cursor-pointer ${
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
                    className={`focus-ring inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border transition-colors duration-150 cursor-pointer ${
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
                aria-label={lang === "id" ? "Pilih pita 80%" : "Select 80% prediction band"}
                value={visibleSeries.band}
                onChange={(e) =>
                  setVisibleSeries((prev) => ({
                    ...prev,
                    band: e.target.value as "none" | "custom" | "framework",
                  }))
                }
                className="focus-ring h-8 px-2.5 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.1)] text-[12px] text-[#a1a1a6]"
              >
                <option value="framework">{t.bandOptions.framework}</option>
                <option value="custom">{t.bandOptions.custom}</option>
                <option value="none">{t.bandOptions.none}</option>
              </select>
            </div>
          </div>

          <ForecastCompareChart points={activeForecastPts} lang={lang} visible={visibleSeries} />

          <div className="pt-4 border-t border-[rgba(237,237,237,0.07)] grid grid-cols-1 md:grid-cols-2 gap-5 text-[13px] leading-[1.65] text-[#a1a1a6]">
            <p>{t.forecastFootnotes[0]}</p>
            <p>{t.forecastFootnotes[1]}</p>
          </div>
        </div>
      </section>

      {/* SECTION 04: ANTI-LEAKAGE, REPRODUCIBILITY & LIMITS */}
      <section id="tech-protocol" className="space-y-6">
        <div className="space-y-2 max-w-[74ch]">
          <div className="inline-flex items-center gap-2 font-mono text-[12px] text-[#85858b]">
            <ShieldCheck size={14} strokeWidth={1.5} className="text-[#4cc38a]" />
            <span>{t.sections.protocol}</span>
          </div>
          <h2 className="text-[26px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
            {t.leakageTitle}
          </h2>
          <p className="text-[14px] leading-[1.65] text-[#a1a1a6]">{t.leakageIntro}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {t.leakageItems.map((item) => (
            <div key={item.title} className="surface-card rounded-xl p-4 space-y-1.5">
              <h3 className="text-[14px] font-medium text-[#ededed]">{item.title}</h3>
              <p className="text-[13px] leading-[1.6] text-[#a1a1a6]">{item.body}</p>
            </div>
          ))}
        </div>

        {/* Repro CLI + Limitations 2-col */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 surface-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-[14.5px] font-medium text-[#ededed]">
                <Terminal size={15} strokeWidth={1.5} className="text-[#e5a024]" />
                <span>{t.reproTitle}</span>
              </div>
              <button
                type="button"
                onClick={handleCopyRepro}
                className="focus-ring inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-[#232325] text-[11.5px] font-mono text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
              >
                {copied ? <Check size={12} strokeWidth={1.75} className="text-[#4cc38a]" /> : <Copy size={12} strokeWidth={1.5} />}
                <span>{copied ? (lang === "id" ? "Disalin" : "Copied") : (lang === "id" ? "Salin" : "Copy")}</span>
              </button>
            </div>
            <p className="text-[13px] text-[#85858b]">{t.reproBody}</p>
            <pre className="surface-inset rounded-xl p-4 text-[12.5px] leading-[1.7] text-[#ededed] overflow-x-auto font-mono">
              <code>{REPRO_COMMANDS}</code>
            </pre>
          </div>

          <div className="lg:col-span-5 surface-card rounded-2xl p-5 space-y-3">
            <div className="inline-flex items-center gap-2 text-[14.5px] font-medium text-[#ededed]">
              <AlertTriangle size={15} strokeWidth={1.5} className="text-[#e5a024]" />
              <span>{t.limitsTitle}</span>
            </div>
            <ul className="space-y-2.5 text-[13px] leading-[1.62] text-[#a1a1a6]">
              {t.limits.map((lim, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono text-[11px] text-[#85858b] mt-0.5 shrink-0">
                    0{idx + 1}
                  </span>
                  <span>{lim}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer Return Bar */}
        <div className="pt-6 border-t border-[rgba(237,237,237,0.08)] flex flex-wrap items-center justify-between gap-4 text-[12px] text-[#85858b]">
          <button
            type="button"
            onClick={onBackToStory}
            className="focus-ring inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.1)] text-[#ededed] hover:bg-[#232325] transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            <span>{copy.nav.backToStory}</span>
          </button>

          <div className="font-mono">
            FlowCast · MIT · {data.dataset.version} · Commit {data.git_commit ?? "main"}
          </div>
        </div>
      </section>
    </div>
  );
}
