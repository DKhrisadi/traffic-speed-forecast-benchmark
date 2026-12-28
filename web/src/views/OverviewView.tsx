import { useEffect, useMemo, useState } from "react";
import { api, formatPeriodLabel, type JakartaOverview } from "../api";
import { CorridorMap, type MapMarkerPoint } from "../components/CorridorMap";
import { StatCard } from "../components/StatCard";

const PERIOD_ORDER = [
  "morning_peak",
  "morning_offpeak",
  "lunch_hours",
  "afternoon_offpeak",
  "evening_peak",
  "evening_offpeak",
  "late_night",
  "night",
];

interface OverviewViewProps {
  searchQuery: string;
}

export function OverviewView({ searchQuery }: OverviewViewProps) {
  const [period, setPeriod] = useState("evening_peak");
  const [data, setData] = useState<JakartaOverview | null>(null);
  const [selectedSeg, setSelectedSeg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .jakartaOverview(period)
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period]);

  const mapPoints = useMemo<MapMarkerPoint[]>(() => {
    if (!data?.segments) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.segments
      .filter((s) => !q || s.road_segment_id.toLowerCase().includes(q))
      .map((s) => ({
        id: s.road_segment_id,
        label: s.road_segment_id,
        latitude: s.latitude,
        longitude: s.longitude,
        value: s.jam_factor_mean,
        detail: `${s.jam_factor_count.toLocaleString()} obs`,
      }));
  }, [data, searchQuery]);

  const latestWeather = data?.weather?.[0];

  if (loading && !data) {
    return (
      <div className="space-y-6 view-enter">
        <div className="h-10 w-64 rounded-lg bg-[#19191b]" />
        <div className="grid grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((k) => (
            <div key={k} className="h-[116px] rounded-xl bg-[#19191b]" />
          ))}
        </div>
        <div className="h-[420px] rounded-xl bg-[#19191b]" />
      </div>
    );
  }

  if (!data?.available) {
    return (
      <div className="surface-card rounded-xl p-6 text-[14px] text-[#a1a1a6]">
        Run <code className="text-[#ededed]">uv run python scripts/fetch_real_data.py</code> to load
        Jakarta Zenodo segments.
      </div>
    );
  }

  const periodMax = Math.max(...data.period_summary.map((p) => p.mean), 2.5);

  return (
    <div className="space-y-6 view-enter">
      {/* Header + Period selector */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
            Jakarta corridors{" "}
            <span className="text-[#85858b] font-normal">{formatPeriodLabel(period)}</span>
          </h1>
          <p className="mt-1.5 text-[14px] text-[#a1a1a6]">
            14,549 OpenStreetMap road segments aggregated from 206.3M HERE observations (Zenodo DOI
            10.5281/zenodo.18650760)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="period-select" className="text-[12px] text-[#85858b]">
            Time window
          </label>
          <select
            id="period-select"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="focus-ring h-9 px-3 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed]"
          >
            {PERIOD_ORDER.map((p) => (
              <option key={p} value={p}>
                {formatPeriodLabel(p)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Stat row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Monitored segments"
          value={(data.total_segments ?? 0).toLocaleString()}
          delta="WGS84 Jakarta network"
        />
        <StatCard
          label="Mean jam factor"
          value={(data.mean_jam_factor ?? 0).toFixed(2)}
          delta="Scale 0.0 free to 10.0 gridlock"
          deltaTone="accent"
        />
        <StatCard
          label="Peak segment mean"
          value={(data.max_jam_factor ?? 0).toFixed(2)}
          delta={`p95 ${(data.p95_jam_factor ?? 0).toFixed(2)} across city`}
          deltaTone="negative"
        />
        <StatCard
          label="Jakarta weather"
          value={
            latestWeather?.temperature_2m_c !== null && latestWeather?.temperature_2m_c !== undefined
              ? `${latestWeather.temperature_2m_c.toFixed(1)}°C`
              : "—"
          }
          delta={
            latestWeather
              ? `Rain ${(latestWeather.rain_mm ?? 0).toFixed(1)} mm · Open-Meteo`
              : "No weather snapshot"
          }
          deltaTone={(latestWeather?.rain_mm ?? 0) > 0 ? "accent" : "positive"}
        />
      </div>

      {/* Main asymmetric row: wide dark map (2/3) + narrow bottleneck rank list (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 surface-card rounded-2xl p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-medium text-[#ededed]">
                Spatial congestion distribution
              </h2>
              <p className="text-[12px] text-[#85858b] mt-0.5">
                Showing {mapPoints.length} segments (highest bottlenecks plus citywide spatial
                sample)
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px] text-[#85858b]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#4cc38a]" />
                Lower
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#e5a024]" />
                Mid
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#e5484d]" />
                Peak
              </span>
            </div>
          </div>

          <CorridorMap
            points={mapPoints}
            unit="JF"
            reverseScale
            selectedId={selectedSeg}
            onSelect={(id) => setSelectedSeg((prev) => (prev === id ? null : id))}
            height={420}
          />
        </div>

        <div className="lg:col-span-4 surface-card rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[15px] font-medium text-[#ededed]">Top congestion bottlenecks</h2>
            <span className="font-mono text-[11px] text-[#85858b]">Mean JF</span>
          </div>

          <div className="flex flex-col divide-y divide-[rgba(237,237,237,0.06)]">
            {data.bottlenecks.slice(0, 10).map((seg, idx) => {
              const barPct = Math.min(100, (seg.jam_factor_mean / (data.max_jam_factor || 3)) * 100);
              const isSelected = selectedSeg === seg.road_segment_id;
              return (
                <button
                  key={seg.road_segment_id}
                  type="button"
                  onClick={() => setSelectedSeg(isSelected ? null : seg.road_segment_id)}
                  className={`focus-ring py-2.5 px-2 -mx-2 rounded-lg text-left transition-colors duration-150 ${
                    isSelected ? "bg-[#232325]" : "hover:bg-[#232325]/50"
                  }`}
                >
                  <div className="flex items-center justify-between text-[13px] mb-1.5">
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] text-[#85858b] w-4 tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="font-mono text-[#ededed] truncate">
                        {seg.road_segment_id}
                      </span>
                    </span>
                    <span className="font-mono text-[#e5a024] tabular-nums">
                      {seg.jam_factor_mean.toFixed(3)}
                    </span>
                  </div>
                  <div className="h-1 w-full rounded-full bg-[#232325] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#e5a024]"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Period comparison ranked bar strip */}
      <div className="surface-card rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[15px] font-medium text-[#ededed]">
            Diurnal congestion profile across 8 daily windows
          </h2>
          <span className="font-mono text-[11px] text-[#85858b]">Mean jam factor</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {PERIOD_ORDER.map((pKey) => {
            const stat = data.period_summary.find((s) => s.period === pKey);
            if (!stat) return null;
            const active = pKey === period;
            const widthPct = (stat.mean / periodMax) * 100;
            return (
              <button
                key={pKey}
                type="button"
                onClick={() => setPeriod(pKey)}
                className={`focus-ring rounded-[10px] p-3 text-left border transition-colors duration-150 ${
                  active
                    ? "bg-[#232325] border-[rgba(229,160,36,0.4)]"
                    : "bg-[#141415] border-[rgba(237,237,237,0.06)] hover:border-[rgba(237,237,237,0.14)]"
                }`}
              >
                <div className="flex items-center justify-between text-[12px] mb-2">
                  <span className={active ? "text-[#ededed] font-medium" : "text-[#a1a1a6]"}>
                    {formatPeriodLabel(pKey)}
                  </span>
                  <span className="font-mono text-[#ededed] tabular-nums">
                    {stat.mean.toFixed(2)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#232325] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: active ? "#e5a024" : "#68686e",
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
