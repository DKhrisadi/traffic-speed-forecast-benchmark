import { useState } from "react";
import { COPY, type Lang } from "../content/i18n";
import type { OverlayPoint } from "../types";

interface ForecastCompareChartProps {
  points: OverlayPoint[];
  lang: Lang;
  visible: {
    framework: boolean;
    custom: boolean;
    hybrid_fusion: boolean;
    hybrid_residual: boolean;
    band: "none" | "custom" | "framework";
  };
}

export function ForecastCompareChart({ points, lang, visible }: ForecastCompareChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="h-[320px] flex items-center justify-center text-[13px] text-[#85858b]">
        {lang === "id"
          ? "Data sampel prediksi tidak tersedia untuk pilihan ini"
          : "No forecast sample available for this selection"}
      </div>
    );
  }

  const width = 880;
  const height = 340;
  const padL = 52;
  const padR = 20;
  const padT = 18;
  const padB = 36;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const vals: number[] = [];
  for (const p of points) {
    vals.push(p.actual);
    if (visible.framework && p.framework !== undefined) vals.push(p.framework);
    if (visible.custom && p.custom !== undefined) vals.push(p.custom);
    if (visible.hybrid_fusion && p.hybrid_fusion !== undefined) vals.push(p.hybrid_fusion);
    if (visible.hybrid_residual && p.hybrid_residual !== undefined) vals.push(p.hybrid_residual);
    if (visible.band === "custom" && p.custom_lo !== undefined && p.custom_hi !== undefined) {
      vals.push(p.custom_lo, p.custom_hi);
    }
    if (
      visible.band === "framework" &&
      p.framework_lo !== undefined &&
      p.framework_hi !== undefined
    ) {
      vals.push(p.framework_lo, p.framework_hi);
    }
  }

  const minRaw = Math.min(...vals);
  const maxRaw = Math.max(...vals);
  const margin = (maxRaw - minRaw) * 0.12 || 4;
  const yMin = Math.max(0, minRaw - margin);
  const yMax = maxRaw + margin;

  const xScale = (i: number) =>
    padL + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const yScale = (v: number) => padT + (1 - (v - yMin) / Math.max(yMax - yMin, 1e-6)) * plotH;

  const buildLine = (getter: (p: OverlayPoint) => number | undefined) => {
    const parts: string[] = [];
    points.forEach((p, i) => {
      const v = getter(p);
      if (v === undefined) return;
      parts.push(`${parts.length === 0 ? "M" : "L"} ${xScale(i)} ${yScale(v)}`);
    });
    return parts.join(" ");
  };

  const buildBand = (
    loGetter: (p: OverlayPoint) => number | undefined,
    hiGetter: (p: OverlayPoint) => number | undefined
  ) => {
    if (!points.every((p) => loGetter(p) !== undefined && hiGetter(p) !== undefined)) return null;
    const upper = points.map((p, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yScale(hiGetter(p)!)}`);
    const lower = [...points]
      .reverse()
      .map((p, rev) => `L ${xScale(points.length - 1 - rev)} ${yScale(loGetter(p)!)}`);
    return [...upper, ...lower, "Z"].join(" ");
  };

  const bandPath =
    visible.band === "custom"
      ? buildBand(
          (p) => p.custom_lo,
          (p) => p.custom_hi
        )
      : visible.band === "framework"
        ? buildBand(
            (p) => p.framework_lo,
            (p) => p.framework_hi
          )
        : null;

  const yTicks = Array.from({ length: 5 }, (_, i) => yMin + ((yMax - yMin) * i) / 4);
  const stride = Math.max(1, Math.ceil(points.length / 6));
  const activePt = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="space-y-4">
      {/* Live hover telemetry strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] font-mono tabular-nums bg-[#141415] border border-[rgba(237,237,237,0.07)] rounded-[10px] px-4 py-2.5">
        <span className="text-[#85858b]">
          Target {activePt.target_at.slice(5, 16).replace("T", " ")} UTC
        </span>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="text-[#a1a1a6]">
            {COPY[lang].tech.actualLabel}{" "}
            <strong className="text-[#ededed] font-medium">{activePt.actual.toFixed(1)}</strong>
          </span>
          {visible.framework && activePt.framework !== undefined && (
            <span className="text-[#5ea3c9]">Framework {activePt.framework.toFixed(1)}</span>
          )}
          {visible.custom && activePt.custom !== undefined && (
            <span className="text-[#ededed]">Custom {activePt.custom.toFixed(1)}</span>
          )}
          {visible.hybrid_fusion && activePt.hybrid_fusion !== undefined && (
            <span className="text-[#e5a024]">Hybrid Fusion {activePt.hybrid_fusion.toFixed(1)}</span>
          )}
          {visible.hybrid_residual && activePt.hybrid_residual !== undefined && (
            <span className="text-[#d47276]">
              Hybrid Residual {activePt.hybrid_residual.toFixed(1)}
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label={
          lang === "id"
            ? "Perbandingan kecepatan aktual terhadap Framework, Custom, dan Hybrid"
            : "Actual observed speed versus Framework, Custom, and Hybrid predictions"
        }
      >
        {yTicks.map((tick, i) => {
          const y = yScale(tick);
          return (
            <g key={i}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="rgba(237,237,237,0.07)"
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
          if (i % stride !== 0 && i !== points.length - 1) return null;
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

        {bandPath && (
          <path
            d={bandPath}
            fill={
              visible.band === "framework"
                ? "rgba(94, 163, 201, 0.14)"
                : "rgba(237, 237, 237, 0.11)"
            }
          />
        )}

        {/* Actual observed speed (dashed off-white baseline reference) */}
        <path
          d={buildLine((p) => p.actual)}
          fill="none"
          stroke="#a1a1a6"
          strokeWidth={1.8}
          strokeDasharray="5 4"
        />

        {visible.framework && (
          <path
            d={buildLine((p) => p.framework)}
            fill="none"
            stroke="#5ea3c9"
            strokeWidth={1.9}
            strokeLinecap="round"
          />
        )}
        {visible.hybrid_residual && (
          <path
            d={buildLine((p) => p.hybrid_residual)}
            fill="none"
            stroke="#d47276"
            strokeWidth={1.7}
            strokeLinecap="round"
          />
        )}
        {visible.custom && (
          <path
            d={buildLine((p) => p.custom)}
            fill="none"
            stroke="#ededed"
            strokeWidth={2}
            strokeLinecap="round"
          />
        )}
        {visible.hybrid_fusion && (
          <path
            d={buildLine((p) => p.hybrid_fusion)}
            fill="none"
            stroke="#e5a024"
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        )}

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
              cy={yScale(points[hoverIdx].actual)}
              r={4}
              fill="#a1a1a6"
              stroke="#141415"
              strokeWidth={1.5}
            />
            {visible.hybrid_fusion && points[hoverIdx].hybrid_fusion !== undefined && (
              <circle
                cx={xScale(hoverIdx)}
                cy={yScale(points[hoverIdx].hybrid_fusion!)}
                r={4.5}
                fill="#e5a024"
                stroke="#141415"
                strokeWidth={1.5}
              />
            )}
          </g>
        )}

        {points.map((p, i) => {
          const sliceW = plotW / Math.max(points.length, 1);
          return (
            <rect
              key={`hit-${p.target_at}-${i}`}
              x={xScale(i) - sliceW / 2}
              y={padT}
              width={Math.max(sliceW, 14)}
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
