"""Automation Workflow 01 — definition service (M1).

Validation: required inputs, edges hop le, cycle policy (M1: chi linear/DAG
don gian, tu choi cycle), type check qua NodeRegistry.
"""
from __future__ import annotations

import copy
import uuid
from typing import Any

from . import nodes as _nodes
from .models import NodeDef, WorkflowDef, utc_now_iso


class WorkflowError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


class WorkflowService:
    def __init__(self, store, registry=None):
        self.store = store
        self.registry = registry or _nodes.default_node_registry()

    # ---- validation ----
    def validate(self, payload: dict) -> WorkflowDef:
        try:
            wf = WorkflowDef.model_validate(payload)
        except Exception as exc:
            raise WorkflowError("INVALID_WORKFLOW", str(exc)) from None
        ids = [n.id for n in wf.nodes]
        if len(ids) != len(set(ids)):
            raise WorkflowError("INVALID_GRAPH", "Trung node id.")
        known = set(self.registry.names())
        edges: dict[str, list[str]] = {}
        for n in wf.nodes:
            if n.type.value not in known:
                raise WorkflowError("UNKNOWN_NODE_TYPE",
                                    f"Node '{n.id}' type '{n.type}' chua dang ky.")
            for nxt in n.next:
                if nxt not in ids:
                    raise WorkflowError("INVALID_EDGE",
                                        f"Node '{n.id}' tro toi '{nxt}' khong ton tai.")
            edges[n.id] = list(n.next)
        if self._has_cycle(ids, edges):
            raise WorkflowError("CYCLE_DENIED",
                                "M1 chi cho phep DAG khong cycle.")
        if wf.nodes:
            kinds = {n.type.value for n in wf.nodes}
            if "schedule" in kinds and "manual" in kinds:
                raise WorkflowError("MIXED_TRIGGER",
                                    "Mot workflow chi 1 loai trigger o M1.")
        return wf

    @staticmethod
    def _has_cycle(ids: list[str], edges: dict[str, list[str]]) -> bool:
        color: dict[str, int] = {}
        def visit(u: str) -> bool:
            color[u] = 1
            for v in edges.get(u, []):
                c = color.get(v, 0)
                if c == 1:
                    return True
                if c == 0 and visit(v):
                    return True
            color[u] = 2
            return False
        return any(visit(i) for i in ids if color.get(i, 0) == 0)

    # ---- CRUD ----
    def create(self, payload: dict) -> dict:
        data = dict(payload)
        data.setdefault("id", "wf-" + uuid.uuid4().hex[:8])
        data["revision"] = 1
        wf = self.validate(data)
        rec = wf.model_dump(mode="json")
        self.store.upsert_def(rec)
        self.store.save_revision(rec)
        return copy.deepcopy(rec)

    def get(self, wid: str) -> dict:
        rec = self.store.get_def(wid)
        if rec is None:
            raise WorkflowError("WORKFLOW_NOT_FOUND", "Workflow khong ton tai.")
        return rec

    def list(self) -> list[dict]:
        return self.store.list_defs()

    def update(self, wid: str, payload: dict) -> dict:
        cur = self.get(wid)
        data = dict(payload)
        data["id"] = wid
        data["revision"] = int(cur["revision"]) + 1
        data["created_at"] = cur["created_at"]
        data["updated_at"] = utc_now_iso()
        wf = self.validate(data)
        rec = wf.model_dump(mode="json")
        self.store.upsert_def(rec)
        self.store.save_revision(rec)
        return copy.deepcopy(rec)

    def delete(self, wid: str) -> None:
        runs = self.store.list_runs(wid, limit=1)
        if runs:
            raise WorkflowError("WORKFLOW_HAS_RUNS",
                                "Khong xoa workflow da co run (giữ lich sử).")
        if not self.store.delete_def(wid):
            raise WorkflowError("WORKFLOW_NOT_FOUND", "Workflow khong ton tai.")

    def get_revision(self, wid: str, rev: int) -> dict:
        rec = self.store.get_revision(wid, rev)
        if rec is None:
            raise WorkflowError("REVISION_NOT_FOUND", "Revision khong ton tai.")
        return rec
