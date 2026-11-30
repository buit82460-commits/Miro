"""History router: GET /history (day view), GET /history/task/{id} (task view).

Read-only. No writes, no state mutations.
"""
from __future__ import annotations

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/history", tags=["history"])


def _store():
    from miro.main import _task_store as _s
    return _s


@router.get("")
def history_day(date: str = "", limit: int = 50) -> dict:
    from miro.history import projection as _p
    if not date:
        from datetime import datetime as _dt, timedelta as _td, timezone as _tz
        date = _dt.now(_tz(_td(hours=7))).date().isoformat()
    return _p.daily(date, _store(), limit)


@router.get("/task/{task_id}")
def history_task(task_id: str) -> dict:
    from miro.history import projection as _p
    from miro.coord import store as _c
    if _c.read(task_id) is None:
        raise HTTPException(status_code=404, detail="TASK_NOT_FOUND")
    return _p.summarize(task_id, _store())


class ClaimRequest(BaseModel):
    task_id: str
    holder: str = ""
    session_id: str = ""
    workstream: str = ""
    branch: str = ""
    commit: str = ""


@router.post("/claim")
def history_claim(body: ClaimRequest) -> dict:
    """Claim a task id (O_EXCL). Loser gets 409 UNRECONCILED_ATTEMPT."""
    from miro.coord import store as _c
    try:
        rec = _c.claim(body.task_id, holder=body.holder or "unknown",
                       session_id=body.session_id,
                       workstream=body.workstream,
                       branch=body.branch, commit=body.commit)
    except _c.CoordError as exc:
        raise HTTPException(status_code=409, detail=exc.code) from None
    return {"task_id": rec["task_id"], "epoch": rec["epoch"],
            "holder": rec["holder"], "state": rec["state"]}


class MutateRequest(BaseModel):
    worker: str = ""
    epoch: int = 1
    state: str | None = None
    heartbeat: bool = False
    transfer_to: str | None = None
    checkpoint: dict | None = None


@router.post("/task/{task_id}/mutate")
def history_mutate(task_id: str, body: MutateRequest) -> dict:
    from miro.coord import store as _c
    try:
        if body.transfer_to:
            rec = _c.transfer(task_id, body.worker, body.epoch,
                              body.transfer_to)
        elif body.heartbeat:
            rec = _c.heartbeat(task_id, body.worker, body.epoch)
        elif body.checkpoint is not None:
            rec = _c.checkpoint(task_id, body.worker, body.epoch,
                                body.checkpoint)
        elif body.state:
            rec = _c.set_state(task_id, body.worker, body.epoch, body.state)
        else:
            raise HTTPException(status_code=400, detail="NOTHING_TO_DO")
    except _c.CoordError as exc:
        code = 409 if exc.code in ("STALE_EPOCH", "UNRECONCILED_ATTEMPT",
                                   "OWNERSHIP_UNKNOWN") else 404
        raise HTTPException(status_code=code, detail=exc.code) from None
    return {"task_id": rec["task_id"], "epoch": rec["epoch"],
            "holder": rec["holder"], "state": rec["state"]}
