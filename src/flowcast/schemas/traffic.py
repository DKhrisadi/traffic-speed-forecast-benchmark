"""Canonical data contracts for FlowCast traffic, spatial, and quality records."""

from datetime import UTC, datetime
from enum import StrEnum
from typing import Any
from uuid import uuid4

from pydantic import BaseModel, Field, field_validator


class QualityStatus(StrEnum):
    """Validation outcome for a traffic observation."""

    PENDING = "pending"
    VALID = "valid"
    SUSPECT = "suspect"
    REJECTED = "rejected"


class TrafficObservation(BaseModel):
    """Canonical 19-field traffic observation matching Blueprint Section 4.4."""

    observation_id: str = Field(default_factory=lambda: str(uuid4()))
    source_id: str = Field(min_length=1)
    source_record_id: str | None = None
    observed_at: datetime
    collected_at: datetime
    road_segment_id: str = Field(min_length=1)
    road_name: str | None = None
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)
    speed_kmh: float | None = None
    free_flow_speed_kmh: float | None = None
    travel_time_seconds: float | None = None
    normal_travel_time_seconds: float | None = None
    traffic_flow: float | None = None
    occupancy: float | None = None
    incident_flag: bool | None = None
    weather_features: dict[str, Any] | None = None
    source_payload_hash: str | None = None
    quality_status: QualityStatus = QualityStatus.PENDING

    @field_validator("observed_at", "collected_at", mode="after")
    @classmethod
    def _ensure_utc(cls, dt: datetime) -> datetime:
        if dt.tzinfo is None:
            return dt.replace(tzinfo=UTC)
        return dt.astimezone(UTC)


class SegmentPeriodSummary(BaseModel):
    """Period-aggregated road segment observation (e.g. Zenodo 8-period GeoPackages)."""

    source_id: str = Field(min_length=1)
    city_code: str = Field(min_length=1)
    period: str = Field(min_length=1)
    road_segment_id: str = Field(min_length=1)
    zenodo_fid: int
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    jam_factor_mean: float = Field(ge=0.0, le=10.0)
    jam_factor_std: float = Field(ge=0.0)
    jam_factor_count: int = Field(ge=0)
    jam_factor_min: float = Field(ge=0.0, le=10.0)
    jam_factor_max: float = Field(ge=0.0, le=10.0)
    geometry_wkt_bbox: tuple[float, float, float, float] | None = None


class WeatherObservation(BaseModel):
    """Timestamped weather observation or published forecast."""

    source_id: str = "open_meteo"
    observed_at: datetime
    available_at: datetime
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    temperature_2m_c: float | None = None
    precipitation_mm: float | None = None
    rain_mm: float | None = None
    wind_speed_10m_kmh: float | None = None

    @field_validator("observed_at", "available_at", mode="after")
    @classmethod
    def _ensure_utc(cls, dt: datetime) -> datetime:
        if dt.tzinfo is None:
            return dt.replace(tzinfo=UTC)
        return dt.astimezone(UTC)


class CollectionRunRecord(BaseModel):
    """Operational metadata for a single ingestion run."""

    run_id: str = Field(default_factory=lambda: str(uuid4()))
    source_id: str
    started_at: datetime
    finished_at: datetime
    status: str
    records_fetched: int = Field(ge=0)
    records_written: int = Field(ge=0)
    duplicates_skipped: int = Field(ge=0)
    failures_count: int = Field(ge=0)
    notes: str | None = None


class DataQualityReport(BaseModel):
    """Domain-informed validation summary for an observation batch."""

    dataset_name: str
    generated_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    total_rows: int = Field(ge=0)
    valid_rows: int = Field(ge=0)
    suspect_rows: int = Field(ge=0)
    rejected_rows: int = Field(ge=0)
    duplicate_rows: int = Field(ge=0)
    stale_rows: int = Field(ge=0)
    invalid_coordinate_rows: int = Field(ge=0)
    negative_speed_rows: int = Field(ge=0)
    implausible_high_speed_rows: int = Field(ge=0)
    irregular_interval_segments: list[str] = Field(default_factory=list)
    missing_rate_by_segment: dict[str, float] = Field(default_factory=dict)
    max_staleness_seconds: float | None = None
    issues: list[str] = Field(default_factory=list)
