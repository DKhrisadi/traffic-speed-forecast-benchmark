"""Unit tests for real-data ingestion adapters (offline mocks + local archives when present)."""

from datetime import UTC, datetime
from pathlib import Path

import httpx
import pytest

from flowcast.config.loader import BoundingBox, MonitoredSegment
from flowcast.ingestion import QuotaExceededError, TransientSourceError
from flowcast.ingestion.clients import (
    MPH_TO_KMH,
    HereTrafficFlowAdapter,
    OpenMeteoWeatherAdapter,
    TomTomFlowAdapter,
    ZenodoJakartaGpkgAdapter,
    ZenodoPemsBayAdapter,
)

ROOT = Path(__file__).resolve().parents[2]


@pytest.mark.unit
def test_tomtom_adapter_parses_official_flow_segment_payload() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert "flowSegmentData" in str(request.url)
        return httpx.Response(
            200,
            json={
                "flowSegmentData": {
                    "frc": "FRC2",
                    "currentSpeed": 22,
                    "freeFlowSpeed": 54,
                    "currentTravelTime": 140,
                    "freeFlowTravelTime": 57,
                    "confidence": 0.96,
                    "roadClosure": False,
                    "coordinates": {"coordinate": [{"latitude": -6.19323, "longitude": 106.81520}]},
                }
            },
        )

    client = httpx.Client(transport=httpx.MockTransport(handler))
    seg = MonitoredSegment(
        road_segment_id="jkt_fid_8709",
        road_name="Central Jakarta Corridor (Zenodo FID 8709)",
        latitude=-6.19323,
        longitude=106.81520,
    )
    adapter = TomTomFlowAdapter(api_key="test-key", segments=[seg], client=client)
    now = datetime.now(UTC)
    df = adapter.fetch_observations(now, now)
    assert len(df) == 1
    assert df.loc[0, "speed_kmh"] == 22.0
    assert df.loc[0, "free_flow_speed_kmh"] == 54.0
    assert df.loc[0, "traffic_flow"] is None


@pytest.mark.unit
def test_tomtom_adapter_enforces_daily_quota_and_429() -> None:
    def handler_429(request: httpx.Request) -> httpx.Response:
        return httpx.Response(429, headers={"Retry-After": "12"})

    seg = MonitoredSegment(
        road_segment_id="jkt_fid_8709",
        road_name="Test",
        latitude=-6.19,
        longitude=106.81,
    )
    client = httpx.Client(transport=httpx.MockTransport(handler_429))
    adapter = TomTomFlowAdapter(api_key="test-key", segments=[seg], daily_quota=1, client=client)
    with pytest.raises(TransientSourceError) as exc_info:
        adapter.fetch_observations(datetime.now(UTC), datetime.now(UTC))
    assert exc_info.value.retry_after_seconds == 12.0

    with pytest.raises(QuotaExceededError):
        adapter.fetch_observations(datetime.now(UTC), datetime.now(UTC))


@pytest.mark.unit
def test_here_adapter_converts_mps_to_kmh() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "sourceUpdated": "2026-12-28T09:00:00Z",
                "results": [
                    {
                        "location": {
                            "description": "Jl. Jend. Sudirman",
                            "shape": {"links": [{"points": [{"lat": -6.21, "lng": 106.82}]}]},
                        },
                        "currentFlow": {"speed": 10.0, "freeFlow": 20.0, "jamFactor": 4.2},
                    }
                ],
            },
        )

    client = httpx.Client(transport=httpx.MockTransport(handler))
    adapter = HereTrafficFlowAdapter(
        api_key="here-key",
        bbox=BoundingBox(west=106.6, south=-6.4, east=107.1, north=-6.09),
        client=client,
    )
    df = adapter.fetch_observations(datetime.now(UTC), datetime.now(UTC))
    assert len(df) == 1
    assert df.loc[0, "speed_kmh"] == pytest.approx(36.0)


@pytest.mark.unit
def test_open_meteo_adapter_parses_weather() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "latitude": -6.25,
                "longitude": 106.875,
                "hourly": {
                    "time": ["2026-12-28T09:00", "2026-12-28T10:00"],
                    "temperature_2m": [30.1, 29.4],
                    "precipitation": [0.0, 2.4],
                    "rain": [0.0, 2.4],
                    "wind_speed_10m": [8.5, 11.2],
                },
            },
        )

    client = httpx.Client(transport=httpx.MockTransport(handler))
    adapter = OpenMeteoWeatherAdapter(client=client)
    df = adapter.fetch_weather()
    assert len(df) == 2
    assert df.loc[1, "rain_mm"] == 2.4


@pytest.mark.unit
def test_pems_bay_adapter_converts_mph_to_kmh(tmp_path: Path) -> None:
    csv_file = tmp_path / "PEMS-BAY.csv"
    meta_file = tmp_path / "PEMS-BAY-META.csv"
    csv_file.write_text(
        ",400001,400017\n2017-01-01 00:00:00,60.0,50.0\n2017-01-01 00:05:00,62.0,52.0\n",
        encoding="utf-8",
    )
    meta_file.write_text(
        "sensor_id,Fwy,Dir,Latitude,Longitude,Name\n"
        "400001,101,N,37.3,-121.9,TEST A\n"
        "400017,101,S,37.31,-121.91,TEST B\n",
        encoding="utf-8",
    )
    adapter = ZenodoPemsBayAdapter(csv_file, meta_file, max_sensors=2, max_days=1)
    df = adapter.load_canonical()
    assert len(df) == 4
    first_400001 = df.loc[df["road_segment_id"] == "pems_400001"].iloc[0]
    assert first_400001["speed_kmh"] == pytest.approx(60.0 * MPH_TO_KMH)
    assert first_400001["latitude"] == pytest.approx(37.3)


@pytest.mark.unit
def test_zenodo_gpkg_adapter_reads_real_jakarta_archive_when_present() -> None:
    archive = ROOT / "data/external/zenodo_data.zip"
    if not archive.exists():
        pytest.skip("zenodo_data.zip not downloaded locally")
    adapter = ZenodoJakartaGpkgAdapter(archive_path=archive, city_code="jkt")
    df = adapter.load_period_summaries(periods=("evening_peak",), limit_per_period=5)
    assert len(df) == 5
    assert (df["city_code"] == "jkt").all()
