import { useEffect, useState } from "react";
import {
  api,
  type BenchmarkRun,
  type HealthInfo,
  type SegmentItem,
  type SourceSummary,
  type StatisticalComparison,
} from "./api";
import { Sidebar, type NavPage } from "./components/Sidebar";
import { BenchmarkView } from "./views/BenchmarkView";
import { ForecastView } from "./views/ForecastView";
import { OverviewView } from "./views/OverviewView";
import { QualityView } from "./views/QualityView";
import { ReproducibilityView } from "./views/ReproducibilityView";
import { SpatialView } from "./views/SpatialView";

const PAGE_TITLES: Record<NavPage, string> = {
  overview: "Traffic overview",
  benchmark: "Model benchmark",
  forecast: "Forecast explorer",
  spatial: "Spatial graph",
  quality: "Data quality",
  reproducibility: "Reproducibility",
};

export function App() {
  const [page, setPage] = useState<NavPage>("benchmark");
  const [searchQuery, setSearchQuery] = useState("");
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [sources, setSources] = useState<SourceSummary[]>([]);
  const [runs, setRuns] = useState<BenchmarkRun[]>([]);
  const [datasetVersion, setDatasetVersion] = useState("pems_bay_5min_v1");
  const [comparisons, setComparisons] = useState<StatisticalComparison[]>([]);
  const [segments, setSegments] = useState<SegmentItem[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.health(),
      api.sources(),
      api.benchmarksLatest(),
      api.benchmarkComparisons(),
      api.segments(),
    ])
      .then(([h, src, bench, comp, seg]) => {
        setHealth(h);
        setSources(src);
        setRuns(bench.benchmarks);
        setDatasetVersion(bench.dataset_version || "pems_bay_5min_v1");
        setComparisons(comp.comparisons);
        setSegments(seg.items);
      })
      .catch((err: Error) => setLoadError(err.message));
  }, []);

  return (
    <div className="min-h-screen flex bg-[#141415] text-[#ededed]">
      <Sidebar
        activePage={page}
        onSelectPage={setPage}
        sources={sources}
        benchmarkCount={runs.length}
        segmentCount={segments.length}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Quiet 56px top bar with signature route-telemetry provenance strip */}
        <header className="h-14 px-7 border-b border-[rgba(237,237,237,0.08)] flex items-center justify-between gap-4 bg-[#141415] sticky top-0 z-20">
          <div className="flex items-center gap-2 text-[13px] text-[#a1a1a6]">
            <span className="text-[#ededed] font-medium">{PAGE_TITLES[page]}</span>
          </div>

          {/* Signature telemetry provenance bar */}
          <div className="flex items-center gap-4 font-mono text-[12px] text-[#85858b] tabular-nums">
            <span className="inline-flex items-center gap-2 text-[#a1a1a6]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" />
              {datasetVersion}
            </span>
            <span className="hidden sm:inline text-[rgba(237,237,237,0.16)]">·</span>
            <span className="hidden sm:inline">5-min cadence</span>
            <span className="hidden md:inline text-[rgba(237,237,237,0.16)]">·</span>
            <span className="hidden md:inline">commit {health?.git_commit ?? "local"}</span>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1520px] mx-auto px-7 py-7">
          {loadError ? (
            <div className="surface-card rounded-xl p-6 text-[14px] text-[#e5484d]">
              Unable to reach FlowCast API ({loadError}). Start FastAPI on port 8000.
            </div>
          ) : page === "overview" ? (
            <OverviewView searchQuery={searchQuery} />
          ) : page === "benchmark" ? (
            <BenchmarkView
              runs={runs}
              comparisons={comparisons}
              datasetVersion={datasetVersion}
            />
          ) : page === "forecast" ? (
            <ForecastView runs={runs} segments={segments} searchQuery={searchQuery} />
          ) : page === "spatial" ? (
            <SpatialView />
          ) : page === "quality" ? (
            <QualityView />
          ) : (
            <ReproducibilityView runs={runs} />
          )}
        </main>
      </div>
    </div>
  );
}
