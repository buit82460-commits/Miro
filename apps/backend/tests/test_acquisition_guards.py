"""MD-04 prereq (code-only, no egress): shared yt-dlp acquisition guards.

- URL validation, domain allowlist hook (default-deny), filesize/duration
  caps, timeout plumbing, temp-dir cleanup, private-net/SSRF reject.
- Dry-run default: preflight NEVER raises (audit receipt); enforced chi khi
  MIRO_MEDIA_GUARDS_ENFORCE=1.

R1 adaptation note (base 87b9bc9): acquisition_guards.py is ported as a
STANDALONE additive module. It is NOT wired into studio pipeline /
media_provider call sites here — those keep the existing BE-D1 choke
point (acq.download_capped, 7 entry points) unchanged. Wiring is deferred
pending MD-04 approval per the module docstring ("zero behavior change
now"). The two integration probes below therefore assert BASE behavior
(REFUSED_DOMAIN -> DOWNLOAD_FAILED; TOO_LONG -> ValueError), proving the
existing guards still hold after this port.

Tat ca offline (socket/subprocess deu mock). Chay:
  python -m pytest tests/test_acquisition_guards.py -q
"""
from __future__ import annotations

import socket
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from miro.research import acquisition_guards as G


def test_validate_url_ok_and_rejects():
    assert G.validate_url("https://example.com/v/1").startswith("https://")
    with pytest.raises(G.GuardBlocked):
        G.validate_url("")
    with pytest.raises(G.GuardBlocked):
        G.validate_url("ftp://example.com/x")
    with pytest.raises(G.GuardBlocked):
        G.validate_url("https://user:pass@example.com/x")
    with pytest.raises(G.GuardBlocked):
        G.validate_url("https://" + "a" * 3000)


def test_allowlist_default_deny_and_hook(monkeypatch):
    monkeypatch.delenv("MIRO_MEDIA_ALLOWLIST", raising=False)
    with pytest.raises(G.GuardBlocked) as exc:
        G.check_allowlist("https://example.com/v")
    assert "GUARD_ALLOWLIST" in str(exc.value)
    monkeypatch.setenv("MIRO_MEDIA_ALLOWLIST", "Example.COM, videos.test")
    assert G.check_allowlist("https://example.com/v/1").startswith("https://")
    with pytest.raises(G.GuardBlocked):
        G.check_allowlist("https://evil.example/v")


def _fake_addrs(*ips):
    def _fake(host, *a, **k):
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (ip, 0))
                for ip in ips]
    return _fake


def test_ssrf_private_rejected_public_ok(monkeypatch):
    monkeypatch.setattr(socket, "getaddrinfo", _fake_addrs("10.0.0.5"))
    with pytest.raises(G.GuardBlocked) as exc:
        G.check_private_host("internal.test")
    assert "GUARD_SSRF" in str(exc.value)
    monkeypatch.setattr(socket, "getaddrinfo", _fake_addrs("8.8.8.8"))
    G.check_private_host("public.test")  # khong raise
    monkeypatch.setattr(
        socket, "getaddrinfo",
        lambda *a, **k: (_ for _ in ()).throw(socket.gaierror("nxdomain")))
    with pytest.raises(G.GuardBlocked):
        G.check_private_host("nxdomain.test")


def test_duration_cap(monkeypatch):
    monkeypatch.setenv("MIRO_MEDIA_ALLOWLIST", "example.com")
    monkeypatch.setattr(socket, "getaddrinfo", _fake_addrs("8.8.8.8"))
    ok = G.check_download_allowed("https://example.com/v", duration=60.0)
    assert ok["allowed"] is True and ok["timeout"] == G.DEFAULT_TIMEOUT_S
    with pytest.raises(G.GuardBlocked) as exc:
        G.check_download_allowed("https://example.com/v", duration=9999.0)
    assert "GUARD_DURATION" in str(exc.value)


def test_preflight_dry_run_never_raises(monkeypatch):
    monkeypatch.delenv("MIRO_MEDIA_GUARDS_ENFORCE", raising=False)
    monkeypatch.delenv("MIRO_MEDIA_ALLOWLIST", raising=False)
    rec = G.preflight_download("https://example.com/v",
                               context="unit-test")
    assert rec["allowed"] is False and rec["enforced"] is False
    assert "GUARD_ALLOWLIST" in (rec.get("reason") or "")


def test_preflight_enforced_raises(monkeypatch):
    monkeypatch.setenv("MIRO_MEDIA_GUARDS_ENFORCE", "1")
    monkeypatch.delenv("MIRO_MEDIA_ALLOWLIST", raising=False)
    with pytest.raises(G.GuardBlocked):
        G.preflight_download("https://example.com/v", context="unit-test")


def test_preflight_enforced_pass_with_allowlist(monkeypatch):
    monkeypatch.setenv("MIRO_MEDIA_GUARDS_ENFORCE", "1")
    monkeypatch.setenv("MIRO_MEDIA_ALLOWLIST", "example.com")
    monkeypatch.setattr(socket, "getaddrinfo", _fake_addrs("8.8.8.8"))
    rec = G.preflight_download("https://example.com/v/1", timeout=30,
                               context="unit-test")
    assert rec["allowed"] is True and rec["timeout"] == 30


def test_cleanup_temp_dir(tmp_path):
    target = tmp_path / "work"
    (target / "sub").mkdir(parents=True)
    (target / "sub" / "f.bin").write_bytes(b"x")
    G.cleanup_temp_dir(target)
    assert not target.exists()
    G.cleanup_temp_dir(tmp_path / "missing")  # khong raise


def test_studio_download_refused_kept_base_behavior(monkeypatch, tmp_path):
    """Base behavior kept: REFUSED_DOMAIN -> DOWNLOAD_FAILED (khong doi)."""
    from miro.studio import pipeline as P
    from miro.research import acquisition as acq

    def boom(*a, **k):
        raise acq.AcquisitionError("REFUSED_DOMAIN: x")

    monkeypatch.setattr(acq, "download_capped", boom)
    with pytest.raises(P.PipelineError) as exc:
        P.LocalEngine().download("https://evil.example.com/v",
                                 tmp_path / "dl")
    assert "DOWNLOAD_FAILED" in str(exc.value)


def test_research_download_too_long_kept(monkeypatch, tmp_path):
    """Research duration cap (TOO_LONG) van giu; offline qua mock DNS."""
    from miro.research import acquisition as acq
    from miro.research import media_provider as mp
    monkeypatch.setattr(acq, "resolve_ips", lambda host: ["8.8.8.8"])
    monkeypatch.setattr(
        acq, "resolve_metadata",
        lambda url, **kw: {"title": "t", "duration": 99999.0,
                           "uploader": "u", "webpage_url": url,
                           "url": url})
    with pytest.raises(ValueError) as exc:
        mp.download_to_temp("https://www.youtube.com/watch?v=long12345678",
                            tmp_path / "mi-test")
    assert "TOO_LONG" in str(exc.value)
