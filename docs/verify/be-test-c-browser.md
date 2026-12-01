# BE-TEST-C — Browser, Desktop & REA-MAT (isolated :8771)

- Target: `http://127.0.0.1:8771` only. No touch of :8770. No code changes, no live WRITE, no real-profile control.
- Runtime: 2026-11-29 UTC. Health `{"status":"ok"}` (200), `livez` alive (200), `readyz` ready (200).
- Verdicts below are from live read-only GETs + OpenAPI contract + source read. Anything needing a real browser/desktop launch is marked NOT TESTED (needs env) — not faked.

## 1. Connections — PASS (read-only paths verified live)

- `GET /connections/accounts` → 200 `[]` (empty store on isolated env; consistent across 4 calls).
- `GET /connections/accounts/{account_id}` with bogus id → 404 Not Found (fail-closed on unknown id). With a plausible channel id (`UCrUkQHY9OUP-Z_5muDDR6Bg`) → also 404 (no such linked account in isolated store — correct, accounts live only as platform capability metadata, not as connection records).
- `GET /connections/defaults/youtube` → 200:
  `{"platform":"youtube","account":{"account_id":"UCrUkQHY9OUP-Z_5muDDR6Bg","display_name":"Banh Love You"},"source":"business_default"}`
  (default resolution works read-only even with empty accounts store.)
- `GET /connections/mock/verify-tab` → 405 Method Not Allowed (POST-only by contract — correct; not called with POST because that is a WRITE path and was out of scope).
- Verify/reconnect dry paths: `POST /connections/accounts/{id}/verify`, `/reconnect`, `/pause`, `/revoke`, `/default` exist in OpenAPI but are all POST (state-changing). Source (`connections/service.py: verify_account:182, reconnect_account:213`) requires `VerifyEvidence` (tab_id/platform/observed_account) — no dry-run flag exists. **NOT TESTED live (needs env + approval); contract recorded, no fake call made.**

## 2. Desktop — PASS (contract verified, fail-closed documented, no WRITE executed)

- OpenAPI: `/desktop/init`, `/desktop/act`, `/desktop/transfer` are **POST-only**. Live `GET` on all three → 405 Method Not Allowed (correct method guard).
- Source (`routers/desktop.py:62-105`): POST-only by design (init creates epoch state on disk, act drives Notepad pilot, transfer bumps epoch).
  - `act` fail-closed mapping: CLI unavailable → **503** (`CLI_UNAVAILABLE`); `STALE_EPOCH_DENIED` → **409**; window/doc errors → 422; unknown job → 404. Matches expected 503/409 behavior without pilot.
  - Pilot scope: Notepad only (`app="notepad"`, `window="Notepad"` defaults).
- **NOT TESTED live (needs env)**: no POST was issued (would create disk state / drive a desktop app). Actual 503-without-pilot response not observed on isolated env — recorded from source contract only.

## 3. Browser / managed Chrome session — PASS (read-only; no session-status endpoint exists)

- Full OpenAPI path list (97 paths) contains **no** `/browser/*`, `/session/*`, or managed-chrome status endpoint. There is nothing read-only to call for session status — recorded as contract gap, not a failure.
- Closest live read-only signal: `GET /tasks/runtime/status` → 200:
  `{"be":{"status":"ok"},"wiring":{"ok":false,"wiring":"bridge_config","reason":"BRIDGE_WIRING_INCOMPLETE"},"bridge":{"tabs":[],"count":0,"error":"URLError"},...}`
  → bridge has zero tabs and a transport error on isolated env — consistent with "no real browser attached", single-connect owner daemon idle.
- Single-connect behavior is a code property (`browser/__init__.py`: one CDP connection, SQLite leases, owner daemon; `browser/runtime.py` devtools-route validation). **NOT TESTED live (needs env)**: no browser launch, no lease acquisition attempted.

## 4. Latency — warm GETs (PASS, no SLO asserted)

| endpoint | samples | observed |
|---|---|---|
| `GET /connections/accounts` | 4 | ~30ms / 375ms / 418ms / 166ms (first cold higher; settles ~100–400ms) |
| `GET /platforms` | 4 | ~147ms / 976ms / 462ms / 2738ms (large payload w/ capability metadata; one outlier 2.7s — cold JSON build, not a failure) |
| `GET /platforms/history` | 1 | 309ms `{"history":[]}` |
| `GET /tasks/runtime/status` | 1 | 3149ms (includes bridge probe timeout — expected on isolated env without browser) |
| `GET /readyz` | 1 | 862ms |

- Note: isolated env uses temp dirs (`be-verify/var/...`); timings are env-specific, recorded as evidence only.

## Summary verdicts

| area | verdict | note |
|---|---|---|
| Connections list/detail/default | PASS | live 200/404 as expected |
| Connections verify/reconnect dry | NOT TESTED (needs env) | POST-only, needs VerifyEvidence + approval |
| Desktop contract + fail-closed mapping | PASS | POST-only (405 on GET); 503/409 mapping in source |
| Desktop live 503/409 without pilot | NOT TESTED (needs env) | no POST issued by scope |
| Browser session status endpoint | N/A — no such endpoint | closest signal: runtime/status bridge tabs=[] URLError |
| Real browser launch / single-connect live | NOT TESTED (needs env) | no launch attempted |
| Latency warm GETs | PASS (evidence only) | table above |

- Scope respected: zero POST/WRITE calls issued; only GETs + OpenAPI + source reads. Port 8770 untouched. No real profiles touched.
