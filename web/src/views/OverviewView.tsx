import { useEffect, useMemo, useState } from "react";
import { api, formatPeriodLabel, type JakartaOverview } from "../api";
import { CorridorMap, type MapMarkerPoint } from "../components/CorridorMap";
import { ChartNote, GlossaryGrid, NarrativePanel } from "../components/Narrative";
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

function classifyJamFactor(jf: number): string {
  if (jf < 1.0) return "arus bebas (free flow)";
  if (jf < 3.0) return "ramai lancar (light traffic)";
  if (jf < 6.0) return "padat merayap (moderate congestion)";
  if (jf < 8.0) return "macet berat (heavy congestion)";
  return "macet total (severe gridlock)";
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
  const busiestPeriod = [...data.period_summary].sort((a, b) => b.mean - a.mean)[0];
  const quietestPeriod = [...data.period_summary].sort((a, b) => a.mean - b.mean)[0];
  const currentMean = data.mean_jam_factor ?? 0;
  const topSeg = data.bottlenecks[0];
  const activeSegDetail = selectedSeg
    ? data.segments.find((s) => s.road_segment_id === selectedSeg) ??
      data.bottlenecks.find((s) => s.road_segment_id === selectedSeg)
    : null;
  const peakRatio =
    quietestPeriod && quietestPeriod.mean > 0 ? busiestPeriod.mean / quietestPeriod.mean : 1;

  return (
    <div className="space-y-6 view-enter">
      {/* Header + Period selector */}
      <div className="flex flex-wrap lg:flex-nowrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
            Jakarta corridors{" "}
            <span className="text-[#85858b] font-normal">{formatPeriodLabel(period)}</span>
          </h1>
          <p className="mt-1.5 text-[14px] text-[#a1a1a6]">
            14,549 OpenStreetMap road segments aggregated from 206.3M HERE observations (Zenodo DOI
            10.5281/zenodo.18650760)
          </p>
        </div>

        <div className="shrink-0 flex items-center gap-2">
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
          value={currentMean.toFixed(2)}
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

      {/* Deep Dynamic Executive Narrative */}
      <NarrativePanel
        eyebrow="Ringkasan analisis spasial · berubah otomatis mengikuti Time window"
        heading={`Kondisi jaringan jalan Jakarta pada ${formatPeriodLabel(period)}`}
        summary={
          <>
            Pada jendela waktu{" "}
            <span className="text-[#ededed] font-medium">{formatPeriodLabel(period)}</span>,
            rata-rata <span className="font-mono text-[#ededed]">Jam Factor (JF)</span> di seluruh{" "}
            <span className="font-mono text-[#ededed]">
              {(data.total_segments ?? 0).toLocaleString()}
            </span>{" "}
            segmen jalan Jakarta berada di angka{" "}
            <span className="font-mono text-[#e5a024]">{currentMean.toFixed(2)}</span> (kategori
            agregat kota: <span className="text-[#ededed]">{classifyJamFactor(currentMean)}</span>).
            Sebanyak 5% ruas terpadat (persentil ke-95) melampaui{" "}
            <span className="font-mono text-[#ededed]">{(data.p95_jam_factor ?? 0).toFixed(2)}</span>
            , dengan titik puncak rata-rata tertinggi tercatat pada segmen{" "}
            <span className="font-mono text-[#ededed]">{topSeg?.road_segment_id ?? "—"}</span>{" "}
            sebesar{" "}
            <span className="font-mono text-[#e5484d]">
              {topSeg ? topSeg.jam_factor_mean.toFixed(3) : "—"}
            </span>{" "}
            (dari{" "}
            <span className="font-mono text-[#ededed]">
              {topSeg ? topSeg.jam_factor_count.toLocaleString() : "0"}
            </span>{" "}
            observasi 15-menit sepanjang 11 bulan).
          </>
        }
        sections={[
          {
            title: "Mengapa angka rata-rata kota terlihat sekitar 2,0 padahal Jakarta sering macet parah",
            body: (
              <>
                Nilai <span className="font-mono text-[#ededed]">jam_factor_mean</span> di dataset
                Zenodo adalah rata-rata jangka panjang (Maret 2025 – Februari 2026) termasuk akhir
                pekan, hari libur nasional, dan ruas-ruas sekunder yang relatif lengang. Lihat kolom{" "}
                <span className="font-mono text-[#ededed]">jam_factor_std</span> dan{" "}
                <span className="font-mono text-[#ededed]">jam_factor_max</span>: pada segmen{" "}
                <span className="font-mono text-[#ededed]">{topSeg?.road_segment_id}</span>, standar
                deviasinya mencapai{" "}
                <span className="font-mono text-[#ededed]">
                  {topSeg ? topSeg.jam_factor_std.toFixed(2) : "—"}
                </span>{" "}
                dengan puncak maksimum{" "}
                <span className="font-mono text-[#e5484d]">
                  {topSeg ? topSeg.jam_factor_max.toFixed(1) : "—"} / 10.0
                </span>
                . Artinya ruas tersebut berulang kali mengalami kemacetan total sesaat di jam pulang
                kerja meski rata-rata 11 bulannya 2,25.
              </>
            ),
          },
          {
            title: "Perbandingan lintas 8 jendela waktu harian (pola diurnal Jakarta)",
            body: (
              <>
                Beban terpadat terjadi pada{" "}
                <span className="text-[#ededed] font-medium">
                  {busiestPeriod ? formatPeriodLabel(busiestPeriod.period) : "—"}
                </span>{" "}
                (rata-rata{" "}
                <span className="font-mono text-[#e5a024]">
                  {busiestPeriod ? busiestPeriod.mean.toFixed(2) : "—"}
                </span>
                ), sedangkan periode paling lengang adalah{" "}
                <span className="text-[#ededed] font-medium">
                  {quietestPeriod ? formatPeriodLabel(quietestPeriod.period) : "—"}
                </span>{" "}
                (rata-rata{" "}
                <span className="font-mono text-[#4cc38a]">
                  {quietestPeriod ? quietestPeriod.mean.toFixed(2) : "—"}
                </span>
                ) — atau sekitar{" "}
                <span className="font-mono text-[#ededed]">{peakRatio.toFixed(1)}×</span> lebih
                rendah. Perbedaan tajam ini menunjukkan sinyal musiman harian (diurnal) di Jakarta
                sangat dominan bagi model forecasting.
              </>
            ),
          },
          {
            title: "Peran jujur dataset Zenodo vs koleksi live TomTom / HERE",
            body: (
              <>
                Karena file GeoPackage publik di Zenodo sudah diagregasi ke 8 periode harian (demi
                kepatuhan lisensi redistribusi HERE API), halaman ini digunakan sebagai{" "}
                <span className="text-[#ededed]">
                  registri topologi jalan nyata, prior spasial, dan pemilih koordinat bottleneck
                </span>
                . Untuk melatih model forecasting time-series 5-menit asli Jakarta, koordinat 8
                koridor macet dari registri ini dipasangkan ke{" "}
                <span className="font-mono text-[#ededed]">TomTomFlowAdapter</span> (kuota gratis
                2.500 req/hari) dan kovariat cuaca real-time Open-Meteo.
              </>
            ),
          },
          {
            title: "Kovariat cuaca Jakarta terkini (Open-Meteo CC-BY-4.0)",
            body: latestWeather ? (
              <>
                Snapshot cuaca terbaru Jakarta mencatat suhu{" "}
                <span className="font-mono text-[#ededed]">
                  {(latestWeather.temperature_2m_c ?? 0).toFixed(1)}°C
                </span>
                , curah hujan{" "}
                <span className="font-mono text-[#ededed]">
                  {(latestWeather.rain_mm ?? 0).toFixed(1)} mm
                </span>
                , dan kecepatan angin{" "}
                <span className="font-mono text-[#ededed]">
                  {(latestWeather.wind_speed_10m_kmh ?? 0).toFixed(1)} km/h
                </span>
                . Dalam pipeline FlowCast, cuaca selalu digabungkan secara kausal dengan syarat{" "}
                <span className="font-mono text-[#ededed]">available_at ≤ observed_at</span> agar
                hujan masa depan tidak bocor ke fitur prediksi.
              </>
            ) : (
              <>Belum ada snapshot cuaca lokal. Jalankan skrip collect.py untuk menarik data Open-Meteo.</>
            ),
          },
        ]}
      />

      {/* Main asymmetric row: wide dark map (2/3) + narrow bottleneck rank list (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 surface-card rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div>
              <h2 className="text-[15px] font-medium text-[#ededed]">
                Spatial congestion distribution
              </h2>
              <p className="text-[12px] text-[#85858b] mt-0.5">
                Menampilkan {mapPoints.length} segmen (bottleneck teratas + sampel merata seluruh
                Jabodetabek)
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px] text-[#85858b]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#4cc38a]" />
                Lancar relatif
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#e5a024]" />
                Menengah
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#e5484d]" />
                Hotspot puncak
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

          <ChartNote title="Cara membaca peta">
            {activeSegDetail ? (
              <>
                Segmen terpilih{" "}
                <span className="font-mono text-[#e5a024]">{activeSegDetail.road_segment_id}</span>{" "}
                berada di koordinat{" "}
                <span className="font-mono text-[#ededed]">
                  ({activeSegDetail.latitude.toFixed(4)}, {activeSegDetail.longitude.toFixed(4)})
                </span>{" "}
                dengan rata-rata JF{" "}
                <span className="font-mono text-[#ededed]">
                  {activeSegDetail.jam_factor_mean.toFixed(3)}
                </span>{" "}
                ± std{" "}
                <span className="font-mono text-[#ededed]">
                  {activeSegDetail.jam_factor_std.toFixed(2)}
                </span>{" "}
                dan puncak maksimum{" "}
                <span className="font-mono text-[#e5484d]">
                  {activeSegDetail.jam_factor_max.toFixed(1)}
                </span>{" "}
                dari {activeSegDetail.jam_factor_count.toLocaleString()} pembacaan. Klik ulang titik
                untuk melepas sorotan.
              </>
            ) : (
              <>
                Setiap titik mewakili satu segmen jalan OpenStreetMap nyata. Warna memetakan posisi
                relatif segmen di periode ini: titik merah menandai 28% segmen dengan kepadatan
                tertinggi. Arahkan kursor untuk melihat ID segmen dan jumlah observasi, atau klik
                baris di daftar sebelah kanan untuk menyorot lokasinya di peta.
              </>
            )}
          </ChartNote>
        </div>

        <div className="lg:col-span-4 surface-card rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-[15px] font-medium text-[#ededed]">Top congestion bottlenecks</h2>
            <span className="font-mono text-[11px] text-[#85858b]">Mean JF</span>
          </div>
          <p className="text-[12px] text-[#85858b] mb-4">
            10 segmen dengan rata-rata kemacetan tertinggi pada {formatPeriodLabel(period)}. Klik
            untuk sorot di peta.
          </p>

          <div className="flex flex-col divide-y divide-[rgba(237,237,237,0.06)]">
            {data.bottlenecks.slice(0, 10).map((seg, idx) => {
              const barPct = Math.min(
                100,
                (seg.jam_factor_mean / (data.max_jam_factor || 3)) * 100
              );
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
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-[15px] font-medium text-[#ededed]">
            Diurnal congestion profile across 8 daily windows
          </h2>
          <span className="font-mono text-[11px] text-[#85858b]">Mean jam factor</span>
        </div>
        <p className="text-[12.5px] text-[#85858b] mb-4">
          Klik salah satu jendela waktu di bawah untuk memperbarui peta, metrik ringkas, dan daftar
          bottleneck di atas secara langsung.
        </p>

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

      {/* Jam Factor Reference Scale Glossary */}
      <GlossaryGrid
        title="Skala resmi HERE Jam Factor (0.0 – 10.0) & istilah spasial"
        items={[
          {
            term: "0.0 – 1.0 · Arus bebas",
            formula: "Free flow",
            explanation:
              "Kecepatan kendaraan mendekati batas kecepatan bebas hambatan (free-flow speed). Umum terjadi pada jendela dini hari (00:00–06:00).",
          },
          {
            term: "1.0 – 3.0 · Ramai lancar",
            formula: "Light traffic",
            explanation:
              "Volume kendaraan meningkat tetapi arus tetap bergerak stabil dengan perlambatan ringan di persimpangan utama.",
          },
          {
            term: "3.0 – 6.0 · Padat tersendat",
            formula: "Moderate",
            explanation:
              "Kecepatan turun signifikan dibanding normal. Antrean mulai terbentuk di bottleneck gerbang tol dan pertemuan arteri.",
          },
          {
            term: "6.0 – 8.0 · Macet berat",
            formula: "Heavy",
            explanation:
              "Pergerakan tersendat panjang (stop-and-go). Sering muncul pada jam puncak kerja (07:00–09:00 dan 17:00–19:00) atau saat hujan deras.",
          },
          {
            term: "8.0 – 10.0 · Macet total",
            formula: "Gridlock",
            explanation:
              "Arus nyaris berhenti total (≤ 5 km/h) atau terjadi penutupan/insiden jalan. Dalam FlowCast, nilai ekstrem ini tetap dipertahankan untuk audit.",
          },
          {
            term: "Persentil 95 (p95)",
            formula: "Top 5% ruas",
            explanation:
              "Batas nilai di mana 95% segmen Jakarta berada di bawahnya dan 5% ruas paling padat berada di atasnya — lebih jujur membaca kemacetan ekstrem dibanding rata-rata.",
          },
        ]}
      />
    </div>
  );
}
