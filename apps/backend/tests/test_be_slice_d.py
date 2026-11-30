"""BE-D slice regression: empty -> create -> reload -> timeline -> undo/redo.

Isolated TEMP studio root; real Pipeline on disk, no network.
"""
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


def test_empty_project_404_then_create_reload(client):
    r = client.get("/studio/project/nope-slice-d")
    assert r.status_code == 404, r.text
    c = client.post("/studio/project", json={
        "title": "Slice D Empty", "request_id": "sded-cp1"})
    assert c.status_code == 201, c.text
    vid = c.json()["video_id"]
    assert vid.startswith("project-"), c.text
    p = client.get(f"/studio/project/{vid}")
    assert p.status_code == 200, p.text
    assert p.json()["video_id"] == vid


def test_create_idempotent_same_request_id(client):
    body = {"title": "Same Title", "request_id": "sded-cp2"}
    c1 = client.post("/studio/project", json=body)
    c2 = client.post("/studio/project", json=body)
    assert c1.status_code == 201 and c2.status_code == 201
    assert c2.json()["video_id"] == c1.json()["video_id"]
    assert c2.json()["idempotent_replay"] is True


def test_timeline_op_undo_redo_on_empty_project(client):
    c = client.post("/studio/project", json={
        "title": "TL", "request_id": "sded-cp3"})
    vid = c.json()["video_id"]
    o = client.post("/studio/timeline/op", json={
        "video_id": vid, "request_id": "sded-op1",
        "op": {"type": "add_track", "name": "V1"}})
    assert o.status_code == 200, o.text
    assert len(o.json()["timeline"]["tracks"]) == 1
    u = client.post("/studio/timeline/undo", json={
        "video_id": vid, "request_id": "sded-u1"})
    assert u.status_code == 200, u.text
    assert len(u.json()["timeline"]["tracks"]) == 0
    r = client.post("/studio/timeline/redo", json={
        "video_id": vid, "request_id": "sded-r1"})
    assert r.status_code == 200, r.text
    assert len(r.json()["timeline"]["tracks"]) == 1


def test_revision_guard_conflict(client):
    c = client.post("/studio/project", json={
        "title": "REV", "request_id": "sded-cp4"})
    vid = c.json()["video_id"]
    bad = client.post("/studio/timeline/op", json={
        "video_id": vid, "request_id": "sded-op9",
        "op": {"type": "add_track", "name": "X"},
        "expected_revision": 999})
    assert bad.status_code in (409, 422), bad.text
