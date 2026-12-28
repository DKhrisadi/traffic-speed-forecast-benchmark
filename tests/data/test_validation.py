"""Data quality tests matching Blueprint Section 17 Data Tests."""

from datetime import UTC, datetime, timedelta

import pandas as pd
import pytest

from flowcast.config.loader import BoundingBox, ValidationThresholds
from flowcast.schemas import QualityStatus
from flowcast.validation import validate_observations


@pytest.mark.data
def test_validation_detects_duplicates_bad_coords_bad_speeds_and_staleness() -> None:
    t0 = datetime(2026, 12, 28, 9, 0, tzinfo=UTC)
    bbox = BoundingBox(west=106.604, south=-6.410, east=107.110, north=-6.091)
    thresholds = ValidationThresholds(
        min_speed_kmh=0.0,
        max_plausible_speed_kmh=160.0,
        max_staleness_seconds=600,
        expected_cadence_seconds=300,
        cadence_tolerance_seconds=60,
    )

    df = pd.DataFrame(
        [
            {
                "source_id": "tomtom_flow_v4",
                "road_segment_id": "jkt_fid_8709",
                "observed_at": t0,
                "collected_at": t0 + timedelta(seconds=5),
                "latitude": -6.19323,
                "longitude": 106.81520,
                "speed_kmh": 2.5,
            },
            {
                "source_id": "tomtom_flow_v4",
                "road_segment_id": "jkt_fid_8709",
                "observed_at": t0,
                "collected_at": t0 + timedelta(seconds=6),
                "latitude": -6.19323,
                "longitude": 106.81520,
                "speed_kmh": 2.5,
            },
            {
                "source_id": "tomtom_flow_v4",
                "road_segment_id": "jkt_fid_8709",
                "observed_at": t0 + timedelta(minutes=5),
                "collected_at": t0 + timedelta(minutes=5, seconds=5),
                "latitude": -6.19323,
                "longitude": 106.81520,
                "speed_kmh": -4.0,
            },
            {
                "source_id": "tomtom_flow_v4",
                "road_segment_id": "jkt_fid_8709",
                "observed_at": t0 + timedelta(minutes=10),
                "collected_at": t0 + timedelta(minutes=10, seconds=5),
                "latitude": -7.25,
                "longitude": 112.75,
                "speed_kmh": 45.0,
            },
            {
                "source_id": "tomtom_flow_v4",
                "road_segment_id": "jkt_fid_8709",
                "observed_at": t0 + timedelta(minutes=15),
                "collected_at": t0 + timedelta(minutes=15, seconds=5),
                "latitude": -6.19323,
                "longitude": 106.81520,
                "speed_kmh": 210.0,
            },
            {
                "source_id": "tomtom_flow_v4",
                "road_segment_id": "jkt_fid_8709",
                "observed_at": t0 + timedelta(minutes=30),
                "collected_at": t0 + timedelta(minutes=50),
                "latitude": -6.19323,
                "longitude": 106.81520,
                "speed_kmh": 31.0,
            },
        ]
    )

    validated, report = validate_observations(
        df, dataset_name="jkt_test", bbox=bbox, thresholds=thresholds
    )
    assert report.total_rows == 6
    assert report.valid_rows == 1
    assert report.suspect_rows == 2
    assert report.rejected_rows == 3
    assert report.duplicate_rows == 1
    assert report.negative_speed_rows == 1
    assert report.invalid_coordinate_rows == 1
    assert report.implausible_high_speed_rows == 1
    assert report.stale_rows == 1
    assert report.irregular_interval_segments == ["jkt_fid_8709"]
    assert validated.loc[0, "quality_status"] == QualityStatus.VALID.value
