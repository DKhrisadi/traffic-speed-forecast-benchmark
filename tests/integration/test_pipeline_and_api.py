"""Integration tests for storage, collector, StatsForecast, LibCity exporter, runner, and FastAPI."""

from datetime import UTC, datetime, timedelta
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import inspect

from flowcast.api import create_app
from flowcast.config import ExperimentConfig
from flowcast.experiments import ExperimentRunner
from flowcast.ingestion import QuotaExceededError, TrafficCollector, TransientSourceError
from flowcast.models import LibCityExporter, StatsForecastAdapter
from flowcast.spatial import build_road_graph
from flowcast.storage import ParquetSnapshotStore, create_db_engine, init_db, session_scope
from flowcast.storage.models import DataSourceORM, TrafficObservationORM
from flowcast.tracking import LocalExperimentRegistry


def _make_integration_panel(n_steps: int = 80) -> pd.DataFrame:
    t0 = datetime(2026, 12, 20, 0, 0, tzinfo=UTC)
    rows = []
    for s_idx, (seg, lat, lon) in enumerate(
        [("pems_400001", 37.30, -121.90), ("pems_400017", 37.31, -121.91)]
    ):
        for i in range(n_steps):
            rows.append(
                {
                    "source_id": "pems_bay_zenodo_5146275",
                    "road_segment_id": seg,
                    "road_name": f"I-101 {seg}",
                    "observed_at": t0 + timedelta(minutes=5 * i),
                    "collected_at": t0 + timedelta(minutes=5 * i),
                    "latitude": lat,
                    "longitude": lon,
                    "speed_kmh": 95.0 + s_idx * 3.0 + 10.0 * np.sin(2.0 * np.pi * i / 12.0),
                    "quality_status": "valid",
                }
            )
    return pd.DataFrame(rows)


class _FlakySource:
    source_id = "mock_tomtom"

    def __init__(self) -> None:
        self.calls = 0

    def fetch_observations(
        self,
        start_time: datetime,
        end_time: datetime,
        segment_ids: list[str] | None = None,
    ) -> pd.DataFrame:
        del start_time, end_time, segment_ids
        self.calls += 1
        if self.calls == 1:
            raise TransientSourceError("rate limited", retry_after_seconds=0.01)
        return pd.DataFrame(
            [
                {
                    "source_id": self.source_id,
                    "road_segment_id": "jkt_fid_8709",
                    "observed_at": datetime(2026, 12, 28, 9, 0, tzinfo=UTC),
                    "collected_at": datetime(2026, 12, 28, 9, 0, 2, tzinfo=UTC),
                    "speed_kmh": 19.5,
                }
            ]
        )


class _QuotaSource:
    source_id = "mock_quota"

    def fetch_observations(
        self,
        start_time: datetime,
        end_time: datetime,
        segment_ids: list[str] | None = None,
    ) -> pd.DataFrame:
        del start_time, end_time, segment_ids
        raise QuotaExceededError("daily budget full")


@pytest.mark.integration
def test_sqlite_creates_all_14_blueprint_tables(tmp_path: Path) -> None:
    engine = create_db_engine(f"sqlite:///{tmp_path / 'test.db'}")
    init_db(engine)
    tables = set(inspect(engine).get_table_names())
    assert len(tables) >= 14
    with session_scope(engine) as session:
        session.add(
            DataSourceORM(
                source_id="tomtom_flow_v4",
                name="TomTom",
                kind="tomtom_flow",
                license_name="TomTom Terms",
                redistribution_allowed=False,
                created_at=datetime.now(UTC),
            )
        )
        session.add(
            TrafficObservationORM(
                observation_id="obs-1",
                source_id="tomtom_flow_v4",
                observed_at=datetime.now(UTC),
                collected_at=datetime.now(UTC),
                road_segment_id="jkt_fid_8709",
                speed_kmh=18.0,
                quality_status="valid",
            )
        )


@pytest.mark.integration
def test_collector_retries_deduplicates_and_logs_dlq(tmp_path: Path) -> None:
    store = ParquetSnapshotStore(tmp_path / "raw")
    sleeps: list[float] = []
    collector = TrafficCollector(
        store=store, dead_letter_dir=tmp_path / "dlq", max_retries=2, sleep_fn=sleeps.append
    )
    src = _FlakySource()
    r1 = collector.collect_once(src, "jkt_live")
    assert r1.status == "success" and r1.records_written == 1 and sleeps == [0.01]
    r2 = collector.collect_once(src, "jkt_live")
    assert r2.duplicates_skipped == 1

    r3 = collector.collect_once(_QuotaSource(), "jkt_live")
    assert r3.status == "quota_blocked"
    assert (tmp_path / "dlq" / "mock_quota_failures.jsonl").exists()


@pytest.mark.integration
def test_statsforecast_and_libcity_export(tmp_path: Path) -> None:
    df = _make_integration_panel(48)
    sf = StatsForecastAdapter(model_type="auto_theta", season_length_steps=12, freq="5min").fit(df)
    preds = sf.predict(df, horizon=3)
    assert len(preds) == 6
    assert "lower_bound" in preds.columns

    graph = build_road_graph(df, k_neighbors=1)
    files = LibCityExporter().export(df, graph, output_dir=tmp_path, dataset_name="FLOWCAST_TEST")
    assert all(p.exists() for p in files.values())


@pytest.mark.integration
def test_experiment_runner_and_fastapi_all_10_routes(tmp_path: Path) -> None:
    data_dir = tmp_path / "data"
    art_dir = tmp_path / "artifacts" / "experiments"
    df = _make_integration_panel(80)
    ParquetSnapshotStore(data_dir / "processed").write_snapshot(df, "pems_test_v1")

    cfg = ExperimentConfig.model_validate(
        {
            "experiment": {
                "name": "test_persistence",
                "seed": 42,
                "target": "speed_kmh",
                "frequency": "5min",
                "horizons": [1, 3],
                "lookback_steps": 12,
            },
            "data": {"dataset_version": "pems_test_v1"},
            "validation": {"strategy": "rolling_origin", "train_window": "expanding"},
            "model": {"group": "baseline", "family": "persistence", "parameters": {}},
        }
    )
    registry = LocalExperimentRegistry(art_dir)
    record = ExperimentRunner(registry=registry).run(cfg, df, max_test_origins=3)
    exp_id = record["experiment_id"]

    api = create_app(data_dir=data_dir, artifacts_dir=art_dir)
    client = TestClient(api)

    assert client.get("/health").status_code == 200
    assert len(client.get("/sources").json()) == 4
    assert client.get("/segments").json()["total"] == 2
    assert client.get("/segments/pems_400001/observations").status_code == 200
    fc = client.get("/segments/pems_400001/forecast?horizon_steps=3")
    assert fc.status_code == 200
    forecast_id = fc.json()["forecast_id"]
    assert client.get(f"/forecasts/{forecast_id}").status_code == 200
    assert client.get("/experiments").json()["total"] == 1
    assert client.get(f"/experiments/{exp_id}").status_code == 200
    assert client.get("/benchmarks/latest").json()["count"] == 1
    assert client.get("/benchmarks/comparisons").status_code == 200
    assert client.get("/jakarta/overview").status_code == 200
    assert client.get("/spatial/graph").status_code == 200
    assert client.get("/data-quality/summary").status_code == 200
