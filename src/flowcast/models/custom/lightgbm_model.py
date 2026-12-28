"""Group C custom global direct multi-horizon LightGBM forecaster."""

from typing import Any

import lightgbm as lgb
import networkx as nx
import numpy as np
import pandas as pd

from flowcast.features import CausalFeatureBuilder


class LightGBMGlobalForecaster:
    """Global multi-segment LightGBM direct forecaster with optional 80% quantile intervals."""

    group = "custom"

    def __init__(
        self,
        horizons: tuple[int, ...] = (3, 6, 12, 24),
        n_estimators: int = 200,
        learning_rate: float = 0.04,
        num_leaves: int = 31,
        seed: int = 42,
        target_col: str = "speed_kmh",
        predict_quantiles: bool = True,
        graph: nx.DiGraph | None = None,
    ) -> None:
        self.name = "lightgbm_global"
        self.horizons = tuple(sorted(set(horizons)))
        self.n_estimators = n_estimators
        self.learning_rate = learning_rate
        self.num_leaves = num_leaves
        self.seed = seed
        self.target_col = target_col
        self.predict_quantiles = predict_quantiles
        self.feature_builder = CausalFeatureBuilder(target_col=target_col, graph=graph)
        self._feature_cols: list[str] = []
        self._point_model: lgb.LGBMRegressor | None = None
        self._lo_model: lgb.LGBMRegressor | None = None
        self._hi_model: lgb.LGBMRegressor | None = None

    def _build_supervised_rows(
        self, feat_df: pd.DataFrame, feature_cols: list[str], horizons: list[int]
    ) -> pd.DataFrame:
        rows: list[pd.DataFrame] = []
        grouped = feat_df.groupby("road_segment_id", group_keys=False)
        for h in horizons:
            chunk = feat_df[feature_cols].copy()
            chunk["horizon_steps"] = float(h)
            chunk["y_target"] = grouped[self.target_col].shift(-h)
            chunk = chunk.dropna(subset=["y_target", "lag_0"])
            rows.append(chunk)
        return pd.concat(rows, ignore_index=True) if rows else pd.DataFrame()

    def _make_regressor(
        self, objective: str = "regression", alpha: float | None = None
    ) -> lgb.LGBMRegressor:
        kwargs: dict[str, Any] = {
            "n_estimators": self.n_estimators,
            "learning_rate": self.learning_rate,
            "num_leaves": self.num_leaves,
            "random_state": self.seed,
            "n_jobs": 1,
            "verbose": -1,
            "objective": objective,
        }
        if alpha is not None:
            kwargs["alpha"] = alpha
        return lgb.LGBMRegressor(**kwargs)

    def fit(self, train_data: pd.DataFrame) -> "LightGBMGlobalForecaster":
        feat_df, feat_cols = self.feature_builder.transform(train_data)
        self._feature_cols = feat_cols
        sup = self._build_supervised_rows(feat_df, feat_cols, list(self.horizons))
        if sup.empty:
            raise ValueError("Insufficient training rows to construct supervised horizon targets.")

        x_cols = [*feat_cols, "horizon_steps"]
        x_train = sup[x_cols]
        y_train = sup["y_target"].to_numpy(dtype=float)

        self._point_model = self._make_regressor("regression").fit(x_train, y_train)
        if self.predict_quantiles:
            self._lo_model = self._make_regressor("quantile", alpha=0.10).fit(x_train, y_train)
            self._hi_model = self._make_regressor("quantile", alpha=0.90).fit(x_train, y_train)
        return self

    def predict(self, context: pd.DataFrame, horizon: int) -> pd.DataFrame:
        if self._point_model is None:
            raise RuntimeError("LightGBMGlobalForecaster must be fitted before calling predict.")

        feat_df, _ = self.feature_builder.transform(context)
        feat_df["observed_at"] = pd.to_datetime(feat_df["observed_at"], utc=True)
        origin_at = pd.Timestamp(feat_df["observed_at"].max())
        times = sorted(feat_df["observed_at"].unique())
        step_delta = (
            pd.Timestamp(times[-1]) - pd.Timestamp(times[-2])
            if len(times) >= 2
            else pd.Timedelta(minutes=5)
        )

        latest = feat_df.sort_values("observed_at").groupby("road_segment_id").tail(1).copy()
        x_cols = [*self._feature_cols, "horizon_steps"]

        pred_frames: list[pd.DataFrame] = []
        for h in range(1, horizon + 1):
            batch = latest.copy()
            batch["horizon_steps"] = float(h)
            x_mat = batch[x_cols]
            y_hat = np.clip(self._point_model.predict(x_mat), 0.0, None)
            frame = pd.DataFrame(
                {
                    "road_segment_id": batch["road_segment_id"].astype(str).to_numpy(),
                    "origin_at": origin_at,
                    "target_at": origin_at + step_delta * h,
                    "horizon_steps": h,
                    "y_pred": y_hat,
                }
            )
            if self.predict_quantiles and self._lo_model is not None and self._hi_model is not None:
                lo_hat = np.clip(self._lo_model.predict(x_mat), 0.0, None)
                hi_hat = np.maximum(lo_hat, np.clip(self._hi_model.predict(x_mat), 0.0, None))
                frame["lower_bound"] = np.minimum(lo_hat, y_hat)
                frame["upper_bound"] = np.maximum(hi_hat, y_hat)
            pred_frames.append(frame)

        return pd.concat(pred_frames, ignore_index=True)
