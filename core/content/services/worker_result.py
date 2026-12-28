"""Outcome tally shared by the background job workers."""
from __future__ import annotations

from dataclasses import dataclass, field


@dataclass
class WorkerResult:
    """Bounded aggregate counts, safe to log without provider data."""

    counts: dict[str, int] = field(default_factory=dict)
    duration_ms: int = 0

    def add(self, status: str) -> None:
        self.counts[status] = self.counts.get(status, 0) + 1
