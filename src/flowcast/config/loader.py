"""YAML configuration schemas and loaders."""

from pathlib import Path
from typing import Any, Literal

import yaml
from pydantic import BaseModel, Field, field_validator


class BoundingBox(BaseModel):
    """WGS84 geographic bounding box."""

    west: float = Field(ge=-180.0, le=180.0)
    south: float = Field(ge=-90.0, le=90.0)
    east: float = Field(ge=-180.0, le=180.0)
    north: float = Field(ge=-90.0, le=90.0)


class MonitoredSegment(BaseModel):
    """Road segment monitored by live or static data sources."""

    road_segment_id: str = Field(min_length=1)
    road_name: str = Field(min_length=1)
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    zenodo_fid: int | None = None
    corridor: str | None = None


class SourceSpec(BaseModel):
    """Configuration for a single data source in a city dataset config."""

    source_id: str = Field(min_length=1)
    enabled: bool = True
    kind: Literal["zenodo_gpkg", "pems_bay", "tomtom_flow", "here_traffic", "open_meteo", "file"]
    cadence_minutes: int | None = Field(default=None, ge=1)
    daily_quota_limit: int | None = Field(default=None, ge=1)
    record_id: str | None = None
    city_code: str | None = None
    path: str | None = None


class ValidationThresholds(BaseModel):
    """Domain-informed validation bounds for traffic observations."""

    min_speed_kmh: float = Field(default=0.0, ge=0.0)
    max_plausible_speed_kmh: float = Field(default=160.0, gt=0.0)
    max_staleness_seconds: int = Field(default=900, ge=1)
    expected_cadence_seconds: int = Field(default=300, ge=1)
    cadence_tolerance_seconds: int = Field(default=60, ge=0)


class DataConfig(BaseModel):
    """Validated data acquisition and validation config."""

    city: str = Field(min_length=1)
    timezone: str = "Asia/Jakarta"
    bbox: BoundingBox
    sources: list[SourceSpec] = Field(min_length=1)
    segments: list[MonitoredSegment] = Field(default_factory=list)
    validation: ValidationThresholds = Field(default_factory=ValidationThresholds)


class ExperimentSpec(BaseModel):
    """Core experiment specification."""

    name: str = Field(min_length=1)
    seed: int = 42
    target: Literal[
        "speed_kmh",
        "travel_time_seconds",
        "traffic_flow",
        "occupancy",
    ] = "speed_kmh"
    frequency: str = "5min"
    horizons: list[int] = Field(min_length=1)
    lookback_steps: int = Field(ge=1)

    @field_validator("horizons")
    @classmethod
    def _positive_sorted_horizons(cls, values: list[int]) -> list[int]:
        if any(v <= 0 for v in values):
            raise ValueError("All forecast horizons must be positive integers.")
        return sorted(set(values))


class ExperimentDataRef(BaseModel):
    """Dataset version and column bindings."""

    dataset_version: str = Field(min_length=1)
    timestamp_column: str = "observed_at"
    entity_column: str = "road_segment_id"


class ValidationStrategySpec(BaseModel):
    """Chronological backtesting policy."""

    strategy: Literal["rolling_origin", "fixed_split"] = "rolling_origin"
    train_window: Literal["expanding", "sliding"] = "expanding"
    tuning_split: Literal["validation_only"] = "validation_only"
    train_ratio: float = Field(default=0.70, gt=0.0, lt=1.0)
    val_ratio: float = Field(default=0.15, gt=0.0, lt=1.0)
    test_ratio: float = Field(default=0.15, gt=0.0, lt=1.0)


class ModelSpec(BaseModel):
    """Model family and hyperparameters."""

    group: Literal["baseline", "framework", "custom", "hybrid"]
    family: str = Field(min_length=1)
    parameters: dict[str, Any] = Field(default_factory=dict)


class TrackingSpec(BaseModel):
    """Experiment tracking toggle."""

    enabled: bool = True
    mlflow_experiment: str = "flowcast"


class ExperimentConfig(BaseModel):
    """Full validated experiment configuration."""

    experiment: ExperimentSpec
    data: ExperimentDataRef
    validation: ValidationStrategySpec
    model: ModelSpec
    tracking: TrackingSpec = Field(default_factory=TrackingSpec)


def _read_yaml(path: Path | str) -> dict[str, Any]:
    file_path = Path(path)
    if not file_path.exists():
        raise FileNotFoundError(f"Config file not found: {file_path}")
    with file_path.open("r", encoding="utf-8") as fh:
        payload = yaml.safe_load(fh)
    if not isinstance(payload, dict):
        raise ValueError(f"Expected YAML mapping at root of {file_path}")
    return payload


def load_data_config(path: Path | str) -> DataConfig:
    """Load and validate a YAML data configuration file."""
    return DataConfig.model_validate(_read_yaml(path))


def load_experiment_config(path: Path | str) -> ExperimentConfig:
    """Load and validate a YAML experiment configuration file."""
    return ExperimentConfig.model_validate(_read_yaml(path))
