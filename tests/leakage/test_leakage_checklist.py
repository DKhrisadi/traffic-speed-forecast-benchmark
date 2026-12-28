"""Leakage Checklist test suite verifying all Blueprint Section 8.5 invariants + hybrid OOF."""

from datetime import UTC, datetime, timedelta

import numpy as np
import pandas as pd
import pytest

from flowcast.datasets import join_causal_weather, split_chronological
from flowcast.features import CausalFeatureBuilder, CausalScaler
from flowcast.models import PersistenceModel, ResidualCorrectionHybrid
from flowcast.preprocessing import prepare_regular_series
from flowcast.spatial import build_road_graph


def _make_sample_panel(n_steps: int = 60) -> pd.DataFrame:
    t0 = datetime(2026, 12, 28, 6, 0, tzinfo=UTC)
    rows = []
    for seg_idx, (seg, lat, lon) in enumerate(
        [("jkt_a", -6.193, 106.815), ("jkt_b", -6.195, 106.820)]
    ):
        for i in range(n_steps):
            rows.append(
                {
                    "road_segment_id": seg,
                    "observed_at": t0 + timedelta(minutes=5 * i),
                    "collected_at": t0 + timedelta(minutes=5 * i, seconds=5),
                    "latitude": lat,
                    "longitude": lon,
                    "speed_kmh": 25.0 + seg_idx * 3.0 + np.sin(i / 4.0) * 5.0,
                    "quality_status": "valid",
                }
            )
    return pd.DataFrame(rows)


@pytest.mark.leakage
def test_future_mutation_invariance_features_and_imputation() -> None:
    """Mutating observations after cutoff must not alter any feature or imputed value <= cutoff."""
    base_df = _make_sample_panel(30).drop(index=10).reset_index(drop=True)
    mutated_df = base_df.copy()
    cutoff = pd.Timestamp("2026-12-28T07:30:00Z")
    mutated_df.loc[pd.to_datetime(mutated_df["observed_at"], utc=True) > cutoff, "speed_kmh"] = 99.0

    graph = build_road_graph(base_df)
    builder = CausalFeatureBuilder(graph=graph)

    feat_base, feat_cols = builder.transform(prepare_regular_series(base_df))
    feat_mut, _ = builder.transform(prepare_regular_series(mutated_df))

    past_base = feat_base.loc[feat_base["observed_at"] <= cutoff].reset_index(drop=True)
    past_mut = feat_mut.loc[feat_mut["observed_at"] <= cutoff].reset_index(drop=True)
    pd.testing.assert_frame_equal(past_base[feat_cols], past_mut[feat_cols])


@pytest.mark.leakage
def test_scaler_fits_strictly_on_training_split() -> None:
    df = _make_sample_panel(40)
    split = split_chronological(df, 0.70, 0.15, 0.15)
    scaler = CausalScaler(columns=["speed_kmh"]).fit(split.train)

    corrupted = df.copy()
    corrupted.loc[corrupted["observed_at"] > split.val_end, "speed_kmh"] = 10000.0
    split_c = split_chronological(corrupted, 0.70, 0.15, 0.15)
    scaler2 = CausalScaler(columns=["speed_kmh"]).fit(split_c.train)

    assert scaler2.means["speed_kmh"] == pytest.approx(scaler.means["speed_kmh"])
    assert scaler2.stds["speed_kmh"] == pytest.approx(scaler.stds["speed_kmh"])


@pytest.mark.leakage
def test_weather_join_blocks_future_actuals_published_after_origin() -> None:
    df = _make_sample_panel(10)
    t_origin = pd.Timestamp("2026-12-28T06:20:00Z")
    weather = pd.DataFrame(
        [
            {"observed_at": t_origin, "available_at": t_origin, "rain_mm": 0.5},
            {
                "observed_at": t_origin + timedelta(minutes=10),
                "available_at": t_origin + timedelta(minutes=25),
                "rain_mm": 40.0,
            },
        ]
    )
    joined = join_causal_weather(df, weather)
    at_10m = joined.loc[joined["observed_at"] == t_origin + timedelta(minutes=10), "rain_mm"]
    assert (at_10m == 0.5).all()


@pytest.mark.leakage
def test_hybrid_residual_uses_strict_out_of_fold_origins_inside_train() -> None:
    """Hybrid residual corrector must never see test observations or in-sample full-train residuals."""
    df = _make_sample_panel(60)
    split = split_chronological(df, 0.70, 0.15, 0.15)
    hybrid = ResidualCorrectionHybrid(
        base_model=PersistenceModel(),
        max_horizon=3,
        n_estimators=15,
        seed=42,
    ).fit(split.train)

    assert len(hybrid.oof_origins_used) > 0
    assert all(origin < split.train_end for origin in hybrid.oof_origins_used)
    assert all(origin < split.val["observed_at"].min() for origin in hybrid.oof_origins_used)
