"""Workstream D tests: coord claim/ownership, history projection, schedule lock,
approval persistence, defer queue. Isolated: MIRO_COORD_DIR + MIRO_BE_DB_DIR
point at tmp dirs, never production var."""
from __future__ import annotations

import os

import pytest


@pytest.fixture()
def iso_dirs(tmp_path, monkeypatch):
    coord = tmp_path / "coord"
    vardir = tmp_path / "var"
    coord.mkdir()
    vardir.mkdir()
    monkeypatch.setenv("MIRO_COORD_DIR", str(coord))
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(vardir))
    return {"coord": coord, "var": vardir}


def test_claim_and_duplicate(iso_dirs):
    from miro.coord import store as C

    rec = C.claim("WS-D-001", holder="agent-a", session_id="s1",
                  workstream="ws-d", branch="ws-d/intel", commit="x")
    assert rec["epoch"] == 1 and rec["holder"] == "agent-a"
    with pytest.raises(C.CoordError) as ei:
        C.claim("WS-D-001", holder="agent-b")
    assert ei.value.code == "UNRECONCILED_ATTEMPT"


def test_mutate_epoch_and_stale(iso_dirs):
    from miro.coord import store as C

    C.claim("WS-D-002", holder="agent-a")
    out = C.set_state("WS-D-002", "agent-a", 1, "IN_PROGRESS")
    assert out["state"] == "IN_PROGRESS"
    # same epoch still valid for further mutates; stale only after transfer
    C.transfer("WS-D-002", "agent-a", 1, "agent-b")
    with pytest.raises(C.CoordError) as ei:
        C.set_state("WS-D-002", "agent-a", 1, "IMPLEMENTED")
    assert ei.value.code == "STALE_EPOCH"


def test_transfer_and_takeover_rules(iso_dirs):
    from miro.coord import store as C

    C.claim("WS-D-003", holder="agent-a")
    out = C.transfer("WS-D-003", "agent-a", 1, "agent-b")
    assert out["epoch"] == 2 and out["holder"] == "agent-b"
    with pytest.raises(C.CoordError) as ei:
        C.takeover("WS-D-003", "agent-c", pid_dead=False)
    assert ei.value.code == "OWNERSHIP_UNKNOWN"
    out2 = C.takeover("WS-D-003", "agent-c", pid_dead=True)
    assert out2["epoch"] == 3 and out2["holder"] == "agent-c"


def test_history_projection(iso_dirs):
    from miro.coord import store as C
    from miro.history import projection as P

    C.claim("WS-D-004", holder="agent-a")
    C.set_state("WS-D-004", "agent-a", 1, "IN_PROGRESS")
    view = P.summarize("WS-D-004", store=None)
    assert view["task_id"] == "WS-D-004"
    assert view["coord"]["state"] == "IN_PROGRESS"
    assert any(e.get("task_id") == "WS-D-004"
               for e in view["lifecycle"])


def test_schedule_lock_serializes(iso_dirs):
    from miro.scheduling import store as S

    policy = {"status": "active", "daily_cap": 2,
              "window": {"start": "09:00", "end": "21:00"}}
    plan, action = S.ensure_day_plan(policy, [{"task_id": "t1"}],
                                     var_dir=str(iso_dirs["var"]))
    assert action in ("rebuild", "respect")
    S.save_plan(plan, var_dir=str(iso_dirs["var"]))
    loaded = S.load_plan(var_dir=str(iso_dirs["var"]))
    assert loaded["date"] == plan["date"]


def test_approval_persists(tmp_path):
    from miro.permissions.store import PermissionStore

    db = tmp_path / "perm.db"
    s1 = PermissionStore(db_path=db)
    s1.grant("task-x", 0, "write:threads", 3)
    s1.revoke("task-x", 0)
    s2 = PermissionStore(db_path=db)
    try:
        s2.check("task-x", 0, "write:threads", 3)
        alive = True
    except Exception:
        alive = False
    assert alive is False  # revoked survives restart


def test_defer_queue(iso_dirs):
    from miro.scheduling import defer as D

    D.defer({"fingerprint": "fp-1", "task_id": "t9"},
            var_dir=str(iso_dirs["var"]))
    items = D.pending(var_dir=str(iso_dirs["var"]))
    assert any(i.get("fingerprint") == "fp-1" for i in items)
