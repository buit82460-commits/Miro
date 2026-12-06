"""Mock test: task editor giao agent doi giong dung segment/revision."""
from __future__ import annotations

import pytest

from miro.agent import AgentExecutor, CapabilityRouter, EditorRemote, Planner, default_registry
from miro.permissions.store import PermissionError, PermissionStore


def _stack():
    reg = default_registry()
    perms = PermissionStore()
    remote = EditorRemote(revision=3)
    return reg, perms, remote


def test_router_picks_voice_tool():
    reg, _, _ = _stack()
    decision = CapabilityRouter(reg).route("doi giong 2 doan sang Hai Dang")
    assert decision.capability == "voice_change"
    assert decision.tool == "editor.set_voice"


def test_router_picks_cut_tool():
    """FB-9 safe follow-up: editor.cut/timeline_cut co route test rieng."""
    reg, _, _ = _stack()
    decision = CapabilityRouter(reg).route("cat doan thua giu lai 2 phan")
    assert decision.capability == "timeline_cut"
    assert decision.tool == "editor.cut"


def test_agent_changes_voice_for_exact_segments_and_revision():
    reg, perms, remote = _stack()
    planner = Planner()
    plan = planner.plan_voice_change("vid-1", ["s1", "s3"], "vi-hai-dang", revision=3)
    assert plan.steps[-1].tool == "editor.set_voice"
    perms.grant("task-1", 0, "edit", revision=3)
    results = AgentExecutor(reg, perms, remote).run("task-1", 0, plan)
    assert results[-1].ok and results[-1].revision == 4
    assert remote.voices == {
        "vid-1:s1": {"voice_id": "vi-hai-dang"},
        "vid-1:s3": {"voice_id": "vi-hai-dang"},
    }
    # Segment ngoai danh sach khong bi doi.
    assert "vid-1:s2" not in remote.voices


def test_mutating_without_approval_is_blocked():
    reg, perms, remote = _stack()
    plan = Planner().plan_voice_change("vid-1", ["s1"], "vi-hai-dang", revision=3)
    with pytest.raises(PermissionError) as exc:
        AgentExecutor(reg, perms, remote).run("task-1", 0, plan)
    assert exc.value.code == "APPROVAL_REQUIRED"
    assert remote.revision == 3  # khong doi trang thai khi chua duyet


def test_stale_revision_is_rejected():
    reg, perms, remote = _stack()
    plan = Planner().plan_voice_change("vid-1", ["s1"], "vi-hai-dang", revision=2)
    perms.grant("task-1", 0, "edit", revision=2)
    with pytest.raises(PermissionError) as exc:
        AgentExecutor(reg, perms, remote).run("task-1", 0, plan)
    assert exc.value.code == "STALE_REVISION"


# ---- MC-11 (BE-D3): 6 registered tools wired + negative tests ----
def test_all_six_registered_tools_execute():
    """Moi tool trong registry co execution path (fail-closed, khong crash)."""
    from miro.agent import Plan, PlanStep
    reg, perms, remote = _stack()
    assert reg.names() == ["editor.cut", "editor.preview", "editor.set_voice",
                           "library.import_asset", "library.tag_asset",
                           "report.synthesize", "web.read", "web.search"]
    perms.grant("t6", 0, "edit", revision=3)
    plan = Plan(
        goal="chay 4 tool dau",
        steps=[
            PlanStep(tool="editor.preview", description="preview",
                     args={"video_id": "v"}),
            PlanStep(tool="web.search", description="tim",
                     args={"query": "q", "limit": 1}),
            PlanStep(tool="web.read", description="doc",
                     args={"url": "https://example.com"}),
            PlanStep(tool="editor.set_voice", description="doi giong",
                     args={"video_id": "v", "segment_ids": ["s1"],
                           "voice_id": "vx", "expected_revision": 3}),
        ],
    )
    results = AgentExecutor(reg, perms, remote).run("t6", 0, plan)
    assert [r.tool for r in results] == ["editor.preview", "web.search",
                                          "web.read", "editor.set_voice"]
    assert all(r.ok for r in results)
    # revision da tang 3 -> 4: grant moi cho mutating step tiep theo.
    perms.grant("t6", 0, "edit", revision=4)
    plan2 = Plan(
        goal="chay 2 tool cuoi",
        steps=[
            PlanStep(tool="editor.cut", description="cat",
                     args={"video_id": "v", "ranges": [],
                           "expected_revision": 4}),
            PlanStep(tool="report.synthesize", description="tong hop",
                     args={"collected": []}),
        ],
    )
    results2 = AgentExecutor(reg, perms, remote).run("t6", 0, plan2)
    assert [r.tool for r in results2] == ["editor.cut",
                                           "report.synthesize"]
    assert all(r.ok for r in results2)


def test_unsupported_intent_rejected():
    """Tool khong dang ky -> UNSUPPORTED_INTENT, khong chay (keyword-prototype)."""
    from miro.agent import Plan, PlanStep
    reg, perms, remote = _stack()
    plan = Plan(goal="xoa file he thong",
                steps=[PlanStep(tool="shell.exec", description="xoa",
                                args={"cmd": "rm -rf /"})])
    with pytest.raises(PermissionError) as exc:
        AgentExecutor(reg, perms, remote).run("task-x", 0, plan)
    assert exc.value.code == "UNSUPPORTED_INTENT"
    assert remote.revision == 3  # khong doi trang thai


def test_denied_scope_rejected_per_tool():
    """Grant sai scope -> SCOPE_DENIED (permission check moi mutating tool)."""
    from miro.agent import Plan, PlanStep
    reg, perms, remote = _stack()
    perms.grant("task-s", 0, "view", revision=3)  # sai scope 'edit'
    plan = Plan(goal="cat timeline",
                steps=[PlanStep(tool="editor.cut", description="cat",
                                args={"video_id": "v", "ranges": [],
                                      "expected_revision": 3})])
    with pytest.raises(PermissionError) as exc:
        AgentExecutor(reg, perms, remote).run("task-s", 0, plan)
    assert exc.value.code == "SCOPE_DENIED"


def test_unsupported_capability_routes_to_none():
    """Router keyword-prototype: cau khong khop -> unsupported/none."""
    reg, _, _ = _stack()
    decision = CapabilityRouter(reg).route("xoa toan bo du lieu he thong")
    assert decision.capability == "unsupported" and decision.tool == "none"
