"""Group D hybrid models: chronological out-of-fold residual correction & validation ensemble."""

import lightgbm as lgb
import numpy as np
import pandas as pd
from scipy.optimize import minimize

from flowcast.datasets import generate_rolling_origins
from flowcast.features import CausalFeatureBuilder
from flowcast.models.base import ForecastModel


class ResidualCorrectionHybrid:
    """Base model + LightGBM corrector trained strictly on chronological out-of-fold residuals."""

    group = "hybrid"

    def __init__(
        self,
        base_model: ForecastModel,
        max_horizon: int = 24,
        n_estimators: int = 160,
        learning_rate: float = 0.04,
        seed: int = 42,
        target_col: str = "speed_kmh",
    ) -> None:
        self.base_model = base_model
        self.name = f"hybrid_residual_{base_model.name}"
        self.max_horizon = max_horizon
        self.n_estimators = n_estimators
        self.learning_rate = learning_rate
        self.seed = seed
        self.target_col = target_col
        self.feature_builder = CausalFeatureBuilder(target_col=target_col)
        self._feature_cols: list[str] = []
        self._corrector: lgb.LGBMRegressor | None = None
        self.oof_origins_used: list[pd.Timestamp] = []

    def fit(self, train_data: pd.DataFrame) -> "ResidualCorrectionHybrid":
        work = train_data.copy()
        work["observed_at"] = pd.to_datetime(work["observed_at"], utc=True)
        work = work.sort_values(["road_segment_id", "observed_at"]).reset_index(drop=True)

        feat_df, feat_cols = self.feature_builder.transform(work)
        self._feature_cols = feat_cols

        unique_times = sorted(work["observed_at"].unique())
        min_train_steps = max(6, len(unique_times) // 2)
        origins = generate_rolling_origins(
            work["observed_at"],
            min_train_steps=min_train_steps,
            horizon_steps=self.max_horizon,
            step_stride=max(1, (len(unique_times) - min_train_steps) // 16),
        )
        if not origins:
            raise ValueError("Insufficient training history to compute out-of-fold residuals.")

        self.oof_origins_used = list(origins)
        oof_rows: list[pd.DataFrame] = []
        actual_lookup = work.set_index(["road_segment_id", "observed_at"])[self.target_col]

        for origin in origins:
            hist = work.loc[work["observed_at"] <= origin]
            self.base_model.fit(hist)
            preds = self.base_model.predict(hist, horizon=self.max_horizon)
            feat_at_origin = feat_df.loc[
                feat_df["observed_at"] == origin, ["road_segment_id", *feat_cols]
            ]
            merged = preds.merge(feat_at_origin, on="road_segment_id", how="inner")
            merged["y_true"] = [
                actual_lookup.get((row.road_segment_id, row.target_at), np.nan)
                for row in merged.itertuples(index=False)
            ]
            merged["residual"] = merged["y_true"] - merged["y_pred"]
            merged = merged.dropna(subset=["residual", "lag_0"])
            if not merged.empty:
                oof_rows.append(merged)

        if not oof_rows:
            raise ValueError("No valid out-of-fold residual rows generated.")

        oof_df = pd.concat(oof_rows, ignore_index=True)
        x_cols = [*feat_cols, "horizon_steps"]
        self._corrector = lgb.LGBMRegressor(
            n_estimators=self.n_estimators,
            learning_rate=self.learning_rate,
            random_state=self.seed,
            n_jobs=1,
            verbose=-1,
        ).fit(oof_df[x_cols], oof_df["residual"].to_numpy(dtype=float))

        self.base_model.fit(work)
        return self

    def predict(self, context: pd.DataFrame, horizon: int) -> pd.DataFrame:
        if self._corrector is None:
            raise RuntimeError("ResidualCorrectionHybrid must be fitted before predict.")

        base_preds = self.base_model.predict(context, horizon=horizon).copy()
        feat_df, _ = self.feature_builder.transform(context)
        feat_df["observed_at"] = pd.to_datetime(feat_df["observed_at"], utc=True)
        latest = feat_df.sort_values("observed_at").groupby("road_segment_id").tail(1)

        joined = base_preds.merge(
            latest[["road_segment_id", *self._feature_cols]],
            on="road_segment_id",
            how="left",
        )
        x_cols = [*self._feature_cols, "horizon_steps"]
        corr = self._corrector.predict(joined[x_cols])
        joined["y_pred"] = np.clip(joined["y_pred"].to_numpy(dtype=float) + corr, 0.0, None)
        return joined[["road_segment_id", "origin_at", "target_at", "horizon_steps", "y_pred"]]


class ValidationWeightedEnsemble:
    """Convex combination of multiple fitted models with weights learned strictly on validation data."""

    group = "hybrid"

    def __init__(self, models: list[ForecastModel]) -> None:
        if len(models) < 2:
            raise ValueError("Ensemble requires at least 2 component models.")
        self.models = models
        self.name = "hybrid_ensemble_" + "_".join(m.name for m in models[:2])
        self.weights: np.ndarray = np.ones(len(models), dtype=float) / len(models)

    def fit(self, train_data: pd.DataFrame) -> "ValidationWeightedEnsemble":
        for model in self.models:
            model.fit(train_data)
        return self

    def fit_weights_on_validation(
        self,
        val_predictions_by_model: list[pd.DataFrame],
        y_true_df: pd.DataFrame,
        target_col: str = "speed_kmh",
    ) -> np.ndarray:
        """Optimize nonnegative simplex weights strictly on validation predictions."""
        keys = ["road_segment_id", "origin_at", "target_at", "horizon_steps"]
        merged = y_true_df.rename(columns={target_col: "y_true"})[
            ["road_segment_id", "observed_at", "y_true"]
        ].rename(columns={"observed_at": "target_at"})

        base = val_predictions_by_model[0][keys].copy()
        base = base.merge(merged, on=["road_segment_id", "target_at"], how="inner")

        pred_cols: list[str] = []
        for idx, pred_df in enumerate(val_predictions_by_model):
            col = f"pred_{idx}"
            sub = pred_df[[*keys, "y_pred"]].rename(columns={"y_pred": col})
            base = base.merge(sub, on=keys, how="inner")
            pred_cols.append(col)

        if base.empty:
            return self.weights

        pred_matrix = base[pred_cols].to_numpy(dtype=float)
        y_vec = base["y_true"].to_numpy(dtype=float)

        def loss_fn(w: np.ndarray) -> float:
            return float(np.mean(np.abs(y_vec - pred_matrix @ w)))

        n = len(self.models)
        init_w = np.ones(n, dtype=float) / n
        bounds = [(0.0, 1.0)] * n
        constraints = {"type": "eq", "fun": lambda w: float(np.sum(w) - 1.0)}
        res = minimize(loss_fn, init_w, method="SLSQP", bounds=bounds, constraints=constraints)
        if res.success:
            self.weights = np.asarray(res.x, dtype=float)
            self.weights = self.weights / np.sum(self.weights)
        return self.weights

    def predict(self, context: pd.DataFrame, horizon: int) -> pd.DataFrame:
        keys = ["road_segment_id", "origin_at", "target_at", "horizon_steps"]
        preds = [m.predict(context, horizon=horizon) for m in self.models]
        merged = preds[0][[*keys, "y_pred"]].rename(columns={"y_pred": "pred_0"})
        for idx, df in enumerate(preds[1:], start=1):
            merged = merged.merge(
                df[[*keys, "y_pred"]].rename(columns={"y_pred": f"pred_{idx}"}),
                on=keys,
                how="inner",
            )
        weighted = np.zeros(len(merged), dtype=float)
        for idx, weight in enumerate(self.weights):
            weighted += float(weight) * merged[f"pred_{idx}"].to_numpy(dtype=float)
        out = merged[keys].copy()
        out["y_pred"] = np.clip(weighted, 0.0, None)
        return out.sort_values(["road_segment_id", "horizon_steps"]).reset_index(drop=True)
