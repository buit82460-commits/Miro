# Backend Runtime Handoff — Antigravity Integration (code facts, 2026-11-28)

> Backend Reviewer xác nhận bind `127.0.0.1:8770`. FE báo `localhost:8000 DOWN`
> là sai port —/backend KHÔNG BAO GIỜ chạy 8000. Candidate: nhánh `be-closeout`
> (nền `cc61bba` + batch), chờ Independent Re-review — consumer dùng contracts
> đã commit; KHÔNG dùng doc uncommitted làm evidence.

## 1. Canonical startup

- Launcher: `windows/miro.py` → `python -m uvicorn miro.main:app
  --host 127.0.0.1 --port 8770` (CWD `apps/backend`, `PYTHONPATH=src`).
- Entrypoint: `miro.main:app` (`apps/backend/src/miro/main.py:1`).
- KHÔNG uvicorn.run/0.0.0.0 trong `miro/` (grep 0 hit — Reviewer verify).

## 2. Env vars (grep-verified, có consumer thật)

| Var | Consumer | Default |
|---|---|---|
| `MIRO_BE_DB_DIR` | main/state/stores/schedule/desktop | `C:\Miro\var` (test: TEMP scratch) |
| `MIRO_THREADS_BASE` / `MIRO_THREADS_ATTEMPTS` | main.py:178-179 | `<var>/threads/batch`, `social-attempts` |
| `MIRO_BE_MIGRATE_STORES=1` | registry.py:26-28 (explicit only; default KHÔNG migrate) | unset |
| `MIRO_BE_MIGRATE_FORCE=1` | registry.py:313 (bypass conflict gate) | unset |
| `MIRO_STUDIO_ROOT` | handlers.py:54 | `C:/Miro/var/studio` |
| `MIRO_REA_VIDEO_REPO` / `MIRO_REA_VIDEO_PYTHON` | media_intel:33-42 | `C:\Miro\repos\rea-video` |
| `MIRO_DUBTOOL_ROOT` | publisher.py:55, eye/threads.py:20 | `C:\dubtool` / `C:/dubtool` |
| `MIRO_BRIDGE_*` (BASE/INSTANCE/BACKEND_KEY/SESSION/TOKEN/TRUSTED) | bridge_config.py | trusted file fallback |
| `MIRO_TTS_ENGINE` | pipeline.py:423,452 | edge-tts default |
| `MIRO_NLLB_MODEL` / `MIRO_NLLB_TOKENIZER` | translate_mt.py:28-29 | default path |
| `MIRO_YOUTUBE_ACCOUNTS` | adapters/youtube_api.py:19 | — |
| `MIRO_ADAPTER_BASELINE` / `MIRO_ALLOW_UNVERIFIED_ACTOR=1` | publisher.py:334,347 (test/fake only) | unset |
| `MIRO_ROOT` | bridge_config.py:16 | `C:\Miro` |
| `MIRO_AGENT_DESKTOP_BIN` | desktop/backend.py:22 | — |

KHÔNG tồn tại: `MIRO_STT_MODEL_DIR` (proposal chưa implement; cache thật là
`REA_VIDEO_MODELS` cho stems).

## 3. Bind / base / endpoints

- Bind: `127.0.0.1:8770` (localhost-only, zero-auth). API base (server-side):
  `http://127.0.0.1:8770`; browser qua BFF `/api/*` (C9).
- Health: `GET /health` → `{status}`; liveness `GET /livez`; readiness
  `GET /readyz` (checks: tasks_db, threads_base/attempts, optional_deps
  ffmpeg/ffprobe/yt-dlp non-fatal, bridge_wiring, media_sweep + `migration`
  additive non-fatal khi canonical trống + legacy còn records).
- OpenAPI: `/openapi.json`, docs `/docs`, `/redoc` (FastAPI default; MC-13 live-boot
  2026-11-28 isolated TEMP: **104 route entries = 100 EP + 4 docs**
  (`/openapi.json`, `/docs`, `/docs/oauth2-redirect`, `/redoc`) — verify = registry
  test doc live routes moi lan chay, khong snapshot chet).
- Không `/api` versioning — routers mount ở root (`main.py:150-162` + library).

## 4. FE config bắt buộc (BFF)

- C3: channel enum gate ở BFF (BE nhận free-form string).
- C9: browser gọi `/api/*` → forward `127.0.0.1:8770`.
- `request_id` pattern `^[A-Za-z0-9_-]{1,80}$` mọi mutation studio/tasks
  (F-RVW-02: id lạ → 422 sớm).
- Đọc `error.code`/`error.message`, KHÔNG suy từ status (F-RVW-03;
  run-message 200-fail `{ok:false, error:STRING, task_id}` giữ nguyên).
- `dry_run=true` → UI badge DRAFT (WRITE-disabled).

## 5. Compatibility limitations (đang hiệu lực)

- WRITE production disabled (gateway fail-closed `AUTH_REQUIRED`); live publish,
  VLM/paid: DENIED không approval.
- SPLIT stores: migration cần AMBER-2; khi `migration_required=true` routers
  renders/publications trả **409 MIGRATION_REQUIRED** (explicit, không 404 lầm).
- Single-instance only (F-RVW-10 multi-process OPEN); expose LAN cần authN mới.
- STT `MODEL_MISSING` BLOCKED; yt-dlp acquisition gated (policy H4, fb/ig OFF).
- Library: 7 GET read-only; mutations NOT activated (zero authZ — `x-mutations-disabled`).
