"""Threads adapter (MAINTAINED) — port C:\dubtool\scripts\threads_post_one.py.

- Composer: nut New thread (fallback keyboard "n") -> textbox -> nut Post.
- Media: input[type=file]; video gate <=100MB, <=300s (check_video).
- Ack 3 duong: network hint (graphql/media-configure//api/v1/broadcast) /
  toast Posted / composer-closed fallback. Het 30s khong ack -> UNKNOWN, dung submit.
- UNSUPPORTED: delete, draft, audience (manual trong app Threads).
"""
from __future__ import annotations

import re
from pathlib import Path

from miro.adapters.core import SPECS, LiveChromeError, PlatformWorker

SPEC = SPECS["threads"]


def make_worker() -> PlatformWorker:
    return PlatformWorker(SPEC)


def resolve_post_url(arg: str) -> str:
    """Port resolve_post_url: post URL hoac ID -> URL chuan."""
    text = str(arg or "").strip()
    match = re.search(r"(?:threads\.com/)?(?:t/)?([A-Za-z0-9_-]{6,})", text)
    if not match:
        raise ValueError("Need a Threads post URL or ID.")
    code = match.group(1)
    if "threads.com" in text:
        found = re.search(r"https?://[^\s'\"]*threads\.com[^\s'\"]*", text)
        if found:
            return found.group(0)
    return f"https://www.threads.com/t/{code}/"


def sha256_of(path: str) -> str:
    import hashlib
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def download_one(arg: str, dest_dir=None) -> dict:
    """Read-only download 1 public Threads post qua yt-dlp. Port download_one.

    BE-D1: gate acquisition (allowlist threads + redirect + SSRF + caps +
    timeout kill + .part cleanup). Loi -> LiveChromeError before_submit.
    """
    url = resolve_post_url(arg)
    from miro.research import acquisition as _acq
    dest = Path(dest_dir) if dest_dir else Path.cwd()
    dest.mkdir(parents=True, exist_ok=True)
    match = re.search(r"/t/([A-Za-z0-9_-]+)", url)
    code = match.group(1) if match else "post"
    try:
        local = _acq.download_capped(
            url, dest, f"threads-{code}.%(ext)s", timeout=300,
            allow_extra=_acq.ALLOWLIST_THREADS)
    except _acq.AcquisitionError as exc:
        raise LiveChromeError(f"yt-dlp loi: {exc}"[:200],
                              before_submit=True)
    return {"url": url, "local_path": str(local),
            "sha256": sha256_of(str(local)), "receipt": "DOWNLOADED"}


def run_reconcile(shortcode: str, account: str, readback: list[dict]) -> dict:
    """Doi soat 1 shortcode voi readback eye (owner+post_id match). Khong post.

    F-RVW-06b (BE-C-3): sua sai vi tri arg — shortcode la post_id candidate
    (known_ids), khong phai want_text (param nay CO Y KHONG DUNG theo S5;
    truyen vao la dead write). want_tag de trong: match chi qua post_id
    trong CUNG record + author khop.
    """
    from miro.eye.threads import match_eye_records
    hit = match_eye_records(readback, account, "", "", [shortcode] if shortcode else [])
    if not hit:
        return {"shortcode": shortcode, "receipt": "UNKNOWN",
                "hint": "khong khop readback; never replay"}
    return {"shortcode": shortcode, "receipt": "VERIFIED",
            "url": hit.get("url", ""), "verified": True}


def send_comment(post_url: str = "", text: str = "", account: str = "",
                 live_page=None) -> dict:
    """Comment Threads — CHUA PORT (UNSUPPORTED).

    Chua trinh sat REA Q1-Q10 cho comment Threads (composer/reply/ack/
    receipt/guard/rollback chua co Evidence). Khong tu bia flow. Khi du
    checklist, port theo mau TikTok engage: guard trung + journal + cap.
    """
    return {"error": "UNSUPPORTED_COMMENT_THREADS",
            "hint": "chua trinh sat REA Q1-Q10; chua viet adapter",
            "post_url": post_url, "account": account,
            "comment_chars": len(str(text or ""))}


def send_message(thread_id: str = "", text: str = "", account: str = "",
                 live_page=None) -> dict:
    """Message/DM Threads — CHUA PORT (UNSUPPORTED, ly do nhu send_comment)."""
    return {"error": "UNSUPPORTED_MESSAGE_THREADS",
            "hint": "chua trinh sat REA Q1-Q10; chua viet adapter",
            "thread_id": thread_id, "account": account,
            "message_chars": len(str(text or ""))}
