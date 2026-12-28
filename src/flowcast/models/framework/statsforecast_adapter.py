"""Group B framework adapter wrapping Nixtla StatsForecast."""

from typing import Any

import pandas as pd


class StatsForecastAdapter:
    """Wraps StatsForecast (`AutoTheta`, `AutoETS`, or `SeasonalNaive`) behind ForecastModel."""

    group = "framework"

    def __init__(
        self,
        model_type: str = "auto_theta",
        season_length_steps: int = 12,
        freq: str = "5min",
        max_context_steps: int = 576,
        target_col: str = "speed_kmh",
    ) -> None:
        self.model_type = model_type
        self.season_length_steps = max(1, season_length_steps)
        self.freq = freq
        self.max_context_steps = max_context_steps
        self.target_col = target_col
        self.name = f"statsforecast_{model_type}"
        self._fitted_fallback: dict[str, float] = {}

    def _build_sf_model(self) -> Any:
        from statsforecast.models import AutoETS, AutoTheta, SeasonalNaive

        if self.model_type == "auto_ets":
            return AutoETS(season_length=self.season_length_steps)
        if self.model_type == "seasonal_naive":
            return SeasonalNaive(season_length=self.season_length_steps)
        return AutoTheta(season_length=self.season_length_steps)

    def fit(self, train_data: pd.DataFrame) -> "StatsForecastAdapter":
        for seg_id, grp in train_data.groupby("road_segment_id"):
            vals = pd.to_numeric(grp[self.target_col], errors="coerce").dropna()
            self._fitted_fallback[str(seg_id)] = float(vals.mean()) if not vals.empty else 0.0
        return self

    def predict(self, context: pd.DataFrame, horizon: int) -> pd.DataFrame:
        from statsforecast import StatsForecast

        work = context.copy()
        work["observed_at"] = pd.to_datetime(work["observed_at"], utc=True)
        origin_at = pd.Timestamp(work["observed_at"].max())
        step_delta = pd.Timedelta(self.freq)

        # Keep recent causal context window per segment so framework inference remains bounded
        trimmed = (
            work.sort_values(["road_segment_id", "observed_at"])
            .groupby("road_segment_id", group_keys=False)
            .tail(self.max_context_steps)
        )
        sf_input = trimmed[["road_segment_id", "observed_at", self.target_col]].rename(
            columns={
                "road_segment_id": "unique_id",
                "observed_at": "ds",
                self.target_col: "y",
            }
        )
        sf_input["ds"] = sf_input["ds"].dt.tz_convert(None)
        sf_input = sf_input.dropna(subset=["y"]).sort_values(["unique_id", "ds"])

        sf = StatsForecast(models=[self._build_sf_model()], freq=self.freq, n_jobs=1)
        raw_preds: Any = sf.forecast(df=sf_input, h=horizon, level=[80])
        preds: pd.DataFrame = (
            raw_preds if isinstance(raw_preds, pd.DataFrame) else pd.DataFrame(raw_preds)
        )
        if "unique_id" not in preds.columns:
            preds = preds.reset_index()

        model_cols = [c for c in preds.columns if c not in {"unique_id", "ds"}]
        point_col = next(c for c in model_cols if "-lo-" not in c and "-hi-" not in c)
        lo_col = next((c for c in model_cols if "-lo-80" in c), None)
        hi_col = next((c for c in model_cols if "-hi-80" in c), None)

        rows: list[dict[str, Any]] = []
        for seg_id, grp in preds.sort_values(["unique_id", "ds"]).groupby("unique_id"):
            for step_idx, row_dict in enumerate(grp.to_dict(orient="records"), start=1):
                y_val = row_dict.get(point_col)
                if pd.isna(y_val):
                    y_val = self._fitted_fallback.get(str(seg_id), 0.0)
                rec: dict[str, Any] = {
                    "road_segment_id": str(seg_id),
                    "origin_at": origin_at,
                    "target_at": origin_at + step_delta * step_idx,
                    "horizon_steps": step_idx,
                    "y_pred": max(0.0, float(y_val)),
                }
                if lo_col is not None and hi_col is not None:
                    lo_v = row_dict.get(lo_col)
                    hi_v = row_dict.get(hi_col)
                    rec["lower_bound"] = max(0.0, float(lo_v)) if pd.notna(lo_v) else None
                    rec["upper_bound"] = max(0.0, float(hi_v)) if pd.notna(hi_v) else None
                rows.append(rec)
        return pd.DataFrame(rows)
