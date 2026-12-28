"""Plotly visual builders strictly aligned with FlowCast's unslop graphite design tokens."""

import pandas as pd
import plotly.graph_objects as go

# Unslop Graphite Dark Ramp + single controlled cobalt accent + muted semantics
BG_SURFACE = "#19191b"
BG_PLOT = "#141415"
TEXT_PRIMARY = "#ededed"
TEXT_SECONDARY = "#a1a1a6"
TEXT_MUTED = "#85858b"
GRID_HAIRLINE = "rgba(237, 237, 237, 0.08)"
ACCENT_COBALT = "#3b82f6"
ACCENT_BAND = "rgba(59, 130, 246, 0.16)"
SEMANTIC_POSITIVE = "#4cc38a"
SEMANTIC_NEGATIVE = "#e5484d"
NEUTRAL_SERIES = ("#a1a1a6", "#6e6e73", "#c7c7cc", "#4cc38a")

BASE_LAYOUT: dict[str, object] = {
    "paper_bgcolor": BG_SURFACE,
    "plot_bgcolor": BG_PLOT,
    "font": {
        "family": "IBM Plex Sans, -apple-system, sans-serif",
        "color": TEXT_PRIMARY,
        "size": 13,
    },
    "margin": {"l": 48, "r": 20, "t": 28, "b": 40},
    "hoverlabel": {
        "bgcolor": "#232325",
        "bordercolor": "rgba(237, 237, 237, 0.14)",
        "font": {"family": "IBM Plex Mono, monospace", "size": 12, "color": TEXT_PRIMARY},
    },
    "legend": {
        "orientation": "h",
        "yanchor": "top",
        "y": -0.22,
        "xanchor": "left",
        "x": 0.0,
        "font": {"size": 12, "color": TEXT_SECONDARY},
    },
}

_SHORT_MODEL_LABELS: dict[str, str] = {
    "hybrid_ensemble_historical_mean_persistence": "Hybrid ensemble",
    "lightgbm_global": "LightGBM global",
    "historical_mean": "Historical mean",
    "persistence": "Persistence",
    "statsforecast_auto_theta": "StatsForecast AutoTheta",
    "hybrid_residual_historical_mean": "Hybrid residual",
    "seasonal_naive_288": "Seasonal naive (24h)",
}


def format_model_label(raw_name: str) -> str:
    """Return a compact human-readable model label for charts and tables."""
    return _SHORT_MODEL_LABELS.get(raw_name, raw_name.replace("_", " "))


def build_forecast_fan_chart(
    preds_df: pd.DataFrame,
    segment_id: str,
    model_label: str,
) -> go.Figure:
    """Plot actual vs predicted speed with optional 80% calibrated prediction band."""
    sub = preds_df.loc[preds_df["road_segment_id"] == segment_id].sort_values("target_at").copy()
    fig = go.Figure()

    if "lower_bound" in sub.columns and "upper_bound" in sub.columns:
        has_band = sub["lower_bound"].notna() & sub["upper_bound"].notna()
        if has_band.any():
            b = sub.loc[has_band]
            fig.add_trace(
                go.Scatter(
                    x=b["target_at"],
                    y=b["upper_bound"],
                    mode="lines",
                    line={"width": 0},
                    showlegend=False,
                    hoverinfo="skip",
                )
            )
            fig.add_trace(
                go.Scatter(
                    x=b["target_at"],
                    y=b["lower_bound"],
                    mode="lines",
                    line={"width": 0},
                    fill="tonexty",
                    fillcolor=ACCENT_BAND,
                    name="80% interval",
                    hoverinfo="skip",
                )
            )

    fig.add_trace(
        go.Scatter(
            x=sub["target_at"],
            y=sub["y_true"],
            mode="lines",
            name="Actual speed",
            line={"color": TEXT_PRIMARY, "width": 2.0},
        )
    )
    fig.add_trace(
        go.Scatter(
            x=sub["target_at"],
            y=sub["y_pred"],
            mode="lines+markers",
            name=model_label,
            line={"color": ACCENT_COBALT, "width": 2.2},
            marker={"size": 4, "color": ACCENT_COBALT},
        )
    )

    fig.update_layout(
        **BASE_LAYOUT,
        height=340,
        xaxis={
            "gridcolor": GRID_HAIRLINE,
            "tickfont": {"family": "IBM Plex Mono, monospace", "size": 11, "color": TEXT_MUTED},
        },
        yaxis={
            "title": "Speed (km/h)",
            "gridcolor": GRID_HAIRLINE,
            "tickfont": {"family": "IBM Plex Mono, monospace", "size": 11, "color": TEXT_MUTED},
        },
    )
    return fig


def build_horizon_benchmark_chart(runs: list[dict[str, object]], metric: str = "mae") -> go.Figure:
    """Compare MAE/RMSE degradation across forecast horizons for Groups A-D."""
    fig = go.Figure()

    def _sort_key(run: dict[str, object]) -> float:
        overall = run.get("overall_metrics")
        if isinstance(overall, dict) and metric in overall:
            return float(overall[metric])
        return 1e9

    ranked = sorted(runs, key=_sort_key)
    for idx, run in enumerate(ranked):
        by_h = run.get("metrics_by_horizon", {})
        if not isinstance(by_h, dict) or not by_h:
            continue
        horizons = sorted(int(k) for k in by_h)
        y_vals = [float(by_h[str(h)].get(metric, float("nan"))) for h in horizons]
        x_mins = [h * 5 for h in horizons]
        is_best = idx == 0
        color = ACCENT_COBALT if is_best else NEUTRAL_SERIES[(idx - 1) % len(NEUTRAL_SERIES)]
        raw_name = str(run.get("model_name") or run.get("model_family") or "model")
        label = format_model_label(raw_name)
        fig.add_trace(
            go.Scatter(
                x=x_mins,
                y=y_vals,
                mode="lines+markers",
                name=label,
                line={"color": color, "width": 2.5 if is_best else 1.5},
                marker={"size": 6 if is_best else 4},
            )
        )

    fig.update_layout(
        **BASE_LAYOUT,
        height=380,
        xaxis={
            "title": "Forecast horizon (minutes)",
            "gridcolor": GRID_HAIRLINE,
            "tickfont": {"family": "IBM Plex Mono, monospace", "size": 11, "color": TEXT_MUTED},
        },
        yaxis={
            "title": f"{metric.upper()} (km/h)",
            "gridcolor": GRID_HAIRLINE,
            "tickfont": {"family": "IBM Plex Mono, monospace", "size": 11, "color": TEXT_MUTED},
        },
    )
    fig.update_layout(margin={"l": 52, "r": 24, "t": 20, "b": 84})
    return fig


def build_spatial_scatter_map(
    df: pd.DataFrame,
    color_col: str,
    hover_name_col: str,
    title_unit: str,
    reverse_scale: bool = False,
) -> go.Figure:
    """Plot road segments on a restrained dark cartographic scatter map."""
    colorscale = (
        [[0.0, SEMANTIC_NEGATIVE], [0.5, "#d9a036"], [1.0, SEMANTIC_POSITIVE]]
        if not reverse_scale
        else [[0.0, SEMANTIC_POSITIVE], [0.5, "#d9a036"], [1.0, SEMANTIC_NEGATIVE]]
    )
    center_lat = float(df["latitude"].mean())
    center_lon = float(df["longitude"].mean())

    fig = go.Figure(
        go.Scattermap(
            lat=df["latitude"],
            lon=df["longitude"],
            mode="markers",
            text=df[hover_name_col].astype(str),
            marker={
                "size": 9,
                "color": df[color_col],
                "colorscale": colorscale,
                "showscale": True,
                "colorbar": {
                    "title": {"text": title_unit, "font": {"size": 11, "color": TEXT_SECONDARY}},
                    "tickfont": {
                        "family": "IBM Plex Mono, monospace",
                        "size": 11,
                        "color": TEXT_MUTED,
                    },
                },
            },
            hovertemplate="%{text}<br>" + title_unit + ": %{marker.color:.2f}<extra></extra>",
        )
    )
    fig.update_layout(
        paper_bgcolor=BG_SURFACE,
        margin={"l": 0, "r": 0, "t": 8, "b": 0},
        height=380,
        map={
            "style": "carto-darkmatter",
            "center": {"lat": center_lat, "lon": center_lon},
            "zoom": 10.5,
        },
    )
    return fig
