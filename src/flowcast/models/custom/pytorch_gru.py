"""Optional PyTorch GRU sequence forecaster (loaded lazily when torch is installed)."""

from typing import Any

import pandas as pd


class PyTorchGRUForecaster:
    """Group C custom PyTorch GRU multi-horizon forecaster."""

    group = "custom"

    def __init__(
        self,
        lookback_steps: int = 12,
        hidden_size: int = 32,
        epochs: int = 10,
        lr: float = 1e-3,
        seed: int = 42,
        target_col: str = "speed_kmh",
    ) -> None:
        self.name = "pytorch_gru"
        self.lookback_steps = lookback_steps
        self.hidden_size = hidden_size
        self.epochs = epochs
        self.lr = lr
        self.seed = seed
        self.target_col = target_col
        self._net: Any = None
        self._mean: float = 0.0
        self._std: float = 1.0
        self._max_horizon: int = 1

    def fit(self, train_data: pd.DataFrame, max_horizon: int = 12) -> "PyTorchGRUForecaster":
        import torch
        import torch.nn as nn

        torch.manual_seed(self.seed)
        self._max_horizon = max_horizon
        vals = pd.to_numeric(train_data[self.target_col], errors="coerce").dropna().to_numpy()
        self._mean = float(vals.mean()) if len(vals) else 0.0
        self._std = float(vals.std()) if len(vals) and vals.std() > 1e-6 else 1.0

        xs, ys = [], []
        for _, grp in train_data.sort_values("observed_at").groupby("road_segment_id"):
            series = (
                pd.to_numeric(grp[self.target_col], errors="coerce").ffill().to_numpy() - self._mean
            ) / self._std
            for i in range(self.lookback_steps, len(series) - max_horizon + 1):
                xs.append(series[i - self.lookback_steps : i])
                ys.append(series[i : i + max_horizon])
        if not xs:
            raise ValueError("Insufficient sequence length for PyTorchGRUForecaster.")

        x_tensor = torch.tensor(xs, dtype=torch.float32).unsqueeze(-1)
        y_tensor = torch.tensor(ys, dtype=torch.float32)

        class _GRUNet(nn.Module):
            def __init__(self, hidden: int, out_dim: int) -> None:
                super().__init__()
                self.gru = nn.GRU(input_size=1, hidden_size=hidden, batch_first=True)
                self.head = nn.Linear(hidden, out_dim)

            def forward(self, x: torch.Tensor) -> torch.Tensor:
                out, _ = self.gru(x)
                return self.head(out[:, -1, :])

        net = _GRUNet(self.hidden_size, max_horizon)
        opt = torch.optim.Adam(net.parameters(), lr=self.lr)
        loss_fn = nn.MSELoss()
        net.train()
        for _ in range(self.epochs):
            opt.zero_grad()
            pred = net(x_tensor)
            loss = loss_fn(pred, y_tensor)
            loss.backward()
            opt.step()
        net.eval()
        self._net = net
        return self

    def predict(self, context: pd.DataFrame, horizon: int) -> pd.DataFrame:
        import torch

        if self._net is None:
            raise RuntimeError("PyTorchGRUForecaster must be fitted before predict.")
        if horizon > self._max_horizon:
            raise ValueError(
                f"Requested horizon {horizon} exceeds trained max_horizon {self._max_horizon}"
            )

        work = context.copy()
        work["observed_at"] = pd.to_datetime(work["observed_at"], utc=True)
        origin_at = pd.Timestamp(work["observed_at"].max())
        times = sorted(work["observed_at"].unique())
        step_delta = (
            pd.Timestamp(times[-1]) - pd.Timestamp(times[-2])
            if len(times) >= 2
            else pd.Timedelta(minutes=5)
        )

        rows = []
        with torch.no_grad():
            for seg_id, grp in work.sort_values("observed_at").groupby("road_segment_id"):
                tail = (
                    pd.to_numeric(grp[self.target_col], errors="coerce")
                    .ffill()
                    .tail(self.lookback_steps)
                    .to_numpy()
                )
                if len(tail) < self.lookback_steps:
                    pad = [tail[0] if len(tail) else self._mean] * (self.lookback_steps - len(tail))
                    tail = pd.Series([*pad, *tail]).to_numpy()
                norm = (tail - self._mean) / self._std
                x = torch.tensor(norm, dtype=torch.float32).unsqueeze(0).unsqueeze(-1)
                preds = self._net(x).squeeze(0).numpy() * self._std + self._mean
                for h in range(1, horizon + 1):
                    rows.append(
                        {
                            "road_segment_id": str(seg_id),
                            "origin_at": origin_at,
                            "target_at": origin_at + step_delta * h,
                            "horizon_steps": h,
                            "y_pred": max(0.0, float(preds[h - 1])),
                        }
                    )
        return pd.DataFrame(rows)
