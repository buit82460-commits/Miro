"""Channels router — nhom kenh + bai dang (Hedra-style)."""
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from miro.browser.errors import RegistryError
from miro.channels import service
from miro.channels.models import ApprovalIn, ChannelOut, PostCreate, PostOut

router = APIRouter(prefix="/channels", tags=["channels"])


class ChannelCreateBody(BaseModel):
    name: str = Field(min_length=1)
    platform: str = Field(min_length=1)
    account_id: str = Field(min_length=1)
    group: str = ""
    profile_binding_id: str = ""
    is_default: bool = False


def _guard(fn, *args, **kwargs):
    try:
        return fn(*args, **kwargs)
    except RegistryError as exc:
        message = str(exc)
        code = 404 if message.startswith(("POST_NOT_FOUND", "POST_CHANNEL_UNKNOWN",
                                          "CHANNEL_ACCOUNT_MISSING")) else 400
        if "EXISTS" in message or "DUPLICATE" in message or "PLAN_QUOTA" in message:
            code = 409
        raise HTTPException(status_code=code, detail=message) from None


@router.post("", status_code=status.HTTP_201_CREATED, response_model=ChannelOut)
def create_channel(body: ChannelCreateBody) -> ChannelOut:
    return _guard(service.create_channel, body.name, body.platform,
                  body.account_id, body.group, body.profile_binding_id,
                  body.is_default)


@router.get("", response_model=list[ChannelOut])
def list_channels(group: str = "") -> list[ChannelOut]:
    return service.list_channels(group)


@router.get("/groups")
def list_groups() -> list[dict]:
    return service.list_groups()


class GroupBody(BaseModel):
    group: str = ""
    color: str = ""
    emoji: str = ""


@router.post("/{cid}/group")
def set_group(cid: str, body: GroupBody) -> dict:
    return _guard(service.set_channel_group, cid, body.group,
                  body.color, body.emoji)


@router.post("/{cid}/disconnect", response_model=ChannelOut)
def disconnect_channel(cid: str) -> ChannelOut:
    return _guard(service.disconnect_channel, cid)


@router.delete("/{cid}")
def delete_channel(cid: str) -> dict:
    return _guard(service.delete_channel, cid)


class PublishBody(BaseModel):
    allow_post: bool = False


@router.post("/posts", status_code=status.HTTP_201_CREATED, response_model=PostOut)
def create_post(body: PostCreate) -> PostOut:
    return _guard(service.create_post, body)


@router.get("/posts", response_model=list[PostOut])
def list_posts(status: str = "") -> list[PostOut]:
    return service.list_posts(status)


@router.post("/posts/{post_id}/approve", response_model=PostOut)
def approve_post(post_id: str, body: ApprovalIn) -> PostOut:
    return _guard(service.approve_post, post_id, body)


@router.post("/posts/{post_id}/publish", response_model=PostOut)
def publish_post(post_id: str, body: PublishBody) -> PostOut:
    return _guard(service.publish_post, post_id, body.allow_post)


@router.post("/posts/{post_id}/reconcile", response_model=PostOut)
def reconcile_post(post_id: str) -> PostOut:
    return _guard(service.reconcile_post, post_id)


@router.post("/run-due")
def run_due() -> dict:
    """Dung lich chay: quet posts scheduled den gio -> dispatch qua adapter.

    YouTube co file that -> posted that qua Data API. Browser (tiktok/fb/ig/
    threads) chua co page that -> giu scheduled + note BROWSER_PENDING de
    worker browser chay sau (khong tu mo web lung tung tu endpoint).
    """
    return service.run_due_posts()


class BrowserLiveBody(BaseModel):
    post_id: str = Field(min_length=1)
    tab_id: str = ""
    profile_binding_id: str = ""


@router.post("/posts/{post_id}/browser-live")
def browser_live(post_id: str, body: BrowserLiveBody) -> dict:
    """Bam that 1 bai bang browser that."""
    return _guard(service.browser_live_post, post_id,
                  body.tab_id, body.profile_binding_id)
