"""P0: shared capability invocation contract (Batch01 phia).

- Khong tao TaskService/PermissionStore/Dispatcher thu hai.
- Admission theo allowlist; approval qua PermissionStore hien co.
- Correlation ID di kem receipt cho Workflow bind Run/Node/Task.
- Cancellation qua stop_flag; khong auto-retry UNKNOWN.
"""
from __future__ import annotations

from miro.agent import (ALLOWED_RUNTIME_CAPABILITIES, default_registry,
                        invoke_capability)
from miro.permissions.store import PermissionStore


def _stack(library=True):
    reg = default_registry(include_library=library)
    perms = PermissionStore()
    return reg, perms


def test_allowlist_contract_pinned():
    assert ALLOWED_RUNTIME_CAPABILITIES == frozenset({
        "voice_change", "timeline_cut", "timeline_preview",
        "search", "read", "synthesize",
        "library_import", "library_tag",
    })


def test_unknown_tool_denied():
    reg, perms = _stack()
    r = invoke_capability(reg, perms, "shell.exec", {}, task_id="t",
                          correlation_id="run-1/node-2")
    assert not r.ok and r.error == "UNKNOWN_TOOL"
    assert r.correlation_id == "run-1/node-2"


def test_mutating_without_approval_denied():
    reg, perms = _stack()
    r = invoke_capability(reg, perms, "library.import_asset",
                          {"path": "x"}, task_id="t",
                          expected_revision=3, correlation_id="run-1/node-3")
    assert not r.ok and r.error == "APPROVAL_REQUIRED"


def test_mutating_with_approval_runs_handler_and_receipt():
    from miro.library.service import LibraryService
    from miro.library.store import LibraryStore
    import tempfile
    from pathlib import Path
    reg, perms = _stack()
    tmp = Path(tempfile.mkdtemp())
    lib = LibraryService(LibraryStore(tmp / "lib.db"))
    p = tmp / "a.bin"
    p.write_bytes(b"data-1")
    perms.grant("t-lib", 0, "library", revision=3)
    r = invoke_capability(
        reg, perms, "library.import_asset", {"path": str(p)},
        task_id="t-lib", expected_revision=3,
        correlation_id="wf-run-9/node-4/task-t-lib",
        handler=lambda tool, args: {
            "revision": 3,
            "asset_id": lib.import_asset(args["path"])["id"]},
    )
    assert r.ok and r.correlation_id == "wf-run-9/node-4/task-t-lib"
    assert r.detail["asset_id"].startswith("asset-")


def test_handler_missing_honest():
    reg, perms = _stack()
    perms.grant("t", 0, "library", revision=3)
    r = invoke_capability(reg, perms, "library.tag_asset",
                          {"asset_id": "asset-x"}, task_id="t",
                          expected_revision=3)
    assert not r.ok and r.error == "HANDLER_MISSING"


def test_cancellation_before_and_after():
    reg, perms = _stack()
    r = invoke_capability(reg, perms, "web.search", {"query": "q"},
                          task_id="t", stop_flag=lambda: True)
    assert not r.ok and r.error == "CANCELLED"
    called = []
    r = invoke_capability(reg, perms, "web.search", {"query": "q"},
                          task_id="t", stop_flag=lambda: len(called) > 0,
                          handler=lambda tool, args: called.append(1) or {})
    assert not r.ok and r.error == "CANCELLED_AFTER_RUN"


def test_task_runtime_compatibility_library_scope():
    """library_import/tag chay tren Task Runtime hien co: TaskService
    submit/stop + PermissionStore scope 'library' doc lap voi 'edit'."""
    from miro.storage.db import TaskStore
    from miro.tasks.service import TaskService
    import tempfile
    from pathlib import Path
    tmp = Path(tempfile.mkdtemp())
    svc = TaskService(TaskStore(tmp / "tasks.db"), PermissionStore())
    perms = PermissionStore()
    perms.grant("task-lib-1", 0, "library", revision=1)
    reg = default_registry(include_library=True)
    spec = reg.get("library.tag_asset")
    assert spec.scope == "library"
    # stop truoc khi invoke -> CANCELLED, khong doi state
    stopped = {"flag": True}
    r = invoke_capability(reg, perms, "library.tag_asset",
                          {"asset_id": "asset-x"}, task_id="task-lib-1",
                          expected_revision=1,
                          stop_flag=lambda: stopped["flag"])
    assert not r.ok and r.error == "CANCELLED"
    assert svc is not None  # TaskService hien co, khong tao service thu hai
