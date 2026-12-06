"""Batch01 BE-M2: Agent da buoc qua native Library that (import -> tag).

- asset_id step 2 lay tu output step 1 (dependency nghiep vu that).
- approval scope library; thieu approval -> APPROVAL_REQUIRED, khong doi state.
- unknown tool -> UNSUPPORTED_INTENT; thieu library handler -> HANDLER_MISSING.
"""
from __future__ import annotations

import pytest

from miro.agent import AgentExecutor, Plan, Planner, PlanStep, default_registry
from miro.agent.executor import EditorRemote
from miro.library.service import LibraryService
from miro.library.store import LibraryStore
from miro.permissions.store import PermissionError, PermissionStore


def _stack(tmp_path):
    reg = default_registry(include_library=True)
    assert "library.import_asset" in reg.names()
    assert "library.tag_asset" in reg.names()
    perms = PermissionStore()
    remote = EditorRemote(revision=3)
    lib = LibraryService(LibraryStore(tmp_path / "lib.db"))
    ex = AgentExecutor(reg, perms, remote, library=lib)
    return reg, perms, remote, lib, ex


def _asset(tmp_path, name="clip.mp4", body=b"fake-video-bytes"):
    p = tmp_path / name
    p.write_bytes(body)
    return str(p)


def test_multistep_import_then_tag(tmp_path):
    _, perms, remote, lib, ex = _stack(tmp_path)
    path = _asset(tmp_path)
    perms.grant("task-lib", 0, "library", revision=3)
    plan = Plan(
        goal="nhap asset roi gan tag",
        steps=[
            PlanStep(tool="library.import_asset", description="nhap",
                     args={"path": path, "tags": ["raw"],
                           "expected_revision": 3}),
            PlanStep(tool="library.tag_asset", description="tag",
                     args={"asset_id": "", "tags": ["review"],
                           "expected_revision": 3}),
        ],
    )
    # step 2 can asset_id tu step 1: chay step 1 truoc, noi output vao step 2
    r1 = ex.run("task-lib", 0, Plan(goal="nhap", steps=[plan.steps[0]]))
    assert r1[0].ok and r1[0].detail["asset_id"].startswith("asset-")
    plan.steps[1].args["asset_id"] = r1[0].detail["asset_id"]
    r2 = ex.run("task-lib", 0, Plan(goal="tag", steps=[plan.steps[1]]))
    assert r2[0].ok and r2[0].detail["asset_id"] == r1[0].detail["asset_id"]
    stored = lib.store.get_by_id(r1[0].detail["asset_id"])
    assert sorted(stored["tags"]) == ["raw", "review"]


def test_library_without_approval_blocked(tmp_path):
    _, _, remote, _, ex = _stack(tmp_path)
    plan = Plan(goal="nhap khong duyet", steps=[
        PlanStep(tool="library.import_asset", description="nhap",
                 args={"path": _asset(tmp_path), "expected_revision": 3})])
    with pytest.raises(PermissionError) as exc:
        ex.run("task-nogrant", 0, plan)
    assert exc.value.code == "APPROVAL_REQUIRED"
    assert remote.revision == 3


def test_library_unavailable_honest(tmp_path):
    """Thieu library backend -> HANDLER_MISSING trung thuc (contract chung).

    Executor dung invoke_capability: approval pass nhung khong co handler
    -> tu choi, khong bia ket qua, khong doi state.
    """
    reg, perms, remote, _, _ = _stack(tmp_path)
    ex = AgentExecutor(reg, perms, remote, library=None)
    perms.grant("t", 0, "library", revision=3)
    plan = Plan(goal="thieu handler", steps=[
        PlanStep(tool="library.import_asset", description="nhap",
                 args={"path": "x", "expected_revision": 3})])
    with pytest.raises(PermissionError) as exc:
        ex.run("t", 0, plan)
    assert exc.value.code == "HANDLER_MISSING"


def test_unknown_tool_still_fail_closed(tmp_path):
    _, perms, remote, _, ex = _stack(tmp_path)
    plan = Plan(goal="xoa", steps=[
        PlanStep(tool="shell.exec", description="xoa", args={})])
    with pytest.raises(PermissionError) as exc:
        ex.run("task-x", 0, plan)
    assert exc.value.code == "UNSUPPORTED_INTENT"


def test_wrong_scope_denied(tmp_path):
    _, perms, _, _, ex = _stack(tmp_path)
    perms.grant("task-s", 0, "edit", revision=3)  # sai scope library
    plan = Plan(goal="tag sai scope", steps=[
        PlanStep(tool="library.tag_asset", description="tag",
                 args={"asset_id": "asset-x", "tags": ["t"],
                       "expected_revision": 3})])
    with pytest.raises(PermissionError) as exc:
        ex.run("task-s", 0, plan)
    assert exc.value.code == "SCOPE_DENIED"
