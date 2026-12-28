"""Official TomTom Traffic Flow Segment Data API v4 adapter."""

from datetime import UTC, datetime
from typing import Any

import httpx
import pandas as pd

from flowcast.config.loader import MonitoredSegment
from flowcast.ingestion.base import (
    QuotaExceededError,
    TransientSourceError,
    payload_sha256,
)
from flowcast.schemas import TrafficObservation

TOMTOM_FLOW_URL = "https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json"


class TomTomFlowAdapter:
    """Official REST client for TomTom Flow Segment Data API v4."""

    source_id = "tomtom_flow_v4"

    def __init__(
        self,
        api_key: str,
        segments: list[MonitoredSegment],
        daily_quota: int = 2400,
        timeout_seconds: float = 10.0,
        client: httpx.Client | None = None,
    ) -> None:
        if not api_key:
            raise ValueError("TOMTOM_API_KEY must be set to use TomTomFlowAdapter.")
        self.api_key = api_key
        self.segments = {seg.road_segment_id: seg for seg in segments}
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
                f"TomTom daily quota budget reached ({self._requests_today}/{self.daily_quota})."
            )
        self._requests_today += 1

    def fetch_segment_snapshot(
        self,
        client: httpx.Client,
        segment: MonitoredSegment,
    ) -> TrafficObservation:
        """Query TomTom Flow Segment Data for one road coordinate."""
        self._consume_quota()
        params = {
            "point": f"{segment.latitude},{segment.longitude}",
            "unit": "KMPH",
            "key": self.api_key,
        }
        response = client.get(TOMTOM_FLOW_URL, params=params, timeout=self.timeout_seconds)
        collected_at = datetime.now(UTC)

        if response.status_code == 429 or response.status_code >= 500:
            retry_after = response.headers.get("Retry-After")
            retry_seconds = float(retry_after) if retry_after and retry_after.isdigit() else None
            raise TransientSourceError(
                f"TomTom HTTP {response.status_code} for {segment.road_segment_id}",
                retry_after_seconds=retry_seconds,
            )
        response.raise_for_status()

        payload: dict[str, Any] = response.json()
        flow = payload.get("flowSegmentData", {})
        if not flow:
            raise ValueError(f"Unexpected TomTom payload without flowSegmentData: {payload}")

        coords = flow.get("coordinates", {}).get("coordinate", [])
        rep_lat = float(coords[0]["latitude"]) if coords else segment.latitude
        rep_lon = float(coords[0]["longitude"]) if coords else segment.longitude

        return TrafficObservation(
            source_id=self.source_id,
            source_record_id=f"{segment.road_segment_id}:{flow.get('frc', 'unknown')}",
            observed_at=collected_at,
            collected_at=collected_at,
            road_segment_id=segment.road_segment_id,
            road_name=segment.road_name,
            latitude=rep_lat,
            longitude=rep_lon,
            speed_kmh=float(flow["currentSpeed"]) if flow.get("currentSpeed") is not None else None,
            free_flow_speed_kmh=(
                float(flow["freeFlowSpeed"]) if flow.get("freeFlowSpeed") is not None else None
            ),
            travel_time_seconds=(
                float(flow["currentTravelTime"])
                if flow.get("currentTravelTime") is not None
                else None
            ),
            normal_travel_time_seconds=(
                float(flow["freeFlowTravelTime"])
                if flow.get("freeFlowTravelTime") is not None
                else None
            ),
            traffic_flow=None,
            occupancy=None,
            incident_flag=bool(flow.get("roadClosure", False)),
            weather_features=None,
            source_payload_hash=payload_sha256(
                {
                    "segment": segment.road_segment_id,
                    "observed_at": collected_at.replace(second=0, microsecond=0).isoformat(),
                    "flow": flow,
                }
            ),
        )

    def fetch_observations(
        self,
        start_time: datetime,
        end_time: datetime,
        segment_ids: list[str] | None = None,
    ) -> pd.DataFrame:
        del start_time, end_time
        targets = (
            [self.segments[sid] for sid in segment_ids if sid in self.segments]
            if segment_ids
            else list(self.segments.values())
        )
        rows: list[dict[str, Any]] = []
        if self._external_client is not None:
            for seg in targets:
                rows.append(self.fetch_segment_snapshot(self._external_client, seg).model_dump())
        else:
            with httpx.Client(timeout=self.timeout_seconds) as client:
                for seg in targets:
                    rows.append(self.fetch_segment_snapshot(client, seg).model_dump())
        return pd.DataFrame(rows)
