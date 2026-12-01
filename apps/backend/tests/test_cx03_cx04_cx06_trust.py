"""CX-03/04/06 + P0: trust boundary verify, revoke->lease, isolation guard.

Chay doc lap voi C:/Miro/var (conftest ep MIRO_BE_DB_DIR sang TEMP).
"""
import os
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from miro.browser.errors import LeaseLost, RegistryError
from miro.connections import service as conn
from miro.connections import store as conn_store
from miro.connections.models import AccountCreate, VerifyEvidence


def _add(uid="u1", platform="tiktok"):
    conn_store.reset(clear_file=False)
    return conn.add_account(AccountCreate(
        platform=platform, account_id=uid,
        credential_ref="vault://miro/x", profile_binding_id="prof-1",
        browser_instance_id="inst-1"))


def _ev(trusted=True):
    return VerifyEvidence(
        tab_id="t1", platform_id="tiktok", profile_binding_id="prof-1",
        observed_account_id="u1", target_id="t1",
        verified_channel=trusted)


def test_p0_isolation_guard_no_production_var():
    for key in ("MIRO_BE_DB_DIR", "MIRO_STUDIO_ROOT"):
        val = os.path.realpath(os.environ.get(key, ""))
        prod = os.path.realpath(r"C:\Miro\var")
        assert val != prod and not val.startswith(prod + os.sep), key


def test_cx03_untrusted_caller_evidence_denied():
    # CX-03: HTTP route tu choi caller-provided evidence (trust boundary).
    # Service layer giu cho legitimate in-process callers (verify_via_browser,
    # tests); route HTTP moi la noi enforce.
    from fastapi import HTTPException
    from miro.connections import router as conn_router
    with pytest.raises(HTTPException) as exc:
        conn_router.verify_account("tiktok:u1", _ev(trusted=False))
    assert exc.value.status_code == 403
    assert "VERIFY_UNTRUSTED_CHANNEL" in str(exc.value.detail)
    with pytest.raises(HTTPException) as exc2:
        from miro.connections.router import ReconnectRequest
        conn_router.reconnect_account(
            "tiktok:u1", ReconnectRequest(evidence=_ev(trusted=False)))
    assert exc2.value.status_code == 403


def test_cx03_negative_untrusted_reconnect_denied():
    from fastapi import HTTPException
    from miro.connections import router as conn_router
    from miro.connections.router import ReconnectRequest
    with pytest.raises(HTTPException, match="VERIFY_UNTRUSTED_CHANNEL"):
        conn_router.reconnect_account(
            "tiktok:u1", ReconnectRequest(evidence=_ev(trusted=True)))


def test_cx03_mock_route_disabled_without_env():
    from fastapi import HTTPException
    from miro.connections.router import MockTab, mock_verify_tab
    os.environ.pop("MIRO_ALLOW_MOCK_VERIFY", None)
    with pytest.raises(HTTPException) as exc:
        mock_verify_tab("tiktok:mock1", MockTab(
            tab_id="t1", platform_id="tiktok", observed_account_id="mock1"))
    assert exc.value.status_code == 403
    assert "MOCK_VERIFY_DISABLED" in str(exc.value.detail)


def test_cx04_revoke_invalidates_lease_and_rejects_validate(tmp_path):
    from miro.browser.lease_store import LeaseStore, tab_resource
    from miro.browser.runtime import BrowserRuntime
    from test_browser_single_owner import FakeBrowser, FakePage, seed_profile, seed_tab
    page = FakePage("https://example.com/a", account="u1")
    store = LeaseStore(tmp_path / "leases.sqlite")
    runtime = BrowserRuntime(
        browser=FakeBrowser([page]), instance_id="inst-1", store=store,
        allowed_origins=("https://example.com",),
        verify_actor=(lambda p, r: p._account))
    seed_profile(runtime)
    seed_tab(store, target="t1", url="https://example.com/a",
             platform="tiktok", account="u1")
    runtime.pages["t1"] = page
    tab = {"targetId": "t1", "profileBindingId": "prof-1",
           "url": "https://example.com/a", "channelId": None}
    conn_store.reset(clear_file=False)
    item = conn.add_account(AccountCreate(
        platform="tiktok", account_id="u1",
        credential_ref="vault://miro/x", profile_binding_id="prof-1",
        browser_instance_id="inst-1"))

    async def _verify():
        return await conn.verify_via_browser(item.id, runtime, tab)
    import asyncio
    out = asyncio.run(_verify())
    assert out.status == "connected"

    store = runtime.store
    lease = store.acquire(tab_resource("inst-1", "t1"), "worker-1", ttl=300)
    store.validate(lease)
    conn.bind_revoke_to_leases(store, instance_id="inst-1")
    conn.revoke_account(item.id)
    with pytest.raises(LeaseLost):
        store.validate(lease)
    assert conn.get_account(item.id).status == "revoked"


def test_cx06_single_instance_second_boot_denied(tmp_path):
    from miro.runtime import ownership as own
    var = tmp_path / "var"
    var.mkdir()
    os.environ["MIRO_BE_DB_DIR"] = str(var)
    os.environ["MIRO_BE_SINGLE_INSTANCE"] = "1"
    try:
        first = own.InstanceOwnership(var).acquire()
        with pytest.raises(Exception, match="DISPATCH_LOCK_BUSY|TimeoutError|Busy|busy"):
            own.InstanceOwnership(var, timeout=1.0).acquire()
        first.release()
        second = own.InstanceOwnership(var, timeout=5.0).acquire()
        assert second.held is True
        second.release()
    finally:
        os.environ.pop("MIRO_BE_SINGLE_INSTANCE", None)
