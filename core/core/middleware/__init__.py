"""Cross-cutting Django middleware for the `core` service.

See .docs/contracts/internal-http.md for the canonical request flow.
"""
from .access_log import AccessLogMiddleware  # noqa: F401
from .perf_timing import PerfTimingMiddleware  # noqa: F401
from .request_id import RequestIdMiddleware  # noqa: F401
