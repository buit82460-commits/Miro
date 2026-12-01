"""BE-E/01B GREEN: contract tests (additive envelope + registry sync).

- Envelope: every HTTP error keeps legacy ``detail`` AND carries
  ``{"ok": False, "error": {"code", "message"}}``.
- Registry: contracts/{threads,tasks,studio,publisher,render,research,schedule}.json
  all parse and every x-http path+method exists on the live app routes.
- C1/C8 probes: /library + /history stay 404 (fail-closed, no fixture EP);
  unknown task id keeps TASK_NOT_FOUND code with envelope.
- F-RVW-03 (BE-E2): permission denied stays HTTP 409 (legacy); FE reads
  ``error.code`` (APPROVAL_REQUIRED|SCOPE_DENIED|STALE_REVISION|APPROVAL_NOT_FOUND),
  never infers from status. Only TASK_NOT_FOUND is 404.
"""
from __future__ import annotations

import importlib
import json
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

REPO = Path(__file__).resolve().parents[3]


@pytest.fixture()
def client(tmp_path, monkeypatch):
    """Fresh app per test (D-03 isolation): set tmp env BEFORE import,
    purge miro.main so _init_threads_state re-injects router stores,
    serve via `with` so lifespan closes only this test's own DBs."""
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(tmp_path / "var"))
    monkeypatch.setenv("MIRO_COORD_DIR", str(tmp_path / "coord"))
    monkeypatch.setenv("MIRO_STUDIO_ROOT", str(tmp_path / "studio"))
    for mod in [m for m in list(sys.modules)
                if m == "miro.main" or m.startswith("miro.main.")]:
        del sys.modules[mod]
    main = importlib.import_module("miro.main")
    with TestClient(main.app, raise_server_exceptions=False) as c:
        yield c


def _routes(app) -> set[tuple[str, str]]:
    out: set[tuple[str, str]] = set()
    for r in app.routes:
        methods = getattr(r, "methods", None)
        path = getattr(r, "path", "")
        if not methods or not path.startswith("/"):
            continue
        for m in methods:
            if m in ("HEAD", "OPTIONS"):
                continue
            out.add((m, path))
    return out


def _norm(path: str) -> str:
    # /foo/{bar} -> /foo/{} so registry templates match live routes.
    import re

    return re.sub(r"\{[^}]*\}", "{}", path)


def test_envelope_http_exception_additive(client):
    r = client.get("/publications/does-not-exist")
    assert r.status_code == 404
    body = r.json()
    assert body["detail"] == "not found"  # legacy untouched
    assert body["ok"] is False
    assert body["error"]["code"]
    assert body["error"]["message"]


def test_envelope_tasks_not_found_additive(client):
    r = client.get("/tasks/does-not-exist")
    assert r.status_code == 404
    body = r.json()
    assert body["detail"] == {"code": "TASK_NOT_FOUND",
                              "message": "Task not found."}
    assert body["ok"] is False
    assert body["error"] == {"code": "TASK_NOT_FOUND",
                             "message": "Task not found."}


def test_f_rvw03_permission_denied_stays_409_with_readable_code(client):
    # F-RVW-03 (BE-E2, document-only): PermissionError phi-TASK_NOT_FOUND
    # giu nguyen HTTP 409 (legacy). FE moi doc error.code, khong suy tu status.
    # Revoke khi chua co approval -> APPROVAL_NOT_FOUND 409 (can task that truoc).
    rid = "bee2-" + __import__("uuid").uuid4().hex[:8]
    rec = client.post("/tasks", json={
        "request_id": rid, "message": "frvw03 probe",
        "videos": [{"title": "v", "project_id": "bee2-p1"}]}).json()
    tid = rec["id"]
    r = client.post(f"/tasks/{tid}/revoke", params={"item": 99})
    assert r.status_code == 409  # legacy status giu nguyen
    body = r.json()
    assert body["ok"] is False
    assert body["error"]["code"] == "APPROVAL_NOT_FOUND"
    assert body["detail"] == {"code": "APPROVAL_NOT_FOUND",
                              "message": "No approval to revoke."}


def test_c1_library_history_stay_404(client):
    assert client.get("/library").status_code == 404
    # Batch00: Project Intelligence mount GET /history (day view, fail-open
    # read-only). /library van 404. Unknown task id van TASK_NOT_FOUND.
    r = client.get("/history")
    assert r.status_code == 200
    assert "coord_events" in r.json()
    assert client.get("/history/task/does-not-exist").status_code == 404


def test_c2_publish_response_carries_remote_id(client):
    r = client.post("/publications",
                    json={"publication_id": "bee01b",
                          "attempt_id": "t1",
                          "render_id": "rnd_x",
                          "channel": "threads"})
    assert r.status_code == 201
    body = r.json()
    assert "remote_id" in body  # additive, None until reconciled
    # replay same key -> same envelope, still carries remote_id
    r2 = client.post("/publications",
                     json={"publication_id": "bee01b",
                           "attempt_id": "t1",
                           "render_id": "rnd_x",
                           "channel": "threads"})
    assert r2.json()["replayed"] is True
    assert "remote_id" in r2.json()


def test_c10_events_pagination_additive(client):
    rid = "bee01b-" + __import__("uuid").uuid4().hex[:8]
    rec = client.post("/tasks", json={
        "request_id": rid, "message": "poll check",
        "videos": [{"title": "v", "project_id": "bee01b-p1"}]}).json()
    tid = rec["id"]
    full = client.get(f"/tasks/{tid}/events").json()
    assert isinstance(full, list)
    one = client.get(f"/tasks/{tid}/events?limit=1").json()
    assert len(one) <= 1
    if full:
        after = full[0].get("sequence", 0)
        rest = client.get(f"/tasks/{tid}/events?after={after}").json()
        assert all(e.get("sequence", 0) > after for e in rest)


def test_run_message_tab_invalid_shape_kept(client):
    r = client.post("/tasks/run-message", json={"message": "hi"})
    assert r.status_code == 400
    assert r.json() == {"ok": False, "error": "TAB_INVALID"}


@pytest.mark.parametrize("name", ["threads", "tasks", "studio",
                                   "publisher", "render", "research",
                                   "schedule", "library", "platforms",
                                   "projects", "desktop", "connections"])
def test_registry_file_parses_and_routes_exist(name, client):
    doc = json.loads((REPO / "contracts" / f"{name}.json").read_text(
        encoding="utf-8"))
    live = {(_m, _norm(_p)) for _m, _p in _routes(client.app)}
    ops = (doc.get("x-http", {}).get("operations")
           or ([{"method": v.get("method", "POST"),
                 "path": v.get("path", "")}
                for v in [doc.get("x-http", {})]]))
    assert ops, f"{name}.json has no operations"
    for op in ops:
        path = op["path"].split("?")[0]
        assert (op["method"], _norm(path)) in live, \
            f"{name}.json {op['method']} {path} not mounted"
