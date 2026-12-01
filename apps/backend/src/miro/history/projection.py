"""History projection: merge TaskStore events + coord index + post truth.

Read-only. Every item carries its source reference.
"""
from __future__ import annotations

import json
from pathlib import Path

from miro.coord import paths as _coord_paths


def coord_events(limit: int = 200) -> list[dict]:
    """Read coord/history-index.jsonl tail (newest last)."""
    idx = (_coord_paths.coord_dir()) / "history-index.jsonl"
    try:
        lines = idx.read_text(encoding="utf-8").splitlines()
    except OSError:
        return []
    out = []
    for line in lines[-max(1, limit):]:
        try:
            out.append(json.loads(line))
        except ValueError:
            continue
    return out


def task_events(store, task_id: str) -> list[dict]:
    """TaskStore.events passthrough with source tag."""
    rows = store.events(task_id)
    return [{**r, "provenance": "taskstore.events"} for r in rows]


def summarize(task_id: str, store=None, limit: int = 200) -> dict:
    """One task view: coord record + task events + coord lifecycle events."""
    from miro.coord import store as _cstore

    rec = _cstore.read(task_id)
    events = task_events(store, task_id) if store is not None else []
    lifecycle = [e for e in coord_events(limit)
                 if e.get("task_id") == task_id]
    return {
        "task_id": task_id,
        "coord": rec,
        "task_events": events,
        "lifecycle": lifecycle,
        "provenance": ["coord/tasks", "taskstore.events",
                       "coord/history-index.jsonl"],
    }


def daily(date_str: str, store=None, limit: int = 200) -> dict:
    """Day view: coord events filtered by date prefix in `at` epoch? No —
    coord stores epoch seconds. Filter by local date conversion here."""
    from datetime import datetime, timedelta, timezone as _tz
    tz = _tz(timedelta(hours=7))
    items = []
    for e in coord_events(limit * 5):
        try:
            day = datetime.fromtimestamp(float(e.get("at", 0)), tz).date().isoformat()
        except (TypeError, ValueError):
            continue
        if day == date_str:
            items.append(e)
    recent = []
    if store is not None:
        try:
            recent = store.recent(min(limit, 100))
        except Exception:
            recent = []
    return {"date": date_str, "coord_events": items[-limit:],
            "recent_tasks": recent,
            "provenance": ["coord/history-index.jsonl", "taskstore.recent"]}
