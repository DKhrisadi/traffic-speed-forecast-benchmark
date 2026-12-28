import { useEffect, useState } from "react";
import { api, type QualityReport } from "../api";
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
    { name: "Duplicate observations", count: rep.duplicate_rows },
    { name: "Invalid coordinates / out of bounds", count: rep.invalid_coordinate_rows },
    { name: "Negative speeds (< 0 km/h)", count: rep.negative_speed_rows },
    { name: "Implausible highs (> 160 km/h)", count: rep.implausible_high_speed_rows },
    { name: "Stale feeds or clock skew", count: rep.stale_rows },
    { name: "Irregular cadence segments", count: rep.irregular_interval_segments.length },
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 surface-card rounded-2xl p-5">
          <h2 className="text-[15px] font-medium text-[#ededed] mb-4">Validation gate checklist</h2>
          <div className="divide-y divide-[rgba(237,237,237,0.06)]">
            {auditChecks.map((chk) => (
              <div key={chk.name} className="py-3 flex items-center justify-between text-[13px]">
                <span className="text-[#a1a1a6]">{chk.name}</span>
                <span
                  className={`font-mono tabular-nums ${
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
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[15px] font-medium text-[#ededed]">Completeness by sensor</h2>
            <span className="font-mono text-[11px] text-[#85858b]">Observed share</span>
          </div>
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
    </div>
  );
}
