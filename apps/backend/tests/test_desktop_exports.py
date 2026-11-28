"""BE-A Item 7 regression: desktop export shadowing.

``miro.desktop/__init__.py`` re-exports functions named ``dispatch`` and
``gate``, which shadow the submodules ``miro.desktop.dispatch`` /
``miro.desktop.gate`` on plain attribute access after ``import miro.desktop``.
Public function imports must keep working AND the submodules must stay
reachable (importlib + ``dispatch_module`` / ``gate_module`` aliases).

Run isolated: $env:MIRO_BE_DB_DIR = "$env:TEMP\\miro-be-a\\var"
"""
from __future__ import annotations

import importlib
import sys


def test_top_level_functions_still_importable():
    from miro.desktop import dispatch, dispatch_window
    from miro.desktop import gate, init_job, transfer_job, owner_path
    for fn in (dispatch, dispatch_window, gate, init_job,
               transfer_job, owner_path):
        assert callable(fn)


def test_submodules_reachable_via_importlib():
    import miro.desktop  # noqa: F401 — triggers the shadowing scenario
    for name in ("miro.desktop.dispatch", "miro.desktop.gate"):
        mod = importlib.import_module(name)
        assert mod is sys.modules[name]
    disp = importlib.import_module("miro.desktop.dispatch")
    assert callable(disp.dispatch) and callable(disp.dispatch_window)
    g = importlib.import_module("miro.desktop.gate")
    assert callable(g.gate) and callable(g.init_job)


def test_submodule_aliases_match_sys_modules():
    import miro.desktop as D
    assert D.dispatch_module is sys.modules["miro.desktop.dispatch"]
    assert D.gate_module is sys.modules["miro.desktop.gate"]
    assert callable(D.dispatch) and callable(D.gate)


def test_shadowed_attrs_still_functional(tmp_path):
    import miro.desktop as D
    D.init_job(tmp_path, "j-shadow", holder="A")
    ok, _ = D.gate(tmp_path, "j-shadow", "A", 1)
    assert ok is True
    ok2, _ = D.dispatch_module.dispatch(
        tmp_path, "j-shadow", "A", 1, lambda: {"ok": True})
    assert ok2 is True
