"""Shared acquisition enforcement — BE-D1 Item 5 (single choke point).

Moi acquisition qua yt-dlp (research/media_provider, studio/pipeline,
studio/media, adapters download_one) phai di qua validate_url() + caps
o day TRUOC KHI spawn subprocess. Fail-closed, khong retry kieu khac.

Chinh sach (de xuat, giu BLOCKED toi khi co approval per-task):
- https only; domain allowlist (youtube/tiktok mac dinh; fb/ig mac dinh OFF).
- Redirect validation: webpage_url sau resolve phai cung allowlist + https.
- SSRF guard: tu choi localhost / RFC1918 / link-local / loopback o URL
  da resolve (DNS that; test inject _dns de offline).
- Caps: max_filesize 200M, max_duration 1800s (pre-check, TOO_LONG),
  format bv*[height<=360]+ba/b[height<=360]/b, --no-playlist.
- Timeouts: resolve/metadata 60s, download 900s; timeout -> kill + xoa .part.
- Storage: chi temp cach ly (mi-ephem-*), per-task <= 1GB, auto-cleanup.
- Ma loi fail-closed: YTDLP_MISSING / FETCH_FAILED / DOWNLOAD_FAILED /
  TOO_LONG / REFUSED_* (domain/redirect/ssrf/quota).

Khong phan tich media o day (MEDIA_BYPASS rule): chi lay file + validate.
"""
from __future__ import annotations

import ipaddress
import shutil
import socket
import subprocess
from pathlib import Path
from urllib.parse import urlparse

ALLOWLIST_DEFAULT = frozenset({
    "youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be",
    "tiktok.com", "www.tiktok.com", "m.tiktok.com",
    "vm.tiktok.com", "vt.tiktok.com",
})
ALLOWLIST_SOCIAL = frozenset({
    "facebook.com", "www.facebook.com", "m.facebook.com", "fb.watch",
    "instagram.com", "www.instagram.com",
})
ALLOWLIST_THREADS = frozenset({"threads.com", "www.threads.com"})
ALLOWLIST_FLOW = frozenset({"flow.google.com"})

MAX_FILESIZE_MB = 200
MAX_FILESIZE_ARG = "200M"
MAX_DURATION_S = 1800
MAX_BATCH = 40
RESOLVE_TIMEOUT_S = 60
DOWNLOAD_TIMEOUT_S = 900
TASK_TEMP_QUOTA_BYTES = 1 << 30  # 1GB per-task temp cach ly
FORMAT_SELECTOR = "bv*[height<=360]+ba/b[height<=360]/b"


class AcquisitionError(RuntimeError):
    """Loi acquisition fail-closed; message luon bat dau bang ma CODE:."""


def _host_of(url: str) -> str:
    return (urlparse(url or "").hostname or "").lower().strip().rstrip(".")


def resolve_ips(host: str) -> list[str]:
    """DNS that -> IP strings. Monkeypatch duoc trong test (offline)."""
    try:
        infos = socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
    except OSError as exc:
        raise AcquisitionError(f"REFUSED_DNS: khong resolve duoc {host}: {exc}") from exc
    return sorted({info[4][0] for info in infos if info and info[4]})


def _ip_is_public(ip: str) -> bool:
    try:
        addr = ipaddress.ip_address(ip)
    except ValueError:
        return False
    return not (addr.is_private or addr.is_loopback or addr.is_link_local
                or addr.is_multicast or addr.is_reserved or addr.is_unspecified)


def validate_url(url: str, *, allow_extra: frozenset = frozenset(),
                 allow_social: bool = False,
                 _dns=None) -> str:
    """Gate tien-exec: https + allowlist + SSRF. Tra URL sach, loi -> raise."""
    text = (url or "").strip()
    if not text:
        raise AcquisitionError("REFUSED_EMPTY: URL rong.")
    parts = urlparse(text)
    if parts.scheme.lower() != "https":
        raise AcquisitionError(
            f"REFUSED_SCHEME: chi cho phep https, got '{parts.scheme}'.")
    host = _host_of(text)
    if not host:
        raise AcquisitionError("REFUSED_HOST: khong tach duoc host.")
    allowed = set(ALLOWLIST_DEFAULT) | set(allow_extra or ())
    if allow_social:
        allowed |= set(ALLOWLIST_SOCIAL)
    if host not in allowed and not host.endswith(".googlevideo.com"):
        raise AcquisitionError(
            f"REFUSED_DOMAIN: host '{host}' ngoai allowlist.")
    dns = _dns or resolve_ips
    try:
        ips = dns(host)
    except OSError as exc:
        raise AcquisitionError(
            f"REFUSED_DNS: khong resolve duoc {host}: {exc}") from exc
    for ip in ips:
        if not _ip_is_public(ip):
            raise AcquisitionError(
                f"REFUSED_SSRF: host '{host}' resolve ve IP noi bo {ip}.")
    return text


def check_webpage_url(page_url: str, *, allow_extra: frozenset = frozenset(),
                      allow_social: bool = False, _dns=None) -> str:
    """Redirect validation: webpage_url sau resolve phai allowlist + https."""
    text = (page_url or "").strip()
    if not text:
        raise AcquisitionError("REFUSED_REDIRECT: thieu webpage_url.")
    return validate_url(text, allow_extra=allow_extra,
                        allow_social=allow_social, _dns=_dns)


def check_duration(seconds: float | None,
                   cap: float = MAX_DURATION_S) -> None:
    if seconds is not None and seconds > cap:
        raise AcquisitionError(
            f"TOO_LONG: video {seconds:.0f}s vuot gioi han {cap:.0f}s.")


def check_dir_quota(work_dir: str | Path,
                    cap_bytes: int = TASK_TEMP_QUOTA_BYTES) -> None:
    """Per-task temp quota: tong size hien tai phai < cap truoc khi tai."""
    work = Path(work_dir)
    if not work.is_dir():
        return
    total = 0
    for path in work.rglob("*"):
        try:
            if path.is_file():
                total += path.stat().st_size
        except OSError:
            continue
        if total >= cap_bytes:
            break
    if total >= cap_bytes:
        raise AcquisitionError(
            f"REFUSED_QUOTA: temp {total}B vuot quota {cap_bytes}B.")


def yt_dlp_path() -> str:
    path = shutil.which("yt-dlp")
    if not path:
        raise AcquisitionError("YTDLP_MISSING: can yt-dlp de lay media.")
    return path


def cleanup_part_files(work_dir: str | Path) -> int:
    """Xoa .part do dang sau timeout/loi. Tra so file da xoa."""
    removed = 0
    try:
        paths = list(Path(work_dir).glob("*.part"))
    except OSError:
        return 0
    for path in paths:
        try:
            if path.is_file():
                path.unlink()
                removed += 1
        except OSError:
            continue
    return removed


def resolve_metadata(url: str, *, timeout: int = RESOLVE_TIMEOUT_S,
                     allow_extra: frozenset = frozenset(),
                     allow_social: bool = False, _dns=None,
                     _run=None) -> dict:
    """Resolve --skip-download truoc: title/duration/uploader/webpage_url.

    _run inject duoc de test offline (mock subprocess.run).
    """
    clean = validate_url(url, allow_extra=allow_extra,
                         allow_social=allow_social, _dns=_dns)
    runner = _run or subprocess.run
    try:
        proc = runner(
            [yt_dlp_path(), "--skip-download", "--no-playlist",
             "--print",
             "%(title)s\x1f%(duration)s\x1f%(uploader)s\x1f%(webpage_url)s",
             clean],
            capture_output=True, text=True, timeout=timeout)
    except FileNotFoundError as exc:
        raise AcquisitionError(f"YTDLP_MISSING: {exc}") from exc
    except subprocess.TimeoutExpired as exc:
        raise AcquisitionError(
            f"FETCH_FAILED: resolve qua {timeout}s (timeout kill).") from exc
    if proc.returncode:
        raise AcquisitionError(
            "FETCH_FAILED: khong lay duoc metadata: "
            f"{(proc.stderr or '').strip()[-200:]}")
    line = (proc.stdout or "").strip().splitlines()
    raw = line[-1] if line else ""
    parts = raw.split("\x1f")
    while len(parts) < 4:
        parts.append("")
    try:
        duration = float(parts[1]) if parts[1] not in ("", "NA") else None
    except ValueError:
        duration = None
    page_url = (parts[3] or "").strip() or clean
    check_webpage_url(page_url, allow_extra=allow_extra,
                      allow_social=allow_social, _dns=_dns)
    check_duration(duration)
    return {"title": parts[0].strip(), "duration": duration,
            "uploader": parts[2].strip(), "url": page_url}


def download_capped(url: str, work_dir: str | Path, pattern: str, *,
                    timeout: int = DOWNLOAD_TIMEOUT_S,
                    allow_extra: frozenset = frozenset(),
                    allow_social: bool = False, _dns=None,
                    _run=None) -> Path:
    """Tai co cap: validate -> quota -> duration precheck -> yt-dlp capped.

    pattern: ten file mau kieu "src.%(ext)s" (yt-dlp template).
    Tra Path file video lon nhat; loi/timeout -> cleanup .part + raise.
    """
    clean = validate_url(url, allow_extra=allow_extra,
                         allow_social=allow_social, _dns=_dns)
    work = Path(work_dir)
    work.mkdir(parents=True, exist_ok=True)
    check_dir_quota(work)
    meta = resolve_metadata(clean, allow_extra=allow_extra,
                            allow_social=allow_social, _dns=_dns, _run=_run)
    check_duration(meta.get("duration"))
    check_webpage_url(meta["url"], allow_extra=allow_extra,
                      allow_social=allow_social, _dns=_dns)
    runner = _run or subprocess.run
    try:
        proc = runner(
            [yt_dlp_path(), "-f", FORMAT_SELECTOR,
             "--no-playlist", "--max-filesize", MAX_FILESIZE_ARG,
             "-o", str(work / pattern), meta["url"]],
            capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired as exc:
        cleanup_part_files(work)
        raise AcquisitionError(
            f"DOWNLOAD_FAILED: tai qua {timeout}s (timeout kill, da xoa .part)."
        ) from exc
    except FileNotFoundError as exc:
        raise AcquisitionError(f"YTDLP_MISSING: {exc}") from exc
    if proc.returncode:
        cleanup_part_files(work)
        raise AcquisitionError(
            f"DOWNLOAD_FAILED: {(proc.stderr or '').strip()[-300:]}")
    cleanup_part_files(work)
    stem = pattern.split(".%")[0]
    files = [p for p in work.glob(f"{stem}.*")
             if p.is_file() and p.suffix.lower() != ".part"]
    if not files:
        raise AcquisitionError(
            "DOWNLOAD_FAILED: khong thay file video sau tai.")
    return sorted(files, key=lambda p: p.stat().st_size, reverse=True)[0]
