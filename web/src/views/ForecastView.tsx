import { useEffect, useState } from "react";
import {
  api,
  formatModelName,
  type BenchmarkRun,
  type ForecastResponse,
  type SegmentItem,
} from "../api";
import { ForecastFanChart } from "../components/ForecastFanChart";
import { StatCard } from "../components/StatCard";

interface ForecastViewProps {
  runs: BenchmarkRun[];
  segments: SegmentItem[];
  searchQuery: string;
}

const HORIZONS = [3, 6, 12, 24];

export function ForecastView({ runs, segments, searchQuery }: ForecastViewProps) {
  const defaultRun =
    runs.find((r) => r.model_family === "lightgbm_global") ?? runs[0] ?? null;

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
  const segBias =
    pts.length > 0 ? pts.reduce((acc, p) => acc + (p.y_pred - p.y_true), 0) / pts.length : null;
  const activeSeg = segments.find((s) => s.road_segment_id === segmentId);

  return (
    <div className="space-y-6 view-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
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
          delta={`Across ${pts.length} test origins at +${horizon * 5} min`}
          deltaTone="accent"
        />
        <StatCard
          label="Mean bias"
          value={segBias !== null ? `${segBias >= 0 ? "+" : ""}${segBias.toFixed(2)} km/h` : "—"}
          delta="Predicted minus actual speed"
          deltaTone={segBias !== null && Math.abs(segBias) <= 1.5 ? "positive" : "neutral"}
        />
        <StatCard
          label="Latest origin"
          value={forecast ? forecast.data_timestamp.slice(5, 16).replace("T", " ") : "—"}
          delta={forecast ? `Model ${formatModelName(forecast.model_version)}` : "Waiting for data"}
        />
      </div>

      <div className="surface-card rounded-2xl p-5">
        {error ? (
          <div className="py-12 text-center text-[13px] text-[#e5484d]">{error}</div>
        ) : (
          <ForecastFanChart
            points={pts}
            modelLabel={activeRun ? formatModelName(activeRun.model_name) : "Forecast"}
          />
        )}
      </div>
    </div>
  );
}
