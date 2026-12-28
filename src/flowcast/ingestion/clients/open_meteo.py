"""Open-Meteo weather adapter (CC-BY-4.0 non-commercial) for Jakarta covariates."""

from datetime import UTC, datetime
from typing import Any

import httpx
import pandas as pd

from flowcast.schemas import WeatherObservation

OPEN_METEO_FORECAST_URL = "https://api.open-meteo.com/v1/forecast"


class OpenMeteoWeatherAdapter:
    """Fetches timestamped Jakarta weather observations and forecasts without API keys."""

    source_id = "open_meteo"

    def __init__(
        self,
        latitude: float = -6.2088,
        longitude: float = 106.8456,
        timeout_seconds: float = 10.0,
        client: httpx.Client | None = None,
    ) -> None:
        self.latitude = latitude
        self.longitude = longitude
        self.timeout_seconds = timeout_seconds
        self._external_client = client

    def fetch_weather(self, forecast_days: int = 1) -> pd.DataFrame:
        """Fetch hourly Jakarta temperature, precipitation, rain, and wind speed."""
        params: dict[str, str | int | float] = {
            "latitude": self.latitude,
            "longitude": self.longitude,
            "hourly": "temperature_2m,precipitation,rain,wind_speed_10m",
            "forecast_days": forecast_days,
            "timezone": "UTC",
        }
        client = self._external_client or httpx.Client(timeout=self.timeout_seconds)
        try:
            response = client.get(
                OPEN_METEO_FORECAST_URL, params=params, timeout=self.timeout_seconds
            )
            response.raise_for_status()
            payload: dict[str, Any] = response.json()
        finally:
            if self._external_client is None:
                client.close()

        available_at = datetime.now(UTC)
        hourly = payload.get("hourly", {})
        times = hourly.get("time", [])
        temps = hourly.get("temperature_2m", [])
        precips = hourly.get("precipitation", [])
        rains = hourly.get("rain", [])
        winds = hourly.get("wind_speed_10m", [])

        rows: list[dict[str, Any]] = []
        for idx, ts in enumerate(times):
            obs = WeatherObservation(
                source_id=self.source_id,
                observed_at=datetime.fromisoformat(ts).replace(tzinfo=UTC),
                available_at=available_at,
                latitude=float(payload.get("latitude", self.latitude)),
                longitude=float(payload.get("longitude", self.longitude)),
                temperature_2m_c=(
                    float(temps[idx]) if idx < len(temps) and temps[idx] is not None else None
                ),
                precipitation_mm=(
                    float(precips[idx]) if idx < len(precips) and precips[idx] is not None else None
                ),
                rain_mm=float(rains[idx]) if idx < len(rains) and rains[idx] is not None else None,
                wind_speed_10m_kmh=(
                    float(winds[idx]) if idx < len(winds) and winds[idx] is not None else None
                ),
            )
            rows.append(obs.model_dump())

        return pd.DataFrame(rows)
