import { useState } from "react";
import type { ForecastPoint } from "../api";

interface ForecastFanChartProps {
  points: ForecastPoint[];
  modelLabel: string;
}

export function ForecastFanChart({ points, modelLabel }: ForecastFanChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="h-[320px] flex items-center justify-center text-[13px] text-[#85858b]">
        No forecast observations available for this selection
      </div>
    );
  }

  const width = 820;
  const height = 320;
  const padL = 52;
  const padR = 20;
  const padT = 18;
  const padB = 36;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const allVals: number[] = [];
  for (const p of points) {
    allVals.push(p.y_true, p.y_pred);
    if (typeof p.lower_bound === "number") allVals.push(p.lower_bound);
    if (typeof p.upper_bound === "number") allVals.push(p.upper_bound);
  }
  const minRaw = Math.min(...allVals);
  const maxRaw = Math.max(...allVals);
  const margin = (maxRaw - minRaw) * 0.12 || 5;
  const yMin = Math.max(0, minRaw - margin);
  const yMax = maxRaw + margin;

  const xScale = (idx: number) =>
    padL + (points.length === 1 ? plotW / 2 : (idx / (points.length - 1)) * plotW);
  const yScale = (v: number) => padT + (1 - (v - yMin) / Math.max(yMax - yMin, 1e-6)) * plotH;

  const actualPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yScale(p.y_true)}`)
    .join(" ");
  const predPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yScale(p.y_pred)}`)
    .join(" ");

  const hasBand = points.every(
    (p) => typeof p.lower_bound === "number" && typeof p.upper_bound === "number"
  );
  const bandPath = hasBand
    ? [
        ...points.map((p, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yScale(p.upper_bound!)}`),
        ...[...points]
          .reverse()
          .map((p, revI) => `L ${xScale(points.length - 1 - revI)} ${yScale(p.lower_bound!)}`),
        "Z",
      ].join(" ")
    : null;

  const yTicks = Array.from({ length: 5 }, (_, i) => yMin + ((yMax - yMin) * i) / 4);
  const labelStride = Math.max(1, Math.ceil(points.length / 6));
  const activePt = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];
  const errDelta = activePt.y_pred - activePt.y_true;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 text-[12px]">
        <div className="flex items-center gap-5 text-[#a1a1a6]">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-[2px] bg-[#ededed]" />
            Actual speed
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-[2px] bg-[#e5a024]" />
            {modelLabel}
          </span>
          {hasBand && (
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-2.5 rounded-[2px] bg-[#e5a024]/20 border border-[#e5a024]/30" />
              80% interval
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 font-mono text-[12px] tabular-nums">
          <span className="text-[#85858b]">{activePt.target_at.slice(5, 16).replace("T", " ")} UTC</span>
          <span className="text-[#ededed]">Actual {activePt.y_true.toFixed(1)} km/h</span>
          <span className="text-[#e5a024]">Forecast {activePt.y_pred.toFixed(1)} km/h</span>
          <span className={Math.abs(errDelta) <= 3 ? "text-[#4cc38a]" : "text-[#e5484d]"}>
            {errDelta >= 0 ? "+" : ""}
            {errDelta.toFixed(1)} km/h
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label="Actual versus forecasted speed"
      >
        {yTicks.map((tick, idx) => {
          const y = yScale(tick);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="rgba(237,237,237,0.07)"
                strokeWidth={1}
              />
              <text
                x={padL - 10}
                y={y + 4}
                textAnchor="end"
                fill="#85858b"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
              >
                {tick.toFixed(0)}
              </text>
            </g>
          );
        })}

        {points.map((p, i) => {
          if (i % labelStride !== 0 && i !== points.length - 1) return null;
          return (
            <text
              key={p.target_at}
              x={xScale(i)}
              y={height - 12}
              textAnchor="middle"
              fill="#85858b"
              fontSize="11"
              fontFamily="IBM Plex Mono, monospace"
            >
              {p.target_at.slice(11, 16)}
            </text>
          );
        })}

        {bandPath && <path d={bandPath} fill="rgba(229, 160, 36, 0.14)" />}

        <path d={actualPath} fill="none" stroke="#ededed" strokeWidth={2} strokeLinecap="round" />
        <path d={predPath} fill="none" stroke="#e5a024" strokeWidth={2.2} strokeLinecap="round" />

        {hoverIdx !== null && (
          <g>
            <line
              x1={xScale(hoverIdx)}
              y1={padT}
              x2={xScale(hoverIdx)}
              y2={height - padB}
              stroke="rgba(237,237,237,0.22)"
              strokeDasharray="3 3"
            />
            <circle
              cx={xScale(hoverIdx)}
              cy={yScale(points[hoverIdx].y_true)}
              r={4}
              fill="#ededed"
              stroke="#141415"
              strokeWidth={1.5}
            />
            <circle
              cx={xScale(hoverIdx)}
              cy={yScale(points[hoverIdx].y_pred)}
              r={4.5}
              fill="#e5a024"
              stroke="#141415"
              strokeWidth={1.5}
            />
          </g>
        )}

        {points.map((p, i) => {
          const sliceW = plotW / Math.max(points.length, 1);
          return (
            <rect
              key={`h-${p.target_at}-${i}`}
              x={xScale(i) - sliceW / 2}
              y={padT}
              width={Math.max(sliceW, 12)}
              height={plotH}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            />
          );
        })}
      </svg>
    </div>
  );
}
