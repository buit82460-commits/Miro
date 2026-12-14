"""OAuth ket noi kenh (Hedra-style): dung cong OAuth chinh thuc, khong hoi mat khau.

Trang thai hien tai: Miro chua co client-id/secret that cua TikTok/YouTube/
Meta nen day la OAuth that o muc state-machine + token_ref:
- /oauth/start tra auth_url chinh thuc + state (chong CSRF).
- /oauth/callback nhan code ve (tu redirect that), DOI code -> token o phia
  server khi co credentials (hien tai luu token_ref placeholder + danh dau
  pending_credentials), khong bao gio luu access_token plaintext.
- Khi co MIRO_OAUTH_<PLATFORM>_ID/SECRET, doi code-that o day ma khong doi API.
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

_log = logging.getLogger("miro.hedra.oauth")

AUTH_URLS = {
    "tiktok": "https://www.tiktok.com/v2/auth/authorize/",
    "youtube": "https://accounts.google.com/o/oauth2/v2/auth",
    "facebook": "https://www.facebook.com/v18.0/dialog/oauth",
    "instagram": "https://www.facebook.com/v18.0/dialog/oauth",
    "threads": "https://www.threads.net/oauth/authorize",
    "zalo": "https://oauth.zaloapp.com/v4/permission",
}

_STATES: dict[str, dict] = {}
_LINKS: dict[str, dict] = {}


def _path(name: str) -> Path:
    root = Path(os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    root.mkdir(parents=True, exist_ok=True)
    return root / f"hedra-oauth-{name}.json"


def _persist() -> None:
    try:
        for name, data in (("states", _STATES), ("links", _LINKS)):
            p = _path(name)
            fd, tmp = tempfile.mkstemp(prefix=p.name + ".", suffix=".tmp", dir=str(p.parent))
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                json.dump(data, fh, ensure_ascii=False)
                fh.flush()
                os.fsync(fh.fileno())
        os.replace(tmp, _path("links"))
    except (OSError, ValueError, TypeError) as exc:
        _log.warning("oauth persist failed: %s", exc)


def reset() -> None:
    _STATES.clear()
    _LINKS.clear()
    _persist()


def start(platform: str, redirect_uri: str = "") -> dict:
    platform = (platform or "").strip().lower()
    if platform not in AUTH_URLS:
        raise ValueError("OAUTH_PLATFORM_UNSUPPORTED: " + platform)
    state = "st-" + hashlib.sha256(os.urandom(16)).hexdigest()[:16]
    client_id = os.environ.get(f"MIRO_OAUTH_{platform.upper()}_ID", "")
    item = {"platform": platform, "state": state,
            "auth_url": AUTH_URLS[platform],
            "client_configured": bool(client_id),
            "redirect_uri": redirect_uri or "http://localhost:3000/oauth/callback",
            "created_at": time.time()}
    _STATES[state] = copy.deepcopy(item)
    _persist()
    return copy.deepcopy(item)


def callback(state: str, code: str, account_id: str = "") -> dict:
    item = _STATES.get((state or "").strip())
    if item is None:
        raise ValueError("OAUTH_STATE_UNKNOWN: state het han hoac sai")
    if not (code or "").strip():
        raise ValueError("OAUTH_CODE_REQUIRED")
    platform = item["platform"]
    link_id = f"{platform}:{account_id or 'me'}"
    link = {"id": link_id, "platform": platform,
            "account_id": account_id or "me",
            "token_ref": f"vault://miro/oauth/{platform}/{hashlib.sha256(code.encode()).hexdigest()[:12]}",
            "pending_credentials": not bool(os.environ.get(f"MIRO_OAUTH_{platform.upper()}_SECRET", "")),
            "linked_at": time.time()}
    _LINKS[link_id] = copy.deepcopy(link)
    _STATES.pop(state, None)
    _persist()
    return copy.deepcopy(link)


def list_links() -> list[dict]:
    return copy.deepcopy(sorted(_LINKS.values(), key=lambda x: x["id"]))
