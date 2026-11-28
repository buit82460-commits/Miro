"""BE-B Items 2+4: persistence characterization + migration guard.

Isolated: MIRO_BE_DB_DIR -> tmp_path (khong cham C:\\Miro\\var).
- Item 2: injected write failure (state path la dir) -> in-memory giu,
  persist_failures() tang, khong raise; restart van doc du lieu cu;
  corrupt JSON reload -> giu in-memory, khong crash.
- Item 4: fresh install (no legacy) -> khong required; legacy non-empty +
  canonical empty + chua migrate -> 409 MIGRATION_REQUIRED o
  GET /renders/{id} + GET /publications/{id}; sau migrate -> 200 binh
  thuong; idempotency (migrate 2 lan an toan).
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))


def _fresh(monkeypatch, tmp_path):
    import importlib
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(tmp_path))
    monkeypatch.delenv("MIRO_BE_MIGRATE_STORES", raising=False)
    monkeypatch.delenv("MIRO_BE_MIGRATE_FORCE", raising=False)
    import miro.connections.store as cs
    import miro.platforms.store as ps
    import miro.storage.registry as reg
    importlib.reload(cs)
    importlib.reload(ps)
    importlib.reload(reg)
    return cs, ps, reg


def test_persist_failure_surfaced_not_swallowed(monkeypatch, tmp_path):
    cs, _, _ = _fresh(monkeypatch, tmp_path)
    before = cs.persist_failures()
    cs.put({"id": "fb:a", "platform": "fb", "account_id": "a",
            "status": "ok", "is_default": False})
    assert cs.get("fb:a") is not None
    # Inject failure: log file path -> dat dir trung ten
    p = cs._state_path()
    p.unlink()
    p.mkdir()
    cs.put({"id": "fb:b", "platform": "fb", "account_id": "b",
            "status": "ok", "is_default": False})
    assert cs.persist_failures() > before  # metric tang, khong raise
    assert cs.get("fb:b") is not None  # in-memory van giu
    # Cleanup dir -> persist lai duoc (verify-after-write pass)
    p.rmdir()
    assert cs._persist() is True
    cs.reload()  # restart: doc lai du lieu
    assert cs.get("fb:a") is not None and cs.get("fb:b") is not None


def test_platforms_atomic_and_corrupt_reload(monkeypatch, tmp_path):
    _, ps, _ = _fresh(monkeypatch, tmp_path)
    before = ps.persist_failures()
    ps.upsert_platform({"id": "t1", "name": "T1"})
    p = ps._state_path()
    assert p.is_file() and ps._verify() is True
    # corrupt JSON -> reload giu in-memory, khong crash (BE-B-002)
    p.write_text("{not-json", encoding="utf-8")
    ps.reload()
    assert any(x["id"] == "t1" for x in ps.list_platforms()["platforms"])
    # path-is-dir -> metric tang
    p.unlink()
    p.mkdir()
    ps.upsert_platform({"id": "t2", "name": "T2"})
    assert ps.persist_failures() > before
    p.rmdir()
    assert ps._persist() is True
    ps.reload()
    assert any(x["id"] == "t2" for x in ps.list_platforms()["platforms"])


def test_no_tmp_debris_after_write(monkeypatch, tmp_path):
    cs, ps, _ = _fresh(monkeypatch, tmp_path)
    cs.put({"id": "a", "platform": "p", "account_id": "a",
            "status": "ok", "is_default": False})
    ps.upsert_platform({"id": "q", "name": "Q"})
    leftovers = list(tmp_path.glob("*.tmp"))
    assert leftovers == []


def _seed_legacy(tmp_path):
    import sqlite3
    for name, ddl, row in (
        ("renders.db",
         "CREATE TABLE renders(request_id TEXT PRIMARY KEY, render_id TEXT NOT NULL,"
         " project_id TEXT NOT NULL, expected_revision INTEGER NOT NULL,"
         " content_hash TEXT NOT NULL, spec_json TEXT NOT NULL DEFAULT '{}',"
         " status TEXT NOT NULL DEFAULT 'queued', created_at REAL NOT NULL)",
         ("req-1", "rnd_req-1", "proj-1", 1, "h1", "{}", "queued", 1.0)),
        ("publications.db",
         "CREATE TABLE publications(publication_id TEXT NOT NULL, attempt_id TEXT NOT NULL,"
         " render_id TEXT NOT NULL, channel TEXT NOT NULL,"
         " status TEXT NOT NULL DEFAULT 'queued', created_at REAL NOT NULL,"
         " PRIMARY KEY (publication_id, attempt_id))",
         ("pub-1", "att-1", "rnd_req-1", "threads", "queued", 1.0)),
    ):
        db = sqlite3.connect(str(tmp_path / name))
        db.execute(ddl)
        cols = "?" + ",?" * (len(row) - 1)
        table = name.split(".")[0]
        db.execute(f"INSERT INTO {table} VALUES({cols})", row)
        db.commit()
        db.close()


def test_migration_guard_fresh_install(monkeypatch, tmp_path):
    _, _, reg = _fresh(monkeypatch, tmp_path)
    st = reg.migration_status(tmp_path)
    assert st["migration_required"] is False
    assert st["legacy"] == {"renders": 0, "publications": 0}


def test_migration_guard_required_then_migrated(monkeypatch, tmp_path):
    import os
    _, _, reg = _fresh(monkeypatch, tmp_path)
    _seed_legacy(tmp_path)
    # main chua init canonical stores o day -> tao de phan biet miss path
    canon_r = reg.RenderStore(tmp_path / reg.CANONICAL_RENDER_DB)
    canon_p = reg.PublicationStore(tmp_path / reg.CANONICAL_PUB_DB)
    try:
        assert canon_r.get("rnd_req-1") is None
        st = reg.migration_status(tmp_path)
        assert st["migration_required"] is True
        assert st["legacy"] == {"renders": 1, "publications": 1}
        assert st["canonical"] == {"renders": 0, "publications": 0}
        # run migration (isolated flag) — idempotent 2 lan
        os.environ["MIRO_BE_MIGRATE_STORES"] = "1"
        try:
            out1 = reg.maybe_migrate_legacy_stores(tmp_path)
            out2 = reg.maybe_migrate_legacy_stores(tmp_path)
        finally:
            del os.environ["MIRO_BE_MIGRATE_STORES"]
        assert out1["renders"] == 1 and out1["publications"] == 1
        assert out2["renders"] == 0  # MC-03: real inserts, re-run -> 0
        assert out2["renders_detail"]["skipped"] == 1
        st2 = reg.migration_status(tmp_path)
        assert st2["migration_required"] is False
        assert st2["canonical"] == {"renders": 1, "publications": 1}
        assert canon_r.get("rnd_req-1")["status"] == "queued"
        assert canon_p.list_by_publication("pub-1")[0]["attempt_id"] == "att-1"
    finally:
        canon_r.close()
        canon_p.close()


def test_routers_409_when_migration_required(monkeypatch, tmp_path):
    from fastapi import FastAPI
    from fastapi.testclient import TestClient

    _, _, reg = _fresh(monkeypatch, tmp_path)
    _seed_legacy(tmp_path)
    canon_r = reg.RenderStore(tmp_path / reg.CANONICAL_RENDER_DB)
    canon_p = reg.PublicationStore(tmp_path / reg.CANONICAL_PUB_DB)
    try:
        from miro.routers import publisher as pub_router
        from miro.routers import renders as renders_router
        renders_router.set_store(canon_r)
        pub_router.set_store(canon_p)
        app = FastAPI()
        app.include_router(renders_router.router)
        app.include_router(pub_router.router)
        c = TestClient(app)
        r = c.get("/renders/rnd_req-1")
        assert r.status_code == 409, r.text
        assert r.json()["detail"]["code"] == "MIGRATION_REQUIRED"
        r = c.get("/publications/pub-1")
        assert r.status_code == 409, r.text
        assert r.json()["detail"]["code"] == "MIGRATION_REQUIRED"
    finally:
        canon_r.close()
        canon_p.close()
        from miro.routers import publisher as pub_router
        from miro.routers import renders as renders_router
        renders_router._store = None
        pub_router._store = None
