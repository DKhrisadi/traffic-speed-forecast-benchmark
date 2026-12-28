"""FastAPI service implementing all 10 Blueprint Section 16 endpoints."""

import json
import time
from collections import defaultdict, deque
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pandas as pd
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from flowcast import __version__
from flowcast.config import get_settings
from flowcast.tracking import LocalExperimentRegistry, get_git_commit


class HealthResponse(BaseModel):
    status: str
    version: str
    git_commit: str | None
    timestamp_utc: str


class SourceSummary(BaseModel):
    source_id: str
    role: str
    license: str
    geography: str
    available_locally: bool


class SegmentSummary(BaseModel):
    road_segment_id: str
    road_name: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    source_id: str | None = None


class PaginatedResponse(BaseModel):
    total: int
    limit: int
    offset: int
    items: list[dict[str, Any]]


class ForecastResponse(BaseModel):
    forecast_id: str
    road_segment_id: str
    model_version: str
    dataset_version: str
    data_timestamp: str
    forecast_created_at: str
    horizon_minutes: int
    predictions: list[dict[str, Any]]


class SimpleRateLimiter:
    """In-memory sliding-window rate limiter per client IP."""

    def __init__(self, max_requests: int = 120, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        bucket = self._hits[key]
        while bucket and now - bucket[0] > self.window_seconds:
            bucket.popleft()
        if len(bucket) >= self.max_requests:
            return False
        bucket.append(now)
        return True


def create_app(
    data_dir: Path | None = None,
    artifacts_dir: Path | None = None,
    rate_limit_per_min: int = 120,
) -> FastAPI:
    """Create a configured FlowCast FastAPI application."""
    settings = get_settings()
    base_data = Path(data_dir) if data_dir is not None else settings.data_dir
    base_artifacts = (
        Path(artifacts_dir) if artifacts_dir is not None else Path("artifacts/experiments")
    )
    registry = LocalExperimentRegistry(base_artifacts)
    limiter = SimpleRateLimiter(max_requests=rate_limit_per_min, window_seconds=60)

    api = FastAPI(
        title="FlowCast Traffic Forecasting API",
        version=__version__,
        description="Provenance-aware traffic observations, forecasts, benchmarks, and data quality API.",
    )

    @api.middleware("http")
    async def _rate_limit_middleware(request: Request, call_next: Any) -> Any:
        client_host = request.client.host if request.client else "unknown"
        if not limiter.allow(client_host):
            return JSONResponse(status_code=429, content={"detail": "Rate limit exceeded."})
        return await call_next(request)

    def _load_latest_dataset() -> tuple[str, pd.DataFrame]:
        processed = base_data / "processed"
        parquets = sorted(
            [p for p in processed.glob("*.parquet") if not p.name.endswith("_edges.parquet")],
            key=lambda p: p.stat().st_mtime,
            reverse=True,
        )
        if not parquets:
            return ("none", pd.DataFrame())
        chosen = parquets[0]
        return (chosen.stem, pd.read_parquet(chosen))

    @api.get("/health", response_model=HealthResponse)
    def health() -> HealthResponse:
        return HealthResponse(
            status="ok",
            version=__version__,
            git_commit=get_git_commit(),
            timestamp_utc=datetime.now(UTC).isoformat(),
        )

    @api.get("/sources", response_model=list[SourceSummary])
    def list_sources() -> list[SourceSummary]:
        raw_dir = base_data / "raw"
        return [
            SourceSummary(
                source_id="zenodo_id_traffic_2026",
                role="Jakarta spatial segment registry and 8-period congestion baseline",
                license="CC-BY-4.0 / MIT",
                geography="Jakarta, Bandung, Semarang (Indonesia)",
                available_locally=(raw_dir / "zenodo_jkt_segments.parquet").exists(),
            ),
            SourceSummary(
                source_id="pems_bay_zenodo_5146275",
                role="Real 5-minute pipeline validation benchmark (not Indonesian validation)",
                license="CC-BY-4.0",
                geography="San Francisco Bay Area (USA)",
                available_locally=(raw_dir / "pems_bay_raw.parquet").exists(),
            ),
            SourceSummary(
                source_id="tomtom_flow_v4",
                role="Live prospective Jakarta 5-minute traffic speed collector",
                license="TomTom Developer Terms (local-only, no raw redistribution)",
                geography="Jakarta (Indonesia)",
                available_locally=(raw_dir / "jakarta_tomtom_live.parquet").exists(),
            ),
            SourceSummary(
                source_id="open_meteo",
                role="Jakarta hourly weather observations and forecasts",
                license="CC-BY-4.0 non-commercial",
                geography="Jakarta (Indonesia)",
                available_locally=(raw_dir / "jakarta_open_meteo_weather.parquet").exists(),
            ),
        ]

    @api.get("/segments", response_model=PaginatedResponse)
    def list_segments(
        limit: int = Query(default=50, ge=1, le=500),
        offset: int = Query(default=0, ge=0),
    ) -> PaginatedResponse:
        _, df = _load_latest_dataset()
        if df.empty:
            jkt_path = base_data / "raw" / "zenodo_jkt_segments.parquet"
            if jkt_path.exists():
                df = pd.read_parquet(jkt_path)
        if df.empty:
            return PaginatedResponse(total=0, limit=limit, offset=offset, items=[])

        cols = [
            c
            for c in ("road_segment_id", "road_name", "latitude", "longitude", "source_id")
            if c in df.columns
        ]
        segs = df[cols].drop_duplicates(subset=["road_segment_id"]).reset_index(drop=True)
        sliced = segs.iloc[offset : offset + limit]
        return PaginatedResponse(
            total=len(segs),
            limit=limit,
            offset=offset,
            items=sliced.where(pd.notna(sliced), None).to_dict(orient="records"),
        )

    @api.get("/segments/{segment_id}/observations", response_model=PaginatedResponse)
    def segment_observations(
        segment_id: str,
        limit: int = Query(default=100, ge=1, le=1000),
        offset: int = Query(default=0, ge=0),
    ) -> PaginatedResponse:
        _, df = _load_latest_dataset()
        if df.empty:
            raise HTTPException(status_code=404, detail="No processed dataset available.")
        sub = df.loc[df["road_segment_id"] == segment_id].sort_values(
            "observed_at", ascending=False
        )
        if sub.empty:
            raise HTTPException(status_code=404, detail=f"Segment not found: {segment_id}")

        public_cols = [
            c
            for c in (
                "source_id",
                "road_segment_id",
                "road_name",
                "observed_at",
                "collected_at",
                "speed_kmh",
                "free_flow_speed_kmh",
                "quality_status",
            )
            if c in sub.columns
        ]
        sliced = sub[public_cols].iloc[offset : offset + limit].copy()
        for tcol in ("observed_at", "collected_at"):
            if tcol in sliced.columns:
                sliced[tcol] = pd.to_datetime(sliced[tcol], utc=True).dt.strftime(
                    "%Y-%m-%dT%H:%M:%SZ"
                )
        return PaginatedResponse(
            total=len(sub),
            limit=limit,
            offset=offset,
            items=sliced.where(pd.notna(sliced), None).to_dict(orient="records"),
        )

    @api.get("/segments/{segment_id}/forecast", response_model=ForecastResponse)
    def segment_forecast(
        segment_id: str,
        horizon_steps: int = Query(default=3, ge=1, le=288),
        experiment_id: str | None = None,
    ) -> ForecastResponse:
        runs = registry.list_runs()
        if not runs:
            raise HTTPException(status_code=404, detail="No experiment forecasts available.")
        chosen_run = (
            next((r for r in runs if r.get("experiment_id") == experiment_id), None)
            if experiment_id
            else sorted(runs, key=lambda r: float(r.get("overall_metrics", {}).get("mae", 1e9)))[0]
        )
        if chosen_run is None:
            raise HTTPException(status_code=404, detail=f"Experiment not found: {experiment_id}")

        run_id = str(chosen_run["experiment_id"])
        preds_path = registry.artifacts_dir / run_id / "predictions.parquet"
        if not preds_path.exists():
            raise HTTPException(status_code=404, detail="Prediction artifact missing.")
        preds = pd.read_parquet(preds_path)
        sub = preds.loc[
            (preds["road_segment_id"] == segment_id) & (preds["horizon_steps"] == horizon_steps)
        ].sort_values("origin_at", ascending=False)
        if sub.empty:
            raise HTTPException(
                status_code=404,
                detail=f"No forecast for segment {segment_id} at horizon_steps={horizon_steps}",
            )

        latest_origin = pd.to_datetime(sub["origin_at"].iloc[0], utc=True).strftime(
            "%Y-%m-%dT%H:%M:%SZ"
        )
        records = sub.head(24).copy()
        for col in ("origin_at", "target_at"):
            records[col] = pd.to_datetime(records[col], utc=True).dt.strftime("%Y-%m-%dT%H:%M:%SZ")

        return ForecastResponse(
            forecast_id=f"{run_id}:{segment_id}:h{horizon_steps}",
            road_segment_id=segment_id,
            model_version=str(chosen_run.get("model_name") or chosen_run.get("model_family")),
            dataset_version=str(chosen_run.get("dataset_version")),
            data_timestamp=latest_origin,
            forecast_created_at=str(chosen_run.get("created_at")),
            horizon_minutes=horizon_steps * 5,
            predictions=records.where(pd.notna(records), None).to_dict(orient="records"),
        )

    @api.get("/forecasts/{forecast_id}", response_model=ForecastResponse)
    def get_forecast_by_id(forecast_id: str) -> ForecastResponse:
        parts = forecast_id.split(":")
        if len(parts) != 3 or not parts[2].startswith("h"):
            raise HTTPException(status_code=400, detail="Invalid forecast_id format.")
        run_id, segment_id, h_str = parts
        return segment_forecast(
            segment_id=segment_id,
            horizon_steps=int(h_str[1:]),
            experiment_id=run_id,
        )

    @api.get("/experiments", response_model=PaginatedResponse)
    def list_experiments(
        limit: int = Query(default=50, ge=1, le=200),
        offset: int = Query(default=0, ge=0),
    ) -> PaginatedResponse:
        runs = sorted(
            registry.list_runs(), key=lambda r: str(r.get("created_at", "")), reverse=True
        )
        return PaginatedResponse(
            total=len(runs),
            limit=limit,
            offset=offset,
            items=runs[offset : offset + limit],
        )

    @api.get("/experiments/{experiment_id}")
    def get_experiment(experiment_id: str) -> dict[str, Any]:
        try:
            return registry.load_run(experiment_id)
        except FileNotFoundError as exc:
            raise HTTPException(
                status_code=404, detail=f"Experiment not found: {experiment_id}"
            ) from exc

    @api.get("/benchmarks/latest")
    def latest_benchmarks() -> dict[str, Any]:
        runs = registry.list_runs()
        ordered = sorted(runs, key=lambda r: float(r.get("overall_metrics", {}).get("mae", 1e9)))
        return {
            "count": len(ordered),
            "generated_at": datetime.now(UTC).isoformat(),
            "benchmarks": ordered,
        }

    @api.get("/data-quality/summary")
    def data_quality_summary() -> dict[str, Any]:
        interim = base_data / "interim"
        reports = sorted(
            interim.glob("*_quality_report.json"), key=lambda p: p.stat().st_mtime, reverse=True
        )
        loaded = [json.loads(p.read_text(encoding="utf-8")) for p in reports]
        return {"count": len(loaded), "reports": loaded}

    return api


app = create_app()
