"""Slice 05 P1 ΓÇö Agent Loop conversational (spec ┬º17).

Moi vong: Observe (context + budget pre-check) ΓåÆ Decide (1 LLM call) ΓåÆ
Execute (respond/clarify ΓåÆ persist + done; tool_call ΓåÆ clarify trung thuc
o P1 vi chua co dispatcher P2) ΓåÆ Verify (post-check).

- Zero-tool-call bat buoc: tro chuyen tu nhien khong tao task rac.
- Khong regex hoi thoai, khong route moi message vao TaskService.
- Khong fallback Fake khi LLM that loi ΓÇö loi tra ve that.
"""
from __future__ import annotations

import time

from ..conversations.store import ConversationStore
from ..llm.budget import Budget, BudgetExceeded, BudgetTracker
from ..llm.types import LLMMessage, LLMProvider, LLMProviderError

TERMINAL = frozenset({"done", "failed", "cancelled"})


class AgentLoop:
    def __init__(self, store: ConversationStore, provider: LLMProvider,
                 budget: Budget | None = None, max_context_messages: int = 20,
                 executor=None, task_id: str = "",
                 expected_revision: int = 0):
        self._store = store
        self._provider = provider
        self._budget = budget or Budget()
        self._max_ctx = max_context_messages
        # BE-M2: optional executor (AgentExecutor, da inject LibraryService +
        # PermissionStore). Co executor -> tool_call duoc dispatch that qua
        # contract; khong co -> giu hanh vi cu (defer trung thuc).
        self._executor = executor
        self._task_id = task_id
        self._expected_revision = expected_revision
        self._last_asset_id: str | None = None

    def _context(self, conv_id: str) -> list[LLMMessage]:
        msgs = self._store.messages_of(conv_id, limit=self._max_ctx)
        out: list[LLMMessage] = []
        for m in msgs:
            role = m["role"] if m["role"] in ("user", "assistant", "tool") else "user"
            out.append(LLMMessage(role=role, content=m["body"]))
        return out

    def run_turn(self, conv_id: str, turn_id: str) -> dict:
        tracker = BudgetTracker(budget=self._budget)
        turn = self._store.get_turn(turn_id)
        if turn is None or turn["conversation_id"] != conv_id:
            raise ValueError("TURN_NOT_FOUND")
        if turn["status"] in TERMINAL:
            return self._turn_view(conv_id, turn_id)
        try:
            while True:
                tracker.pre_check()
                tracker.note_step()
                try:
                    resp = self._provider.chat(self._context(conv_id))
                except LLMProviderError as exc:
                    self._store.set_turn_status(
                        turn_id, "failed",
                        {"label": "failed", "error": exc.code,
                         "detail": str(exc)[:500]})
                    return self._turn_view(conv_id, turn_id)
                tracker.post_check(usage_input=resp.usage.input_tokens,
                                   usage_output=resp.usage.output_tokens,
                                   cost_unknown=True)
                kind = resp.decision.kind
                if kind in ("respond", "finish"):
                    self._store.add_message(conv_id, turn_id, "assistant",
                                            resp.decision.text)
                    self._store.append_event(turn_id, "assistant.message.completed",
                                             {"text": resp.decision.text})
                    self._store.append_event(turn_id, "turn.completed",
                                             {"status": "done"})
                    self._store.set_turn_status(
                        turn_id, "done",
                        {"label": "confirmed", "kind": kind,
                         "llm_calls": tracker.llm_calls})
                    return self._turn_view(conv_id, turn_id)
                if kind == "clarify":
                    self._store.add_message(conv_id, turn_id, "assistant",
                                            resp.decision.text)
                    self._store.append_event(turn_id, "assistant.message.completed",
                                             {"text": resp.decision.text,
                                              "clarify": True})
                    self._store.set_turn_status(turn_id, "clarifying",
                                                {"label": "unknown",
                                                 "need": "clarification",
                                                 "llm_calls": tracker.llm_calls})
                    return self._turn_view(conv_id, turn_id)
                # BE-M2: co executor -> dispatch tool_call that qua contract
                # (admission/approval/correlation/cancel). Khong co -> defer
                # trung thuc nhu cu, khong bia ket qua, khong tao task rac.
                if self._executor is None:
                    self._store.add_message(
                        conv_id, turn_id, "assistant",
                        "Miro P1 hien tro chuyen truc tiep; thuc thi cong cu se co o P2."
                        f" (LLM de xuat: {resp.decision.tool_name or kind})")
                    self._store.set_turn_status(turn_id, "done",
                                                {"label": "partial",
                                                 "note": "tool-deferred-to-P2",
                                                 "llm_calls": tracker.llm_calls})
                    return self._turn_view(conv_id, turn_id)
                return self._dispatch_tool(conv_id, turn_id, tracker,
                                           resp.decision.tool_name,
                                           dict(resp.decision.tool_args or {}))
        except BudgetExceeded as exc:
            self._store.set_turn_status(
                turn_id, "failed",
                {"label": "partial", "error": exc.code,
                 "detail": "Vuot budget ΓÇö tong hop tu Evidence da co."})
            return self._turn_view(conv_id, turn_id)

    def _dispatch_tool(self, conv_id: str, turn_id: str, tracker,
                       tool_name: str, tool_args: dict) -> dict:
        """BE-M2: dispatch 1 tool_call tu LLM qua AgentExecutor (contract).

        - asset_id output step truoc duoc truyen vao args khi LLM dat
          placeholder {"from_previous": "asset_id"} (output propagation that).
        - Receipt (ok/error/revision/correlation) persist thanh tool message
          + event; turn done chi khi handler ok, failed trung thuc neu deny.
        - Cancellation (BE-M3): turn bi stop truoc dispatch -> CANCELLED
          trung thuc, khong chay tool.
        """
        from .planner import Plan, PlanStep
        turn = self._store.get_turn(turn_id)
        if turn is not None and turn.get("status") == "cancelled":
            self._store.append_event(turn_id, "tool.cancelled",
                                     {"tool": tool_name})
            return self._turn_view(conv_id, turn_id)
        from .planner import Plan, PlanStep
        if self._last_asset_id and not tool_args.get("asset_id"):
            if tool_args.get("from_previous") == "asset_id":
                tool_args = {**tool_args,
                             "asset_id": self._last_asset_id}
                tool_args.pop("from_previous", None)
        tool_args.setdefault("expected_revision", self._expected_revision)
        plan = Plan(goal=f"llm tool: {tool_name}",
                    steps=[PlanStep(tool=tool_name, description="llm dispatch",
                                    args=tool_args)])
        try:
            results = self._executor.run(
                self._task_id or conv_id, 0, plan,
                correlation_id=f"{conv_id}/{turn_id}")
        except Exception as exc:
            from ..permissions.store import PermissionError as _PE
            code = exc.code if isinstance(exc, _PE) else type(exc).__name__
            self._store.add_message(conv_id, turn_id, "tool",
                                    f"tool {tool_name} denied: {code}")
            self._store.append_event(turn_id, "tool.denied",
                                     {"tool": tool_name, "error": code})
            self._store.set_turn_status(turn_id, "failed",
                                        {"label": "denied", "tool": tool_name,
                                         "error": code,
                                         "llm_calls": tracker.llm_calls})
            return self._turn_view(conv_id, turn_id)
        res = results[0] if results else None
        if res is None or not res.ok:
            err = (res.detail.get("error") if res else None) or "HANDLER_FAILED"
            self._store.add_message(conv_id, turn_id, "tool",
                                    f"tool {tool_name} failed: {err}")
            self._store.append_event(turn_id, "tool.failed",
                                     {"tool": tool_name, "error": err})
            self._store.set_turn_status(turn_id, "failed",
                                        {"label": "failed", "tool": tool_name,
                                         "error": err,
                                         "llm_calls": tracker.llm_calls})
            return self._turn_view(conv_id, turn_id)
        detail = dict(res.detail or {})
        if detail.get("asset_id"):
            self._last_asset_id = detail["asset_id"]
        self._store.add_message(conv_id, turn_id, "tool",
                                f"tool {tool_name} ok: {detail}")
        self._store.append_event(turn_id, "tool.completed",
                                 {"tool": tool_name,
                                  "revision": detail.get("revision"),
                                  "asset_id": detail.get("asset_id")})
        self._store.set_turn_status(turn_id, "done",
                                    {"label": "confirmed", "tool": tool_name,
                                     "revision": detail.get("revision"),
                                     "asset_id": detail.get("asset_id"),
                                     "llm_calls": tracker.llm_calls})
        return self._turn_view(conv_id, turn_id)

    def continue_turn(self, conv_id: str, turn_id: str,
                      user_text: str) -> dict:
        """Multi-turn: user nhan them khi turn clarifying ΓåÆ quay lai assisting."""
        turn = self._store.get_turn(turn_id)
        if turn is None or turn["conversation_id"] != conv_id:
            raise ValueError("TURN_NOT_FOUND")
        self._store.add_message(conv_id, turn_id, "user", user_text[:8000])
        if turn["status"] == "clarifying":
            self._store.set_turn_status(turn_id, "assisting")
        if self._store.get_turn(turn_id)["status"] in TERMINAL:
            return self._turn_view(conv_id, turn_id)
        return self.run_turn(conv_id, turn_id)

    def _turn_view(self, conv_id: str, turn_id: str) -> dict:
        turn = self._store.get_turn(turn_id)
        import json as _js
        try:
            synth = _js.loads(turn["synthesis_json"]) if turn["synthesis_json"] else {}
        except Exception:
            synth = {"raw": turn["synthesis_json"]}
        return {"turn_id": turn_id, "status": turn["status"],
                "synthesis": synth,
                "task_ids": self._store.tasks_of_turn(turn_id)}
