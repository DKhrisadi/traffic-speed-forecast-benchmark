"""Group A baseline models."""

from flowcast.models.baselines.models import (
    HistoricalMeanModel,
    MovingAverageModel,
    PersistenceModel,
    SeasonalNaiveModel,
)

__all__ = [
    "HistoricalMeanModel",
    "MovingAverageModel",
    "PersistenceModel",
    "SeasonalNaiveModel",
]
