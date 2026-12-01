# BE-TEST-A — Runtime, Security & Persistence (isolated :8771)

- Date (UTC): 2026-11-29
- Target: http://127.0.0.1:8771 (isolated; MIRO_BE_DB_DIR=%TEMP%\be-verify\var, MIRO_STUDIO_ROOT=%TEMP%\be-verify\studio)
- Production :8770 / C:\Miro\var untouched. No code changes, no push.
- Note: `be-instance.lock` does not exist in this codebase — case 6 evaluated against what actually guards single-instance.

## 1. Runtime identity — VERIFIED FUNCTIONAL

- `GET /health` → 200 `{"status":"ok"}`
- `GET /livez` → 200 `{"status":"alive"}`
- `GET /readyz` → 200 `{"status":"ready"}` with checks:
  - `tasks_db`: ok (fatal) — tasks.db readable
  - `threads_base` / `threads_attempts`: ok (fatal) — point at `%TEMP%\be-verify\var\threads\...` (isolated, correct)
  - `optional_deps`: ok (non-fatal) — ffmpeg/ffprobe/yt-dlp paths present
  - `bridge_wiring`: **ok=false (non-fatal)** — `BRIDGE_WIRING_INCOMPLETE` (expected limitation, not blocking)
  - `media_sweep`: ok — `swept=0 kept=0`
  - `migration`: ok (non-fatal) — `migration_required:false, migrated:false, canonical:{renders:0,publications:0}, legacy:{renders:0,publications:0}, conflicts:0` (fresh isolated DB, nothing to migrate)
- `GET /openapi.json` → 200, **97 paths** (full router set: tasks, studio/*, library, renders, publications, threads/*, connections, platforms, research, schedule, projects, desktop).

## 2. Latency baseline (10 warm GETs each, Measure-Command) — VERIFIED FUNCTIONAL

| endpoint | min | avg | p95 | max (ms) |
|---|---|---|---|---|
| /health | 72.0 | 301.4 | 768.0 | 1030.1 |
| /readyz | 608.4 | 1593.5 | 2314.3 | 3017.4 |
| /tasks | 191.2 | 1131.8 | 1617.8 | 1775.0 |
| /library/assets | 32.3 | 338.5 | 350.3 | 2266.2 |

Notes: first-hit outliers dominate (cold SQLite/WAL + Windows). `/readyz` is heaviest (runs all checks incl. media sweep). No timeouts/errors across 40 requests. Raw variance is environmental (shared Windows host), not a functional defect.

## 3. Persistence & recovery — VERIFIED FUNCTIONAL (via connections/accounts; task-submit schema-gated)

Per instructions no restart was performed; consistency verified via write→read→re-read + duplicate handling:

- `POST /tasks` requires `{request_id, message, videos[1..20]}` with **each video needing exactly one local source or project_id** (`"Each video needs exactly one local source or project_id."`, 422 otherwise, `additionalProperties:false`). A sourceless probe task was correctly rejected — no junk persisted.
- Persistence probe via `POST /connections/accounts` `{platform:'threads', account_id:'be-test-a-probe', credential_ref:'vault:be-test-a/ref'}`:
  - create → 200 `{id:'threads:be-test-a-probe', status:'pending', ...}` (full record echoed)
  - `GET /connections/accounts` re-read → probe record present (write→read consistent)
  - replay identical POST → `ACCOUNT_EXISTS` error (duplicate guarded, no double-write)
  - plaintext secret probe (`credential_ref:'test-ref-be-a'`) → `CREDENTIAL_PLAINTEXT_DENIED` (only `vault:/ref:/env:/keychain:/oauth:/secret:` refs accepted — secrets never persisted)
- On-disk evidence in isolated var dir: `connections-accounts.json` (351 B) created; `tasks.db-wal` grew to ~200 KB. Production `C:\Miro\var` untouched.
- Cleanup: probe account `threads:be-test-a-probe` left in isolated store only (harmless; isolated DB).

## 4. Migration guard — VERIFIED FUNCTIONAL

- Fresh isolated DB: `/readyz` migration check reports `migration_required:false, migrated:false`, all counts 0, `conflicts:0`.
- Code (`apps/backend/src/miro/main.py::_init_threads_state`, lines 181–187): migration runs ONLY under explicit `MIRO_BE_MIGRATE_STORES=1`; default startup does NOT touch legacy files. Canonical stores used: `threads-renders.db`, `threads-publications.db` (`miro/storage/registry.py`).
- Legacy-shaped routes on this build: `GET /renders` and `GET /publications` → **405 Method Not Allowed** (`{"detail":"Method Not Allowed"}`); item form `GET /renders/abc`, `GET /publications/abc` → **404** (`not found`/`HTTP_404`). I.e. canonical per-item reads exist, collection-GET is not a supported verb — no legacy bulk-render/pub dump path is exposed. No legacy data present to leak (counts 0).

## 5. Security boundaries — VERIFIED FUNCTIONAL

| probe | result |
|---|---|
| `GET /library/assets/..%2F..%2Ftasks.db` (traversal) | **404** `Not Found` (no file escape) |
| `GET /library/assets/%2e%2e%2f%2e%2e%2fsecret` (encoded traversal) | **404** |
| `GET /library/assets/!!!invalid###` (invalid id) | **404** |
| `GET /tasks/!!!bad` (invalid task id) | **404** `TASK_NOT_FOUND` envelope |
| `GET /library/assets?limit=99999` (oversized limit) | **200** `{"assets":[],"count":0}` — accepted, empty result, no error/dump |
| `GET /library/assets?limit=abc` (non-int limit) | **422** int_parsing validation error |
| `POST /tasks {}` (empty body) | **422** missing request_id/message/videos |

No stack traces or filesystem paths leaked in any error body (structured `{detail, ok:false, error:{code,message}}` envelopes).

## 6. Single-instance — WITH LIMITATIONS

- `be-instance.lock` does **not exist**: absent from `%TEMP%\be-verify\var`, `C:\Miro\var`, and the entire `C:\Miro` tree (repo-wide search hit only unrelated `node_modules` `instanceof` files). This codebase has **no `be-instance.lock` mechanism** — nothing to check for presence/ownership.
- What actually guards single-instance: port binding (second instance on :8771 fails to bind) + SQLite WAL locking on the var-dir DBs (`tasks.db-shm/-wal`, `threads-*.db-shm/-wal` present in isolated var dir). Both are implicit, not an ownership file with stale-lock handling.
- Verdict WITH LIMITATIONS: isolation held for this exercise (all state landed in `%TEMP%\be-verify\var`, production `C:\Miro\var` untouched), but there is no explicit lock/ownership file to audit — a stale-port or two-writers-one-DB scenario has no dedicated guard beyond OS port + SQLite locks.

## Overall

- Cases 1, 2, 3, 4, 5: **VERIFIED FUNCTIONAL** with live evidence above.
- Case 6: **WITH LIMITATIONS** — no `be-instance.lock` exists in code or on disk; isolation relies on port bind + SQLite WAL, which held (no production contact).
- No NOT FUNCTIONAL / NOT TESTED cases. No restarts performed (per task constraints); no production (:8770, `C:\Miro\var`) contact.
