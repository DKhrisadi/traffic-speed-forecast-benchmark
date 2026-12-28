export type RoleKey =
  | "hybrid_fusion"
  | "hybrid_residual"
  | "custom"
  | "framework"
  | "baseline_mean"
  | "baseline_persistence";

export interface RunEntry {
  role_key: RoleKey;
  experiment_id: string;
  model_group: string;
  model_family: string;
  model_name: string;
  parameters: Record<string, unknown>;
  seed: number;
  overall_metrics: Record<string, number>;
  metrics_by_horizon: Record<string, Record<string, number>>;
  operational: {
    train_duration_seconds: number;
    train_peak_mb: number;
    infer_median_ms: number;
    infer_p95_ms: number;
    infer_peak_mb: number;
  };
  split_boundaries: {
    train_end?: string;
    val_end?: string;
    n_eval_rows?: number;
    n_origins?: number;
  };
}

export interface ComparisonEntry {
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

export interface OverlayPoint {
  origin_at: string;
  target_at: string;
  actual: number;
  framework?: number;
  framework_lo?: number;
  framework_hi?: number;
  custom?: number;
  custom_lo?: number;
  custom_hi?: number;
  hybrid_fusion?: number;
  hybrid_residual?: number;
  baseline_persistence?: number;
  baseline_mean?: number;
}

export interface StaticBenchmarkBundle {
  generated_at: string;
  git_commit: string | null;
  dataset: {
    version: string;
    source_doi: string;
    total_observations: number;
    n_sensors: number;
    frequency_minutes: number;
    horizons_steps: number[];
    split: {
      train_end?: string;
      val_end?: string;
      n_eval_rows?: number;
      n_origins?: number;
    };
  };
  segments: { id: string; name: string }[];
  runs: RunEntry[];
  comparisons: {
    vs_persistence?: ComparisonEntry[];
    vs_framework?: ComparisonEntry[];
  };
  forecast_series: Record<string, Record<string, OverlayPoint[]>>;
  jakarta_context: {
    available: boolean;
    doi?: string;
    total_segments?: number;
    total_period_rows?: number;
    evening_peak_mean_jf?: number;
    night_mean_jf?: number;
  };
}

export const MODEL_META: Record<
  RoleKey,
  { label: string; shortLabel: string; category: string; color: string; isMainThree: boolean }
> = {
  hybrid_fusion: {
    label: "Hybrid Fusion (Framework + Custom)",
    shortLabel: "Hybrid Fusion",
    category: "Hybrid",
    color: "#e5a024",
    isMainThree: true,
  },
  custom: {
    label: "Custom Model (LightGBM Global)",
    shortLabel: "Custom (LightGBM)",
    category: "Custom",
    color: "#ededed",
    isMainThree: true,
  },
  framework: {
    label: "Framework (StatsForecast AutoTheta)",
    shortLabel: "Framework (AutoTheta)",
    category: "Framework",
    color: "#5ea3c9",
    isMainThree: true,
  },
  hybrid_residual: {
    label: "Hybrid Residual (Framework + Custom Corrector)",
    shortLabel: "Hybrid Residual",
    category: "Hybrid",
    color: "#d47276",
    isMainThree: true,
  },
  baseline_mean: {
    label: "Baseline — Historical Mean",
    shortLabel: "Historical Mean",
    category: "Baseline",
    color: "#7e7e86",
    isMainThree: false,
  },
  baseline_persistence: {
    label: "Baseline — Persistence",
    shortLabel: "Persistence",
    category: "Baseline",
    color: "#57575e",
    isMainThree: false,
  },
};
