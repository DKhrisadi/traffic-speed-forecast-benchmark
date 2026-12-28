"""Common source interfaces, exceptions, and provenance helpers."""

import hashlib
import json
from datetime import datetime
from typing import Any, Protocol

import pandas as pd


class SourceError(RuntimeError):
    """Base error for source adapters."""


class TransientSourceError(SourceError):
    """Retryable upstream error (e.g., 429 or 5xx)."""

    def __init__(self, message: str, retry_after_seconds: float | None = None) -> None:
        super().__init__(message)
        self.retry_after_seconds = retry_after_seconds


class QuotaExceededError(SourceError):
    """Raised when local daily request budget is exhausted."""


class TrafficSource(Protocol):
    """Standard internal interface for all FlowCast traffic data sources."""

    source_id: str

    def fetch_observations(
        self,
        start_time: datetime,
        end_time: datetime,
        segment_ids: list[str] | None = None,
    ) -> pd.DataFrame:
        """Fetch observations and return a normalized DataFrame matching TrafficObservation."""
        ...


def payload_sha256(payload: Any) -> str:
    """Compute a deterministic SHA-256 hash of a JSON-serializable provider payload."""
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"), default=str)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()
