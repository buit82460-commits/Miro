"""Dispatcher: Channels post -> adapter co san (browser that / YouTube API).

Quy uoc Miro (khong che flow dang):
- Moi channel gan 1 platform co adapter duy nhat (PLATFORM_RUNBOOK muc 1).
- YouTube: Data API qua miro.adapters.youtube_api (khong browser click).
- Con lai (tiktok/facebook/instagram/threads): browser that qua
  miro.adapters.live.LivePage — can page that inject + approval tuoi.
- Mac dinh dry-run: chi danh dau scheduled. allow_post=true + approval tuoi
  + page that moi bam that. UNKNOWN khong replay.
"""
from __future__ import annotations

import time

BROWSER_PLATFORMS = ("tiktok", "facebook", "instagram", "threads")


def dispatch(post: dict, channel: dict, allow_post: bool = False,
             page=None) -> dict:
    """Tra ve post da cap nhat status. Khong raise qua guard ngoai tru."""
    platform = str(channel.get("platform", "")).lower()
    if platform == "youtube":
        return _dispatch_youtube(post, channel, allow_post)
    if platform in BROWSER_PLATFORMS:
        return _dispatch_browser(post, channel, allow_post, page)
    post["status"] = "failed_before_post"
    post["publish_note"] = "ADAPTER_UNSUPPORTED: platform '%s' chua co adapter" % platform
    return post


def _approval_ok(post: dict) -> bool:
    ap = post.get("approval") or {}
    return (bool(ap.get("approved"))
            and ap.get("scope") == "channels_post"
            and str(ap.get("fingerprint") or "") == str(post.get("fingerprint") or ""))


def _dispatch_youtube(post: dict, channel: dict, allow_post: bool) -> dict:
    if not allow_post or not _approval_ok(post):
        post["status"] = "scheduled"
        post["publish_note"] = "DRY_RUN_PENDING_APPROVAL"
        return post
    media = str(post.get("media_path") or "")
    if not media:
        post["status"] = "failed_before_post"
        post["publish_note"] = "YOUTUBE_NEEDS_FILE: gan media_path that truoc"
        return post
    try:
        import asyncio
        from pathlib import Path as _Path

        from miro.adapters.youtube_api import upload_video
        if not _Path(media).exists():
            post["status"] = "failed_before_post"
            post["publish_note"] = "MEDIA_UNVERIFIED: khong resolve duoc file"
            return post
        out = asyncio.run(upload_video(
            media, post.get("text") or "",
            account=str(channel.get("account_id") or "").rsplit(":", 1)[-1]))
        post["status"] = "posted"
        post["remote_id"] = out.get("videoId", "")
        post["remote_url"] = out.get("url", "")
        post["posted_at"] = time.time()
        return post
    except Exception as exc:  # noqa: BLE001 - UNKNOWN, khong replay
        post["status"] = "unknown"
        post["publish_note"] = "UNKNOWN: %s" % str(exc)[:300]
        return post


def _dispatch_browser(post: dict, channel: dict, allow_post: bool,
                      page=None) -> dict:
    platform = str(channel.get("platform", "")).lower()
    if not allow_post or not _approval_ok(post):
        post["status"] = "scheduled"
        post["publish_note"] = "DRY_RUN_PENDING_APPROVAL"
        return post
    if page is None:
        post["status"] = "scheduled"
        post["publish_note"] = "BROWSER_PENDING: doi page that inject (mo web len dang)"
        return post
    try:
        from miro.adapters.live import LivePage
        worker = LivePage(page, platform,
                          account=str(channel.get("account_id") or ""))
        out = worker.submit_once({
            "text": post.get("text") or "",
            "item": {"media_path": post.get("media_path") or "",
                     "local_path": post.get("media_path") or ""},
        })
        post["status"] = "posted"
        post["remote_url"] = out.get("url", "")
        post["posted_at"] = time.time()
        return post
    except Exception as exc:  # noqa: BLE001 - UNKNOWN, khong replay
        post["status"] = "unknown"
        post["publish_note"] = "UNKNOWN: %s" % str(exc)[:300]
        return post


def run_due(now: float = 0) -> dict:
    """Quet posts scheduled den gio -> dispatch qua adapter (khong page = giu)."""
    from miro.channels import service as _svc
    from miro.channels import store as _store
    now = now or time.time()
    ran, kept = [], []
    for p in _store.list_posts("scheduled"):
        if (p.get("scheduled_at") or 0) and p["scheduled_at"] <= now:
            try:
                ch = _store.get_channel((p.get("channel_ids") or [""])[0])
                if ch is None:
                    continue
                updated = dispatch(p, ch, allow_post=True, page=None)
                _store.put_post(updated)
                (ran if updated.get("status") == "posted" else kept).append(p["id"])
            except Exception:
                kept.append(p["id"])
    return {"ran": ran, "kept": kept, "at": now}
