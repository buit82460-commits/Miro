"""Slice 05 P1 ΓÇö LLM abstraction (D11).

LLMProvider: interface trung gian. FakeProvider CHI cho tests.
Production path KHONG bao gio fallback Fake khi LLM that loi ΓÇö
loi that phai tra ve trung thuc (spec ┬º23, D11).
"""
from __future__ import annotations

from dataclasses import dataclass, field

from pydantic import BaseModel, ConfigDict, Field


class LLMMessage(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: str = Field(pattern="^(system|user|assistant|tool)$")
    content: str


class LLMDecision(BaseModel):
    """Quyet dinh cua LLM sau moi vong ObserveΓåÆDecide (spec ┬º17).

    P1 chi ho tro respond/clarify. tool_call/wait/finish/cancel duoc
    dinh nghia de tuong thich P2+ nhung P1 loop chua dispatch tool ΓÇö
    gap tool_call se chuyen thanh clarify trung thuc (khong bia ket qua).
    """

    model_config = ConfigDict(extra="forbid")

    kind: str = Field(pattern="^(respond|clarify|tool_call|wait|finish|cancel)$")
    text: str = Field(default="", max_length=8000)
    tool_name: str = ""
    tool_args: dict = Field(default_factory=dict)


@dataclass
class LLMUsage:
    input_tokens: int = 0
    output_tokens: int = 0
    model: str = ""


@dataclass
class LLMResponse:
    decision: LLMDecision
    usage: LLMUsage = field(default_factory=LLMUsage)
    raw_model: str = ""


class LLMProviderError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


class LLMProvider:
    name: str = "base"

    def chat(self, messages: list[LLMMessage], **kwargs) -> LLMResponse:
        raise NotImplementedError

    def probe(self) -> dict:
        raise NotImplementedError
