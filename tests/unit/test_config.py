"""Unit tests for configuration and YAML loaders."""

from pathlib import Path

import pytest

from flowcast.config import FlowCastSettings, load_data_config, load_experiment_config

ROOT = Path(__file__).resolve().parents[2]


@pytest.mark.unit
def test_jakarta_and_pems_data_configs_load() -> None:
    jkt = load_data_config(ROOT / "configs/data/jakarta.yaml")
    assert jkt.city == "Jakarta"
    assert len(jkt.segments) == 8
    assert jkt.segments[0].zenodo_fid == 8709

    pb = load_data_config(ROOT / "configs/data/pems_bay.yaml")
    assert pb.sources[0].kind == "pems_bay"


@pytest.mark.unit
def test_experiment_configs_load_validly() -> None:
    for name in ("baseline", "framework", "custom", "hybrid"):
        exp = load_experiment_config(ROOT / f"configs/experiments/{name}.yaml")
        assert exp.experiment.horizons == [3, 6, 12, 24]
        assert exp.validation.tuning_split == "validation_only"


@pytest.mark.unit
def test_settings_defaults_without_secret_leak() -> None:
    settings = FlowCastSettings(_env_file=None)
    assert settings.tomtom_api_key is None
    assert settings.here_api_key is None
    assert settings.tomtom_daily_quota == 2400
