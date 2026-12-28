"""Configuration models and YAML loaders for FlowCast."""

from flowcast.config.loader import (
    BoundingBox,
    DataConfig,
    ExperimentConfig,
    MonitoredSegment,
    SourceSpec,
    ValidationThresholds,
    load_data_config,
    load_experiment_config,
)
from flowcast.config.settings import FlowCastSettings, get_settings

__all__ = [
    "BoundingBox",
    "DataConfig",
    "ExperimentConfig",
    "FlowCastSettings",
    "MonitoredSegment",
    "SourceSpec",
    "ValidationThresholds",
    "get_settings",
    "load_data_config",
    "load_experiment_config",
]
