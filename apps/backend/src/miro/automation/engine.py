"""Automation Workflow 01 — execution engine MVP (M1).

- Graph: dependency resolution theo `next` edges, sequential; bounded
  parallel KHONG lam o M1 (chi 1 nhanh linear/DAG don).
- Snapshot/revision binding: Run luu snapshot dinh nghia luc start.
- Node handlers that: input, transform, condition, output, native_tool
  (read-only qua agent ToolRegistry — mutating bi deny o M1), manual
  (no-op trigger), approval (pause doi PermissionStore grant).
- Side-effect nodes KHONG auto-retry khi UNKNOWN.
- Evidence: moi NodeRun luu output da loc secret (bo key/token/secret).
- Su dung PermissionStore hien co cho approval. Khong bypass TaskService,
  Gateway, PermissionStore. Khong thuc thi AI-generated code.
"""
from __future__ import annotations

import copy
import re
import uuid
from typing import Any

from .models import (NodeRun, NodeRunStatus, RunStatus, WorkflowRun,
                     utc_now_iso)
from .service import WorkflowError, WorkflowService
from miro.agent.capability import invoke_capability

_SENSITIVE_RE = re.compile(r"(key|token|secret|password|credential)", re.I)


def _scrub(value: Any) -> Any:
    if isinstance(value, dict):
        return {k: ("***" if _SENSITIVE_RE.search(str(k)) else _scrub(v))
                for k, v in value.items()}
    if isinstance(value, list):
        return [_scrub(v) for v in value]
    if isinstance(value, str) and len(value) > 2000:
        return value[:2000] + "…[truncated]"
    return value


def _resolve_path(context: dict, path: str) -> Any:
    cur: Any = context
    for part in path.split("."):
        if isinstance(cur, dict) and part in cur:
            cur = cur[part]
        else:
            raise WorkflowError("UNRESOLVED_PATH",
                                f"Khong giai duoc '{path}'.")
    return cur


def _render_template(text: str, context: dict) -> str:
    def _rep(m):
        try:
            v = _resolve_path(context, m.group(1).strip())
        except WorkflowError:
            return m.group(0)
        return str(v)
    return re.sub(r"\{\{\s*([^}]+?)\s*\}\}", _rep, text)


class Engine:
    def __init__(self, store, service: WorkflowService,
                 permissions=None, tools=None,
                 capability_handlers: dict | None = None):
        self.store = store
        self.service = service
        self.permissions = permissions
        self.tools = tools
        # Handler that cho native_tool, do caller inject (cung LibraryService
        # instance voi production — khong tao runtime thu hai). None =
        # chua wiring -> native that tra BLOCKED trung thuc.
        self.capability_handlers = dict(capability_handlers or {})

    # ---- start ----
    def start(self, workflow_id: str, inputs: dict | None = None,
              trigger: str = "manual",
              idempotency_key: str | None = None) -> dict:
        rec = self.service.get(workflow_id)
        rev = self.service.get_revision(workflow_id, rec["revision"])
        if not rec.get("active", True):
            raise WorkflowError("WORKFLOW_PAUSED", "Workflow dang pause.")
        trig_kinds = {n["type"] for n in rev["nodes"]}
        if trigger == "manual" and "schedule" in trig_kinds:
            raise WorkflowError("TRIGGER_MISMATCH",
                                "Workflow schedule-only, khong start manual.")
        # Duplicate prevention: client_ref luu trong snapshot (ten field
        # tranh regex scrub key/token/secret o store). Khong migration DB.
        if idempotency_key:
            dup = self._find_by_client_ref(workflow_id, rev["revision"],
                                           idempotency_key)
            if dup is not None:
                return self.status(dup)
        rid = "wfr-" + uuid.uuid4().hex[:8]
        run = WorkflowRun(id=rid, workflow_id=workflow_id,
                          revision=rev["revision"], trigger=trigger,
                          status=RunStatus.RUNNING)
        snap = {"id": rid, "workflow_id": workflow_id,
                "revision": rev["revision"], "trigger": trigger,
                "definition": rev,
                "context": {"input": dict(inputs or {})},
                "node_index": 0, "current": self._entry(rev),
                "started_at": run.started_at}
        if idempotency_key:
            snap["client_ref"] = idempotency_key
        self.store.upsert_run(run.model_dump(mode="json"), snap)
        self._advance(rid)
        return self.status(rid)

    def _find_by_client_ref(self, workflow_id: str, revision: int,
                            ref: str) -> str | None:
        for r in self.store.list_runs(workflow_id, limit=50):
            if (r.get("revision") == revision
                    and r.get("client_ref") == ref):
                return r.get("id")
        return None

    def _entry(self, rev: dict) -> str | None:
        nodes = rev.get("nodes", [])
        if not nodes:
            return None
        pointed = {n for nd in nodes for n in nd.get("next", [])}
        for nd in nodes:
            if nd["id"] not in pointed:
                return nd["id"]
        return nodes[0]["id"]

    # ---- status/history ----
    def status(self, run_id: str) -> dict:
        got = self.store.get_run(run_id)
        if got is None:
            raise WorkflowError("RUN_NOT_FOUND", "Run khong ton tai.")
        _, snap = got
        nodes = self.store.list_node_runs(run_id)
        return {**copy.deepcopy(snap), "status": got[0]["status"],
                "node_runs": nodes}

    # ---- stop ----
    def stop(self, run_id: str) -> dict:
        got = self.store.get_run(run_id)
        if got is None:
            raise WorkflowError("RUN_NOT_FOUND", "Run khong ton tai.")
        rec, snap = got
        if rec["status"] in ("completed", "failed", "stopped"):
            return self.status(run_id)
        rec["status"] = "stopped"
        rec["finished_at"] = utc_now_iso()
        snap["status"] = "stopped"
        snap["finished_at"] = rec["finished_at"]
        self.store.upsert_run(rec, snap)
        return self.status(run_id)

    # ---- approve ----
    def approve(self, run_id: str, node_id: str, approved: bool,
               approved_by: str = "user") -> dict:
        got = self.store.get_run(run_id)
        if got is None:
            raise WorkflowError("RUN_NOT_FOUND", "Run khong ton tai.")
        rec, snap = got
        if rec["status"] != "awaiting_approval":
            raise WorkflowError("NOT_AWAITING_APPROVAL",
                                "Run khong o trang thai doi duyet.")
        pend = snap.get("pending_approval") or {}
        if pend.get("node_id") != node_id:
            raise WorkflowError("APPROVAL_MISMATCH",
                                "Duyet sai node đang cho.")
        if self.permissions is not None:
            try:
                if approved:
                    self.permissions.grant(run_id, 0, scope="workflow",
                                           revision=snap["revision"],
                                           approved_by=approved_by)
                else:
                    try:
                        self.permissions.revoke(run_id, 0)
                    except Exception:
                        pass
            except Exception as exc:
                raise WorkflowError("APPROVAL_STORE_ERROR", str(exc)) from None
        snap.pop("pending_approval", None)
        if not approved:
            rec["status"] = "failed"
            rec["finished_at"] = utc_now_iso()
            snap["status"] = "failed"
            snap["finished_at"] = rec["finished_at"]
            snap["error"] = {"code": "APPROVAL_DENIED",
                             "message": "Bi tu choi tai approval gate."}
            self._mark_node(run_id, node_id, "failed",
                            snap["error"])
            self.store.upsert_run(rec, snap)
            return self.status(run_id)
        rec["status"] = "running"
        snap["status"] = "running"
        self.store.upsert_run(rec, snap)
        self._advance(run_id)
        return self.status(run_id)

    # ---- core loop ----
    def _advance(self, run_id: str) -> None:
        got = self.store.get_run(run_id)
        if got is None:
            return
        rec, snap = got
        if rec["status"] in ("completed", "failed", "stopped",
                             "awaiting_approval"):
            return
        nodes = {n["id"]: n for n in snap["definition"]["nodes"]}
        cur = snap.get("current")
        guard = 0
        while cur and guard < 100:
            guard += 1
            nd = nodes.get(cur)
            if nd is None:
                break
            outcome = self._exec_node(run_id, nd, snap)
            if outcome == "pause":
                rec["status"] = "awaiting_approval"
                snap["status"] = "awaiting_approval"
                self.store.upsert_run(rec, snap)
                return
            if outcome == "halt":
                rec["status"] = "failed"
                rec["finished_at"] = utc_now_iso()
                snap["status"] = "failed"
                snap["finished_at"] = rec["finished_at"]
                self.store.upsert_run(rec, snap)
                return
            nxt = self._next(nd, snap, outcome)
            snap["current"] = nxt
            snap["node_index"] = snap.get("node_index", 0) + 1
            cur = nxt
            if cur is None:
                rec["status"] = "completed"
                rec["finished_at"] = utc_now_iso()
                snap["status"] = "completed"
                snap["finished_at"] = rec["finished_at"]
                self.store.upsert_run(rec, snap)
                return
        self.store.upsert_run(rec, snap)

    def _next(self, nd: dict, snap: dict, outcome: Any) -> str | None:
        nxt = nd.get("next", [])
        if nd["type"] == "condition":
            branches = (nd.get("config") or {}).get("branches", [])
            pick = str(outcome) if isinstance(outcome, str) else ""
            for b in branches:
                if str(b.get("when", "")) == pick and b.get("goto"):
                    return b["goto"]
            return nxt[0] if nxt else None
        if not nxt:
            return None
        if len(nxt) == 1:
            return nxt[0]
        return nxt[0]

    def _mark_node(self, run_id: str, node_id: str, status: str,
                   error: dict | None = None,
                   output: dict | None = None) -> None:
        nr = NodeRun(id=f"{run_id}:{node_id}", run_id=run_id,
                     node_id=node_id, node_type="",
                     status=NodeRunStatus(status),
                     output=_scrub(output or {}), error=error,
                     finished_at=utc_now_iso())
        self.store.upsert_node_run(nr.model_dump(mode="json"))

    def _exec_node(self, run_id: str, nd: dict, snap: dict) -> Any:
        nid, ntype = nd["id"], nd["type"]
        cfg = nd.get("config") or {}
        ctx = snap.get("context", {})
        started = utc_now_iso()
        nr = NodeRun(id=f"{run_id}:{nid}", run_id=run_id, node_id=nid,
                     node_type=ntype, status=NodeRunStatus.RUNNING,
                     started_at=started)
        self.store.upsert_node_run(nr.model_dump(mode="json"))
        try:
            out = self._handle(ntype, cfg, ctx, snap, nid)
        except _PauseSignal:
            self._mark_update(run_id, nid, ntype, "awaiting_approval",
                              None, {"paused": True}, started)
            return "pause"
        except WorkflowError as exc:
            err = {"code": exc.code, "message": exc.message}
            policy = nd.get("on_failure", "halt")
            if policy == "halt" or ntype in ("approval", "native_tool"):
                self._mark_node(run_id, nid, "failed", err)
                snap["error"] = err
                self._mark_update(run_id, nid, ntype, "failed", err, None,
                                  started)
                return "halt"
            self._mark_node(run_id, nid, "failed", err)
            self._mark_update(run_id, nid, ntype, "failed", err, None,
                              started)
            if policy == "skip":
                return "__skip__"
            return "halt"
        self._mark_update(run_id, nid, ntype, "succeeded", None, out,
                          started)
        if ntype == "__pause__":
            return "pause"
        ctx_key = cfg.get("as", nid)
        snap.setdefault("context", {})[ctx_key] = out
        return out if ntype == "condition" else "__ok__"

    def _mark_update(self, run_id, node_id, ntype, status, error, output,
                     started):
        if not isinstance(output, dict):
            output = {"result": output}
        nr = NodeRun(id=f"{run_id}:{node_id}", run_id=run_id,
                     node_id=node_id, node_type=ntype,
                     status=NodeRunStatus(status),
                     output=_scrub(output or {}), error=error,
                     started_at=started, finished_at=utc_now_iso())
        self.store.upsert_node_run(nr.model_dump(mode="json"))

    def _handle(self, ntype: str, cfg: dict, ctx: dict, snap: dict,
                nid: str) -> Any:
        if ntype == "manual":
            return {"triggered": True}
        if ntype == "input":
            return ctx.get("input", {})
        if ntype == "transform":
            template = cfg.get("template", {})
            if isinstance(template, dict):
                return {k: (_render_template(v, ctx) if isinstance(v, str)
                            else v) for k, v in template.items()}
            if isinstance(template, str):
                return {"text": _render_template(template, ctx)}
            raise WorkflowError("INVALID_CONFIG", "Transform can template.")
        if ntype == "condition":
            expr = str(cfg.get("expression", ""))
            m = re.match(r"^\s*([\w.]+)\s*==\s*[\"']?(.*?)[\"']?\s*$", expr)
            if not m:
                raise WorkflowError("INVALID_CONFIG",
                                    "Condition chi ho tro '<path> == <value>'.")
            try:
                actual = _resolve_path(ctx, m.group(1))
            except WorkflowError:
                actual = None
            return "true" if str(actual) == m.group(2) else "false"
        if ntype == "output":
            keep = cfg.get("keep", [])
            if keep:
                return {k: ctx.get(k) for k in keep if k in ctx}
            return {"context_keys": sorted(ctx.keys())}
        if ntype == "approval":
            snap["pending_approval"] = {"node_id": nid,
                                       "requested_at": utc_now_iso()}
            if self.permissions is not None:
                try:
                    self.permissions.check(snap.get("id", ""), 0,
                                           scope="workflow",
                                           revision=snap["revision"])
                    snap.pop("pending_approval", None)
                    return {"pre_approved": True}
                except Exception:
                    pass
            raise _PauseSignal()
        if ntype == "native_tool":
            tool = str(cfg.get("tool", ""))
            if not tool:
                raise WorkflowError("INVALID_CONFIG",
                                    "native_tool can 'tool'.")
            if self.tools is None:
                raise WorkflowError("NO_TOOL_REGISTRY",
                                    "Chua co tool registry.")
            try:
                spec = self.tools.get(tool)
            except KeyError:
                raise WorkflowError("UNKNOWN_TOOL",
                                    f"Tool '{tool}' chua dang ky.") from None
            if spec.mutating and self.permissions is None:
                raise WorkflowError("MUTATING_DENIED_M1",
                                    f"Tool '{tool}' mutating: M1 deny, can approval flow M2.")
            return self._invoke_native(snap.get("id", ""), snap, nid,
                                      tool, spec, cfg)
        if ntype == "schedule":
            raise WorkflowError("NOT_SUPPORTED_M1",
                                "Schedule dispatch thuoc M2.")
        if ntype == "agent_task":
            raise WorkflowError("NOT_SUPPORTED_M1",
                                "Agent task doi contract Batch01.")
        raise WorkflowError("UNKNOWN_NODE_TYPE", f"Type '{ntype}' la.")

    def _invoke_native(self, run_id: str, snap: dict, nid: str,
                       tool: str, spec, cfg: dict) -> dict:
        """native_tool qua shared execution boundary (invoke_capability).

        - Identity: task_id namespaced `wf-run:<run_id>` (KHONG dung run_id
          tran — contract cam merge namespace voi task-*/conv-*).
          item_index = node_index de tach namespace them mot lop.
          Approval workflow (scope='workflow', task_id=run_id) KHONG
          tu dong grant cho native — mutating doi grant rieng dung
          scope cua ToolSpec tren namespaced task_id.
        - Scope/revision tu ToolSpec binding; correlation_id run:node
          chi de lien ket, khong thay admission.
        - Read-only khong can approval (giong AgentExecutor).
        - Mutating doi PermissionStore.check — thieu grant -> APPROVAL_REQUIRED
          hoac SCOPE_DENIED/STALE_REVISION, khong thuc thi.
        - Handler None (chua wiring) -> NATIVE_BLOCKED_NO_CONTRACT trung thuc.
        """
        from miro.permissions.store import PermissionStore
        perms = self.permissions
        if perms is None and spec.mutating:
            perms = PermissionStore()
        args = {}
        for f in spec.inputs:
            if f in cfg:
                args[f] = cfg[f]
        handler = self.capability_handlers.get(tool)
        expected = int(cfg.get("expected_revision", 0))
        stop_flag = lambda: self._is_stopped(run_id)  # noqa: E731
        if handler is None:
            # Chua wiring handler that -> BLOCKED trung thuc, ca read-only
            # (receipt "no handler" cua contract khong phai ket qua that).
            raise WorkflowError("NATIVE_BLOCKED_NO_CONTRACT",
                                f"Tool '{tool}' BLOCKED: chua co handler that.")
        receipt = invoke_capability(
            self.tools, perms or PermissionStore(), tool, args,
            task_id=f"wf-run:{run_id}",
            item_index=int(snap.get("node_index", 0)),
            expected_revision=expected,
            correlation_id=f"{run_id}:{nid}",
            stop_flag=stop_flag, handler=handler)
        if not receipt.ok:
            raise WorkflowError(receipt.error or "NATIVE_FAILED",
                                f"Tool '{tool}' bi tu choi: {receipt.error}.")
        out = dict(receipt.detail or {})
        out.setdefault("correlation_id", receipt.correlation_id)
        out.setdefault("capability", receipt.capability)
        return out

    def _is_stopped(self, run_id: str) -> bool:
        try:
            got = self.store.get_run(run_id)
            return bool(got) and got[0].get("status") in (
                "stopped", "completed", "failed")
        except Exception:
            return False
    def retry_node(self, run_id: str, node_id: str) -> dict:
        got = self.store.get_run(run_id)
        if got is None:
            raise WorkflowError("RUN_NOT_FOUND", "Run khong ton tai.")
        rec, snap = got
        if rec["status"] not in ("failed", "running"):
            raise WorkflowError("RETRY_DENIED",
                                "Chi retry run failed/running.")
        nrs = {n["node_id"]: n for n in self.store.list_node_runs(run_id)}
        nr = nrs.get(node_id)
        if nr is None or nr["status"] not in ("failed", "unknown"):
            raise WorkflowError("RETRY_DENIED",
                                "Chi retry node failed/unknown.")
        if (nr.get("error") or {}).get("code") in (
                "MUTATING_DENIED_M1", "UNKNOWN"):
            raise WorkflowError("RETRY_DENIED_SIDE_EFFECT",
                                "Node side-effect/UNKNOWN: khong auto-retry.")
        snap["current"] = node_id
        rec["status"] = "running"
        snap["status"] = "running"
        snap.pop("error", None)
        self.store.upsert_run(rec, snap)
        self._advance(run_id)
        return self.status(run_id)


class _PauseSignal(WorkflowError):
    def __init__(self):
        super().__init__("__pause__", "pause")
