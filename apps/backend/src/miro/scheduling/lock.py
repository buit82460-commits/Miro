"""Single-writer lock for day-plan (closes P1 dual-writer race).

Boot-load + ensure/patch previously raced (last-writer-wins). Every
mutate path in scheduling.store must hold this lock.
"""
from __future__ import annotations

import time
from pathlib import Path

from miro.desktop.dispatch import DispatchLock


def plan_lock(var_dir) -> DispatchLock:
    return DispatchLock(Path(str(var_dir)) / "day-plan.lock")


def with_plan_lock(var_dir, fn, *args, **kwargs):
    deadline = time.time() + 60
    while True:
        try:
            with plan_lock(var_dir):
                return fn(*args, **kwargs)
        except TimeoutError:
            if time.time() > deadline:
                raise TimeoutError("DAYPLAN_LOCK_BUSY")
            time.sleep(0.05)
