"""Coordination state (Workstream D): single source of truth for task ownership.

SSoT lives OUTSIDE any repo/worktree so all agents share one state:
  MIRO_COORD_DIR env -> else C:\\Miro\\var\\coord

Layout:
  coord/tasks/<task-id>.json   one file per task (claim via O_CREAT|O_EXCL)
  coord/locks/coord.lock        global dispatch lock
  coord/blockers/<task>-<ts>.json  blocker records (never auto-resume)
  coord/history-index.jsonl     append-only event log (backfill + runtime)

Rules (from TEAM E, ported from dubtool):
- claim = atomic O_EXCL create; loser gets UNRECONCILED_ATTEMPT, never overwrites.
- every mutate = DispatchLock + re-read epoch inside lock + atomic_save (uuid tmp).
- heartbeat is liveness hint, NOT takeover right; takeover needs holder
  transfer (epoch bump) or proven owner death + epoch bump with took_over_from.
- crash/interrupt -> BLOCKED + reconcile-readonly, never auto-resume/replay.
"""
from __future__ import annotations

from miro.coord import paths, record, store

__all__ = ["paths", "record", "store"]
