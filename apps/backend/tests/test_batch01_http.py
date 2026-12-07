"""Batch01 BE-M3: HTTP contract conversations + settings tren app that.

Dung TestClient voi MIRO_BE_DB_DIR rieng (khong cham C:/Miro/var).
FakeProvider inject qua app.state.llm_provider (sync test path).
"""
from __future__ import annotations

import os

os.environ["MIRO_BE_DB_DIR"] = "C:/Temp/batch01-be-http"

import shutil

from fastapi.testclient import TestClient

from miro.llm.fake import FakeProvider


def _client(tmp_path, monkeypatch):
    d = tmp_path / "bedb"
    if d.exists():
        shutil.rmtree(d)
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(d))
    import miro.main as main
    import importlib
    importlib.reload(main)
    main.app.state.llm_provider = FakeProvider(replies=["Xin chao, Miro day."])
    return TestClient(main.app)


def test_http_conversation_flow(tmp_path, monkeypatch):
    c = _client(tmp_path, monkeypatch)
    r = c.post("/conversations", json={"title": "t1"})
    assert r.status_code == 200, r.text
    conv_id = r.json()["id"]
    r = c.get("/conversations")
    assert r.status_code == 200 and any(x["id"] == conv_id for x in r.json())
    r = c.post(f"/conversations/{conv_id}/messages", json={"message": "hello"})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["accepted"] is True
    turn_id = body["turn_id"]
    r = c.get(f"/conversations/{conv_id}/turns/{turn_id}")
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "done"
    r = c.get(f"/conversations/{conv_id}")
    assert r.status_code == 200
    roles = [m["role"] for m in r.json()["messages"]]
    assert "user" in roles and "assistant" in roles
    r = c.get(f"/conversations/{conv_id}/turns/{turn_id}/stream")
    assert r.status_code == 200
    assert "turn.completed" in r.text


def test_http_404_and_validation(tmp_path, monkeypatch):
    c = _client(tmp_path, monkeypatch)
    r = c.get("/conversations/conv-nope")
    assert r.status_code == 404
    assert r.json()["detail"]["code"] == "CONVERSATION_NOT_FOUND"
    r = c.post("/conversations/conv-nope/messages", json={"message": "hi"})
    assert r.status_code == 404
    conv = c.post("/conversations", json={}).json()["id"]
    r = c.post(f"/conversations/{conv}/messages", json={"message": "  "})
    assert r.status_code == 400


def test_http_settings_provider_honesty(tmp_path, monkeypatch):
    c = _client(tmp_path, monkeypatch)
    r = c.get("/settings/ai-provider")
    assert r.status_code == 200
    assert r.json()["has_key"] is False
    r = c.put("/settings/ai-provider", json={"provider": "nope"})
    assert r.status_code == 400
    r = c.put("/settings/ai-provider",
              json={"provider": "custom", "baseURL": "https://llm.local/v1",
                    "model": "m", "key": "k-secret"})
    assert r.status_code == 200, r.text
    assert "k-secret" not in r.text
    # capabilities that khi chua co key that: fake inject khong anh huong settings
    r = c.get("/settings/ai-provider/capabilities")
    assert r.status_code == 200


def test_http_approve_uses_shared_store(tmp_path, monkeypatch):
    """Approval tren shared boundary: grant qua conversation endpoint di vao
    cung PermissionStore cua TaskService (finding 1)."""
    c = _client(tmp_path, monkeypatch)
    conv_id = c.post("/conversations", json={}).json()["id"]
    r = c.post(f"/conversations/{conv_id}/approve",
               json={"scope": "library", "revision": 1})
    assert r.status_code == 200, r.text
    assert r.json()["scope"] == "library"
    r = c.post(f"/conversations/conv-nope/approve",
               json={"scope": "library", "revision": 1})
    assert r.status_code == 404
    r = c.post(f"/conversations/{conv_id}/revoke", json={})
    assert r.status_code == 200 and r.json()["revoked"] is True


def test_http_approve_rejects_foreign_scope(tmp_path, monkeypatch):
    """Thắt chặt: conversation namespace KHONG duoc grant scope 'edit' hay
    'workflow' (thuoc Task Runtime / Workflow). FE chi duoc cap 'library'."""
    c = _client(tmp_path, monkeypatch)
    conv_id = c.post("/conversations", json={}).json()["id"]
    for bad in ("edit", "workflow", "admin"):
        r = c.post(f"/conversations/{conv_id}/approve",
                   json={"scope": bad, "revision": 1})
        assert r.status_code == 403, (bad, r.text)
        assert r.json()["detail"]["code"] == "SCOPE_FORBIDDEN"
    r = c.post(f"/conversations/{conv_id}/approve",
               json={"scope": "library", "revision": 0})
    assert r.status_code == 400
    assert r.json()["detail"]["code"] == "INVALID_REVISION"
