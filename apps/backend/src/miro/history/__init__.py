"""History projection (Workstream D): READ-ONLY view over existing sources.

No new tables at v1. Gathers:
- TaskStore.events (pipeline events) via GET /tasks/{id}/events path
- publication + journal (post truth) via platforms history
- coord/history-index.jsonl (task lifecycle events: claimed/transferred/state)

Unified query: GET /history?date=&account=&platform=&task_id=
Returns summary list with source refs, never copies truth.
"""
from __future__ import annotations
