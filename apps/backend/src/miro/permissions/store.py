"""Permissions: scope checks, revision-gated approval, revocation.

Every remote mutation requires a granted scope. Approvals bind to the exact
project revision reviewed — approving revision N never authorizes revision N+1.
Revocation blocks further mutations until re-approved.
"""
from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field

from ..tasks.models import utc_now_iso


class PermissionError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


class Approval(BaseModel):
    model_config = ConfigDict(extra="forbid")

    scope: str
    revision: int
    approved_by: str = "user"
    approved_at: str = Field(default_factory=utc_now_iso)
    revoked: bool = False


class PermissionStore:
    """RAM approvals + optional SQLite persistence (G16 fix).

    Default RAM-only (backward compatible). Pass db_path to persist across
    restarts: grants/revokes write-through to SQLite, loaded at init.
    """

    def __init__(self, db_path=None):
        self._approvals: dict[str, dict[str, Approval]] = {}
        self._db_path = str(db_path) if db_path else None
        self._db = None
        if self._db_path:
            import sqlite3 as _sqlite
            from pathlib import Path as _Path
            _Path(self._db_path).parent.mkdir(parents=True, exist_ok=True)
            self._db = _sqlite.connect(self._db_path, timeout=5.0,
                                        check_same_thread=False)
            self._db.execute(
                "CREATE TABLE IF NOT EXISTS approvals ("
                "task_id TEXT, item TEXT, scope TEXT, revision INTEGER, "
                "approved_by TEXT, approved_at TEXT, revoked INTEGER, "
                "PRIMARY KEY (task_id, item))")
            self._db.execute("PRAGMA journal_mode=WAL")
            self._db.commit()
            for row in self._db.execute(
                    "SELECT task_id,item,scope,revision,approved_by,"
                    "approved_at,revoked FROM approvals"):
                self._approvals.setdefault(row[0], {})[row[1]] = Approval(
                    scope=row[2], revision=row[3], approved_by=row[4],
                    approved_at=row[5], revoked=bool(row[6]))

    def _persist(self, task_id: str, key: str, ap: Approval) -> None:
        if self._db is None:
            return
        self._db.execute(
            "INSERT INTO approvals(task_id,item,scope,revision,approved_by,"
            "approved_at,revoked) VALUES(?,?,?,?,?,?,?) "
            "ON CONFLICT(task_id,item) DO UPDATE SET scope=excluded.scope,"
            "revision=excluded.revision,approved_by=excluded.approved_by,"
            "approved_at=excluded.approved_at,revoked=excluded.revoked",
            (task_id, key, ap.scope, ap.revision, ap.approved_by,
             ap.approved_at, int(ap.revoked)))
        self._db.commit()

    def grant(self, task_id: str, item_index: int, scope: str, revision: int, approved_by: str = "user") -> Approval:
        key = str(item_index)
        approval = Approval(scope=scope, revision=revision, approved_by=approved_by)
        self._approvals.setdefault(task_id, {})[key] = approval
        self._persist(task_id, key, approval)
        return approval

    def revoke(self, task_id: str, item_index: int) -> None:
        existing = self._approvals.get(task_id, {}).get(str(item_index))
        if existing is None:
            raise PermissionError("APPROVAL_NOT_FOUND", "No approval to revoke.")
        existing.revoked = True
        self._persist(task_id, str(item_index), existing)

    def check(self, task_id: str, item_index: int, scope: str, revision: int) -> Approval:
        existing = self._approvals.get(task_id, {}).get(str(item_index))
        if existing is None or existing.revoked:
            raise PermissionError("APPROVAL_REQUIRED", "Mutation requires a fresh approval.")
        if existing.scope != scope:
            raise PermissionError("SCOPE_DENIED", f"Approval covers scope '{existing.scope}', not '{scope}'.")
        if existing.revision != revision:
            raise PermissionError(
                "STALE_REVISION",
                f"Approval binds to revision {existing.revision}; project is at {revision}.",
            )
        return existing
