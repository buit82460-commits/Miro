"""BE-A-003 standalone readiness (GREEN, additive): livez/readyz.

TestClient chay qua lifespan that (media sweep best-effort + state init).
MIRO_BE_DB_DIR tro sang tmp_path (co lap, khong ghi production).
"""
from __future__ import annotations

import importlib
import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient


def _fresh_app(monkeypatch, tmp_path):
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(tmp_path))
    monkeypatch.setenv("MIRO_THREADS_BASE", str(tmp_path / "threads" / "batch"))
    monkeypatch.setenv("MIRO_THREADS_ATTEMPTS", str(tmp_path / "threads" / "social-attempts"))
    monkeypatch.setenv("MIRO_STUDIO_ROOT", str(tmp_path / "studio"))
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
    for mod in [m for m in list(sys.modules) if m == "miro.main" or m.startswith("miro.main.")]:
        del sys.modules[mod]
    return importlib.import_module("miro.main")


def test_health_livez_readyz(monkeypatch, tmp_path):
    main = _fresh_app(monkeypatch, tmp_path)
    with TestClient(main.app) as client:
        assert client.get("/health").json() == {"status": "ok"}
        assert client.get("/livez").json() == {"status": "alive"}
        body = client.get("/readyz").json()
        assert body["status"] == "ready"
        checks = body["checks"]
        assert checks["tasks_db"]["ok"] is True
        assert checks["tasks_db"]["fatal"] is True
        assert checks["threads_base"]["ok"] is True
        assert checks["threads_attempts"]["ok"] is True
        assert checks["optional_deps"]["fatal"] is False
        assert set(checks["optional_deps"]["detail"]) == {"ffmpeg", "ffprobe", "yt-dlp"}
        assert checks["bridge_wiring"]["fatal"] is False
        assert checks["media_sweep"]["fatal"] is False


def test_restart_reopens_db(monkeypatch, tmp_path):
    """Ghi task -> client thu 2 mo lai DB van doc duoc (restart behavior)."""
    main = _fresh_app(monkeypatch, tmp_path)
    with TestClient(main.app) as client:
        r = client.post("/tasks", json={
            "request_id": "bea3-restart-1",
            "message": "BE-A-003 restart probe",
            "videos": [{"title": "probe", "project_id": "bea3-probe"}],
        })
        assert r.status_code == 202, r.text
        tid = r.json()["id"]
    assert (tmp_path / "tasks.db").is_file()
    import sqlite3
    with sqlite3.connect(str(tmp_path / "tasks.db")) as conn:
        row = conn.execute("SELECT id FROM tasks WHERE id=?", (tid,)).fetchone()
        assert row is not None and row[0] == tid


def test_import_no_missing_dep(monkeypatch, tmp_path):
    """Cold startup: import miro.main doc lap duoc (ghi evidence missing-dep neu co)."""
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(tmp_path))
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
    for mod in [m for m in list(sys.modules) if m == "miro.main" or m.startswith("miro.main.")]:
        del sys.modules[mod]
    main = importlib.import_module("miro.main")
    routes = {getattr(r, "path", "") for r in main.app.routes}
    assert "/health" in routes and "/livez" in routes and "/readyz" in routes
