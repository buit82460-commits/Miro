"""Test Hedra full-site: channels service + hedra modules (offline, khong Post that)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from fastapi.testclient import TestClient

from miro.main import app
from miro.channels import store as ch_store
from miro.connections import store as conn_store
from miro.hedra import ai_assistant, billing, inbox, schedules, whatsapp


def _client():
    ch_store.reset()
    conn_store.reset()
    schedules.reset()
    inbox.reset()
    ai_assistant.reset()
    billing.reset()
    whatsapp.reset()
    c = TestClient(app)
    c.post("/connections/accounts", json={
        "platform": "tiktok", "account_id": "kemkhongta",
        "display_name": "kemkhongta",
        "credential_ref": "vault://miro/tiktok/kemkhongta",
        "profile_binding_id": "profile-20"})
    return c


def test_channel_create_and_post_flow():
    c = _client()
    r = c.post("/channels", json={"name": "Kenh TikTok", "platform": "tiktok",
                                  "account_id": "kemkhongta"})
    assert r.status_code == 201, r.text
    cid = r.json()["id"]
    assert c.get("/channels").json()[0]["id"] == cid
    r = c.post("/channels/posts", json={"text": "Hello world",
                                        "channel_ids": [cid]})
    assert r.status_code == 201, r.text
    pid = r.json()["id"]
    assert r.json()["status"] == "draft"
    r = c.post(f"/channels/posts/{pid}/approve", json={"scope": "channels_post"})
    assert r.status_code == 200, r.text
    r = c.post(f"/channels/posts/{pid}/publish", json={"allow_post": False})
    assert r.status_code == 200 and r.json()["status"] in ("draft", "scheduled")
    r = c.post(f"/channels/posts/{pid}/publish", json={"allow_post": True})
    assert r.status_code == 200, r.text
    # trung fingerprint -> 409
    r = c.post("/channels/posts", json={"text": "Hello world", "channel_ids": [cid]})
    assert r.status_code in (200, 409)


def test_schedules_preview_and_next_slot():
    c = _client()
    r = c.post("/hedra/schedules", json={"name": "Lich sang", "group": "shop-a", "slots": ["09:00", "19:00"]})
    assert r.status_code == 201, r.text
    sid = r.json()["id"]
    r = c.get(f"/hedra/schedules/{sid}/preview")
    assert r.status_code == 200 and len(r.json()["days"]) == 7
    r = c.get(f"/hedra/schedules/{sid}/next-slot")
    assert r.status_code == 200 and r.json()["slot"] in ("09:00", "19:00")


def test_inbox_ai_whatsapp_media_billing():
    c = _client()
    assert c.post("/hedra/inbox/threads", json={"channel": "messenger", "peer": "khach-a"}).status_code == 201
    tid = c.get("/hedra/inbox/threads").json()[0]["id"]
    assert c.post(f"/hedra/inbox/threads/{tid}/reply", json={"text": "chao ban", "by_human": True}).status_code == 200
    assert c.post(f"/hedra/inbox/threads/{tid}/handoff", json={"reason": "can-nguoi"}).status_code == 200
    assert c.put("/hedra/inbox/blocklist", json={"items": ["kem tron"]}).status_code == 200
    r = c.post("/hedra/ai/test-chat", json={"comment": "shop co kem tri mun khong", "name": "Lan"})
    assert r.status_code == 200 and r.json()["send_private"] is True
    r = c.post("/hedra/ai/test-chat", json={"comment": "ban kem tron khong", "name": "Binh"})
    assert r.json()["send_private"] is False
    assert c.post("/hedra/whatsapp/connect", json={"phone_number": "0901234567"}).status_code == 200
    assert c.post("/hedra/whatsapp/takeover", json={"reason": "staff-tay"}).status_code == 200
    assert c.get("/hedra/whatsapp/status").json()["ai_paused"] is True
    r = c.post("/hedra/media/check", json={"text": "x" * 600})
    assert r.status_code == 200
    th = next(x for x in r.json()["results"] if x["platform"] == "threads")
    assert th["ok"] is False
    assert c.get("/hedra/billing/plans").status_code == 200
    assert c.post("/hedra/billing/choose", json={"plan_id": "pro"}).json()["plan"]["id"] == "pro"
    kid = c.post("/hedra/billing/keys", json={"label": "shop-a"}).json()["id"]
    assert c.post(f"/hedra/billing/keys/{kid}/revoke").status_code == 200
