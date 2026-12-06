"""FakeProvider ΓÇö CHI cho unit/integration/CI contract tests (D1/D11).

Cam expose Fake nhu AI that o production. Cam fallback Fake khi LLM that loi.
"""
from __future__ import annotations

from .types import LLMDecision, LLMMessage, LLMProvider, LLMResponse, LLMUsage


class FakeProvider(LLMProvider):
    """Fake xac dinh cho tests: quyet dinh dua tren script, khong phai regex hoi thoai.

    P1 gate zero-tool-call: mac dinh tra respond thang, khong tao task rac.
    """

    name = "fake"

    def __init__(self, replies: list[str] | None = None,
                 clarify_on: tuple[str, ...] = ("?", "giai thich", "lam ro")):
        self._replies = list(replies or [])
        self._clarify_on = clarify_on
        self.calls = 0

    def chat(self, messages: list[LLMMessage], **kwargs) -> LLMResponse:
        self.calls += 1
        last = messages[-1].content if messages else ""
        if self._replies:
            text = self._replies.pop(0)
            kind = "respond"
        elif any(k in last.lower() for k in self._clarify_on):
            text = ("Ban muon lam ro dieu gi cu the? Vi du: muc tieu, pham vi,"
                    " hay dinh dang ket qua mong muon.")
            kind = "clarify"
        else:
            text = (f"Miro da ghi nhan: \"{last[:200]}\". "
                    "Day la phan hoi truc tiep, khong tao tac vu nen.")
            kind = "respond"
        return LLMResponse(
            decision=LLMDecision(kind=kind, text=text),
            usage=LLMUsage(input_tokens=len(last), output_tokens=len(text),
                           model="fake"),
            raw_model="fake")

    def probe(self) -> dict:
        return {"provider": "fake", "ok": True,
                "capabilities": {"chat": True, "tool_calling": False,
                                 "streaming": False, "usage": False}}
