"""Pydantic models cho Channels (Hedra-style).

- Channel gan 1 platform (registry) + 1 connection account.
- Credential KHONG luu o day — nam o connections (chi tham chieu).
"""
from __future__ import annotations

from pydantic import BaseModel, Field


class ChannelCreate(BaseModel):
    name: str = Field(min_length=1)
    platform: str = Field(min_length=1)
    account_id: str = Field(min_length=1)
    group: str = ""
    profile_binding_id: str = ""


class ChannelOut(BaseModel):
    id: str
    name: str
    platform: str
    account_id: str
    group: str = ""
    profile_binding_id: str = ""
    is_default: bool = False
    status: str


class PostCreate(BaseModel):
    text: str = Field(min_length=1, max_length=10000)
    channel_ids: list[str] = Field(min_length=1)
    media_sha: str = ""
    media_path: str = ""
    scheduled_at: float = 0
    idempotency_key: str = ""
    mode: str = ""
    targets: list[dict] = Field(default_factory=list)


class ApprovalIn(BaseModel):
    scope: str = "channels_post"
    revision: int = 0


class PostOut(BaseModel):
    id: str
    text: str
    channel_ids: list[str]
    media_sha: str = ""
    media_path: str = ""
    fingerprint: str
    status: str
    scheduled_at: float = 0
    created_at: float
    approval: dict = Field(default_factory=dict)
    mode: str = ""
    targets: list[dict] = Field(default_factory=list)
    publish_note: str = ""
    remote_id: str = ""
    remote_url: str = ""
    posted_at: float = 0
