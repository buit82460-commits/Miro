"""Sync adapter: goi canonical integrations/llm_provider qua asyncio (agent loop sync).

KEEP integrations/llm_provider.LlmProvider lam source duy nhat (async httpx).
Khong port B3 llm/real.py (tranh 2 provider song song).
Khong bao gio fallback Fake khi loi that.
"""
from __future__ import annotations

import asyncio
from typing import Any

from ..integrations.base import IntegrationError
from ..integrations.llm_provider import LlmProvider, LlmRequest
from .budget import Budget
from .fake import FakeProvider
from .types import (
    LLMDecision,
    LLMMessage,
    LLMProvider,
    LLMProviderError,
    LLMResponse,
    LLMUsage,
)


class SyncLlmAdapter(LLMProvider):
    """Wrap canonical async LlmProvider thanh interface sync cho AgentLoop."""

    name = "real"

    def __init__(self, provider: LlmProvider, timeout_s: float = 60.0):
        self._provider = provider
        self._timeout_s = float(timeout_s)

    def chat(self, messages: list[LLMMessage], **kwargs: Any) -> LLMResponse:
        prompt = "\n".join(
            f"{m.role}: {m.content}" for m in messages if m.role in ("user", "assistant")
        ) or (messages[-1].content if messages else "")
        req = LlmRequest(
            prompt=prompt[:32000],
            max_tokens=int(kwargs.get("max_tokens", 800)),
            temperature=float(kwargs.get("temperature", 0.0)),
        )
        import concurrent.futures as _fut
        # BE-M3: timeout fail-closed — provider treo khong duoc ket loop.
        # Khong retry o day (retry la viec cua caller khi loi xac dinh
        # khong phai side-effect); loi tra ve trung thuc.
        try:
            with _fut.ThreadPoolExecutor(max_workers=1) as _ex:
                out = _ex.submit(
                    asyncio.run, self._provider.complete(req)).result(
                        timeout=self._timeout_s)
        except _fut.TimeoutError as exc:
            raise LLMProviderError("LLM_TIMEOUT",
                                   f"Provider qua {self._timeout_s:g}s.") from exc
        except IntegrationError as exc:
            raise LLMProviderError(exc.code, exc.message) from exc
        text = str(out.get("text") or "").strip()
        if not text:
            raise LLMProviderError("LLM_EMPTY_OUTPUT", "Model tra noi dung rong.")
        return LLMResponse(
            decision=LLMDecision(kind="respond", text=text),
            usage=LLMUsage(
                input_tokens=int(out.get("prompt_tokens") or 0),
                output_tokens=int(out.get("completion_tokens") or 0),
            ),
            raw_model=self._provider._model,
        )

    def probe(self) -> dict:
        return {"provider": "real", "ok": True,
                "capabilities": {"chat": True}}


def build_provider(settings: Any = None, test_fake: FakeProvider | None = None,
                   ) -> LLMProvider:
    """Thu tu: test-inject fake -> settings (env/key store) -> loi that."""
    if test_fake is not None:
        return test_fake
    if settings is not None and hasattr(settings, "build_real"):
        real = settings.build_real()
        if real is not None:
            return SyncLlmAdapter(real)
    raise LLMProviderError("PROVIDER_NOT_CONFIGURED",
                           "Chua cau hinh AI Provider (Settings -> AI Provider).")
