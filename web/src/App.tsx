import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { StoryMode } from "./components/StoryMode";
import { TechnicalMode } from "./components/TechnicalMode";
import { COPY, type Lang } from "./content/i18n";
import rawBundle from "./data/benchmarkData.json";
import type { StaticBenchmarkBundle } from "./types";

const DATA = rawBundle as StaticBenchmarkBundle;

export function App() {
  const [mode, setMode] = useState<"story" | "technical">("story");
  const [lang, setLang] = useState<Lang>("id");
  const copy = COPY[lang];
  const nav = copy.nav;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === "id"
        ? "Prediksi Kecepatan Lalu Lintas — Benchmark Model"
        : "Traffic Speed Forecast Benchmark";
  }, [lang]);

  const switchMode = (nextMode: "story" | "technical") => {
    setMode(nextMode);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-[#1f1b16]">
      {/* Quiet Editorial Top Bar — plain project title, no fake startup logo */}
      <header className="sticky top-0 z-30 h-14 bg-[#f7f4ee]/95 backdrop-blur-sm border-b border-[rgba(31,27,22,0.1)]">
        <div className="max-w-[1120px] mx-auto h-full px-5 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => switchMode("story")}
            className="focus-ring text-left rounded cursor-pointer"
          >
            <span className="text-[14.5px] leading-none font-semibold tracking-[-0.01em] text-[#1f1b16]">
              {copy.projectTitle}
            </span>
          </button>

          {/* Center quiet text tabs */}
          <nav
            className="inline-flex items-center gap-1"
            role="tablist"
            aria-label="Display mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "story"}
              onClick={() => switchMode("story")}
              className={`focus-ring h-8 px-3 rounded-md text-[13px] transition-colors duration-150 cursor-pointer ${
                mode === "story"
                  ? "bg-[#efe9df] text-[#1f1b16] font-medium"
                  : "text-[#7b7266] hover:text-[#1f1b16]"
              }`}
            >
              {nav.storyMode}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "technical"}
              onClick={() => switchMode("technical")}
              className={`focus-ring h-8 px-3 rounded-md text-[13px] transition-colors duration-150 cursor-pointer ${
                mode === "technical"
                  ? "bg-[#efe9df] text-[#1f1b16] font-medium"
                  : "text-[#7b7266] hover:text-[#1f1b16]"
              }`}
            >
              {nav.techMode}
            </button>
          </nav>

          {/* Right controls: ID | EN + GitHub */}
          <div className="flex items-center gap-3">
            <div
              className="inline-flex items-center gap-0.5 border border-[rgba(31,27,22,0.14)] rounded-md p-0.5 font-mono text-[11px]"
              role="group"
              aria-label="Language"
            >
              {(["id", "en"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  aria-pressed={lang === code}
                  className={`focus-ring h-6 px-2 rounded uppercase transition-colors duration-150 cursor-pointer ${
                    lang === code
                      ? "bg-[#1f1b16] text-[#fdfbf7] font-medium"
                      : "text-[#7b7266] hover:text-[#1f1b16]"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <a
              href="https://github.com/DKhrisadi/flowcast"
              target="_blank"
              rel="noreferrer"
              className="focus-ring hidden sm:inline-flex items-center gap-1.5 text-[12.5px] text-[#5e554a] hover:text-[#1f1b16] transition-colors duration-150"
            >
              <span>{nav.github}</span>
              <ExternalLink size={13} strokeWidth={1.5} />
            </a>
          </div>
        </div>
      </header>

      <main>
        {mode === "story" ? (
          <StoryMode
            data={DATA}
            lang={lang}
            onEnterTechnical={() => switchMode("technical")}
          />
        ) : (
          <TechnicalMode
            data={DATA}
            lang={lang}
            onBackToStory={() => switchMode("story")}
          />
        )}
      </main>
    </div>
  );
}
