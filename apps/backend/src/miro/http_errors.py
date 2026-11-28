"""Unified error envelope (additive, backward-compatible).

Legacy shapes kept as-is (BE-E audit C8):
  A. tasks router      -> {"detail": {"code": ..., "message": ...}}
  B. HTTPException     -> {"detail": "..."}
  C. run-message fails -> {"ok": False, "error": "CODE", ...}

This module ADDS a uniform ``error`` object alongside every legacy body:

    {"detail": <legacy, unchanged>,
     "ok": False,
     "error": {"code": <CODE>, "message": <human text>, "details"?: ...}}

Callers written against the legacy shapes keep working; new FE (Antigravity)
should read ``error.code`` / ``error.message`` only.
"""
from __future__ import annotations

from typing import Any


def _guess_code(status: int, detail: Any) -> str:
    if isinstance(detail, dict) and detail.get("code"):
        return str(detail["code"])
    if isinstance(detail, str):
        head = detail.split(":", 1)[0].strip()
        if head and head == head.upper() and len(head) <= 64:
            return head
    return f"HTTP_{status}"


def envelope(status: int, detail: Any, message: str = "",
             details: Any = None) -> dict[str, Any]:
    """Build the unified body. ``detail`` is passed through untouched."""
    code = _guess_code(status, detail)
    body: dict[str, Any] = {
        "detail": detail,
        "ok": False,
        "error": {"code": code,
                  "message": message or (str(detail) if isinstance(detail, str)
                                          else code)},
    }
    if details is not None:
        body["error"]["details"] = details
    return body
