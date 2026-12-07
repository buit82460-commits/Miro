"""Automation Workflow 01 — REST router (M1).

CRUD Definition/Revision + start/stop/approve/retry/status + run history.
Run that qua engine (khong mock). Chua co: schedule dispatch (M2),
agent_task (Batch01).
"""
from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from ..automation.service import WorkflowError

router = APIRouter(prefix="/workflows", tags=["workflows"])


def _svc(request: Request):
    return request.app.state.workflow_service


def _eng(request: Request):
    return request.app.state.workflow_engine


def _err(exc: WorkflowError):
    status = 404 if exc.code in ("WORKFLOW_NOT_FOUND", "REVISION_NOT_FOUND",
                                 "RUN_NOT_FOUND") else 409
    legacy = {"code": exc.code, "message": exc.message}
    return JSONResponse(status_code=status,
                        content={"detail": legacy, "ok": False,
                                 "error": legacy})


class StartBody(BaseModel):
    inputs: dict = {}
    trigger: str = "manual"
    idempotency_key: str | None = None


class ApproveBody(BaseModel):
    node_id: str
    approved: bool = True


@router.get("")
def list_wf(request: Request):
    try:
        return _svc(request).list()
    except WorkflowError as exc:
        return _err(exc)


@router.post("", status_code=201)
def create_wf(payload: dict, request: Request):
    try:
        return _svc(request).create(payload)
    except WorkflowError as exc:
        return _err(exc)


@router.get("/{wid}")
def get_wf(wid: str, request: Request):
    try:
        return _svc(request).get(wid)
    except WorkflowError as exc:
        return _err(exc)


@router.put("/{wid}")
def update_wf(wid: str, payload: dict, request: Request):
    try:
        return _svc(request).update(wid, payload)
    except WorkflowError as exc:
        return _err(exc)


@router.delete("/{wid}")
def delete_wf(wid: str, request: Request):
    try:
        _svc(request).delete(wid)
        return {"ok": True}
    except WorkflowError as exc:
        return _err(exc)


@router.get("/{wid}/revisions/{rev}")
def get_rev(wid: str, rev: int, request: Request):
    try:
        return _svc(request).get_revision(wid, rev)
    except WorkflowError as exc:
        return _err(exc)


@router.post("/{wid}/runs", status_code=201)
def start_run(wid: str, body: StartBody, request: Request):
    try:
        return _eng(request).start(wid, body.inputs, body.trigger,
                                    body.idempotency_key)
    except WorkflowError as exc:
        return _err(exc)


@router.get("/runs/{rid}")
def run_status(rid: str, request: Request):
    try:
        return _eng(request).status(rid)
    except WorkflowError as exc:
        return _err(exc)


@router.post("/runs/{rid}/stop")
def run_stop(rid: str, request: Request):
    try:
        return _eng(request).stop(rid)
    except WorkflowError as exc:
        return _err(exc)


@router.post("/runs/{rid}/approve")
def run_approve(rid: str, body: ApproveBody, request: Request):
    try:
        return _eng(request).approve(rid, body.node_id, body.approved)
    except WorkflowError as exc:
        return _err(exc)


@router.post("/runs/{rid}/retry")
def run_retry(rid: str, body: dict, request: Request):
    try:
        return _eng(request).retry_node(rid, str(body.get("node_id", "")))
    except WorkflowError as exc:
        return _err(exc)


@router.get("/{wid}/runs")
def list_runs(wid: str, request: Request, limit: int = 50):
    try:
        _svc(request).get(wid)
        return request.app.state.workflow_store.list_runs(wid, limit)
    except WorkflowError as exc:
        return _err(exc)


@router.get("/nodes/types")
def node_types(request: Request):
    return [{"type": t.type, "title": t.title,
             "side_effect": t.side_effect,
             "requires_approval": t.requires_approval,
             "timeout_s": t.timeout_s, "max_retries": t.max_retries,
             "description": t.description}
            for t in _svc(request).registry._types.values()]


def _no_approval_nodes():
    raise HTTPException(status_code=501, detail="APPROVAL_UI_FOLLOWUP")
