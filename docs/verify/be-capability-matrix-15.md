# Capability Development Matrix — 15 Groups (Wave 03 closeout)

> MC-13 recount (live-boot isolated TEMP 2026-11-28, fresh import `miro.main:app`):
> **104 route entries = 100 EP + 4 docs** (`/openapi.json`, `/docs`,
> `/docs/oauth2-redirect`, `/redoc`) — thay the moi con so cu (88/93 EP, studio
> 31/34, health 1/3) o bat cu doc nao con giu.
> Phuong phap: dem `app.routes` truc tiep (method,path), loai HEAD/OPTIONS +
> 4 docs; registry test `test_bee_01b_contracts.py` verify moi contract op
> co tren live routes (khong snapshot chet).

## Deep dive (5 nhóm chỉ định)

### Library (LIB-01) — COMPLETED (wired, không HTTP router riêng)
- `library/service.py` (263L) + `library/store.py` + `library/models.py`;
  wire `main.py:168-199` → `app.state.threads_services`; dùng bởi
  `threads/flow.py:120-181` (`prepare_publish` import/link, `history_for` trace).
- Ops (service-level): `import_asset` (sha256 dedupe), tag/untag, collections,
  mark_missing/relink/relink_scan, archive/delete_safety, link_usage/link_publication,
  trace_asset/render/post, `auto_tag_from_analysis` (mi:*). Không `GET /library`
  (BE-E C1: intentional 404, FE fallback history — honest-empty, không fake).
- Tests: threads/library suites trong batch 58-pass (`be-b2`) + 104-pass (`fullbatch`).

### Studio (STU-01..04) — COMPLETED WITH CONDITIONS
- `routers/studio.py:167-521`: **34 routes** (MC-13 live-boot; goi du `preview/frame`,
  `timeline/open`, `pipeline/unblock` + `preview/live`).
  `handlers.py` `_run_idempotent`; `pipeline.py` 8-step ffmpeg; timeline/captions/
  audiofx/separate/tracking/canvas/translate_mt.
- PARTIAL: separate/STT/translate degrade khi thiếu model (`MODEL_MISSING`);
  cancel cooperative; contamination lock manual-clear. Không fake success.
- Tests: `test_studio_edit_full + idempotency + real_pipeline` 31 passed (`be-d2b`);
  studio+media+agent 52 passed 2 skipped (`be-d`).

### Research (RES-01) — COMPLETED as orchestration / HONEST-EMPTY default
- `research/router.py:26-63` 6 EP `POST /research/{search,read,channel,video,compare,to-project}`;
  `service.py:26-109`; providers interface + `media_provider.py` (real) + `multimodal.py`.
- `to-project` → `task_service.submit` hoặc 503. Default `NullProvider` trả `[]`/
  empty/metadata_only (Placeholder có label); real path cần opt-in `main.py:143-146`
  (rea-video venv/yt-dlp/network).
- Tests: `test_research.py` trong batch 58-pass; `test_research_media_provider.py`
  trong batch 35-pass; agent+research+media-provider 11 passed (`be-d3`).

### Agent Intelligence (AGT-01/02) — PARTIAL / keyword-prototype (có label)
- `agent/registry.py:46-97` (6 tools), `agent/router.py:32-70` (regex VI →
  capability → tool đầu), `agent/executor.py` (honest stub note, BE-D3).
- **0 HTTP endpoint** (không decorator → chỉ tiêu thụ qua `POST /tasks/run-message`).
  Executor/remote = MOCK/honest-stub, label `keyword-prototype` (audit P2-14).
- Tests: `test_agent.py` trong batch 52-pass (`be-d`) + 34-pass (`be-a2`).

### Project Context / Projects-compat (PROJ-01..05) — COMPLETED WITH CONDITIONS
- `routers/projects.py:98-179` 5 EP: `GET /{id}`, `POST /{id}/operations`
  (chỉ `update_subtitle`/`move_clip`, còn lại 422), `PUT /{id}/subtitles/{clip}`,
  `POST /{id}/renders` (preview/final), `POST /{id}/approve` (cần output).
- Compat mỏng trên StudioHandlers (`project id == studio video_id`, clips từ
  segments `seg-{id}`); revision guard 409.
- Tests: qua studio/project suites + aggregate 104-pass; FE `/editor` qua BFF
  `app/api/projects/[id]/*`.

## 10 nhóm còn lại

| Group | Status + evidence |
|---|---|
| Tasks lifecycle (TSK-01) | COMPLETED — `tasks/router.py:27-324` 14 EP; fingerprint idempotent + 5-step run; `test_tasks + test_tasks_m3` 14–22 passed |
| Tasks-NL run-message | COMPLETED WITH CONDITIONS — `POST /tasks/run-message` 200-fail `{ok:false,error:STRING,task_id}`; bridge/gateway READ wired, WRITE fail-closed |
| Threads M2 | COMPLETED (dry-run default) — `routers/threads.py:106-195` 5 EP; guard/claim/journal wired; post thật cần approval+tab (P0 WRITE-disabled mở) |
| Publishing + Renders | COMPLETED WITH HOLD — idempotent routers; **HOLD P0 SPLIT** (singleton vs threads-DBs truth split 2 vs 225 rows; unify BE-B-001 drafted, chưa apply) |
| Platforms registry (PLT-01) | COMPLETED (metadata) — `routers/platforms.py:42-80` 6 EP; 8 platforms × 6 caps; versioned + history ≤20; FE settings wired |
| Schedule (SCH-01) | COMPLETED WITH HOLD — 3 EP (ensure/day-plan/status); persist atomic; **HOLD P1** dual-writer no cross-process lock (RCA Item 7) |
| Connections (CON-01) | PARTIAL — 10 EP; credential ref-only; verify thật + `/mock/verify-tab` test-only; HOLD P1 `_persist` nuốt OSError |
| Browser/Gateway (BRW-01..03) | COMPLETED (fail-closed) — READ/WRITE gate, `write_task_context=None` → prod WRITE `AUTH_REQUIRED`; eye collectors `eye/threads.py` + `eye/freelance.py` |
| Media_intel (MED-01..04) | COMPLETED WITH BLOCKS — sole adapter; ffmpeg-native + rea-video wired; STT `MODEL_MISSING` BLOCKED; VLM DENIED default; guard tests pass |
| Desktop (DSK-01) | COMPLETED / INTERNAL_ONLY — 3 EP epoch-gated Notepad pilot; ORPHAN (no FE consumer); `test_desktop_m3` 3 passed; NOT_READY_FOR_FE |
