"""Mock tests cho Connections: them/verify dung-sai account-tab, pause/reconnect/revoke, default.

CX-03: HTTP /verify + /reconnect tu choi caller-provided evidence (403
VERIFY_UNTRUSTED_CHANNEL); verify that chi qua Browser Gateway
(verify_via_browser). Tests service-level la legitimate in-process callers.

Khong can Chrome that, khong Post that. Run: python -m pytest tests/test_connections.py -q
"""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from fastapi.testclient import TestClient

from miro.connections import store as conn_store
from miro.main import app


def _client():
    conn_store.reset()
    return TestClient(app)


def _add(client, platform="tiktok", account_id="kemkhongta"):
    res = client.post("/connections/accounts", json={
        "platform": platform,
        "account_id": account_id,
        "display_name": account_id,
        "credential_ref": "vault://miro/tiktok/kemkhongta",
        "profile_binding_id": "profile-20",
        "browser_instance_id": "chrome-1",
    })
    assert res.status_code == 201, res.text
    return res.json()


def _ev(tab="tab-1", platform="tiktok", profile="profile-20", observed="kemkhongta"):
    return {"tab_id": tab, "platform_id": platform, "profile_binding_id": profile,
            "observed_account_id": observed, "target_id": "target-1"}


def test_add_rejects_plaintext_credential():
    client = _client()
    res = client.post("/connections/accounts", json={
        "platform": "tiktok", "account_id": "x",
        "credential_ref": "mat-khau-that-123",
    })
    assert res.status_code == 400
    assert "CREDENTIAL_PLAINTEXT_DENIED" in res.text


def test_business_default_auto_selected():
    client = _client()
    body = _add(client)
    assert body["is_default"] is True
    res = client.get("/connections/defaults/tiktok")
    assert res.json()["source"] == "user_default"


def test_verify_right_account_right_tab_connects():
    # CX-03: HTTP route tu choi caller evidence (403). Service-level verify
    # voi evidence noi bo (legitimate in-process caller nhu verify_via_browser)
    # van doi chieu platform/profile/observed nhu cu.
    from miro.connections import service as conn_service
    from miro.connections.models import VerifyEvidence
    client = _client()
    body = _add(client)
    res = client.post(f"/connections/accounts/{body['id']}/verify", json=_ev())
    assert res.status_code == 403
    assert "VERIFY_UNTRUSTED_CHANNEL" in res.text
    out = conn_service.verify_account(
        body["id"], VerifyEvidence(**_ev(), verified_channel=True))
    assert out.status == "connected"


def test_verify_wrong_account_mismatch():
    from miro.connections import service as conn_service
    from miro.connections.models import VerifyEvidence
    from miro.browser.errors import RegistryError
    client = _client()
    body = _add(client)
    res = client.post(f"/connections/accounts/{body['id']}/verify",
                      json=_ev(observed="tai-khoan-khac"))
    assert res.status_code == 403
    with pytest.raises(RegistryError, match="ACCOUNT_MISMATCH"):
        conn_service.verify_account(
            body["id"], VerifyEvidence(**_ev(observed="tai-khoan-khac"),
                                       verified_channel=True))


def test_verify_wrong_profile_binding_mismatch():
    from miro.connections import service as conn_service
    from miro.connections.models import VerifyEvidence
    from miro.browser.errors import RegistryError
    client = _client()
    body = _add(client)
    res = client.post(f"/connections/accounts/{body['id']}/verify",
                      json=_ev(profile="profile-khac"))
    assert res.status_code == 403
    with pytest.raises(RegistryError, match="ACCOUNT_MISMATCH"):
        conn_service.verify_account(
            body["id"], VerifyEvidence(**_ev(profile="profile-khac"),
                                       verified_channel=True))


def test_pause_reconnect_revoke_cycle():
    # CX-03: HTTP /verify + /reconnect -> 403; service-level (trusted channel)
    # giu cycle pause -> reconnect -> revoke nhu cu.
    from miro.connections import service as conn_service
    from miro.connections.models import VerifyEvidence
    client = _client()
    body = _add(client)
    aid = body["id"]
    assert client.post(f"/connections/accounts/{aid}/verify", json=_ev()).status_code == 403
    out = conn_service.verify_account(
        aid, VerifyEvidence(**_ev(), verified_channel=True))
    assert out.status == "connected"
    assert client.post(f"/connections/accounts/{aid}/pause").json()["status"] == "paused"
    res = client.post(f"/connections/accounts/{aid}/reconnect",
                      json={"evidence": _ev(), "credential_ref": "ref://miro/tiktok/new"})
    assert res.status_code == 403
    assert "VERIFY_UNTRUSTED_CHANNEL" in res.text
    out2 = conn_service.reconnect_account(
        aid, VerifyEvidence(**_ev(), verified_channel=True),
        credential_ref="ref://miro/tiktok/new")
    assert out2.status == "connected"
    revoked = client.post(f"/connections/accounts/{aid}/revoke").json()
    assert revoked["status"] == "revoked"
    assert revoked["credential_ref"] is None


def test_set_default_only_by_user():
    client = _client()
    first = _add(client, account_id="kemkhongta")
    second = _add(client, account_id="kemkhongta-2")
    assert second["is_default"] is False  # khong phai default nghiep vu -> khong tu default
    res = client.post(f"/connections/accounts/{second['id']}/default")
    assert res.status_code == 200
    assert client.get(f"/connections/accounts/{first['id']}").json()["is_default"] is False
