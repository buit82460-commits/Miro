"""Single-instance local-first ownership (MD-06, opt-in).

Authority boundary: single-process assumption is TODAY enforced only by
deployment (one launcher, one var dir) — NOT by code. F-RVW-10 stays OPEN:
two BE processes sharing one var dir silently last-writer-wins day-plan
(and journal) state.

This module is the additive enforcement primitive. It is OFF by default:
`enforce_single_instance()` only acquires when `MIRO_BE_SINGLE_INSTANCE=1`.
Default boot path is byte-identical to before (records {"enforced": False}).

Opt-in behaviour (env = 1):
- startup ownership check: acquire <var>/be-instance.lock via DispatchLock
  (bounded wait, default 5s) and HOLD it for process lifetime;
- lock held by another live BE -> TimeoutError DISPATCH_LOCK_BUSY surfaces
  at startup (fail-closed: second instance does not boot into split-brain);
- stale lock from a dead process releases automatically (OS file lock),
  so no manual cleanup and no crash-loop.

NOT a distributed scheduler: no leader election, no fencing across hosts,
no shared-nothing coordination. Cross-host sharing one var dir is still
unsupported (network FS lock semantics undefined).
"""
from __future__ import annotations

import os
from pathlib import Path

LOCK_NAME = "be-instance.lock"
DEFAULT_TIMEOUT_S = 5.0


def var_dir() -> Path:
    return Path(os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))


def lock_path(var: str | Path | None = None) -> Path:
    return Path(var) if var else var_dir()


def enabled() -> bool:
    """Opt-in flag only. Anything other than exactly "1" means OFF."""
    return os.environ.get("MIRO_BE_SINGLE_INSTANCE", "") == "1"


class InstanceOwnership:
    """Holds the instance lock for process lifetime. Use as context manager
    or acquire()/release() pair (release is idempotent; also runs at GC)."""

    def __init__(self, var: str | Path | None = None,
                 timeout: float = DEFAULT_TIMEOUT_S):
        from miro.desktop.dispatch import DispatchLock

        self.var = lock_path(var)
        self.timeout = timeout
        self._guard = DispatchLock(self.var / LOCK_NAME, timeout=timeout)
        self.held = False

    def acquire(self) -> "InstanceOwnership":
        self._guard.__enter__()
        self.held = True
        return self

    def release(self) -> None:
        if self.held:
            try:
                self._guard.__exit__(None, None, None)
            finally:
                self.held = False

    def __enter__(self) -> "InstanceOwnership":
        return self.acquire()

    def __exit__(self, *exc) -> None:
        self.release()

    def __del__(self):  # best-effort; lifespan close is the real path
        try:
            self.release()
        except Exception:
            pass


def enforce_single_instance(var: str | Path | None = None,
                            timeout: float = DEFAULT_TIMEOUT_S) -> dict:
    """Startup ownership check. Returns a status dict for app.state.

    - env != 1 -> {"enforced": False, ...} (no lock taken, boot unchanged).
    - env == 1 -> acquire + hold; caller keeps the returned "guard" alive
      for process lifetime (miro.main lifespan stores it on app.state).
      Raises TimeoutError("DISPATCH_LOCK_BUSY") when another live BE holds it.
    """
    target = lock_path(var)
    if not enabled():
        return {"enforced": False, "var": str(target),
                "note": "single-instance enforcement OFF (default); "
                        "two BE on one var dir still split-brain (F-RVW-10 OPEN)"}
    guard = InstanceOwnership(target, timeout=timeout).acquire()
    return {"enforced": True, "held": True, "var": str(target),
            "lock": LOCK_NAME, "guard": guard}
