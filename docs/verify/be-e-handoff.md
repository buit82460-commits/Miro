# BE-E Handoff — Wave 00+01 (delta audit 88 EP + GREEN patches)

Baseline: `5767dc5` · Phạm vi: read-only audit + additive patches, KHÔNG commit/push.
Quy tắc tuân thủ: không sửa `apps/web`, không BFF-vs-rewrite, không endpoint giả, không breaking contract, không commit.

## 1. Delta audit tại HEAD (đếm trực tiếp từ `miro.main:app`)

- **88 EP thật** (92 routes trừ `/docs`, `/redoc`, `/openapi.json`, `oauth2-redirect`):
  health 1 · tasks 14 · renders 2 · publications 2 · threads 5 · platforms 6 ·
  studio 31 · projects 5 · desktop 3 · schedule 3 · research 6 · connections 10 · agent 0.
- Khớp số audit `5767dc5` (§1: "88 endpoints"). Không phát hiện EP mới/mất so với baseline.
- **C1 xác minh ĐÓNG (fail-closed trung thực):** `GET /library` → 404, `GET /history` → 404
  (probe TestClient tại HEAD). FE `apps/web/src/app/api/library/route.ts` đã fail-closed đúng
  (forward 404 → empty/error state, không fixture). Không có EP giả nào được tạo — giữ nguyên 404.
- **C8 error envelope:** đã thống nhất ADDITIVE (xem §2). Legacy `detail` giữ byte-identical;
  thêm `{"ok": false, "error": {"code", "message"}}` trên mọi HTTPException (handler trong
  `main.py`), `TaskConflictError` shape A (tasks `_err`), và research 503 fallback.
  Riêng run-message fail giữ nguyên `{ok:false, error:"CODE-string"}` để không vỡ FE cũ.

## 2. Mismatches C1–C13 — trạng thái sau Wave 00+01

| ID | Nội dung (từ audit §5 + contract docs) | Trạng thái | Evidence / Patch |
|---|---|---|---|
| C1 | 404 ma (`/library`, `/history`) | ĐÓNG — giữ 404, không tạo EP giả | probe 404 + test `test_c1_library_history_stay_404` |
| C2 | `remote_id` thiếu trong publish response | ĐÓNG (additive) | BE-E-002: `PublishResponse.remote_id: str\|None = None` + contract test |
| C3 | channel enum sai (contract ghi youtube/tiktok/fb/ig, BE nhận string tự do) | MỞ — ghi nhận trong `contracts/threads.json` (không ép enum để tránh break FE đang gửi `"threads"`) | Antigravity quyết định enum ở BFF/rewrite |
| C4–C6 | (chi tiết trong BE-B §5, không thuộc surface Wave 00/01) | MỞ — chuyển Antigravity | — |
| C7 | run-message body dict, không Pydantic | ĐÓNG — tài liệu hoá đúng source | `contracts/tasks.json` `RunMessageBody` (required message+tab_id, TAB_INVALID 400) |
| C8 | error envelope 3 dạng | ĐÓNG (additive) | BE-E-001: `miro/http_errors.py` + 2 exception handler + tasks `_err` + registry test |
| C9 | base-url không nhất quán (BFF rewrite `/api/*` vs BE trực tiếp) | MỞ — thuộc FE/BFF, BE không đổi | Antigravity quyết định 1 base-url duy nhất |
| C10 | events không paginate | ĐÓNG (additive) | BE-E-003: `GET /tasks/{id}/events?limit=200&after=0` (default full list như cũ) |
| C11–C13 | (chi tiết trong BE-B §5) | MỞ — chuyển Antigravity | — |

## 3. GREEN patches (BE-E-xxx, chưa commit)

- **BE-E-001 — unified error envelope (additive):**
  `apps/backend/src/miro/http_errors.py` (mới) + 2 `@app.exception_handler` trong `main.py`
  + `tasks/router.py::_err` + `research/router.py` 503 fallback.
- **BE-E-002 — `remote_id` trong `PublishResponse`** (`routers/publisher.py`): `None` cho tới
  khi reconcile có content thật. Không đổi semantics idempotency `(publication_id, attempt_id)`.
- **BE-E-003 — events pagination additive** (`tasks/router.py`): `?limit=&after=` (sequence-exclusive);
  không param → full list như cũ.
- **Contracts mới (từ source thật, không fixture):** `contracts/threads.json` (5 EP),
  `contracts/tasks.json` (14 EP), `contracts/studio.json` (31 EP).
  `contracts/render.json`, `publisher.json` hiện có giữ nguyên (khớp code; `remote_id` đã có
  trong contract publisher từ trước — code nay đã theo kịp).
- **Contract tests:** `apps/backend/tests/test_bee_01b_contracts.py` — 11 tests
  (envelope ×2, C1 404, run-message shape, registry sync ×5 files, C2 remote_id, C10 pagination).

## 4. Evidence — kết quả kiểm thử

- `test_bee_01b_contracts.py`: **11 passed**.
- Regression: threads publish/flow + publisher realdata/threads + tasks/tasks_p0/tasks_m3/tasks_t5
  (40 passed, 3 skipped) · research + connections + slice04_runtime_ui (13 passed).
- Probe TestClient tại HEAD: `/library` 404, `/history` 404, unknown task 404 envelope
  `{detail:{code:TASK_NOT_FOUND…}, ok:false, error:{…}}`, unknown publication 404 envelope,
  `/openapi.json` 85 paths.
- Dữ liệu probe trong `var/*.db` đã dọn sạch (tasks `bee01b-*`, publications `bee01b`).
- OpenAPI export ra file tạm để đếm paths đã xoá, **không** commit OpenAPI snapshot
  (sync = registry test đọc live routes mỗi lần chạy, không snapshot chết).

## 5. Integration handoff cho Antigravity (Frontend mới)

Per-operation method/path/schema/validation/error/permission/revision/idempotency/readiness:
xem trực tiếp `contracts/{threads,tasks,studio,publisher,render,library,research,schedule,platforms,projects,desktop,connections}.json`
(MC-13: 12 files cover 100/100 EP — mỗi op có method, path, body schema, responses, idempotency rule). Tóm tắt cross-cutting:

- **Base URL:** BE `http://127.0.0.1:8770` (xem `apps/web/src/lib/be-proxy.ts`); BFF rewrite
  `/api/*` → BE. C9 mở: Antigravity chốt 1 base-url duy nhất.
- **Auth:** zero-auth inbound (P0 vận hành đã đăng ký) — chỉ chạy localhost; mọi expose LAN/internet
  phải thêm authN trước. Không có header auth nào trên 100 EP.
- **Validation:** tasks submit + research + renders/publisher/threads-approve = Pydantic strict
  (422); run-message = dict + check tay (400 TAB_INVALID/BAD_MESSAGE, 200 fail-closed kèm task_id);
  studio/projects = `_err()` mapping (400/404/409/422); schedule day-plan 404 khi chưa ensure.
- **Error:** đọc `error.code` / `error.message` (mới, thống nhất); `detail` legacy giữ nguyên.
  Run-message fail là 200 `{ok:false, error:STRING, task_id}` — luôn có `task_id` để poll.
- **Permission:** tasks approve/revoke + threads approve = RAM-only, mất sau restart;
  threads publish đòi `allow_post=true` KÈM approval còn hiệu lực (bound fingerprint + revision),
  mặc định dry-run. WRITE production qua Gateway hiện DISABLED (fail-closed AUTH_REQUIRED).
- **Revision:** studio/projects mọi mutation mang `expected_revision` (lệch → 409/422);
  threads publish mang `revision`; tasks approve mang `revision`.
- **Idempotency:** renders = `request_id`; publications/threads-publish = `(publication_id, attempt_id)`;
  run-message KHÔNG lũy đẳng (mỗi call 1 task `msg-<uuid>`) — FE chống double-submit phía client;
  studio = pipeline cache/idempotency.json (BE sở hữu, FE gửi `request_id` duy nhất mỗi lần bấm).
- **Readiness:** 88/88 EP mounted, contract tests 11/11 trong CI. Blockers mở: WRITE-disabled
  (P0), Render/PublicationStore SPLIT (P0), zero-auth (P0 vận hành), channel enum C3,
  base-url C9 — Antigravity KHÔNG được quảng cáo Post production cho tới khi P0 WRITE được
  wire/document chính thức.

## 6. Files thay đổi (working tree, KHÔNG commit)

- M `apps/backend/src/miro/main.py` (envelope handlers + imports)
- M `apps/backend/src/miro/tasks/router.py` (`_err` envelope + events pagination)
- M `apps/backend/src/miro/routers/publisher.py` (`remote_id`)
- M `apps/backend/src/miro/research/router.py` (503 envelope)
- A `apps/backend/src/miro/http_errors.py`
- A `apps/backend/tests/test_bee_01b_contracts.py`
- A `contracts/threads.json`, `contracts/tasks.json`, `contracts/studio.json`
