"""Channels service: nhom kenh + bai dang (Hedra-style).

Quy uoc:
- Channel phai gan platform co trong registry + account co trong
  connections (khong tu che platform/account).
- Post: guard chong trung theo fingerprint (text+kenh+media) + idempotency
  key; UNKNOWN khong replay (chi reconcile read-only doi status).
- Post that (allow_post=true): chi sau approval tuoi scope=channels_post,
  fingerprint khop. Mac dinh dry-run.
"""
from __future__ import annotations

import hashlib
import uuid

from miro.browser.errors import RegistryError
from miro.channels import store as _store
from miro.channels.models import ApprovalIn, ChannelOut, PostCreate, PostOut


def _norm(v: str) -> str:
    return (v or "").strip()


def _channel_out(item: dict) -> ChannelOut:
    return ChannelOut(**{k: item.get(k, "") if k != "is_default" else bool(item.get(k))
                         for k in ("id", "name", "platform", "account_id",
                                   "group", "profile_binding_id",
                                   "is_default", "status")})


def _post_out(item: dict) -> PostOut:
    return PostOut(**item)


def _check_platform(platform: str) -> None:
    try:
        from miro.platforms import store as _plats
        live = _plats.list_platforms()
        ids = {str(p.get("id", "")).lower() for p in live.get("platforms", [])}
    except Exception:
        ids = set()
    if ids and platform.lower() not in ids:
        raise RegistryError(f"CHANNEL_PLATFORM_UNKNOWN: platform '{platform}' khong co trong registry")


def _check_account(account_id: str, platform: str) -> dict:
    from miro.connections import store as _conn
    item = _conn.get(account_id)
    if item is None:
        # thu tim theo platform:account_id
        item = _conn.get(f"{platform}:{account_id}")
    if item is None:
        raise RegistryError(f"CHANNEL_ACCOUNT_MISSING: account '{account_id}' chua ket noi (connections)")
    if str(item.get("platform", "")).lower() != platform.lower():
        raise RegistryError("CHANNEL_ACCOUNT_PLATFORM_MISMATCH: account khac platform voi channel")
    return item


def create_channel(name: str, platform: str, account_id: str,
                   group: str = "", profile_binding_id: str = "",
                   is_default: bool = False) -> ChannelOut:
    platform = _norm(platform).lower()
    account_id = _norm(account_id)
    name = _norm(name)
    if not name or not platform or not account_id:
        raise RegistryError("CHANNEL_ID_REQUIRED: thieu name/platform/account_id")
    _check_platform(platform)
    acct = _check_account(account_id, platform)
    try:
        from miro.hedra import billing as _billing
        _billing.check_channel_quota(len(_store.list_channels()))
    except RegistryError:
        raise
    except Exception:
        pass
    try:
        from miro.hedra import billing as _billing
        _billing.check_channel_quota(len(_store.list_channels()))
    except ValueError as exc:
        raise RegistryError(str(exc)) from None
    cid = f"ch-{hashlib.sha256(f'{platform}:{account_id}:{name}'.encode()).hexdigest()[:12]}"
    if _store.get_channel(cid) is not None:
        raise RegistryError("CHANNEL_EXISTS: kenh da ton tai")
    item = {
        "id": cid, "name": name, "platform": platform,
        "account_id": acct.get("id", account_id),
        "group": _norm(group),
        "profile_binding_id": _norm(profile_binding_id) or str(acct.get("profile_binding_id", "")),
        "is_default": bool(is_default), "status": "connected",
    }
    return _channel_out(_store.put_channel(item))


def list_channels(group: str = "") -> list[ChannelOut]:
    return [_channel_out(c) for c in _store.list_channels(_norm(group))]


def list_groups() -> list[dict]:
    return _store.list_groups()


def set_channel_group(cid: str, group: str, color: str = "",
                      emoji: str = "") -> dict:
    item = _store.set_channel_group(_norm(cid), group, color, emoji)
    if item is None:
        raise RegistryError("CHANNEL_NOT_FOUND")
    return item


def disconnect_channel(cid: str) -> ChannelOut:
    item = _store.get_channel(_norm(cid))
    if item is None:
        raise RegistryError("CHANNEL_NOT_FOUND")
    item["status"] = "disconnected"
    return _channel_out(_store.put_channel(item))


def delete_channel(cid: str) -> dict:
    if not _store.delete_channel(_norm(cid)):
        raise RegistryError("CHANNEL_NOT_FOUND")
    return {"deleted": _norm(cid)}


def create_post(body: PostCreate) -> PostOut:
    text = (body.text or "").strip()
    if not text:
        raise RegistryError("POST_TEXT_REQUIRED")
    channel_ids = [c for c in (body.channel_ids or []) if _norm(c)]
    if not channel_ids:
        raise RegistryError("POST_CHANNEL_REQUIRED")
    channels = []
    for cid in channel_ids:
        ch = _store.get_channel(cid)
        if ch is None:
            raise RegistryError(f"POST_CHANNEL_UNKNOWN: kenh '{cid}' khong ton tai")
        channels.append(ch)
    fp = _store.fingerprint(text, sorted(channel_ids), body.media_sha or "")
    idem = _norm(body.idempotency_key)
    pid = f"post-{hashlib.sha256((idem or fp).encode()).hexdigest()[:12]}" if idem else f"post-{uuid.uuid4().hex[:12]}"
    existing = _store.get_post(pid)
    if existing is not None:
        return _post_out(existing)
    for p in _store.list_posts():
        if p.get("fingerprint") == fp and p.get("status") in ("scheduled", "posting", "posted"):
            raise RegistryError("POST_DUPLICATE: bai da co tren cung kenh (fingerprint trung)")
    status = "scheduled" if (body.scheduled_at or 0) > 0 else "draft"
    mode = (body.mode or "").strip()
    if mode and mode not in ("draft", "schedule", "publish_now"):
        raise RegistryError("POST_MODE_UNKNOWN: mode phai la draft/schedule/publish_now")
    if mode == "schedule" and not (body.scheduled_at or 0) > 0:
        raise RegistryError("POST_SCHEDULE_REQUIRED: schedule can scheduled_at")
    if mode == "publish_now" and (body.scheduled_at or 0) > 0:
        raise RegistryError("POST_SCHEDULE_CONFLICT: publish_now khong kem scheduled_at")
    if mode == "publish_now":
        status = "scheduled"
    for t in (body.targets or []):
        opts = (t.get("options") or {}) if isinstance(t, dict) else {}
        priv = str(opts.get("privacy_level") or opts.get("privacyStatus") or "")
        if t.get("channel_id") and "tiktok" in str(t.get("channel_id", "")).lower():
            pass
        if priv and priv not in ("PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS",
                                 "FOLLOWER_OF_CREATOR", "SELF_ONLY",
                                 "public", "unlisted", "private"):
            raise RegistryError("POST_PRIVACY_UNKNOWN: muc rieng tu khong hop le")
    item = {
        "id": pid, "text": text, "channel_ids": sorted(channel_ids),
        "media_sha": _norm(body.media_sha or ""),
        "media_path": _norm(getattr(body, "media_path", "") or ""),
        "fingerprint": fp,
        "status": status, "scheduled_at": body.scheduled_at or 0,
        "created_at": _store.now(), "approval": {},
        "mode": mode or ("schedule" if (body.scheduled_at or 0) > 0 else "draft"),
        "targets": list(body.targets or []),
    }
    return _post_out(_store.put_post(item))


def approve_post(post_id: str, approval: ApprovalIn) -> PostOut:
    item = _store.get_post(_norm(post_id))
    if item is None:
        raise RegistryError("POST_NOT_FOUND")
    if _norm(approval.scope) != "channels_post":
        raise RegistryError("APPROVAL_SCOPE_MISMATCH: can scope=channels_post")
    item["approval"] = {"scope": "channels_post", "revision": int(approval.revision or 0),
                        "fingerprint": item["fingerprint"], "approved": True,
                        "approved_at": _store.now()}
    if item.get("status") == "draft":
        item["status"] = "scheduled"
    return _post_out(_store.put_post(item))


def publish_post(post_id: str, allow_post: bool = False) -> PostOut:
    item = _store.get_post(_norm(post_id))
    if item is None:
        raise RegistryError("POST_NOT_FOUND")
    if item.get("status") == "posted":
        return _post_out(item)
    if not allow_post:
        item["status"] = "scheduled" if item.get("status") != "draft" else "draft"
        return _post_out(_store.put_post(item))
    ap = item.get("approval") or {}
    if not ap.get("approved") or ap.get("scope") != "channels_post":
        raise RegistryError("POST_APPROVAL_REQUIRED: can approval tuoi scope=channels_post")
    if str(ap.get("fingerprint") or "") != str(item.get("fingerprint") or ""):
        raise RegistryError("FINGERPRINT_CONFLICT: noi dung doi sau duyet")
    # Noi adapter co san: YouTube Data API / browser that qua LivePage.
    # Khong page that -> giu scheduled + note BROWSER_PENDING (dung lich chay sau).
    from miro.channels import dispatch as _dispatch
    ch = _store.get_channel((item.get("channel_ids") or [""])[0])
    if ch is None:
        raise RegistryError("POST_CHANNEL_UNKNOWN")
    item["status"] = "posting"
    _store.put_post(item)
    updated = _dispatch.dispatch(dict(item), ch, allow_post=True, page=None)
    return _post_out(_store.put_post(updated))


def run_due_posts(now: float = 0) -> dict:
    from miro.channels import dispatch as _dispatch
    return _dispatch.run_due(now)


def browser_live_post(post_id: str, tab_id: str = "",
                      profile_binding_id: str = "") -> dict:
    """Bam that 1 bai bang browser that.

    Hien tai: chua co worker bridge-page inject truc tiep vao Channels
    (page that thuoc TaskService/BrowserRuntime theo luat 1-owner).
    Tra ve trang thai trung thuc de worker lich goi sau, khong tu mo web.
    """
    item = _store.get_post(_norm(post_id))
    if item is None:
        raise RegistryError("POST_NOT_FOUND")
    ap = item.get("approval") or {}
    if not ap.get("approved") or ap.get("scope") != "channels_post":
        raise RegistryError("POST_APPROVAL_REQUIRED: can approval tuoi scope=channels_post")
    if str(ap.get("fingerprint") or "") != str(item.get("fingerprint") or ""):
        raise RegistryError("FINGERPRINT_CONFLICT: noi dung doi sau duyet")
    ch = _store.get_channel((item.get("channel_ids") or [""])[0])
    platform = str((ch or {}).get("platform", "")).lower() if ch else ""
    if platform == "youtube":
        from miro.channels import dispatch as _dispatch
        updated = _dispatch.dispatch(dict(item), ch or {}, allow_post=True, page=None)
        return _store.put_post(updated)
    return {"post_id": item["id"], "status": item.get("status"),
            "note": "BROWSER_PENDING: can worker bridge-page (tab_id=%s, profile=%s); dung /channels/run-due hoac TaskService de bam that" % (_norm(tab_id), _norm(profile_binding_id))}


def reconcile_post(post_id: str) -> PostOut:
    """Doi soat read-only: UNKNOWN khong replay, khong doi status tu y."""
    item = _store.get_post(_norm(post_id))
    if item is None:
        raise RegistryError("POST_NOT_FOUND")
    return _post_out(item)


def list_posts(status: str = "") -> list[PostOut]:
    return [_post_out(p) for p in _store.list_posts(_norm(status))]
