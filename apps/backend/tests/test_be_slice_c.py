"""BE-C slice regression: actor identity, dry-run, idempotent publish,
read-only reconcile. No live post (allow_post defaults False)."""
from __future__ import annotations

import importlib
import sys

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


def _pub(pid="slc-1", owner="kemkhongta"):
    return {"publication_id": pid, "attempt_id": "a1", "render_id": "r1",
            "owner": owner, "text": "hello slice C", "shortcode": "abc12345",
            "approval": {}}


def test_publish_dry_run_no_fake_post(client):
    r = client.post("/threads/publish", json=_pub())
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["replayed"] is False
    assert body["posted_fake"] == [], body


def test_publish_idempotent_replay(client):
    r1 = client.post("/threads/publish", json=_pub("slc-2"))
    r2 = client.post("/threads/publish", json=_pub("slc-2"))
    assert r1.status_code == 201 and r2.status_code == 201
    assert r2.json()["replayed"] is True


def test_publish_owner_with_at_sign_matches(client):
    """G-ACTOR-01: '@kemkhongta' == 'kemkhongta' o ca 2 ve — khong mismatch oan."""
    r = client.post("/threads/publish", json=_pub("slc-3", "@kemkhongta"))
    assert r.status_code == 201, r.text
    assert r.json()["posted_fake"] == []


def test_reconcile_read_only_no_replay(client):
    r = client.post("/threads/reconcile", json={
        "owner": "kemkhongta", "text": "hello slice C",
        "shortcode": "abc12345"})
    assert r.status_code == 200, r.text
    assert r.json()["reconciled"] is False


def test_history_unknown_ids_honest_empty(client):
    r = client.get("/threads/history",
                   params={"publication_id": "nope", "render_id": "nope"})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["assets"] == [] and body["queue"] == [], body
