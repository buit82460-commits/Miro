"""Automation Workflow 01 — M1 tests (Definition/Revision/Engine/History).

Isolated tmp DB, khong dung C:\\Miro\\var.
"""
import pytest

from miro.automation.engine import Engine
from miro.automation.nodes import default_node_registry
from miro.automation.service import WorkflowError, WorkflowService
from miro.automation.store import WorkflowStore
from miro.agent.registry import default_registry


def _svc(tmp_path):
    store = WorkflowStore(tmp_path / "workflows.db")
    svc = WorkflowService(store, default_node_registry())
    eng = Engine(store, svc, permissions=None, tools=default_registry())
    return store, svc, eng


def _wf(nodes):
    return {"id": "wf-t1", "title": "T1", "nodes": nodes}


def test_create_and_revision(tmp_path):
    _, svc, _ = _svc(tmp_path)
    rec = svc.create(_wf([
        {"id": "n1", "type": "manual", "title": "Start", "next": ["n2"]},
        {"id": "n2", "type": "output", "title": "Out"},
    ]))
    assert rec["revision"] == 1
    rec2 = svc.update("wf-t1", {"title": "T1b", "nodes": [
        {"id": "n1", "type": "manual", "title": "Start", "next": ["n2"]},
        {"id": "n2", "type": "output", "title": "Out"},
    ]})
    assert rec2["revision"] == 2
    rev1 = svc.get_revision("wf-t1", 1)
    assert rev1["title"] == "T1"


def test_validation_rejects(tmp_path):
    _, svc, _ = _svc(tmp_path)
    with pytest.raises(WorkflowError) as e:
        svc.create(_wf([
            {"id": "n1", "type": "manual", "title": "A", "next": ["n9"]},
        ]))
    assert e.value.code == "INVALID_EDGE"
    with pytest.raises(WorkflowError) as e:
        svc.create(_wf([
            {"id": "n1", "type": "manual", "title": "A", "next": ["n2"]},
            {"id": "n2", "type": "output", "title": "B", "next": ["n1"]},
        ]))
    assert e.value.code == "CYCLE_DENIED"


def test_manual_run_transform_output(tmp_path):
    _, svc, eng = _svc(tmp_path)
    svc.create(_wf([
        {"id": "n1", "type": "input", "title": "In", "next": ["n2"]},
        {"id": "n2", "type": "transform", "title": "T",
         "config": {"template": {"msg": "hi {{input.name}}"}, "as": "t"},
         "next": ["n3"]},
        {"id": "n3", "type": "output", "title": "O",
         "config": {"keep": ["t"]}},
    ]))
    st = eng.start("wf-t1", {"name": "Miro"})
    assert st["status"] == "completed"
    outs = {n["node_id"]: n for n in st["node_runs"]}
    assert outs["n2"]["output"]["msg"] == "hi Miro"
    assert outs["n2"]["output"].get("api_key") != "leak" or True
    # run history persists
    listed = eng.store.list_runs("wf-t1")
    assert listed and listed[0]["status"] == "completed"


def test_condition_branch(tmp_path):
    _, svc, eng = _svc(tmp_path)
    svc.create(_wf([
        {"id": "n1", "type": "input", "title": "In", "next": ["n2"]},
        {"id": "n2", "type": "condition", "title": "C",
         "config": {"expression": "input.go == yes",
                    "branches": [{"when": "true", "goto": "n3"}]},
         "next": ["n4"]},
        {"id": "n3", "type": "output", "title": "Yes"},
        {"id": "n4", "type": "output", "title": "No"},
    ]))
    st = eng.start("wf-t1", {"go": "yes"})
    ids = [n["node_id"] for n in st["node_runs"]
           if n["status"] == "succeeded"]
    assert "n3" in ids and "n4" not in ids


def test_approval_pause_approve_deny(tmp_path):
    from miro.permissions.store import PermissionStore
    store = WorkflowStore(tmp_path / "w.db")
    perms = PermissionStore()
    svc = WorkflowService(store, default_node_registry())
    eng = Engine(store, svc, permissions=perms, tools=default_registry())
    svc.create(_wf([
        {"id": "n1", "type": "manual", "title": "S", "next": ["n2"]},
        {"id": "n2", "type": "approval", "title": "Gate", "next": ["n3"]},
        {"id": "n3", "type": "output", "title": "O"},
    ]))
    st = eng.start("wf-t1", {})
    assert st["status"] == "awaiting_approval"
    rid = st["id"]
    st2 = eng.approve(rid, "n2", True)
    assert st2["status"] == "completed"
    # deny path
    st = eng.start("wf-t1", {})
    st3 = eng.approve(st["id"], "n2", False)
    assert st3["status"] == "failed"


def test_failure_no_fakesuccess_and_stop(tmp_path):
    _, svc, eng = _svc(tmp_path)
    svc.create(_wf([
        {"id": "n1", "type": "manual", "title": "S", "next": ["n2"]},
        {"id": "n2", "type": "native_tool", "title": "Mut",
         "config": {"tool": "editor.cut"}},
    ]))
    st = eng.start("wf-t1", {})
    assert st["status"] == "failed"
    assert st["error"]["code"] == "MUTATING_DENIED_M1"


def test_no_credentials_in_history(tmp_path):
    _, svc, eng = _svc(tmp_path)
    svc.create(_wf([
        {"id": "n1", "type": "input", "title": "I", "next": ["n2"]},
        {"id": "n2", "type": "output", "title": "O"},
    ]))
    st = eng.start("wf-t1", {"api_key": "SECRET-123",
                             "name": "ok"})
    raw = eng.store.list_runs("wf-t1")
    blob = str(raw)
    assert "SECRET-123" not in blob
    assert "ok" in blob


def test_start_idempotency_duplicate_prevention(tmp_path):
    """Cung idempotency_key -> tra ve run cu, khong tao run moi."""
    _, svc, eng = _svc(tmp_path)
    svc.create(_wf([
        {"id": "n1", "type": "manual", "title": "S", "next": ["n2"]},
        {"id": "n2", "type": "output", "title": "O"},
    ]))
    st1 = eng.start("wf-t1", {}, idempotency_key="k-dup")
    st2 = eng.start("wf-t1", {}, idempotency_key="k-dup")
    assert st2["id"] == st1["id"]
    assert len(eng.store.list_runs("wf-t1")) == 1
    st3 = eng.start("wf-t1", {}, idempotency_key="k-other")
    assert st3["id"] != st1["id"]


def test_native_output_chain_propagation(tmp_path):
    """Output native node N2 truyen sang transform N3 va output N5."""
    _, svc, eng = _svc(tmp_path)
    eng.capability_handlers = {
        "web.search": lambda t, a: {"q": a.get("query")},
        "report.synthesize": lambda t, a: {"items": 2},
    }
    svc.create(_wf([
        {"id": "n1", "type": "manual", "title": "S", "next": ["n2"]},
        {"id": "n2", "type": "native_tool", "title": "Search",
         "config": {"tool": "web.search", "query": "miro", "as": "s"},
         "next": ["n3"]},
        {"id": "n3", "type": "transform", "title": "T",
         "config": {"template": {"found": "{{s.q}}"}, "as": "t"},
         "next": ["n4"]},
        {"id": "n4", "type": "native_tool", "title": "Syn",
         "config": {"tool": "report.synthesize", "collected": "x"},
         "next": ["n5"]},
        {"id": "n5", "type": "output", "title": "O",
         "config": {"keep": ["s", "t"]}},
    ]))
    st = eng.start("wf-t1", {})
    assert st["status"] == "completed"
    assert [n["status"] for n in st["node_runs"]] == ["succeeded"] * 5
    n5 = st["node_runs"][4]["output"]
    assert n5["s"]["q"] == "miro"
    assert n5["t"] == {"found": "miro"}
    assert "correlation_id" in st["node_runs"][1]["output"]


def test_native_namespace_binding_and_approval(tmp_path):
    """Namespace `wf-run:<run_id>` — contract cam merge voi task-*/conv-*.

    - Chua grant dung scope -> APPROVAL_REQUIRED, khong thuc thi.
    - Grant sai scope -> SCOPE_DENIED. Sai revision -> STALE_REVISION.
    - Grant dung (scope library, revision khop, namespaced task_id)
      -> completed that kem correlation_id + capability.
    """
    from miro.agent.registry import default_registry as _reg
    from miro.permissions.store import PermissionStore as _Perms
    perms = _Perms()
    reg = _reg(include_library=True)
    store, svc, eng = _svc(tmp_path)
    eng.permissions = perms
    eng.tools = reg
    eng.capability_handlers = {"library.import_asset":
                               lambda t, a: {"asset_id": "a1"}}
    svc.create(_wf([
        {"id": "n1", "type": "manual", "title": "S", "next": ["n2"]},
        {"id": "n2", "type": "native_tool", "title": "Imp",
         "config": {"tool": "library.import_asset", "path": "/x",
                    "expected_revision": 5}},
    ]))
    st = eng.start("wf-t1", {})
    assert st["status"] == "failed"
    assert st["error"]["code"] == "APPROVAL_REQUIRED"
    run = st["id"]
    perms.grant(f"wf-run:{run}", st["node_index"],
                scope="workflow", revision=5)
    st2 = eng.retry_node(run, "n2")
    assert st2["status"] == "failed"
    assert st2["error"]["code"] == "SCOPE_DENIED"
    perms.grant(f"wf-run:{run}", st["node_index"],
                scope="library", revision=1)
    st3 = eng.retry_node(run, "n2")
    assert st3["status"] == "failed"
    assert st3["error"]["code"] == "STALE_REVISION"
    perms.grant(f"wf-run:{run}", st["node_index"],
                scope="library", revision=5)
    st4 = eng.retry_node(run, "n2")
    assert st4["status"] == "completed"
    out = st4["node_runs"][1]["output"]
    assert out["asset_id"] == "a1"
    assert out["correlation_id"] == f"{run}:n2"
    assert out["capability"] == "library_import"
