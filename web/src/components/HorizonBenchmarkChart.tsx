import { useMemo, useState } from "react";
import type { Lang } from "../content/i18n";
import { MODEL_META, type RunEntry } from "../types";

interface HorizonBenchmarkChartProps {
  runs: RunEntry[];
  metric: "mae" | "rmse" | "wape";
  selectedKey: string | null;
  onSelectKey: (key: string | null) => void;
  lang: Lang;
}

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const mx = (p0.x + p1.x) / 2;
    d += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function HorizonBenchmarkChart({
  runs,
  metric,
  selectedKey,
  onSelectKey,
  lang,
}: HorizonBenchmarkChartProps) {
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);
  const minUnit = lang === "id" ? "mnt" : "m";

  const { horizons, series, yMin, yMax } = useMemo(() => {
    const hSet = new Set<number>();
    for (const r of runs) {
      for (const k of Object.keys(r.metrics_by_horizon)) hSet.add(Number(k));
    }
    const sortedH = [...hSet].sort((a, b) => a - b);

    const allVals: number[] = [];
    const built = runs.map((run) => {
      const meta = MODEL_META[run.role_key] ?? {
        shortLabel: run.model_name,
        color: "#85858b",
        isMainThree: false,
      };
      const pts = sortedH.map((h) => {
        const v = run.metrics_by_horizon?.[String(h)]?.[metric] ?? NaN;
        if (Number.isFinite(v)) allVals.push(v);
        return { h, minutes: h * 5, v };
      });
      return { run, meta, points: pts };
    });

    const minRaw = allVals.length ? Math.min(...allVals) : 0;
    const maxRaw = allVals.length ? Math.max(...allVals) : 10;
    const pad = (maxRaw - minRaw) * 0.14 || 1;
    return {
      horizons: sortedH,
      series: built,
      yMin: Math.max(0, minRaw - pad),
      yMax: maxRaw + pad,
    };
  }, [runs, metric]);

  const width = 760;
  const height = 320;
  const padL = 56;
  const padR = 24;
  const padT = 18;
  const padB = 38;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const minMin = horizons[0] ? horizons[0] * 5 : 15;
  const maxMin = horizons.length ? horizons[horizons.length - 1] * 5 : 120;

  const xScale = (minutes: number) =>
    padL + ((minutes - minMin) / Math.max(maxMin - minMin, 1)) * plotW;
  const yScale = (v: number) => padT + (1 - (v - yMin) / Math.max(yMax - yMin, 1e-6)) * plotH;

  const yTicks = Array.from({ length: 5 }, (_, i) => yMin + ((yMax - yMin) * i) / 4);
  const unitSuffix = metric === "wape" ? "%" : " km/h";
  const formatVal = (v: number) => (metric === "wape" ? (v * 100).toFixed(2) : v.toFixed(2));
  const activeStep = hoveredStep ?? horizons[horizons.length - 1] ?? 24;

  return (
    <div className="flex flex-col gap-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label={
          lang === "id"
            ? "Grafik perbandingan error lintas horizon prediksi"
            : "Multi-horizon forecast error comparison chart"
        }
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
                {formatVal(tick)}
              </text>
            </g>
          );
        })}

        {horizons.map((h) => {
          const x = xScale(h * 5);
          const isHovered = hoveredStep === h;
          return (
            <g key={h}>
              <line
                x1={x}
                y1={padT}
                x2={x}
                y2={height - padB}
                stroke={isHovered ? "rgba(229,160,36,0.35)" : "rgba(237,237,237,0.04)"}
                strokeDasharray={isHovered ? "3 3" : undefined}
              />
              <text
                x={x}
                y={height - 12}
                textAnchor="middle"
                fill={isHovered ? "#ededed" : "#85858b"}
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
              >
                +{h * 5} {minUnit}
              </text>
            </g>
          );
        })}

        {series.map(({ run, meta, points }) => {
          const coords = points
            .filter((p) => Number.isFinite(p.v))
            .map((p) => ({ x: xScale(p.minutes), y: yScale(p.v), h: p.h }));
          const isFocused = selectedKey ? selectedKey === run.role_key : meta.isMainThree;
          const opacity = selectedKey ? (isFocused ? 1 : 0.2) : meta.isMainThree ? 0.96 : 0.52;
          const strokeWidth =
            selectedKey === run.role_key
              ? 2.8
              : run.role_key === "hybrid_fusion"
                ? 2.5
                : meta.isMainThree
                  ? 1.9
                  : 1.3;

          return (
            <g
              key={run.role_key}
              style={{ opacity, transition: "opacity 160ms cubic-bezier(0.22,1,0.36,1)" }}
            >
              <path
                d={smoothPath(coords)}
                fill="none"
                stroke={meta.color}
                strokeWidth={strokeWidth}
                strokeDasharray={meta.isMainThree ? undefined : "4 4"}
                strokeLinecap="round"
              />
              {coords.map((pt) => (
                <circle
                  key={pt.h}
                  cx={pt.x}
                  cy={pt.y}
                  r={hoveredStep === pt.h && isFocused ? 5 : meta.isMainThree ? 3.5 : 2.5}
                  fill={meta.color}
                  stroke="#19191b"
                  strokeWidth={1.5}
                />
              ))}
            </g>
          );
        })}

        {horizons.map((h) => {
          const x = xScale(h * 5);
          return (
            <rect
              key={`hit-${h}`}
              x={x - 42}
              y={padT}
              width={84}
              height={plotH}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoveredStep(h)}
              onMouseLeave={() => setHoveredStep(null)}
            />
          );
        })}
      </svg>

      {/* Interactive legend with exact horizon readout */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 border-t border-[rgba(237,237,237,0.08)]">
        <span className="font-mono text-[11px] text-[#85858b]">
          Horizon +{activeStep * 5} {minUnit}:
        </span>
        {series.map(({ run, meta }) => {
          const val = run.metrics_by_horizon?.[String(activeStep)]?.[metric];
          const isSelected = selectedKey === run.role_key;
          return (
            <button
              key={run.role_key}
              type="button"
              onClick={() => onSelectKey(isSelected ? null : run.role_key)}
              className={`focus-ring inline-flex items-center gap-2 text-[12px] rounded-md px-2 py-1 transition-colors duration-150 ${
                isSelected
                  ? "bg-[#232325] text-[#ededed]"
                  : "text-[#a1a1a6] hover:text-[#ededed] hover:bg-[#232325]/60"
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: meta.color }}
              />
              <span>{meta.shortLabel}</span>
              <span className="font-mono text-[#ededed] tabular-nums">
                {val !== undefined ? `${formatVal(val)}${unitSuffix}` : "—"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
