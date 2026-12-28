import { ArrowLeft, ArrowRight, RotateCcw, Terminal } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { COPY, type Lang } from "../content/i18n";
import type { StaticBenchmarkBundle } from "../types";
import {
  ChronologicalSplitVisual,
  DataScaleVisual,
  HybridWeightSplitVisual,
  MiniHorizonDrawChart,
  RoadTelemetryDeck,
  ThreeTrackFlowVisual,
  WinnerRaceBars,
} from "./MotionVisuals";

interface StoryModeProps {
  data: StaticBenchmarkBundle;
  lang: Lang;
  onEnterTechnical: () => void;
}

const TOTAL_SLIDES = 8;

export function StoryMode({ data, lang, onEnterTechnical }: StoryModeProps) {
  const [slide, setSlide] = useState(0);
  const copy = COPY[lang];
  const s = copy.story;

  const goNext = useCallback(() => {
    setSlide((prev) => Math.min(TOTAL_SLIDES - 1, prev + 1));
  }, []);

  const goPrev = useCallback(() => {
    setSlide((prev) => Math.max(0, prev - 1));
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [slide]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev]);

  return (
    <div className="max-w-[920px] mx-auto px-5 sm:px-6 pt-4 pb-6 min-h-[calc(100vh-56px)] flex flex-col justify-between gap-4">
      {/* Top Spotify Wrapped-style segmented chapter bar */}
      <div className="space-y-2">
        <div
          className="grid grid-cols-8 gap-1.5"
          role="tablist"
          aria-label={lang === "id" ? "Navigasi bab cerita" : "Story chapter navigation"}
        >
          {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => {
            const active = idx === slide;
            const visited = idx < slide;
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setSlide(idx)}
                className="focus-ring py-1.5 rounded-md group cursor-pointer"
              >
                <span
                  className={`block h-1 rounded-full transition-all duration-200 ${
                    active
                      ? "bg-[#e5a024]"
                      : visited
                        ? "bg-[#ededed]/55 group-hover:bg-[#ededed]/80"
                        : "bg-[rgba(237,237,237,0.14)] group-hover:bg-[rgba(237,237,237,0.3)]"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[12px] font-mono text-[#85858b] tabular-nums">
          <span>
            {slide + 1} {copy.nav.slideOf} {TOTAL_SLIDES}
          </span>
          <button
            type="button"
            onClick={onEnterTechnical}
            className="focus-ring text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
          >
            {copy.nav.skipToTech} →
          </button>
        </div>
      </div>

      {/* Main Animated Slide Stage */}
      <div key={`${lang}-${slide}`} className="slide-enter flex-1 flex flex-col justify-center py-2">
        {slide === 0 && (
          <section className="space-y-5">
            <div className="space-y-2.5 max-w-[700px]">
              <div className="font-mono text-[12px] text-[#e5a024]">{s.slide1.kicker}</div>
              <h1 className="text-[30px] sm:text-[40px] leading-[1.08] font-medium tracking-[-0.025em] text-[#ededed]">
                {s.slide1.headline}
              </h1>
              <p className="text-[15px] leading-[1.6] text-[#c2c2c7]">{s.slide1.analogy}</p>
              <p className="text-[13.5px] leading-[1.55] text-[#85858b]">{s.slide1.point}</p>
            </div>
            <RoadTelemetryDeck lanes={s.slide1.lanes} />
          </section>
        )}

        {slide === 1 && (
          <section className="space-y-6">
            <div className="space-y-2.5 max-w-[720px]">
              <div className="font-mono text-[12px] text-[#e5a024]">{s.slide2.kicker}</div>
              <h2 className="text-[28px] sm:text-[38px] leading-[1.1] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide2.headline}
              </h2>
              <p className="text-[15px] leading-[1.65] text-[#c2c2c7]">{s.slide2.analogy}</p>
            </div>
            <DataScaleVisual data={data} lang={lang} />
            <p className="text-[12.5px] leading-[1.6] text-[#85858b] border-l-2 border-l-[rgba(237,237,237,0.2)] pl-3.5 max-w-[76ch]">
              {s.slide2.honestyNote}
            </p>
          </section>
        )}

        {slide === 2 && (
          <section className="space-y-6">
            <div className="space-y-2.5 max-w-[720px]">
              <div className="font-mono text-[12px] text-[#e5a024]">{s.slide3.kicker}</div>
              <h2 className="text-[28px] sm:text-[38px] leading-[1.1] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide3.headline}
              </h2>
              <p className="text-[15px] leading-[1.65] text-[#c2c2c7]">{s.slide3.analogy}</p>
            </div>
            <ChronologicalSplitVisual data={data} lang={lang} />
          </section>
        )}

        {slide === 3 && (
          <section className="space-y-5">
            <div className="space-y-2.5 max-w-[720px]">
              <div className="font-mono text-[12px] text-[#e5a024]">{s.slide4.kicker}</div>
              <h2 className="text-[28px] sm:text-[38px] leading-[1.1] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide4.headline}
              </h2>
              <p className="text-[15px] leading-[1.65] text-[#c2c2c7]">{s.slide4.analogy}</p>
            </div>

            <ThreeTrackFlowVisual lang={lang} />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {s.slide4.tracks.map((track) => {
                const borderAccent =
                  track.key === "hybrid"
                    ? "border-t-[#e5a024]"
                    : track.key === "framework"
                      ? "border-t-[#5ea3c9]"
                      : "border-t-[#ededed]";
                const badgeColor =
                  track.key === "hybrid"
                    ? "text-[#e5a024]"
                    : track.key === "framework"
                      ? "text-[#5ea3c9]"
                      : "text-[#ededed]";

                return (
                  <div
                    key={track.key}
                    className={`surface-card rounded-2xl p-4 border-t-2 ${borderAccent} space-y-2`}
                  >
                    <div className={`font-mono text-[12px] ${badgeColor}`}>{track.name}</div>
                    <div className="text-[14px] font-medium text-[#ededed]">{track.metaphor}</div>
                    <p className="text-[13px] leading-[1.58] text-[#a1a1a6]">{track.detail}</p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {slide === 4 && (
          <section className="space-y-5">
            <div className="space-y-2 max-w-[720px]">
              <div className="font-mono text-[12px] text-[#e5a024]">{s.slide5.kicker}</div>
              <h2 className="text-[28px] sm:text-[36px] leading-[1.12] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide5.headline}
              </h2>
            </div>
            <WinnerRaceBars runs={data.runs} lang={lang} />
          </section>
        )}

        {slide === 5 && (
          <section className="space-y-6">
            <div className="space-y-2.5 max-w-[720px]">
              <div className="font-mono text-[12px] text-[#e5a024]">{s.slide6.kicker}</div>
              <h2 className="text-[28px] sm:text-[38px] leading-[1.1] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide6.headline}
              </h2>
              <p className="text-[15px] leading-[1.65] text-[#c2c2c7]">{s.slide6.analogy}</p>
            </div>
            <HybridWeightSplitVisual runs={data.runs} lang={lang} />
          </section>
        )}

        {slide === 6 && (
          <section className="space-y-6">
            <div className="space-y-2.5 max-w-[720px]">
              <div className="font-mono text-[12px] text-[#e5a024]">{s.slide7.kicker}</div>
              <h2 className="text-[28px] sm:text-[38px] leading-[1.1] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide7.headline}
              </h2>
              <p className="text-[15px] leading-[1.65] text-[#c2c2c7]">{s.slide7.analogy}</p>
            </div>
            <MiniHorizonDrawChart runs={data.runs} lang={lang} />
          </section>
        )}

        {slide === 7 && (
          <section className="space-y-6">
            <div className="space-y-2.5 max-w-[720px]">
              <div className="font-mono text-[12px] text-[#e5a024]">{s.slide8.kicker}</div>
              <h2 className="text-[30px] sm:text-[40px] leading-[1.1] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide8.headline}
              </h2>
              <p className="text-[15px] leading-[1.65] text-[#a1a1a6]">{s.slide8.summary}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {s.slide8.picks.map((pick, idx) => {
                const accent =
                  idx === 0
                    ? "border-t-[#e5a024] text-[#e5a024]"
                    : idx === 1
                      ? "border-t-[#ededed] text-[#ededed]"
                      : "border-t-[#5ea3c9] text-[#5ea3c9]";
                return (
                  <div
                    key={pick.choice}
                    className={`surface-card rounded-2xl p-5 border-t-2 ${accent.split(" ")[0]} space-y-2`}
                  >
                    <div className="text-[12.5px] text-[#85858b]">{pick.scenario}</div>
                    <div className={`text-[18px] font-medium ${accent.split(" ")[1]}`}>
                      {pick.choice}
                    </div>
                    <p className="text-[13.5px] leading-[1.6] text-[#c2c2c7]">{pick.reason}</p>
                  </div>
                );
              })}
            </div>

            {/* Primary Gate CTA into Full Technical Deep Dive */}
            <div className="surface-card rounded-2xl p-6 border border-[rgba(229,160,36,0.35)] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-[54ch]">
                <div className="inline-flex items-center gap-2 font-mono text-[12px] text-[#e5a024]">
                  <Terminal size={14} strokeWidth={1.5} />
                  <span>{lang === "id" ? "Tahap 2 · Bedah Teknis" : "Act 2 · Technical Deep Dive"}</span>
                </div>
                <p className="text-[14px] leading-[1.6] text-[#c2c2c7]">{s.slide8.ctaSub}</p>
              </div>

              <button
                type="button"
                onClick={onEnterTechnical}
                className="focus-ring shrink-0 inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#e5a024] text-[#141415] text-[14px] font-medium hover:bg-[#eda932] transition-colors duration-150 cursor-pointer"
              >
                <span>{s.slide8.ctaPrimary}</span>
                <ArrowRight size={16} strokeWidth={1.75} />
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Bottom Chapter Control Deck */}
      <div className="pt-4 border-t border-[rgba(237,237,237,0.08)] flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={goPrev}
          disabled={slide === 0}
          className={`focus-ring inline-flex items-center gap-2 h-10 px-4 rounded-xl border text-[13px] transition-colors duration-150 ${
            slide === 0
              ? "border-[rgba(237,237,237,0.05)] text-[#525258] cursor-not-allowed"
              : "bg-[#19191b] border-[rgba(237,237,237,0.1)] text-[#ededed] hover:bg-[#232325] cursor-pointer"
          }`}
        >
          <ArrowLeft size={15} strokeWidth={1.5} />
          <span>{copy.nav.prev}</span>
        </button>

        <span className="hidden sm:inline font-mono text-[11.5px] text-[#85858b]">
          {copy.nav.keyboardHint}
        </span>

        {slide < TOTAL_SLIDES - 1 ? (
          <button
            type="button"
            onClick={goNext}
            className="focus-ring inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#ededed] text-[#141415] text-[13px] font-medium hover:bg-white transition-colors duration-150 cursor-pointer"
          >
            <span>{copy.nav.next}</span>
            <ArrowRight size={15} strokeWidth={1.75} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSlide(0)}
            className="focus-ring inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.1)] text-[#a1a1a6] hover:text-[#ededed] hover:bg-[#232325] text-[13px] transition-colors duration-150 cursor-pointer"
          >
            <RotateCcw size={14} strokeWidth={1.5} />
            <span>{copy.nav.replayStory}</span>
          </button>
        )}
      </div>
    </div>
  );
}
