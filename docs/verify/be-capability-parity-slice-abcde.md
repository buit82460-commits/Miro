# BE Capability Parity Matrix (baseline bf930d2 + slice BE-A/B/C/D)

> Source of truth code: `apps/backend/src/miro/`. Contracts: `contracts/*.json`. OpenAPI live: 101 EP / 98 paths.

## Quy uoc trang thai

- BE_COMPLETE: BE impl + contract + tests + runtime evidence xong.
- FE handoff: contract du de FE tich hop (FE state do FE cap nhat).
- PRODUCT_ACCEPTED: chi khi FE + integrated runtime + Reviewer nghiem thu.

## Slice BE-A — Task lifecycle

| Cap ID | BE impl | Contract | Tests | Runtime | FE handoff |
|---|---|---|---|---|---|
| TSK-RESTART-01 | `tasks/service.py::restart` (STOPPED sach -> QUEUED + retry + reschedule) | `POST /tasks/{id}/restart` 200 `{status,error,retry_count}`; terminal COMPLETED/AWAITING_REVIEW giu nguyen; budget het -> NEEDS_ATTENTION/RESTART_BUDGET_EXHAUSTED | `test_be_slice_abc.py` + `test_tasks*.py` | 8774 live: stop->wait-stop->restart queued->run that | FE: sau restart doc lai state (queued/running), khong bao "run moi" khi van stopped; hien retry_count + error code |
| TSK-RESUME-02 | `resume()` + router auto-schedule khi ve QUEUED | `POST /tasks/{id}/resume` | `test_be_slice_abc.py` | verified | FE: hien TASK_NOT_RESUMABLE / OWNERSHIP_UNKNOWN / CHECKPOINT_STALE / REMOTE_RESULT_UNKNOWN dung nghia |
| TSK-STOP-03 (giữ) | two-phase stop + wait-stop watchdog | `POST .../stop`, `POST .../wait-stop` | existing | verified L4 | FE: dung wait-stop thay vi poll GET |

## Slice BE-B — HTTP & contract

| Cap ID | Thay doi | Contract truoc/sau | Tests |
|---|---|---|---|
| THR-PREPARE-422 | `routers/threads.py::prepare` map FileNotFoundError -> 422 | truoc: 500; sau: **422** `{detail, ok:false, error}` | `test_threads_prepare_http.py` (422) + `test_be_slice_abc.py` |
| RES-TOPROJ-409 | `research/router.py::research_to_project` map submit conflict -> 409; schedule failure khong keo 500 | truoc: 500 khi trung request_id; sau: **409** envelope; schedule guarded | `test_be_slice_abc.py::test_to_project_duplicate_request_id_409` |

## Slice BE-C — Browser & identity

| Cap ID | BE impl | Contract | Tests | Runtime |
|---|---|---|---|---|
| THR-ACTOR-01 | `_FakePage.verify_actor` + test fake normalize 2 ve (strip @, lower) theo production | `POST /threads/publish` dry-run 201, `posted_fake:[]` | `test_be_slice_c.py` (3 owner dang: plain/@/UPPER) | 8774: dry-run queued, replay idempotent, reconcile read-only |
| THR-HIST-200 | `history_for` honest-empty (da dung tu bf930d2, khong sua) | `GET /threads/history` id la -> **200** `{assets:[],queue:[],journals:[]}` | `test_be_slice_c.py` | verified — G-HIST-500 cua FE bao cao tu baseline cu, khong tai hien |

## Slice BE-D — Studio & project lifecycle

| Cap ID | BE impl | Contract (MỚI/CU) | Tests | Runtime |
|---|---|---|---|---|
| STU-CREATE-01 (MỚI) | `handlers.create_empty_project` + `POST /studio/project` 201 (video_id `project-*`, persist that, idempotent request_id) | `contracts/studio.json` 35 ops (them 1) | `test_be_slice_d.py` (4) | 8774: create->reload->timeline op that; replay idempotent |
| STU-TIMELINE-02 | `timeline_op` 14 ops + undo/redo (co san, khong sua) | `POST /studio/timeline/op|undo|redo` | `test_be_slice_d.py` + existing studio suites | 8774: add_track + undo/redo that |
| STU-PREVIEW-03 | `preview/live` render file that (co san) | `POST /studio/preview/live` 200 `{output}` | existing | 8774: file mp4 120KB that |
| STU-EXPORT-04 | `export/plan` (co san) | `POST /studio/export/plan` 200 plan | existing | 8774 verified |
| STU-GUARD-05 | revision guard 409/422, contamination lock + unblock (giu nguyen) | envelope | existing | verified |

## Khong doi (protected)

Library 7 GET · schedule single-writer · MD-06 opt-in off · migration guard · localhost · honest-empty · permission gates · STT MODEL_MISSING · VLM DENIED · no live publish.

## D-04 — Publisher test isolation (phat hien trong slice BE-E)

- 6 failures co san tu baseline (`test_publisher_threads.py` 5 + `test_publisher_realdata.py` 1): scheduler gate trong `run_batch` doc day-plan tu production `C:\Miro\var` (fallback env) -> defer toan bo test intents (`NO_SLOT`).
- Fix test-side (khong dung production code): `make_pub`/`_make_pub` truyen `var_dir=tmp` (dung co che `var_dir` da co tu MC-12).
- Ket qua: 21 passed, 3 skipped (skip = thieu data A mount, dung thiet ke).

## Blocked (cho PO, khong tu mo)

G-CONV-01 (Conversation API) · G-KNOW-01 · G-PROJ-01 (campaign project) · MD-01..08 · F-RVW-10 · live WRITE/egress/paid.
