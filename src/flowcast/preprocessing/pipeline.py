"""Causal time-series preprocessing for FlowCast traffic observations."""

import pandas as pd

from flowcast.schemas import QualityStatus


def prepare_regular_series(
    df: pd.DataFrame,
    frequency: str = "5min",
    target_column: str = "speed_kmh",
    max_causal_ffill_steps: int = 3,
    keep_suspect: bool = True,
) -> pd.DataFrame:
    """Normalize, deduplicate, align to a regular grid, and causally forward-fill gaps."""
    if df.empty:
        return df.copy()

    work = df.copy()
    work["observed_at"] = pd.to_datetime(work["observed_at"], utc=True)
    if "collected_at" in work.columns:
        work["collected_at"] = pd.to_datetime(work["collected_at"], utc=True)

    if "quality_status" in work.columns:
        allowed = {QualityStatus.VALID.value, QualityStatus.PENDING.value}
        if keep_suspect:
            allowed.add(QualityStatus.SUSPECT.value)
        work = work.loc[work["quality_status"].isin(allowed)].copy()

    if work.empty:
        return work

    work = work.sort_values(["road_segment_id", "observed_at"]).drop_duplicates(
        subset=["road_segment_id", "observed_at"], keep="last"
    )

    aligned_frames: list[pd.DataFrame] = []
    for seg_id, grp in work.groupby("road_segment_id", sort=True):
        grp = grp.sort_values("observed_at").set_index("observed_at")
        resampled = grp.resample(frequency).last()
        resampled["road_segment_id"] = str(seg_id)
        resampled["is_observed"] = resampled[target_column].notna()
        resampled["was_imputed"] = False

        if max_causal_ffill_steps > 0:
            missing_before = resampled[target_column].isna()
            resampled[target_column] = resampled[target_column].ffill(limit=max_causal_ffill_steps)
            resampled["was_imputed"] = missing_before & resampled[target_column].notna()

        for col in ("source_id", "road_name", "latitude", "longitude", "free_flow_speed_kmh"):
            if col in resampled.columns:
                resampled[col] = resampled[col].ffill()

        aligned_frames.append(resampled.reset_index())

    combined = pd.concat(aligned_frames, ignore_index=True)
    return combined.sort_values(["road_segment_id", "observed_at"]).reset_index(drop=True)
