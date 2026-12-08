"""WhatsApp Coexistence: giu app dien thoai + Cloud API (Hedra-style).

- Trang thai: disconnected/connecting/coexist (ca 2 song song) / phone_only.
- Quy tac: nhan vien go tay tu dien thoai -> AI tam dung ngay (human_takeover);
  het ban -> AI tiep tuc. Khong tu dong gui that khi chua duyet.
"""
from __future__ import annotations

import copy
import json
import logging
import os
import tempfile
import time
from pathlib import Path

_log = logging.getLogger("miro.hedra.whatsapp")

_STATE: dict = {"status": "disconnected", "phone_number": "", "ai_paused": False,
                "events": []}


def _path() -> Path:
    root = Path(os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    root.mkdir(parents=True, exist_ok=True)
    return root / "hedra-whatsapp.json"


def _persist() -> None:
    try:
        fd, tmp = tempfile.mkstemp(prefix="hedra-wa.", suffix=".tmp", dir=str(_path().parent))
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(_STATE, fh, ensure_ascii=False)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp, _path())
    except (OSError, ValueError, TypeError) as exc:
        _log.warning("whatsapp persist failed: %s", exc)


def _load() -> None:
    try:
        raw = json.loads(_path().read_text(encoding="utf-8"))
        if isinstance(raw, dict):
            _STATE.update({k: raw[k] for k in ("status", "phone_number", "ai_paused") if k in raw})
            if isinstance(raw.get("events"), list):
                _STATE["events"] = raw["events"][-100:]
    except (OSError, ValueError):
        pass


_load()


def reset() -> None:
    _STATE.update({"status": "disconnected", "phone_number": "", "ai_paused": False, "events": []})
    _persist()


def status() -> dict:
    return copy.deepcopy(_STATE)


def connect(phone_number: str) -> dict:
    phone = (phone_number or "").strip()
    if not phone:
        raise ValueError("WHATSAPP_PHONE_REQUIRED")
    _STATE.update({"status": "coexist", "phone_number": phone, "ai_paused": False})
    _STATE["events"].append({"at": time.time(), "type": "connect", "phone": phone})
    _STATE["events"] = _STATE["events"][-100:]
    _persist()
    return copy.deepcopy(_STATE)


def human_takeover(reason: str = "staff replied from phone") -> dict:
    _STATE["ai_paused"] = True
    _STATE["events"].append({"at": time.time(), "type": "human_takeover", "reason": reason[:300]})
    _STATE["events"] = _STATE["events"][-100:]
    _persist()
    return copy.deepcopy(_STATE)


def resume_ai() -> dict:
    _STATE["ai_paused"] = False
    _STATE["events"].append({"at": time.time(), "type": "resume_ai"})
    _STATE["events"] = _STATE["events"][-100:]
    _persist()
    return copy.deepcopy(_STATE)
