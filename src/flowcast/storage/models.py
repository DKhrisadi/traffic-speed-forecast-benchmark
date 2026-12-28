"""SQLAlchemy 2.0 ORM models covering all 14 Blueprint Section 10.3 tables."""

from datetime import datetime
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    """Declarative base for all FlowCast relational tables."""


class DataSourceORM(Base):
    __tablename__ = "data_sources"

    source_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(128))
    kind: Mapped[str] = mapped_column(String(32))
    license_name: Mapped[str] = mapped_column(String(64))
    redistribution_allowed: Mapped[bool] = mapped_column(Boolean, default=False)
    base_url: Mapped[str | None] = mapped_column(String(256), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class SourceTermsAuditORM(Base):
    __tablename__ = "source_terms_audit"

    audit_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    source_id: Mapped[str] = mapped_column(ForeignKey("data_sources.source_id"))
    audited_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    legal_score: Mapped[int] = mapped_column(Integer)
    retention_allowed: Mapped[bool] = mapped_column(Boolean)
    publication_allowed: Mapped[bool] = mapped_column(Boolean)
    notes: Mapped[str] = mapped_column(Text)


class RoadSegmentORM(Base):
    __tablename__ = "road_segments"

    road_segment_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    city: Mapped[str] = mapped_column(String(64))
    road_name: Mapped[str | None] = mapped_column(String(256), nullable=True)
    corridor: Mapped[str | None] = mapped_column(String(128), nullable=True)
    zenodo_fid: Mapped[int | None] = mapped_column(Integer, nullable=True)
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    geometry_wkt: Mapped[str | None] = mapped_column(Text, nullable=True)


class RoadSegmentEdgeORM(Base):
    __tablename__ = "road_segment_edges"

    edge_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    source_segment_id: Mapped[str] = mapped_column(ForeignKey("road_segments.road_segment_id"))
    target_segment_id: Mapped[str] = mapped_column(ForeignKey("road_segments.road_segment_id"))
    distance_meters: Mapped[float | None] = mapped_column(Float, nullable=True)
    relation_type: Mapped[str] = mapped_column(String(32), default="connectivity")


class TrafficObservationRawORM(Base):
    __tablename__ = "traffic_observations_raw"
    __table_args__ = (UniqueConstraint("source_id", "source_payload_hash", name="uq_raw_hash"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    observation_id: Mapped[str] = mapped_column(String(64), unique=True)
    source_id: Mapped[str] = mapped_column(String(64), index=True)
    road_segment_id: Mapped[str] = mapped_column(String(64), index=True)
    observed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    collected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    source_payload_hash: Mapped[str] = mapped_column(String(64))
    raw_payload: Mapped[dict[str, Any]] = mapped_column(JSON)


class TrafficObservationORM(Base):
    __tablename__ = "traffic_observations"
    __table_args__ = (
        UniqueConstraint("source_id", "road_segment_id", "observed_at", name="uq_norm_obs"),
    )

    observation_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    source_id: Mapped[str] = mapped_column(String(64), index=True)
    source_record_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    observed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    collected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    road_segment_id: Mapped[str] = mapped_column(String(64), index=True)
    road_name: Mapped[str | None] = mapped_column(String(256), nullable=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    speed_kmh: Mapped[float | None] = mapped_column(Float, nullable=True)
    free_flow_speed_kmh: Mapped[float | None] = mapped_column(Float, nullable=True)
    travel_time_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    normal_travel_time_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    traffic_flow: Mapped[float | None] = mapped_column(Float, nullable=True)
    occupancy: Mapped[float | None] = mapped_column(Float, nullable=True)
    incident_flag: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    weather_features: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    source_payload_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    quality_status: Mapped[str] = mapped_column(String(16), index=True)


class WeatherObservationORM(Base):
    __tablename__ = "weather_observations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    source_id: Mapped[str] = mapped_column(String(64), index=True)
    observed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    available_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    temperature_2m_c: Mapped[float | None] = mapped_column(Float, nullable=True)
    precipitation_mm: Mapped[float | None] = mapped_column(Float, nullable=True)
    rain_mm: Mapped[float | None] = mapped_column(Float, nullable=True)
    wind_speed_10m_kmh: Mapped[float | None] = mapped_column(Float, nullable=True)


class CollectionRunORM(Base):
    __tablename__ = "collection_runs"

    run_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    source_id: Mapped[str] = mapped_column(String(64), index=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    finished_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    status: Mapped[str] = mapped_column(String(32))
    records_fetched: Mapped[int] = mapped_column(Integer)
    records_written: Mapped[int] = mapped_column(Integer)
    duplicates_skipped: Mapped[int] = mapped_column(Integer)
    failures_count: Mapped[int] = mapped_column(Integer)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)


class DataQualityReportORM(Base):
    __tablename__ = "data_quality_reports"

    report_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    dataset_name: Mapped[str] = mapped_column(String(128), index=True)
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    total_rows: Mapped[int] = mapped_column(Integer)
    valid_rows: Mapped[int] = mapped_column(Integer)
    suspect_rows: Mapped[int] = mapped_column(Integer)
    rejected_rows: Mapped[int] = mapped_column(Integer)
    report_json: Mapped[dict[str, Any]] = mapped_column(JSON)


class DatasetVersionORM(Base):
    __tablename__ = "dataset_versions"

    dataset_version: Mapped[str] = mapped_column(String(64), primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    row_count: Mapped[int] = mapped_column(Integer)
    sha256_checksum: Mapped[str] = mapped_column(String(64))
    storage_path: Mapped[str] = mapped_column(String(256))
    metadata_json: Mapped[dict[str, Any]] = mapped_column(JSON)


class ExperimentRunORM(Base):
    __tablename__ = "experiment_runs"

    experiment_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    experiment_name: Mapped[str] = mapped_column(String(128), index=True)
    dataset_version: Mapped[str] = mapped_column(String(64))
    model_group: Mapped[str] = mapped_column(String(32))
    model_family: Mapped[str] = mapped_column(String(64))
    seed: Mapped[int] = mapped_column(Integer)
    git_commit: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    config_json: Mapped[dict[str, Any]] = mapped_column(JSON)


class ModelMetricORM(Base):
    __tablename__ = "model_metrics"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    experiment_id: Mapped[str] = mapped_column(ForeignKey("experiment_runs.experiment_id"))
    horizon_steps: Mapped[int] = mapped_column(Integer)
    metric_name: Mapped[str] = mapped_column(String(32))
    metric_value: Mapped[float] = mapped_column(Float)
    segment_id: Mapped[str | None] = mapped_column(String(64), nullable=True)


class ForecastOutputORM(Base):
    __tablename__ = "forecast_outputs"

    forecast_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    experiment_id: Mapped[str] = mapped_column(ForeignKey("experiment_runs.experiment_id"))
    road_segment_id: Mapped[str] = mapped_column(String(64), index=True)
    origin_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    target_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    horizon_steps: Mapped[int] = mapped_column(Integer)
    y_true: Mapped[float | None] = mapped_column(Float, nullable=True)
    y_pred: Mapped[float] = mapped_column(Float)
    lower_bound: Mapped[float | None] = mapped_column(Float, nullable=True)
    upper_bound: Mapped[float | None] = mapped_column(Float, nullable=True)


class ModelArtifactORM(Base):
    __tablename__ = "model_artifacts"

    artifact_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    experiment_id: Mapped[str] = mapped_column(ForeignKey("experiment_runs.experiment_id"))
    artifact_path: Mapped[str] = mapped_column(String(256))
    size_bytes: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
