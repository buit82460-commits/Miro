"""MC-18: two-process contention on the real Windows lock path (TEMP only).

Scope actually protected: single-writer dispatch ownership via
msvcrt LK_NBLCK on dispatch.lock (60s bounded wait, stale epoch denied,
no silent update-loss). This does NOT claim multi-process dispatch —
only serialized single-writer enforcement + ownership gate.

Offline, no network, no production state: lock file lives under tmp_path.
"""
from __future__ import annotations

import multiprocessing as mp
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))


def _holder(lock_path: str, hold_s: float, q):
    from miro.desktop.dispatch import DispatchLock
    try:
        with DispatchLock(lock_path):
            q.put("acquired")
            time.sleep(hold_s)
            q.put("released")
    except Exception as exc:  # noqa: BLE001
        q.put(f"error: {exc}")


def test_mc18_second_process_blocks_until_release(tmp_path):
    from miro.desktop.dispatch import DispatchLock
    lock_path = str(tmp_path / "dispatch.lock")
    ctx = mp.get_context("spawn")
    q = ctx.Queue()
    p = ctx.Process(target=_holder, args=(lock_path, 1.2, q))
    p.start()
    try:
        assert q.get(timeout=15) == "acquired"
        t0 = time.monotonic()
        with DispatchLock(lock_path):
            waited = time.monotonic() - t0
        assert waited >= 0.8, f"second process did not block (waited {waited:.2f}s)"
        assert q.get(timeout=15) == "released"
    finally:
        p.join(timeout=20)
        assert p.exitcode == 0


def test_mc18_stale_epoch_denied_under_lock(tmp_path):
    from miro.desktop import dispatch as dispatch_fn
    from miro.desktop.gate import init_job, transfer_job
    import sys as _sys
    _mod = _sys.modules.get("miro.desktop.dispatch")
    assert _mod is not None and hasattr(_mod, "DispatchLock")
    base = tmp_path / "base"
    init_job(base, "job-1", holder="w1")  # epoch 1
    ok_stale, detail = dispatch_fn(base, "job-1", "w1", 0,
                                   lambda: {"v": 0})
    assert ok_stale is False and detail["denied"]["reason"] == "STALE_EPOCH"
    ok, res = dispatch_fn(base, "job-1", "w1", 1, lambda: {"v": 1})
    assert ok is True
    transfer_job(base, "job-1", "w2")  # epoch -> 2
    ok_old, detail2 = dispatch_fn(base, "job-1", "w1", 1,
                                  lambda: {"v": 2})
    assert ok_old is False and detail2["denied"]["reason"] == "STALE_EPOCH"
