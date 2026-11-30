"""Coord store: claim/mutate/transfer with DispatchLock + epoch + atomic_save.

Port semantics from dubtool shared/desktop_dispatch.py + shared/desktop_gate.py
+ shared/execution_policy.py::atomic_save (uuid tmp + fsync + replace + retry).
"""
from __future__ import annotations

import json
import os
import time
import uuid
from pathlib import Path

from miro.coord import paths as _paths
from miro.coord import record as _record
from miro.desktop.dispatch import DispatchLock


class CoordError(Exception):
    def __init__(self, code: str, message: str = ""):
        super().__init__(message or code)
        self.code = code


def _load(path: Path):
    try:
        with open(path, "r", encoding="utf-8-sig") as f:
            return json.load(f)
    except (FileNotFoundError, ValueError):
        return None


def _atomic_save(path: Path, value: dict) -> None:
    """dubtool atomic_save: uuid tmp + fsync + replace + retry PermissionError."""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + "." + uuid.uuid4().hex + ".tmp")
    try:
        with tmp.open("w", encoding="utf-8") as stream:
            json.dump(value, stream, ensure_ascii=False, allow_nan=False)
            stream.flush()
            os.fsync(stream.fileno())
        for attempt in range(7):
            try:
                tmp.replace(path)
                break
            except PermissionError:
                if attempt == 6:
                    raise
                time.sleep(min(0.1, 0.01 * 2 ** attempt))
    finally:
        if tmp.exists():
            try:
                tmp.unlink()
            except OSError:
                pass


def task_path(task_id: str, base: Path | None = None) -> Path:
    safe = "".join(c if (c.isalnum() or c in "-_") else "_" for c in str(task_id))
    return _paths.tasks_dir(base) / f"{safe}.json"


def claim(task_id: str, *, holder: str = "", session_id: str = "",
          workstream: str = "", worktree_path: str = "",
          branch: str = "", commit: str = "",
          base: Path | None = None) -> dict:
    """Atomic claim via O_CREAT|O_EXCL. Loser gets UNRECONCILED_ATTEMPT."""
    _paths.ensure_layout(base)
    path = task_path(task_id, base)
    rec = _record.new_record(task_id, session_id=session_id,
                             workstream=workstream,
                             worktree_path=worktree_path or str(Path.cwd()),
                             branch=branch, commit=commit, holder=holder)
    payload = json.dumps(rec, ensure_ascii=False).encode("utf-8")
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL
    try:
        fd = os.open(str(path), flags, 0o644)
    except FileExistsError:
        raise CoordError("UNRECONCILED_ATTEMPT",
                         f"task {task_id} already claimed; read, never overwrite")
    try:
        os.write(fd, payload)
        os.fsync(fd)
    finally:
        os.close(fd)
    _append_history(base, {"event": "claimed", "task_id": task_id,
                           "holder": holder, "at": time.time()})
    return rec


def read(task_id: str, base: Path | None = None) -> dict | None:
    rec = _load(task_path(task_id, base))
    return rec


def mutate(task_id: str, worker: str, worker_epoch: int, fn,
           base: Path | None = None):
    """Run fn(record)->record under global lock with fresh epoch re-read."""
    root = _paths.ensure_layout(base)
    with DispatchLock(_paths.global_lock_path(root)):
        path = task_path(task_id, root)
        rec = _load(path)
        if rec is None:
            raise CoordError("TASK_NOT_FOUND", task_id)
        if int(rec.get("epoch", 0)) != int(worker_epoch):
            raise CoordError("STALE_EPOCH",
                             f"worker {worker_epoch} != current {rec.get('epoch')}")
        _record.validate(rec)
        out = fn(dict(rec))
        _record.validate(out)
        out["updated_at"] = time.time()
        _atomic_save(path, out)
        return out


def heartbeat(task_id: str, worker: str, worker_epoch: int,
              base: Path | None = None) -> dict:
    def _fn(rec):
        rec["heartbeat_at"] = time.time()
        return rec
    return mutate(task_id, worker, worker_epoch, _fn, base)


def transfer(task_id: str, worker: str, worker_epoch: int, new_holder: str,
             base: Path | None = None) -> dict:
    """Explicit holder handoff: epoch bump. Silence alone never transfers."""
    def _fn(rec):
        rec["epoch"] = int(rec.get("epoch", 0)) + 1
        rec["took_over_from"] = rec.get("holder")
        rec["holder"] = new_holder
        rec["owner"]["worker"] = new_holder
        return rec
    out = mutate(task_id, worker, worker_epoch, _fn, base)
    _append_history(base, {"event": "transferred", "task_id": task_id,
                           "from": worker, "to": new_holder,
                           "epoch": out["epoch"], "at": time.time()})
    return out


def takeover(task_id: str, worker: str, *, pid_dead: bool,
             base: Path | None = None) -> dict:
    """Take over only with proven owner death. Silence alone is NOT proof."""
    if not pid_dead:
        raise CoordError("OWNERSHIP_UNKNOWN",
                         "cannot prove owner dead; takeover denied")
    root = _paths.ensure_layout(base)
    with DispatchLock(_paths.global_lock_path(root)):
        path = task_path(task_id, root)
        rec = _load(path)
        if rec is None:
            raise CoordError("TASK_NOT_FOUND", task_id)
        rec["epoch"] = int(rec.get("epoch", 0)) + 1
        rec["took_over_from"] = rec.get("holder")
        rec["holder"] = worker
        rec["owner"]["worker"] = worker
        rec["updated_at"] = time.time()
        _record.validate(rec)
        _atomic_save(path, rec)
        _append_history(base, {"event": "takeover", "task_id": task_id,
                               "by": worker, "epoch": rec["epoch"],
                               "at": time.time()})
        return rec


def set_state(task_id: str, worker: str, worker_epoch: int, state: str,
              base: Path | None = None) -> dict:
    def _fn(rec):
        rec["state"] = state
        return rec
    out = mutate(task_id, worker, worker_epoch, _fn, base)
    _append_history(base, {"event": "state", "task_id": task_id,
                           "state": state, "by": worker, "at": time.time()})
    return out


def checkpoint(task_id: str, worker: str, worker_epoch: int, note: dict,
               base: Path | None = None) -> dict:
    def _fn(rec):
        rec.setdefault("checkpoints", []).append({**note, "at": time.time(),
                                                  "epoch": rec.get("epoch")})
        return rec
    return mutate(task_id, worker, worker_epoch, _fn, base)


def report_blocker(task_id: str, detail: dict,
                   base: Path | None = None) -> Path:
    root = _paths.ensure_layout(base)
    ts = int(time.time())
    safe = "".join(c if (c.isalnum() or c in "-_") else "_" for c in str(task_id))
    path = _paths.blockers_dir(root) / f"{safe}-{ts}.json"
    _atomic_save(path, {"task_id": task_id, "at": time.time(),
                        "detail": detail})
    return path


def _append_history(base: Path | None, event: dict) -> None:
    root = base or _paths.coord_dir()
    line = json.dumps(event, ensure_ascii=False)
    idx = root / "history-index.jsonl"
    try:
        idx.parent.mkdir(parents=True, exist_ok=True)
        with open(idx, "a", encoding="utf-8") as f:
            f.write(line + "\n")
    except OSError:
        pass


def list_tasks(base: Path | None = None) -> list[dict]:
    root = _paths.ensure_layout(base)
    out = []
    for p in sorted(_paths.tasks_dir(root).glob("*.json")):
        rec = _load(p)
        if isinstance(rec, dict):
            out.append(rec)
    return out
