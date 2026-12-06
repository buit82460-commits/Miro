"""Shared capability invocation contract (P0 Convergence).

Contract duy nhat cho Workflow automation goi native capability qua agent
ToolRegistry — khong thay the TaskService, PermissionStore hay Dispatcher.

- Capability identity: tool name + capability + mutating + scope tu ToolSpec.
- Admission: tool phai co trong registry + capability thuoc allowlist.
- Permission/approval: mutating tool bat buoc PermissionStore.check truoc khi
  goi handler; thieu approval -> APPROVAL_REQUIRED, khong thuc thi.
- Correlation: moi invocation tra receipt {tool, revision, correlation_id}
  de Workflow bind Run ID / Node Run ID / Task ID.
- Cancellation: handler nhan stop_flag (callable); khi stop duoc yeu cau,
  handler phai dung va tra CANCELLED thay vi tiep tuc.
- Timeout/retry: khong auto-retry khi UNKNOWN; retry chi khi loi xac dinh
  khong phai side-effect (do caller/Workflow engine quyet dinh).
- Events/evidence: receipt chi chua du lieu da loc secret, san sang cho
  Workflow ghi NodeRun evidence.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Callable

from ..permissions.store import PermissionError, PermissionStore
from .registry import ALLOWED_RUNTIME_CAPABILITIES, ToolRegistry


@dataclass(frozen=True)
class CapabilityReceipt:
    tool: str
    capability: str
    ok: bool
    revision: int | None = None
    correlation_id: str = ""
    detail: dict = field(default_factory=dict)
    error: str = ""


def invoke_capability(registry: ToolRegistry,
                      permissions: PermissionStore,
                      tool: str,
                      args: dict,
                      *,
                      task_id: str,
                      item_index: int = 0,
                      expected_revision: int = 0,
                      correlation_id: str = "",
                      stop_flag: Callable[[], bool] | None = None,
                      handler: Callable[[str, dict], dict] | None = None,
                      ) -> CapabilityReceipt:
    """Goi 1 capability theo contract chung.

    - UNKNOWN_TOOL: tool chua dang ky -> deny, khong thuc thi.
    - NOT_ADMITTED: capability ngoai allowlist -> deny.
    - APPROVAL_REQUIRED/SCOPE_DENIED/STALE_REVISION: tu PermissionStore.
    - CANCELLED: stop_flag bao dung truoc/sau handler.
    - HANDLER_MISSING: tool that nhung chua co backend -> trung thuc, khong bia.
    - Identity binding (finding 2): caller phai truyen task_id thuoc dung
      namespace (Agent: conversation_id conv-*; Task Runtime: task-*;
      Workflow: run_id chi duoc dung khi Workflow da tao Task that hoac
      namespace duoc tach bang scope + item_index; correlation_id chi de
      lien ket, khong thay admission). Contract khong tu merge namespace.
    """
    try:
        spec = registry.get(tool)
    except KeyError:
        return CapabilityReceipt(tool=tool, capability="", ok=False,
                                 correlation_id=correlation_id,
                                 error="UNKNOWN_TOOL")
    if spec.capability not in ALLOWED_RUNTIME_CAPABILITIES:
        return CapabilityReceipt(tool=tool, capability=spec.capability, ok=False,
                                 correlation_id=correlation_id,
                                 error="NOT_ADMITTED")
    if stop_flag is not None and stop_flag():
        return CapabilityReceipt(tool=tool, capability=spec.capability, ok=False,
                                 correlation_id=correlation_id,
                                 error="CANCELLED")
    if spec.mutating:
        try:
            permissions.check(task_id, item_index, spec.scope,
                              expected_revision)
        except PermissionError as exc:
            return CapabilityReceipt(tool=tool, capability=spec.capability,
                                     ok=False, correlation_id=correlation_id,
                                     error=exc.code)
        if handler is None:
            return CapabilityReceipt(tool=tool, capability=spec.capability,
                                     ok=False, correlation_id=correlation_id,
                                     error="HANDLER_MISSING")
    if stop_flag is not None and stop_flag():
        return CapabilityReceipt(tool=tool, capability=spec.capability, ok=False,
                                 correlation_id=correlation_id,
                                 error="CANCELLED")
    if handler is None:
        # Read-only chua co handler rieng: tra receipt rong trung thuc,
        # caller tu quyet dinh (khong bia ket qua that).
        return CapabilityReceipt(tool=tool, capability=spec.capability, ok=True,
                                 correlation_id=correlation_id,
                                 detail={"note": "no handler; not executed"})
    try:
        detail = handler(tool, dict(args or {}))
    except PermissionError as exc:
        return CapabilityReceipt(tool=tool, capability=spec.capability,
                                 ok=False, correlation_id=correlation_id,
                                 error=exc.code)
    except Exception as exc:
        return CapabilityReceipt(tool=tool, capability=spec.capability,
                                 ok=False, correlation_id=correlation_id,
                                 error="HANDLER_FAILED: " + type(exc).__name__)
    if stop_flag is not None and stop_flag():
        return CapabilityReceipt(tool=tool, capability=spec.capability, ok=False,
                                 correlation_id=correlation_id,
                                 error="CANCELLED_AFTER_RUN")
    if not isinstance(detail, dict):
        detail = {"result": detail}
    return CapabilityReceipt(tool=tool, capability=spec.capability, ok=True,
                             revision=detail.get("revision"),
                             correlation_id=correlation_id,
                             detail={k: v for k, v in detail.items()})
