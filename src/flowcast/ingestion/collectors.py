"""Idempotent, retry-safe collector with dead-letter logging."""

import json
import logging
import random
import time
from collections.abc import Callable
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pandas as pd

from flowcast.ingestion.base import QuotaExceededError, TrafficSource, TransientSourceError
from flowcast.schemas import CollectionRunRecord
from flowcast.storage import ParquetSnapshotStore

logger = logging.getLogger(__name__)


class TrafficCollector:
    """Runs idempotent collection cycles with exponential backoff, jitter, and DLQ logging."""

    def __init__(
        self,
        store: ParquetSnapshotStore,
        dead_letter_dir: Path | None = None,
        max_retries: int = 3,
        base_backoff_seconds: float = 1.0,
        sleep_fn: Callable[[float], None] = time.sleep,
    ) -> None:
        self.store = store
        self.dead_letter_dir = dead_letter_dir or (store.base_dir / "dead_letter")
        self.dead_letter_dir.mkdir(parents=True, exist_ok=True)
        self.max_retries = max_retries
        self.base_backoff_seconds = base_backoff_seconds
        self._sleep = sleep_fn

    def _record_dead_letter(self, source_id: str, reason: str) -> None:
        dlq_file = self.dead_letter_dir / f"{source_id}_failures.jsonl"
        entry = {
            "timestamp": datetime.now(UTC).isoformat(),
            "source_id": source_id,
            "reason": reason,
        }
        with dlq_file.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(entry) + "\n")

    def collect_once(
        self,
        source: TrafficSource,
        snapshot_name: str,
        start_time: datetime | None = None,
        end_time: datetime | None = None,
        segment_ids: list[str] | None = None,
    ) -> CollectionRunRecord:
        """Fetch observations from a source once with bounded retries and persist to Parquet."""
        started_at = datetime.now(UTC)
        end = end_time or started_at
        start = start_time or started_at

        last_exc: Exception | None = None
        df = pd.DataFrame()
        for attempt in range(self.max_retries + 1):
            try:
                df = source.fetch_observations(start, end, segment_ids=segment_ids)
                last_exc = None
                break
            except QuotaExceededError as exc:
                self._record_dead_letter(source.source_id, str(exc))
                return CollectionRunRecord(
                    source_id=source.source_id,
                    started_at=started_at,
                    finished_at=datetime.now(UTC),
                    status="quota_blocked",
                    records_fetched=0,
                    records_written=0,
                    duplicates_skipped=0,
                    failures_count=1,
                    notes=str(exc),
                )
            except TransientSourceError as exc:
                last_exc = exc
                if attempt >= self.max_retries:
                    break
                delay = (
                    exc.retry_after_seconds
                    if exc.retry_after_seconds is not None
                    else self.base_backoff_seconds * (2**attempt) + random.uniform(0.0, 0.25)
                )
                logger.warning(
                    "Transient error from %s (%s); sleeping %.2fs", source.source_id, exc, delay
                )
                self._sleep(delay)
            except Exception as exc:
                last_exc = exc
                break

        if last_exc is not None:
            self._record_dead_letter(source.source_id, str(last_exc))
            return CollectionRunRecord(
                source_id=source.source_id,
                started_at=started_at,
                finished_at=datetime.now(UTC),
                status="failed",
                records_fetched=0,
                records_written=0,
                duplicates_skipped=0,
                failures_count=1,
                notes=str(last_exc),
            )

        if df.empty:
            return CollectionRunRecord(
                source_id=source.source_id,
                started_at=started_at,
                finished_at=datetime.now(UTC),
                status="empty",
                records_fetched=0,
                records_written=0,
                duplicates_skipped=0,
                failures_count=0,
                notes="Source returned zero observations.",
            )

        _, written, skipped = self.store.append_deduplicated_observations(
            df,
            name=snapshot_name,
            dedup_subset=["source_id", "road_segment_id", "observed_at"],
        )
        return CollectionRunRecord(
            source_id=source.source_id,
            started_at=started_at,
            finished_at=datetime.now(UTC),
            status="success",
            records_fetched=len(df),
            records_written=written,
            duplicates_skipped=skipped,
            failures_count=0,
        )


def summarize_runs(runs: list[CollectionRunRecord]) -> dict[str, Any]:
    """Summarize multiple collection runs into a serializable dictionary."""
    return {
        "total_runs": len(runs),
        "runs": [run.model_dump(mode="json") for run in runs],
    }
