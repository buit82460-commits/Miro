"""Billing plans + API keys (Hedra-style)."""
from __future__ import annotations

import copy
import hashlib
import json
import logging
import os
import tempfile
import time
from pathlib import Path

_log = logging.getLogger("miro.hedra.billing")

PLANS = [
    {"id": "free", "name": "Miễn phí", "price": 0, "price_label": "0 ₫",
     "channels": 3, "file_mb": 50,
     "posts": "Không giới hạn*", "cta": "Bắt đầu miễn phí"},
    {"id": "creator", "name": "Creator", "price": 0, "was": 99000,
     "price_label": "0 ₫/tháng", "channels": 5,
     "file_mb": 500, "posts": "Không giới hạn*", "cta": "Chọn Creator"},
    {"id": "pro", "name": "Pro", "price": 0, "was": 249000,
     "price_label": "0 ₫/tháng", "channels": 15,
     "file_mb": 1024, "posts": "Không giới hạn*", "cta": "Chọn Pro", "popular": True},
    {"id": "business", "name": "Business", "price": 0, "was": 599000,
     "price_label": "0 ₫/tháng", "channels": 40,
     "file_mb": 2048, "posts": "Không giới hạn*", "cta": "Chọn Business", "api": True,
     "api_keys": 3},
    {"id": "agency", "name": "Agency 100", "price": 0, "was": 1290000,
     "price_label": "0 ₫/tháng", "channels": 100,
     "file_mb": 2048, "posts": "Không giới hạn*", "cta": "Chọn Agency 100", "api": True,
     "api_keys": 3},
]

ADDONS = [
    {"id": "extra10", "name": "Thêm 10 kênh", "price": 149000,
     "price_label": "+149.000 ₫/tháng", "channels": 10,
     "note": "Chỉ kèm gói Business, tối đa 3 lô (70 kênh). Chưa mở trong giai đoạn ra mắt.",
     "requires": "business", "max_qty": 3, "available": False},
    {"id": "over100", "name": "Trên 100 kênh", "price": 2490000,
     "price_label": "Từ 2.490.000 ₫/tháng",
     "note": "Báo giá riêng. Dùng project YouTube, R2 hoặc Drive của bạn.",
     "requires": "contact", "available": False},
]

_SUB: dict = {"plan_id": "free", "since": 0.0}
_KEYS: dict[str, dict] = {}


def _path(name: str) -> Path:
    root = Path(os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    root.mkdir(parents=True, exist_ok=True)
    return root / f"hedra-{name}.json"


def _persist() -> None:
    try:
        for name, data in (("billing", _SUB), ("apikeys", _KEYS)):
            fd, tmp = tempfile.mkstemp(prefix=f"hedra-{name}.", suffix=".tmp",
                                       dir=str(_path(name).parent))
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                json.dump(data, fh, ensure_ascii=False)
                fh.flush()
                os.fsync(fh.fileno())
            os.replace(tmp, _path(name))
    except (OSError, ValueError, TypeError) as exc:
        _log.warning("billing persist failed: %s", exc)


def reset() -> None:
    _SUB.update({"plan_id": "free", "since": 0.0})
    _KEYS.clear()
    _persist()


def list_plans() -> list[dict]:
    return copy.deepcopy(PLANS)


def list_addons() -> list[dict]:
    return copy.deepcopy(ADDONS)


def current_plan() -> dict:
    pid = _SUB.get("plan_id", "free")
    plan = next((p for p in PLANS if p["id"] == pid), PLANS[0])
    return {"plan": copy.deepcopy(plan), "since": _SUB.get("since", 0.0),
            "launch_note": "Giai đoạn ra mắt: mọi gói 0đ — mỗi tài khoản chỉ nhận miễn phí 1 gói"}


def quota_for(plan_id: str = "") -> dict:
    pid = (plan_id or _SUB.get("plan_id", "free") or "free").lower()
    plan = next((p for p in PLANS if p["id"] == pid), PLANS[0])
    return {"plan_id": pid, "channels": int(plan.get("channels", 3)),
            "file_mb": int(plan.get("file_mb", 50)),
            "api": bool(plan.get("api", False))}


def check_channel_quota(current_count: int) -> dict:
    q = quota_for()
    if current_count >= q["channels"]:
        raise ValueError(
            "PLAN_QUOTA_CHANNELS: goi %s chi %s kenh (dang co %s) - nang goi de them"
            % (q["plan_id"], q["channels"], current_count))
    return q


def choose_plan(plan_id: str) -> dict:
    pid = (plan_id or "").strip().lower()
    if pid not in {p["id"] for p in PLANS}:
        raise ValueError("PLAN_UNKNOWN")
    _SUB.update({"plan_id": pid, "since": time.time()})
    _persist()
    return current_plan()


def create_key(label: str = "") -> dict:
    raw = hashlib.sha256(f"{time.time()}:{label}:{os.urandom(8).hex()}".encode()).hexdigest()
    kid = "hk-" + raw[:8]
    _KEYS[kid] = {"id": kid, "label": (label or "")[:80], "prefix": raw[:8],
                  "created_at": time.time(), "revoked": False}
    _persist()
    return {"id": kid, "key": f"hedra_{raw}", "label": label}


def list_keys() -> list[dict]:
    return copy.deepcopy([{k: v[k] for k in ("id", "label", "prefix", "created_at", "revoked")
                           if k in v} for v in _KEYS.values()])


def revoke_key(kid: str) -> dict:
    item = _KEYS.get((kid or "").strip())
    if item is None:
        raise ValueError("KEY_NOT_FOUND")
    item["revoked"] = True
    _persist()
    return copy.deepcopy({k: item[k] for k in ("id", "label", "prefix", "created_at", "revoked")})
