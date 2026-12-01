"""Coord dir discovery: one shared dir for every worktree/agent.

Priority: MIRO_COORD_DIR env -> C:\\Miro\\var\\coord (canonical default).
Never a repo-relative or per-worktree copy.
"""
from __future__ import annotations

import os
from pathlib import Path

DEFAULT_COORD_DIR = Path(r"C:\Miro\var\coord")


def coord_dir() -> Path:
    env = os.environ.get("MIRO_COORD_DIR", "").strip()
    base = Path(env) if env else DEFAULT_COORD_DIR
    return base


def tasks_dir(base: Path | None = None) -> Path:
    return (base or coord_dir()) / "tasks"


def locks_dir(base: Path | None = None) -> Path:
    return (base or coord_dir()) / "locks"


def blockers_dir(base: Path | None = None) -> Path:
    return (base or coord_dir()) / "blockers"


def global_lock_path(base: Path | None = None) -> Path:
    return locks_dir(base) / "coord.lock"


def ensure_layout(base: Path | None = None) -> Path:
    root = base or coord_dir()
    tasks_dir(root).mkdir(parents=True, exist_ok=True)
    locks_dir(root).mkdir(parents=True, exist_ok=True)
    blockers_dir(root).mkdir(parents=True, exist_ok=True)
    return root
