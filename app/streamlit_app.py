"""FlowCast 6-page traffic forecasting research dashboard (unslop graphite design).

Direction:
- Product: Traffic forecasting research workbench comparing baseline, framework, custom, and hybrid models.
- Character: Exact, technical, calm.
- World: Traffic control room instruments and topographic road maps on matte graphite.
- Moments: Road-segment speed/congestion map and actual-vs-forecast horizon fan chart.
- Signature: Quiet monospace provenance strip (source, freshness dot, dataset version, git commit).
"""

import json
from pathlib import Path
from typing import Any

import pandas as pd
import streamlit as st

from flowcast.config import get_settings
from flowcast.tracking import LocalExperimentRegistry, get_git_commit
from flowcast.visualization import (
    build_forecast_fan_chart,
    build_horizon_benchmark_chart,
    build_spatial_scatter_map,
    format_model_label,
)

st.set_page_config(
    page_title="FlowCast — Traffic Forecasting Workbench",
    layout="wide",
    initial_sidebar_state="expanded",
)

UNSLOP_CSS = """
<style>
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap');

:root {
  --bg-sidebar: #0f0f10;
  --bg-page: #141415;
  --bg-card: #19191b;
  --bg-raised: #232325;
  --hairline: rgba(237, 237, 237, 0.08);
  --text-primary: #ededed;
  --text-secondary: #a1a1a6;
  --text-muted: #85858b;
  --accent: #3b82f6;
  --positive: #4cc38a;
  --negative: #e5484d;
}

html, body, [class*="css"] {
  font-family: 'IBM Plex Sans', -apple-system, sans-serif;
  background-color: var(--bg-page);
  color: var(--text-primary);
}

[data-testid="stAppViewContainer"] {
  background-color: var(--bg-page);
}

[data-testid="stHeader"] {
  background-color: var(--bg-page);
}

[data-testid="stSidebar"] {
  background-color: var(--bg-sidebar);
  border-right: 1px solid var(--hairline);
}

.fc-provenance {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  padding: 8px 16px;
  margin-bottom: 20px;
  background-color: var(--bg-card);
  border: 1px solid var(--hairline);
  border-radius: 8px;
  font-family: 'IBM Plex Mono', monospace;
  font-size: 12px;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.fc-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 6px;
  background-color: var(--positive);
}

.fc-stat-card {
  background-color: var(--bg-card);
  border: 1px solid var(--hairline);
  border-radius: 12px;
  padding: 16px 20px;
}

.fc-stat-label {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.fc-stat-value {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 28px;
  font-weight: 500;
  line-height: 1.1;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.fc-stat-meta {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 8px;
}

h1, h2, h3 {
  font-weight: 500 !important;
  letter-spacing: -0.01em;
}
</style>
"""
st.markdown(UNSLOP_CSS, unsafe_allow_html=True)


def _stat_card(label: str, value: str, meta: str) -> None:
    st.markdown(
        f"""
        <div class="fc-stat-card">
          <div class="fc-stat-label">{label}</div>
          <div class="fc-stat-value">{value}</div>
          <div class="fc-stat-meta">{meta}</div>
        </div>
        """,
        unsafe_allow_html=True,
    )


def _provenance_strip(source_label: str, dataset_version: str, commit: str | None) -> None:
    commit_text = commit or "local"
    st.markdown(
        f"""
        <div class="fc-provenance">
          <span><span class="fc-dot"></span>Source: {source_label}</span>
          <span>Dataset: {dataset_version}</span>
          <span>Commit: {commit_text}</span>
        </div>
        """,
        unsafe_allow_html=True,
    )


def _load_artifacts() -> dict[str, Any]:
    settings = get_settings()
    registry = LocalExperimentRegistry(Path("artifacts/experiments"))
    runs = registry.list_runs()

    jkt_segments_path = settings.raw_dir / "zenodo_jkt_segments.parquet"
    jkt_periods_path = settings.raw_dir / "zenodo_jkt_periods.parquet"
    processed_files = sorted(
        [
            p
            for p in settings.processed_dir.glob("*.parquet")
            if not p.name.endswith("_edges.parquet")
        ],
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )
    quality_reports = sorted(
        settings.interim_dir.glob("*_quality_report.json"),
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )

    return {
        "settings": settings,
        "registry": registry,
        "runs": runs,
        "jkt_segments": pd.read_parquet(jkt_segments_path)
        if jkt_segments_path.exists()
        else pd.DataFrame(),
        "jkt_periods": pd.read_parquet(jkt_periods_path)
        if jkt_periods_path.exists()
        else pd.DataFrame(),
        "dataset_path": processed_files[0] if processed_files else None,
        "quality_reports": [json.loads(p.read_text(encoding="utf-8")) for p in quality_reports],
        "git_commit": get_git_commit(),
    }


def main() -> None:
    ctx = _load_artifacts()
    dataset_version = ctx["dataset_path"].stem if ctx["dataset_path"] else "not built"

    st.sidebar.markdown("### FlowCast")
    st.sidebar.caption("Traffic forecasting research workbench")
    page = st.sidebar.radio(
        "Workspace view",
        [
            "Traffic overview",
            "Forecast explorer",
            "Model benchmark",
            "Spatial analysis",
            "Data quality",
            "Experiment reproducibility",
        ],
        label_visibility="collapsed",
    )

    if page == "Traffic overview":
        st.title("Traffic overview")
        _provenance_strip(
            "Zenodo Jakarta (10.5281/zenodo.18650760)", dataset_version, ctx["git_commit"]
        )
        jkt_segs: pd.DataFrame = ctx["jkt_segments"]
        if jkt_segs.empty:
            st.info(
                "Run `uv run python scripts/fetch_real_data.py` to populate Jakarta road segments."
            )
            return

        c1, c2, c3, c4 = st.columns(4)
        with c1:
            _stat_card("Jakarta segments", f"{len(jkt_segs):,}", "Zenodo evening_peak_jkt")
        with c2:
            _stat_card(
                "Mean jam factor", f"{jkt_segs['jam_factor_mean'].mean():.2f}", "Scale 0.0 to 10.0"
            )
        with c3:
            _stat_card(
                "Peak segment max",
                f"{jkt_segs['jam_factor_mean'].max():.2f}",
                "Highest evening mean",
            )
        with c4:
            _stat_card("Benchmarks logged", str(len(ctx["runs"])), "Groups A to D")

        st.markdown("#### Jakarta evening peak congestion map (top 600 sampled segments)")
        sample = jkt_segs.head(600).copy()
        st.plotly_chart(
            build_spatial_scatter_map(
                sample,
                color_col="jam_factor_mean",
                hover_name_col="road_segment_id",
                title_unit="Jam factor",
                reverse_scale=True,
            ),
            use_container_width=True,
        )

    elif page == "Forecast explorer":
        st.title("Forecast explorer")
        _provenance_strip("PEMS-BAY 5-min pipeline benchmark", dataset_version, ctx["git_commit"])
        runs = ctx["runs"]
        if not runs:
            st.info(
                "Run `uv run python scripts/run_benchmark_suite.py` to generate forecast artifacts."
            )
            return

        run_map = {
            f"{r['model_group']} | {r['model_name']} ({r['experiment_id'][-6:]})": r for r in runs
        }
        chosen_label = st.selectbox("Model run", list(run_map.keys()))
        chosen = run_map[chosen_label]
        preds_path = ctx["registry"].artifacts_dir / chosen["experiment_id"] / "predictions.parquet"
        preds_df = pd.read_parquet(preds_path)

        col_a, col_b = st.columns(2)
        with col_a:
            seg = st.selectbox("Road segment", sorted(preds_df["road_segment_id"].unique()))
        with col_b:
            horizon = st.selectbox(
                "Forecast horizon (steps)",
                sorted(int(h) for h in preds_df["horizon_steps"].unique()),
            )

        h_df = preds_df.loc[preds_df["horizon_steps"] == horizon]
        st.plotly_chart(
            build_forecast_fan_chart(h_df, segment_id=seg, model_label=str(chosen["model_name"])),
            use_container_width=True,
        )

    elif page == "Model benchmark":
        st.title("Model benchmark")
        _provenance_strip("PEMS-BAY 5-min pipeline benchmark", dataset_version, ctx["git_commit"])
        runs = ctx["runs"]
        if not runs:
            st.info("No experiment runs recorded yet.")
            return

        metric_choice = st.radio("Error metric", ["MAE", "RMSE", "WAPE"], horizontal=True)
        st.plotly_chart(
            build_horizon_benchmark_chart(runs, metric=metric_choice.lower()),
            use_container_width=True,
        )
        rows = [
            {
                "Group": str(r.get("model_group", "")).capitalize(),
                "Model": format_model_label(str(r.get("model_name") or r.get("model_family"))),
                "MAE (km/h)": round(float(r.get("overall_metrics", {}).get("mae", 0.0)), 3),
                "RMSE (km/h)": round(float(r.get("overall_metrics", {}).get("rmse", 0.0)), 3),
                "WAPE": round(float(r.get("overall_metrics", {}).get("wape", 0.0)), 4),
                "Train (s)": r.get("operational", {}).get("train_duration_seconds"),
                "p95 latency (ms)": r.get("operational", {}).get("infer_p95_ms"),
            }
            for r in runs
        ]
        st.dataframe(
            pd.DataFrame(rows).sort_values("MAE (km/h)"),
            hide_index=True,
            use_container_width=True,
        )

    elif page == "Spatial analysis":
        st.title("Spatial analysis")
        _provenance_strip("Spatial road graph", dataset_version, ctx["git_commit"])
        edges_path = ctx["settings"].processed_dir / f"{dataset_version}_edges.parquet"
        if ctx["dataset_path"] and edges_path.exists():
            data_df = pd.read_parquet(ctx["dataset_path"])
            edges_df = pd.read_parquet(edges_path)
            latest_by_seg = data_df.sort_values("observed_at").groupby("road_segment_id").tail(1)
            c1, c2 = st.columns([2, 1])
            with c1:
                st.plotly_chart(
                    build_spatial_scatter_map(
                        latest_by_seg,
                        color_col="speed_kmh",
                        hover_name_col="road_name",
                        title_unit="Speed (km/h)",
                    ),
                    use_container_width=True,
                )
            with c2:
                st.markdown("#### Graph edges")
                st.dataframe(edges_df.head(25), hide_index=True, use_container_width=True)
        else:
            st.info("Build a processed dataset first using `scripts/build_dataset.py`.")

    elif page == "Data quality":
        st.title("Data quality")
        _provenance_strip("Domain-informed validator", dataset_version, ctx["git_commit"])
        reports = ctx["quality_reports"]
        if not reports:
            st.info("Run `scripts/validate_data.py` to generate a quality report.")
            return
        rep = reports[0]
        c1, c2, c3, c4 = st.columns(4)
        with c1:
            _stat_card("Total rows", f"{rep['total_rows']:,}", rep["dataset_name"])
        with c2:
            _stat_card("Valid rows", f"{rep['valid_rows']:,}", "Preserved for modeling")
        with c3:
            _stat_card("Suspect rows", f"{rep['suspect_rows']:,}", "Flagged for review")
        with c4:
            _stat_card("Rejected rows", f"{rep['rejected_rows']:,}", "Excluded cleanly")
        st.json(rep)

    else:
        st.title("Experiment reproducibility")
        _provenance_strip("Local experiment registry", dataset_version, ctx["git_commit"])
        runs = ctx["runs"]
        if not runs:
            st.info("No experiment runs recorded yet.")
            return
        selected_id = st.selectbox("Experiment ID", [r["experiment_id"] for r in runs])
        full_record = ctx["registry"].load_run(selected_id)
        st.json(full_record)


if __name__ == "__main__":
    main()
