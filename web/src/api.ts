export interface HealthInfo {
  status: string;
  version: string;
  git_commit: string | null;
  timestamp_utc: string;
}

export interface SourceSummary {
  source_id: string;
  name: string;
  role: string;
  license: string;
  geography: string;
  available_locally: boolean;
  record_count: number | null;
}

export interface JakartaSegment {
  road_segment_id: string;
  zenodo_fid: number;
  latitude: number;
  longitude: number;
  jam_factor_mean: number;
  jam_factor_std: number;
  jam_factor_count: number;
  jam_factor_max: number;
}

export interface JakartaPeriodStat {
  period: string;
  count: number;
  mean: number;
  std: number;
  max: number;
}

export interface WeatherPoint {
  observed_at: string;
  temperature_2m_c: number | null;
  rain_mm: number | null;
  precipitation_mm: number | null;
  wind_speed_10m_kmh: number | null;
}

export interface JakartaOverview {
  available: boolean;
  source_id?: string;
  doi?: string;
  selected_period?: string;
  total_segments?: number;
  mean_jam_factor?: number;
  p95_jam_factor?: number;
  max_jam_factor?: number;
  period_summary: JakartaPeriodStat[];
  bottlenecks: JakartaSegment[];
  segments: JakartaSegment[];
  weather: WeatherPoint[];
}

export interface BenchmarkRun {
  experiment_id: string;
  experiment_name: string;
  dataset_version: string;
  model_group: string;
  model_family: string;
  model_name: string;
  seed: number;
  created_at: string;
  git_commit: string | null;
  overall_metrics: Record<string, number>;
  metrics_by_horizon: Record<string, Record<string, number>>;
  operational: {
    train_duration_seconds: number;
    train_peak_mb: number;
    infer_median_ms: number;
    infer_p95_ms: number;
    infer_peak_mb: number;
  };
}

export interface BenchmarksLatestResponse {
  count: number;
  dataset_version: string;
  git_commit: string | null;
  generated_at: string;
  benchmarks: BenchmarkRun[];
}

export interface StatisticalComparison {
  baseline_id: string;
  candidate_id: string;
  n_pairs: number;
  bootstrap_mae_diff_cand_minus_base?: {
    mean_mae_diff: number;
    ci_low: number;
    ci_high: number;
  };
  diebold_mariano?: {
    dm_stat: number;
    p_value: number;
  };
}

export interface SegmentItem {
  road_segment_id: string;
  road_name: string | null;
  latitude: number | null;
  longitude: number | null;
  source_id: string | null;
}

export interface ForecastPoint {
  road_segment_id: string;
  origin_at: string;
  target_at: string;
  horizon_steps: number;
  y_true: number;
  y_pred: number;
  lower_bound?: number | null;
  upper_bound?: number | null;
}

export interface ForecastResponse {
  forecast_id: string;
  road_segment_id: string;
  model_version: string;
  dataset_version: string;
  data_timestamp: string;
  forecast_created_at: string;
  horizon_minutes: number;
  predictions: ForecastPoint[];
}

export interface SpatialGraphResponse {
  dataset_version: string;
  nodes: {
    road_segment_id: string;
    road_name: string;
    latitude: number;
    longitude: number;
    latest_speed_kmh: number;
    mean_speed_kmh: number;
  }[];
  edges: {
    source_segment_id: string;
    target_segment_id: string;
    distance_meters: number;
    weight: number;
  }[];
}

export interface QualityReport {
  dataset_name: string;
  generated_at: string;
  total_rows: number;
  valid_rows: number;
  suspect_rows: number;
  rejected_rows: number;
  duplicate_rows: number;
  stale_rows: number;
  invalid_coordinate_rows: number;
  negative_speed_rows: number;
  implausible_high_speed_rows: number;
  irregular_interval_segments: string[];
  missing_rate_by_segment: Record<string, number>;
  max_staleness_seconds: number | null;
  issues: string[];
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} loading ${url}`);
  }
  return (await res.json()) as T;
}

export const api = {
  health: () => fetchJson<HealthInfo>("/health"),
  sources: () => fetchJson<SourceSummary[]>("/sources"),
  jakartaOverview: (period: string) =>
    fetchJson<JakartaOverview>(`/jakarta/overview?period=${encodeURIComponent(period)}&limit=500`),
  benchmarksLatest: () => fetchJson<BenchmarksLatestResponse>("/benchmarks/latest"),
  benchmarkComparisons: () =>
    fetchJson<{ comparisons: StatisticalComparison[] }>("/benchmarks/comparisons"),
  segments: () => fetchJson<{ total: number; items: SegmentItem[] }>("/segments?limit=100"),
  forecast: (segmentId: string, horizonSteps: number, experimentId: string) =>
    fetchJson<ForecastResponse>(
      `/segments/${encodeURIComponent(segmentId)}/forecast?horizon_steps=${horizonSteps}&experiment_id=${encodeURIComponent(experimentId)}`
    ),
  experimentDetail: (experimentId: string) =>
    fetchJson<Record<string, unknown>>(`/experiments/${encodeURIComponent(experimentId)}`),
  spatialGraph: () => fetchJson<SpatialGraphResponse>("/spatial/graph"),
  dataQuality: () => fetchJson<{ count: number; reports: QualityReport[] }>("/data-quality/summary"),
};

const MODEL_LABELS: Record<string, string> = {
  hybrid_ensemble_historical_mean_persistence: "Hybrid ensemble",
  lightgbm_global: "LightGBM global",
  historical_mean: "Historical mean",
  persistence: "Persistence",
  statsforecast_auto_theta: "StatsForecast AutoTheta",
  hybrid_residual_historical_mean: "Hybrid residual",
  seasonal_naive_288: "Seasonal naive (24h)",
};

export function formatModelName(raw: string): string {
  return MODEL_LABELS[raw] ?? raw.replaceAll("_", " ");
}

const PERIOD_LABELS: Record<string, string> = {
  night: "Night (00–06)",
  morning_peak: "Morning peak (06–09)",
  morning_offpeak: "Morning off-peak (09–12)",
  lunch_hours: "Midday (12–14)",
  afternoon_offpeak: "Afternoon (14–16)",
  evening_peak: "Evening peak (16–19)",
  evening_offpeak: "Evening (19–22)",
  late_night: "Late night (22–00)",
};

export function formatPeriodLabel(period: string): string {
  return PERIOD_LABELS[period] ?? period.replaceAll("_", " ");
}
