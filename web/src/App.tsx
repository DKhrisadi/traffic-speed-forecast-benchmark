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
  const nav = COPY[lang].nav;

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const switchMode = (nextMode: "story" | "technical") => {
    setMode(nextMode);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#141415] text-[#ededed]">
      {/* Clean 56px Sticky Header */}
      <header className="sticky top-0 z-30 h-14 bg-[#141415]/95 backdrop-blur-sm border-b border-[rgba(237,237,237,0.08)]">
        <div className="max-w-[1160px] mx-auto h-full px-5 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => switchMode("story")}
            className="focus-ring inline-flex items-center gap-2.5 rounded-md cursor-pointer"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M3 14.5L7.5 10L11 12.5L17 5.5"
                stroke="#e5a024"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="17" cy="5.5" r="2" fill="#ededed" />
              <circle cx="3" cy="14.5" r="1.75" fill="#85858b" />
            </svg>
            <span className="text-[15.5px] leading-none font-medium tracking-[-0.01em] text-[#ededed]">
              FlowCast
            </span>
          </button>

          {/* Center Act Switcher (Story | Technical) */}
          <div
            className="inline-flex p-1 rounded-[10px] bg-[#19191b] border border-[rgba(237,237,237,0.08)]"
            role="tablist"
            aria-label="Display mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "story"}
              onClick={() => switchMode("story")}
              className={`focus-ring h-7 px-3 rounded-[7px] text-[12.5px] transition-colors duration-150 cursor-pointer ${
                mode === "story"
                  ? "bg-[#27272a] text-[#ededed] font-medium"
                  : "text-[#85858b] hover:text-[#ededed]"
              }`}
            >
              {nav.storyMode}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "technical"}
              onClick={() => switchMode("technical")}
              className={`focus-ring h-7 px-3 rounded-[7px] text-[12.5px] transition-colors duration-150 cursor-pointer ${
                mode === "technical"
                  ? "bg-[#27272a] text-[#ededed] font-medium"
                  : "text-[#85858b] hover:text-[#ededed]"
              }`}
            >
              {nav.techMode}
            </button>
          </div>

          {/* Right controls: ID | EN + GitHub */}
          <div className="flex items-center gap-2.5">
            <div
              className="inline-flex p-0.5 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.08)] font-mono text-[11.5px]"
              role="group"
              aria-label="Language"
            >
              {(["id", "en"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  aria-pressed={lang === code}
                  className={`focus-ring h-7 px-2 rounded-[6px] uppercase transition-colors duration-150 cursor-pointer ${
                    lang === code
                      ? "bg-[#e5a024] text-[#141415] font-medium"
                      : "text-[#85858b] hover:text-[#ededed]"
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
              className="focus-ring hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.1)] text-[12px] text-[#ededed] hover:bg-[#232325] transition-colors duration-150"
            >
              <span>{nav.github}</span>
              <ExternalLink size={12} strokeWidth={1.5} className="text-[#85858b]" />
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
