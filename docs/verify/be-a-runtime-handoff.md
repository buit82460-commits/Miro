# BE-A runtime handoff (read-only evidence, no live server started)

Date: 2026-11-28. Commit `ce89be0` (worktree `be-closeout`; Item 7 edits
uncommitted — do NOT use this hash as a post-fix snapshot; re-record
`git rev-parse --short HEAD` after Main integrates).

## 1. Canonical startup command

- Launcher (multi-service): `python windows\miro.py start [--only be]`
  (`windows/miro.py:559-577`, services at `:72`, BE builder at `:270-286`).
- BE direct (what the launcher spawns, `windows/miro.py:282-284`):
  `python -m uvicorn miro.main:app --host 127.0.0.1 --port <MIRO_BE_PORT>`
  with CWD `apps/backend` and `PYTHONPATH=apps/backend/src`
  (`windows/miro.py:277,283`).
- Entry alias: `apps/backend/src/miro/app.py:1-12` re-exports the same
  canonical `miro.main:app` (`create_app` returns the same app object).
- Deps: `fastapi>=0.115`, `uvicorn[standard]>=0.30`, `pydantic>=2.9`
  (`apps/backend/pyproject.toml:10-14`); launcher refuses `start` without
  fastapi + uvicorn (`windows/miro.py:391-394`).

## 2. MIRO_* env vars actually consumed (grep over `apps/backend/src/miro` + launcher)

| var | consumed-where | default / effect |
|---|---|---|
| `MIRO_BE_DB_DIR` | `miro/main.py:104,175`, `registry.py:16,42,47,176,264`, `connections/store.py:22`, `platforms/store.py:37`, `scheduling/store.py:18`, `tasks/service.py:490`, `routers/desktop.py:49`, `app.py:21-25` | `C:\Miro\var` (production default); tests set to `$TEMP` subdir |
| `MIRO_BE_PORT` | `windows/miro.py:83` (+ `service_command`, `wait_ready`, `cmd_status`) | `8770` |
| `MIRO_BE_MIGRATE_STORES` | `miro/storage/registry.py:28` (flag), `miro/main.py:181-183` | unset = NO legacy migration (default); `=1` runs legacy→canonical migration at boot |
| `MIRO_BE_MIGRATE_FORCE` | `miro/storage/registry.py:261` | unset = conflict → fail-closed; `=1` overrides conflict guard |
| `MIRO_THREADS_BASE` | `miro/main.py:176` | `<MIRO_BE_DB_DIR>/threads/batch` |
| `MIRO_THREADS_ATTEMPTS` | `miro/main.py:177-178` | `<MIRO_BE_DB_DIR>/threads/social-attempts` |
| `MIRO_STUDIO_ROOT` | `miro/studio/handlers.py:54` | `C:/Miro/var/studio` |
| `MIRO_BRIDGE_BACKEND_KEY` | `miro/tasks/bridge_config.py:43`, `miro/browser/bridge_transport.py:77`, launcher `windows/miro.py:52,281,339` | none (empty → bridge wiring INCOMPLETE, fail-closed); launcher generates `miro-<hex>` + persists to `.miro-runtime/bridge-backend-key`, inherits into BE/bridge env |
| `MIRO_BRIDGE_BASE` | `miro/tasks/bridge_config.py:40` | `http://127.0.0.1:18767` |
| `MIRO_BRIDGE_INSTANCE` | `miro/tasks/bridge_config.py:42` | none (fallback: `.miro-runtime/bridge-trusted.json` verified entry for Profile 20) |
| `MIRO_BRIDGE_SESSION` | `miro/tasks/bridge_config.py:44` | none |
| `MIRO_BRIDGE_TOKEN` | `miro/tasks/bridge_config.py:45` | none |
| `MIRO_BRIDGE_TRUSTED` | `miro/tasks/bridge_config.py:19-22` | `<MIRO_ROOT>/.miro-runtime/bridge-trusted.json` |
| `MIRO_ROOT` | `miro/tasks/bridge_config.py:16` | `C:\Miro` |
| `MIRO_BRIDGE_PORT` | `windows/miro.py:88` (launcher only) | `18767` |
| `MIRO_FE_PORT` | `windows/miro.py:84` (launcher only) | `3100` |
| `MIRO_BROWSER_WORKER_PORT` | `windows/miro.py:85` (launcher only) | `8771` |
| `MIRO_MEDIA_WORKER_PORT` | `windows/miro.py:86` (launcher only) | `8772` |
| `MIRO_YOUTUBE_PORT` | `windows/miro.py:87` (launcher only; also injected as `MIRO_YOUTUBE_PORT` env into node service at `:331`) | `3457` |
| `MIRO_FE_ACTUAL_PORT` | `windows/miro.py:305,381` (launcher-internal actual-port record) | set by launcher when FE port busy |
| `MIRO_AGENT_DESKTOP_BIN` | `miro/desktop/backend.py:21-27` (fallback `JARVIS_AGENT_DESKTOP_BIN`, then hardcoded node-modules path) | `C:\nvm4w\nodejs\node_modules\agent-desktop\bin\agent-desktop-win32-x64.exe` |
| `MIRO_DUBTOOL_ROOT` | `miro/publishing/publisher.py:55`, `miro/studio/pipeline.py:453`, `miro/eye/threads.py:20` | `C:\dubtool` / `C:/dubtool` |
| `MIRO_ADAPTER_BASELINE` | `miro/publishing/publisher.py:334` | unset = baseline unknown; set = journal-submission baseline hint |
| `MIRO_ALLOW_UNVERIFIED_ACTOR` | `miro/publishing/publisher.py:347` | unset = contract enforced; `=1` test/fake bypass only |
| `MIRO_TTS_ENGINE` | `miro/studio/pipeline.py:422,451` | unset = default engine path |
| `MIRO_NLLB_MODEL` / `MIRO_NLLB_TOKENIZER` | `miro/studio/translate_mt.py:28-29` | `C:/Miro/models/nllb-600m-ct2` (model; tokenizer defaults to model dir) |
| `MIRO_YOUTUBE_ACCOUNTS` | `miro/adapters/youtube_api.py:19` | (accounts file/path override) |
| `MIRO_REA_VIDEO_REPO` / `MIRO_REA_VIDEO_PYTHON` | `miro/media_intel/__init__.py:37,42` | `C:\Miro\repos\rea-video` / python on PATH |
| `MIRO_LEGACY_*` | launcher doc `windows/miro.py:15` (see `docs/runtime-deps.md`) | legacy roots opt-in only |

Searches for `MIRO_ALLOW_FAKE_TAB` returned no `MIRO_*` definition in this
worktree (only a `docs/ba-ben` Q&A mention); treat as not-a-runtime-knob.

## 3. Bind / port

- Bind is hardcoded loopback: `--host 127.0.0.1` (`windows/miro.py:284`);
  BE health checks also poll `http://127.0.0.1:<port>` (`:445,:532`).
- Default BE port `8770` claim VERIFIED (`windows/miro.py:83`).
- FE default `3100` expects `NEXT_PUBLIC_API_BASE=http://127.0.0.1:8770`
  when unset (`windows/miro.py:308-310`); e2e spec defaults to the same
  (`apps/web/e2e/slice04-live.spec.ts:5`).

## 4. Health / readiness

All in `apps/backend/src/miro/routers/health.py`, mounted with no prefix
(`miro/main.py:150`); no auth on these routes (additive, per `:8`):

- `GET /health` → `{"status": "ok"}` (`health.py:20-22`; launcher polls this
  for `be` at `windows/miro.py:92,445`).
- `GET /livez` → `{"status": "alive"}`, event-loop only, no DB/disk
  (`health.py:25-27`).
- `GET /readyz` → `{"status": "ready"|"not-ready", "checks": {...}}`
  (`health.py:35-81`): fatal = `tasks_db` (tasks.db readable via
  `task_service.store`) + `threads_base` + `threads_attempts` dirs exist;
  informational (non-fatal) = `optional_deps` (ffmpeg/ffprobe/yt-dlp),
  `bridge_wiring`, `media_sweep`.
- Covered by `tests/test_bea3_standalone.py:28-43` (TestClient, isolated
  `MIRO_BE_DB_DIR`).

## 5. API base / OpenAPI

- No global prefix or versioned `/api/*` base: routers mount at root paths
  (`miro/main.py:150-162`): `/tasks` (`tasks/router.py:11`), `/threads`
  (`routers/threads.py:42`), `/publications` (`routers/publisher.py:12`),
  `/renders` (`routers/renders.py:13`), `/platforms`, `/studio`,
  `/projects`, `/desktop` (`routers/desktop.py:16`), `/schedule`,
  `/research`, `/connections`, `/library` (`routers/library.py:30`,
  currently NOT mounted in `main.py`), plus `/health /livez /readyz`.
- FastAPI defaults kept → docs at `/docs`, `/docs/oauth2-redirect`,
  schema at `/openapi.json` (verified: 94 routes on fresh import; no custom
  `openapi_url`/`docs_url` in `main.py:67-68`). FE talks to
  `NEXT_PUBLIC_API_BASE` (default `http://127.0.0.1:8770`), e.g. FE proxies
  `/api/tasks/*` → BE (`windows/miro.py:306-310`).

## 6. Candidate snapshot note

No live server was started and no port was bound (per scope). The closest
existing no-network snapshot is `tests/test_bea3_standalone.py`
(`test_health_livez_readyz`, `test_restart_reopens_db`,
`test_import_no_missing_dep`): TestClient over the real lifespan with
isolated `MIRO_BE_DB_DIR`/`MIRO_THREADS_*`/`MIRO_STUDIO_ROOT`. A future
standalone gate could assert: import-clean `miro.main` →
  `GET /health /livez /readyz` → `POST /tasks` → restart → row persists
(which is exactly what those three tests do).

## 7. MC-16 memory-vs-file contract + crash-loss bound

- Single-instance assumption: `RenderStore`/`PublicationStore` hold one
  `sqlite3` connection each (`check_same_thread=False`, WAL,
  `busy_timeout=5000`); `connections`/`platforms` stores keep the live
  dict in memory + JSON file mirror. No cross-process lock — 2 BE
  processes on one `MIRO_BE_DB_DIR` = last-writer-wins (documented
  hazard; multi-instance enforcement is MD-06, not this batch).
- fsync evidence (BE-B-002, predates this batch): `connections/store.py`
  + `platforms/store.py` `_atomic_write_json` = tmp-unique + `flush` +
  `os.fsync` + `os.replace` + unlink-on-fail; SQLite commits durable at
  `commit()` return under WAL.
- Crash-loss bound: at most the single in-flight batch (audit tail ≤1
  batch); restart replays from the persisted file/DB (`reload()` keeps
  in-memory on corrupt file rather than wiping state).

## 8. Open questions (for Main / BE owner)1. Is `/library` intentionally unmounted from `miro/main.py` (router exists,
   no `include_router` line)?
2. Should launcher `PORTS` (module-level `_env_int` at import time,
   `windows/miro.py:82-89`) re-read env per `start`, or is
   restart-launcher-on-env-change the contract?
3. `MIRO_YOUTUBE_ACCOUNTS` semantics (path? JSON?) — `youtube_api.py:19`
   only; no doc found.
4. Snapshot hash above predates the Item 7 `__init__.py` fix (uncommitted);
   re-record hash after Main integrates.
