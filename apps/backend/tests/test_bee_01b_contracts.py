"""BE-E/01B GREEN: contract tests (additive envelope + registry sync).

- Envelope: every HTTP error keeps legacy ``detail`` AND carries
  ``{"ok": False, "error": {"code", "message"}}``.
- Registry: contracts/{threads,tasks,studio,publisher,render}.json all parse
  and every x-http path+method exists on the live app routes.
- C1/C8 probes: /library + /history stay 404 (fail-closed, no fixture EP);
  unknown task id keeps TASK_NOT_FOUND code with envelope.
"""
from __future__ import annotations

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from miro.main import app

client = TestClient(app, raise_server_exceptions=False)
REPO = Path(__file__).resolve().parents[3]


def _routes() -> set[tuple[str, str]]:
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


def test_envelope_http_exception_additive():
    r = client.get("/publications/does-not-exist")
    assert r.status_code == 404
    body = r.json()
    assert body["detail"] == "not found"  # legacy untouched
    assert body["ok"] is False
    assert body["error"]["code"]
    assert body["error"]["message"]


def test_envelope_tasks_not_found_additive():
    r = client.get("/tasks/does-not-exist")
    assert r.status_code == 404
    body = r.json()
    assert body["detail"] == {"code": "TASK_NOT_FOUND",
                              "message": "Task not found."}
    assert body["ok"] is False
    assert body["error"] == {"code": "TASK_NOT_FOUND",
                             "message": "Task not found."}


def test_c1_library_history_stay_404():
    assert client.get("/library").status_code == 404
    assert client.get("/history").status_code == 404


def test_c2_publish_response_carries_remote_id():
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


def test_c10_events_pagination_additive():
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


def test_run_message_tab_invalid_shape_kept():
    r = client.post("/tasks/run-message", json={"message": "hi"})
    assert r.status_code == 400
    assert r.json() == {"ok": False, "error": "TAB_INVALID"}


@pytest.mark.parametrize("name", ["threads", "tasks", "studio",
                                   "publisher", "render"])
def test_registry_file_parses_and_routes_exist(name):
    doc = json.loads((REPO / "contracts" / f"{name}.json").read_text(
        encoding="utf-8"))
    live = {(_m, _norm(_p)) for _m, _p in _routes()}
    ops = (doc.get("x-http", {}).get("operations")
           or ([{"method": v.get("method", "POST"),
                 "path": v.get("path", "")}
                for v in [doc.get("x-http", {})]]))
    assert ops, f"{name}.json has no operations"
    for op in ops:
        path = op["path"].split("?")[0]
        assert (op["method"], _norm(path)) in live, \
            f"{name}.json {op['method']} {path} not mounted"
