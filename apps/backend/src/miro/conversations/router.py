"""Slice 05 P0 ΓÇö Conversation API (prefix /conversations, spec ┬º4.1).

P0 endpoints: create/list/history/post-message/turn-status/stop/follow-up
+ Settings AI Provider (GET/PUT/test). SSE streaming o P1.
"""
from __future__ import annotations

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from ..conversations.manager import ConversationError, ConversationManager

router = APIRouter(prefix="/conversations", tags=["conversations"])
settings_router = APIRouter(prefix="/settings", tags=["settings"])


def _mgr(request: Request) -> ConversationManager:
    return request.app.state.conversation_manager


def _err(exc: ConversationError):
    status = 404 if exc.code in ("CONVERSATION_NOT_FOUND", "TURN_NOT_FOUND",
                                 "REF_TURN_NOT_FOUND") else 400
    return JSONResponse(status_code=status,
                        content={"detail": {"code": exc.code,
                                            "message": exc.message}})


@router.post("")
async def create_conversation(body: dict, request: Request):
    try:
        return _mgr(request).create(title=str((body or {}).get("title") or ""),
                                    account_id=str((body or {}).get("account_id") or ""))
    except ConversationError as exc:
        return _err(exc)


@router.get("")
async def list_conversations(request: Request, limit: int = 20):
    return _mgr(request).list(limit)


@router.get("/{conv_id}")
async def get_history(conv_id: str, request: Request, limit: int = 200):
    try:
        return _mgr(request).history(conv_id, limit)
    except ConversationError as exc:
        return _err(exc)


@router.post("/{conv_id}/messages")
async def post_message(conv_id: str, body: dict, request: Request):
    try:
        out = _mgr(request).post_message(
            conv_id, str((body or {}).get("message") or ""),
            account_id=str((body or {}).get("account_id") or ""),
            task_ref=str((body or {}).get("task_ref") or ""))
        # P1: chay Agent Loop dong bo (fake/tests) hoac bat dong bo (real).
        # SSE client doc qua /stream; o day tra message.accepted ngay (spec ┬º22).
        _schedule_loop(request, conv_id, out["turn_id"])
        return {**out, "accepted": True}
    except ConversationError as exc:
        return _err(exc)


def _wrap_provider(prov):
    from ..integrations.llm_provider import LlmProvider as _CanonicalLlm
    from ..llm.real import SyncLlmAdapter
    if isinstance(prov, _CanonicalLlm):
        return SyncLlmAdapter(prov)
    return prov


def _loop_provider(request: Request):
    """Provider that loi that, khong fallback Fake (D11).

    Thu tu: test-inject (llm_provider) ΓåÆ RealAdapter tu AIProviderStore
    (key Backend) ΓåÆ loi PROVIDER_NOT_CONFIGURED that.
    """
    prov = getattr(request.app.state, "llm_provider", None)
    if prov is not None:
        return prov
    real = request.app.state.ai_provider.build_real_adapter()
    if real is not None:
        return _wrap_provider(real)
    raise ConversationError("PROVIDER_NOT_CONFIGURED",
                            "Chua cau hinh AI Provider (Settings ΓåÆ AI Provider).")


def _loop_executor(request: Request):
    """BE-M2 production wiring: AgentLoop dispatch that qua contract chung.

    Shared authorization boundary: dung CHUNG PermissionStore instance cua
    Task Runtime (app.state.task_service.permissions) — khong tao store/DB
    rieng. Grant/revoke mot noi, Agent Core va Workflow cung thay.
    - task_id namespace: conversation_id (conv-*) — khong trung voi Task ID
      cua Task Runtime (task-*) hay Workflow Run ID (run-*) trong cung store;
      scope tach biet ("library" vs "edit"/"workflow").
    - Test-inject: app.state.agent_executor (tests gan san).
    - Chua grant approval -> contract fail-closed APPROVAL_REQUIRED;
      khong auto-grant o day.
    """
    app = request.app
    inj = getattr(app.state, "agent_executor", None)
    if inj is not None:
        return inj
    cached = getattr(app.state, "agent_executor_prod", None)
    if cached is not None:
        return cached
    try:
        from ..agent import AgentExecutor, default_registry
        from ..permissions.store import PermissionStore
        perms = getattr(getattr(app.state, "task_service", None),
                        "permissions", None)
        if perms is None:
            # Ngoai production app (unit tests): RAM-only, khong tao DB rieng.
            perms = PermissionStore()
        library = None
        try:
            library = app.state.threads_services[0]
        except Exception:
            library = None
        ex = AgentExecutor(
            default_registry(include_library=True),
            perms,
            library=library)
        app.state.agent_executor_prod = ex
        return ex
    except Exception:
        return None


def _run_loop_sync(request: Request, conv_id: str, turn_id: str) -> dict:
    from ..agent.loop import AgentLoop
    store = request.app.state.conversation_manager._store
    loop = AgentLoop(store, _loop_provider(request),
                     executor=_loop_executor(request), task_id=conv_id)
    store.append_event(turn_id, "message.accepted",
                       {"conversation_id": conv_id, "turn_id": turn_id})
    return loop.run_turn(conv_id, turn_id)


def _schedule_loop(request: Request, conv_id: str, turn_id: str) -> None:
    prov = getattr(request.app.state, "llm_provider", None)
    if prov is not None and getattr(prov, "name", "") == "fake":
        # Tests/CI: chay dong bo de assert ngay
        _run_loop_sync(request, conv_id, turn_id)
        return
    runner = getattr(request.app.state, "run_task", None)
    if runner is None:
        return  # khong co background runner: client poll turn status
    runner(_run_loop_async(request.app, conv_id, turn_id))


def _loop_executor_async(app) -> object | None:
    # Shared authorization boundary: cung PermissionStore cua Task Runtime.
    cached = getattr(app.state, "agent_executor_prod", None)
    if cached is not None:
        return cached
    try:
        from ..agent import AgentExecutor, default_registry
        from ..permissions.store import PermissionStore
        perms = getattr(getattr(app.state, "task_service", None),
                        "permissions", None)
        if perms is None:
            perms = PermissionStore()
        library = None
        try:
            library = app.state.threads_services[0]
        except Exception:
            library = None
        ex = AgentExecutor(
            default_registry(include_library=True),
            perms,
            library=library)
        app.state.agent_executor_prod = ex
        return ex
    except Exception:
        return None


async def _run_loop_async(app, conv_id: str, turn_id: str) -> None:
    from ..agent.loop import AgentLoop
    store = app.state.conversation_manager._store
    store.append_event(turn_id, "message.accepted",
                       {"conversation_id": conv_id, "turn_id": turn_id})
    prov = getattr(app.state, "llm_provider", None)
    if prov is None:
        prov = app.state.ai_provider.build_real_adapter()
    prov = _wrap_provider(prov) if prov is not None else None
    if prov is None:
        store.set_turn_status(turn_id, "failed",
                              {"label": "failed",
                               "error": "PROVIDER_NOT_CONFIGURED"})
        store.append_event(turn_id, "turn.failed",
                           {"error": "PROVIDER_NOT_CONFIGURED"})
        return
    AgentLoop(store, prov, executor=_loop_executor_async(app),
              task_id=conv_id).run_turn(conv_id, turn_id)


@router.get("/{conv_id}/turns/{turn_id}/stream")
async def stream_turn(conv_id: str, turn_id: str, request: Request,
                      after_seq: int = 0):
    """SSE: replay tu after_seq (reconnect + dedup phia client bang seq)."""
    from fastapi.responses import StreamingResponse
    try:
        _mgr(request).get_turn(conv_id, turn_id)
    except ConversationError as exc:
        return _err(exc)
    store = request.app.state.conversation_manager._store

    def _gen():
        for ev in store.events_of(turn_id, after_seq):
            import json as _js
            yield (f"id: {ev['seq']}\nevent: {ev['type']}\n"
                   f"data: {_js.dumps(ev['data'], ensure_ascii=False)}\n\n")
    return StreamingResponse(_gen(), media_type="text/event-stream")


@router.get("/{conv_id}/turns/{turn_id}")
async def get_turn(conv_id: str, turn_id: str, request: Request):
    try:
        return _mgr(request).get_turn(conv_id, turn_id)
    except ConversationError as exc:
        return _err(exc)


@router.post("/{conv_id}/approve")
async def approve_conversation(conv_id: str, body: dict, request: Request):
    """Grant scope tren SHARED authorization boundary (TaskService store).

    Thắt chặt chống cấp quyền tùy ý từ FE (review finding):
    - Namespace conv-* chỉ được grant scope 'library' (scope 'edit'/'workflow'
      thuộc Task Runtime / Workflow — FE conversation không được cấp).
    - item cố định 0 (AgentLoop dispatch luôn item 0 cho conversation path).
    - revision phải là số nguyên dương (khớp expected_revision của execution
      request; STALE_REVISION vẫn do contract kiểm tra lúc dispatch).
    """
    try:
        _mgr(request).history(conv_id, 1)
    except ConversationError as exc:
        return _err(exc)
    try:
        b = body or {}
        scope = str(b.get("scope") or "library")
        if scope != "library":
            return JSONResponse(status_code=403, content={
                "detail": {"code": "SCOPE_FORBIDDEN",
                           "message": f"Conversation namespace chi duoc grant"
                           f" scope 'library', khong phai '{scope}'."}})
        revision = int(b.get("revision", 1))
        if revision <= 0:
            return JSONResponse(status_code=400, content={
                "detail": {"code": "INVALID_REVISION",
                           "message": "revision phai la so nguyen duong."}})
        perms = getattr(getattr(request.app.state, "task_service", None),
                        "permissions", None)
        if perms is None:
            from ..permissions.store import PermissionStore
            perms = PermissionStore()
        ap = perms.grant(conv_id, 0, "library", revision)
        return ap.model_dump()
    except Exception as exc:
        from ..permissions.store import PermissionError as _PE
        code = exc.code if isinstance(exc, _PE) else "APPROVAL_FAILED"
        return JSONResponse(status_code=400,
                            content={"detail": {"code": code,
                                                "message": str(exc)}})


@router.post("/{conv_id}/revoke")
async def revoke_conversation(conv_id: str, body: dict, request: Request):
    try:
        _mgr(request).history(conv_id, 1)
    except ConversationError as exc:
        return _err(exc)
    try:
        perms = getattr(getattr(request.app.state, "task_service", None),
                        "permissions", None)
        if perms is None:
            from ..permissions.store import PermissionError as _PE
            raise _PE("APPROVAL_NOT_FOUND", "No approval to revoke.")
        perms.revoke(conv_id, int((body or {}).get("item", 0)))
        return {"revoked": True}
    except Exception as exc:
        from ..permissions.store import PermissionError as _PE
        code = exc.code if isinstance(exc, _PE) else "REVOKE_FAILED"
        return JSONResponse(status_code=400,
                            content={"detail": {"code": code,
                                                "message": str(exc)}})


@router.post("/{conv_id}/follow-up")
async def follow_up(conv_id: str, body: dict, request: Request):
    try:
        return _mgr(request).follow_up(
            conv_id, str((body or {}).get("message") or ""),
            str((body or {}).get("ref_turn_id") or ""))
    except ConversationError as exc:
        return _err(exc)


@router.post("/{conv_id}/turns/{turn_id}/stop")
async def stop_turn(conv_id: str, turn_id: str, request: Request):
    try:
        return _mgr(request).stop_turn(conv_id, turn_id)
    except ConversationError as exc:
        return _err(exc)


@router.post("/{conv_id}/stop-all")
async def stop_all(conv_id: str, body: dict, request: Request):
    try:
        if not (body or {}).get("confirm"):
            return JSONResponse(status_code=400, content={
                "detail": {"code": "CONFIRM_REQUIRED",
                           "message": "stop-all can confirm chong bam nham (┬º26)."}})
        return _mgr(request).stop_all(conv_id)
    except ConversationError as exc:
        return _err(exc)


@settings_router.get("/ai-provider")
async def get_ai_provider(request: Request):
    return request.app.state.ai_provider.get_public()


@settings_router.get("/ai-provider/presets")
async def get_ai_provider_presets(request: Request):
    return request.app.state.ai_provider.get_presets()


@settings_router.put("/ai-provider")
async def put_ai_provider(body: dict, request: Request):
    try:
        return request.app.state.ai_provider.update(body or {})
    except ValueError as exc:
        msg = str(exc)
        code = msg.split(":", 1)[0] if ":" in msg else "INVALID_PROVIDER_CONFIG"
        return JSONResponse(status_code=400,
                            content={"detail": {"code": code,
                                                "message": msg}})
    except Exception as exc:
        # Pydantic ValidationError (field sai kieu/qua dai/extra) ΓåÆ 400 that
        from pydantic import ValidationError as _VE
        if isinstance(exc, _VE):
            return JSONResponse(status_code=400,
                                content={"detail": {"code": "INVALID_PROVIDER_CONFIG",
                                                    "message": str(exc)}})
        raise


@settings_router.post("/ai-provider/test")
async def test_ai_provider(request: Request):
    return request.app.state.ai_provider.test_connection()


@settings_router.get("/ai-provider/capabilities")
async def probe_ai_provider(request: Request):
    """Capability probe that (D11): uu tien native tool-calling/streaming/usage.

    Khong co config ΓåÆ unavailable that. Khong bao gio gia vo bang Fake.
    """
    store = request.app.state.ai_provider
    real = store.build_real_adapter()
    if real is None:
        return {"provider": "none", "ok": False,
                "error": "PROVIDER_NOT_CONFIGURED"}
    probe = getattr(real, "probe", None)
    if callable(probe):
        return probe()
    cfg = store.get_public()
    return {"provider": cfg.get("provider") or "custom", "ok": True,
            "capabilities": {"chat": True,
                             "tool_calling": bool(cfg.get("tool_calling")),
                             "streaming": bool(cfg.get("streaming"))},
            "note": "capability tu config (chua probe network)"}
