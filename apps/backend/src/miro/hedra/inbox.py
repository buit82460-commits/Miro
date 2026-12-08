"""Inbox: hop thu da kenh (Hedra-style) — read-only doi soat + ban nhap AI.

- Thread: hoi thoai tu 1 kenh (messenger/instagram/whatsapp/zalo/shopee/
  google-review) hoac comment (facebook/instagram). Moi thread: history,
  ai_draft, trang thai (new/replied/handoff/done), co AI (needs_human).
- Danh sach Khong nhan dung chung; nhan vien go tay -> AI tam dung.
"""
from __future__ import annotations

import copy
import hashlib
import json
import logging
import os
import tempfile
import time
from pathlib import Path

_log = logging.getLogger("miro.hedra.inbox")

_THREADS: dict[str, dict] = {}
_BLOCKLIST: list[str] = []


def _state_path(name: str) -> Path:
    root = Path(os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    root.mkdir(parents=True, exist_ok=True)
    return root / f"hedra-{name}.json"


def _persist() -> None:
    try:
        for name, data in (("threads", _THREADS), ("blocklist", {"items": _BLOCKLIST})):
            fd, tmp = tempfile.mkstemp(prefix=f"hedra-{name}.", suffix=".tmp",
                                       dir=str(_state_path(name).parent))
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                json.dump(data, fh, ensure_ascii=False)
                fh.flush()
                os.fsync(fh.fileno())
            os.replace(tmp, _state_path(name))
    except (OSError, ValueError, TypeError) as exc:
        _log.warning("inbox persist failed: %s", exc)


def _load() -> None:
    try:
        raw = json.loads(_state_path("threads").read_text(encoding="utf-8"))
        if isinstance(raw, dict):
            _THREADS.update({k: copy.deepcopy(v) for k, v in raw.items()})
    except (OSError, ValueError):
        pass
    try:
        raw = json.loads(_state_path("blocklist").read_text(encoding="utf-8"))
        if isinstance(raw, dict) and isinstance(raw.get("items"), list):
            _BLOCKLIST.extend([str(x) for x in raw["items"] if str(x).strip()])
    except (OSError, ValueError):
        pass


_load()


def reset() -> None:
    _THREADS.clear()
    _BLOCKLIST.clear()
    _persist()


def _norm(v: str) -> str:
    return (v or "").strip()


def add_thread(channel: str, peer: str, kind: str = "message",
               snippet: str = "") -> dict:
    channel, peer = _norm(channel), _norm(peer)
    if not channel or not peer:
        raise ValueError("THREAD_PEER_REQUIRED")
    tid = "thr-" + hashlib.sha256(f"{channel}:{peer}:{kind}".encode()).hexdigest()[:12]
    item = _THREADS.get(tid) or {
        "id": tid, "channel": channel, "peer": peer, "kind": _norm(kind) or "message",
        "messages": [], "ai_draft": "", "status": "new", "needs_human": False,
        "ai_paused": False, "created_at": time.time(),
    }
    if snippet:
        item["messages"].append({"from": "peer", "text": snippet[:2000], "at": time.time()})
        item["status"] = "new"
    _THREADS[tid] = copy.deepcopy(item)
    _persist()
    return copy.deepcopy(item)


def list_threads(needs_human: bool | None = None) -> list[dict]:
    items = list(_THREADS.values())
    if needs_human is not None:
        items = [t for t in items if bool(t.get("needs_human")) == needs_human]
    return copy.deepcopy(sorted(items, key=lambda t: t.get("created_at", 0), reverse=True))


def reply_thread(tid: str, text: str, by_human: bool = False) -> dict:
    item = _THREADS.get(_norm(tid))
    if item is None:
        raise ValueError("THREAD_NOT_FOUND")
    text = _norm(text)
    if not text:
        raise ValueError("REPLY_TEXT_REQUIRED")
    item["messages"].append({"from": "staff" if by_human else "ai",
                             "text": text[:4000], "at": time.time()})
    if by_human:
        item["ai_paused"] = True
    item["status"] = "replied"
    _persist()
    return copy.deepcopy(item)


def mark_handoff(tid: str, reason: str = "") -> dict:
    item = _THREADS.get(_norm(tid))
    if item is None:
        raise ValueError("THREAD_NOT_FOUND")
    item["needs_human"] = True
    item["status"] = "handoff"
    if reason:
        item["messages"].append({"from": "system", "text": f"handoff: {reason[:500]}",
                                 "at": time.time()})
    _persist()
    return copy.deepcopy(item)


def set_blocklist(items: list[str]) -> list[str]:
    global _BLOCKLIST
    _BLOCKLIST = sorted({s.strip() for s in (items or []) if s and s.strip()})
    _persist()
    return list(_BLOCKLIST)


def get_blocklist() -> list[str]:
    return list(_BLOCKLIST)


def is_blocked(text: str) -> str:
    low = (text or "").lower()
    for b in _BLOCKLIST:
        if b.lower() in low:
            return b
    return ""
