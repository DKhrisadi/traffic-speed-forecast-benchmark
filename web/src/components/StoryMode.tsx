import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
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
    <div className="max-w-[900px] mx-auto px-5 sm:px-6 pt-5 pb-7 min-h-[calc(100vh-56px)] flex flex-col justify-between gap-5">
      {/* Quiet segmented editorial progress rail */}
      <div className="space-y-2">
        <div
          className="grid grid-cols-8 gap-1.5"
          role="tablist"
          aria-label={lang === "id" ? "Navigasi bagian" : "Section navigation"}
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
                className="focus-ring py-1.5 rounded group cursor-pointer"
              >
                <span
                  className={`block h-[3px] rounded-full transition-colors duration-200 ${
                    active
                      ? "bg-[#e5a024]"
                      : visited
                        ? "bg-[#ededed]/45 group-hover:bg-[#ededed]/75"
                        : "bg-[rgba(237,237,237,0.12)] group-hover:bg-[rgba(237,237,237,0.28)]"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[12px] text-[#85858b]">
          <span className="font-mono tabular-nums">
            {slide + 1} / {TOTAL_SLIDES}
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

      {/* Main Slide Canvas */}
      <div key={`${lang}-${slide}`} className="slide-enter flex-1 flex flex-col justify-center py-1">
        {slide === 0 && (
          <section className="space-y-5">
            <div className="space-y-3 max-w-[820px]">
              <h1 className="font-display text-[32px] sm:text-[42px] leading-[1.08] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide1.headline}
              </h1>
              <p className="text-[15.5px] leading-[1.68] text-[#d4d4d8] max-w-[720px]">
                {s.slide1.analogy}
              </p>
              <p className="text-[14px] leading-[1.65] text-[#a1a1a6] max-w-[720px]">
                {s.slide1.point}
              </p>
            </div>
            <RoadTelemetryDeck lanes={s.slide1.lanes} />
          </section>
        )}

        {slide === 1 && (
          <section className="space-y-6">
            <div className="space-y-2.5 max-w-[740px]">
              <h2 className="font-display text-[30px] sm:text-[40px] leading-[1.1] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide2.headline}
              </h2>
              <p className="text-[15px] leading-[1.68] text-[#a1a1a6]">{s.slide2.analogy}</p>
            </div>
            <DataScaleVisual data={data} lang={lang} />
            <p className="text-[13px] leading-[1.65] text-[#85858b] border-l-2 border-[rgba(237,237,237,0.2)] pl-4 max-w-[76ch]">
              {s.slide2.honestyNote}
            </p>
          </section>
        )}

        {slide === 2 && (
          <section className="space-y-6">
            <div className="space-y-2.5 max-w-[740px]">
              <h2 className="font-display text-[30px] sm:text-[40px] leading-[1.1] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide3.headline}
              </h2>
              <p className="text-[15px] leading-[1.68] text-[#a1a1a6]">{s.slide3.analogy}</p>
            </div>
            <ChronologicalSplitVisual data={data} lang={lang} />
          </section>
        )}

        {slide === 3 && (
          <section className="space-y-6">
            <div className="space-y-2.5 max-w-[740px]">
              <h2 className="font-display text-[30px] sm:text-[40px] leading-[1.1] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide4.headline}
              </h2>
              <p className="text-[15px] leading-[1.68] text-[#a1a1a6]">{s.slide4.analogy}</p>
            </div>

            <ThreeTrackFlowVisual lang={lang} />

            {/* Clean open 3-column editorial breakdown — zero boxed cards */}
            <div className="border-t border-[rgba(237,237,237,0.1)] pt-5 grid grid-cols-1 md:grid-cols-3 gap-6">
              {s.slide4.tracks.map((track) => {
                const nameColor =
                  track.key === "hybrid"
                    ? "text-[#e5a024]"
                    : track.key === "framework"
                      ? "text-[#5ea3c9]"
                      : "text-[#ededed]";
                return (
                  <div key={track.key} className="space-y-1.5">
                    <div className={`text-[13.5px] font-semibold ${nameColor}`}>{track.name}</div>
                    <div className="text-[13px] font-medium text-[#ededed]">{track.metaphor}</div>
                    <p className="text-[13px] leading-[1.62] text-[#a1a1a6]">{track.detail}</p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {slide === 4 && (
          <section className="space-y-5">
            <div className="max-w-[740px]">
              <h2 className="font-display text-[30px] sm:text-[38px] leading-[1.12] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide5.headline}
              </h2>
            </div>
            <WinnerRaceBars runs={data.runs} lang={lang} />
          </section>
        )}

        {slide === 5 && (
          <section className="space-y-6">
            <div className="space-y-2.5 max-w-[740px]">
              <h2 className="font-display text-[30px] sm:text-[40px] leading-[1.1] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide6.headline}
              </h2>
              <p className="text-[15px] leading-[1.68] text-[#a1a1a6]">{s.slide6.analogy}</p>
            </div>
            <HybridWeightSplitVisual runs={data.runs} lang={lang} />
          </section>
        )}

        {slide === 6 && (
          <section className="space-y-6">
            <div className="space-y-2.5 max-w-[740px]">
              <h2 className="font-display text-[30px] sm:text-[40px] leading-[1.1] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide7.headline}
              </h2>
              <p className="text-[15px] leading-[1.68] text-[#a1a1a6]">{s.slide7.analogy}</p>
            </div>
            <MiniHorizonDrawChart runs={data.runs} lang={lang} />
          </section>
        )}

        {slide === 7 && (
          <section className="space-y-7">
            <div className="space-y-2.5 max-w-[740px]">
              <h2 className="font-display text-[32px] sm:text-[42px] leading-[1.1] font-medium tracking-[-0.02em] text-[#ededed]">
                {s.slide8.headline}
              </h2>
              <p className="text-[15px] leading-[1.68] text-[#a1a1a6]">{s.slide8.summary}</p>
            </div>

            {/* Clean open 3-column decision strip */}
            <div className="border-y border-[rgba(237,237,237,0.1)] py-6 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x md:divide-[rgba(237,237,237,0.09)]">
              {s.slide8.picks.map((pick, idx) => {
                const choiceColor =
                  idx === 0
                    ? "text-[#e5a024]"
                    : idx === 1
                      ? "text-[#ededed]"
                      : "text-[#5ea3c9]";
                return (
                  <div
                    key={pick.choice}
                    className={`${idx === 0 ? "md:pr-6" : idx === 1 ? "md:px-6" : "md:pl-6"} space-y-2`}
                  >
                    <div className="text-[12.5px] text-[#85858b]">{pick.scenario}</div>
                    <div className={`font-display text-[22px] font-medium ${choiceColor}`}>
                      {pick.choice}
                    </div>
                    <p className="text-[13.5px] leading-[1.62] text-[#a1a1a6]">{pick.reason}</p>
                  </div>
                );
              })}
            </div>

            {/* Direct CTA into Technical Mode */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pt-1">
              <p className="text-[14px] leading-[1.62] text-[#a1a1a6] max-w-[54ch]">
                {s.slide8.ctaSub}
              </p>

              <button
                type="button"
                onClick={onEnterTechnical}
                className="focus-ring shrink-0 inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-[#e5a024] text-[#141415] text-[14px] font-medium hover:bg-[#eda932] transition-colors duration-150 cursor-pointer"
              >
                <span>{s.slide8.ctaPrimary}</span>
                <ArrowRight size={16} strokeWidth={1.75} />
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Bottom Navigation Bar */}
      <div className="pt-4 border-t border-[rgba(237,237,237,0.09)] flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={goPrev}
          disabled={slide === 0}
          className={`focus-ring inline-flex items-center gap-2 h-9 px-4 rounded-lg border text-[13px] transition-colors duration-150 ${
            slide === 0
              ? "border-[rgba(237,237,237,0.06)] text-[#525258] cursor-not-allowed"
              : "bg-[#19191b] border-[rgba(237,237,237,0.12)] text-[#ededed] hover:bg-[#232325] cursor-pointer"
          }`}
        >
          <ArrowLeft size={15} strokeWidth={1.5} />
          <span>{copy.nav.prev}</span>
        </button>

        <span className="hidden sm:inline text-[12px] text-[#85858b]">{copy.nav.keyboardHint}</span>

        {slide < TOTAL_SLIDES - 1 ? (
          <button
            type="button"
            onClick={goNext}
            className="focus-ring inline-flex items-center gap-2 h-9 px-5 rounded-lg bg-[#ededed] text-[#141415] text-[13px] font-medium hover:bg-white transition-colors duration-150 cursor-pointer"
          >
            <span>{copy.nav.next}</span>
            <ArrowRight size={15} strokeWidth={1.75} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSlide(0)}
            className="focus-ring inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.12)] text-[#a1a1a6] hover:text-[#ededed] hover:bg-[#232325] text-[13px] transition-colors duration-150 cursor-pointer"
          >
            <RotateCcw size={14} strokeWidth={1.5} />
            <span>{copy.nav.replayStory}</span>
          </button>
        )}
      </div>
    </div>
  );
}
