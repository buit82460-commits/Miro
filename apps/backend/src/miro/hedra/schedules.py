"""Schedules: lich tu dong theo khung gio co dinh (Hedra-style).

- Schedule: ap dung 1 kenh hoac 1 nhom kenh; ngay trong tuan + khung gio/ngay
  (toi da 24); jitter +-phut; khoang cach toi thieu; tran bai/ngay; bat/tat.
- Xem truoc 7 ngay: o nao con trong / da co bai (doc tu channels posts).
- Xep bai vao khung trong ke tiep (repack) — khong bao gio dang trung.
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

_log = logging.getLogger("miro.hedra.schedules")

_SCHEDULES: dict[str, dict] = {}
DAY_S = 86400


def _state_path() -> Path:
    root = Path(os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    root.mkdir(parents=True, exist_ok=True)
    return root / "hedra-schedules.json"


def _persist() -> None:
    try:
        fd, tmp = tempfile.mkstemp(prefix="hedra-schedules.", suffix=".tmp",
                                   dir=str(_state_path().parent))
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(_SCHEDULES, fh, ensure_ascii=False)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp, _state_path())
    except (OSError, ValueError, TypeError) as exc:
        _log.warning("schedules persist failed: %s", exc)


def _load() -> None:
    try:
        raw = json.loads(_state_path().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return
    if isinstance(raw, dict):
        _SCHEDULES.update({k: copy.deepcopy(v) for k, v in raw.items()})


_load()


def reset() -> None:
    _SCHEDULES.clear()
    _persist()


def _norm(v: str) -> str:
    return (v or "").strip()


def create_schedule(name: str, channel_ids: list[str], group: str = "",
                    days: list[int] | None = None,
                    slots: list[str] | None = None,
                    jitter_min: int = 0, min_gap_min: int = 0,
                    daily_cap: int = 0) -> dict:
    name = _norm(name)
    if not name:
        raise ValueError("SCHEDULE_NAME_REQUIRED")
    if len(name) > 60:
        raise ValueError("SCHEDULE_NAME_TOO_LONG")
    cids = [c for c in (channel_ids or []) if _norm(c)]
    if not cids and not _norm(group):
        raise ValueError("SCHEDULE_TARGET_REQUIRED: can 1 kenh hoac 1 nhom")
    days = sorted({d for d in (days or [0, 1, 2, 3, 4, 5, 6]) if 0 <= d <= 6}) or [0, 1, 2, 3, 4, 5, 6]
    slots = sorted({s for s in (slots or ["09:00"]) if _norm(s)}) or ["09:00"]
    if len(slots) > 24:
        raise ValueError("SCHEDULE_SLOTS_TOO_MANY: toi da 24 khung/ngay")
    sid = "sch-" + hashlib.sha256(f"{name}:{','.join(sorted(cids))}:{_norm(group)}".encode()).hexdigest()[:12]
    if sid in _SCHEDULES:
        raise ValueError("SCHEDULE_EXISTS")
    item = {"id": sid, "name": name, "channel_ids": sorted(cids),
            "group": _norm(group), "days": days, "slots": slots,
            "jitter_min": max(0, min(60, int(jitter_min or 0))),
            "min_gap_min": max(0, int(min_gap_min or 0)),
            "daily_cap": max(0, int(daily_cap or 0)),
            "enabled": True, "created_at": time.time()}
    _SCHEDULES[sid] = copy.deepcopy(item)
    _persist()
    return copy.deepcopy(item)


def list_schedules() -> list[dict]:
    return copy.deepcopy(sorted(_SCHEDULES.values(), key=lambda s: s["name"]))


def get_schedule(sid: str) -> dict | None:
    item = _SCHEDULES.get(sid)
    return copy.deepcopy(item) if item is not None else None


def set_enabled(sid: str, enabled: bool) -> dict:
    item = _SCHEDULES.get(sid)
    if item is None:
        raise ValueError("SCHEDULE_NOT_FOUND")
    item["enabled"] = bool(enabled)
    _persist()
    return copy.deepcopy(item)


def _day_posts(day_start: int) -> list[dict]:
    try:
        from miro.channels.service import list_posts
        posts = [p.model_dump() for p in list_posts()]
    except Exception:
        return []
    return [p for p in posts
            if p.get("scheduled_at") and day_start <= p["scheduled_at"] < day_start + DAY_S]


def preview_7_days(sid: str) -> dict:
    item = _SCHEDULES.get(sid)
    if item is None:
        raise ValueError("SCHEDULE_NOT_FOUND")
    days_out = []
    today = int(time.time() // DAY_S) * DAY_S
    for i in range(7):
        day_start = today + i * DAY_S
        wday = (time.localtime(day_start).tm_wday + 1) % 7
        active = wday in item["days"] and item["enabled"]
        posts = _day_posts(day_start) if active else []
        taken = {time.strftime("%H:%M", time.localtime(p["scheduled_at"])) for p in posts}
        free = [s for s in item["slots"] if s not in taken] if active else []
        days_out.append({"date": time.strftime("%Y-%m-%d", time.localtime(day_start)),
                         "active": active, "slots": item["slots"],
                         "taken": sorted(taken), "free": free})
    return {"schedule_id": sid, "days": days_out}


def next_free_slot(sid: str) -> dict:
    prev = preview_7_days(sid)
    for d in prev["days"]:
        if d["active"] and d["free"]:
            hour, minute = d["free"][0].split(":")
            base = time.mktime(time.strptime(d["date"] + f" {hour}:{minute}", "%Y-%m-%d %H:%M"))
            return {"schedule_id": sid, "date": d["date"], "slot": d["free"][0],
                    "scheduled_at": float(base)}
    raise ValueError("SCHEDULE_NO_FREE_SLOT: 7 ngay toi khong con o trong")
