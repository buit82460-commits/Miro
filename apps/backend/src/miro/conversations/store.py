"""Slice 05 P0 ΓÇö Conversation persistence (conversations.db).

Mirror pattern TaskStore (storage/db.py): SQLite, migrate-if-not-exists,
row_factory sqlite3.Row. Schema theo spec ┬º5.1 (D4).

Hai DB khong co transaction chung voi tasks.db ΓÇö chong mat link bang
durable intent (tool_intents) + reconcile bang request_id (spec ┬º21).
"""
from __future__ import annotations

import json
import sqlite3
import uuid
from pathlib import Path

SCHEMA_CONVERSATIONS = """
CREATE TABLE IF NOT EXISTS schema_version (version INTEGER PRIMARY KEY);
CREATE TABLE IF NOT EXISTS conversations(
    id TEXT PRIMARY KEY, title TEXT, account_id TEXT,
    created_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS messages(
    id TEXT PRIMARY KEY, conversation_id TEXT REFERENCES conversations(id),
    turn_id TEXT, role TEXT,
    body TEXT, task_id TEXT, tool_call_id TEXT, created_at TEXT);
CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_dedupe
    ON messages(conversation_id, turn_id, role, body);
CREATE TABLE IF NOT EXISTS turns(
    id TEXT PRIMARY KEY, conversation_id TEXT, status TEXT,
    budget_json TEXT, synthesis_json TEXT, created_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS turn_tasks(
    turn_id TEXT, task_id TEXT, PRIMARY KEY(turn_id, task_id));
CREATE TABLE IF NOT EXISTS tool_intents(
    tool_call_id TEXT PRIMARY KEY, turn_id TEXT, request_id TEXT UNIQUE,
    tool_name TEXT, args_json TEXT, dispatch_state TEXT, task_id TEXT,
    receipt_json TEXT, created_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS turn_events(
    turn_id TEXT, seq INTEGER, type TEXT, data_json TEXT, created_at TEXT,
    PRIMARY KEY(turn_id, seq));
"""


from ..tasks.models import utc_now_iso
def new_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:12]}"


class ConversationStore:
    def __init__(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self._db = sqlite3.connect(str(path), check_same_thread=False)
        self._db.row_factory = sqlite3.Row
        self._migrate()

    def _migrate(self) -> None:
        self._db.executescript(SCHEMA_CONVERSATIONS)
        row = self._db.execute("SELECT MAX(version) v FROM schema_version").fetchone()
        if row["v"] is None:
            self._db.execute("INSERT INTO schema_version(version) VALUES (1)")
            self._db.commit()

    # -- conversations ------------------------------------------------------
    def create_conversation(self, title: str = "",
                            account_id: str = "") -> dict:
        now = utc_now_iso()
        rec = {"id": new_id("conv"), "title": title, "account_id": account_id,
               "created_at": now, "updated_at": now}
        self._db.execute(
            "INSERT INTO conversations(id, title, account_id, created_at, updated_at)"
            " VALUES(?,?,?,?,?)",
            (rec["id"], title, account_id, now, now))
        self._db.commit()
        return rec

    def get_conversation(self, conv_id: str) -> dict | None:
        row = self._db.execute(
            "SELECT id, title, account_id, created_at, updated_at"
            " FROM conversations WHERE id=?", (conv_id,)).fetchone()
        return dict(row) if row else None

    def list_conversations(self, limit: int = 20) -> list[dict]:
        try:
            n = max(1, min(int(limit), 100))
        except (TypeError, ValueError):
            n = 20
        rows = self._db.execute(
            "SELECT id, title, account_id, created_at, updated_at"
            " FROM conversations ORDER BY updated_at DESC LIMIT ?", (n,)).fetchall()
        return [dict(r) for r in rows]

    def touch_conversation(self, conv_id: str) -> None:
        self._db.execute("UPDATE conversations SET updated_at=? WHERE id=?",
                         (utc_now_iso(), conv_id))
        self._db.commit()

    # -- turns --------------------------------------------------------------
    def create_turn(self, conv_id: str, status: str = "assisting",
                    budget: dict | None = None) -> dict:
        now = utc_now_iso()
        rec = {"id": new_id("turn"), "conversation_id": conv_id,
               "status": status,
               "budget_json": json.dumps(budget or {}, ensure_ascii=False),
               "synthesis_json": "", "created_at": now, "updated_at": now}
        self._db.execute(
            "INSERT INTO turns(id, conversation_id, status, budget_json,"
            " synthesis_json, created_at, updated_at) VALUES(?,?,?,?,?,?,?)",
            (rec["id"], conv_id, status, rec["budget_json"], "",
             now, now))
        self._db.commit()
        self.touch_conversation(conv_id)
        return rec

    def get_turn(self, turn_id: str) -> dict | None:
        row = self._db.execute(
            "SELECT id, conversation_id, status, budget_json, synthesis_json,"
            " created_at, updated_at FROM turns WHERE id=?", (turn_id,)).fetchone()
        return dict(row) if row else None

    def set_turn_status(self, turn_id: str, status: str,
                        synthesis: dict | None = None) -> dict | None:
        now = utc_now_iso()
        if synthesis is None:
            self._db.execute("UPDATE turns SET status=?, updated_at=? WHERE id=?",
                             (status, now, turn_id))
        else:
            self._db.execute(
                "UPDATE turns SET status=?, synthesis_json=?, updated_at=? WHERE id=?",
                (status, json.dumps(synthesis, ensure_ascii=False), now, turn_id))
        self._db.commit()
        return self.get_turn(turn_id)

    def turns_of(self, conv_id: str) -> list[dict]:
        rows = self._db.execute(
            "SELECT id, conversation_id, status, budget_json, synthesis_json,"
            " created_at, updated_at FROM turns WHERE conversation_id=?"
            " ORDER BY created_at", (conv_id,)).fetchall()
        return [dict(r) for r in rows]

    # -- messages -----------------------------------------------------------
    def add_message(self, conv_id: str, turn_id: str, role: str, body: str,
                    task_id: str = "", tool_call_id: str = "") -> dict:
        """Dedup: cung (conversation, turn, role, body) -> tra ve ban ghi cu."""
        dup = self._db.execute(
            "SELECT id, conversation_id, turn_id, role, body, task_id,"
            " tool_call_id, created_at FROM messages"
            " WHERE conversation_id=? AND turn_id=? AND role=? AND body=?",
            (conv_id, turn_id, role, body)).fetchone()
        if dup:
            return {"deduped": True, **dict(dup)}
        now = utc_now_iso()
        rec = {"id": new_id("msg"), "conversation_id": conv_id,
               "turn_id": turn_id, "role": role, "body": body,
               "task_id": task_id, "tool_call_id": tool_call_id,
               "created_at": now}
        self._db.execute(
            "INSERT INTO messages(id, conversation_id, turn_id, role, body,"
            " task_id, tool_call_id, created_at) VALUES(?,?,?,?,?,?,?,?)",
            (rec["id"], conv_id, turn_id, role, body, task_id,
             tool_call_id, now))
        self._db.commit()
        self.touch_conversation(conv_id)
        return {"deduped": False, **rec}

    def messages_of(self, conv_id: str, limit: int = 200) -> list[dict]:
        try:
            n = max(1, min(int(limit), 1000))
        except (TypeError, ValueError):
            n = 200
        rows = self._db.execute(
            "SELECT id, conversation_id, turn_id, role, body, task_id,"
            " tool_call_id, created_at FROM messages WHERE conversation_id=?"
            " ORDER BY created_at LIMIT ?", (conv_id, n)).fetchall()
        return [dict(r) for r in rows]

    # -- links --------------------------------------------------------------
    def link_task(self, turn_id: str, task_id: str) -> None:
        self._db.execute(
            "INSERT OR IGNORE INTO turn_tasks(turn_id, task_id) VALUES(?,?)",
            (turn_id, task_id))
        self._db.commit()

    def tasks_of_turn(self, turn_id: str) -> list[str]:
        rows = self._db.execute(
            "SELECT task_id FROM turn_tasks WHERE turn_id=?", (turn_id,)).fetchall()
        return [r["task_id"] for r in rows]

    # -- durable intents (┬º21) ----------------------------------------------
    def save_intent(self, turn_id: str, tool_name: str, args: dict,
                    request_id: str = "", tool_call_id: str = "") -> dict:
        now = utc_now_iso()
        rec = {"tool_call_id": tool_call_id or new_id("tc"),
               "turn_id": turn_id,
               "request_id": request_id or new_id("req"),
               "tool_name": tool_name,
               "args_json": json.dumps(args or {}, ensure_ascii=False),
               "dispatch_state": "pending", "task_id": "",
               "receipt_json": "", "created_at": now, "updated_at": now}
        self._db.execute(
            "INSERT INTO tool_intents(tool_call_id, turn_id, request_id, tool_name,"
            " args_json, dispatch_state, task_id, receipt_json, created_at, updated_at)"
            " VALUES(?,?,?,?,?,?,?,?,?,?)",
            (rec["tool_call_id"], turn_id, rec["request_id"], tool_name,
             rec["args_json"], "pending", "", "", now, now))
        self._db.commit()
        return rec

    def get_intent_by_request(self, request_id: str) -> dict | None:
        row = self._db.execute(
            "SELECT tool_call_id, turn_id, request_id, tool_name, args_json,"
            " dispatch_state, task_id, receipt_json, created_at, updated_at"
            " FROM tool_intents WHERE request_id=?", (request_id,)).fetchone()
        return dict(row) if row else None

    def update_intent(self, tool_call_id: str, dispatch_state: str,
                      task_id: str = "", receipt: dict | None = None) -> None:
        self._db.execute(
            "UPDATE tool_intents SET dispatch_state=?, task_id=?,"
            " receipt_json=?, updated_at=? WHERE tool_call_id=?",
            (dispatch_state, task_id,
             json.dumps(receipt or {}, ensure_ascii=False),
             utc_now_iso(), tool_call_id))
        self._db.commit()

    # -- SSE event log (┬º22: seq stream-scoped + replay + dedup) ------------
    def append_event(self, turn_id: str, type: str, data: dict) -> dict:
        row = self._db.execute(
            "SELECT MAX(seq) m FROM turn_events WHERE turn_id=?",
            (turn_id,)).fetchone()
        seq = int(row["m"] or 0) + 1
        now = utc_now_iso()
        self._db.execute(
            "INSERT INTO turn_events(turn_id, seq, type, data_json, created_at)"
            " VALUES(?,?,?,?,?)",
            (turn_id, seq, type, json.dumps(data or {}, ensure_ascii=False), now))
        self._db.commit()
        return {"turn_id": turn_id, "seq": seq, "type": type,
                "data": data, "created_at": now}

    def events_of(self, turn_id: str, after_seq: int = 0) -> list[dict]:
        rows = self._db.execute(
            "SELECT turn_id, seq, type, data_json, created_at FROM turn_events"
            " WHERE turn_id=? AND seq>? ORDER BY seq",
            (turn_id, int(after_seq))).fetchall()
        return [{"turn_id": r["turn_id"], "seq": r["seq"], "type": r["type"],
                 "data": json.loads(r["data_json"] or "{}"),
                 "created_at": r["created_at"]} for r in rows]

    def close(self) -> None:
        self._db.close()
