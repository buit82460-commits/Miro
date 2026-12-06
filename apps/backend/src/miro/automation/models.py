"""Automation Workflow 01 — domain models (M1).

State ownership (Gate 0A decision):
- WorkflowDefinition / WorkflowRevision / WorkflowRun / NodeRun /
  ScheduleDefinition (ref-only o M1) / ScheduleOccurrence (M2) /
  RunHistory thuoc **business domain** cua user, luu trong workflows.db.
- Project-dev History/Schedule (miro/history, miro/coord) KHONG dung lam
  RunHistory — chi shared primitives (atomic save, event, lock) duoc reuse.

Revision immutability: Run luu snapshot dinh nghia tai luc start; sua
Workflow sau do tao revision moi, khong lam lech Run dang chay.
"""
from __future__ import annotations

from datetime import datetime, timezone
from enum import StrEnum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

IDENTIFIER = r"^[A-Za-z0-9_-]{1,160}$"


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class NodeType(StrEnum):
    MANUAL = "manual"
    SCHEDULE = "schedule"
    INPUT = "input"
    NATIVE_TOOL = "native_tool"
    CONDITION = "condition"
    TRANSFORM = "transform"
    APPROVAL = "approval"
    OUTPUT = "output"
    AGENT_TASK = "agent_task"


class RunStatus(StrEnum):
    # P0 convergence: Workflow-owned orchestration states (workflows.db).
    # Khong dong nhat voi Business Task lifecycle — Run KHONG phai Task,
    # chi tuong quan qua related Task IDs khi shared contract san sang.
    QUEUED = "queued"
    RUNNING = "running"
    AWAITING_APPROVAL = "awaiting_approval"
    PAUSED = "paused"
    STOP_REQUESTED = "stop_requested"
    STOPPED = "stopped"
    COMPLETED = "completed"
    FAILED = "failed"
    UNKNOWN = "unknown"


class NodeRunStatus(StrEnum):
    PENDING = "pending"
    RUNNING = "running"
    AWAITING_APPROVAL = "awaiting_approval"
    SKIPPED = "skipped"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    UNKNOWN = "unknown"


class NodeDef(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(pattern=IDENTIFIER)
    type: NodeType
    title: str = Field(min_length=1, max_length=200)
    config: dict[str, Any] = Field(default_factory=dict)
    next: list[str] = Field(default_factory=list)
    on_failure: str = Field(default="halt", pattern=r"^(halt|skip|continue)$")


class WorkflowDef(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(pattern=IDENTIFIER)
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=5000)
    revision: int = Field(default=1, ge=1)
    active: bool = True
    nodes: list[NodeDef] = Field(default_factory=list)
    created_at: str = Field(default_factory=utc_now_iso)
    updated_at: str = Field(default_factory=utc_now_iso)


class WorkflowRun(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    workflow_id: str
    revision: int
    status: RunStatus = RunStatus.QUEUED
    trigger: str = "manual"
    started_at: str = Field(default_factory=utc_now_iso)
    finished_at: str | None = None
    error: dict[str, Any] | None = None


class NodeRun(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    run_id: str
    node_id: str
    node_type: str
    status: NodeRunStatus = NodeRunStatus.PENDING
    attempt: int = 0
    output: dict[str, Any] = Field(default_factory=dict)
    error: dict[str, Any] | None = None
    started_at: str | None = None
    finished_at: str | None = None
