"""Per-student rate limits on tutor messages (SPEC.md section 9.2, step 1).

Fixed windows, a minute and a day, counted in the API process. The desktop app runs one API
process, so the count is exact (ADR-0036).
"""

import threading
import time
from collections import defaultdict
from dataclasses import dataclass, field
from typing import Protocol

WINDOWS = (("minute", 60), ("day", 86_400))


class Limiter(Protocol):
    def allow(self, key: str) -> bool: ...


@dataclass
class MemoryLimiter:
    per_minute: int
    per_day: int
    counts: dict[str, int] = field(default_factory=lambda: defaultdict(int))
    lock: threading.Lock = field(default_factory=threading.Lock, repr=False, compare=False)

    def allow(self, key: str, now: float | None = None) -> bool:
        # The tutor routes run in a thread pool: one count at a time keeps it exact.
        with self.lock:
            return self._allow(key, now)

    def _allow(self, key: str, now: float | None) -> bool:
        moment = now if now is not None else time.time()
        current = {f"{name}:{int(moment // seconds)}" for name, seconds in WINDOWS}
        # Only the current windows are kept, so memory stays bounded. A bucket ends with its
        # window ("minute:28441"); the key before it may hold colons of its own.
        for stale in [b for b in self.counts if ":".join(b.rsplit(":", 2)[1:]) not in current]:
            del self.counts[stale]
        allowed = True
        for (name, seconds), limit in zip(WINDOWS, (self.per_minute, self.per_day), strict=True):
            bucket = f"{key}:{name}:{int(moment // seconds)}"
            self.counts[bucket] += 1
            allowed = allowed and self.counts[bucket] <= limit
        return allowed
