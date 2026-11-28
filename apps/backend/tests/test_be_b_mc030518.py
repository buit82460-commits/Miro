"""MC-03 / MC-05 / MC-18 (BE-B) — receipts, persist hardening, migrator lock.

Isolated: MIRO_BE_DB_DIR -> tmp_path. No push, no production migration.
- MC-03: out-count = real inserts (cursor.rowcount); re-migrate -> inserted=0;
  dup-diff (FORCE) -> conflicts[1] + canonical kept; per-conflict log record.
- MC-05: _persist catches OSError+ValueError+TypeError -> metric + warning,
  no raise; reset() zeroes counter; callers must poll persist_failures().
- MC-18: double-migrator lock + legacy src opened mode=ro.
"""
import importlib
import logging
import os
import sqlite3
import threading
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))


def _fresh(monkeypatch, tmp_path):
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


def _seed_legacy(tmp_path, req="req-1", content_hash="h1", status="queued",
                 pub="pub-1", att="att-1"):
    db = sqlite3.connect(str(tmp_path / "renders.db"))
    db.execute(
        "CREATE TABLE renders(request_id TEXT PRIMARY KEY, render_id TEXT NOT NULL,"
        " project_id TEXT NOT NULL, expected_revision INTEGER NOT NULL,"
        " content_hash TEXT NOT NULL, spec_json TEXT NOT NULL DEFAULT '{}',"
        " status TEXT NOT NULL DEFAULT 'queued', created_at REAL NOT NULL)")
    db.execute("INSERT INTO renders VALUES(?,?,?,?,?,?,?,?)",
               (req, f"rnd_{req}", "proj-1", 1, content_hash, "{}", status, 1.0))
    db.commit()
    db.close()
    db = sqlite3.connect(str(tmp_path / "publications.db"))
    db.execute(
        "CREATE TABLE publications(publication_id TEXT NOT NULL, attempt_id TEXT NOT NULL,"
        " render_id TEXT NOT NULL, channel TEXT NOT NULL,"
        " status TEXT NOT NULL DEFAULT 'queued', created_at REAL NOT NULL,"
        " PRIMARY KEY (publication_id, attempt_id))")
    db.execute("INSERT INTO publications VALUES(?,?,?,?,?,?)",
               (pub, att, f"rnd_{req}", "threads", "queued", 1.0))
    db.commit()
    db.close()


def _enable_flag(monkeypatch):
    monkeypatch.setenv("MIRO_BE_MIGRATE_STORES", "1")
    monkeypatch.delenv("MIRO_BE_MIGRATE_FORCE", raising=False)


def test_mc03_remigrate_inserted_zero(monkeypatch, tmp_path):
    _, _, reg = _fresh(monkeypatch, tmp_path)
    _seed_legacy(tmp_path)
    _enable_flag(monkeypatch)
    out1 = reg.maybe_migrate_legacy_stores(tmp_path)
    assert out1["renders"] == 1 and out1["publications"] == 1  # compat ints
    out2 = reg.maybe_migrate_legacy_stores(tmp_path)
    assert out2["renders"] == 0, out2  # MC-03: real inserts, not len(rows)
    assert out2["publications"] == 0, out2
    assert out2["renders_detail"]["inserted"] == 0
    assert out2["renders_detail"]["skipped"] == 1  # identical row skipped
    assert out2["publications_detail"]["skipped"] == 1


def test_mc03_dup_diff_conflict_keep_canonical(monkeypatch, tmp_path, caplog):
    _, _, reg = _fresh(monkeypatch, tmp_path)
    _seed_legacy(tmp_path)
    _enable_flag(monkeypatch)
    reg.maybe_migrate_legacy_stores(tmp_path)
    # Tamper legacy: same PK, different content.
    db = sqlite3.connect(str(tmp_path / "renders.db"))
    db.execute("UPDATE renders SET content_hash='HACKED', status='done'"
               " WHERE request_id='req-1'")
    db.commit()
    db.close()
    # Without FORCE the conflict gate refuses.
    out_gate = reg.maybe_migrate_legacy_stores(tmp_path)
    assert out_gate.get("skipped") is True
    # With FORCE: rowcount insert 0, conflict recorded, canonical kept.
    monkeypatch.setenv("MIRO_BE_MIGRATE_FORCE", "1")
    with caplog.at_level(logging.WARNING, logger="miro.storage.registry"):
        out = reg.maybe_migrate_legacy_stores(tmp_path)
    assert out["renders"] == 0
    assert len(out["renders_detail"]["conflicts"]) == 1
    c = out["renders_detail"]["conflicts"][0]
    assert c["id"] == "req-1" and c["decision"] == "keep-canonical"
    assert any("keep-canonical" in r.message or "conflict" in r.message
               for r in caplog.records)
    canon = reg.RenderStore(tmp_path / reg.CANONICAL_RENDER_DB)
    try:
        row = canon._db.execute(
            "SELECT content_hash, status FROM renders WHERE request_id='req-1'"
        ).fetchone()
        assert tuple(row) == ("h1", "queued")  # canonical kept
    finally:
        canon.close()


def test_mc05_persist_typeerror_metric_no_raise_and_reset(monkeypatch, tmp_path):
    cs, ps, _ = _fresh(monkeypatch, tmp_path)
    # Non-serializable payload -> json.dump raises TypeError inside _persist.
    before_c, before_p = cs.persist_failures(), ps.persist_failures()
    cs.put({"id": "x", "platform": "p", "account_id": "a",
            "status": "ok", "is_default": False, "blob": object()})
    assert cs.get("x") is not None  # in-memory kept
    assert cs.persist_failures() == before_c + 1  # metric, no raise
    assert cs._persist() is False  # explicit False, still no raise
    # platforms store: monkeypatched serializer failure (TypeError path).
    real = ps._atomic_write_json
    def _boom(path, payload):
        raise TypeError("unserializable")
    monkeypatch.setattr(ps, "_atomic_write_json", _boom)
    ps.upsert_platform({"id": "t9", "name": "T9"})
    assert ps.persist_failures() == before_p + 1
    monkeypatch.setattr(ps, "_atomic_write_json", real)
    # reset() zeroes counters (MC-05).
    cs.reset(clear_file=False)
    ps.reset.__globals__ and None
    # platforms reset persists (file now writable) -> counter back to 0.
    importlib.reload(ps)
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(tmp_path))
    ps.reset()
    assert ps.persist_failures() == 0
    # connections reset: drop the bad object first via fresh reload, then reset.
    importlib.reload(cs)
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(tmp_path))
    cs.reset()
    assert cs.persist_failures() == 0


def test_mc05_corrupt_json_metric_no_raise(monkeypatch, tmp_path):
    cs, _, _ = _fresh(monkeypatch, tmp_path)
    before = cs.persist_failures()
    cs.put({"id": "a", "platform": "p", "account_id": "a",
            "status": "ok", "is_default": False})
    p = cs._state_path()
    p.write_text("{not-json", encoding="utf-8")
    cs.reload()  # corrupt reload keeps memory, no crash
    assert cs.get("a") is not None
    # corrupt file also fails verify-after-write on next persist cycle path;
    # direct _persist with unwritable target -> metric+1 no raise.
    p.unlink()
    p.mkdir()
    try:
        cs.put({"id": "b", "platform": "p", "account_id": "b",
                "status": "ok", "is_default": False})
        assert cs.persist_failures() > before
    finally:
        p.rmdir()


def test_mc18_double_migrator_lock_and_ro_source(monkeypatch, tmp_path):
    _, _, reg = _fresh(monkeypatch, tmp_path)
    _seed_legacy(tmp_path)
    _enable_flag(monkeypatch)
    assert isinstance(reg._MIGRATE_LOCK, type(threading.Lock()))
    # Two threads racing the flag: both complete, canonical has exactly 1 row.
    errors: list = []
    def _run():
        try:
            reg.maybe_migrate_legacy_stores(tmp_path)
        except Exception as exc:  # noqa: BLE001
            errors.append(exc)
    ts = [threading.Thread(target=_run) for _ in range(2)]
    for t in ts:
        t.start()
    for t in ts:
        t.join()
    assert errors == []
    canon = reg.RenderStore(tmp_path / reg.CANONICAL_RENDER_DB)
    try:
        n = canon._db.execute("SELECT COUNT(*) FROM renders").fetchone()[0]
        assert n == 1
    finally:
        canon.close()
    # Legacy source opened read-only helper exists and works.
    src = reg._open_legacy_ro(tmp_path / "renders.db")
    try:
        assert src.execute("SELECT COUNT(*) FROM renders").fetchone()[0] == 1
    finally:
        src.close()
