"""Persistent stores for renders + publications (SQLite).

Thay dict RAM o routers/renders.py + routers/publisher.py: restart BE
khong mat du lieu, E2E chay lai van dung semantics idempotent.
"""
from __future__ import annotations

import json
import os
import sqlite3
import time
from pathlib import Path


def _db_path(name: str) -> Path:
    root = Path(os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    root.mkdir(parents=True, exist_ok=True)
    return root / name


# BE-B-001: canonical unified files (threads flow giữ truth lớn nhất).
CANONICAL_RENDER_DB = "threads-renders.db"
CANONICAL_PUB_DB = "threads-publications.db"
LEGACY_RENDER_DB = "renders.db"
LEGACY_PUB_DB = "publications.db"
# Migration chi chay khi flag explicit MIRO_BE_MIGRATE_STORES=1
# hoac goi ham explicit; default startup KHONG dung legacy files.
MIGRATE_ENV_FLAG = "MIRO_BE_MIGRATE_STORES"


def _open_db(path: Path, schema: str) -> sqlite3.Connection:
    """Mở SQLite với timeout + WAL (mẫu browser/lease_store.py:43-59)."""
    db = sqlite3.connect(str(path), timeout=5.0, check_same_thread=False)
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("PRAGMA busy_timeout=5000")
    db.executescript(schema)
    db.commit()
    return db


def canonical_render_path(var_dir: str | Path | None = None) -> Path:
    root = Path(var_dir or os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    return root / CANONICAL_RENDER_DB


def canonical_pub_path(var_dir: str | Path | None = None) -> Path:
    root = Path(var_dir or os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    return root / CANONICAL_PUB_DB


class RenderStore:
    """request_id PK, render_id deterministic rnd_<request_id>."""

    SCHEMA = """
    CREATE TABLE IF NOT EXISTS renders (
        request_id TEXT PRIMARY KEY,
        render_id TEXT NOT NULL,
        project_id TEXT NOT NULL,
        expected_revision INTEGER NOT NULL,
        content_hash TEXT NOT NULL,
        spec_json TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'queued',
        created_at REAL NOT NULL
    );
    """

    def __init__(self, path: Path | None = None):
        self.path = Path(path) if path else canonical_render_path()
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._db = _open_db(self.path, self.SCHEMA)

    def create(self, request_id: str, project_id: str, expected_revision: int,
               content_hash: str, spec: dict) -> tuple[dict, bool]:
        row = self._db.execute(
            "SELECT render_id, project_id, expected_revision, content_hash, status"
            " FROM renders WHERE request_id=?", (request_id,)).fetchone()
        if row:
            rid, pid, rev, ch, status = row
            if pid == project_id and rev == expected_revision and ch == content_hash:
                return {"render_id": rid, "status": status, "replayed": True}, True
            raise KeyError(rid)  # 409: request_id da dung voi noi dung khac
        rid = f"rnd_{request_id}"
        self._db.execute(
            "INSERT INTO renders(request_id, render_id, project_id, expected_revision,"
            " content_hash, spec_json, status, created_at) VALUES(?,?,?,?,?,?,?,?)",
            (request_id, rid, project_id, expected_revision, content_hash,
             json.dumps(spec or {}, ensure_ascii=False), "queued", time.time()))
        self._db.commit()
        return {"render_id": rid, "status": "queued", "replayed": False}, False

    def get(self, render_id: str) -> dict | None:
        row = self._db.execute(
            "SELECT render_id, status FROM renders WHERE render_id=?",
            (render_id,)).fetchone()
        if not row:
            return None
        return {"render_id": row[0], "status": row[1], "replayed": False}

    def close(self) -> None:
        try:
            self._db.close()
        except Exception:
            pass


class PublicationStore:
    """Khoa luy dang = cap (publication_id, attempt_id)."""

    SCHEMA = """
    CREATE TABLE IF NOT EXISTS publications (
        publication_id TEXT NOT NULL,
        attempt_id TEXT NOT NULL,
        render_id TEXT NOT NULL,
        channel TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'queued',
        created_at REAL NOT NULL,
        PRIMARY KEY (publication_id, attempt_id)
    );
    """

    def __init__(self, path: Path | None = None):
        self.path = Path(path) if path else canonical_pub_path()
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._db = _open_db(self.path, self.SCHEMA)

    def publish(self, publication_id: str, attempt_id: str,
                render_id: str, channel: str) -> tuple[dict, bool]:
        row = self._db.execute(
            "SELECT publication_id, attempt_id, status FROM publications"
            " WHERE publication_id=? AND attempt_id=?",
            (publication_id, attempt_id)).fetchone()
        if row:
            return {"publication_id": row[0], "attempt_id": row[1],
                    "status": row[2], "replayed": True}, True
        self._db.execute(
            "INSERT INTO publications(publication_id, attempt_id, render_id,"
            " channel, status, created_at) VALUES(?,?,?,?,?,?)",
            (publication_id, attempt_id, render_id, channel, "queued", time.time()))
        self._db.commit()
        return {"publication_id": publication_id, "attempt_id": attempt_id,
                "status": "queued", "replayed": False}, False

    def list_by_publication(self, publication_id: str) -> list[dict]:
        rows = self._db.execute(
            "SELECT publication_id, attempt_id, status FROM publications"
            " WHERE publication_id=? ORDER BY created_at",
            (publication_id,)).fetchall()
        return [{"publication_id": r[0], "attempt_id": r[1],
                 "status": r[2], "replayed": False} for r in rows]

    def close(self) -> None:
        try:
            self._db.close()
        except Exception:
            pass


RENDER_COLUMNS = ("request_id", "render_id", "project_id", "expected_revision",
                    "content_hash", "spec_json", "status", "created_at")
PUB_COLUMNS = ("publication_id", "attempt_id", "render_id", "channel",
               "status", "created_at")


def detect_legacy_conflicts(var_dir=None) -> list[dict]:
    """So legacy vs canonical truoc migrate (read-only, khong ghi).

    Tra list conflict {table, id, legacy_row, canonical_row, differing_fields}.
    - renders: cung request_id nhung khac noi dung (render_id/project_id/
      revision/content_hash/status).
    - publications: cung (publication_id, attempt_id) nhung khac
      (render_id/channel/status).
    Migration chi chay khi list nay rong (hoac caller ghi log force).
    """
    import os as _os

    root = Path(var_dir or _os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    conflicts: list[dict] = []
    legacy_r, canon_r = root / LEGACY_RENDER_DB, root / CANONICAL_RENDER_DB
    if legacy_r.exists() and canon_r.exists() \
            and legacy_r.resolve() != canon_r.resolve():
        src = sqlite3.connect(str(legacy_r), timeout=5.0)
        try:
            legacy_rows = src.execute(
                "SELECT request_id, render_id, project_id, expected_revision,"
                " content_hash, status FROM renders").fetchall()
        finally:
            src.close()
        dst = sqlite3.connect(str(canon_r), timeout=5.0)
        try:
            for lr in legacy_rows:
                crow = dst.execute(
                    "SELECT request_id, render_id, project_id,"
                    " expected_revision, content_hash, status FROM renders"
                    " WHERE request_id=?", (lr[0],)).fetchone()
                if crow and tuple(crow) != tuple(lr):
                    fields = [c for c, a, b in zip(
                        ("request_id", "render_id", "project_id",
                         "expected_revision", "content_hash", "status"),
                        lr, crow) if a != b]
                    conflicts.append({
                        "table": "renders", "id": lr[0],
                        "legacy_row": dict(zip(
                            ("request_id", "render_id", "project_id",
                             "expected_revision", "content_hash", "status"), lr)),
                        "canonical_row": dict(zip(
                            ("request_id", "render_id", "project_id",
                             "expected_revision", "content_hash", "status"), crow)),
                        "differing_fields": fields,
                    })
        finally:
            dst.close()
    legacy_p, canon_p = root / LEGACY_PUB_DB, root / CANONICAL_PUB_DB
    if legacy_p.exists() and canon_p.exists() \
            and legacy_p.resolve() != canon_p.resolve():
        src = sqlite3.connect(str(legacy_p), timeout=5.0)
        try:
            legacy_rows = src.execute(
                "SELECT publication_id, attempt_id, render_id, channel,"
                " status FROM publications").fetchall()
        finally:
            src.close()
        dst = sqlite3.connect(str(canon_p), timeout=5.0)
        try:
            for lr in legacy_rows:
                crow = dst.execute(
                    "SELECT publication_id, attempt_id, render_id, channel,"
                    " status FROM publications"
                    " WHERE publication_id=? AND attempt_id=?",
                    (lr[0], lr[1])).fetchone()
                if crow and tuple(crow) != tuple(lr):
                    fields = [c for c, a, b in zip(
                        ("publication_id", "attempt_id", "render_id",
                         "channel", "status"), lr, crow) if a != b]
                    conflicts.append({
                        "table": "publications",
                        "id": f"{lr[0]}#{lr[1]}",
                        "legacy_row": dict(zip(
                            ("publication_id", "attempt_id", "render_id",
                             "channel", "status"), lr)),
                        "canonical_row": dict(zip(
                            ("publication_id", "attempt_id", "render_id",
                             "channel", "status"), crow)),
                        "differing_fields": fields,
                    })
        finally:
            dst.close()
    return conflicts


def _count_rows(db_path: Path, table: str) -> int:
    """BE-B-004: dem row read-only; file thieu/hu -> 0 (khong raise)."""
    try:
        if not db_path.exists():
            return 0
        src = sqlite3.connect(str(db_path), timeout=5.0)
        try:
            return int(src.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0])
        finally:
            src.close()
    except Exception:
        return 0


_LAST_MIGRATION: dict | None = None


def migration_status(var_dir=None) -> dict:
    """BE-B-004: tin hieu migration-required (read-only, khong ghi).

    - fresh install (khong legacy) -> migration_required False.
    - legacy co record + canonical rong + migration chua tung chay co flag
      -> migration_required True (router tra 409 MIGRATION_REQUIRED thay
      vi 404 gay hieu lam).
    - da migrate / canonical co du lieu / conflict -> bao cao counts.
    """
    import os as _os

    root = Path(var_dir or _os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    legacy_r, canon_r = root / LEGACY_RENDER_DB, root / CANONICAL_RENDER_DB
    legacy_p, canon_p = root / LEGACY_PUB_DB, root / CANONICAL_PUB_DB
    lr, cr = _count_rows(legacy_r, "renders"), _count_rows(canon_r, "renders")
    lp, cp = _count_rows(legacy_p, "publications"), _count_rows(canon_p, "publications")
    ran = bool(_LAST_MIGRATION and not _LAST_MIGRATION.get("skipped"))
    required = (lr + lp) > 0 and (cr + cp) == 0 and not ran
    conflicts: list[dict] = []
    if required:
        try:
            conflicts = detect_legacy_conflicts(var_dir)
        except Exception:
            conflicts = []
    return {
        "migration_required": required,
        "migrated": ran,
        "canonical": {"renders": cr, "publications": cp},
        "legacy": {"renders": lr, "publications": lp},
        "conflicts": len(conflicts),
    }


def maybe_migrate_legacy_stores(var_dir=None) -> dict:
    """Migrate legacy->canonical bang INSERT OR IGNORE (khong DELETE legacy).

    Chi chay khi env MIRO_BE_MIGRATE_STORES=1 (explicit). Tra dict
    {"renders": n, "publications": n} so rows copy duoc.
    """
    import os as _os

    global _LAST_MIGRATION
    if _os.environ.get(MIGRATE_ENV_FLAG) != "1":
        _LAST_MIGRATION = {"renders": 0, "publications": 0, "skipped": True}
        return {"renders": 0, "publications": 0, "skipped": True}
    conflicts = detect_legacy_conflicts(var_dir)
    if conflicts and _os.environ.get("MIRO_BE_MIGRATE_FORCE") != "1":
        _LAST_MIGRATION = {"renders": 0, "publications": 0, "skipped": True,
                           "reason": "conflicts", "conflicts": len(conflicts)}
        return {"renders": 0, "publications": 0, "skipped": True,
                "reason": "conflicts", "conflicts": len(conflicts)}
    root = Path(var_dir or _os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    out = {"renders": 0, "publications": 0, "skipped": False,
           "conflicts": len(conflicts)}
    legacy_r, canon_r = root / LEGACY_RENDER_DB, root / CANONICAL_RENDER_DB
    if legacy_r.exists() and legacy_r.resolve() != canon_r.resolve():
        dst = RenderStore(canon_r)
        try:
            src = sqlite3.connect(str(legacy_r), timeout=5.0)
            try:
                rows = src.execute(
                    "SELECT request_id, render_id, project_id, expected_revision,"
                    " content_hash, spec_json, status, created_at FROM renders"
                ).fetchall()
            finally:
                src.close()
            for r in rows:
                dst._db.execute(
                    "INSERT OR IGNORE INTO renders(request_id, render_id,"
                    " project_id, expected_revision, content_hash, spec_json,"
                    " status, created_at) VALUES(?,?,?,?,?,?,?,?)", tuple(r))
            dst._db.commit()
            out["renders"] = len(rows)
        finally:
            dst.close()
    legacy_p, canon_p = root / LEGACY_PUB_DB, root / CANONICAL_PUB_DB
    if legacy_p.exists() and legacy_p.resolve() != canon_p.resolve():
        dst = PublicationStore(canon_p)
        try:
            src = sqlite3.connect(str(legacy_p), timeout=5.0)
            try:
                rows = src.execute(
                    "SELECT publication_id, attempt_id, render_id, channel,"
                    " status, created_at FROM publications"
                ).fetchall()
            finally:
                src.close()
            for r in rows:
                dst._db.execute(
                    "INSERT OR IGNORE INTO publications(publication_id,"
                    " attempt_id, render_id, channel, status, created_at)"
                    " VALUES(?,?,?,?,?,?)", tuple(r))
            dst._db.commit()
            out["publications"] = len(rows)
        finally:
            dst.close()
    _LAST_MIGRATION = dict(out)
    return out
