"""Unit tests for canonical traffic schemas."""

from datetime import UTC, datetime

import pytest
from pydantic import ValidationError

from flowcast.schemas import QualityStatus, SegmentPeriodSummary, TrafficObservation


@pytest.mark.unit
def test_traffic_observation_normalizes_naive_timestamps_to_utc() -> None:
    obs = TrafficObservation(
        source_id="tomtom_flow_v4",
        observed_at=datetime(2026, 12, 28, 9, 0, 0),
        collected_at=datetime(2026, 12, 28, 9, 0, 5),
        road_segment_id="jkt_fid_8709",
        latitude=-6.19323,
        longitude=106.81520,
        speed_kmh=24.5,
        free_flow_speed_kmh=48.0,
    )
    assert obs.observed_at.tzinfo == UTC
    assert obs.collected_at.tzinfo == UTC
    assert obs.quality_status == QualityStatus.PENDING
    assert obs.traffic_flow is None


@pytest.mark.unit
def test_traffic_observation_rejects_invalid_coordinates() -> None:
    with pytest.raises(ValidationError):
        TrafficObservation(
            source_id="tomtom_flow_v4",
            observed_at=datetime.now(UTC),
            collected_at=datetime.now(UTC),
            road_segment_id="jkt_fid_8709",
            latitude=120.0,
            longitude=106.8152,
        )


@pytest.mark.unit
def test_segment_period_summary_validates_jam_factor_bounds() -> None:
    summary = SegmentPeriodSummary(
        source_id="zenodo_id_traffic_2026",
        city_code="jkt",
        period="evening_peak",
        road_segment_id="jkt_fid_8709",
        zenodo_fid=8709,
        latitude=-6.19323,
        longitude=106.81520,
        jam_factor_mean=2.179,
        jam_factor_std=1.8,
        jam_factor_count=1797,
        jam_factor_min=0.0,
        jam_factor_max=10.0,
    )
    assert summary.jam_factor_count == 1797
