"""Batch01 BE-M1: Conversation persistence + LLM provider + AgentLoop + SSE.

- CRUD conversation, history, message dedup, follow-up, stop/cancel.
- Provider chua cau hinh -> PROVIDER_NOT_CONFIGURED trung thuc (khong Fake).
- FakeProvider chi cho tests: respond/clarify, khong tao task rac.
- BudgetExceeded -> turn failed trung thuc.
- SSE events replay theo after_seq.
"""
from __future__ import annotations

import pytest

from miro.agent.loop import AgentLoop
from miro.conversations.manager import ConversationManager
from miro.conversations.provider import AIProviderStore
from miro.conversations.store import ConversationStore
from miro.llm.budget import Budget, BudgetTracker
from miro.llm.fake import FakeProvider


def _mgr(tmp_path):
    return ConversationManager(ConversationStore(tmp_path / "conv.db"))


def test_conversation_crud_and_dedup(tmp_path):
    mgr = _mgr(tmp_path)
    conv = mgr.create(title="demo")
    assert conv["id"].startswith("conv-")
    assert mgr.list()[0]["id"] == conv["id"]
    out = mgr.post_message(conv["id"], "xin chao")
    assert out["turn_id"].startswith("turn-") and not out["deduped"]
    hist = mgr.history(conv["id"])
    assert len(hist["messages"]) == 1 and hist["messages"][0]["role"] == "user"


def test_empty_and_missing_conversation(tmp_path):
    from miro.conversations.manager import ConversationError
    mgr = _mgr(tmp_path)
    with pytest.raises(ConversationError) as exc:
        mgr.post_message("conv-nope", "hi")
    assert exc.value.code == "CONVERSATION_NOT_FOUND"
    conv = mgr.create()
    with pytest.raises(ConversationError) as exc:
        mgr.post_message(conv["id"], "   ")
    assert exc.value.code == "EMPTY_MESSAGE"


def test_followup_and_stop(tmp_path):
    mgr = _mgr(tmp_path)
    conv = mgr.create()
    t1 = mgr.post_message(conv["id"], "cau 1")
    mgr._store.set_turn_status(t1["turn_id"], "clarifying")
    out = mgr.follow_up(conv["id"], "bo sung", t1["turn_id"])
    assert out["ref_turn_id"] == t1["turn_id"]
    stop = mgr.stop_turn(conv["id"], out["turn_id"])
    assert stop["status"] == "cancelled"
    all_stop = mgr.stop_all(conv["id"])
    assert out["turn_id"] not in all_stop["stopped_turns"]


def test_loop_fake_respond_no_task(tmp_path):
    mgr = _mgr(tmp_path)
    conv = mgr.create()
    posted = mgr.post_message(conv["id"], "chao mi")
    view = AgentLoop(mgr._store, FakeProvider()).run_turn(
        conv["id"], posted["turn_id"])
    assert view["status"] == "done"
    assert view["task_ids"] == []
    msgs = mgr.history(conv["id"])["messages"]
    assert any(m["role"] == "assistant" for m in msgs)


def test_loop_fake_clarify(tmp_path):
    mgr = _mgr(tmp_path)
    conv = mgr.create()
    posted = mgr.post_message(conv["id"], "giai thich giup?")
    view = AgentLoop(mgr._store, FakeProvider()).run_turn(
        conv["id"], posted["turn_id"])
    assert view["status"] == "clarifying"


def test_loop_budget_exceeded_honest(tmp_path):
    mgr = _mgr(tmp_path)
    conv = mgr.create()
    posted = mgr.post_message(conv["id"], "hello")
    loop = AgentLoop(mgr._store, FakeProvider(),
                     budget=Budget(max_steps=0, max_llm_calls=99))
    view = loop.run_turn(conv["id"], posted["turn_id"])
    assert view["status"] == "failed"


def test_sse_events_replay(tmp_path):
    mgr = _mgr(tmp_path)
    conv = mgr.create()
    posted = mgr.post_message(conv["id"], "hi")
    AgentLoop(mgr._store, FakeProvider()).run_turn(
        conv["id"], posted["turn_id"])
    evts = mgr._store.events_of(posted["turn_id"])
    assert any(e["type"] == "turn.completed" for e in evts)
    seqs = [e["seq"] for e in evts]
    assert seqs == sorted(seqs)
    tail = mgr._store.events_of(posted["turn_id"], after_seq=seqs[0])
    assert all(e["seq"] > seqs[0] for e in tail)


def test_provider_store_unconfigured_honest(tmp_path):
    store = AIProviderStore()
    assert store.build_real_adapter() is None
    pub = store.get_public()
    assert pub["has_key"] is False


def test_provider_store_update_and_validate(tmp_path):
    store = AIProviderStore()
    with pytest.raises(ValueError) as exc:
        store.update({"provider": "openai-direct", "baseURL": "https://x"})
    assert "INVALID_PROVIDER" in str(exc.value)
    with pytest.raises(ValueError) as exc:
        store.update({"provider": "custom", "baseURL": "notaurl"})
    assert "INVALID_BASE_URL" in str(exc.value)
    out = store.update({"provider": "custom", "baseURL": "https://llm.local/v1",
                        "model": "m", "key": "k-test"})
    assert out["ok"] is True and out["redacted"]["has_key"] is True
    assert store.build_real_adapter() is not None
    # khong leak key ra public
    assert "k-test" not in str(store.get_public())


def test_budget_tracker_gates():
    t = BudgetTracker(budget=Budget(max_steps=1, max_llm_calls=1))
    t.pre_check()
    t.note_step()
    import pytest as _p
    with _p.raises(Exception):
        t.pre_check()
