"""Automation Workflow 01 — persistence (M1).

SQLite, WAL, migrations additive-only. Dung MIRO_BE_DB_DIR nhu TaskStore
de worktree rieng co DB rieng.

Khong luu plaintext credentials: snapshot truoc khi persist duoc scrub
(key/token/secret/password/credential -> "***").
"""
from __future__ import annotations

import json
import re
import sqlite3
from pathlib import Path

_SENSITIVE_RE = re.compile(r"(key|token|secret|password|credential)", re.I)


def _scrub(value):
    if isinstance(value, dict):
        return {k: ("***" if _SENSITIVE_RE.search(str(k)) else _scrub(v))
                for k, v in value.items()}
    if isinstance(value, list):
        return [_scrub(v) for v in value]
    return value

SCHEMA = """
CREATE TABLE IF NOT EXISTS schema_version (version INTEGER PRIMARY KEY);
CREATE TABLE IF NOT EXISTS workflow_defs (
    id TEXT PRIMARY KEY,
    revision INTEGER NOT NULL DEFAULT 1,
    record_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS workflow_revisions (
    workflow_id TEXT NOT NULL,
    revision INTEGER NOT NULL,
    record_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (workflow_id, revision)
);
CREATE TABLE IF NOT EXISTS workflow_runs (
    id TEXT PRIMARY KEY,
    workflow_id TEXT NOT NULL,
    revision INTEGER NOT NULL,
    status TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS node_runs (
    id TEXT PRIMARY KEY,
    run_id TEXT NOT NULL,
    node_id TEXT NOT NULL,
    status TEXT NOT NULL,
    record_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_runs_workflow ON workflow_runs(workflow_id);
CREATE INDEX IF NOT EXISTS idx_noderuns_run ON node_runs(run_id);
"""


class WorkflowStore:
    def __init__(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self._db = sqlite3.connect(str(path), timeout=5.0,
                                   check_same_thread=False)
        self._db.row_factory = sqlite3.Row
        self._db.execute("PRAGMA journal_mode=WAL")
        self._db.execute("PRAGMA busy_timeout=5000")
        self._db.executescript(SCHEMA)
        row = self._db.execute(
            "SELECT MAX(version) v FROM schema_version").fetchone()
        if row["v"] is None:
            self._db.execute("INSERT INTO schema_version(version) VALUES (1)")
            self._db.commit()

    # ---- definitions ----
    def upsert_def(self, record: dict) -> None:
        self._db.execute(
            "INSERT INTO workflow_defs(id, revision, record_json, created_at,"
            " updated_at) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET"
            " revision=excluded.revision, record_json=excluded.record_json,"
            " updated_at=excluded.updated_at",
            (record["id"], record["revision"],
             json.dumps(record, ensure_ascii=False),
             record["created_at"], record["updated_at"]))
        self._db.commit()

    def get_def(self, wid: str) -> dict | None:
        row = self._db.execute(
            "SELECT record_json FROM workflow_defs WHERE id=?", (wid,)).fetchone()
        return json.loads(row["record_json"]) if row else None

    def list_defs(self) -> list[dict]:
        rows = self._db.execute(
            "SELECT record_json FROM workflow_defs ORDER BY updated_at DESC"
            ).fetchall()
        return [json.loads(r["record_json"]) for r in rows]

    def delete_def(self, wid: str) -> bool:
        cur = self._db.execute("DELETE FROM workflow_defs WHERE id=?", (wid,))
        self._db.commit()
        return cur.rowcount > 0

    def save_revision(self, record: dict) -> None:
        self._db.execute(
            "INSERT INTO workflow_revisions(workflow_id, revision, record_json,"
            " created_at) VALUES(?,?,?,?) ON CONFLICT(workflow_id, revision)"
            " DO UPDATE SET record_json=excluded.record_json",
            (record["id"], record["revision"],
             json.dumps(record, ensure_ascii=False), record["created_at"]))
        self._db.commit()

    def get_revision(self, wid: str, rev: int) -> dict | None:
        row = self._db.execute(
            "SELECT record_json FROM workflow_revisions WHERE workflow_id=?"
            " AND revision=?", (wid, rev)).fetchone()
        return json.loads(row["record_json"]) if row else None

    # ---- runs ----
    def upsert_run(self, record: dict, snapshot: dict) -> None:
        row = self._db.execute(
            "SELECT status FROM workflow_runs WHERE id=?",
            (record["id"],)).fetchone()
        snap = json.dumps(_scrub(snapshot), ensure_ascii=False)
        now = (record.get("finished_at") or record.get("started_at")
               or snapshot.get("started_at") or "")
        if row is None:
            self._db.execute(
                "INSERT INTO workflow_runs(id, workflow_id, revision, status,"
                " snapshot_json, created_at, updated_at)"
                " VALUES(?,?,?,?,?,?,?)",
                (record["id"], record["workflow_id"], record["revision"],
                 record["status"], snap,
                 record.get("started_at") or snapshot.get("started_at") or now,
                 now))
        else:
            self._db.execute(
                "UPDATE workflow_runs SET status=?, snapshot_json=?,"
                " updated_at=? WHERE id=?",
                (record["status"], snap, now,
                 record["id"]))
        self._db.commit()

    def get_run(self, rid: str) -> tuple[dict, dict] | None:
        row = self._db.execute(
            "SELECT status, snapshot_json FROM workflow_runs WHERE id=?",
            (rid,)).fetchone()
        if row is None:
            return None
        snap = json.loads(row["snapshot_json"])
        rec = {"id": rid, "workflow_id": snap["workflow_id"],
               "revision": snap["revision"], "status": row["status"]}
        return rec, snap

    def list_runs(self, workflow_id: str = "",
                  limit: int = 50) -> list[dict]:
        try:
            n = max(1, min(int(limit), 200))
        except (TypeError, ValueError):
            n = 50
        if workflow_id:
            rows = self._db.execute(
                "SELECT snapshot_json, status FROM workflow_runs"
                " WHERE workflow_id=? ORDER BY created_at DESC LIMIT ?",
                (workflow_id, n)).fetchall()
        else:
            rows = self._db.execute(
                "SELECT snapshot_json, status FROM workflow_runs"
                " ORDER BY created_at DESC LIMIT ?", (n,)).fetchall()
        out = []
        for r in rows:
            snap = json.loads(r["snapshot_json"])
            out.append({**snap, "status": r["status"]})
        return out

    # ---- node runs ----
    def upsert_node_run(self, record: dict) -> None:
        self._db.execute(
            "INSERT INTO node_runs(id, run_id, node_id, status, record_json,"
            " updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET"
            " status=excluded.status, record_json=excluded.record_json,"
            " updated_at=excluded.updated_at",
            (record["id"], record["run_id"], record["node_id"],
             record["status"], json.dumps(record, ensure_ascii=False),
             record.get("finished_at") or record.get("started_at") or ""))
        self._db.commit()

    def list_node_runs(self, run_id: str) -> list[dict]:
        rows = self._db.execute(
            "SELECT record_json FROM node_runs WHERE run_id=? ORDER BY rowid",
            (run_id,)).fetchall()
        return [json.loads(r["record_json"]) for r in rows]

    def close(self) -> None:
        self._db.close()
