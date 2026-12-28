import {
  Activity,
  GitCompare,
  Map as MapIcon,
  Network,
  Search,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import type { SourceSummary } from "../api";

export type NavPage =
  | "overview"
  | "forecast"
  | "benchmark"
  | "spatial"
  | "quality"
  | "reproducibility";

interface SidebarProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  sources: SourceSummary[];
  benchmarkCount: number;
  segmentCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

function formatCompact(n: number | null): string {
  if (n === null) return "off";
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function Sidebar({
  activePage,
  onSelectPage,
  sources,
  benchmarkCount,
  segmentCount,
  searchQuery,
  onSearchChange,
}: SidebarProps) {
  const navItems: { id: NavPage; label: string; icon: typeof MapIcon; count?: string }[] = [
    { id: "overview", label: "Traffic overview", icon: MapIcon, count: "14.5k" },
    { id: "benchmark", label: "Model benchmark", icon: GitCompare, count: String(benchmarkCount) },
    { id: "forecast", label: "Forecast explorer", icon: Activity, count: String(segmentCount) },
    { id: "spatial", label: "Spatial graph", icon: Network },
    { id: "quality", label: "Data quality", icon: ShieldCheck },
    { id: "reproducibility", label: "Reproducibility", icon: Terminal },
  ];

  return (
    <aside className="w-[256px] shrink-0 sticky top-0 h-screen overflow-y-auto bg-[#0f0f10] border-r border-[rgba(237,237,237,0.08)] flex flex-col px-4 py-5 select-none">
      {/* Flat geometric wordmark (no gradient tile, no sparkle) */}
      <div className="flex items-center gap-2.5 px-2 mb-5">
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
        <span className="text-[16px] leading-none font-medium tracking-[-0.01em] text-[#ededed]">
          FlowCast
        </span>
      </div>

      {/* Quiet filter input */}
      <div className="relative mb-6">
        <Search
          size={15}
          strokeWidth={1.5}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#85858b] pointer-events-none"
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Filter segments"
          className="focus-ring w-full h-9 pl-9 pr-12 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.08)] text-[13px] text-[#ededed] placeholder:text-[#85858b] transition-colors duration-150 focus:border-[rgba(237,237,237,0.18)]"
        />
        <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[11px] text-[#85858b] bg-[#232325] border border-[rgba(237,237,237,0.08)] rounded px-1.5 py-0.5 leading-none">
          /
        </kbd>
      </div>

      {/* Navigation section */}
      <div className="px-2 mb-2 text-[12px] text-[#85858b] font-normal">Workspace</div>
      <nav className="flex flex-col gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              className={`focus-ring h-9 px-2.5 rounded-lg flex items-center justify-between text-[14px] transition-colors duration-150 ${
                active
                  ? "nav-item-active text-[#ededed] font-medium"
                  : "border border-transparent text-[#a1a1a6] hover:text-[#ededed] hover:bg-[#19191b]"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="w-5 flex items-center justify-center shrink-0">
                  <Icon
                    size={16}
                    strokeWidth={1.5}
                    className={active ? "text-[#ededed]" : "text-[#85858b]"}
                  />
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.count && (
                <span className="font-mono text-[12px] text-[#85858b] tabular-nums">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Data sources status ledger */}
      <div className="mt-6 pt-5 border-t border-[rgba(237,237,237,0.08)]">
        <div className="px-2 mb-2 text-[12px] text-[#85858b] font-normal">Data sources</div>
        <div className="flex flex-col gap-1">
          {sources.map((src) => (
            <div
              key={src.source_id}
              className="h-8 px-2.5 flex items-center justify-between text-[13px] text-[#a1a1a6]"
              title={`${src.role} (${src.license})`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="w-5 flex items-center justify-center shrink-0">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: src.available_locally ? "#4cc38a" : "#525258",
                    }}
                  />
                </span>
                <span className="truncate">{src.name}</span>
              </span>
              <span className="font-mono text-[12px] text-[#85858b] tabular-nums">
                {src.available_locally ? formatCompact(src.record_count) : "key"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
