"""Runtime latency and peak Python memory profiler."""

import time
import tracemalloc
from collections.abc import Callable
from dataclasses import dataclass
from typing import TypeVar

import numpy as np

T = TypeVar("T")


@dataclass(frozen=True)
class ProfileResult:
    """Measured wall-clock duration and peak Python memory delta."""

    duration_seconds: float
    peak_memory_mb: float


def profile_call(fn: Callable[[], T]) -> tuple[T, ProfileResult]:
    """Execute `fn` while measuring wall time and peak traced memory in MB."""
    tracemalloc.start()
    t0 = time.perf_counter()
    try:
        out = fn()
        _, peak_bytes = tracemalloc.get_traced_memory()
    finally:
        elapsed = time.perf_counter() - t0
        tracemalloc.stop()
    return out, ProfileResult(
        duration_seconds=elapsed, peak_memory_mb=peak_bytes / (1024.0 * 1024.0)
    )


def summarize_latencies_ms(latencies_seconds: list[float]) -> dict[str, float]:
    """Return median and p95 latencies in milliseconds."""
    if not latencies_seconds:
        return {"median_ms": 0.0, "p95_ms": 0.0}
    arr = np.asarray(latencies_seconds, dtype=float) * 1000.0
    return {
        "median_ms": float(np.median(arr)),
        "p95_ms": float(np.percentile(arr, 95)),
    }
