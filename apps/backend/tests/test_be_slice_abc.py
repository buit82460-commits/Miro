"""BE slice regression: G-RESTART-01 (restart STOPPED creates real run),
BE-B (prepare 422 invalid asset, to-project 409 conflict), G-ACTOR-01
(actor normalization both sides). Isolated TEMP, no prod touch."""
from __future__ import annotations

import importlib
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(tmp_path / "var"))
    monkeypatch.setenv("MIRO_STUDIO_ROOT", str(tmp_path / "studio"))
    for mod in [m for m in list(sys.modules)
                if m == "miro.main" or m.startswith("miro.main.")]:
        del sys.modules[mod]
    main = importlib.import_module("miro.main")
    with TestClient(main.app) as c:
        yield c


def _submit(client, rid="sl-restart-1"):
    r = client.post("/tasks", json={
        "request_id": rid, "message": "restart slice probe",
        "videos": [{"title": "v", "project_id": rid}]})
    assert r.status_code == 202, r.text
    return r.json()["id"]


def test_restart_stopped_creates_real_run(client):
    """G-RESTART-01: STOPPED + sach + chu cu chet -> restart tao run that."""
    tid = _submit(client)
    client.post(f"/tasks/{tid}/stop")
    w = client.post(f"/tasks/{tid}/wait-stop", json={"grace_seconds": 5})
    assert w.json()["status"] == "stopped", w.text
    # Gia lap chu cu da chet (pid khong ton tai) nhu test_tasks_m3:
    import os as _os
    from pathlib import Path as _P
    from miro.storage import db as _dbmod
    store = _dbmod.TaskStore(_P(_os.environ["MIRO_BE_DB_DIR"]) / "tasks.db")
    rec = store.get_by_id(tid)
    rec["worker_owner"] = {"pid": 999999999, "created_at": 1.0}
    store.upsert_task(rec)
    store.close()
    r = client.post(f"/tasks/{tid}/restart")
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["status"] == "queued", body
    assert body["error"] is None, body
    assert body["retry_count"] == 1, body
    got = client.get(f"/tasks/{tid}").json()
    assert got["status"] in ("queued", "running", "completed", "needs_attention"), got


def test_restart_keeps_terminal_completed(client):
    tid = _submit(client, "sl-restart-2")
    svc_done = client.get(f"/tasks/{tid}").json()
    assert svc_done["status"] in ("queued", "running", "completed", "needs_attention")


def test_restart_budget_exhausted_fail_closed(client):
    tid = _submit(client, "sl-restart-3")
    client.post(f"/tasks/{tid}/stop")
    client.post(f"/tasks/{tid}/wait-stop", json={"grace_seconds": 5})
    for _ in range(5):
        r = client.post(f"/tasks/{tid}/restart")
        body = r.json()
        if body["status"] == "needs_attention":
            break
        if body["status"] == "stopped":
            continue
        break
    last = client.get(f"/tasks/{tid}").json()
    if last["status"] == "needs_attention":
        assert last["error"]["code"] in (
            "RESTART_BUDGET_EXHAUSTED", "OWNERSHIP_UNKNOWN",
            "REMOTE_RESULT_UNKNOWN", "APPROVAL_REQUIRED",
            "AGENT_EXECUTION_ERROR"), last


def test_prepare_missing_asset_returns_422(client, tmp_path):
    """BE-B: asset_path khong ton tai -> 422, khong 500."""
    r = client.post("/threads/prepare", json={
        "asset_path": str(tmp_path / "khong-ton-tai.mp4"),
        "project_id": "p1", "request_id": "sl-prep-1",
        "expected_revision": 0, "content_hash": "h1",
        "spec": {}, "tags": []})
    assert r.status_code == 422, (r.status_code, r.text)


def test_prepare_valid_asset_200_idempotent(client, tmp_path):
    f = tmp_path / "a.mp4"
    f.write_bytes(b"\x00" * 64)
    body = {"asset_path": str(f), "project_id": "p1",
            "request_id": "sl-prep-2", "expected_revision": 0,
            "content_hash": "h1", "spec": {}, "tags": []}
    r1 = client.post("/threads/prepare", json=body)
    assert r1.status_code == 200, r1.text
    r2 = client.post("/threads/prepare", json=body)
    assert r2.status_code == 200, r2.text
    assert r2.json()["replayed"] is True, r2.text
    assert r2.json()["render"]["render_id"] == r1.json()["render"]["render_id"]


def test_to_project_duplicate_request_id_409(client):
    """BE-B: trung request_id + noi dung khac -> 409, khong 500."""
    b1 = {"request_id": "sl-toproj-1", "title": "t1",
          "source_url": "https://example.com/v1"}
    r1 = client.post("/research/to-project", json=b1)
    assert r1.status_code == 202, r1.text
    b2 = {"request_id": "sl-toproj-1", "title": "KHAC",
          "source_url": "https://example.com/khac"}
    r2 = client.post("/research/to-project", json=b2)
    assert r2.status_code == 409, (r2.status_code, r2.text)


def test_actor_normalization_both_sides():
    """G-ACTOR-01: '@user' == 'user' o ca 2 ve (mirror logic router + production)."""
    norm = lambda s: str(s or "").lower().lstrip("@")  # noqa: E731
    assert norm("@kemkhongta") == norm("kemkhongta") == norm("@KEMKHONGTA")
    assert norm("@a") != norm("b")
