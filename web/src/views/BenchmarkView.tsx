import { useState } from "react";
import {
  formatModelName,
  type BenchmarkRun,
  type StatisticalComparison,
} from "../api";
import { HorizonChart } from "../components/HorizonChart";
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
  const bestCov = runs.reduce<BenchmarkRun | null>((best, r) => {
    const cov = r.overall_metrics?.coverage_80;
    if (cov === undefined) return best;
    if (!best || cov > (best.overall_metrics?.coverage_80 ?? -1)) return r;
    return best;
  }, null);

  const leaderMae = leader.overall_metrics?.mae ?? 0;
  const persMae = persistence?.overall_metrics?.mae ?? leaderMae;
  const maeDiff = leaderMae - persMae;

  const compByCandidate = new Map<string, StatisticalComparison>();
  for (const c of comparisons) {
    compByCandidate.set(c.candidate_id, c);
  }

  const maxP95 = Math.max(...runs.map((r) => r.operational?.infer_p95_ms ?? 1), 1);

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
          delta={`${maeDiff.toFixed(2)} km/h vs persistence`}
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

      {/* Asymmetric row: wide horizon curve (2/3) + narrow latency ranking (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 surface-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[15px] font-medium text-[#ededed]">
                Error degradation by forecast horizon
              </h2>
              <p className="text-[12px] text-[#85858b] mt-0.5">
                Hover a horizon to compare values; click a model in the legend to isolate its curve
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
        </div>

        <div className="lg:col-span-4 surface-card rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[15px] font-medium text-[#ededed]">Inference cost (p95)</h2>
            <span className="font-mono text-[11px] text-[#85858b]">ms / origin</span>
          </div>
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
      </div>

      {/* Full comparison table with statistical significance */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[rgba(237,237,237,0.08)] flex items-center justify-between">
          <h2 className="text-[15px] font-medium text-[#ededed]">
            Paired benchmark results vs persistence baseline
          </h2>
          <span className="font-mono text-[12px] text-[#85858b]">
            576 paired test predictions · moving-block bootstrap 95% CI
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
    </div>
  );
}
