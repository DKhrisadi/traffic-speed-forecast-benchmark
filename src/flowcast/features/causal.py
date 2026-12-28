"""Causal lag, trailing rolling, cyclical calendar, and spatial neighbor features."""

from dataclasses import dataclass, field

import networkx as nx
import numpy as np
import pandas as pd


@dataclass
class CausalScaler:
    """Standardizer fitted strictly on training data only."""

    columns: list[str]
    means: dict[str, float] = field(default_factory=dict)
    stds: dict[str, float] = field(default_factory=dict)
    fitted: bool = False

    def fit(self, train_df: pd.DataFrame) -> "CausalScaler":
        for col in self.columns:
            series = pd.to_numeric(train_df[col], errors="coerce")
            mean_val = float(series.mean()) if series.notna().any() else 0.0
            std_val = float(series.std(ddof=0)) if series.notna().any() else 1.0
            self.means[col] = mean_val
            self.stds[col] = std_val if std_val > 1e-8 else 1.0
        self.fitted = True
        return self

    def transform(self, df: pd.DataFrame) -> pd.DataFrame:
        if not self.fitted:
            raise RuntimeError("CausalScaler must be fitted on training data before transform.")
        out = df.copy()
        for col in self.columns:
            out[f"{col}_scaled"] = (
                pd.to_numeric(out[col], errors="coerce") - self.means[col]
            ) / self.stds[col]
        return out


class CausalFeatureBuilder:
    """Builds leak-free time-series features available at forecast origin `t`."""

    def __init__(
        self,
        target_col: str = "speed_kmh",
        lags: tuple[int, ...] = (0, 1, 2, 3, 6, 12),
        rolling_windows: tuple[int, ...] = (3, 6, 12),
        graph: nx.DiGraph | None = None,
    ) -> None:
        self.target_col = target_col
        self.lags = lags
        self.rolling_windows = rolling_windows
        self.graph = graph

    def transform(self, df: pd.DataFrame) -> tuple[pd.DataFrame, list[str]]:
        if df.empty:
            return df.copy(), []

        work = df.copy()
        work["observed_at"] = pd.to_datetime(work["observed_at"], utc=True)
        work = work.sort_values(["road_segment_id", "observed_at"]).reset_index(drop=True)

        feature_cols: list[str] = []
        grouped = work.groupby("road_segment_id", group_keys=False)

        for lag in self.lags:
            col_name = f"lag_{lag}"
            work[col_name] = grouped[self.target_col].shift(lag)
            feature_cols.append(col_name)

        for win in self.rolling_windows:
            mean_col = f"roll_mean_{win}"
            std_col = f"roll_std_{win}"
            work[mean_col] = grouped[self.target_col].transform(
                lambda s, w=win: s.rolling(window=w, min_periods=1).mean()
            )
            work[std_col] = grouped[self.target_col].transform(
                lambda s, w=win: s.rolling(window=w, min_periods=1).std(ddof=0).fillna(0.0)
            )
            feature_cols.extend([mean_col, std_col])

        ts_utc = work["observed_at"]
        hour_frac = ts_utc.dt.hour + ts_utc.dt.minute / 60.0
        dow = ts_utc.dt.dayofweek
        work["hour_sin"] = np.sin(2.0 * np.pi * hour_frac / 24.0)
        work["hour_cos"] = np.cos(2.0 * np.pi * hour_frac / 24.0)
        work["dow_sin"] = np.sin(2.0 * np.pi * dow / 7.0)
        work["dow_cos"] = np.cos(2.0 * np.pi * dow / 7.0)
        work["is_weekend"] = (dow >= 5).astype(float)
        feature_cols.extend(["hour_sin", "hour_cos", "dow_sin", "dow_cos", "is_weekend"])

        work["segment_code"] = work["road_segment_id"].astype("category").cat.codes.astype(float)
        feature_cols.append("segment_code")

        if self.graph is not None and self.graph.number_of_nodes() > 0:
            pivot = work.pivot(
                index="observed_at", columns="road_segment_id", values=self.target_col
            )
            seg_means: dict[str, pd.Series] = {}
            for seg in pivot.columns:
                nbrs = [n for n in self.graph.neighbors(seg) if n in pivot.columns]
                if nbrs:
                    seg_means[str(seg)] = pivot[nbrs].mean(axis=1)
            neighbor_vals = [
                float(seg_means[str(r.road_segment_id)].at[r.observed_at])
                if str(r.road_segment_id) in seg_means
                and r.observed_at in seg_means[str(r.road_segment_id)].index
                else float(r.lag_0)
                for r in work.itertuples(index=False)
            ]
            work["neighbor_mean_origin"] = neighbor_vals
            feature_cols.append("neighbor_mean_origin")

        return work, feature_cols
