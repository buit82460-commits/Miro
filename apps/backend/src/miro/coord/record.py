"""Task coordination record schema.

One file per task: coord/tasks/<task-id>.json
Four ownerships kept separate: task / session / source / worktree.
"""
from __future__ import annotations

import time

STATES = (
    "PROPOSED", "PENDING", "READY", "IN_PROGRESS", "IMPLEMENTED",
    "PENDING_REVIEW", "PENDING_APPROVAL", "BLOCKED", "DEFERRED",
    "ACCEPTED", "CANCELLED",
)

TERMINAL = frozenset({"ACCEPTED", "CANCELLED"})


def new_record(task_id: str, *, session_id: str = "", workstream: str = "",
               worktree_path: str = "", branch: str = "", commit: str = "",
               holder: str = "", state: str = "PENDING") -> dict:
    now = time.time()
    return {
        "task_id": task_id,
        "state": state,
        "epoch": 1,
        "holder": holder,
        "owner": {
            "worker": holder,
            "session_id": session_id,
            "workstream": workstream,
            "worktree_path": worktree_path,
            "branch": branch,
            "commit": commit,
        },
        "heartbeat_at": now,
        "pid": None,
        "process_start": None,
        "created_at": now,
        "updated_at": now,
        "took_over_from": None,
        "checkpoints": [],
        "blockers": [],
        "history_refs": [],
    }


def validate(rec: dict) -> None:
    if not isinstance(rec, dict):
        raise ValueError("COORD_BAD_RECORD")
    if not rec.get("task_id"):
        raise ValueError("COORD_NO_TASK_ID")
    if rec.get("state") not in STATES:
        raise ValueError(f"COORD_BAD_STATE: {rec.get('state')}")
    try:
        int(rec.get("epoch", 0))
    except (TypeError, ValueError):
        raise ValueError("COORD_BAD_EPOCH")
