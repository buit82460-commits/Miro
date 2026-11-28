# BE-E2 Handoff — F-RVW-03 + C3/C9 Antigravity + contract mở rộng (KHÔNG commit)

Baseline: `41f69ee` · Phạm vi BE-E2: additive-only, không sửa `apps/web`, không BFF-vs-rewrite,
không endpoint giả, không breaking, không commit/push, không đụng `docs/ba-ben/`.
Lưu ý: working tree có thay đổi song song từ agent khác (BE-B/BE-C: `storage/registry.py`,
`routers/renders.py`, `routers/publisher.py`, `miro/eye/threads.py`...) — BE-E2 KHÔNG đụng các file đó.

## 1. Patches BE-E2 (tên + nội dung)

| Patch | Files | Tính chất |
|---|---|---|
| BE-E2-01 F-RVW-03 | `contracts/tasks.json`, `threads.json`, `studio.json`, `publisher.json`, `render.json` | document-only: thêm `x-permission-errors` mỗi file (FE đọc `error.code`, không đổi status) + fix stale C10 trong `tasks.json` (events đã paginate từ BE-E) |
| BE-E2-02 contracts mới | `contracts/research.json` (6 EP), `contracts/schedule.json` (3 EP) | additive, từ source thật |
| BE-E2-03 registry test | `apps/backend/tests/test_bee_01b_contracts.py` | parametrize +2 files, +1 test F-RVW-03 probe 409/APPROVAL_NOT_FOUND |
| BE-E2-04 handoff | `docs/verify/be-antigravity-handoff.md` (mới) | C3/C9 chốt + cross-cutting per-op |

## 2. Test results

- `test_bee_01b_contracts.py`: **14 passed** (11 cũ + F-RVW-03 probe + 2 registry files mới).
- Regression (reviewer subset + contracts): **64 passed, 3 skipped** —
  contracts + tasks + publisher_threads + threads_flow + publisher_realdata +
  threads_publish_http + research + connections + slice04_runtime_ui.
- Môi trường: `MIRO_BE_DB_DIR=%TEMP%\miro-bee2\var(2)` cách ly; production `C:\Miro\var` không đụng.
- Probe live: 92 routes (88 EP + docs/redoc/openapi/oauth2-redirect); approve-unknown → 404 envelope đúng;
  revoke-no-approval → 409 `APPROVAL_NOT_FOUND` (F-RVW-03 giữ legacy status, code đọc được).

## 3. Handoff ref

- Antigravity: `docs/verify/be-antigravity-handoff.md` (§1 C3 enum, §2 C9 base-url duy nhất
  `http://127.0.0.1:8770` + browser chỉ `/api/*`, §3 zero-auth, §4 WRITE-disabled dry-run,
  §5 SPLIT truth 2 chiều, §6 events pagination, §7 run-message 200-fail shape, §8 revision/idempotency
  per domain, §9 readiness).
- C4–C6/C11–C13: **chưa từng được định nghĩa** ở bất kỳ tài liệu nào — audit `backend-phase01-audit.md:67`
  chỉ liệt kê IDs, BE-B §5 (được trỏ tới) chỉ chứa P1 SQLite/persist/permission/day-plan, không chứa C-IDs;
  grep toàn `docs/verify` xác nhận không có định nghĩa. Xử lý BE-E2: (a) GREEN additive —
  9 EP mới contract-hóa (research 6 + schedule 3), registry test đọc live routes giữ nguyên tắc
  không snapshot chết; (b) còn lại ghi handoff — xem §4.

## 4. EP chưa contract-hóa (chuyển Antigravity/BE tiếp theo)

| Nhóm | EP | Trạng thái BE | FE cần biết |
|---|---|---|---|
| health | `GET /health` | live, `{status}` đơn giản | readiness probe, không contract riêng |
| platforms | 6 EP (`GET/POST /platforms`, history, rollback, clone, PATCH capabilities) | live; `_persist` nuốt OSError (P1) | rollback/clone versioned, không cần màn hình riêng |
| projects | 5 EP (compat `/editor`: get/approve/operations/renders/subtitles) | live, `project id == studio video_id` | compat layer của studio, revision như studio |
| desktop | 3 EP (init/act/transfer, Notepad pilot) | live, fail-closed 503 CLI_UNAVAILABLE / 409 STALE_EPOCH | chỉ Notepad pilot, không capability chung |
| connections | 10 EP (accounts CRUD/verify/pause/reconnect/revoke/default + mock) | live, guard 404/400 | verify-tab mock chỉ cho test, không production |
| agent | 0 EP (router rỗng) | không mount | không gọi |

## 5. Không commit

Mọi thay đổi BE-E2 nằm ở working tree, chờ reviewer/User gộp chung với BE-B/BE-C khi đủ điều kiện.
BE-E2 không tự `git add/commit/push`.
