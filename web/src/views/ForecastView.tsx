import { useEffect, useState } from "react";
import {
  api,
  formatModelName,
  type BenchmarkRun,
  type ForecastResponse,
  type SegmentItem,
} from "../api";
import { ForecastFanChart } from "../components/ForecastFanChart";
import { ChartNote, NarrativePanel } from "../components/Narrative";
import { StatCard } from "../components/StatCard";

interface ForecastViewProps {
  runs: BenchmarkRun[];
  segments: SegmentItem[];
  searchQuery: string;
}

const HORIZONS = [3, 6, 12, 24];

export function ForecastView({ runs, segments, searchQuery }: ForecastViewProps) {
  const defaultRun = runs.find((r) => r.model_family === "lightgbm_global") ?? runs[0] ?? null;

  const [experimentId, setExperimentId] = useState<string>(defaultRun?.experiment_id ?? "");
  const [segmentId, setSegmentId] = useState<string>(segments[0]?.road_segment_id ?? "");
  const [horizon, setHorizon] = useState<number>(3);
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filteredSegments = segments.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    return (
      !q ||
      s.road_segment_id.toLowerCase().includes(q) ||
      (s.road_name ?? "").toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    if (!experimentId && defaultRun) setExperimentId(defaultRun.experiment_id);
  }, [defaultRun, experimentId]);

  useEffect(() => {
    if (!segmentId && segments[0]) setSegmentId(segments[0].road_segment_id);
  }, [segments, segmentId]);

  useEffect(() => {
    if (!experimentId || !segmentId) return;
    let active = true;
    setError(null);
    api
      .forecast(segmentId, horizon, experimentId)
      .then((res) => {
        if (active) setForecast(res);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [experimentId, segmentId, horizon]);

  const activeRun = runs.find((r) => r.experiment_id === experimentId);
  const pts = forecast?.predictions ?? [];
  const segMae =
    pts.length > 0
      ? pts.reduce((acc, p) => acc + Math.abs(p.y_true - p.y_pred), 0) / pts.length
      : null;
  const segRmse =
    pts.length > 0
      ? Math.sqrt(pts.reduce((acc, p) => acc + (p.y_true - p.y_pred) ** 2, 0) / pts.length)
      : null;
  const segBias =
    pts.length > 0 ? pts.reduce((acc, p) => acc + (p.y_pred - p.y_true), 0) / pts.length : null;
  const activeSeg = segments.find((s) => s.road_segment_id === segmentId);

  const worstPt =
    pts.length > 0
      ? pts.reduce((worst, p) =>
          Math.abs(p.y_pred - p.y_true) > Math.abs(worst.y_pred - worst.y_true) ? p : worst
        )
      : null;

  const intervalPts = pts.filter(
    (p) => typeof p.lower_bound === "number" && typeof p.upper_bound === "number"
  );
  const localCov =
    intervalPts.length > 0
      ? (intervalPts.filter(
          (p) => p.y_true >= (p.lower_bound as number) && p.y_true <= (p.upper_bound as number)
        ).length /
          intervalPts.length) *
        100
      : null;
  const meanWidth =
    intervalPts.length > 0
      ? intervalPts.reduce(
          (acc, p) => acc + ((p.upper_bound as number) - (p.lower_bound as number)),
          0
        ) / intervalPts.length
      : null;

  const globalMae = activeRun?.overall_metrics?.mae;
  const modelDisplay = activeRun ? formatModelName(activeRun.model_name) : "Model";

  const biasDescription =
    segBias === null
      ? "—"
      : Math.abs(segBias) < 0.8
        ? "hampir netral (tidak condong optimistis maupun pesimistis)"
        : segBias > 0
          ? `condong optimistis (over-predict +${segBias.toFixed(2)} km/h, memperkirakan jalan sedikit lebih lancar daripada kenyataan)`
          : `condong pesimistis (under-predict ${segBias.toFixed(2)} km/h, memperkirakan jalan sedikit lebih lambat daripada kenyataan)`;

  return (
    <div className="space-y-6 view-enter">
      <div className="space-y-4">
        <div className="min-w-0">
          <h1 className="text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
            Forecast explorer{" "}
            <span className="text-[#85858b] font-normal">
              {activeSeg?.road_name ?? segmentId}
            </span>
          </h1>
          <p className="mt-1.5 text-[14px] text-[#a1a1a6]">
            Out-of-sample rolling-origin predictions versus observed 5-minute sensor speeds
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select model run"
            value={experimentId}
            onChange={(e) => setExperimentId(e.target.value)}
            className="focus-ring h-9 px-3 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed]"
          >
            {runs.map((r) => (
              <option key={r.experiment_id} value={r.experiment_id}>
                {formatModelName(r.model_name)} ({r.model_group})
              </option>
            ))}
          </select>

          <select
            aria-label="Select road segment"
            value={segmentId}
            onChange={(e) => setSegmentId(e.target.value)}
            className="focus-ring h-9 px-3 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed]"
          >
            {filteredSegments.map((s) => (
              <option key={s.road_segment_id} value={s.road_segment_id}>
                {s.road_segment_id} — {s.road_name ?? "Sensor"}
              </option>
            ))}
          </select>

          <div className="inline-flex p-1 rounded-[10px] bg-[#19191b] border border-[rgba(237,237,237,0.08)]">
            {HORIZONS.map((h) => (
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
                {h * 5}m
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Segment MAE"
          value={segMae !== null ? `${segMae.toFixed(2)} km/h` : "—"}
          delta={`RMSE ${segRmse !== null ? segRmse.toFixed(2) : "—"} km/h · +${horizon * 5} min`}
          deltaTone="accent"
        />
        <StatCard
          label="Mean bias"
          value={segBias !== null ? `${segBias >= 0 ? "+" : ""}${segBias.toFixed(2)} km/h` : "—"}
          delta="Predicted minus actual speed"
          deltaTone={segBias !== null && Math.abs(segBias) <= 1.5 ? "positive" : "neutral"}
        />
        <StatCard
          label="80% local coverage"
          value={localCov !== null ? `${localCov.toFixed(0)}%` : "Point only"}
          delta={
            meanWidth !== null
              ? `Mean band width ${meanWidth.toFixed(1)} km/h`
              : `Model ${modelDisplay}`
          }
          deltaTone={localCov !== null && localCov >= 75 ? "positive" : "neutral"}
        />
      </div>

      {/* Live Per-Segment Diagnostic Narrative */}
      <NarrativePanel
        eyebrow="Diagnostik otomatis segmen & horizon · berubah real-time saat filter diubah"
        heading={`Evaluasi ${modelDisplay} pada ${activeSeg?.road_name ?? segmentId} (+${horizon * 5} menit ke depan)`}
        summary={
          segMae !== null ? (
            <>
              Untuk horizon{" "}
              <span className="font-mono text-[#ededed]">+{horizon * 5} menit</span> ({horizon}{" "}
              langkah 5-menit) pada ruas{" "}
              <span className="font-mono text-[#ededed]">{segmentId}</span>, model{" "}
              <span className="text-[#e5a024] font-medium">{modelDisplay}</span> menghasilkan MAE
              lokal sebesar{" "}
              <span className="font-mono text-[#ededed]">{segMae.toFixed(2)} km/h</span>
              {globalMae !== undefined && (
                <>
                  {" "}
                  (
                  {segMae <= globalMae
                    ? `lebih mudah diprediksi dibanding rata-rata seluruh segmen ${globalMae.toFixed(2)} km/h`
                    : `lebih menantang dibanding rata-rata seluruh segmen ${globalMae.toFixed(2)} km/h`}
                  )
                </>
              )}
              . Arah bias model pada ruas ini bersifat{" "}
              <span className="text-[#ededed]">{biasDescription}</span>.
            </>
          ) : (
            <>Memuat hasil prediksi out-of-sample untuk segmen terpilih.</>
          )
        }
        sections={[
          {
            title: "Anatomi error terbesar (shock / perubahan rezim mendadak)",
            body: worstPt ? (
              <>
                Penyimpangan terbesar terjadi pada target waktu{" "}
                <span className="font-mono text-[#ededed]">
                  {worstPt.target_at.slice(0, 16).replace("T", " ")} UTC
                </span>{" "}
                (diprediksi dari origin{" "}
                <span className="font-mono text-[#ededed]">
                  {worstPt.origin_at.slice(11, 16)} UTC
                </span>
                ): kecepatan aktual tercatat{" "}
                <span className="font-mono text-[#ededed]">{worstPt.y_true.toFixed(1)} km/h</span>,
                sedangkan prediksi{" "}
                <span className="font-mono text-[#e5a024]">{worstPt.y_pred.toFixed(1)} km/h</span>{" "}
                (selisih{" "}
                <span className="font-mono text-[#e5484d]">
                  {worstPt.y_pred - worstPt.y_true >= 0 ? "+" : ""}
                  {(worstPt.y_pred - worstPt.y_true).toFixed(1)} km/h
                </span>
                ). Lonjakan error semacam ini biasanya terjadi saat gelombang kemacetan atau
                insiden baru muncul setelah waktu origin sehingga belum terlihat di fitur historis.
              </>
            ) : (
              <>Belum ada titik evaluasi yang cukup untuk mendiagnosis error maksimum.</>
            ),
          },
          {
            title: "Interpretasi pita ketidakpastian 80% (quantile p10 – p90)",
            body:
              localCov !== null && meanWidth !== null ? (
                <>
                  Area arsir amber menunjukkan rentang probabilistik 80% (persentil ke-10 hingga
                  ke-90) dengan lebar rata-rata{" "}
                  <span className="font-mono text-[#ededed]">{meanWidth.toFixed(1)} km/h</span>.
                  Pada ruas ini,{" "}
                  <span className="font-mono text-[#4cc38a]">{localCov.toFixed(0)}%</span> titik
                  aktual jatuh di dalam pita. Pita yang sempit saat arus lancar lalu melebar saat
                  jam sibuk menandakan model mengenali kenaikan ketidakpastian secara adaptif.
                </>
              ) : (
                <>
                  Model <span className="text-[#ededed]">{modelDisplay}</span> hanya mengeluarkan
                  prediksi titik (point forecast) tanpa kuantil probabilistik. Pilih{" "}
                  <span className="text-[#ededed]">LightGBM global</span> atau{" "}
                  <span className="text-[#ededed]">StatsForecast AutoTheta</span> pada dropdown di
                  atas untuk melihat pita ketidakpastian 80%.
                </>
              ),
          },
        ]}
      />

      <div className="surface-card rounded-2xl p-5">
        {error ? (
          <div className="py-12 text-center text-[13px] text-[#e5484d]">{error}</div>
        ) : (
          <>
            <ForecastFanChart points={pts} modelLabel={modelDisplay} />
            <ChartNote title="Cara membaca fan chart">
              Garis <span className="text-[#ededed]">putih</span> adalah kecepatan nyata yang
              terekam sensor pada waktu target; garis{" "}
              <span className="text-[#e5a024]">amber</span> adalah prediksi yang dihasilkan{" "}
              <span className="font-mono text-[#ededed]">{horizon * 5} menit sebelumnya</span> hanya
              berbekal data masa lalu (zero leakage). Arahkan kursor sepanjang grafik untuk
              menginspeksi selisih km/h di setiap titik waktu.
            </ChartNote>
          </>
        )}
      </div>
    </div>
  );
}
