# BE-E3 Handoff — Wave 03: Action mapping + readiness matrix + OpenAPI sync (KHÔNG commit)

Baseline: `ae9d70c` (ledger Wave 02) · Phạm vi BE-E3: additive-only, không sửa
`apps/web`, không BFF-vs-rewrite, không endpoint giả, không breaking, không commit/push,
không đụng `docs/ba-ben/`. Working tree có thay đổi song song từ agent khác
(`apps/web/*` modified, `storage/registry.py` modified, `repos/*`, `prototype/`,
`docs/ba-ben/*` untracked) — BE-E3 KHÔNG đụng các file đó.

## 1. Patches BE-E3 (tên + nội dung)

| Patch | Files | Tính chất |
|---|---|---|
| BE-E3-01 action mapping | `docs/verify/be-antigravity-handoff.md` (§9 mới: 6 bảng domain) | document-only: FE action → method+path → req/res → permission/approval/revision/idempotency → readiness GO/CONDITIONAL/BLOCKED → evidence |
| BE-E3-02 readiness matrix | `docs/verify/be-antigravity-handoff.md` (§10 mới: 11 dòng domain) | document-only: 88 EP grouped theo domain, số liệu khớp đếm live routes |
| BE-E3-03 header fix | `docs/verify/be-antigravity-handoff.md` (§11 = §9 cũ bọc lại) | document-only: giữ bản tóm tắt BE-E2, tránh trùng số hiệu mục |
| BE-E3-04 handoff | `docs/verify/be-e3-handoff.md` (mới, file này) | document-only |

Không có patch code BE nào (không cần fix GREEN: quét health/platforms/projects/
desktop/schedule/connections/agent — signatures khớp mapping, không mismatch mới).

## 2. Test results

- `test_bee_01b_contracts.py`: **14 passed** (nguyên BE-E2, không đụng).
- Regression (reviewer subset + contracts): **64 passed, 3 skipped** —
  contracts + tasks + publisher_threads + threads_flow + publisher_realdata +
  threads_publish_http + research + connections + slice04_runtime_ui.
- Môi trường: `MIRO_BE_DB_DIR=%TEMP%\miro-bee3-var` cách ly; production `C:\Miro\var` không đụng.
- Đếm live (Wave 03, SUPERSEDED — recount MC-13 2026-11-28: **104 routes =
  100 EP + 4 docs**, chi tiết `be-antigravity-handoff.md` §10): **92 routes = 88 EP + 4 docs** (`/docs`, `/docs/oauth2-redirect`,
  `/openapi.json`, `/redoc`); `agent` router rỗng không mount.
- OpenAPI sync: `/openapi.json` phản ánh đủ 85 API paths; chênh duy nhất là
  normalize `{account_id}` vs `{account_id:path}` (6 connections EP) + 4 docs routes
  không nằm trong `paths` — **không snapshot chết**, live-generated từ FastAPI.

## 3. Readiness matrix ref (chi tiết: be-antigravity-handoff.md §10)

| Domain | EP | Readiness | Blockers mở |
|---|---|---|---|
| tasks | 14 | GO | run-message 200-fail: branch theo `error` string |
| threads | 5 | GO dry-run / BLOCKED prod-post | WRITE-disabled |
| studio | 31 | CONDITIONAL (F-RVW-02 sanitize `request_id`) / BLOCKED media-egress | H1/H2/H4 chờ user (PART L.2) |
| renders/publications | 4 | GO read / BLOCKED prod-post | SPLIT unify chờ BE-B-001 AMBER-2 |
| connections | 10 | GO / BLOCKED mock-tab prod | mock verify-tab test-only |
| platforms | 6 | GO | `_persist` nuốt OSError (P1) |
| projects compat | 5 | CONDITIONAL (F-RVW-02) | `id == studio video_id` |
| research | 6 | GO | — |
| schedule | 3 | GO | single-writer P1 last-writer-wins |
| desktop | 3 | CONDITIONAL pilot-only | Notepad pilot; 503/409 fail-closed |
| health | 1 | GO | — |
| **Tổng** | **88** | **GO-read 49 · CONDITIONAL-write 39 · BLOCKED-prod 5** | action-level, 1 EP có thể đa nhãn |

## 4. Mismatch scan C1–C13 còn sót

Quét `routers/{health,platforms,projects,desktop,schedule}.py` +
`connections/router.py` + `agent/__init__.py` (rỗng, không mount):
**không mismatch mới**. Đếm signatures khớp mapping §9 (health 1, platforms 6,
projects 5, desktop 3, schedule 3, connections 10). Không cần fix GREEN additive.
Quyết định F-RVW-02 (giữ 422-sớm, BE-D2) và F-RVW-03 (giữ 409 legacy, BE-E2) giữ
nguyên — Antigravity sanitize `request_id` ở BFF + đọc `error.code`.

## 5. Không commit

Mọi thay đổi BE-E3 nằm ở working tree (2 files docs), chờ reviewer/User gộp chung
khi đủ điều kiện. BE-E3 không tự `git add/commit/push`.
