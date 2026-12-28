"""Statistical paired comparison tests (block bootstrap CI and Diebold-Mariano)."""

import math

import numpy as np
from scipy import stats


def block_bootstrap_ci(
    errors_a: np.ndarray,
    errors_b: np.ndarray,
    block_size: int = 6,
    n_bootstrap: int = 500,
    alpha: float = 0.05,
    seed: int = 42,
) -> dict[str, float]:
    """Paired moving-block bootstrap CI for `mean(abs(errors_a)) - mean(abs(errors_b))`."""
    ea = np.abs(np.asarray(errors_a, dtype=float))
    eb = np.abs(np.asarray(errors_b, dtype=float))
    if len(ea) != len(eb) or len(ea) == 0:
        raise ValueError("Error arrays must be non-empty and equal length.")

    diff = ea - eb
    n = len(diff)
    b_len = max(1, min(block_size, n))
    rng = np.random.default_rng(seed)

    n_blocks = math.ceil(n / b_len)
    boot_means = np.empty(n_bootstrap, dtype=float)
    for b in range(n_bootstrap):
        starts = rng.integers(0, max(1, n - b_len + 1), size=n_blocks)
        indices = np.concatenate([np.arange(s, s + b_len) for s in starts])[:n]
        boot_means[b] = float(np.mean(diff[indices]))

    return {
        "mean_mae_diff": float(np.mean(diff)),
        "ci_low": float(np.quantile(boot_means, alpha / 2.0)),
        "ci_high": float(np.quantile(boot_means, 1.0 - alpha / 2.0)),
    }


def diebold_mariano_test(
    errors_a: np.ndarray,
    errors_b: np.ndarray,
    horizon: int = 1,
    power: int = 1,
) -> dict[str, float]:
    """Paired Diebold-Mariano test with Newey-West HAC variance for multi-step horizons."""
    ea = np.asarray(errors_a, dtype=float)
    eb = np.asarray(errors_b, dtype=float)
    if len(ea) != len(eb) or len(ea) < 4:
        return {"dm_stat": float("nan"), "p_value": float("nan")}

    d = np.abs(ea) ** power - np.abs(eb) ** power
    n = len(d)
    d_mean = float(np.mean(d))
    d_centered = d - d_mean

    gamma0 = float(np.dot(d_centered, d_centered) / n)
    var_hac = gamma0
    max_lag = max(0, min(horizon - 1, n - 2))
    for k in range(1, max_lag + 1):
        gamma_k = float(np.dot(d_centered[k:], d_centered[:-k]) / n)
        weight = 1.0 - k / (max_lag + 1.0)
        var_hac += 2.0 * weight * gamma_k

    if var_hac <= 1e-12:
        return {"dm_stat": 0.0, "p_value": 1.0}

    dm_stat = d_mean / math.sqrt(var_hac / n)
    p_value = float(2.0 * stats.t.sf(abs(dm_stat), df=n - 1))
    return {"dm_stat": float(dm_stat), "p_value": p_value}
