"""FastAPI service implementing all 10 Blueprint Section 16 routes + custom UI endpoints."""

import json
import time
from collections import defaultdict, deque
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pandas as pd
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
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
    name: str
    role: str
    license: str
    geography: str
    available_locally: bool
    record_count: int | None = None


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

    def __init__(self, max_requests: int = 300, window_seconds: int = 60) -> None:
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
    web_dist_dir: Path | None = None,
    rate_limit_per_min: int = 300,
) -> FastAPI:
    """Create a configured FlowCast FastAPI application."""
    settings = get_settings()
    base_data = Path(data_dir) if data_dir is not None else settings.data_dir
    base_artifacts = (
        Path(artifacts_dir) if artifacts_dir is not None else Path("artifacts/experiments")
    )
    benchmarks_dir = base_artifacts.parent / "benchmarks"
    dist_dir = Path(web_dist_dir) if web_dist_dir is not None else Path("web/dist")

    registry = LocalExperimentRegistry(base_artifacts)
    limiter = SimpleRateLimiter(max_requests=rate_limit_per_min, window_seconds=60)

    api = FastAPI(
        title="FlowCast Traffic Forecasting API",
        version=__version__,
        description="Provenance-aware traffic observations, forecasts, benchmarks, and data quality API.",
    )
    api.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:8000"],
        allow_credentials=False,
        allow_methods=["GET"],
        allow_headers=["*"],
    )

    @api.middleware("http")
    async def _rate_limit_middleware(request: Request, call_next: Any) -> Any:
        if request.url.path.startswith("/assets"):
            return await call_next(request)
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

    def _manifest_rows(path: Path) -> int | None:
        manifest = path.with_suffix(".manifest.json")
        if manifest.exists():
            data = json.loads(manifest.read_text(encoding="utf-8"))
            if isinstance(data, dict) and isinstance(data.get("row_count"), int):
                return int(data["row_count"])
        return None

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
        jkt_seg = raw_dir / "zenodo_jkt_segments.parquet"
        pems = raw_dir / "pems_bay_raw.parquet"
        tomtom = raw_dir / "jakarta_tomtom_live.parquet"
        weather = raw_dir / "jakarta_open_meteo_weather.parquet"
        return [
            SourceSummary(
                source_id="zenodo_id_traffic_2026",
                name="Zenodo Jakarta",
                role="Jakarta spatial segment registry and 8-period congestion baseline",
                license="CC-BY-4.0 / MIT",
                geography="Jakarta, Bandung, Semarang (Indonesia)",
                available_locally=jkt_seg.exists(),
                record_count=_manifest_rows(jkt_seg),
            ),
            SourceSummary(
                source_id="pems_bay_zenodo_5146275",
                name="PEMS-BAY 5m",
                role="Real 5-minute pipeline validation benchmark (not Indonesian validation)",
                license="CC-BY-4.0",
                geography="San Francisco Bay Area (USA)",
                available_locally=pems.exists(),
                record_count=_manifest_rows(pems),
            ),
            SourceSummary(
                source_id="open_meteo",
                name="Open-Meteo",
                role="Jakarta hourly weather observations and forecasts",
                license="CC-BY-4.0 non-commercial",
                geography="Jakarta (Indonesia)",
                available_locally=weather.exists(),
                record_count=_manifest_rows(weather),
            ),
            SourceSummary(
                source_id="tomtom_flow_v4",
                name="TomTom Flow v4",
                role="Live prospective Jakarta 5-minute traffic speed collector",
                license="TomTom Developer Terms (local-only)",
                geography="Jakarta (Indonesia)",
                available_locally=tomtom.exists(),
                record_count=_manifest_rows(tomtom),
            ),
        ]

    @api.get("/jakarta/overview")
    def jakarta_overview(
        period: str = Query(default="evening_peak"),
        limit: int = Query(default=450, ge=20, le=2000),
    ) -> dict[str, Any]:
        raw_dir = base_data / "raw"
        periods_path = raw_dir / "zenodo_jkt_periods.parquet"
        weather_path = raw_dir / "jakarta_open_meteo_weather.parquet"
        if not periods_path.exists():
            return {"available": False, "periods": [], "segments": [], "weather": []}

        df = pd.read_parquet(periods_path)
        period_stats = (
            df.groupby("period")["jam_factor_mean"]
            .agg(["count", "mean", "std", "max"])
            .reset_index()
            .to_dict(orient="records")
        )
        sub = df.loc[df["period"] == period].copy()
        if sub.empty:
            sub = df.loc[df["period"] == "evening_peak"].copy()

        # Take top congested segments + deterministic spatial subsample across all of Jakarta
        top_df = sub.sort_values("jam_factor_mean", ascending=False).head(min(120, limit // 2))
        rest_df = sub.drop(index=top_df.index)
        remaining = max(0, limit - len(top_df))
        if remaining > 0 and len(rest_df) > 0:
            step = max(1, len(rest_df) // remaining)
            sampled_rest = rest_df.iloc[::step].head(remaining)
            combined = pd.concat([top_df, sampled_rest], ignore_index=True)
        else:
            combined = top_df.reset_index(drop=True)

        cols = [
            "road_segment_id",
            "zenodo_fid",
            "latitude",
            "longitude",
            "jam_factor_mean",
            "jam_factor_std",
            "jam_factor_count",
            "jam_factor_max",
        ]
        bottlenecks = top_df[cols].head(15).to_dict(orient="records")

        weather_rows: list[dict[str, Any]] = []
        if weather_path.exists():
            wdf = pd.read_parquet(weather_path).sort_values("observed_at").head(24).copy()
            wdf["observed_at"] = pd.to_datetime(wdf["observed_at"], utc=True).dt.strftime(
                "%Y-%m-%dT%H:%M:%SZ"
            )
            weather_rows = wdf[
                [
                    "observed_at",
                    "temperature_2m_c",
                    "rain_mm",
                    "precipitation_mm",
                    "wind_speed_10m_kmh",
                ]
            ].to_dict(orient="records")

        return {
            "available": True,
            "source_id": "zenodo_id_traffic_2026",
            "doi": "10.5281/zenodo.18650760",
            "selected_period": period,
            "total_segments": int(sub["road_segment_id"].nunique()),
            "mean_jam_factor": round(float(sub["jam_factor_mean"].mean()), 3),
            "p95_jam_factor": round(float(sub["jam_factor_mean"].quantile(0.95)), 3),
            "max_jam_factor": round(float(sub["jam_factor_mean"].max()), 3),
            "period_summary": period_stats,
            "bottlenecks": bottlenecks,
            "segments": combined[cols].to_dict(orient="records"),
            "weather": weather_rows,
        }

    @api.get("/spatial/graph")
    def spatial_graph() -> dict[str, Any]:
        dataset_version, df = _load_latest_dataset()
        edges_path = base_data / "processed" / f"{dataset_version}_edges.parquet"
        if df.empty or not edges_path.exists():
            return {"dataset_version": dataset_version, "nodes": [], "edges": []}

        latest = (
            df.sort_values("observed_at")
            .groupby("road_segment_id", as_index=False)
            .tail(1)
            .reset_index(drop=True)
        )
        mean_speed = df.groupby("road_segment_id")["speed_kmh"].mean().to_dict()
        nodes = [
            {
                "road_segment_id": str(row.road_segment_id),
                "road_name": str(getattr(row, "road_name", row.road_segment_id)),
                "latitude": float(row.latitude),
                "longitude": float(row.longitude),
                "latest_speed_kmh": round(float(row.speed_kmh), 2),
                "mean_speed_kmh": round(
                    float(mean_speed.get(str(row.road_segment_id), row.speed_kmh)), 2
                ),
            }
            for row in latest.itertuples(index=False)
            if pd.notna(getattr(row, "latitude", None))
            and pd.notna(getattr(row, "longitude", None))
        ]
        edges_df = pd.read_parquet(edges_path)
        edges = edges_df.to_dict(orient="records")
        return {"dataset_version": dataset_version, "nodes": nodes, "edges": edges}

    @api.get("/benchmarks/comparisons")
    def benchmark_comparisons() -> dict[str, Any]:
        comp_path = benchmarks_dir / "statistical_comparisons.json"
        if not comp_path.exists():
            return {"comparisons": []}
        return {"comparisons": json.loads(comp_path.read_text(encoding="utf-8"))}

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
        ].sort_values("target_at", ascending=True)
        if sub.empty:
            raise HTTPException(
                status_code=404,
                detail=f"No forecast for segment {segment_id} at horizon_steps={horizon_steps}",
            )

        latest_origin = pd.to_datetime(sub["origin_at"].iloc[-1], utc=True).strftime(
            "%Y-%m-%dT%H:%M:%SZ"
        )
        records = sub.copy()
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
            registry.list_runs(),
            key=lambda r: float(r.get("overall_metrics", {}).get("mae", 1e9)),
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
        dataset_version, _ = _load_latest_dataset()
        return {
            "count": len(ordered),
            "dataset_version": dataset_version,
            "git_commit": get_git_commit(),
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

    # Serve custom React/Vite production bundle if built under web/dist
    if dist_dir.exists() and (dist_dir / "index.html").exists():
        assets_dir = dist_dir / "assets"
        if assets_dir.exists():
            api.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

        @api.get("/", include_in_schema=False)
        def serve_index() -> FileResponse:
            return FileResponse(dist_dir / "index.html")

    return api


app = create_app()
