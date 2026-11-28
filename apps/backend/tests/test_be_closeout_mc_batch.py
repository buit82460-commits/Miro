"""BE closeout batch: MC-04 / MC-12 / MC-15 / MD-06.

Isolated: MIRO_BE_DB_DIR + tmp var dirs only, no production touch.
Run: python -m pytest tests/test_be_closeout_mc_batch.py -q
"""
import json
import logging
import sys
import threading
import time
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))


# ---------- MC-04: migrate exception -> logger.exception + fail-closed ----------

def test_mc04_migrate_failure_logs_and_fail_closed(tmp_path, monkeypatch, caplog):
    import miro.main as _main
    import miro.storage.registry as _reg

    var = tmp_path / "var"
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(var))

    def _boom(_v):
        raise RuntimeError("simulated migrate failure")

    monkeypatch.setattr(_reg, "maybe_migrate_legacy_stores", _boom)
    saved = {}
    for key in ("threads_migration", "threads_services", "threads_base",
                "threads_attempts", "threads_publisher", "threads_audit",
                "threads_browser"):
        saved[key] = getattr(_main.app.state, key, None)
    # Close nothing yet: new services are created inside; old ones restored.
    try:
        with caplog.at_level(logging.ERROR, logger="miro.main"):
            _main._init_threads_state()
        assert _main.app.state.threads_migration.get("error") is True, \
            _main.app.state.threads_migration
        errors = [r for r in caplog.records
                  if r.levelno >= logging.ERROR and "threads_migration" in r.getMessage()]
        assert errors, "expected logger.exception record for migrate failure"
    finally:
        for key, val in saved.items():
            setattr(_main.app.state, key, val)


# ---------- MC-12: publisher touch_* var_dir plumbing + isolation ----------

def _intent(owner="acc"):
    from miro.publishing.publisher import Intent
    return Intent(intent_id="k1", shortcode="k1", owner=owner,
                 tag="#dub000011", text="hello #dub000011")


def test_mc12_two_var_dirs_do_not_leak(tmp_path):
    from miro.scheduling.store import ensure_day_plan, load_plan, touch_verified

    var_a, var_b = tmp_path / "a", tmp_path / "b"
    policy = {"account": "acc", "status": "active"}
    items = [{"task_id": "k1", "shortcode": "k1", "eligible": True}]
    plan_a, _ = ensure_day_plan(policy, items, var_dir=var_a, date_str="2026-11-22")
    plan_b, _ = ensure_day_plan(policy, items, var_dir=var_b, date_str="2026-11-22")
    touch_verified(plan_a, "k1", var_dir=var_a)
    got_a = load_plan(var_a)
    got_b = load_plan(var_b)
    assert got_a["slots"][0]["state"] == "verified"
    assert got_b["slots"][0]["state"] == "pending", got_b
    assert (var_a / "threads-day-plan.json").exists()
    assert (var_b / "threads-day-plan.json").exists()


def test_mc12_publisher_threads_var_dir(tmp_path, monkeypatch):
    """Publisher(var_dir=A) persists day-plan to A even when env points to B.

    Drives reconcile(): publish (unverifiable receipt -> UNKNOWN journal),
    then read_receipt returns a verified receipt -> reconcile promotes and
    touches verified through the patched call site.
    """
    from miro.publishing.publisher import Publisher

    var_a, var_b = tmp_path / "a", tmp_path / "b"
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(var_b))
    base = tmp_path / "batch"
    attempts = tmp_path / "attempts"
    pub = Publisher(base, attempts_dir=attempts, var_dir=var_a)

    class _PostingBrowser:
        def verify_actor(self, owner):
            return True

        def post_once(self, intent):
            # tag mismatch -> verify_receipt None -> UNKNOWN journal
            return {"owner": intent.owner,
                    "url": f"https://www.threads.com/@{intent.owner}/post/P1",
                    "post_id": "P1", "tag": "#other", "has_video": True}

        def read_receipt(self, intent):
            return {"owner": intent.owner,
                    "url": f"https://www.threads.com/@{intent.owner}/post/P1",
                    "post_id": "P1", "tag": intent.tag, "has_video": True}

    from miro.scheduling.store import ensure_day_plan
    plan, _ = ensure_day_plan({"account": "acc", "status": "active"},
                              [{"task_id": "k1", "shortcode": "k1", "eligible": True}],
                              var_dir=var_a, date_str="2026-11-22")
    pub.day_plan = plan
    out = pub.publish(_intent(), _PostingBrowser())
    assert out.get("receipt") == "UNCONFIRMED_NO_REPLAY", out
    rec = pub.reconcile(_intent(), _PostingBrowser())
    assert rec.get("reconciled") is True, rec
    persisted = json.loads((var_a / "threads-day-plan.json").read_text(encoding="utf-8-sig"))
    assert persisted["slots"][0]["state"] == "verified", persisted
    assert not (var_b / "threads-day-plan.json").exists(), \
        "must not leak into env var dir"


# ---------- MC-15a: lease malformed -> LeaseLost, never KeyError ----------

def test_mc15_lease_malformed_fail_closed(tmp_path):
    from miro.browser.errors import LeaseLost
    from miro.browser.lease_store import LeaseStore

    store = LeaseStore(tmp_path / "leases.sqlite")
    for bad in ({}, {"resource": "r"}, {"fence": 1},
                {"resource": "", "fence": 1}, None, "nope"):
        with pytest.raises(LeaseLost):
            store.validate(bad)
        with pytest.raises(LeaseLost):
            store.release(bad)


def test_mc15_lease_happy_path_unchanged(tmp_path):
    from miro.browser.lease_store import LeaseStore

    store = LeaseStore(tmp_path / "leases.sqlite")
    lease = store.acquire("tab:i:t", "w1", ttl=300)
    store.validate(lease)
    store.renew(lease, ttl=300)
    store.release(lease)


# ---------- MC-15b: DispatchLock bounded wait + POSIX lock that holds ----------

def test_mc15_dispatch_lock_bounded_busy(tmp_path):
    from miro.desktop.dispatch import DispatchLock

    path = tmp_path / "d.lock"
    with DispatchLock(path):
        t0 = time.time()
        with pytest.raises(TimeoutError):
            with DispatchLock(path, timeout=0.5):
                pass
        assert time.time() - t0 < 10, "wait must be bounded, never infinite"


def test_mc15_dispatch_lock_release_reacquire(tmp_path):
    from miro.desktop.dispatch import DispatchLock

    path = tmp_path / "r.lock"
    with DispatchLock(path):
        pass
    with DispatchLock(path, timeout=2):
        pass


# ---------- MC-15c: auto-RECOVER refreshes stale worker_owner ----------

def test_mc15_recover_refreshes_worker_owner(tmp_path):
    import os

    from miro.storage.db import TaskStore
    from miro.tasks.models import TaskSubmitRequest
    from miro.tasks.service import FakeRemote, TaskService

    svc = TaskService(TaskStore(tmp_path / "tasks.db"), None, FakeRemote())
    rec = svc.submit(TaskSubmitRequest.model_validate(
        {"request_id": "req-1", "message": "m",
         "videos": [{"project_id": "p", "title": "v"}]}))
    rec["status"] = "running"
    rec["worker_owner"] = {"pid": 999999999, "created_at": 1.0}  # dead
    svc.store.upsert_task(rec)
    out = svc.restart(rec["id"])
    assert out["status"] == "queued"
    assert out["worker_owner"]["pid"] == os.getpid(), out["worker_owner"]
    assert out["worker_owner"] != {"pid": 999999999, "created_at": 1.0}


# ---------- MD-06: single-instance ownership (opt-in, additive) ----------

def test_md06_default_off_no_lock(tmp_path, monkeypatch):
    from miro.runtime import ownership as _own

    monkeypatch.delenv("MIRO_BE_SINGLE_INSTANCE", raising=False)
    st = _own.enforce_single_instance(tmp_path / "var")
    assert st["enforced"] is False
    assert not (tmp_path / "var" / "be-instance.lock").exists()


def test_md06_opt_in_second_holder_busy_then_release(tmp_path, monkeypatch):
    from miro.runtime import ownership as _own

    monkeypatch.setenv("MIRO_BE_SINGLE_INSTANCE", "1")
    var = tmp_path / "var"
    first = _own.enforce_single_instance(var, timeout=2)
    assert first["enforced"] is True and first["held"] is True
    with pytest.raises(TimeoutError):
        _own.enforce_single_instance(var, timeout=0.5)
    first["guard"].release()
    second = _own.enforce_single_instance(var, timeout=2)
    assert second["held"] is True
    second["guard"].release()


def test_md06_distinct_var_dirs_independent(tmp_path, monkeypatch):
    from miro.runtime import ownership as _own

    monkeypatch.setenv("MIRO_BE_SINGLE_INSTANCE", "1")
    a = _own.enforce_single_instance(tmp_path / "a", timeout=2)
    b = _own.enforce_single_instance(tmp_path / "b", timeout=2)
    assert a["held"] and b["held"]
    a["guard"].release()
    b["guard"].release()


def test_md06_threaded_second_holder_times_out(tmp_path, monkeypatch):
    from miro.runtime import ownership as _own

    monkeypatch.setenv("MIRO_BE_SINGLE_INSTANCE", "1")
    var = tmp_path / "var"
    first = _own.enforce_single_instance(var, timeout=5)
    errors = []

    def contender():
        try:
            _own.enforce_single_instance(var, timeout=0.5)
        except TimeoutError as exc:
            errors.append(exc)

    t = threading.Thread(target=contender)
    t0 = time.time()
    t.start()
    t.join(timeout=15)
    assert not t.is_alive(), "contender must not block forever"
    assert time.time() - t0 < 10
    assert errors, "second holder must get DISPATCH_LOCK_BUSY"
    first["guard"].release()
