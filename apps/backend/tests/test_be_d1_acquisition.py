"""BE-D1 acquisition enforcement — offline fixture tests (no egress).

Covers: research/acquisition.py choke point (validate/redirect/SSRF/caps/
quota/timeout/cancellation-cleanup/codes) + all callers routed through it:
research/media_provider, studio/pipeline LocalEngine.download, studio/media
resolve_media_url, adapters/{threads,flow,instagram}.download_one.

Chay: python -m pytest tests/test_be_d1_acquisition.py -q
"""
from pathlib import Path

import pytest

acq = pytest.importorskip("miro.research.acquisition")
mp = pytest.importorskip("miro.research.media_provider")

PUB_DNS = lambda host: ["93.184.216.34"]  # public, khong resolve that
PRIV_DNS = lambda host: ["192.168.1.10"]
LOOP_DNS = lambda host: ["127.0.0.1"]


# ---- validate_url ----
def test_validate_allows_youtube_tiktok():
    assert acq.validate_url("https://www.youtube.com/watch?v=abc123",
                            _dns=PUB_DNS)
    assert acq.validate_url("https://youtu.be/abc123", _dns=PUB_DNS)
    assert acq.validate_url("https://www.tiktok.com/@u/video/123",
                            _dns=PUB_DNS)


def test_validate_refuses_http_and_empty():
    with pytest.raises(acq.AcquisitionError, match="REFUSED_SCHEME"):
        acq.validate_url("http://www.youtube.com/watch?v=x", _dns=PUB_DNS)
    with pytest.raises(acq.AcquisitionError, match="REFUSED_EMPTY"):
        acq.validate_url("   ", _dns=PUB_DNS)


def test_validate_refuses_off_allowlist():
    with pytest.raises(acq.AcquisitionError, match="REFUSED_DOMAIN"):
        acq.validate_url("https://evil.example.com/v.mp4", _dns=PUB_DNS)


def test_validate_social_default_off_opt_in():
    ig = "https://www.instagram.com/reel/AbC123/"
    with pytest.raises(acq.AcquisitionError, match="REFUSED_DOMAIN"):
        acq.validate_url(ig, _dns=PUB_DNS)
    assert acq.validate_url(ig, allow_social=True, _dns=PUB_DNS) == ig
    fb = "https://www.facebook.com/reel/123/"
    with pytest.raises(acq.AcquisitionError, match="REFUSED_DOMAIN"):
        acq.validate_url(fb, _dns=PUB_DNS)
    assert acq.validate_url(fb, allow_social=True, _dns=PUB_DNS) == fb


def test_validate_ssrf_private_loopback_refused():
    yt = "https://www.youtube.com/watch?v=abc123"
    with pytest.raises(acq.AcquisitionError, match="REFUSED_SSRF"):
        acq.validate_url(yt, _dns=PRIV_DNS)
    with pytest.raises(acq.AcquisitionError, match="REFUSED_SSRF"):
        acq.validate_url(yt, _dns=LOOP_DNS)


def test_validate_dns_failure_fail_closed():
    def bad_dns(host):
        raise OSError("no dns offline")
    with pytest.raises(acq.AcquisitionError, match="REFUSED_DNS"):
        acq.validate_url("https://www.youtube.com/watch?v=x", _dns=bad_dns)


# ---- redirect validation ----
def test_check_webpage_url_cross_host_refused():
    with pytest.raises(acq.AcquisitionError, match="REFUSED_DOMAIN"):
        acq.check_webpage_url("https://evil.example.com/v.mp4", _dns=PUB_DNS)
    ok = acq.check_webpage_url("https://www.youtube.com/watch?v=x",
                               _dns=PUB_DNS)
    assert ok.startswith("https://")


def test_check_webpage_url_missing_refused():
    with pytest.raises(acq.AcquisitionError, match="REFUSED_REDIRECT"):
        acq.check_webpage_url("", _dns=PUB_DNS)


# ---- duration / quota ----
def test_check_duration_too_long():
    with pytest.raises(acq.AcquisitionError, match="TOO_LONG"):
        acq.check_duration(1801.0)
    acq.check_duration(1800.0)
    acq.check_duration(None)


def test_check_dir_quota(tmp_path):
    acq.check_dir_quota(tmp_path)  # trong -> ok
    big = tmp_path / "big.bin"
    big.write_bytes(b"x" * 1024)
    acq.check_dir_quota(tmp_path, cap_bytes=2048)
    with pytest.raises(acq.AcquisitionError, match="REFUSED_QUOTA"):
        acq.check_dir_quota(tmp_path, cap_bytes=512)


def test_cleanup_part_files(tmp_path):
    (tmp_path / "a.mp4.part").write_bytes(b"half")
    (tmp_path / "a.mp4").write_bytes(b"full")
    assert acq.cleanup_part_files(tmp_path) == 1
    assert (tmp_path / "a.mp4").is_file()
    assert not (tmp_path / "a.mp4.part").exists()


# ---- resolve_metadata (mocked runner, offline) ----
def _ok_run_factory(stdout, stderr="", code=0):
    class P:
        returncode = code
        def __init__(self):
            self.stdout = stdout
            self.stderr = stderr
    def run(cmd, **kw):
        assert "--skip-download" in cmd
        return P()
    return run


def test_resolve_metadata_ok_and_redirect_checked():
    out = "title t\x1f120\x1fuploader u\x1fhttps://www.youtube.com/watch?v=x"
    meta = acq.resolve_metadata("https://youtu.be/x",
                                _run=_ok_run_factory(out), _dns=PUB_DNS)
    assert meta == {"title": "title t", "duration": 120.0,
                    "uploader": "uploader u",
                    "url": "https://www.youtube.com/watch?v=x"}


def test_resolve_metadata_too_long_precheck():
    out = "t\x1f9999\x1fu\x1fhttps://www.youtube.com/watch?v=x"
    with pytest.raises(acq.AcquisitionError, match="TOO_LONG"):
        acq.resolve_metadata("https://youtu.be/x",
                             _run=_ok_run_factory(out), _dns=PUB_DNS)


def test_resolve_metadata_redirect_outside_allowlist():
    out = "t\x1f10\x1fu\x1fhttps://evil.example.com/v"
    with pytest.raises(acq.AcquisitionError, match="REFUSED_DOMAIN"):
        acq.resolve_metadata("https://youtu.be/x",
                             _run=_ok_run_factory(out), _dns=PUB_DNS)


def test_resolve_metadata_fetch_failed():
    with pytest.raises(acq.AcquisitionError, match="FETCH_FAILED"):
        acq.resolve_metadata("https://youtu.be/x",
                             _run=_ok_run_factory("", "boom 404", 1),
                             _dns=PUB_DNS)


def test_resolve_metadata_timeout_fail_closed():
    import subprocess as sp
    def run(cmd, **kw):
        raise sp.TimeoutExpired(cmd, 60)
    with pytest.raises(acq.AcquisitionError, match="FETCH_FAILED"):
        acq.resolve_metadata("https://youtu.be/x", _run=run, _dns=PUB_DNS)


# ---- download_capped (mocked runner, offline) ----
def _dl_run_factory(work_file: Path, meta_line: str, code: int = 0,
                    stderr: str = ""):
    class P:
        returncode = code
        def __init__(self):
            self.stdout = meta_line
            self.stderr = stderr
    def run(cmd, **kw):
        if "--skip-download" in cmd:
            return P()
        assert "--max-filesize" in cmd
        assert cmd[cmd.index("--max-filesize") + 1] == acq.MAX_FILESIZE_ARG
        assert "-f" in cmd
        assert cmd[cmd.index("-f") + 1] == acq.FORMAT_SELECTOR
        assert "--no-playlist" in cmd
        work_file.write_bytes(b"fake-video-bytes")
        class D:
            returncode = 0
            stdout = ""
            stderr = ""
        return D()
    return run


def test_download_capped_ok(tmp_path):
    dest = tmp_path / "src.mp4"
    meta = ("t\x1f60\x1fu\x1fhttps://www.youtube.com/watch?v=x")
    got = acq.download_capped("https://youtu.be/x", tmp_path, "src.%(ext)s",
                              _run=_dl_run_factory(dest, meta), _dns=PUB_DNS)
    assert got == dest
    assert not list(tmp_path.glob("*.part"))


def test_download_capped_timeout_cleans_part(tmp_path):
    import subprocess as sp
    meta = "t\x1f60\x1fu\x1fhttps://www.youtube.com/watch?v=x"
    (tmp_path / "src.mp4.part").write_bytes(b"half")
    def run(cmd, **kw):
        if "--skip-download" in cmd:
            class P:
                returncode = 0
                stdout = meta
                stderr = ""
            return P()
        raise sp.TimeoutExpired(cmd, 900)
    with pytest.raises(acq.AcquisitionError, match="DOWNLOAD_FAILED"):
        acq.download_capped("https://youtu.be/x", tmp_path, "src.%(ext)s",
                            _run=run, _dns=PUB_DNS)
    assert not list(tmp_path.glob("*.part"))


def test_download_capped_no_file_fail_closed(tmp_path):
    meta = "t\x1f60\x1fu\x1fhttps://www.youtube.com/watch?v=x"
    def run(cmd, **kw):
        class P:
            returncode = 0
            stdout = meta if "--skip-download" in cmd else ""
            stderr = ""
        return P()
    with pytest.raises(acq.AcquisitionError, match="DOWNLOAD_FAILED"):
        acq.download_capped("https://youtu.be/x", tmp_path, "src.%(ext)s",
                            _run=run, _dns=PUB_DNS)


# ---- callers routed through choke point ----
def test_media_provider_fetch_metadata_refused_is_value_error(monkeypatch):
    monkeypatch.setattr(mp.acq, "resolve_metadata",
                        lambda url, timeout=60: (_ for _ in ()).throw(
                            acq.AcquisitionError("REFUSED_DOMAIN: x")))
    with pytest.raises(ValueError, match="REFUSED_DOMAIN"):
        mp.fetch_metadata("https://evil.example.com/v")


def test_media_provider_fetch_metadata_too_long_is_value_error(monkeypatch):
    monkeypatch.setattr(mp.acq, "resolve_metadata",
                        lambda url, timeout=60: (_ for _ in ()).throw(
                            acq.AcquisitionError("TOO_LONG: video 9999s")))
    with pytest.raises(ValueError, match="TOO_LONG"):
        mp.fetch_metadata("https://youtu.be/x")


def test_media_provider_download_uses_capped(monkeypatch, tmp_path):
    seen = {}
    def fake_capped(url, work_dir, pattern, **kw):
        seen["pattern"] = pattern
        dest = Path(work_dir) / "src.mp4"
        dest.write_bytes(b"v")
        return dest
    monkeypatch.setattr(mp.acq, "download_capped", fake_capped)
    got = mp.download_to_temp("https://youtu.be/x", tmp_path)
    assert got.is_file() and seen["pattern"] == "src.%(ext)s"


def test_pipeline_download_uses_capped(monkeypatch, tmp_path):
    from miro.studio import pipeline as pl
    eng = pl.LocalEngine()
    dest = tmp_path / "dl" / "abc123.mp4"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(b"v" * 16)
    monkeypatch.setattr(acq, "download_capped", lambda *a, **k: dest)
    monkeypatch.setattr(pl.LocalEngine, "probe_duration",
                        lambda self, p: 12.5)
    info = eng.download("https://www.youtube.com/watch?v=abc123",
                        tmp_path / "dl")
    assert info["path"] == str(dest) and info["duration"] == 12.5


def test_pipeline_download_refused_is_download_failed(monkeypatch, tmp_path):
    from miro.studio import pipeline as pl
    def boom(*a, **k):
        raise acq.AcquisitionError("REFUSED_DOMAIN: x")
    monkeypatch.setattr(acq, "download_capped", boom)
    with pytest.raises(pl.PipelineError, match="DOWNLOAD_FAILED"):
        pl.LocalEngine().download("https://evil.example.com/v",
                                  tmp_path / "dl")


def test_pipeline_download_missing_yt_dlp_maps_unavailable(monkeypatch,
                                                           tmp_path):
    from miro.studio import pipeline as pl
    def boom(*a, **k):
        raise acq.AcquisitionError("YTDLP_MISSING: x")
    monkeypatch.setattr(acq, "download_capped", boom)
    with pytest.raises(pl.PipelineError, match="DOWNLOAD_UNAVAILABLE"):
        pl.LocalEngine().download("https://youtu.be/x", tmp_path / "dl")


def test_studio_media_resolve_refused_offline(monkeypatch):
    from miro.studio import media as sm
    assert sm.guess_platform("https://youtu.be/x") == "youtube"  # label only
    def boom(*a, **k):
        raise acq.AcquisitionError("REFUSED_DOMAIN: x")
    monkeypatch.setattr(acq, "resolve_metadata", boom)
    out = sm.resolve_media_url("https://evil.example.com/v")
    assert out["ok"] is False and "REFUSED_DOMAIN" in out["error"]


def _fake_capped_file(url, dest_dir, pattern, **kw):
    stem = pattern.split(".%")[0]
    dest = Path(dest_dir) / f"{stem}.mp4"
    dest.write_bytes(b"v" * 32)
    return dest


def test_adapter_threads_download_gated(monkeypatch, tmp_path):
    from miro.adapters import threads as T
    monkeypatch.setattr(acq, "download_capped", _fake_capped_file)
    out = T.download_one("https://www.threads.com/t/Df_K1qEe2R/",
                         dest_dir=tmp_path)
    assert out["receipt"] == "DOWNLOADED" and Path(out["local_path"]).is_file()
    assert out["sha256"] and len(out["sha256"]) == 64


def test_adapter_flow_download_gated(monkeypatch, tmp_path):
    from miro.adapters import flow as F
    monkeypatch.setattr(acq, "download_capped", _fake_capped_file)
    out = F.download_one("https://flow.google.com/video/abc123",
                         dest_dir=tmp_path)
    assert out["receipt"] == "DOWNLOADED" and Path(out["local_path"]).is_file()


def test_adapter_instagram_download_gated(monkeypatch, tmp_path):
    from miro.adapters import instagram as I
    seen = {}
    def fake(url, dest_dir, pattern, **kw):
        seen["social"] = kw.get("allow_social")
        return _fake_capped_file(url, dest_dir, pattern, **kw)
    monkeypatch.setattr(acq, "download_capped", fake)
    out = I.download_one("https://www.instagram.com/reel/AbC123/",
                         dest_dir=tmp_path)
    assert out["receipt"] == "DOWNLOADED" and seen["social"] is True


def test_adapter_download_refused_before_submit(monkeypatch, tmp_path):
    from miro.adapters import threads as T
    from miro.adapters.core import LiveChromeError
    def boom(*a, **k):
        raise acq.AcquisitionError("REFUSED_DOMAIN: x")
    monkeypatch.setattr(acq, "download_capped", boom)
    with pytest.raises(LiveChromeError):
        T.download_one("https://www.threads.com/t/Df_K1qEe2R/",
                       dest_dir=tmp_path)
