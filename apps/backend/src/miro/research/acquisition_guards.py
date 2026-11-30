"""Acquisition guards for URL media downloads (yt-dlp paths).

Shared enforcement hook for every yt-dlp download path (studio pipeline +
research media provider). Code-only, default-deny, no egress by itself:

- URL validation (http/https only, length cap).
- Private-network / SSRF reject (hostname resolves to non-public IP,
  or unresolvable host with no explicit allowlist entry).
- Domain allowlist hook: ``MIRO_MEDIA_ALLOWLIST`` (comma-separated
  hostnames, case-insensitive); unset/empty => deny everything.
- filesize / duration caps (defaults match existing call sites:
  200MB / 1800s).
- Subprocess timeout plumbing.
- Temp-dir cleanup helper (safe remove, best-effort).

These guards do NOT change default behavior (downloads remain blocked
pending MD-04 approval); call sites route through here so the shared
policy applies the day approval lands.
"""
from __future__ import annotations

import ipaddress
import os
import shutil
import socket
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

DEFAULT_MAX_FILESIZE_MB = 200
DEFAULT_MAX_DURATION_S = 1800.0
DEFAULT_TIMEOUT_S = 600
MAX_URL_LENGTH = 2048

_GUARD_ERRORS = ("GUARD_BLOCKED", "GUARD_SSRF", "GUARD_DURATION",
                 "GUARD_ALLOWLIST")


class GuardBlocked(RuntimeError):
    """Raised when an acquisition guard denies a download."""


def allowlist() -> set[str]:
    """Domain allowlist from ``MIRO_MEDIA_ALLOWLIST`` (lowercased hostnames)."""
    raw = os.environ.get("MIRO_MEDIA_ALLOWLIST", "") or ""
    return {h.strip().lower() for h in raw.split(",") if h.strip()}


def validate_url(url: str) -> str:
    """Return normalized URL or raise GuardBlocked on malformed input."""
    if not isinstance(url, str) or not url.strip():
        raise GuardBlocked("GUARD_BLOCKED: empty URL.")
    url = url.strip()
    if len(url) > MAX_URL_LENGTH:
        raise GuardBlocked(
            f"GUARD_BLOCKED: URL too long ({len(url)} > {MAX_URL_LENGTH}).")
    try:
        parsed = urlparse(url)
    except ValueError as exc:
        raise GuardBlocked(f"GUARD_BLOCKED: malformed URL ({exc}).") from exc
    if parsed.scheme.lower() not in ("http", "https"):
        raise GuardBlocked(
            f"GUARD_BLOCKED: scheme '{parsed.scheme}' not allowed "
            "(http/https only).")
    if not parsed.hostname:
        raise GuardBlocked("GUARD_BLOCKED: URL has no host.")
    if parsed.username or parsed.password:
        raise GuardBlocked("GUARD_BLOCKED: credentials in URL not allowed.")
    return url


def check_allowlist(url: str) -> str:
    """Enforce the domain allowlist hook (default-deny). Returns normalized URL."""
    url = validate_url(url)
    host = (urlparse(url).hostname or "").lower()
    allowed = allowlist()
    if host not in allowed:
        raise GuardBlocked(
            f"GUARD_ALLOWLIST: host '{host}' not in MIRO_MEDIA_ALLOWLIST "
            f"({len(allowed)} entries). Download blocked pending approval.")
    return url


def check_private_host(host: str) -> None:
    """Reject hosts resolving to non-public IPs (SSRF guard)."""
    try:
        infos = socket.getaddrinfo(host, None, family=socket.AF_UNSPEC,
                                   type=socket.SOCK_STREAM)
    except socket.gaierror as exc:
        raise GuardBlocked(
            f"GUARD_SSRF: cannot resolve host '{host}' ({exc}).") from exc
    for info in infos:
        try:
            ip = ipaddress.ip_address(info[4][0])
        except ValueError:
            continue
        if not ip.is_global:
            raise GuardBlocked(
                f"GUARD_SSRF: host '{host}' resolves to non-public "
                f"address {ip}.")


def check_download_allowed(url: str, *,
                           max_duration_s: float = DEFAULT_MAX_DURATION_S,
                           duration: float | None = None,
                           timeout: int | None = None) -> dict[str, Any]:
    """Run the full pre-download guard chain.

    Order: URL validity -> allowlist (default-deny) -> SSRF/private-net
    reject -> duration cap. Returns a guard receipt dict on success;
    raises GuardBlocked otherwise. Never performs egress itself.
    """
    url = check_allowlist(url)
    check_private_host(urlparse(url).hostname or "")
    if duration is not None and duration > max_duration_s:
        raise GuardBlocked(
            f"GUARD_DURATION: video {duration:.0f}s exceeds cap "
            f"{max_duration_s:.0f}s.")
    return {"url": url, "allowed": True,
            "max_filesize_mb": DEFAULT_MAX_FILESIZE_MB,
            "max_duration_s": max_duration_s,
            "timeout": DEFAULT_TIMEOUT_S if timeout is None else timeout}


def guards_enforced() -> bool:
    """True only when MD-04 approval sets MIRO_MEDIA_GUARDS_ENFORCE=1."""
    return (os.environ.get("MIRO_MEDIA_GUARDS_ENFORCE", "") or "").strip() == "1"


def preflight_download(url: str, *,
                       max_duration_s: float = DEFAULT_MAX_DURATION_S,
                       duration: float | None = None,
                       timeout: int | None = None,
                       context: str = "") -> dict[str, Any]:
    """Shared pre-download gate (MD-04 dry-run default).

    Dry-run (default): NEVER raises; returns a receipt
    {allowed, reason?, enforced: False}. Enforced
    (MIRO_MEDIA_GUARDS_ENFORCE=1): raises GuardBlocked on violation.
    Call sites route every yt-dlp download through here so the shared
    policy applies the day approval lands, with zero behavior change now.
    """
    receipt: dict[str, Any] = {"url": url, "context": context,
                               "enforced": guards_enforced()}
    try:
        checked = check_download_allowed(
            url, max_duration_s=max_duration_s,
            duration=duration, timeout=timeout)
        receipt.update(checked)
    except GuardBlocked as exc:
        receipt.update({"allowed": False, "reason": str(exc)})
        if guards_enforced():
            raise
    return receipt


def yt_dlp_base_args(*, max_filesize_mb: int = DEFAULT_MAX_FILESIZE_MB,
                     timeout: int | None = None) -> list[str]:
    """Shared yt-dlp CLI args (caps + no-playlist). No URL, no output."""
    return ["--no-playlist", "--max-filesize", f"{max_filesize_mb}M"]


def cleanup_temp_dir(path: str | Path) -> None:
    """Best-effort removal of a temp work dir (never raises)."""
    try:
        p = Path(path)
        if p.is_dir():
            shutil.rmtree(p, ignore_errors=True)
    except OSError:
        pass
