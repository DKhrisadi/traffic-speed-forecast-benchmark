"""Unit tests for causal preprocessing, spatial graph, baselines, metrics, and models."""

from datetime import UTC, datetime, timedelta

import numpy as np
import pandas as pd
import pytest

from flowcast.datasets import generate_rolling_origins, split_chronological
from flowcast.evaluation import (
    block_bootstrap_ci,
    compute_all_point_metrics,
    diebold_mariano_test,
    interval_coverage,
    pinball_loss,
)
from flowcast.models import (
    HistoricalMeanModel,
    LightGBMGlobalForecaster,
    MovingAverageModel,
    PersistenceModel,
    ResidualCorrectionHybrid,
    SeasonalNaiveModel,
    ValidationWeightedEnsemble,
)
from flowcast.preprocessing import prepare_regular_series
from flowcast.spatial import build_road_graph, graph_to_adjacency, segments_to_geojson


def _make_panel(n_steps: int = 80) -> pd.DataFrame:
    t0 = datetime(2026, 12, 20, 0, 0, tzinfo=UTC)
    rows = []
    for s_idx, (seg, lat, lon) in enumerate(
        [("seg_a", -6.193, 106.815), ("seg_b", -6.198, 106.822)]
    ):
        for i in range(n_steps):
            rows.append(
                {
                    "road_segment_id": seg,
                    "road_name": f"Corridor {seg}",
                    "observed_at": t0 + timedelta(minutes=5 * i),
                    "collected_at": t0 + timedelta(minutes=5 * i, seconds=4),
                    "latitude": lat,
                    "longitude": lon,
                    "speed_kmh": 35.0 + s_idx * 4.0 + 8.0 * np.sin(2.0 * np.pi * i / 12.0),
                    "quality_status": "valid",
                }
            )
    return pd.DataFrame(rows)


@pytest.mark.unit
def test_preprocessing_and_spatial_graph() -> None:
    df = _make_panel(24).drop(index=5).reset_index(drop=True)
    prep = prepare_regular_series(df, frequency="5min", max_causal_ffill_steps=2)
    assert len(prep) == 48
    assert prep["was_imputed"].sum() == 1

    graph = build_road_graph(prep, k_neighbors=1)
    order, adj = graph_to_adjacency(graph)
    assert len(order) == 2
    assert adj.shape == (2, 2)
    gj = segments_to_geojson(prep)
    assert len(gj["features"]) == 2


@pytest.mark.unit
def test_group_a_c_d_models_and_metrics() -> None:
    df = _make_panel(96)
    split = split_chronological(df, 0.70, 0.15, 0.15)
    origins = generate_rolling_origins(
        split.test["observed_at"], min_train_steps=1, horizon_steps=3
    )
    assert len(origins) >= 1

    ctx = df.loc[df["observed_at"] <= origins[0]]
    for model in (
        PersistenceModel(),
        SeasonalNaiveModel(season_length_steps=12),
        HistoricalMeanModel(),
        MovingAverageModel(window=6),
        LightGBMGlobalForecaster(horizons=(1, 2, 3), n_estimators=20, seed=42),
        ResidualCorrectionHybrid(
            SeasonalNaiveModel(season_length_steps=12), max_horizon=3, n_estimators=20
        ),
    ):
        model.fit(split.train)
        preds = model.predict(ctx, horizon=3)
        assert len(preds) == 6
        assert (preds["y_pred"] >= 0.0).all()

    # Ensemble weights optimized strictly on validation split (aligns mixed row orders)
    m1 = PersistenceModel().fit(split.train)
    m2 = LightGBMGlobalForecaster(horizons=(1, 2, 3), n_estimators=20, seed=42).fit(split.train)
    val_origin = sorted(split.val["observed_at"].unique())[2]
    val_ctx = df.loc[df["observed_at"] <= val_origin]
    ens = ValidationWeightedEnsemble([m1, m2])
    weights = ens.fit_weights_on_validation(
        [m1.predict(val_ctx, 3), m2.predict(val_ctx, 3)],
        split.val,
    )
    assert np.isclose(weights.sum(), 1.0)
    assert (weights >= -1e-9).all()
    ens_preds = ens.predict(ctx, 3)
    p1 = m1.predict(ctx, 3).sort_values(["road_segment_id", "horizon_steps"]).reset_index(drop=True)
    p2 = m2.predict(ctx, 3).sort_values(["road_segment_id", "horizon_steps"]).reset_index(drop=True)
    expected = weights[0] * p1["y_pred"].to_numpy() + weights[1] * p2["y_pred"].to_numpy()
    np.testing.assert_allclose(ens_preds["y_pred"].to_numpy(), expected, rtol=1e-5)

    yt = np.array([20.0, 25.0, 30.0, 35.0, 40.0, 45.0])
    yp = np.array([21.0, 24.0, 29.0, 36.0, 39.0, 46.0])
    metrics = compute_all_point_metrics(yt, yp, train_series=np.array([18.0, 22.0, 26.0, 30.0]))
    assert metrics["mae"] == pytest.approx(1.0)
    assert metrics["mase"] > 0.0
    assert interval_coverage(yt, yp - 2.0, yp + 2.0) == pytest.approx(1.0)
    assert pinball_loss(yt, yp, 0.5) == pytest.approx(0.5)

    ci = block_bootstrap_ci(yt - yp, yt - (yp + 2.0), block_size=2, n_bootstrap=100)
    assert ci["mean_mae_diff"] < 0.0
    dm = diebold_mariano_test(yt - yp, yt - (yp + 2.0), horizon=1)
    assert not np.isnan(dm["dm_stat"])
