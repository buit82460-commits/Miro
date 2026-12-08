"""FastAPI application entrypoint (canonical — launcher chay miro.main:app)."""

import asyncio
import concurrent.futures
import logging
from contextlib import asynccontextmanager
from pathlib import Path

logger = logging.getLogger(__name__)

from fastapi import FastAPI, HTTPException

from miro.permissions.store import PermissionStore
from miro.routers import health, platforms, publisher, renders, threads
from miro.routers import studio as studio_router
from miro.routers import projects as projects_router
from miro.routers import desktop as desktop_router
from miro.routers import schedule as schedule_router
from miro.storage.db import TaskStore
from miro.tasks.router import router as tasks_router
from miro.tasks.service import FakeRemote, TaskConflictError, TaskService
from miro.research import service as research_service
from miro.research.router import router as research_router
from miro.connections import router as connections_router
from miro.channels import router as channels_router
from miro.hedra import router as hedra_router
from miro.routers import library as library_router
from miro.history.router import router as history_router
from miro.automation.router import router as automation_router


@asynccontextmanager
async def _lifespan(app: FastAPI):
    """Startup sweep best-effort: don workspace job chet sau restart.

    Khong chan boot: moi loi deu swallow. Chi goi 1 lan/khoi dong.
    """
    # R2: capture the server loop so run_task can schedule from sync
    # endpoints (AnyIO worker threads have no running loop).
    # CX-06 (2026-12-01): ownership check DAU TIEN trong lifespan — truoc
    # moi side effect (media_sweep, store open, migration). Opt-in
    # MIRO_BE_SINGLE_INSTANCE=1: BE thu hai fail-closed ngay luc boot,
    # khong mo shared storage truoc lock.
    try:
        from miro.runtime.ownership import enforce_single_instance as _enforce
        app.state.instance_ownership = _enforce()
    except Exception as exc:
        app.state.instance_ownership = {"enforced": True, "held": False,
                                        "error": type(exc).__name__}
        raise
    try:
        app.state._loop = asyncio.get_running_loop()
    except RuntimeError:
        app.state._loop = None
    app.state._run_tasks = set()
    try:
        from miro import media_intel as _mi
        res = _mi.sweep_stale_workspaces()
        app.state.media_sweep = res
    except Exception:
        app.state.media_sweep = {"swept": [], "kept": [],
                                 "note": "sweep skipped (best-effort)"}
    # MD-06 (opt-in): MIRO_BE_SINGLE_INSTANCE=1 -> giu be-instance.lock
    # suot vong doi process (da acquire o dau lifespan); BE thu hai
    # fail-closed ngay luc boot. Default (env unset): khong giu lock,
    # boot nhu cu.
    yield
    # R2: cancel run_task-tracked background tasks (no orphans on shutdown).
    try:
        _tracked = list(getattr(app.state, "_run_tasks", None) or [])
    except Exception:
        _tracked = []
    for _t in _tracked:
        try:
            if not _t.done():
                _t.cancel()
        except Exception:
            pass
    if _tracked:
        try:
            await asyncio.gather(*_tracked, return_exceptions=True)
        except Exception:
            pass
    # BE-A-002: shutdown day du — close task store + MOI store trong
    # threads_services (truoc day slice [1:] bo sot LibraryStore) + flush audit.
    try:
        _task_store.close()
    except Exception:
        pass
    for _closable in ("threads_services",):
        try:
            _svcs = getattr(app.state, _closable, None)
            if _svcs:
                for _s in _svcs:
                    _close = getattr(_s, "close", None)
                    if callable(_close):
                        _close()
                    else:  # LibraryService giu store ben trong
                        _inner = getattr(_s, "store", None)
                        _iclose = getattr(_inner, "close", None)
                        if callable(_iclose):
                            _iclose()
        except Exception:
            pass
    try:
        _audit = getattr(app.state, "threads_audit", None)
        _flush = getattr(_audit, "flush", None)
        if callable(_flush):
            _flush()
    except Exception:
        pass
    try:  # MD-06: nha instance lock luc shutdown (idempotent).
        _own = getattr(app.state, "instance_ownership", None)
        _guard = _own.get("guard") if isinstance(_own, dict) else None
        _rel = getattr(_guard, "release", None)
        if callable(_rel):
            _rel()
    except Exception:
        pass


app = FastAPI(title="Miro API", version="0.1.0",
                lifespan=_lifespan)


@app.exception_handler(HTTPException)
async def _unified_http_exception_handler(request, exc):
    """BE-E/01B additive unified error envelope: keep legacy ``detail``
    byte-identical, ADD ``{"ok": False, "error": {code, message}}``."""
    from fastapi.responses import JSONResponse

    from miro.http_errors import envelope

    return JSONResponse(status_code=exc.status_code,
                        content=envelope(exc.status_code, exc.detail))


@app.exception_handler(TaskConflictError)
async def _unified_conflict_handler(request, exc):
    """BE-E/01B: uncaught TaskConflictError -> same envelope (shape A)."""
    from fastapi.responses import JSONResponse

    from miro.http_errors import envelope

    status = 404 if getattr(exc, "code", "") == "TASK_NOT_FOUND" else 409
    legacy = {"code": exc.code, "message": exc.message}
    return JSONResponse(status_code=status, content=envelope(status, legacy))


def _resolve_tasks_db_path() -> Path:
    """BE-A GREEN: tasks.db honours MIRO_BE_DB_DIR (backward-compatible).

    Default `C:\Miro\var\tasks.db` kept when env unset — same runtime
    behaviour as before, but a second BE / isolated test can point
    MIRO_BE_DB_DIR at a scratch dir to avoid DB clash.
    """
    import os as _os

    var = Path(_os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    return var / "tasks.db"


_task_store = TaskStore(_resolve_tasks_db_path())

import os as _os_perm

_perm_db = Path(_os_perm.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var")) / "permissions.db"
_task_service = TaskService(_task_store, PermissionStore(db_path=_perm_db), FakeRemote())


def _init_bridge_wiring() -> dict:
    """Production wiring Slice 02: nap Bridge config tu trusted runtime.

    Env MIRO_BRIDGE_* uu tien; instance resolve tu trusted file theo
    Profile 20. Thieu backend_key/session -> wiring INCOMPLETE (fail-closed,
    khong khoi tao gia). Credential tho chi o app.state.bridge_auth,
    khong log.
    """
    try:
        from miro.tasks.bridge_config import load_bridge_config
        loaded = load_bridge_config(profile_directory="Profile 20")
        auth = loaded.get("auth") or {}
        _task_service.bridge = {
            "base": auth.get("base") or "",
            "instance_id": auth.get("instance_id") or "",
            "backend_key": auth.get("backend_key") or "",
            "session_id": auth.get("session_id") or "",
            "token": auth.get("token") or "",
        }
        ok = bool(auth.get("backend_key") and auth.get("instance_id"))
        return {"ok": ok, "wiring": "bridge_config",
                "redacted": loaded.get("redacted"),
                "reason": "" if ok else "BRIDGE_WIRING_INCOMPLETE"}
    except Exception as exc:
        return {"ok": False, "wiring": "bridge_config",
                "reason": "BRIDGE_WIRING_FAILED: " + type(exc).__name__}


def _failed_task_marker(exc: BaseException) -> concurrent.futures.Future:
    """Return an already-failed Future so callers never silently drop work."""
    future: concurrent.futures.Future = concurrent.futures.Future()
    future.set_exception(exc)
    return future


def _schedule_task(app_ref, coro) -> "asyncio.Task | concurrent.futures.Future":
    """R2 boundary fix: schedule `coro` from sync (worker thread) AND async contexts.

    - Async caller on the server loop: plain ensure_future (same-loop fast path).
    - Sync caller / other thread (research/to-project, tasks submit run in
      AnyIO worker threads with no running loop): submit via
      loop.call_soon_threadsafe(asyncio.ensure_future, coro) so the server
      loop owns the Task. Never asyncio.ensure_future from a thread.
    - Tracked on app.state._run_tasks; cancelled at shutdown (no orphans).
    - Loop closed/missing: log + return a failed marker, never silent drop.
    """
    try:
        running = asyncio.get_running_loop()
    except RuntimeError:
        running = None
    loop = getattr(app_ref.state, "_loop", None)
    tracked = getattr(app_ref.state, "_run_tasks", None)
    if tracked is None:
        tracked = set()
        app_ref.state._run_tasks = tracked
    if running is not None and (loop is None or running is loop):
        try:
            task = asyncio.ensure_future(coro)
        except RuntimeError as exc:
            logger.exception("run_task: schedule failed on running loop")
            coro.close()
            return _failed_task_marker(exc)
        tracked.add(task)
        task.add_done_callback(tracked.discard)
        return task
    # Sync context (worker thread) or foreign loop: hand off to server loop.
    if loop is None or loop.is_closed():
        logger.error("run_task: no live server loop; dropping scheduled task")
        coro.close()
        return _failed_task_marker(RuntimeError("no live server loop"))
    future: concurrent.futures.Future = concurrent.futures.Future()

    def _submit() -> None:
        try:
            task = asyncio.ensure_future(coro)
        except BaseException as exc:  # noqa: BLE001 — propagate to future
            if not future.done():
                future.set_exception(exc)
            else:
                coro.close()
            return
        tracked.add(task)
        task.add_done_callback(tracked.discard)

        def _done(t: "asyncio.Task") -> None:
            if future.done():
                return
            try:
                future.set_result(t.result())
            except BaseException as exc:  # noqa: BLE001 — propagate outcome
                future.set_exception(exc)

        task.add_done_callback(_done)

    try:
        loop.call_soon_threadsafe(_submit)
    except RuntimeError as exc:
        logger.exception("run_task: server loop closed during schedule")
        coro.close()
        if not future.done():
            future.set_exception(exc)
    return future


app.state.task_service = _task_service
app.state.bridge_wiring = _init_bridge_wiring()
app.state._loop = None
app.state._run_tasks = set()
app.state.run_task = lambda coro: _schedule_task(app, coro)
app.state.research_provider = research_service.NullProvider()
try:
    from miro.research.media_provider import MediaIntelProvider
    app.state.research_provider = MediaIntelProvider()
except Exception:
    pass

app.include_router(health.router)
app.include_router(tasks_router)
app.include_router(renders.router)
app.include_router(publisher.router)
app.include_router(threads.router)
app.include_router(platforms.router)
app.include_router(studio_router.router)
app.include_router(projects_router.router)
app.include_router(desktop_router.router)
app.include_router(schedule_router.router)
app.include_router(research_router)
app.include_router(connections_router.router)
app.include_router(channels_router.router)
app.include_router(hedra_router.router)
app.include_router(library_router.router)
app.include_router(history_router)
app.include_router(automation_router)

from miro.conversations.router import router as conversations_router
from miro.conversations.router import settings_router as ai_settings_router


def _init_conversation_state() -> None:
    """Batch01 BE-M1: ConversationStore + Manager + AIProviderStore.

    DB rieng conversations.db (khong transaction chung voi tasks.db).
    Key chi o Backend (env/DPAPI/file canh bao), khong log tho.
    """
    import os as _os

    from miro.conversations.manager import ConversationManager
    from miro.conversations.provider import AIProviderStore
    from miro.conversations.store import ConversationStore

    var = Path(_os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    var.mkdir(parents=True, exist_ok=True)
    app.state.conversation_manager = ConversationManager(
        ConversationStore(var / "conversations.db"))
    app.state.ai_provider = AIProviderStore(var / "ai_provider.json")


_init_conversation_state()
app.include_router(conversations_router)
app.include_router(ai_settings_router)


def _init_threads_state() -> None:
    """State M2: Library + Renders + Publications + Publisher + audit + dry-run browser."""
    import os as _os

    from miro.library.service import LibraryService as _LibraryService
    from miro.library.store import LibraryStore as _LibraryStore
    from miro.publishing.publisher import Publisher as _Publisher
    from miro.storage.registry import PublicationStore as _PublicationStore
    from miro.storage.registry import RenderStore as _RenderStore
    from miro.threads.flow import AuditLog as _AuditLog

    var = Path(_os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    base = Path(_os.environ.get("MIRO_THREADS_BASE", str(var / "threads" / "batch")))
    attempts = Path(_os.environ.get("MIRO_THREADS_ATTEMPTS",
                                    str(var / "threads" / "social-attempts")))
    base.mkdir(parents=True, exist_ok=True)
    attempts.mkdir(parents=True, exist_ok=True)
    # BE-B-001: migration legacy->canonical CHI khi flag explicit
    # MIRO_BE_MIGRATE_STORES=1; default startup KHONG dung legacy files.
    from miro.storage.registry import maybe_migrate_legacy_stores as _migrate
    try:
        app.state.threads_migration = _migrate(var)
    except Exception:
        # MC-04: log truoc khi fail-closed (giu shape {"error": True}).
        logger.exception("threads_migration failed; continuing fail-closed")
        app.state.threads_migration = {"renders": 0, "publications": 0, "error": True}
    _library = _LibraryService(_LibraryStore(var / "threads-library.db"))
    _renders = _RenderStore(var / "threads-renders.db")
    _publications = _PublicationStore(var / "threads-publications.db")
    # BE-B-001: unify 1 nơi init — inject vào routers (bỏ module-global).
    try:
        from miro.routers import publisher as _publisher_router
        from miro.routers import renders as _renders_router
        _renders_router.set_store(_renders)
        _publisher_router.set_store(_publications)
    except Exception:
        pass
    app.state.threads_services = (_library, _renders, _publications)
    app.state.threads_base = str(base)
    app.state.threads_attempts = str(attempts)
    app.state.threads_publisher = _Publisher(
        base, attempts_dir=attempts, require_approval=True, var_dir=var)
    try:  # boot wiring: nap plan da persist (song restart BE), respect mac dinh
        from miro.scheduling.store import load_plan as _load_day_plan
        _persisted = _load_day_plan(var)
        if isinstance(_persisted, dict):
            app.state.threads_publisher.day_plan = _persisted
    except Exception:
        pass
    app.state.threads_browser = None  # gắn ManagedChromeSession/browser thật khi chạy live
    app.state.threads_audit = _AuditLog(var / "threads" / "audit.jsonl")
    # CX-04 (2026-12-01): noi production revoke -> lease invalidation tai
    # composition root. Khi threads_browser (ManagedChromeSession that) duoc
    # gan sau boot, hook duoc bind lai voi store that cua session. O day
    # bind best-effort: store that chua co -> hook trong, revoke status van
    # co hieu luc (fail-closed ve lease khi co store).
    try:
        from miro.connections import service as _conn_service
        _browser = app.state.threads_browser
        _lstore = getattr(getattr(_browser, "runtime", None), "store", None)
        if _lstore is not None:
            _conn_service.bind_revoke_to_leases(
                _lstore, instance_id=getattr(getattr(_browser, "runtime", None), "instance_id", ""))
            app.state.revoke_lease_bound = True
        else:
            app.state.revoke_lease_bound = False
    except Exception:
        try:
            app.state.revoke_lease_bound = False
        except Exception:
            pass


_init_threads_state()


def _init_automation_state() -> None:
    """Automation Workflow 01 (M1): store/service/engine rieng DB workflows.db."""
    import os as _os

    from miro.agent.registry import default_registry as _agent_tools
    from miro.automation.engine import Engine as _Engine
    from miro.automation.nodes import default_node_registry as _nodes
    from miro.automation.service import WorkflowService as _WorkflowService
    from miro.automation.store import WorkflowStore as _WorkflowStore

    var = Path(_os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    store = _WorkflowStore(var / "workflows.db")
    service = _WorkflowService(store, _nodes())
    try:
        _perms = getattr(_task_service, "permissions", None)
    except Exception:
        _perms = None
    # BE-M2/M3: production handler injection — Workflow engine dung chung
    # backend that (library.* + editor stubs) qua contract invoke_capability.
    # Thieu LibraryService -> handler absent -> NATIVE_BLOCKED_NO_CONTRACT.
    try:
        from miro.agent.executor import build_capability_handlers as _handlers
        _lib = getattr(app.state, "threads_services", [None])[0]
        _cap_handlers = _handlers(library=_lib)
    except Exception:
        _cap_handlers = {}
    engine = _Engine(store, service, permissions=_perms,
                     tools=_agent_tools(include_library=True),
                     capability_handlers=_cap_handlers)
    app.state.workflow_store = store
    app.state.workflow_service = service
    app.state.workflow_engine = engine


_init_automation_state()
