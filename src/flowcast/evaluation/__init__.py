"""Evaluation metrics, statistical tests, and runtime profiling."""

from flowcast.evaluation.metrics import (
    compute_all_point_metrics,
    interval_coverage,
    mae,
    mase,
    mean_interval_width,
    pinball_loss,
    rmse,
    smape,
    wape,
)
from flowcast.evaluation.profiling import ProfileResult, profile_call, summarize_latencies_ms
from flowcast.evaluation.statistics import block_bootstrap_ci, diebold_mariano_test

__all__ = [
    "ProfileResult",
    "block_bootstrap_ci",
    "compute_all_point_metrics",
    "diebold_mariano_test",
    "interval_coverage",
    "mae",
    "mase",
    "mean_interval_width",
    "pinball_loss",
    "profile_call",
    "rmse",
    "smape",
    "summarize_latencies_ms",
    "wape",
]
