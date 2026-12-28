import { BookOpen, ChevronDown, Info } from "lucide-react";
import { useState, type ReactNode } from "react";

interface NarrativeSection {
  title: string;
  body: ReactNode;
}

interface NarrativePanelProps {
  eyebrow: string;
  heading: string;
  summary: ReactNode;
  sections: NarrativeSection[];
  defaultExpanded?: boolean;
}

export function NarrativePanel({
  eyebrow,
  heading,
  summary,
  sections,
  defaultExpanded = true,
}: NarrativePanelProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <section className="surface-card rounded-2xl overflow-hidden">
      <div className="px-6 py-5 border-l-2 border-[#e5a024]">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-[82ch]">
            <div className="flex items-center gap-2 text-[12px] text-[#85858b]">
              <BookOpen size={14} strokeWidth={1.5} className="text-[#e5a024] shrink-0" />
              <span>{eyebrow}</span>
            </div>
            <h2 className="text-[17px] leading-snug font-medium text-[#ededed]">{heading}</h2>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="focus-ring shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#232325] border border-[rgba(237,237,237,0.08)] text-[12px] text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150"
          >
            <span>{expanded ? "Ringkas" : "Baca detail"}</span>
            <ChevronDown
              size={14}
              strokeWidth={1.5}
              className={`transition-transform duration-150 ${expanded ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        <div className="mt-3 text-[14px] leading-[1.65] text-[#c2c2c7] max-w-[88ch]">{summary}</div>
      </div>

      {expanded && sections.length > 0 && (
        <div className="px-6 py-5 border-t border-[rgba(237,237,237,0.08)] bg-[#141415]/55 grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-5">
          {sections.map((sec) => (
            <div key={sec.title} className="space-y-1.5">
              <h3 className="text-[13px] font-medium text-[#ededed]">{sec.title}</h3>
              <div className="text-[13px] leading-[1.65] text-[#a1a1a6]">{sec.body}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

interface ChartNoteProps {
  title: string;
  children: ReactNode;
}

export function ChartNote({ title, children }: ChartNoteProps) {
  return (
    <div className="mt-4 pt-3.5 border-t border-[rgba(237,237,237,0.07)] flex items-start gap-2.5 text-[13px] leading-[1.6] text-[#a1a1a6]">
      <Info size={15} strokeWidth={1.5} className="text-[#85858b] shrink-0 mt-0.5" />
      <div className="max-w-[92ch]">
        <span className="text-[#ededed] font-medium">{title}: </span>
        {children}
      </div>
    </div>
  );
}

interface GlossaryItem {
  term: string;
  formula?: string;
  explanation: string;
}

export function GlossaryGrid({ title, items }: { title: string; items: GlossaryItem[] }) {
  return (
    <section className="surface-card rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[15px] font-medium text-[#ededed]">{title}</h2>
        <span className="font-mono text-[11px] text-[#85858b]">Definisi & cara interpretasi</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <div
            key={item.term}
            className="rounded-[10px] bg-[#141415] border border-[rgba(237,237,237,0.07)] p-4 space-y-1.5"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-medium text-[#ededed]">{item.term}</span>
              {item.formula && (
                <span className="font-mono text-[11px] text-[#e5a024]">{item.formula}</span>
              )}
            </div>
            <p className="text-[12.5px] leading-[1.6] text-[#a1a1a6]">{item.explanation}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
