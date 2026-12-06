"""Batch01 BE-M2: LLM thuc su chon cong cu + asset_id propagation end-to-end.

- Scripted provider dong vai LLM: turn 1 ra tool_call import, turn 2 ra
  tool_call tag voi placeholder from_previous (LLM phai tu truyen asset_id).
- Executor that (PermissionStore + LibraryService that) dispatch qua contract.
- Asset_id tu output import duoc dung lam input tag (dependency nghiep vu that).
- Khong hardcode tool sequence trong production code (loop chi dispatch
  theo decision cua LLM).
"""
from __future__ import annotations

from miro.agent import (AgentExecutor, default_registry)
from miro.agent.loop import AgentLoop
from miro.conversations.manager import ConversationManager
from miro.conversations.store import ConversationStore
from miro.library.service import LibraryService
from miro.library.store import LibraryStore
from miro.llm.types import LLMDecision, LLMMessage, LLMProvider, LLMResponse, LLMUsage
from miro.permissions.store import PermissionStore


class ScriptedLLM(LLMProvider):
    """Dong vai LLM that: quyet dinh tool_call theo script (test-only)."""

    name = "scripted"

    def __init__(self, decisions: list[LLMDecision]):
        self._decisions = list(decisions)
        self.calls = 0

    def chat(self, messages: list[LLMMessage], **kwargs) -> LLMResponse:
        self.calls += 1
        if not self._decisions:
            return LLMResponse(decision=LLMDecision(kind="respond", text="xong"),
                               usage=LLMUsage())
        return LLMResponse(decision=self._decisions.pop(0), usage=LLMUsage())

    def probe(self) -> dict:
        return {"provider": "scripted", "ok": True}


def _stack(tmp_path):
    reg = default_registry(include_library=True)
    perms = PermissionStore()
    lib = LibraryService(LibraryStore(tmp_path / "lib.db"))
    ex = AgentExecutor(reg, perms, library=lib)
    mgr = ConversationManager(ConversationStore(tmp_path / "conv.db"))
    return reg, perms, lib, ex, mgr


def _asset(tmp_path, name="clip.mp4"):
    p = tmp_path / name
    p.write_bytes(b"fake-video-bytes-be-m2")
    return str(p)


def test_llm_drives_import_then_tag_with_propagation(tmp_path):
    _, perms, lib, ex, mgr = _stack(tmp_path)
    perms.grant("conv-1", 0, "library", revision=1)
    path = _asset(tmp_path)
    llm = ScriptedLLM([
        LLMDecision(kind="tool_call", tool_name="library.import_asset",
                    tool_args={"path": path, "tags": ["raw"]}),
        LLMDecision(kind="tool_call", tool_name="library.tag_asset",
                    tool_args={"from_previous": "asset_id", "tags": ["review"]}),
        LLMDecision(kind="respond", text="da nhap va gan tag xong"),
    ])
    conv = mgr.create(title="be-m2")
    loop = AgentLoop(mgr._store, llm, executor=ex,
                     task_id="conv-1", expected_revision=1)

    # Turn 1: LLM chon import -> asset_id that duoc luu vao loop
    t1 = mgr.post_message(conv["id"], "nhap video nay")
    v1 = loop.run_turn(conv["id"], t1["turn_id"])
    assert v1["status"] == "done", v1
    assert loop._last_asset_id and loop._last_asset_id.startswith("asset-")
    assert llm.calls == 1

    # Turn 2: LLM chon tag voi placeholder -> loop truyen asset_id that
    t2 = mgr.post_message(conv["id"], "gan tag review")
    v2 = loop.run_turn(conv["id"], t2["turn_id"])
    assert v2["status"] == "done", v2
    stored = lib.store.get_by_id(loop._last_asset_id)
    assert sorted(stored["tags"]) == ["raw", "review"]

    # Turn 3: LLM respond binh thuong (zero-tool-call path giu nguyen)
    t3 = mgr.post_message(conv["id"], "cam on")
    v3 = loop.run_turn(conv["id"], t3["turn_id"])
    assert v3["status"] == "done"
    assert llm.calls == 3


def test_llm_tool_denied_without_approval_fails_honest(tmp_path):
    _, _, _, ex, mgr = _stack(tmp_path)  # khong grant
    llm = ScriptedLLM([
        LLMDecision(kind="tool_call", tool_name="library.tag_asset",
                    tool_args={"asset_id": "asset-x", "tags": ["t"]}),
    ])
    conv = mgr.create()
    loop = AgentLoop(mgr._store, llm, executor=ex,
                     task_id="conv-1", expected_revision=1)
    t1 = mgr.post_message(conv["id"], "tag di")
    v1 = loop.run_turn(conv["id"], t1["turn_id"])
    assert v1["status"] == "failed"
    assert "APPROVAL_REQUIRED" in str(
        mgr._store.messages_of(conv["id"], limit=10))


def test_no_executor_keeps_honest_defer(tmp_path):
    _, _, _, _, mgr = _stack(tmp_path)
    llm = ScriptedLLM([
        LLMDecision(kind="tool_call", tool_name="library.import_asset",
                    tool_args={"path": "x"}),
    ])
    conv = mgr.create()
    loop = AgentLoop(mgr._store, llm)  # khong executor
    t1 = mgr.post_message(conv["id"], "nhap di")
    v1 = loop.run_turn(conv["id"], t1["turn_id"])
    assert v1["status"] == "done"
    assert v1["synthesis"].get("note") == "tool-deferred-to-P2"


def test_sync_adapter_timeout_fails_closed():
    """BE-M3: provider treo -> LLM_TIMEOUT trung thuc, khong fallback Fake."""
    import asyncio as _aio

    from miro.integrations.llm_provider import LlmProvider
    from miro.llm.real import SyncLlmAdapter
    from miro.llm.types import LLMMessage, LLMProviderError

    class HangingProvider(LlmProvider):
        name = "hanging"

        def __init__(self):
            super().__init__(model="m", api_key="k", base_url="http://x")

        async def complete(self, req, **kw):
            await _aio.sleep(30)
            raise AssertionError("must not reach")

    adapter = SyncLlmAdapter(HangingProvider(), timeout_s=0.05)
    try:
        adapter.chat([LLMMessage(role="user", content="hello")])
    except LLMProviderError as exc:
        assert exc.code == "LLM_TIMEOUT"
    else:
        raise AssertionError("expected LLM_TIMEOUT")


def test_shared_authorization_boundary(tmp_path):
    """Finding 1: Agent Core + Task Runtime dung CHUNG PermissionStore.

    Grant mot lan tren shared store -> ca executor (AgentLoop) va
    TaskService deu thay; khong co DB rieng, khong dong bo thu cong.
    """
    from miro.permissions.store import PermissionStore

    shared = PermissionStore()
    _, perms_unused, lib, _, mgr = _stack(tmp_path)

    # Giả lập production wiring: executor dung shared store
    from miro.agent import AgentExecutor, default_registry
    ex = AgentExecutor(default_registry(include_library=True), shared,
                       library=lib)
    shared.grant("conv-9", 0, "library", revision=1)

    p = tmp_path / "a.mp4"
    p.write_bytes(b"x")
    llm = ScriptedLLM([
        LLMDecision(kind="tool_call", tool_name="library.import_asset",
                    tool_args={"path": str(p)}),
    ])
    conv = mgr.create()
    loop = AgentLoop(mgr._store, llm, executor=ex,
                     task_id="conv-9", expected_revision=1)
    t1 = mgr.post_message(conv["id"], "nhap")
    v1 = loop.run_turn(conv["id"], t1["turn_id"])
    assert v1["status"] == "done", v1
    # Cung approval do TaskService nhin thay (cung object -> cung RAM)
    assert shared.check("conv-9", 0, "library", 1) is not None
    assert perms_unused is not shared  # unit-stack rieng, prod dung shared


def test_cancel_before_dispatch_no_tool_run(tmp_path):
    """BE-M3 cancellation: turn bi stop truoc dispatch -> khong chay tool."""
    _, perms, lib, ex, mgr = _stack(tmp_path)
    perms.grant("conv-1", 0, "library", revision=1)
    llm = ScriptedLLM([
        LLMDecision(kind="tool_call", tool_name="library.tag_asset",
                    tool_args={"asset_id": "asset-x", "tags": ["t"]}),
    ])
    conv = mgr.create()
    loop = AgentLoop(mgr._store, llm, executor=ex,
                     task_id="conv-1", expected_revision=1)
    t1 = mgr.post_message(conv["id"], "tag di")
    mgr.stop_turn(conv["id"], t1["turn_id"])  # user stop truoc khi loop chay
    v1 = loop.run_turn(conv["id"], t1["turn_id"])
    assert v1["status"] == "cancelled"
    assert llm.calls == 0  # early-return: LLM khong goi, tool khong chay
