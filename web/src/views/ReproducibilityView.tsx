import { useEffect, useState } from "react";
import { api, formatModelName, type BenchmarkRun } from "../api";
import { NarrativePanel } from "../components/Narrative";

interface ReproducibilityViewProps {
  runs: BenchmarkRun[];
}

const LEAKAGE_GATES = [
  {
    rule: "1. Chronological split (tanpa random shuffle)",
    detail:
      "70% periode paling awal untuk latih, 15% tengah untuk validasi, 15% paling akhir untuk uji. Batas train_end < val_start < val_end < test_start dijaga ketat.",
  },
  {
    rule: "2. Scaler fit-on-train-only",
    detail:
      "Mean dan std di CausalScaler hanya dihitung dari split latih; mengubah data uji 10.000× tidak mengubah parameter scaler satu bit pun.",
  },
  {
    rule: "3. Imputasi kausal murni (tanpa bfill)",
    detail:
      "Celah data maksimal 3 langkah diisi maju dari nilai lalu (ffill) dengan penanda was_imputed; backward-fill dan interpolasi tengah dilarang.",
  },
  {
    rule: "4. Future-mutation invariance pada rolling window",
    detail:
      "Suite tests/leakage/ mengacak seluruh nilai setelah cutoff lalu memverifikasi seluruh lag, rolling mean/std, dan fitur tetangga pada t ≤ cutoff identik bit-demi-bit.",
  },
  {
    rule: "5. Ketersediaan cuaca pada waktu prediksi",
    detail:
      "Data hujan/suhu hanya digabung jika available_at ≤ observed_at sehingga observasi hujan yang baru terjadi di masa depan tidak pernah bocor.",
  },
  {
    rule: "6. Residual out-of-fold & bobot ensemble validation-only",
    detail:
      "Korektor residual dilatih hanya pada prediksi expanding out-of-fold di dalam train; bobot ensemble dioptimasi ketat pada validation split sebelum menyentuh test.",
  },
];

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
  const activeRun = runs.find((r) => r.experiment_id === selectedId);
  const modelLabel = activeRun ? formatModelName(activeRun.model_name) : selectedId;

  return (
    <div className="space-y-6 view-enter">
      <div className="flex flex-wrap lg:flex-nowrap items-end justify-between gap-4">
        <div className="min-w-0">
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
          className="focus-ring shrink-0 h-9 px-3 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed]"
        >
          {runs.map((r) => (
            <option key={r.experiment_id} value={r.experiment_id}>
              {formatModelName(r.model_name)} · {r.experiment_id.slice(-6)}
            </option>
          ))}
        </select>
      </div>

      <NarrativePanel
        eyebrow="Jaminan reproduksibilitas & protokol bebas kebocoran data"
        heading={`Cara mereproduksi ulang eksperimen ${modelLabel} secara identik`}
        summary={
          <>
            Setiap eksperimen di FlowCast tidak pernah dijalankan lewat skrip sekali pakai yang
            tidak tercatat. Run <span className="font-mono text-[#ededed]">{selectedId}</span>{" "}
            mengunci versi dataset{" "}
            <span className="font-mono text-[#ededed]">{String(detail?.dataset_version ?? "—")}</span>
            , batas waktu latih hingga{" "}
            <span className="font-mono text-[#ededed]">{String(split.train_end ?? "—")}</span>,
            batas validasi hingga{" "}
            <span className="font-mono text-[#ededed]">{String(split.val_end ?? "—")}</span>,
            random seed <span className="font-mono text-[#e5a024]">{String(detail?.seed ?? 42)}</span>
            , commit Git <span className="font-mono text-[#ededed]">{String(detail?.git_commit ?? "local")}</span>
            , dan seluruh versi paket Python. Siapa pun yang meng-clone repository dapat
            mereproduksi angka identik dengan menjalankan{" "}
            <code className="text-[#ededed]">uv sync && uv run python scripts/run_benchmark_suite.py</code>.
          </>
        }
        sections={LEAKAGE_GATES.map((g) => ({
          title: g.rule,
          body: g.detail,
        }))}
      />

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
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[15px] font-medium text-[#ededed]">Raw YAML / JSON config</h2>
            <span className="font-mono text-[11px] text-[#85858b]">Saved experiment spec</span>
          </div>
          <pre className="flex-1 max-h-[520px] overflow-auto rounded-[10px] bg-[#141415] border border-[rgba(237,237,237,0.06)] p-4 font-mono text-[12px] leading-relaxed text-[#a1a1a6]">
            {detail ? JSON.stringify(detail.config ?? detail, null, 2) : "Loading..."}
          </pre>
        </div>
      </div>
    </div>
  );
}
