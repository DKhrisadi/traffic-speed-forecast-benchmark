"""Point and probabilistic forecasting metrics matching Blueprint Section 9."""

import numpy as np


def mae(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    return float(np.mean(np.abs(y_true - y_pred)))


def rmse(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    return float(np.sqrt(np.mean((y_true - y_pred) ** 2)))


def wape(y_true: np.ndarray, y_pred: np.ndarray, eps: float = 1e-8) -> float:
    denom = float(np.sum(np.abs(y_true)))
    if denom <= eps:
        return float("nan")
    return float(np.sum(np.abs(y_true - y_pred)) / denom)


def smape(y_true: np.ndarray, y_pred: np.ndarray, eps: float = 1e-8) -> float:
    denom = np.abs(y_true) + np.abs(y_pred)
    valid = denom > eps
    if not np.any(valid):
        return float("nan")
    return float(np.mean(2.0 * np.abs(y_true[valid] - y_pred[valid]) / denom[valid]))


def mase(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    train_series: np.ndarray,
    season_length: int = 1,
) -> float:
    """Mean Absolute Scaled Error with naive denominator computed strictly on training data."""
    if len(train_series) <= season_length:
        return float("nan")
    naive_diffs = np.abs(train_series[season_length:] - train_series[:-season_length])
    scale = float(np.mean(naive_diffs))
    if scale <= 1e-8:
        return float("nan")
    return float(mae(y_true, y_pred) / scale)


def pinball_loss(y_true: np.ndarray, y_quantile: np.ndarray, quantile: float) -> float:
    diff = y_true - y_quantile
    return float(np.mean(np.maximum(quantile * diff, (quantile - 1.0) * diff)))


def interval_coverage(y_true: np.ndarray, lower: np.ndarray, upper: np.ndarray) -> float:
    return float(np.mean((y_true >= lower) & (y_true <= upper)))


def mean_interval_width(lower: np.ndarray, upper: np.ndarray) -> float:
    return float(np.mean(upper - lower))


def compute_all_point_metrics(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    train_series: np.ndarray | None = None,
    season_length: int = 1,
) -> dict[str, float]:
    yt = np.asarray(y_true, dtype=float)
    yp = np.asarray(y_pred, dtype=float)
    result = {
        "mae": mae(yt, yp),
        "rmse": rmse(yt, yp),
        "wape": wape(yt, yp),
        "smape": smape(yt, yp),
    }
    if train_series is not None:
        result["mase"] = mase(
            yt, yp, np.asarray(train_series, dtype=float), season_length=season_length
        )
    return result
