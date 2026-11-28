# C3/C9 + Cross-cutting Handoff cho Antigravity (Frontend mới)

Owner: BE-E2 · Baseline: `41f69ee` (BE-E-01/02/03) · Không đổi code BE, chỉ quyết định FE/BFF.
Luật: BE additive-only, giữ nguyên status; FE đọc `error.code`, không suy luận từ status (F-RVW-03).

## 1. C3 — channel enum

- **Actual (BE):** `POST /threads/publish` nhận `channel: string` tự do, default `"threads"`
  (`apps/backend/src/miro/routers/threads.py:66-70`).
  `POST /publications` yêu cầu `channel` non-empty, không enum
  (`apps/backend/src/miro/routers/publisher.py:15-19`). Không có Pydantic enum ở BE.
- **FE hiện tại gửi:** `"threads"` (threads flow), các contract cũ ghi `youtube|tiktok|facebook|instagram`
  (`contracts/publisher.json:15`) — đó là doc cũ, BE không enforce.
- **Antigravity chốt:** định nghĩa 1 enum duy nhất ở BFF/rewrite layer:
  `"threads" | "youtube" | "tiktok" | "facebook" | "instagram"`, validate tại BFF (422 sớm),
  forward string nguyên trạng xuống BE. BE giữ nhận string tự do (không siết enum — tránh break FE cũ).
- **Acceptance:** gửi channel ngoài enum → BFF 422 trước khi chạm BE; gửi `"threads"` → 201 như cũ.

## 2. C9 — base URL duy nhất

- **Actual:** BE listen `http://127.0.0.1:8770` (`apps/web/src/lib/be-proxy.ts:4`,
  `apps/web/src/lib/be.ts:3` dùng `localhost:8770` — 2 hằng khác nhau, cùng port).
  FE browser gọi tương đối `/api/*`; Next rewrite strip `/api` → BE (`apps/web/src/lib/api/http.ts:3-6`,
  `apps/web/src/lib/threads/flow.ts:1-3`).
- **Vấn đề:** 2 hằng base (`127.0.0.1` vs `localhost`) + 2 client (`be-proxy.ts` server-side,
  `be.ts` server-side khác, `http.ts` axios browser-side) — IPv6 `::1` vs IPv4 có thể lệch.
- **Antigravity chốt:** 1 base-url duy nhất phía server: `http://127.0.0.1:8770`
  (literal IPv4, tránh resolve `localhost` → `::1`); browser-side CHỈ gọi `/api/*` tương đối,
  không hardcode host:port. Env override duy nhất: `NEXT_PUBLIC_API_BASE`
  (fallback `MIRO_BE_BASE` merge về 1 tên).
- **Acceptance:** `grep -rn "localhost:8770" apps/web/src` = 0 hit sau chốt; mọi fetch browser qua `/api/*`.

## 3. Zero-auth boundary

- **Actual:** 88 EP, không header auth nào. Grep `Depends|APIKey|OAuth2|HTTPBearer|JWT` trong
  `apps/backend/src/miro/routers/` = 0 hit (audit §4 P0 vận hành). An toàn hiện tại = localhost-only + approval nội bộ.
- **Required FE change:** không gửi credential nào; không lưu token ở FE. Mọi deploy ngoài localhost
  (LAN/internet) PHẢI có authN gateway trước BE — ngoài phạm vi patch này, Antigravity không tự expose.
- **Acceptance:** BE bind `127.0.0.1` (không `0.0.0.0`); docs deploy ghi rõ trust-boundary.

## 4. WRITE-disabled

- **Actual:** `write_task_context = None` (`browser/runtime.py:195`); mọi `write_via_adapter`
  production → `AUTH_REQUIRED` (fail-closed). Threads publish mặc định dry-run:
  `allow_post=false` → `posted_fake`, không chạm platform thật
  (`routers/threads.py:147-183`).
- **Required FE change:** nút Post/Đăng phải render trạng thái dry-run rõ ràng
  (VD badge "DRAFT — chưa đăng thật"); không hiển thị success production khi `posted_fake` non-empty
  hay `worker.dry_run=true`. Mọi claim "đã đăng" phải có `remote_id` non-null từ reconcile.
- **Acceptance:** không có UI nào quảng cáo Post production cho tới khi P0 WRITE được wire/document chính thức.

## 5. SPLIT stores (Render/Publication 2 files)

- **Actual:** router singleton mở `var/renders.db` + `var/publications.db`
  (`routers/renders.py:15`, `routers/publisher.py:32`); threads flow mở
  `var/threads-renders.db` + `var/threads-publications.db` (`main.py:158-159`).
  Production truth phân kỳ: renders truth ở singleton (2 rows), publications truth ở threads (225 rows).
  BE-B-001 AMBER-1 đã duyệt phương án unify, CHƯA apply.
- **Required FE change:** đọc render qua `GET /renders/{id}` (singleton truth) + history qua
  `GET /threads/history` (threads truth); không assume 1 store duy nhất. Sau BE-B-001 apply, FE không đổi gì
  (contract giữ nguyên).
- **Acceptance:** `GET /renders/{id}` cũ 200 sau migrate; history publication cũ còn queue.

## 6. Events pagination (C10, đã đóng additive)

- **Actual:** `GET /tasks/{id}/events?limit=200&after=0` — `limit` default 200 clamp 1..1000,
  `after` = sequence exclusive; không param → full list như cũ
  (`tasks/router.py:102-117`, `contracts/tasks.json` đã fix BE-E2).
- **Required FE change:** poll mới dùng `?limit=50&after=<last_seq>`; poll cũ không param vẫn chạy.
- **Acceptance:** `after` lọc đúng (`all seq > after`), `limit` clamp, không param trả full.

## 7. Run-message 200-fail shape

- **Actual:** `POST /tasks/run-message` body dict (không Pydantic), `tab_id` bắt buộc int.
  Fail là HTTP 200 `{ok:false, error:STRING, task_id}` — LUÔN có `task_id` để poll
  (`tasks/router.py:161-309`); chỉ thiếu/sai `tab_id` mới 400 `{ok:false, error:TAB_INVALID|BAD_MESSAGE}`
  không có task_id.
- **Required FE change:** branch trên `error` string, không phải status:
  `TAB_UNKNOWN` → hint tab chưa observe; `NO_ROUTE_MATCH` → task NEEDS_ATTENTION;
  `NO_MANAGED_TAB...` → search autonomous note. Mọi 200-fail đều poll `task_id`.
- **Acceptance:** không có UI "mất hút" sau run-message — mọi response đều dẫn tới task view được.

## 8. Revision / idempotency rules per domain

| Domain | Key lũy đẳng | Revision rule | Trùng → | Lệch → |
|---|---|---|---|---|
| Renders | `request_id` | `expected_revision` vs project | 201 replay | 409 conflict + `existing_render_id` |
| Publications (cả `/publications` lẫn `/threads/publish`) | `(publication_id, attempt_id)` | threads publish mang `revision` + approval bound | 201 replayed | 409 |
| Tasks submit | `request_id` fingerprint | approve bind `(scope, revision)` | 409 envelope | 409 envelope |
| Tasks run-message | KHÔNG lũy đẳng (mỗi call 1 task `msg-<uuid>`) | n/a | task mới | n/a — FE chống double-submit phía client |
| Studio/projects | pipeline `idempotency.json` (BE sở hữu) + FE `request_id` duy nhất mỗi lần bấm | mọi mutation `expected_revision` (None = skip) | replay/cache | 409 hoặc 422 tùy handler — đọc `error.code` |
| Schedule day-plan | single-writer `scheduling/store.py` | boot-load + ensure/PUT dual-writer (P1, chưa lock) | — | last-writer-wins (ghi nhận, không che) |

## 9. Backend readiness (Antigravity đọc 1 bảng)

- 88/88 EP mounted (92 routes gồm docs/redoc/openapi/oauth2-redirect). Contract tests 11/11.
- Blockers mở (không quảng cáo Post production): WRITE-disabled (P0), SPLIT chưa unify runtime (P0),
  zero-auth (P0 vận hành), C3 enum + C9 base-url (quyết ở BFF — file này).
- Error contract: `detail` legacy byte-identical + additive `{ok:false, error:{code,message}}`;
  run-message fail giữ `{ok:false, error:STRING}`. FE chỉ đọc `error.code`/`error.message`.
