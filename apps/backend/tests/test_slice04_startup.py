"""Slice 04 one-click startup: launcher quan ly BE+Bridge+FE thong nhat.

- start tu choi khi manifest con song (khong sinh process trung).
- port BE/Bridge ban -> fail-closed (khong doat port app khac).
- FE port mac dinh ban -> dung port tu do ke tiep trong range hep.
- service fe giai quyet duoc tren Windows (npm run dev).
"""
import importlib.util
import os
import sys
from pathlib import Path
from unittest.mock import patch

_LAUNCHER_PATH = Path(os.environ["MIRO_LAUNCHER_PATH"]) if os.environ.get("MIRO_LAUNCHER_PATH") else None
if _LAUNCHER_PATH is None:
    for _parent in Path(__file__).resolve().parents:
        _candidate = _parent / "windows" / "miro.py"
        if _candidate.is_file():
            _LAUNCHER_PATH = _candidate
            break
if _LAUNCHER_PATH is None:
    raise RuntimeError(
        "TEST ISOLATION REFUSED: cannot locate windows/miro.py from %s; "
        "set MIRO_LAUNCHER_PATH to the candidate launcher" % __file__)
_spec = importlib.util.spec_from_file_location("miro_launcher", _LAUNCHER_PATH)
assert _spec is not None and _spec.loader is not None
launcher = importlib.util.module_from_spec(_spec)
sys.modules["miro_launcher"] = launcher
_spec.loader.exec_module(launcher)


def test_fe_service_resolves_npm_dev():
    built = launcher.service_command("fe")
    assert built is not None
    cmd, cwd, extra = built
    assert "dev" in cmd
    assert "NEXT_PUBLIC_API_BASE" in extra


def test_free_port_skips_busy():
    with patch.object(launcher, "_port_in_use", side_effect=lambda p: p == 3100):
        assert launcher._free_port(3100, 3150) == 3101
    with patch.object(launcher, "_port_in_use", return_value=True):
        assert launcher._free_port(3100, 3101) is None


def test_start_refuses_when_launcher_alive(tmp_path):
    man = tmp_path / "m.json"
    man.write_text('{"root": "%s", "launcher": 123456}' % str(launcher.ROOT), encoding="utf-8")
    with patch.object(launcher, "MANIFEST", man), \
         patch.object(launcher, "_pid_alive", return_value=True):
        assert launcher.cmd_start(["be"], open_browser=False) == 1
