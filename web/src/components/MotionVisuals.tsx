import { Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { COPY, type Lang } from "../content/i18n";
import { MODEL_META, type RunEntry, type StaticBenchmarkBundle } from "../types";

export function useCountUp(target: number, durationMs = 800, decimals = 0): string {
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
/* SLIDE 1: Editorial Isometric 3-Lane Road Slab on Matte Dark Ground         */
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
    <div className="paper-frame rounded-xl overflow-hidden">
      <div className="road-deck-stage relative h-[180px] sm:h-[196px] flex items-center justify-center overflow-hidden bg-[#121214]">
        {/* Quiet grid lines */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(rgba(237,237,237,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(237,237,237,0.035) 1px, transparent 1px)",
            backgroundSize: "26px 26px",
          }}
        />

        {/* Matte dark asphalt road slab */}
        <div className="road-deck-plane w-[84%] max-w-[520px] rounded-lg bg-[#1d1d20] border border-[rgba(237,237,237,0.14)] p-3.5 shadow-[0_22px_36px_rgba(0,0,0,0.55)]">
          <div className="space-y-2.5">
            {laneConfigs.map((lane, idx) => (
              <div
                key={lane.label}
                className="relative h-8 rounded bg-[#131315] border border-[rgba(237,237,237,0.06)] overflow-hidden flex items-center"
              >
                <div
                  className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px opacity-30"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(90deg, rgba(237,237,237,0.5) 0 12px, transparent 12px 24px)",
                  }}
                />
                <div
                  className="lane-pulse absolute top-1/2 -translate-y-1/2 h-1.5 rounded-full"
                  style={{
                    width: lane.width,
                    backgroundColor: lane.color,
                    animationDuration: lane.speed,
                    animationDelay: lane.delay,
                  }}
                />
                <div
                  className="lane-pulse absolute top-1/2 -translate-y-1/2 h-1 rounded-full opacity-55"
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

        <div className="absolute top-3 left-4 font-mono text-[11px] text-[#85858b]">
          5-min · 12 sensors · +15m to +120m
        </div>
      </div>

      {/* Flat divided editorial strip — zero nested cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[rgba(237,237,237,0.08)] bg-[#19191b]">
        {laneConfigs.map((lane) => (
          <div
            key={lane.label}
            className="px-4 py-3 flex items-center justify-between gap-2 text-[12.5px]"
          >
            <span className="inline-flex items-center gap-2 text-[#ededed] font-medium">
              <span
                className="w-2.5 h-0.5 shrink-0"
                style={{ backgroundColor: lane.color }}
              />
              <span>{lane.label}</span>
            </span>
            <span className="font-mono text-[11.5px] text-[#a1a1a6] tabular-nums">
              {lane.metric}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SLIDE 2: Open Editorial Typographic Stat Strip (Zero Card Soup)            */
/* -------------------------------------------------------------------------- */
export function DataScaleVisual({ data, lang }: { data: StaticBenchmarkBundle; lang: Lang }) {
  const c = COPY[lang].story.slide2;
  const obsCount = useCountUp(data.dataset.total_observations, 850, 0);
  const jktCount = useCountUp(data.jakarta_context.total_segments ?? 14549, 900, 0);
  const quotaCount = useCountUp(2500, 750, 0);

  const stats = [
    { value: obsCount, suffix: "", label: c.stat1Label, sub: c.stat1Sub, accent: "#e5a024" },
    { value: jktCount, suffix: "", label: c.stat2Label, sub: c.stat2Sub, accent: "#ededed" },
    {
      value: quotaCount,
      suffix: lang === "id" ? "/hari" : "/day",
      label: c.stat3Label,
      sub: c.stat3Sub,
      accent: "#5ea3c9",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="border-y border-[rgba(237,237,237,0.1)] py-6 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x md:divide-[rgba(237,237,237,0.09)]">
        {stats.map((st, idx) => (
          <div
            key={st.label}
            className={`${idx === 0 ? "md:pr-6" : idx === 1 ? "md:px-6" : "md:pl-6"} space-y-2`}
          >
            <div
              className="font-display text-[38px] leading-none font-medium tracking-[-0.02em] tabular-nums"
              style={{ color: st.accent }}
            >
              {st.value}
              {st.suffix && (
                <span className="font-sans text-[14px] font-normal text-[#85858b] ml-1">
                  {st.suffix}
                </span>
              )}
            </div>
            <div className="text-[13.5px] font-medium text-[#ededed]">{st.label}</div>
            <p className="text-[13px] leading-[1.55] text-[#a1a1a6]">{st.sub}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11.5px] text-[#85858b]">
        <span>
          DOI {data.dataset.source_doi} · {data.jakarta_context.doi ?? "10.5281/zenodo.18650760"}
        </span>
        <span>Open-Meteo · TomTom Flow v4 · HERE v7</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SLIDE 3: Pixel-Aligned Proportional 70 / 15 / 15 Chronological Timeline    */
/* -------------------------------------------------------------------------- */
export function ChronologicalSplitVisual({
  data,
  lang,
}: {
  data: StaticBenchmarkBundle;
  lang: Lang;
}) {
  const c = COPY[lang].story.slide3;
  const nPairs = data.dataset.split.n_eval_rows ?? 576;

  const segments = [
    {
      widthClass: "sm:w-[70%]",
      barClass: "bg-[#2b2b30] border border-[rgba(237,237,237,0.2)] text-[#ededed]",
      tickColor: "#ededed",
      textColor: "#ededed",
      pct: "70%",
      label: c.trainLabel,
      dateLine: lang === "id" ? "01–10 Jan 2017" : "Jan 01–10, 2017",
      subLine: "s.d. 19:05 UTC",
      subLineEn: "until 19:05 UTC",
      delay: "0ms",
    },
    {
      widthClass: "sm:w-[15%]",
      barClass: "bg-[#5ea3c9]/20 border border-[#5ea3c9]/55 text-[#5ea3c9]",
      tickColor: "#5ea3c9",
      textColor: "#5ea3c9",
      pct: "15%",
      label: c.valLabel,
      dateLine: lang === "id" ? "10–12 Jan" : "Jan 10–12",
      subLine: "s.d. 21:30",
      subLineEn: "until 21:30",
      delay: "120ms",
    },
    {
      widthClass: "sm:w-[15%]",
      barClass: "bg-[#e5a024]/20 border border-[#e5a024]/60 text-[#e5a024]",
      tickColor: "#e5a024",
      textColor: "#e5a024",
      pct: "15%",
      label: c.testLabel,
      dateLine: lang === "id" ? "12–14 Jan" : "Jan 12–14",
      subLine: `${nPairs} uji`,
      subLineEn: `${nPairs} pairs`,
      delay: "240ms",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Proportional timeline — each column owns BOTH its colored bar AND its aligned caption */}
      <div className="paper-frame rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between text-[12px] text-[#85858b]">
          <span className="font-mono">01 Jan 2017</span>
          <span className="inline-flex items-center gap-1.5 text-[#a1a1a6]">
            <Lock size={13} strokeWidth={1.5} className="text-[#e5a024]" />
            <span>
              {lang === "id"
                ? "Garis waktu dikunci — tidak pernah diacak"
                : "Locked chronological order — never shuffled"}
            </span>
          </span>
          <span className="font-mono">14 Jan 2017</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:gap-2">
          {segments.map((seg) => (
            <div key={seg.label} className={`${seg.widthClass} min-w-0 flex flex-col`}>
              <div
                className={`h-10 rounded-md bar-grow px-3 flex items-center justify-between ${seg.barClass}`}
                style={{ animationDelay: seg.delay }}
              >
                <span className="font-mono text-[12px] font-medium tabular-nums">{seg.pct}</span>
                {seg.pct === "70%" && (
                  <span className="text-[12px] text-[#a1a1a6] truncate ml-2">{seg.label}</span>
                )}
              </div>

              {/* Matching vertical tick + label directly beneath its exact colored block */}
              <div
                className="mt-2.5 pl-2.5 border-l-2 space-y-0.5"
                style={{ borderColor: seg.tickColor }}
              >
                <div
                  className="text-[12.5px] font-medium leading-snug"
                  style={{ color: seg.textColor }}
                >
                  {seg.label}
                </div>
                <div className="font-mono text-[11px] leading-snug text-[#85858b] tabular-nums">
                  <div>{seg.dateLine}</div>
                  <div>{lang === "id" ? seg.subLine : seg.subLineEn}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Plain ruled list — zero nested boxes */}
      <ol className="border-t border-[rgba(237,237,237,0.1)] divide-y divide-[rgba(237,237,237,0.07)]">
        {c.rules.map((rule, idx) => (
          <li key={idx} className="py-3 flex items-baseline gap-4 text-[13.5px] leading-[1.6]">
            <span className="font-mono text-[11.5px] text-[#e5a024] shrink-0">0{idx + 1}</span>
            <span className="text-[#c2c2c7]">{rule}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SLIDE 4: Matte Dark Architectural Signal Flow SVG                          */
/* -------------------------------------------------------------------------- */
export function ThreeTrackFlowVisual({ lang }: { lang: Lang }) {
  const inputLabel = lang === "id" ? "Data 5-menit" : "5-min Road Data";
  const subInput = lang === "id" ? "48.384 rekaman" : "48,384 readings";

  return (
    <div className="paper-frame rounded-xl p-4 sm:p-5 overflow-hidden">
      <svg
        viewBox="0 0 840 186"
        className="w-full h-auto block select-none"
        role="img"
        aria-label={
          lang === "id"
            ? "Diagram alur tiga pendekatan: Framework, Custom, dan Hybrid"
            : "Flow diagram of three approaches: Framework, Custom, and Hybrid"
        }
      >
        {/* Signal connectors */}
        <path
          d="M 176 93 C 235 93, 240 34, 304 34"
          fill="none"
          stroke="#5ea3c9"
          strokeWidth="1.6"
          className="animate-dash-flow"
        />
        <path
          d="M 176 93 L 304 93"
          fill="none"
          stroke="#ededed"
          strokeWidth="1.6"
          className="animate-dash-flow"
        />
        <path
          d="M 176 93 C 235 93, 240 152, 304 152"
          fill="none"
          stroke="rgba(229,160,36,0.45)"
          strokeWidth="1.4"
          className="animate-dash-flow"
        />
        <path
          d="M 520 34 C 584 34, 584 126, 636 126"
          fill="none"
          stroke="#5ea3c9"
          strokeWidth="1.6"
          className="animate-dash-flow"
        />
        <path
          d="M 520 93 C 580 93, 580 144, 636 144"
          fill="none"
          stroke="#ededed"
          strokeWidth="1.6"
          className="animate-dash-flow"
        />
        <path
          d="M 520 154 C 578 154, 578 162, 636 162"
          fill="none"
          stroke="#e5a024"
          strokeWidth="1.8"
          className="animate-dash-flow"
        />

        {/* Shared Input */}
        <rect
          x="14"
          y="59"
          width="162"
          height="68"
          rx="8"
          fill="#141415"
          stroke="rgba(237,237,237,0.16)"
          strokeWidth="1.2"
        />
        <text
          x="95"
          y="87"
          textAnchor="middle"
          fill="#ededed"
          fontSize="13"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {inputLabel}
        </text>
        <text
          x="95"
          y="107"
          textAnchor="middle"
          fill="#85858b"
          fontSize="11"
          fontFamily="JetBrains Mono, monospace"
        >
          {subInput}
        </text>

        {/* Framework */}
        <rect
          x="304"
          y="10"
          width="216"
          height="48"
          rx="8"
          fill="#141415"
          stroke="rgba(94,163,201,0.55)"
          strokeWidth="1.2"
        />
        <text
          x="320"
          y="31"
          fill="#5ea3c9"
          fontSize="12.5"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          Framework · AutoTheta
        </text>
        <text
          x="320"
          y="47"
          fill="#85858b"
          fontSize="10.5"
          fontFamily="JetBrains Mono, monospace"
        >
          StatsForecast · per-sensor
        </text>

        {/* Custom */}
        <rect
          x="304"
          y="69"
          width="216"
          height="48"
          rx="8"
          fill="#141415"
          stroke="rgba(237,237,237,0.3)"
          strokeWidth="1.2"
        />
        <text
          x="320"
          y="90"
          fill="#ededed"
          fontSize="12.5"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          Custom · LightGBM
        </text>
        <text
          x="320"
          y="106"
          fill="#85858b"
          fontSize="10.5"
          fontFamily="JetBrains Mono, monospace"
        >
          causal lags + rush-hour
        </text>

        {/* Hybrid Embed */}
        <rect
          x="304"
          y="128"
          width="216"
          height="48"
          rx="8"
          fill="#141415"
          stroke="rgba(229,160,36,0.48)"
          strokeWidth="1.2"
        />
        <text
          x="320"
          y="149"
          fill="#e5a024"
          fontSize="12.5"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          Hybrid Integration
        </text>
        <text
          x="320"
          y="165"
          fill="#85858b"
          fontSize="10.5"
          fontFamily="JetBrains Mono, monospace"
        >
          Fusion &amp; Residual paths
        </text>

        {/* Final Hybrid Output */}
        <rect
          x="636"
          y="110"
          width="190"
          height="66"
          rx="8"
          fill="rgba(229,160,36,0.12)"
          stroke="#e5a024"
          strokeWidth="1.4"
        />
        <text
          x="731"
          y="139"
          textAnchor="middle"
          fill="#ededed"
          fontSize="13"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          Hybrid Output
        </text>
        <text
          x="731"
          y="159"
          textAnchor="middle"
          fill="#e5a024"
          fontSize="11"
          fontFamily="JetBrains Mono, monospace"
        >
          Framework + Custom
        </text>
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SLIDE 5: Editorial Winner Readout + Clean 6-Model Horizontal Bars          */
/* -------------------------------------------------------------------------- */
export function WinnerRaceBars({ runs, lang }: { runs: RunEntry[]; lang: Lang }) {
  const c = COPY[lang].story.slide5;
  const sorted = [...runs].sort(
    (a, b) => (a.overall_metrics.mae ?? 99) - (b.overall_metrics.mae ?? 99)
  );
  const maxMae = Math.max(...sorted.map((r) => r.overall_metrics.mae ?? 1), 1);

  const winnerMae = useCountUp(sorted[0]?.overall_metrics.mae ?? 3.576, 850, 3);
  const runnerMae = useCountUp(sorted[1]?.overall_metrics.mae ?? 3.58, 900, 3);

  return (
    <div className="space-y-5">
      {/* Open 2-column verdict numbers — no boxed cards */}
      <div className="border-y border-[rgba(237,237,237,0.1)] py-5 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-0 sm:divide-x sm:divide-[rgba(237,237,237,0.09)]">
        <div className="sm:pr-6 space-y-1.5">
          <div className="text-[12.5px] font-medium text-[#e5a024]">#1 · Hybrid Fusion</div>
          <div className="font-display text-[38px] leading-none font-medium tracking-[-0.02em] text-[#ededed] tabular-nums">
            {winnerMae}{" "}
            <span className="font-sans text-[14px] font-normal text-[#85858b]">km/h</span>
          </div>
          <p className="text-[13px] leading-[1.55] text-[#a1a1a6] pt-1">{c.winnerSub}</p>
        </div>

        <div className="sm:pl-6 space-y-1.5">
          <div className="text-[12.5px] font-medium text-[#ededed]">#2 · Custom LightGBM</div>
          <div className="font-display text-[38px] leading-none font-medium tracking-[-0.02em] text-[#ededed] tabular-nums">
            {runnerMae}{" "}
            <span className="font-sans text-[14px] font-normal text-[#85858b]">km/h</span>
          </div>
          <p className="text-[13px] leading-[1.55] text-[#a1a1a6] pt-1">{c.runnerSub}</p>
        </div>
      </div>

      {/* Clean editorial bar chart */}
      <div className="paper-frame rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between text-[11.5px] font-mono text-[#85858b] pb-1 border-b border-[rgba(237,237,237,0.07)]">
          <span>MAE — {c.unit}</span>
          <span>p95</span>
        </div>

        <div className="divide-y divide-[rgba(237,237,237,0.06)]">
          {sorted.map((run, idx) => {
            const meta = MODEL_META[run.role_key];
            const mae = run.overall_metrics.mae ?? 0;
            const pct = Math.max(10, (mae / maxMae) * 100);
            const isFirst = idx === 0;

            return (
              <div key={run.role_key} className="py-2.5 first:pt-1 last:pb-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <div className="inline-flex items-center gap-2.5 min-w-0">
                    <span
                      className={`font-mono text-[11px] w-5 shrink-0 ${
                        isFirst ? "text-[#e5a024] font-medium" : "text-[#85858b]"
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <span
                      className={`truncate ${
                        isFirst ? "text-[#ededed] font-semibold" : "text-[#ededed] font-medium"
                      }`}
                    >
                      {meta.shortLabel}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-5 font-mono text-[12px] shrink-0 tabular-nums">
                    <span className={isFirst ? "text-[#e5a024] font-medium" : "text-[#ededed]"}>
                      {mae.toFixed(3)} km/h
                    </span>
                    <span className="text-[#85858b] w-14 text-right">
                      {run.operational.infer_p95_ms.toFixed(0)} ms
                    </span>
                  </div>
                </div>

                <div className="h-1.5 rounded-full bg-[#232325] overflow-hidden">
                  <div
                    className="h-full rounded-full bar-grow"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: meta.color,
                      animationDelay: `${idx * 65}ms`,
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
/* SLIDE 6: Hybrid Weight Split + Open 2-Column Editorial Comparison          */
/* -------------------------------------------------------------------------- */
export function HybridWeightSplitVisual({ runs, lang }: { runs: RunEntry[]; lang: Lang }) {
  const c = COPY[lang].story.slide6;
  const fusionRun = runs.find((r) => r.role_key === "hybrid_fusion");
  const customW = Number(fusionRun?.parameters?.custom_weight ?? 0.9864) * 100;
  const fwW = Number(fusionRun?.parameters?.framework_weight ?? 0.0136) * 100;

  return (
    <div className="space-y-6">
      <div className="paper-frame rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
          <span className="font-medium text-[#ededed]">
            {c.weightCustom}{" "}
            <span className="font-mono text-[12px] text-[#a1a1a6] ml-1">
              {customW.toFixed(2)}%
            </span>
          </span>
          <span className="font-medium text-[#5ea3c9]">
            {c.weightFramework}{" "}
            <span className="font-mono text-[12px] ml-1">{fwW.toFixed(2)}%</span>
          </span>
        </div>

        <div className="h-4 rounded-md bg-[#232325] overflow-hidden flex gap-0.5">
          <div
            className="h-full bg-[#ededed] bar-grow"
            style={{ width: `${Math.max(93, customW)}%` }}
          />
          <div
            className="h-full bg-[#5ea3c9] bar-grow"
            style={{ width: `${Math.max(4, fwW)}%`, animationDelay: "160ms" }}
          />
        </div>
      </div>

      {/* Open 2-column typographic contrast — zero colored-border cards */}
      <div className="border-t border-[rgba(237,237,237,0.1)] pt-5 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
        <div className="space-y-2">
          <h3 className="text-[14.5px] font-semibold text-[#e5a024]">{c.fusionTitle}</h3>
          <p className="text-[14px] leading-[1.68] text-[#a1a1a6]">{c.fusionBody}</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-[14.5px] font-semibold text-[#d47276]">{c.residualTitle}</h3>
          <p className="text-[14px] leading-[1.68] text-[#a1a1a6]">{c.residualBody}</p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SLIDE 7: Editorial Self-Drawing Multi-Horizon Divergence Curves            */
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
  const height = 232;
  const padL = 48;
  const padR = 112;
  const padT = 20;
  const padB = 36;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xScale = (min: number) => padL + ((min - 15) / (120 - 15)) * plotW;
  const yScale = (v: number) => padT + (1 - (v - yMin) / Math.max(yMax - yMin, 1)) * plotH;

  const yTicks = [2, 4, 6, 8].filter((t) => t >= yMin - 0.5 && t <= yMax + 0.5);

  return (
    <div className="space-y-5">
      <div className="paper-frame rounded-xl p-5 space-y-3">
        <div className="text-[12px] text-[#85858b]">{c.axisCaption}</div>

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
                  fontFamily="JetBrains Mono, monospace"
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
                  y={height - 10}
                  textAnchor="middle"
                  fill="#85858b"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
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
              run.role_key === "custom"
                ? -10
                : run.role_key === "hybrid_fusion"
                  ? 12
                  : run.role_key === "framework"
                    ? -6
                    : 10;

            return (
              <g key={run.role_key}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={meta.color}
                  strokeWidth={run.role_key === "hybrid_fusion" ? 2.6 : isDashed ? 1.4 : 2}
                  strokeDasharray={isDashed ? "4 4" : undefined}
                  strokeLinecap="round"
                  className={isDashed ? undefined : "animate-draw-curve"}
                  style={isDashed ? { opacity: 0.7 } : { animationDelay: `${sIdx * 110}ms` }}
                />
                <circle
                  cx={last.x}
                  cy={last.y}
                  r={run.role_key === "hybrid_fusion" ? 4 : 3}
                  fill={meta.color}
                />
                <text
                  x={last.x + 10}
                  y={last.y + yLabelOffset}
                  fill={meta.color}
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {last.v.toFixed(2)}{" "}
                  {run.role_key === "hybrid_fusion"
                    ? "Hybrid"
                    : run.role_key === "custom"
                      ? "Custom"
                      : run.role_key === "framework"
                        ? "Framework"
                        : "Persist"}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-[13.5px] leading-[1.6] text-[#a1a1a6]">
        <p>{c.shortNote}</p>
        <p className="text-[#ededed]">{c.longNote}</p>
      </div>
    </div>
  );
}
