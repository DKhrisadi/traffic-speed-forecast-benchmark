# FlowCast Architecture

FlowCast is a **modular monolith** built for reproducible road traffic data acquisition, leakage-free spatio-temporal forecasting, and fair benchmarking across four experimental groups.

## Logical Pipeline

```text
Verified Real Data Sources
  ├── Zenodo Jakarta/BDG/SMG GeoPackages (10.5281/zenodo.18650760) [Spatial & 8-Period Prior]
  ├── Zenodo PEMS-BAY / METR-LA 5-min CSV (10.5281/zenodo.5146275) [Pipeline Benchmark Sanity Check]
  ├── TomTom Flow Segment Data API v4 / HERE Traffic v7            [Live Jakarta 5-min Collector]
  └── Open-Meteo Jakarta Weather API (CC-BY-4.0)                   [Causal Weather Covariates]
        |
        v
Source Adapters (TrafficSource Protocol)
        |
        v
Quota-Aware Idempotent Collector (backoff, jitter, Retry-After, DLQ)
        |
        v
Raw Immutable Parquet + Manifest Checksums
        |
        v
Domain-Informed Quality Validator (valid / suspect / rejected)
        |
        v
Causal Preprocessing + Spatial Road Graph + Chronological Splits
        |
        v
Causal Feature Engineering + Leakage Checklist Gate
        |
        v
Benchmark Engine (Group A Baselines / Group B Framework / Group C Custom / Group D Hybrid)
        |
        v
Reproducible Registry + Exported Tables + FastAPI Service + Streamlit Research Dashboard
```

## Core Design Principles

1. **Honest Provenance:** Every record distinguishes `observed_at` vs. `collected_at`, preserves `source_id` and `source_payload_hash`, and never conflates pipeline validation benchmarks (PEMS-BAY) with Indonesian local traffic validation (Jakarta).
2. **Dual-Mode Storage:** Local Parquet snapshots with SHA-256 manifests ensure zero-Docker reproducibility, while SQLAlchemy 2.0 ORM models cover all 14 relational tables for SQLite or PostgreSQL + PostGIS.
3. **Zero Future Bleed:** Preprocessing (`ffill` only), causal trailing windows, train-only scalers, out-of-fold residual correctors, and validation-only ensemble weights are enforced by an automated `tests/leakage/` suite.
