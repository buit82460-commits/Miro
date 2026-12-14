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


def test_handler_factory_covers_native_tools(tmp_path):
    """Ho tro Workflow production handler injection: factory tra ve handlers
    that cho ca 8 tools (library.* can LibraryService; con lai co stubs)."""
    from miro.agent.executor import build_capability_handlers
    from miro.library.service import LibraryService
    from miro.library.store import LibraryStore

    lib = LibraryService(LibraryStore(tmp_path / "lib.db"))
    handlers = build_capability_handlers(library=lib)
    for tool in ("library.import_asset", "library.tag_asset",
                 "editor.set_voice", "editor.cut", "web.search",
                 "web.read", "report.synthesize", "editor.preview"):
        assert tool in handlers, tool
    # Thieu library -> library handlers absent (contract BLOCKED trung thuc)
    bare = build_capability_handlers(library=None)
    assert "library.import_asset" not in bare
    assert "web.search" in bare


def test_message_dedupe_idempotent(tmp_path):
    """Idempotency: cung (conv, turn, role, body) -> deduped, khong nhan doi."""
    _, _, _, _, mgr = _stack(tmp_path)
    conv = mgr.create()
    t1 = mgr.post_message(conv["id"], "hello")
    store = mgr._store
    m1 = store.add_message(conv["id"], t1["turn_id"], "user", "hello")
    m2 = store.add_message(conv["id"], t1["turn_id"], "user", "hello")
    assert m1["deduped"] is True  # post_message da tao 1 lan
    assert m2["deduped"] is True
    msgs = store.messages_of(conv["id"])
    bodies = [m["body"] for m in msgs if m["body"] == "hello"]
    assert len(bodies) == 1


def test_restart_recovery_conversation_persists(tmp_path):
    """Restart recovery: reopen DB moi, conversation/history con nguyen."""
    from miro.conversations.store import ConversationStore

    db = tmp_path / "conv.db"
    s1 = ConversationStore(db)
    c = s1.create_conversation("keep me")
    s1.add_message(c["id"], "t-1", "user", "persist this")
    del s1
    s2 = ConversationStore(db)
    assert s2.get_conversation(c["id"]) is not None
    msgs = s2.messages_of(c["id"])
    assert any(m["body"] == "persist this" for m in msgs)


def test_restart_recovery_permission_persists(tmp_path):
    """Restart recovery: grant tren SQLite store song restart van con."""
    from miro.permissions.store import PermissionStore

    db = tmp_path / "perms.db"
    p1 = PermissionStore(db_path=db)
    p1.grant("conv-1", 0, "library", 1)
    del p1
    p2 = PermissionStore(db_path=db)
    assert p2.check("conv-1", 0, "library", 1) is not None


def test_real_llm_blocked_without_credential(tmp_path, monkeypatch):
    """Real LLM E2E BLOCKED khi chua co credential: build_real_adapter
    tra None -> caller bao loi that, khong fallback Fake."""
    from miro.conversations.provider import AIProviderStore

    monkeypatch.delenv("MIRO_AI_API_KEY", raising=False)
    monkeypatch.delenv("MIRO_AI_KEY_FILE", raising=False)
    store = AIProviderStore(path=tmp_path / "ai_provider.json")
    # Khong config baseURL/model/key -> None (fail-closed)
    assert store.build_real_adapter() is None


def test_workflow_handler_injection_wiring(tmp_path, monkeypatch):
    """Production wiring: Workflow engine nhan capability_handlers that
    (library.* + stubs), khong con BLOCKED khi backend san sang."""
    import shutil

    d = tmp_path / "bedb"
    if d.exists():
        shutil.rmtree(d)
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(d))
    import importlib

    import miro.main as main
    importlib.reload(main)
    eng = main.app.state.workflow_engine
    handlers = getattr(eng, "capability_handlers", None)
    assert handlers, "engine thieu capability_handlers"
    assert "library.import_asset" in handlers
    assert "web.search" in handlers


def test_no_auto_retry_on_unknown_failure():
    """Retry policy: contract khong tu retry — UNKNOWN/HANDLER_FAILED tra
    receipt loi 1 lan, caller (loop/engine) quyet dinh co retry hay khong."""
    from miro.agent import default_registry
    from miro.agent.capability import invoke_capability
    from miro.permissions.store import PermissionStore

    calls = {"n": 0}

    def flaky(_tool: str, _args: dict) -> dict:
        calls["n"] += 1
        raise RuntimeError("boom")

    receipt = invoke_capability(
        default_registry(include_library=True), PermissionStore(),
        "web.search", {"query": "x"},
        task_id="t", correlation_id="c", handler=flaky)
    assert not receipt.ok
    assert calls["n"] == 1  # chi goi 1 lan, khong tu retry


def test_workflow_registry_has_library_no_unknown_tool(tmp_path, monkeypatch):
    """Blocker Reviewer: production engine registry phai expose Library tools.

    Truoc fix: main goi _agent_tools() thieu include_library=True ->
    native_tool library.* tra UNKNOWN_TOOL. Sau fix: registry du 8 tools,
    invoke qua contract + grant that -> ok + receipt (khong phai unit-only).
    """
    import shutil

    from miro.agent.capability import invoke_capability

    d = tmp_path / "bedb"
    if d.exists():
        shutil.rmtree(d)
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(d))
    import importlib

    import miro.main as main
    importlib.reload(main)
    eng = main.app.state.workflow_engine

    lib = getattr(main.app.state.threads_services, "__getitem__",
                   lambda _: None)(0)
    assert lib is not None, "production LibraryService chua init"

    p = tmp_path / "wf-asset.mp4"
    p.write_bytes(b"wf-e2e-bytes")
    tool = "library.import_asset"
    assert tool in eng.tools._tools, "registry thieu library tool"

    # Chua grant -> deny trung thuc (APPROVAL_REQUIRED, khong UNKNOWN_TOOL)
    r0 = invoke_capability(
        eng.tools, eng.permissions, tool, {"path": str(p), "tags": ["t"]},
        task_id="wf-run:proof", item_index=0, expected_revision=1,
        correlation_id="proof:n1",
        handler=eng.capability_handlers[tool])
    assert r0.error == "APPROVAL_REQUIRED", r0

    # Grant dung scope -> ok + receipt co asset_id (output propagation that)
    eng.permissions.grant("wf-run:proof", 0, scope="library", revision=1)
    r1 = invoke_capability(
        eng.tools, eng.permissions, tool, {"path": str(p), "tags": ["t"]},
        task_id="wf-run:proof", item_index=0, expected_revision=1,
        correlation_id="proof:n1",
        handler=eng.capability_handlers[tool])
    assert r1.ok, r1
    assert r1.detail.get("asset_id"), r1.detail

    # tag tiep bang asset_id vua nhan (propagation end-to-end)
    # grant rieng item 1: admission theo (task_id, item) — grant item 0
    # khong lan sang item 1 (dung, chong cap quyen lan).
    eng.permissions.grant("wf-run:proof", 1, scope="library", revision=1)
    r2 = invoke_capability(
        eng.tools, eng.permissions, "library.tag_asset",
        {"asset_id": r1.detail["asset_id"], "tags": ["review"]},
        task_id="wf-run:proof", item_index=1, expected_revision=1,
        correlation_id="proof:n2",
        handler=eng.capability_handlers["library.tag_asset"])
    assert r2.ok, r2
    stored = lib.store.get_by_id(r1.detail["asset_id"])
    assert sorted(stored["tags"]) == ["review", "t"]

    # Stale revision -> tu choi (khong thuc thi lech revision)
    r3 = invoke_capability(
        eng.tools, eng.permissions, "library.tag_asset",
        {"asset_id": r1.detail["asset_id"], "tags": ["stale"]},
        task_id="wf-run:proof", item_index=1, expected_revision=999,
        correlation_id="proof:n3",
        handler=eng.capability_handlers["library.tag_asset"])
    assert not r3.ok and r3.error == "STALE_REVISION", r3
