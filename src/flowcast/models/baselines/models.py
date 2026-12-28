"""Group A baseline forecasting models required before complex architectures."""

import pandas as pd


def _infer_step_delta(context: pd.DataFrame) -> pd.Timedelta:
    times = sorted(pd.to_datetime(context["observed_at"], utc=True).unique())
    if len(times) >= 2:
        diffs = pd.Series(times[1:]) - pd.Series(times[:-1])
        median_diff = diffs.median()
        if pd.notna(median_diff) and median_diff > pd.Timedelta(0):
            return pd.Timedelta(median_diff)
    return pd.Timedelta(minutes=5)


class PersistenceModel:
    """Group A: forecasts the last observed speed at origin for all horizons."""

    group = "baseline"

    def __init__(self, target_col: str = "speed_kmh") -> None:
        self.name = "persistence"
        self.target_col = target_col
        self._global_fallback: float = 0.0

    def fit(self, train_data: pd.DataFrame) -> "PersistenceModel":
        vals = pd.to_numeric(train_data[self.target_col], errors="coerce").dropna()
        self._global_fallback = float(vals.mean()) if not vals.empty else 0.0
        return self

    def predict(self, context: pd.DataFrame, horizon: int) -> pd.DataFrame:
        work = context.copy()
        work["observed_at"] = pd.to_datetime(work["observed_at"], utc=True)
        step_delta = _infer_step_delta(work)
        origin_at = pd.Timestamp(work["observed_at"].max())

        rows = []
        for seg_id, grp in work.sort_values("observed_at").groupby("road_segment_id"):
            vals = pd.to_numeric(grp[self.target_col], errors="coerce").dropna()
            last_val = float(vals.iloc[-1]) if not vals.empty else self._global_fallback
            for h in range(1, horizon + 1):
                rows.append(
                    {
                        "road_segment_id": str(seg_id),
                        "origin_at": origin_at,
                        "target_at": origin_at + step_delta * h,
                        "horizon_steps": h,
                        "y_pred": last_val,
                    }
                )
        return pd.DataFrame(rows)


class SeasonalNaiveModel:
    """Group A: forecasts the value observed `season_length_steps` earlier."""

    group = "baseline"

    def __init__(self, season_length_steps: int = 288, target_col: str = "speed_kmh") -> None:
        self.name = f"seasonal_naive_{season_length_steps}"
        self.season_length_steps = max(1, season_length_steps)
        self.target_col = target_col
        self._segment_means: dict[str, float] = {}

    def fit(self, train_data: pd.DataFrame) -> "SeasonalNaiveModel":
        for seg_id, grp in train_data.groupby("road_segment_id"):
            vals = pd.to_numeric(grp[self.target_col], errors="coerce").dropna()
            self._segment_means[str(seg_id)] = float(vals.mean()) if not vals.empty else 0.0
        return self

    def predict(self, context: pd.DataFrame, horizon: int) -> pd.DataFrame:
        work = context.copy()
        work["observed_at"] = pd.to_datetime(work["observed_at"], utc=True)
        step_delta = _infer_step_delta(work)
        origin_at = pd.Timestamp(work["observed_at"].max())

        rows = []
        for seg_id, grp in work.sort_values("observed_at").groupby("road_segment_id"):
            series = grp.set_index("observed_at")[self.target_col].dropna()
            fallback = (
                float(series.iloc[-1])
                if not series.empty
                else self._segment_means.get(str(seg_id), 0.0)
            )
            for h in range(1, horizon + 1):
                target_at = origin_at + step_delta * h
                steps_back = self.season_length_steps
                while target_at - step_delta * steps_back > origin_at:
                    steps_back += self.season_length_steps
                lookup_ts = target_at - step_delta * steps_back
                val = float(series.loc[lookup_ts]) if lookup_ts in series.index else fallback
                rows.append(
                    {
                        "road_segment_id": str(seg_id),
                        "origin_at": origin_at,
                        "target_at": target_at,
                        "horizon_steps": h,
                        "y_pred": val,
                    }
                )
        return pd.DataFrame(rows)


class HistoricalMeanModel:
    """Group A: mean speed by `(road_segment_id, hour, is_weekend)` fitted strictly on train."""

    group = "baseline"

    def __init__(self, target_col: str = "speed_kmh") -> None:
        self.name = "historical_mean"
        self.target_col = target_col
        self._lookup: dict[tuple[str, int, bool], float] = {}
        self._seg_means: dict[str, float] = {}
        self._global_mean: float = 0.0

    def fit(self, train_data: pd.DataFrame) -> "HistoricalMeanModel":
        work = train_data.copy()
        work["observed_at"] = pd.to_datetime(work["observed_at"], utc=True)
        work["_hour"] = work["observed_at"].dt.hour
        work["_weekend"] = work["observed_at"].dt.dayofweek >= 5
        vals = pd.to_numeric(work[self.target_col], errors="coerce")
        work["_val"] = vals
        self._global_mean = float(vals.dropna().mean()) if vals.notna().any() else 0.0

        for seg_id, grp in work.groupby("road_segment_id"):
            seg_vals = grp["_val"].dropna()
            self._seg_means[str(seg_id)] = (
                float(seg_vals.mean()) if not seg_vals.empty else self._global_mean
            )

        grouped = (
            work.dropna(subset=["_val"])
            .groupby(["road_segment_id", "_hour", "_weekend"])["_val"]
            .mean()
        )
        self._lookup = {(str(k[0]), int(k[1]), bool(k[2])): float(v) for k, v in grouped.items()}
        return self

    def predict(self, context: pd.DataFrame, horizon: int) -> pd.DataFrame:
        work = context.copy()
        work["observed_at"] = pd.to_datetime(work["observed_at"], utc=True)
        step_delta = _infer_step_delta(work)
        origin_at = pd.Timestamp(work["observed_at"].max())
        segments = sorted(str(s) for s in work["road_segment_id"].unique())

        rows = []
        for seg_id in segments:
            seg_fallback = self._seg_means.get(seg_id, self._global_mean)
            for h in range(1, horizon + 1):
                target_at = origin_at + step_delta * h
                key = (seg_id, int(target_at.hour), bool(target_at.dayofweek >= 5))
                rows.append(
                    {
                        "road_segment_id": seg_id,
                        "origin_at": origin_at,
                        "target_at": target_at,
                        "horizon_steps": h,
                        "y_pred": self._lookup.get(key, seg_fallback),
                    }
                )
        return pd.DataFrame(rows)


class MovingAverageModel:
    """Group A: trailing moving average over the last `window` steps at origin."""

    group = "baseline"

    def __init__(self, window: int = 6, target_col: str = "speed_kmh") -> None:
        self.name = f"moving_average_{window}"
        self.window = max(1, window)
        self.target_col = target_col
        self._global_fallback: float = 0.0

    def fit(self, train_data: pd.DataFrame) -> "MovingAverageModel":
        vals = pd.to_numeric(train_data[self.target_col], errors="coerce").dropna()
        self._global_fallback = float(vals.mean()) if not vals.empty else 0.0
        return self

    def predict(self, context: pd.DataFrame, horizon: int) -> pd.DataFrame:
        work = context.copy()
        work["observed_at"] = pd.to_datetime(work["observed_at"], utc=True)
        step_delta = _infer_step_delta(work)
        origin_at = pd.Timestamp(work["observed_at"].max())

        rows = []
        for seg_id, grp in work.sort_values("observed_at").groupby("road_segment_id"):
            vals = pd.to_numeric(grp[self.target_col], errors="coerce").dropna().tail(self.window)
            pred_val = float(vals.mean()) if not vals.empty else self._global_fallback
            for h in range(1, horizon + 1):
                rows.append(
                    {
                        "road_segment_id": str(seg_id),
                        "origin_at": origin_at,
                        "target_at": origin_at + step_delta * h,
                        "horizon_steps": h,
                        "y_pred": pred_val,
                    }
                )
        return pd.DataFrame(rows)
