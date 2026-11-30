# CANONICAL RECONCILIATION — Handoff (87b9bc9 + selective c535ea9 + D-01/D-02/D-03)

- Base: `87b9bc9`. Không mass-merge c535ea9. Không chạm: Library M1 (7 GET), schedule single-writer, MD-06 opt-in default-off, migration guard, localhost, honest-empty, permission gates, FE, prod.

## Reconciliation (5 items, từ c535ea9)

| # | File | Nội dung |
|---|---|---|
| R1-1 | `agent/executor.py` | UNSUPPORTED_INTENT fail-closed cho unknown tools (+10 dòng, byte-identical) |
| R1-2 | `research/acquisition.py` | `check_duration(meta.get("duration"))` sau resolve_metadata — đóng TOO_LONG bypass |
| R1-3 | `tests/test_mc18_two_process.py` | NEW — Windows two-process lock evidence (2 passed, TEMP) |
| R1-4 | `research/acquisition_guards.py` + `tests/test_acquisition_guards.py` | Module standalone unwired (activation qua `MIRO_MEDIA_GUARDS_ENFORCE=1` post-MD-04); tests adapted theo base behavior (không lấy call-site rewire + STT heuristic của A) |
| R1-5 | `tests/test_agent.py` | +4 MC-11 tests (6-tools, unsupported-intent, scope-denied, router-none) |

Excluded đúng: 8 Library mutations, DispatchLock schedule-path, STT heuristic A, stale contracts/docs.

## D-01 — FIXED (P1 runtime bug)

- Root cause: `app.state.run_task = lambda coro: asyncio.ensure_future(coro)` gọi từ sync endpoints (AnyIO worker threads, no loop) → RuntimeError → 500; coroutine never awaited.
- Fix tại boundary (`main.py`): capture server loop ở lifespan + `_schedule_task` (threadsafe handoff, tracking, failed-marker, shutdown cancel, no orphan/duplicate/silent-drop).
- Live: `POST /research/to-project` valid → **202** + task queued→run thật (needs_attention/APPROVAL_REQUIRED fail-closed); log uvicorn không traceback.

## D-02 — INVALID TEST INPUT (không defect)

- Valid body (real temp asset) → **200** prepare_publish đúng shape + idempotent replay. 500 chỉ khi `asset_path` không tồn tại (FileNotFoundError — vi phạm precondition, schema đúng nhưng thiếu file).
- Regression: `tests/test_threads_prepare_http.py` (3 passed) pin behavior.

## D-03 — FIXED (test isolation)

- Root cause: module-global app/TestClient + sqlite lifecycle chia sẻ giữa files.
- Fix: fresh-app fixture (`tmp env → purge miro.main → with TestClient`) cho `test_bee_01b_contracts.py` (cùng pattern threads_publish_http).
- Matrix: publish→contracts 56/56; đảo ngược 22/22.

## Regression & runtime

- Full suite: **613 passed, 3 skipped, 0 failed** (16.8 phút, isolated TEMP).
- OpenAPI live: **100 method-EP / 97 paths** (giữ nguyên). D-01 live 202 trên 8772/8773.
- PO runtime 8770 không đụng.

## Còn lại (Reviewer/PO)

- Reviewer kiểm chứng delta này. MD-01..MD-08 vẫn chờ PO. Conversation P0/P1 + Workflow 02 ngoài scope.
