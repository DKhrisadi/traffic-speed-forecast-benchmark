"""Standard FlowCast forecasting model protocol and output contract."""

from typing import Protocol

import pandas as pd


class ForecastModel(Protocol):
    """Unified interface implemented by Group A-D models and framework wrappers."""

    name: str
    group: str

    def fit(self, train_data: pd.DataFrame) -> "ForecastModel":
        """Fit model parameters strictly on historical training observations."""
        ...

    def predict(self, context: pd.DataFrame, horizon: int) -> pd.DataFrame:
        """Predict steps `1..horizon` from the latest timestamp in `context`."""
        ...
