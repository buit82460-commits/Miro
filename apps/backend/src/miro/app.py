"""Backward-compat alias: entrypoint duy nhat la miro.main:app.

Giu file nay vi mot so test/tool cu import miro.app; factory create_app
tra ve cung app canonical thay vi dung app rieng thieu router.
"""
from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI

from .main import app, _resolve_tasks_db_path


def create_app(db_path: Path | None = None, remote=None) -> FastAPI:
    if db_path is not None or remote is not None:
        from .permissions.store import PermissionStore
        from .storage.db import TaskStore
        from .tasks.service import FakeRemote, TaskService

        # BE-A-002 (F-RVW-01): honour MIRO_BE_DB_DIR when db_path is None,
        # same default as main._resolve_tasks_db_path (backward-compatible).
        app.state.task_service = TaskService(
            TaskStore(db_path or _resolve_tasks_db_path()),
            PermissionStore(), remote or FakeRemote())
    return app
