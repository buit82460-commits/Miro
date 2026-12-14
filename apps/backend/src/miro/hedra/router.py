"""Hedra router tong: schedules / inbox / ai / whatsapp / media / billing / tools."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from miro.hedra import ai_assistant, billing, bulk, free_tools, inbox, media, oauth, schedules, webhooks, whatsapp

router = APIRouter(prefix="/hedra", tags=["hedra"])


class ScheduleBody(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    channel_ids: list[str] = Field(default_factory=list)
    group: str = ""
    days: list[int] = Field(default_factory=lambda: [0, 1, 2, 3, 4, 5, 6])
    slots: list[str] = Field(default_factory=lambda: ["09:00"])
    jitter_min: int = 0
    min_gap_min: int = 0
    daily_cap: int = 0


class ThreadBody(BaseModel):
    channel: str = Field(min_length=1)
    peer: str = Field(min_length=1)
    kind: str = "message"
    snippet: str = ""


class ReplyBody(BaseModel):
    text: str = Field(min_length=1)
    by_human: bool = False


class ConfigBody(BaseModel):
    shop_info: str = ""
    policies: str = ""
    products: str = ""
    faq: str = ""
    tone: str = ""
    mode: str = ""
    prompts: dict = Field(default_factory=dict)


class ChatBody(BaseModel):
    comment: str = Field(min_length=1)
    name: str = ""


@router.post("/schedules", status_code=201)
def sch_create(body: ScheduleBody):
    try:
        return schedules.create_schedule(body.name, body.channel_ids, body.group,
                                         body.days, body.slots, body.jitter_min,
                                         body.min_gap_min, body.daily_cap)
    except ValueError as exc:
        raise HTTPException(status_code=400 if "NOT_FOUND" not in str(exc) else 404,
                            detail=str(exc)) from None


@router.get("/schedules")
def sch_list():
    return schedules.list_schedules()


@router.get("/schedules/{sid}/preview")
def sch_preview(sid: str):
    try:
        return schedules.preview_7_days(sid)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from None


@router.get("/schedules/{sid}/next-slot")
def sch_next(sid: str):
    try:
        return schedules.next_free_slot(sid)
    except ValueError as exc:
        raise HTTPException(status_code=404 if "NOT_FOUND" in str(exc) else 400,
                            detail=str(exc)) from None


@router.post("/schedules/{sid}/enable")
def sch_enable(sid: str, body: dict):
    try:
        return schedules.set_enabled(sid, bool(body.get("enabled", True)))
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from None


@router.post("/inbox/threads", status_code=201)
def in_add(body: ThreadBody):
    try:
        return inbox.add_thread(body.channel, body.peer, body.kind, body.snippet)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None


@router.get("/inbox/threads")
def in_list():
    return inbox.list_threads()


@router.post("/inbox/threads/{tid}/reply")
def in_reply(tid: str, body: ReplyBody):
    try:
        return inbox.reply_thread(tid, body.text, body.by_human)
    except ValueError as exc:
        raise HTTPException(status_code=404 if "NOT_FOUND" in str(exc) else 400,
                            detail=str(exc)) from None


@router.post("/inbox/threads/{tid}/handoff")
def in_handoff(tid: str, body: dict):
    try:
        return inbox.mark_handoff(tid, str(body.get("reason", "")))
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from None


@router.get("/inbox/blocklist")
def in_block_get():
    return {"items": inbox.get_blocklist()}


@router.put("/inbox/blocklist")
def in_block_set(body: dict):
    return {"items": inbox.set_blocklist(body.get("items", []))}


@router.get("/ai/config")
def ai_get():
    return ai_assistant.get_config()


@router.put("/ai/config")
def ai_put(body: ConfigBody):
    return ai_assistant.update_config(body.model_dump())


@router.post("/ai/test-chat")
def ai_chat(body: ChatBody):
    return ai_assistant.test_chat(body.comment, body.name)


@router.get("/ai/tests")
def ai_tests():
    return ai_assistant.list_tests()


@router.get("/whatsapp/status")
def wa_status():
    return whatsapp.status()


@router.post("/whatsapp/connect")
def wa_connect(body: dict):
    try:
        return whatsapp.connect(str(body.get("phone_number", "")))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None


@router.post("/whatsapp/takeover")
def wa_takeover(body: dict):
    return whatsapp.human_takeover(str(body.get("reason", "")))


@router.post("/whatsapp/resume")
def wa_resume():
    return whatsapp.resume_ai()


@router.get("/media/sources")
def med_sources():
    return media.list_sources()


@router.post("/media/check")
def med_check(body: dict):
    return media.check_all(str(body.get("text", "")),
                           float(body.get("duration_s", 0) or 0),
                           float(body.get("size_mb", 0) or 0))


@router.post("/media/register")
def med_register(body: dict):
    return media.register_upload(str(body.get("filename", "video.mp4")),
                                 float(body.get("size_mb", 0) or 0),
                                 str(body.get("plan", "free") or "free"),
                                 str(body.get("source", "pc") or "pc"))


@router.get("/billing/plans")
def bil_plans():
    return billing.list_plans()


@router.get("/billing/addons")
def bil_addons():
    return billing.list_addons()


@router.get("/billing/current")
def bil_current():
    return billing.current_plan()


@router.post("/billing/choose")
def bil_choose(body: dict):
    try:
        return billing.choose_plan(str(body.get("plan_id", "")))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None


@router.post("/billing/keys", status_code=201)
def key_create(body: dict):
    return billing.create_key(str(body.get("label", "")))


@router.get("/billing/keys")
def key_list():
    return billing.list_keys()


@router.post("/billing/keys/{kid}/revoke")
def key_revoke(kid: str):
    try:
        return billing.revoke_key(kid)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from None


@router.get("/billing/quota")
def bil_quota():
    return billing.quota_for()


@router.post("/oauth/start", status_code=201)
def oauth_start(body: dict):
    try:
        return oauth.start(str(body.get("platform", "")), str(body.get("redirect_uri", "")))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None


@router.post("/oauth/callback")
def oauth_callback(body: dict):
    try:
        return oauth.callback(str(body.get("state", "")), str(body.get("code", "")),
                              str(body.get("account_id", "")))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None


@router.get("/oauth/links")
def oauth_links():
    return oauth.list_links()


@router.post("/webhook/{provider}")
def webhook_ingest(provider: str, body: dict):
    token = ""
    if isinstance(body, dict):
        token = str(body.get("verify_token") or body.get("token") or "")
        event = body.get("event", body)
    else:
        event = {}
    if not webhooks.verify_token(token):
        raise HTTPException(status_code=401, detail="WEBHOOK_TOKEN_INVALID")
    try:
        return webhooks.ingest(provider, event if isinstance(event, dict) else {})
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None


@router.get("/webhook/events")
def webhook_events(limit: int = 50):
    return webhooks.list_events(limit)


@router.post("/media/bulk", status_code=201)
def media_bulk(body: dict):
    try:
        return bulk.bulk_register(body.get("filenames", []),
                                  float(body.get("size_mb", 0) or 0),
                                  str(body.get("plan", "") or ""),
                                  body.get("channel_ids", []),
                                  str(body.get("mode", "draft") or "draft"),
                                  str(body.get("schedule_id", "") or ""))
    except ValueError as exc:
        msg = str(exc)
        code = 409 if "QUOTA" in msg or "TOO_MANY" in msg else 400
        raise HTTPException(status_code=code, detail=msg) from None


@router.get("/tools/templates")
def tools_templates():
    return free_tools.templates()


@router.post("/tools/chat-link")
def tools_chat_link(body: dict):
    try:
        return free_tools.chat_link(str(body.get("kind", "")), str(body.get("handle", "")),
                                    str(body.get("text", "")))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None


@router.post("/api-auth/verify")
def api_auth_verify(body: dict):
    key_id = str(body.get("key_id", "") or "").strip()
    prefix = str(body.get("prefix", "") or "").strip()
    keys = billing.list_keys()
    hit = next((k for k in keys if k.get("id") == key_id), None)
    if hit is None or hit.get("revoked"):
        raise HTTPException(status_code=401, detail="API_KEY_INVALID_OR_REVOKED")
    if prefix and hit.get("prefix") != prefix:
        raise HTTPException(status_code=401, detail="API_KEY_PREFIX_MISMATCH")
    return {"ok": True, "key_id": key_id, "label": hit.get("label", "")}
