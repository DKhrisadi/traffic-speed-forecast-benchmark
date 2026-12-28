"""Chronological splitting, rolling-origin generation, and leak-free weather join."""

from dataclasses import dataclass

import pandas as pd


@dataclass(frozen=True)
class ChronologicalSplit:
    """Strict chronological train / validation / test partitions."""

    train: pd.DataFrame
    val: pd.DataFrame
    test: pd.DataFrame
    train_end: pd.Timestamp
    val_end: pd.Timestamp


def split_chronological(
    df: pd.DataFrame,
    train_ratio: float = 0.70,
    val_ratio: float = 0.15,
    test_ratio: float = 0.15,
    timestamp_col: str = "observed_at",
) -> ChronologicalSplit:
    """Split observations chronologically by unique sorted timestamps without shuffling."""
    total_ratio = train_ratio + val_ratio + test_ratio
    if abs(total_ratio - 1.0) > 1e-6:
        raise ValueError(f"Split ratios must sum to 1.0, got {total_ratio:.4f}")
    if df.empty:
        raise ValueError("Cannot split an empty DataFrame.")

    work = df.copy()
    work[timestamp_col] = pd.to_datetime(work[timestamp_col], utc=True)
    unique_times = pd.Series(sorted(work[timestamp_col].unique()))
    n_times = len(unique_times)
    if n_times < 3:
        raise ValueError(f"Need at least 3 distinct timestamps to split, got {n_times}.")

    train_idx = max(1, min(n_times - 2, int(n_times * train_ratio)))
    val_idx = max(train_idx + 1, min(n_times - 1, int(n_times * (train_ratio + val_ratio))))

    train_end = pd.Timestamp(unique_times.iloc[train_idx - 1])
    val_end = pd.Timestamp(unique_times.iloc[val_idx - 1])

    train_df = work.loc[work[timestamp_col] <= train_end].sort_values(
        ["road_segment_id", timestamp_col]
    )
    val_df = work.loc[
        (work[timestamp_col] > train_end) & (work[timestamp_col] <= val_end)
    ].sort_values(["road_segment_id", timestamp_col])
    test_df = work.loc[work[timestamp_col] > val_end].sort_values(
        ["road_segment_id", timestamp_col]
    )

    return ChronologicalSplit(
        train=train_df.reset_index(drop=True),
        val=val_df.reset_index(drop=True),
        test=test_df.reset_index(drop=True),
        train_end=train_end,
        val_end=val_end,
    )


def generate_rolling_origins(
    timestamps: pd.Series,
    min_train_steps: int,
    horizon_steps: int,
    step_stride: int = 1,
) -> list[pd.Timestamp]:
    """Generate sorted forecast origins where `min_train_steps` history and `horizon_steps` future exist."""
    unique_times = sorted(pd.to_datetime(timestamps, utc=True).unique())
    max_origin_idx = len(unique_times) - horizon_steps
    if max_origin_idx <= min_train_steps:
        return []
    return [
        pd.Timestamp(unique_times[idx])
        for idx in range(min_train_steps - 1, max_origin_idx, max(1, step_stride))
    ]


def join_causal_weather(
    traffic_df: pd.DataFrame,
    weather_df: pd.DataFrame,
    timestamp_col: str = "observed_at",
) -> pd.DataFrame:
    """Attach weather features only where weather `available_at <= traffic.observed_at`."""
    if traffic_df.empty or weather_df.empty:
        return traffic_df.copy()

    t_work = traffic_df.copy()
    w_work = weather_df.copy()
    t_work[timestamp_col] = pd.to_datetime(t_work[timestamp_col], utc=True)
    w_work["observed_at"] = pd.to_datetime(w_work["observed_at"], utc=True)
    w_work["available_at"] = pd.to_datetime(w_work["available_at"], utc=True)

    w_cols = [
        c
        for c in (
            "observed_at",
            "available_at",
            "temperature_2m_c",
            "precipitation_mm",
            "rain_mm",
            "wind_speed_10m_kmh",
        )
        if c in w_work.columns
    ]
    w_sorted = w_work[w_cols].sort_values("observed_at")
    w_valid = w_sorted.loc[w_sorted["available_at"] <= w_sorted["observed_at"]].drop(
        columns=["available_at"]
    )
    if w_valid.empty:
        w_by_avail = w_sorted.sort_values("available_at").drop(columns=["observed_at"])
        t_sorted = t_work.sort_values(timestamp_col)
        merged = pd.merge_asof(
            t_sorted,
            w_by_avail,
            left_on=timestamp_col,
            right_on="available_at",
            direction="backward",
        )
        return merged.drop(columns=["available_at"], errors="ignore").reset_index(drop=True)

    t_sorted = t_work.sort_values(timestamp_col)
    merged = pd.merge_asof(
        t_sorted,
        w_valid,
        left_on=timestamp_col,
        right_on="observed_at",
        direction="backward",
        suffixes=("", "_weather"),
    )
    return merged.reset_index(drop=True)
