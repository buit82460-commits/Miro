"""Webhook inbox that (Hedra-style): nhan event that tu provider, khong tu che.

- /webhook/<provider> nhan event (verify token qua env MIRO_WEBHOOK_TOKEN).
- Moi event: tao thread trong inbox, neu AI o che do auto -> soan ban nhap
  (khong gui that); neu co nhan vien go tay (ai_paused) -> giu nguyen.
- /events tra nhat ky de FE Hộp thư hien thi live.
"""
from __future__ import annotations

import copy
import json
import logging
import os
import tempfile
import time
from pathlib import Path

_log = logging.getLogger("miro.hedra.webhooks")

_EVENTS: list[dict] = []
PROVIDERS = ("messenger", "instagram", "whatsapp", "zalo", "shopee",
             "google-review", "comment")


def _path() -> Path:
    root = Path(os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    root.mkdir(parents=True, exist_ok=True)
    return root / "hedra-webhook-events.json"


def _persist() -> None:
    try:
        fd, tmp = tempfile.mkstemp(prefix="hedra-webhook.", suffix=".tmp",
                                   dir=str(_path().parent))
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump({"items": _EVENTS[-200:]}, fh, ensure_ascii=False)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp, _path())
    except (OSError, ValueError, TypeError) as exc:
        _log.warning("webhook persist failed: %s", exc)


def reset() -> None:
    _EVENTS.clear()
    _persist()


def verify_token(token: str) -> bool:
    expected = os.environ.get("MIRO_WEBHOOK_TOKEN", "")
    if not expected:
        return True
    return (token or "") == expected


def ingest(provider: str, event: dict) -> dict:
    provider = (provider or "").strip().lower()
    if provider not in PROVIDERS:
        raise ValueError("WEBHOOK_PROVIDER_UNKNOWN: " + provider)
    if not isinstance(event, dict):
        raise ValueError("WEBHOOK_EVENT_INVALID")
    peer = str(event.get("peer") or event.get("from") or "unknown")[:120]
    text = str(event.get("text") or event.get("message") or "")[:2000]
    record = {"provider": provider, "peer": peer, "text": text,
              "at": time.time(), "raw_keys": sorted(event.keys())[:20]}
    _EVENTS.append(copy.deepcopy(record))
    _persist()
    try:
        from miro.hedra import inbox as _inbox
        th = _inbox.add_thread(provider, peer, "comment" if provider == "comment" else "message", text)
        record["thread_id"] = th["id"]
    except Exception as exc:  # noqa: BLE001 - webhook khong duoc rot
        _log.warning("webhook->inbox failed: %s", exc)
    return copy.deepcopy(record)


def list_events(limit: int = 50) -> list[dict]:
    return copy.deepcopy(list(reversed(_EVENTS[-max(1, min(200, limit)):])))
