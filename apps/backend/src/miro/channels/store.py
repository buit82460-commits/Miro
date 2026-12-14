"""Channels store: nhom kenh + bai dang (in-memory + JSON persist).

Moi channel gan 1 platform + 1 connection account (chi luu tham chieu).
Moi post: idempotency key + guard chong trung + state machine
draft -> scheduled -> posting -> posted | failed_before_post | unknown.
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

_log = logging.getLogger("miro.channels.store")

_CHANNELS: dict[str, dict] = {}
_POSTS: dict[str, dict] = {}


def _state_path(name: str) -> Path:
    root = Path(os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    root.mkdir(parents=True, exist_ok=True)
    return root / f"channels-{name}.json"


def _atomic_write_json(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=path.name + ".", suffix=".tmp",
                               dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp, path)
    except BaseException:
        try:
            Path(tmp).unlink(missing_ok=True)
        except OSError:
            pass
        raise


def _persist() -> None:
    try:
        _atomic_write_json(_state_path("channels"), _CHANNELS)
        _atomic_write_json(_state_path("posts"), _POSTS)
    except (OSError, ValueError, TypeError) as exc:
        _log.warning("channels persist failed: %s", exc)


def _load() -> None:
    global _CHANNELS, _POSTS
    for name, slot in (("channels", _CHANNELS), ("posts", _POSTS)):
        try:
            raw = json.loads(_state_path(name).read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        if isinstance(raw, dict):
            slot.update({k: copy.deepcopy(v) for k, v in raw.items()})


_load()


def reset() -> None:
    _CHANNELS.clear()
    _POSTS.clear()
    _persist()


def now() -> float:
    return time.time()


def put_channel(item: dict) -> dict:
    _CHANNELS[item["id"]] = copy.deepcopy(item)
    _persist()
    return copy.deepcopy(item)


def get_channel(cid: str) -> dict | None:
    item = _CHANNELS.get(cid)
    return copy.deepcopy(item) if item is not None else None


def list_channels(group: str = "") -> list[dict]:
    items = list(_CHANNELS.values())
    if group:
        items = [c for c in items if c.get("group") == group]
    return copy.deepcopy(sorted(items, key=lambda c: c["id"]))


def list_groups() -> list[dict]:
    seen: dict[str, dict] = {}
    for c in _CHANNELS.values():
        g = (c.get("group") or "").strip()
        if not g:
            continue
        info = seen.setdefault(g, {"name": g, "color": "", "emoji": "",
                                   "channels": []})
        info["channels"].append(c["id"])
        if not info["color"] and c.get("group_color"):
            info["color"] = c["group_color"]
        if not info["emoji"] and c.get("group_emoji"):
            info["emoji"] = c["group_emoji"]
    return copy.deepcopy(sorted(seen.values(), key=lambda g: g["name"]))


def set_channel_group(cid: str, group: str, color: str = "",
                      emoji: str = "") -> dict | None:
    item = _CHANNELS.get(cid)
    if item is None:
        return None
    item["group"] = (group or "").strip()[:60]
    if color:
        item["group_color"] = color[:20]
    if emoji:
        item["group_emoji"] = emoji[:8]
    _persist()
    return copy.deepcopy(item)


def delete_channel(cid: str) -> bool:
    if cid not in _CHANNELS:
        return False
    del _CHANNELS[cid]
    for p in _POSTS.values():
        if cid in (p.get("channel_ids") or []) and p.get("status") in ("draft", "scheduled"):
            p["channel_ids"] = [c for c in p["channel_ids"] if c != cid]
            if not p["channel_ids"]:
                p["status"] = "cancelled"
    _persist()
    return True


def put_post(item: dict) -> dict:
    _POSTS[item["id"]] = copy.deepcopy(item)
    _persist()
    return copy.deepcopy(item)


def get_post(pid: str) -> dict | None:
    item = _POSTS.get(pid)
    return copy.deepcopy(item) if item is not None else None


def list_posts(status: str = "") -> list[dict]:
    items = list(_POSTS.values())
    if status:
        items = [p for p in items if p.get("status") == status]
    return copy.deepcopy(sorted(items, key=lambda p: p.get("created_at", 0)))


def fingerprint(text: str, channel_ids: list[str], media_sha: str = "") -> str:
    canon = "|".join([text.strip(), ",".join(sorted(channel_ids)), media_sha.strip()])
    return hashlib.sha256(canon.encode("utf-8")).hexdigest()
