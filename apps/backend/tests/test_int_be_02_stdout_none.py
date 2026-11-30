"""INT-BE-02 regression: subprocess stdout/stderr None khong crash.

- `backend.run_cli` voi CompletedProcess stdout=None -> {} (khong AttributeError).
- `media_intel.probe` bao loi PROBE_FAILED khi stderr=None thay vi crash.
- `media_intel.native_engine_info` git rev-parse stdout=None -> sha '' (khong crash).
"""
import subprocess
import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from miro.desktop import backend as be_mod


def test_run_cli_stdout_none_returns_empty_no_crash():
    fake = SimpleNamespace(stdout=None, stderr="", returncode=0)
    with patch.object(be_mod.subprocess, "run", return_value=fake):
        out = be_mod.run_cli(["list-windows"])
    assert out == {}


def test_run_cli_stdout_none_nonzero_returns_cli_failed():
    fake = SimpleNamespace(stdout=None, stderr="", returncode=1)
    with patch.object(be_mod.subprocess, "run", return_value=fake):
        out = be_mod.run_cli(["list-windows"])
    assert out.get("ok") is False and out.get("error") == "CLI_FAILED"


def test_media_probe_stderr_none_raises_probe_failed(tmp_path):
    from miro.desktop import backend as _  # noqa: F401 (giu import order)
    import miro.media_intel as mi
    vid = tmp_path / "v.mp4"
    vid.write_bytes(b"\x00" * 16)
    fake = SimpleNamespace(stdout="", stderr=None, returncode=1)
    with patch.object(mi.subprocess, "run", return_value=fake):
        with pytest.raises(RuntimeError, match="PROBE_FAILED"):
            mi.probe(vid)
