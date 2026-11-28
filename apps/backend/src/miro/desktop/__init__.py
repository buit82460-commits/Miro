"""Miro desktop automation — unified pilot (Notepad).

NOTE (BE-A Item 7): ``dispatch`` and ``gate`` are both a submodule AND a
re-exported function. ``from miro.desktop.X import ...`` / ``importlib``
always resolve the submodule via ``sys.modules``; plain attribute access
(``miro.desktop.dispatch`` after ``import miro.desktop``) yields the
function. ``dispatch_module`` / ``gate_module`` aliases below keep the
submodules reachable by attribute as well.
"""
from miro.desktop import dispatch as dispatch_module
from miro.desktop import gate as gate_module
from miro.desktop.gate import init_job, transfer_job, gate, owner_path
from miro.desktop.dispatch import dispatch, dispatch_window
from miro.desktop.watcher import Watcher, WatchEvent

__all__ = ["init_job", "transfer_job", "gate", "owner_path",
           "dispatch", "dispatch_window", "Watcher", "WatchEvent",
           "dispatch_module", "gate_module"]
