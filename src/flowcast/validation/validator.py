"""Domain-informed quality validation for FlowCast traffic observations."""

from typing import Any

import pandas as pd

from flowcast.config.loader import BoundingBox, ValidationThresholds
from flowcast.schemas import DataQualityReport, QualityStatus


def validate_observations(
    df: pd.DataFrame,
    dataset_name: str,
    bbox: BoundingBox | None = None,
    thresholds: ValidationThresholds | None = None,
) -> tuple[pd.DataFrame, DataQualityReport]:
    """Validate traffic observations without silently dropping extreme valid traffic states."""
    cfg = thresholds or ValidationThresholds()
    if df.empty:
        report = DataQualityReport(
            dataset_name=dataset_name,
            total_rows=0,
            valid_rows=0,
            suspect_rows=0,
            rejected_rows=0,
            duplicate_rows=0,
            stale_rows=0,
            invalid_coordinate_rows=0,
            negative_speed_rows=0,
            implausible_high_speed_rows=0,
            issues=["Dataset is empty."],
        )
        return df.copy(), report

    out = df.copy().reset_index(drop=True)
    out["observed_at"] = pd.to_datetime(out["observed_at"], utc=True)
    out["collected_at"] = pd.to_datetime(out["collected_at"], utc=True)

    statuses = pd.Series(QualityStatus.VALID.value, index=out.index, dtype="object")
    reasons: list[list[str]] = [[] for _ in range(len(out))]

    dup_mask = out.duplicated(subset=["source_id", "road_segment_id", "observed_at"], keep="first")
    for idx in out.index[dup_mask]:
        statuses.loc[idx] = QualityStatus.REJECTED.value
        reasons[int(idx)].append("duplicate_observation")

    invalid_coord_mask = pd.Series(False, index=out.index)
    if "latitude" in out.columns and "longitude" in out.columns:
        lat = out["latitude"]
        lon = out["longitude"]
        has_coords = lat.notna() & lon.notna()
        invalid_wgs = has_coords & ((lat < -90.0) | (lat > 90.0) | (lon < -180.0) | (lon > 180.0))
        invalid_coord_mask |= invalid_wgs
        if bbox is not None:
            outside_bbox = has_coords & (
                (lon < bbox.west) | (lon > bbox.east) | (lat < bbox.south) | (lat > bbox.north)
            )
            invalid_coord_mask |= outside_bbox
    for idx in out.index[invalid_coord_mask]:
        statuses.loc[idx] = QualityStatus.REJECTED.value
        reasons[int(idx)].append("invalid_coordinate")

    neg_speed_mask = pd.Series(False, index=out.index)
    high_speed_mask = pd.Series(False, index=out.index)
    if "speed_kmh" in out.columns:
        spd = out["speed_kmh"]
        neg_speed_mask = spd.notna() & (spd < cfg.min_speed_kmh)
        high_speed_mask = spd.notna() & (spd > cfg.max_plausible_speed_kmh)
        for idx in out.index[neg_speed_mask]:
            statuses.loc[idx] = QualityStatus.REJECTED.value
            reasons[int(idx)].append("negative_speed")
        for idx in out.index[high_speed_mask]:
            if statuses.loc[idx] != QualityStatus.REJECTED.value:
                statuses.loc[idx] = QualityStatus.SUSPECT.value
            reasons[int(idx)].append("implausible_high_speed")

    staleness_sec = (out["collected_at"] - out["observed_at"]).dt.total_seconds()
    stale_mask = (staleness_sec > cfg.max_staleness_seconds) | (staleness_sec < -60.0)
    for idx in out.index[stale_mask]:
        if statuses.loc[idx] != QualityStatus.REJECTED.value:
            statuses.loc[idx] = QualityStatus.SUSPECT.value
        reasons[int(idx)].append("stale_or_clock_skew")

    out["quality_status"] = statuses
    out["quality_reasons"] = [",".join(r) if r else "" for r in reasons]

    irregular_segments: list[str] = []
    missing_rates: dict[str, float] = {}
    max_allowed_gap = cfg.expected_cadence_seconds + cfg.cadence_tolerance_seconds
    for seg_id, grp in out.sort_values("observed_at").groupby("road_segment_id"):
        seg_key = str(seg_id)
        missing_rates[seg_key] = (
            float(grp["speed_kmh"].isna().mean()) if "speed_kmh" in grp.columns else 1.0
        )
        if len(grp) >= 2:
            diffs = grp["observed_at"].diff().dropna().dt.total_seconds()
            if (diffs > max_allowed_gap).any():
                irregular_segments.append(seg_key)

    issues: list[str] = []
    if dup_mask.any():
        issues.append(f"Detected {int(dup_mask.sum())} duplicate rows.")
    if invalid_coord_mask.any():
        issues.append(f"Detected {int(invalid_coord_mask.sum())} rows with invalid coordinates.")
    if neg_speed_mask.any():
        issues.append(f"Detected {int(neg_speed_mask.sum())} rows with negative speed.")
    if high_speed_mask.any():
        issues.append(f"Flagged {int(high_speed_mask.sum())} rows with implausibly high speed.")
    if stale_mask.any():
        issues.append(f"Flagged {int(stale_mask.sum())} stale/clock-skewed rows.")
    if irregular_segments:
        issues.append(f"Irregular sampling intervals on segments: {', '.join(irregular_segments)}.")

    max_stale: float | None = float(staleness_sec.max()) if not staleness_sec.empty else None
    report = DataQualityReport(
        dataset_name=dataset_name,
        total_rows=len(out),
        valid_rows=int((out["quality_status"] == QualityStatus.VALID.value).sum()),
        suspect_rows=int((out["quality_status"] == QualityStatus.SUSPECT.value).sum()),
        rejected_rows=int((out["quality_status"] == QualityStatus.REJECTED.value).sum()),
        duplicate_rows=int(dup_mask.sum()),
        stale_rows=int(stale_mask.sum()),
        invalid_coordinate_rows=int(invalid_coord_mask.sum()),
        negative_speed_rows=int(neg_speed_mask.sum()),
        implausible_high_speed_rows=int(high_speed_mask.sum()),
        irregular_interval_segments=sorted(irregular_segments),
        missing_rate_by_segment=missing_rates,
        max_staleness_seconds=max_stale,
        issues=issues,
    )
    return out, report


def summarize_quality_report(report: DataQualityReport) -> dict[str, Any]:
    """Return JSON-serializable quality report dict."""
    return report.model_dump(mode="json")
