# BE→FE Contract Handoff — Slice BE-A/B/C/D (successor of bf930d2)

> BE candidate: commit sau (se update exact HEAD sau full suite). Base: `bf930d2`. Runtime verify: isolated 8774 (TEMP dirs).

## A. Task lifecycle (G-RESTART-01 fixed)

- `POST /tasks` 202 `{id,status,...}` — giu nguyen.
- `POST /tasks/{id}/stop` 200 -> `stop_requested`; `POST .../wait-stop` `{grace_seconds}` -> `stopped` + `worker_stopped:true`.
- `POST /tasks/{id}/restart` 200:
  - STOPPED sach + chu cu chet -> `{status:"queued", retry_count+1, error:null}` + auto-schedule run that.
  - Chu cu con song -> `{status:"needs_attention", error:{code:"OWNERSHIP_UNKNOWN"}}`.
  - Pending mutation la -> `REMOTE_RESULT_UNKNOWN`.
  - Het budget (3) -> `NEEDS_ATTENTION` + `RESTART_BUDGET_EXHAUSTED`.
  - COMPLETED/AWAITING_REVIEW -> giu nguyen (200).
- `POST /tasks/{id}/resume` 200 -> `{status:"queued"}` + auto-schedule; sai trang thai -> 409 `TASK_NOT_RESUMABLE`; chu song -> 409 `OWNERSHIP_UNKNOWN`; timeline doi -> 409 `CHECKPOINT_STALE`.
- FE requirement: sau restart/resume **doc lai GET detail**, khong hien "run moi" khi status van stopped/needs_attention; hien dung error code + retry_count.

## B. HTTP errors (BE-B)

- `POST /threads/prepare` asset_path khong ton tai -> **422** `{detail, ok:false, error}` (khong con 500).
- `POST /research/to-project` trung request_id + noi dung khac -> **409** envelope; schedule failure khong keo 500.
- `GET /threads/history` id la -> **200** honest-empty `{assets:[],renders:[],posts:[],queue:[],journals:[]}` (xac nhan khong 500 tren candidate).
- FE requirement: map 422 invalid-input vs 409 conflict vs 200-empty dung nghia; bo workaround "500 = thu lai".

## C. Actor & publish (G-ACTOR-01)

- `POST /threads/publish` dry-run default (`allow_post:false`) -> 201 `{status:"queued", replayed, worker:{...dry_run:true}, posted_fake:[]}`.
- Verify actor normalize 2 ve (strip `@`, case-insensitive): owner `kemkhongta`/`@kemkhongta`/`@KEMKHONGTA` deu match.
- `POST /threads/reconcile` read-only -> 200 `{reconciled:false,...}` khi chua co journal.
- FE requirement: hien actor + dry-run badge; khong bao ACTOR_MISMATCH khi chi lech `@`/case.

## D. Studio (MỚI + existing)

- `POST /studio/project` **201** `{video_id:"project-*", title, revision:1, idempotent_replay}` — tao project trong tu empty state (thay the dead probe `/api/studio/project/...`).
- `GET /studio/project/{id}` 200 `{video_id, segments[], revision}`; xa la 404 envelope.
- `POST /studio/timeline/op` `{video_id, request_id, op:{type,...}, expected_revision?}` — 14 ops: add_track/update_track/delete_track, add_clip/update_clip/delete_clip/split_clip/move_clip/duplicate_clip/replace_clip, copy/paste, crossfade, batch. Sai type -> 422 (khong 500).
- `POST /studio/timeline/undo|redo` 200; het lich su -> 422 (khong 500).
- `POST /studio/preview/live` 200 `{output: <file mp4 that>}`; `POST /studio/export/plan` 200 plan.
- `POST /studio/pipeline/unblock` 200 mo khoa contamination sau kiem tra.
- FE requirement: flow moi la Create Project -> timeline ops -> preview -> export; hien revision guard 409/422; khong fake sha256/render hash.

## Readiness / permission (giu nguyen)

- STT: MODEL_MISSING khi thieu model (khong fake transcript). VLM: DENIED. Live publish: can approval + tab (dry-run default). Library: 7 GET read-only. MD-01..08: chua mo.

## Tests

`test_be_slice_abc.py` (7) · `test_be_slice_c.py` (5) · `test_be_slice_d.py` (4) · `test_threads_prepare_http.py` (3, 1 updated 500->422) · existing suites.
