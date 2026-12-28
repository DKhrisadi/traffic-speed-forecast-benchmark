import { ArrowRight, Boxes, Cpu, GitMerge } from "lucide-react";
import { REPORT_COPY } from "../content/narratives";

const ICONS = {
  framework: Boxes,
  custom: Cpu,
  hybrid: GitMerge,
};

const FLOW_STEPS: Record<"framework" | "custom" | "hybrid", string[]> = {
  framework: ["Data 5-menit", "StatsForecast AutoTheta", "Prediksi + Pita 80%"],
  custom: ["Data 5-menit", "Fitur Lag & Kalender", "LightGBM Global"],
  hybrid: ["Prediksi Framework", "+ Selipan Custom", "Fusion / Residual"],
};

export function ArchitectureDiagram() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {REPORT_COPY.threePillars.map((pillar) => {
        const Icon = ICONS[pillar.key];
        const steps = FLOW_STEPS[pillar.key];
        const isHybrid = pillar.key === "hybrid";

        return (
          <div
            key={pillar.key}
            className={`surface-card rounded-2xl p-5 flex flex-col justify-between ${
              isHybrid ? "border-[rgba(229,160,36,0.32)]" : ""
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-2 text-[12px] text-[#a1a1a6]">
                  <Icon size={15} strokeWidth={1.5} style={{ color: pillar.accent }} />
                  <span>{pillar.tag}</span>
                </span>
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: pillar.accent }}
                />
              </div>

              <h3 className="text-[17px] font-medium text-[#ededed] mb-3">{pillar.name}</h3>

              {/* Compact architecture pipeline flow */}
              <div className="surface-inset rounded-[10px] px-3 py-2.5 mb-4 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[#c2c2c7]">
                {steps.map((step, i) => (
                  <span key={step} className="inline-flex items-center gap-1.5">
                    <span
                      className={
                        i === steps.length - 1
                          ? "text-[#ededed] font-medium"
                          : "text-[#a1a1a6]"
                      }
                    >
                      {step}
                    </span>
                    {i < steps.length - 1 && (
                      <ArrowRight size={11} strokeWidth={1.5} className="text-[#85858b]" />
                    )}
                  </span>
                ))}
              </div>

              <p className="text-[13.5px] leading-[1.65] text-[#a1a1a6]">{pillar.howItWorks}</p>
            </div>

            <div className="mt-5 pt-4 border-t border-[rgba(237,237,237,0.07)] space-y-2.5 text-[12.5px] leading-[1.55]">
              <div>
                <span className="text-[#4cc38a] font-medium">Kelebihan: </span>
                <span className="text-[#c2c2c7]">{pillar.strength}</span>
              </div>
              <div>
                <span className="text-[#85858b] font-medium">Kompromi: </span>
                <span className="text-[#a1a1a6]">{pillar.tradeoff}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
