"""Defer queue bền (cross-day carryover persistence).

reconcile_queue previously lived inside the day plan and was lost on rebuild
unless the caller carried over. This module persists deferred items in
var/schedule-defer.jsonl (append-only) so a new day can requeue them.
"""
from __future__ import annotations

import json
import os
from pathlib import Path

from miro.publishing.publisher import atomic_save, load_json_if_exists


def defer_path(var_dir=None) -> Path:
    var = Path(var_dir or os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    return var / "schedule-defer.jsonl"


def defer(item: dict, var_dir=None) -> None:
    path = defer_path(var_dir)
    path.parent.mkdir(parents=True, exist_ok=True)
    line = json.dumps({**item, "deferred": True}, ensure_ascii=False)
    with open(path, "a", encoding="utf-8") as f:
        f.write(line + "\n")


def pending(var_dir=None, limit: int = 500) -> list[dict]:
    path = defer_path(var_dir)
    if not path.exists():
        return []
    try:
        lines = path.read_text(encoding="utf-8").splitlines()
    except OSError:
        return []
    out = []
    for line in lines[-limit:]:
        try:
            item = json.loads(line)
        except ValueError:
            continue
        if isinstance(item, dict) and not item.get("consumed"):
            out.append(item)
    return out


def consume(fingerprint: str, var_dir=None) -> None:
    """Mark consumed by appending a tombstone (append-only, no rewrite)."""
    path = defer_path(var_dir)
    path.parent.mkdir(parents=True, exist_ok=True)
    line = json.dumps({"fingerprint": fingerprint, "consumed": True},
                      ensure_ascii=False)
    with open(path, "a", encoding="utf-8") as f:
        f.write(line + "\n")
