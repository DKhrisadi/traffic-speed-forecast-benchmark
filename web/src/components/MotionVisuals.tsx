import { Lock, Radio } from "lucide-react";
import { useEffect, useState } from "react";
import { COPY, type Lang } from "../content/i18n";
import { MODEL_META, type RunEntry, type StaticBenchmarkBundle } from "../types";

export function useCountUp(target: number, durationMs = 850, decimals = 0): string {
  const [val, setVal] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setVal(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(target * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setVal(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  if (decimals > 0) {
    return val.toFixed(decimals);
  }
  return Math.round(val).toLocaleString("en-US");
}

/* -------------------------------------------------------------------------- */
/* SLIDE 1: Subtle 3D Isometric Three-Lane Road Telemetry Deck                */
/* -------------------------------------------------------------------------- */
export function RoadTelemetryDeck({ lanes }: { lanes: [string, string, string] }) {
  const laneConfigs = [
    {
      label: lanes[0],
      color: "#5ea3c9",
      speed: "4.6s",
      delay: "0s",
      width: "26%",
      metric: "5.44 km/h",
    },
    {
      label: lanes[1],
      color: "#ededed",
      speed: "3.1s",
      delay: "-1.1s",
      width: "34%",
      metric: "3.58 km/h",
    },
    {
      label: lanes[2],
      color: "#e5a024",
      speed: "2.8s",
      delay: "-0.4s",
      width: "38%",
      metric: "3.58 km/h · #1",
    },
  ];

  return (
    <div className="surface-card rounded-2xl p-4 sm:p-5 overflow-hidden">
      <div className="road-deck-stage relative h-[176px] sm:h-[192px] flex items-center justify-center overflow-hidden rounded-xl bg-[#141415] border border-[rgba(237,237,237,0.06)]">
        {/* Subtle technical grid backdrop */}
        <div
          className="absolute inset-0 opacity-25 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(rgba(237,237,237,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(237,237,237,0.05) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        {/* Tilted 3D highway deck */}
        <div className="road-deck-plane w-[86%] max-w-[540px] rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.14)] p-4 shadow-[0_24px_40px_rgba(0,0,0,0.55)]">
          <div className="space-y-3">
            {laneConfigs.map((lane, idx) => (
              <div
                key={lane.label}
                className="relative h-9 rounded-md bg-[#121214] border border-[rgba(237,237,237,0.07)] overflow-hidden flex items-center"
              >
                {/* Dashed asphalt lane divider */}
                <div
                  className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px opacity-30"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(90deg, rgba(237,237,237,0.5) 0 12px, transparent 12px 24px)",
                  }}
                />
                {/* Moving telemetry pulse */}
                <div
                  className="lane-pulse absolute top-1/2 -translate-y-1/2 h-2 rounded-full"
                  style={{
                    width: lane.width,
                    backgroundColor: lane.color,
                    animationDuration: lane.speed,
                    animationDelay: lane.delay,
                  }}
                />
                {/* Second offset vehicle pulse for continuous flow */}
                <div
                  className="lane-pulse absolute top-1/2 -translate-y-1/2 h-1.5 rounded-full opacity-55"
                  style={{
                    width: "14%",
                    backgroundColor: lane.color,
                    animationDuration: lane.speed,
                    animationDelay: `${-2.1 - idx * 0.4}s`,
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Corner telemetry tag */}
        <div className="absolute top-3 left-3.5 inline-flex items-center gap-1.5 font-mono text-[11px] text-[#85858b]">
          <Radio size={13} strokeWidth={1.5} className="text-[#e5a024]" />
          <span>5-min · 12 sensors · 4 horizons</span>
        </div>
      </div>

      {/* Crisp flat legend strip */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {laneConfigs.map((lane) => (
          <div
            key={lane.label}
            className="surface-inset rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-2 text-[12.5px] text-[#ededed] truncate">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: lane.color }}
              />
              <span className="truncate">{lane.label}</span>
            </span>
            <span className="font-mono text-[11px] text-[#85858b] shrink-0 tabular-nums">
              {lane.metric}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SLIDE 2: Real Data Scale Animated Counters                                 */
/* -------------------------------------------------------------------------- */
export function DataScaleVisual({ data, lang }: { data: StaticBenchmarkBundle; lang: Lang }) {
  const c = COPY[lang].story.slide2;
  const obsCount = useCountUp(data.dataset.total_observations, 900, 0);
  const jktCount = useCountUp(data.jakarta_context.total_segments ?? 14549, 950, 0);
  const quotaCount = useCountUp(2500, 800, 0);

  const cards = [
    {
      value: obsCount,
      suffix: "",
      label: c.stat1Label,
      sub: c.stat1Sub,
      accent: "#e5a024",
    },
    {
      value: jktCount,
      suffix: "",
      label: c.stat2Label,
      sub: c.stat2Sub,
      accent: "#ededed",
    },
    {
      value: quotaCount,
      suffix: "/day",
      label: c.stat3Label,
      sub: c.stat3Sub,
      accent: "#5ea3c9",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {cards.map((card) => (
          <div
            key={card.label}
            className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: card.accent }}
              />
              <span className="text-[12.5px] text-[#a1a1a6]">{card.label}</span>
            </div>
            <div className="font-mono text-[32px] leading-none font-medium tracking-[-0.02em] text-[#ededed] tabular-nums">
              {card.value}
              {card.suffix && (
                <span className="text-[14px] text-[#85858b] ml-1">{card.suffix}</span>
              )}
            </div>
            <p className="text-[12.5px] leading-[1.5] text-[#85858b]">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* 5-min sampling cadence indicator */}
      <div className="surface-inset rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-mono text-[11.5px] text-[#a1a1a6]">
          <span className="text-[#e5a024]">DOI</span>
          <span>{data.dataset.source_doi}</span>
          <span className="text-[#525258]">·</span>
          <span>{data.jakarta_context.doi ?? "10.5281/zenodo.18650760"}</span>
        </div>
        <div className="flex items-center gap-1" aria-hidden="true">
          {Array.from({ length: 16 }).map((_, i) => (
            <span
              key={i}
              className="w-1 rounded-full bg-[#2b2b30]"
              style={{
                height: `${8 + ((i * 7) % 12)}px`,
                backgroundColor: i >= 12 ? "#e5a024" : i >= 9 ? "#5ea3c9" : "#323238",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SLIDE 3: Chronological Split & Time-Barrier Visual                         */
/* -------------------------------------------------------------------------- */
export function ChronologicalSplitVisual({
  data,
  lang,
}: {
  data: StaticBenchmarkBundle;
  lang: Lang;
}) {
  const c = COPY[lang].story.slide3;
  const trainEnd = data.dataset.split.train_end?.slice(0, 16).replace("T", " ") ?? "2017-01-10 19:05";
  const valEnd = data.dataset.split.val_end?.slice(0, 16).replace("T", " ") ?? "2017-01-12 21:30";

  return (
    <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Timeline bar */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between font-mono text-[11.5px] text-[#85858b]">
          <span>t = 0</span>
          <span className="inline-flex items-center gap-1.5 text-[#e5a024]">
            <Lock size={12} strokeWidth={1.5} />
            <span>{lang === "id" ? "Batas waktu ketat" : "Strict time barrier"}</span>
          </span>
          <span>t = 14d</span>
        </div>

        <div className="flex gap-1.5 h-12">
          <div
            className="w-[70%] bar-grow rounded-lg bg-[#232327] border border-[rgba(237,237,237,0.12)] px-3 flex items-center justify-between overflow-hidden"
            style={{ animationDelay: "0ms" }}
          >
            <span className="text-[12.5px] font-medium text-[#ededed] truncate">
              {c.trainLabel}
            </span>
            <span className="hidden sm:inline font-mono text-[11px] text-[#85858b]">70%</span>
          </div>
          <div
            className="w-[15%] bar-grow rounded-lg bg-[#5ea3c9]/15 border border-[#5ea3c9]/45 px-2 flex items-center justify-center overflow-hidden"
            style={{ animationDelay: "140ms" }}
          >
            <span className="font-mono text-[11.5px] text-[#5ea3c9] font-medium truncate">
              15% Val
            </span>
          </div>
          <div
            className="w-[15%] bar-grow rounded-lg bg-[#e5a024]/18 border border-[#e5a024]/55 px-2 flex items-center justify-center overflow-hidden"
            style={{ animationDelay: "280ms" }}
          >
            <span className="font-mono text-[11.5px] text-[#e5a024] font-medium truncate">
              15% Test
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-mono text-[11px] text-[#85858b] tabular-nums">
          <div>
            <span className="text-[#ededed]">{c.trainLabel}</span>
            <div>≤ {trainEnd} UTC</div>
          </div>
          <div>
            <span className="text-[#5ea3c9]">{c.valLabel}</span>
            <div>≤ {valEnd} UTC</div>
          </div>
          <div>
            <span className="text-[#e5a024]">{c.testLabel}</span>
            <div>&gt; {valEnd} UTC ({data.dataset.split.n_eval_rows ?? 576} pairs)</div>
          </div>
        </div>
      </div>

      {/* 3 crisp rules */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[rgba(237,237,237,0.07)]">
        {c.rules.map((rule, idx) => (
          <div key={idx} className="surface-inset rounded-xl p-3.5 flex items-start gap-2.5">
            <span className="font-mono text-[11px] text-[#e5a024] mt-0.5 shrink-0">
              0{idx + 1}
            </span>
            <p className="text-[13px] leading-[1.55] text-[#c2c2c7]">{rule}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SLIDE 4: Three Contenders Animated Signal Flow SVG                         */
/* -------------------------------------------------------------------------- */
export function ThreeTrackFlowVisual({ lang }: { lang: Lang }) {
  const inputLabel = lang === "id" ? "Data 5-menit" : "5-min Road Data";
  const subInput = lang === "id" ? "48.384 observasi" : "48,384 readings";

  return (
    <div className="surface-card rounded-2xl p-4 sm:p-5 overflow-hidden">
      <svg
        viewBox="0 0 840 190"
        className="w-full h-auto block select-none"
        role="img"
        aria-label={
          lang === "id"
            ? "Diagram alur tiga model: Framework, Custom, dan Hybrid"
            : "Flow diagram of three approaches: Framework, Custom, and Hybrid"
        }
      >
        {/* Animated signal wires */}
        {/* Input -> Framework */}
        <path
          d="M 176 95 C 235 95, 240 36, 304 36"
          fill="none"
          stroke="#5ea3c9"
          strokeWidth="1.8"
          className="animate-dash-flow"
        />
        {/* Input -> Custom */}
        <path
          d="M 176 95 L 304 95"
          fill="none"
          stroke="#ededed"
          strokeWidth="1.8"
          className="animate-dash-flow"
        />
        {/* Input -> Hybrid direct */}
        <path
          d="M 176 95 C 235 95, 240 154, 304 154"
          fill="none"
          stroke="rgba(229,160,36,0.45)"
          strokeWidth="1.5"
          className="animate-dash-flow"
        />
        {/* Framework -> Hybrid merge */}
        <path
          d="M 520 36 C 584 36, 584 128, 636 128"
          fill="none"
          stroke="#5ea3c9"
          strokeWidth="1.8"
          className="animate-dash-flow"
        />
        {/* Custom -> Hybrid merge */}
        <path
          d="M 520 95 C 580 95, 580 146, 636 146"
          fill="none"
          stroke="#ededed"
          strokeWidth="1.8"
          className="animate-dash-flow"
        />
        {/* Hybrid node line */}
        <path
          d="M 520 156 C 578 156, 578 164, 636 164"
          fill="none"
          stroke="#e5a024"
          strokeWidth="2"
          className="animate-dash-flow"
        />

        {/* Shared Input Node */}
        <rect
          x="14"
          y="61"
          width="162"
          height="68"
          rx="12"
          fill="#141415"
          stroke="rgba(237,237,237,0.16)"
          strokeWidth="1.2"
        />
        <text
          x="95"
          y="89"
          textAnchor="middle"
          fill="#ededed"
          fontSize="13"
          fontWeight="500"
          fontFamily="IBM Plex Sans, sans-serif"
        >
          {inputLabel}
        </text>
        <text
          x="95"
          y="109"
          textAnchor="middle"
          fill="#85858b"
          fontSize="11"
          fontFamily="IBM Plex Mono, monospace"
        >
          {subInput}
        </text>

        {/* Framework Box */}
        <rect
          x="304"
          y="12"
          width="216"
          height="48"
          rx="10"
          fill="#141415"
          stroke="rgba(94,163,201,0.55)"
          strokeWidth="1.2"
        />
        <circle cx="322" cy="36" r="4" fill="#5ea3c9" />
        <text
          x="336"
          y="33"
          fill="#ededed"
          fontSize="12.5"
          fontWeight="500"
          fontFamily="IBM Plex Sans, sans-serif"
        >
          Framework · AutoTheta
        </text>
        <text
          x="336"
          y="49"
          fill="#85858b"
          fontSize="10.5"
          fontFamily="IBM Plex Mono, monospace"
        >
          StatsForecast · per-sensor
        </text>

        {/* Custom Box */}
        <rect
          x="304"
          y="71"
          width="216"
          height="48"
          rx="10"
          fill="#141415"
          stroke="rgba(237,237,237,0.35)"
          strokeWidth="1.2"
        />
        <circle cx="322" cy="95" r="4" fill="#ededed" />
        <text
          x="336"
          y="92"
          fill="#ededed"
          fontSize="12.5"
          fontWeight="500"
          fontFamily="IBM Plex Sans, sans-serif"
        >
          Custom · LightGBM
        </text>
        <text
          x="336"
          y="108"
          fill="#85858b"
          fontSize="10.5"
          fontFamily="IBM Plex Mono, monospace"
        >
          causal lags + rush-hour
        </text>

        {/* Hybrid Embed Staging */}
        <rect
          x="304"
          y="130"
          width="216"
          height="48"
          rx="10"
          fill="#141415"
          stroke="rgba(229,160,36,0.45)"
          strokeWidth="1.2"
        />
        <circle cx="322" cy="154" r="4" fill="#e5a024" />
        <text
          x="336"
          y="151"
          fill="#ededed"
          fontSize="12.5"
          fontWeight="500"
          fontFamily="IBM Plex Sans, sans-serif"
        >
          Hybrid Embed
        </text>
        <text
          x="336"
          y="167"
          fill="#85858b"
          fontSize="10.5"
          fontFamily="IBM Plex Mono, monospace"
        >
          Fusion &amp; Residual paths
        </text>

        {/* Output Hybrid Box */}
        <rect
          x="636"
          y="112"
          width="190"
          height="66"
          rx="12"
          fill="rgba(229,160,36,0.1)"
          stroke="#e5a024"
          strokeWidth="1.5"
        />
        <text
          x="731"
          y="141"
          textAnchor="middle"
          fill="#ededed"
          fontSize="13"
          fontWeight="500"
          fontFamily="IBM Plex Sans, sans-serif"
        >
          Hybrid Output
        </text>
        <text
          x="731"
          y="161"
          textAnchor="middle"
          fill="#e5a024"
          fontSize="11"
          fontFamily="IBM Plex Mono, monospace"
        >
          Framework + Custom
        </text>
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SLIDE 5: Winner Odometer + 6-Model Animated Race Bars                      */
/* -------------------------------------------------------------------------- */
export function WinnerRaceBars({ runs, lang }: { runs: RunEntry[]; lang: Lang }) {
  const c = COPY[lang].story.slide5;
  const sorted = [...runs].sort(
    (a, b) => (a.overall_metrics.mae ?? 99) - (b.overall_metrics.mae ?? 99)
  );
  const maxMae = Math.max(...sorted.map((r) => r.overall_metrics.mae ?? 1), 1);

  const winnerMae = useCountUp(sorted[0]?.overall_metrics.mae ?? 3.576, 900, 3);
  const runnerMae = useCountUp(sorted[1]?.overall_metrics.mae ?? 3.58, 950, 3);

  return (
    <div className="space-y-4">
      {/* Top 2 Hero Callouts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="surface-card rounded-2xl p-5 border-l-2 border-l-[#e5a024]">
          <div className="font-mono text-[11.5px] text-[#e5a024]">#1 · Hybrid Fusion</div>
          <div className="mt-2 font-mono text-[38px] leading-none font-medium tracking-[-0.03em] text-[#ededed] tabular-nums">
            {winnerMae} <span className="text-[15px] text-[#85858b]">km/h</span>
          </div>
          <p className="mt-2.5 text-[13px] leading-[1.55] text-[#a1a1a6]">{c.winnerSub}</p>
        </div>

        <div className="surface-card rounded-2xl p-5 border-l-2 border-l-[#ededed]">
          <div className="font-mono text-[11.5px] text-[#a1a1a6]">#2 · Custom LightGBM</div>
          <div className="mt-2 font-mono text-[38px] leading-none font-medium tracking-[-0.03em] text-[#ededed] tabular-nums">
            {runnerMae} <span className="text-[15px] text-[#85858b]">km/h</span>
          </div>
          <p className="mt-2.5 text-[13px] leading-[1.55] text-[#a1a1a6]">{c.runnerSub}</p>
        </div>
      </div>

      {/* 6-Model Race Bars */}
      <div className="surface-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between text-[11.5px] font-mono text-[#85858b]">
          <span>MAE — {c.unit}</span>
          <span>p95</span>
        </div>

        <div className="space-y-2.5">
          {sorted.map((run, idx) => {
            const meta = MODEL_META[run.role_key];
            const mae = run.overall_metrics.mae ?? 0;
            const pct = Math.max(10, (mae / maxMae) * 100);
            const isFirst = idx === 0;

            return (
              <div
                key={run.role_key}
                className={`rounded-xl px-3.5 py-2.5 ${
                  isFirst
                    ? "bg-[#232325] border border-[rgba(229,160,36,0.32)]"
                    : "surface-inset"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[13px] mb-1.5">
                  <div className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className={`font-mono text-[11px] w-5 shrink-0 ${
                        isFirst ? "text-[#e5a024]" : "text-[#85858b]"
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="text-[#ededed] font-medium truncate">{meta.shortLabel}</span>
                  </div>
                  <div className="inline-flex items-center gap-4 font-mono text-[12px] shrink-0 tabular-nums">
                    <span className={isFirst ? "text-[#e5a024] font-medium" : "text-[#ededed]"}>
                      {mae.toFixed(3)} km/h
                    </span>
                    <span className="text-[#85858b] w-16 text-right">
                      {run.operational.infer_p95_ms.toFixed(0)} ms
                    </span>
                  </div>
                </div>

                <div className="h-1.5 rounded-full bg-[#19191b] overflow-hidden">
                  <div
                    className="h-full rounded-full bar-grow"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: meta.color,
                      animationDelay: `${idx * 75}ms`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <p className="pt-2 text-[12.5px] leading-[1.55] text-[#85858b]">{c.barsCaption}</p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SLIDE 6: Hybrid Fusion vs Hybrid Residual Weight Split                     */
/* -------------------------------------------------------------------------- */
export function HybridWeightSplitVisual({ runs, lang }: { runs: RunEntry[]; lang: Lang }) {
  const c = COPY[lang].story.slide6;
  const fusionRun = runs.find((r) => r.role_key === "hybrid_fusion");
  const customW = Number(fusionRun?.parameters?.custom_weight ?? 0.9864) * 100;
  const fwW = Number(fusionRun?.parameters?.framework_weight ?? 0.0136) * 100;

  return (
    <div className="space-y-4">
      {/* Stacked Weight Visualizer */}
      <div className="surface-card rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[12px]">
          <span className="text-[#ededed]">
            {c.weightCustom} · {customW.toFixed(2)}%
          </span>
          <span className="text-[#5ea3c9]">
            {c.weightFramework} · {fwW.toFixed(2)}%
          </span>
        </div>

        <div className="h-5 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.08)] overflow-hidden flex">
          <div
            className="h-full bg-[#ededed] bar-grow"
            style={{ width: `${Math.max(92, customW)}%` }}
          />
          <div
            className="h-full bg-[#5ea3c9] bar-grow"
            style={{ width: `${Math.max(4, fwW)}%`, animationDelay: "180ms" }}
          />
        </div>
      </div>

      {/* Fusion vs Residual Contrast Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="surface-card rounded-2xl p-5 border-t-2 border-t-[#e5a024] space-y-2.5">
          <div className="font-mono text-[12px] text-[#e5a024]">{c.fusionTitle}</div>
          <p className="text-[14px] leading-[1.65] text-[#c2c2c7]">{c.fusionBody}</p>
        </div>

        <div className="surface-card rounded-2xl p-5 border-t-2 border-t-[#d47276] space-y-2.5">
          <div className="font-mono text-[12px] text-[#d47276]">{c.residualTitle}</div>
          <p className="text-[14px] leading-[1.65] text-[#c2c2c7]">{c.residualBody}</p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SLIDE 7: Self-Drawing Multi-Horizon Divergence Curves                      */
/* -------------------------------------------------------------------------- */
export function MiniHorizonDrawChart({ runs, lang }: { runs: RunEntry[]; lang: Lang }) {
  const c = COPY[lang].story.slide7;
  const horizons = [3, 6, 12, 24];
  const keys = ["framework", "baseline_persistence", "custom", "hybrid_fusion"] as const;

  const selected = keys
    .map((k) => runs.find((r) => r.role_key === k))
    .filter((r): r is RunEntry => Boolean(r));

  const vals: number[] = [];
  for (const r of selected) {
    for (const h of horizons) {
      const v = r.metrics_by_horizon[String(h)]?.mae;
      if (Number.isFinite(v)) vals.push(v);
    }
  }

  const yMin = Math.max(0, Math.min(...vals) - 0.6);
  const yMax = Math.max(...vals) + 0.8;

  const width = 760;
  const height = 240;
  const padL = 52;
  const padR = 92;
  const padT = 22;
  const padB = 38;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xScale = (min: number) => padL + ((min - 15) / (120 - 15)) * plotW;
  const yScale = (v: number) => padT + (1 - (v - yMin) / Math.max(yMax - yMin, 1)) * plotH;

  const yTicks = [2, 4, 6, 8].filter((t) => t >= yMin - 0.5 && t <= yMax + 0.5);

  return (
    <div className="surface-card rounded-2xl p-5 space-y-4">
      <div className="font-mono text-[11.5px] text-[#85858b]">{c.axisCaption}</div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label={c.axisCaption}
      >
        {yTicks.map((tick) => {
          const y = yScale(tick);
          return (
            <g key={tick}>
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

        {horizons.map((h) => {
          const x = xScale(h * 5);
          return (
            <g key={h}>
              <line
                x1={x}
                y1={padT}
                x2={x}
                y2={height - padB}
                stroke="rgba(237,237,237,0.04)"
              />
              <text
                x={x}
                y={height - 12}
                textAnchor="middle"
                fill="#85858b"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
              >
                +{h * 5}m
              </text>
            </g>
          );
        })}

        {selected.map((run, sIdx) => {
          const meta = MODEL_META[run.role_key];
          const pts = horizons.map((h) => ({
            x: xScale(h * 5),
            y: yScale(run.metrics_by_horizon[String(h)]?.mae ?? 0),
            v: run.metrics_by_horizon[String(h)]?.mae ?? 0,
          }));
          const pathD = pts
            .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join(" ");
          const last = pts[pts.length - 1];
          const isDashed = run.role_key === "baseline_persistence";
          const yLabelOffset =
            run.role_key === "custom" ? -10 : run.role_key === "hybrid_fusion" ? 12 : 4;

          return (
            <g key={run.role_key}>
              <path
                d={pathD}
                fill="none"
                stroke={meta.color}
                strokeWidth={run.role_key === "hybrid_fusion" ? 2.8 : isDashed ? 1.5 : 2}
                strokeDasharray={isDashed ? "4 4" : undefined}
                strokeLinecap="round"
                className={isDashed ? undefined : "animate-draw-curve"}
                style={isDashed ? { opacity: 0.6 } : { animationDelay: `${sIdx * 120}ms` }}
              />
              <circle
                cx={last.x}
                cy={last.y}
                r={run.role_key === "hybrid_fusion" ? 4.5 : 3}
                fill={meta.color}
              />
              <text
                x={last.x + 10}
                y={last.y + yLabelOffset}
                fill={meta.color}
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
              >
                {last.v.toFixed(2)} {run.role_key === "hybrid_fusion" ? "#1" : ""}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[rgba(237,237,237,0.07)] text-[13px] text-[#a1a1a6]">
        <div className="surface-inset rounded-xl px-3.5 py-2.5">{c.shortNote}</div>
        <div className="surface-inset rounded-xl px-3.5 py-2.5 border-l-2 border-l-[#e5a024]">
          {c.longNote}
        </div>
      </div>
    </div>
  );
}
