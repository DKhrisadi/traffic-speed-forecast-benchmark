"""Official HERE Traffic API v7 flow adapter."""

from datetime import UTC, datetime
from typing import Any

import httpx
import pandas as pd

from flowcast.config.loader import BoundingBox
from flowcast.ingestion.base import (
    QuotaExceededError,
    TransientSourceError,
    payload_sha256,
)
from flowcast.schemas import TrafficObservation

HERE_FLOW_URL = "https://data.traffic.hereapi.com/v7/flow"


class HereTrafficFlowAdapter:
    """Official REST client for HERE Traffic API v7 (`/v7/flow`)."""

    source_id = "here_traffic_v7"

    def __init__(
        self,
        api_key: str,
        bbox: BoundingBox,
        daily_quota: int = 1000,
        timeout_seconds: float = 10.0,
        client: httpx.Client | None = None,
    ) -> None:
        if not api_key:
            raise ValueError("HERE_API_KEY must be set to use HereTrafficFlowAdapter.")
        self.api_key = api_key
        self.bbox = bbox
        self.daily_quota = daily_quota
        self.timeout_seconds = timeout_seconds
        self._external_client = client
        self._requests_today = 0
        self._quota_date = datetime.now(UTC).date()

    def _consume_quota(self) -> None:
        today = datetime.now(UTC).date()
        if today != self._quota_date:
            self._quota_date = today
            self._requests_today = 0
        if self._requests_today >= self.daily_quota:
            raise QuotaExceededError(
                f"HERE daily quota budget reached ({self._requests_today}/{self.daily_quota})."
            )
        self._requests_today += 1

    def _parse_response(
        self, payload: dict[str, Any], collected_at: datetime
    ) -> list[dict[str, Any]]:
        source_updated = payload.get("sourceUpdated")
        observed_at = (
            datetime.fromisoformat(source_updated.replace("Z", "+00:00"))
            if isinstance(source_updated, str)
            else collected_at
        )
        rows: list[dict[str, Any]] = []
        for idx, item in enumerate(payload.get("results", [])):
            loc = item.get("location", {})
            flow = item.get("currentFlow", {})
            links = loc.get("shape", {}).get("links", [])
            pts = links[0].get("points", []) if links else []
            lat = float(pts[0]["lat"]) if pts else None
            lon = float(pts[0]["lng"]) if pts else None
            speed_mps = flow.get("speed")
            free_flow_mps = flow.get("freeFlow")
            speed_kmh = float(speed_mps) * 3.6 if speed_mps is not None else None
            ff_kmh = float(free_flow_mps) * 3.6 if free_flow_mps is not None else None

            desc = loc.get("description") or f"here_seg_{idx}"
            seg_id = f"here_{abs(hash(desc)) % 10**8}"
            obs = TrafficObservation(
                source_id=self.source_id,
                source_record_id=str(idx),
                observed_at=observed_at,
                collected_at=collected_at,
                road_segment_id=seg_id,
                road_name=desc,
                latitude=lat,
                longitude=lon,
                speed_kmh=speed_kmh,
                free_flow_speed_kmh=ff_kmh,
                traffic_flow=None,
                occupancy=None,
                weather_features=None,
                source_payload_hash=payload_sha256(
                    {"observed": observed_at.isoformat(), "item": item}
                ),
            )
            rows.append(obs.model_dump())
        return rows

    def fetch_observations(
        self,
        start_time: datetime,
        end_time: datetime,
        segment_ids: list[str] | None = None,
    ) -> pd.DataFrame:
        del start_time, end_time, segment_ids
        self._consume_quota()
        params = {
            "in": f"bbox:{self.bbox.west},{self.bbox.south},{self.bbox.east},{self.bbox.north}",
            "locationReferencing": "shape",
            "apiKey": self.api_key,
        }
        client = self._external_client or httpx.Client(timeout=self.timeout_seconds)
        try:
            response = client.get(HERE_FLOW_URL, params=params, timeout=self.timeout_seconds)
            collected_at = datetime.now(UTC)
            if response.status_code == 429 or response.status_code >= 500:
                retry_after = response.headers.get("Retry-After")
                retry_seconds = (
                    float(retry_after) if retry_after and retry_after.isdigit() else None
                )
                raise TransientSourceError(
                    f"HERE HTTP {response.status_code}", retry_after_seconds=retry_seconds
                )
            response.raise_for_status()
            rows = self._parse_response(response.json(), collected_at)
        finally:
            if self._external_client is None:
                client.close()
        return pd.DataFrame(rows)
