import { useEffect, useState } from "react";
import { api, formatModelName, type BenchmarkRun } from "../api";

interface ReproducibilityViewProps {
  runs: BenchmarkRun[];
}

export function ReproducibilityView({ runs }: ReproducibilityViewProps) {
  const [selectedId, setSelectedId] = useState<string>(runs[0]?.experiment_id ?? "");
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (!selectedId && runs[0]) setSelectedId(runs[0].experiment_id);
  }, [runs, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    api
      .experimentDetail(selectedId)
      .then(setDetail)
      .catch(() => setDetail(null));
  }, [selectedId]);

  if (runs.length === 0) {
    return (
      <div className="surface-card rounded-xl p-6 text-[14px] text-[#a1a1a6]">
        No logged experiment manifests yet.
      </div>
    );
  }

  const env = (detail?.environment as Record<string, string> | undefined) ?? {};
  const split = (detail?.split_boundaries as Record<string, unknown> | undefined) ?? {};

  return (
    <div className="space-y-6 view-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
            Reproducibility{" "}
            <span className="text-[#85858b] font-normal">Experiment manifests</span>
          </h1>
          <p className="mt-1.5 text-[14px] text-[#a1a1a6]">
            Exact configuration, chronological split boundaries, seed, commit hash, and locked
            environment versions
          </p>
        </div>

        <select
          aria-label="Select experiment manifest"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="focus-ring h-9 px-3 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed]"
        >
          {runs.map((r) => (
            <option key={r.experiment_id} value={r.experiment_id}>
              {formatModelName(r.model_name)} · {r.experiment_id.slice(-6)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-5">
          <div className="surface-card rounded-2xl p-5">
            <h2 className="text-[15px] font-medium text-[#ededed] mb-3">Run provenance</h2>
            <dl className="divide-y divide-[rgba(237,237,237,0.06)] text-[13px]">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#85858b]">Experiment ID</dt>
                <dd className="font-mono text-[#ededed] truncate">{selectedId}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#85858b]">Train cutoff</dt>
                <dd className="font-mono text-[#ededed]">{String(split.train_end ?? "—")}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#85858b]">Validation cutoff</dt>
                <dd className="font-mono text-[#ededed]">{String(split.val_end ?? "—")}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#85858b]">Evaluated rows</dt>
                <dd className="font-mono text-[#ededed]">{String(split.n_eval_rows ?? "—")}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#85858b]">Random seed</dt>
                <dd className="font-mono text-[#e5a024]">{String(detail?.seed ?? 42)}</dd>
              </div>
            </dl>
          </div>

          <div className="surface-card rounded-2xl p-5">
            <h2 className="text-[15px] font-medium text-[#ededed] mb-3">Environment lock</h2>
            <div className="grid grid-cols-2 gap-2 font-mono text-[12px]">
              {Object.entries(env).map(([pkg, ver]) => (
                <div
                  key={pkg}
                  className="flex justify-between rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.06)] px-3 py-2"
                >
                  <span className="text-[#a1a1a6]">{pkg}</span>
                  <span className="text-[#ededed]">{ver}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 surface-card rounded-2xl p-5 flex flex-col">
          <h2 className="text-[15px] font-medium text-[#ededed] mb-3">Raw YAML / JSON config</h2>
          <pre className="flex-1 max-h-[520px] overflow-auto rounded-[10px] bg-[#141415] border border-[rgba(237,237,237,0.06)] p-4 font-mono text-[12px] leading-relaxed text-[#a1a1a6]">
            {detail ? JSON.stringify(detail.config ?? detail, null, 2) : "Loading..."}
          </pre>
        </div>
      </div>
    </div>
  );
}
