# C3/C9 + Cross-cutting Handoff cho Antigravity (Frontend mới)

Owner: BE-E2 · Baseline: `41f69ee` (BE-E-01/02/03) · Không đổi code BE, chỉ quyết định FE/BFF.
Luật: BE additive-only, giữ nguyên status; FE đọc `error.code`, không suy luận từ status (F-RVW-03).

## 1. C3 — channel enum

- **Actual (BE):** `POST /threads/publish` nhận `channel: string` tự do, default `"threads"`
  (`apps/backend/src/miro/routers/threads.py:66-70`).
  `POST /publications` yêu cầu `channel` non-empty, không enum
  (`apps/backend/src/miro/routers/publisher.py:15-19`). Không có Pydantic enum ở BE.
- **FE hiện tại gửi:** `"threads"` (threads flow); `contracts/publisher.json` (MC-13)
  document C3: BE nhận free-form, BFF gate enum duy nhất
  `threads|youtube|tiktok|facebook|instagram`. BE không enforce.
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

- **Actual (MC-13):** 100 EP, không header auth nào. Grep `Depends|APIKey|OAuth2|HTTPBearer|JWT` trong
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

## 9. Action mapping — FE action → BE operation (Wave 03, BE-E3)

Quy ước chung mọi dòng: base `http://127.0.0.1:8770` (server-side), browser qua
`/api/*` (C9); zero-auth localhost-only (C3-trên); lỗi đọc `error.code`, không suy
từ status (F-RVW-03); `request_id` studio/tasks pattern `^[A-Za-z0-9_-]{1,80}$`
(F-RVW-02 — id lạ → 422 sớm, fail-closed).

### 10.1 Tasks-NL (prefix `/tasks`, 14 EP)

| FE action | Method + path | Request / Response | Permission · Approval · Revision · Idempotency | Readiness |
|---|---|---|---|---|
| Tạo task NL | `POST /tasks` | `{request_id, message, videos[1..20], use_ai?, handoff?, tags?, language?}` → task `{id, status}` | approval theo scope khi duyệt; `request_id` fingerprint → trùng 409 | GO |
| Liệt kê / task mới nhất | `GET /tasks?limit=20`, `GET /tasks/recent?limit=20` | query `limit` → list | read-only, không approval | GO |
| Trạng thái runtime | `GET /tasks/runtime/status` | → `{workers, dry_run}` | read-only; `dry_run=true` → UI badge DRAFT (WRITE-disabled) | GO |
| Chi tiết task | `GET /tasks/{task_id}` | → task + progress | read-only | GO |
| Gửi lệnh NL vào task | `POST /tasks/run-message` `{message, tab_id:int!}` | fail = HTTP 200 `{ok:false, error:STRING, task_id}` (LUÔN có task_id để poll); chỉ thiếu/sai `tab_id` → 400 `{ok:false, error:TAB_INVALID\|BAD_MESSAGE}` không task_id | KHÔNG lũy đẳng (mỗi call 1 task `msg-<uuid>`); FE chống double-submit client-side | GO (branch theo `error` string — §7) |
| Duyệt step | `POST /tasks/{task_id}/approve?item=&scope=edit&revision=1` | → 409 envelope khi sai scope/revision | bind `(scope, revision)`; sai → 409 `APPROVAL_*` | GO |
| Thu hồi duyệt | `POST /tasks/{task_id}/revoke?item=` | → ok/409 `APPROVAL_NOT_FOUND` (F-RVW-03 giữ 409) | approval nội bộ | GO |
| Events/poll | `GET /tasks/{task_id}/events?limit=200&after=0` | `limit` clamp 1..1000, `after` = seq exclusive; không param → full list | read-only | GO (poll mới `?limit=50&after=<last_seq>` — §6) |
| Stop / chờ stop / resume / restart / worker-stopped | `POST /tasks/{task_id}/{stop\|wait-stop\|resume\|restart\|worker-stopped}` | `wait-stop` nhận `grace_seconds?` → ok/timeout | worker lifecycle, không approval ngoài | GO |

### 10.2 Threads (prefix `/threads`, 5 EP)

| FE action | Method + path | Request / Response | Permission · Approval · Revision · Idempotency | Readiness |
|---|---|---|---|---|
| Chuẩn bị bài | `POST /threads/prepare` `{…}` | → `{render_id, …}` | `request_id` lũy đẳng → 201 replay | GO |
| Duyệt bài | `POST /threads/approve` `{publication_id, revision, …}` | → approval bound | approval bind `(publication_id, revision)`; lệch → 409 | GO |
| Đăng (dry-run mặc định) | `POST /threads/publish` `{channel:string free-form, …, allow_post=false}` | → `{posted_fake,…}` khi dry-run; Post thật chỉ khi `allow_post=true` + WRITE wired | key `(publication_id, attempt_id)` → trùng 201 replayed; `revision` bound | **BLOCKED production** (WRITE-disabled — §4); GO cho dry-run/DRAFT UI |
| Đối soát remote | `POST /threads/reconcile` `{publication_id, remote_id?, …}` | → `remote_id` non-null = bằng chứng đăng thật duy nhất | reconcile-only, không tạo bài | GO (claim "đã đăng" ⇔ `remote_id` non-null) |
| Lịch sử | `GET /threads/history?publication_id=&render_id=` | → attempts journal (truth threads — §5 SPLIT) | read-only | GO |

### 10.3 Studio (prefix `/studio`, 31 EP — đủ điều kiện từ BE-D2)

F-RVW-02 còn hiệu lực: mọi mutation mang `request_id` pattern
`^[A-Za-z0-9_-]{1,80}$`; id legacy (space/unicode/dot) → 422 sớm thay vì 409 muộn.
Antigravity sanitize `request_id` ở BFF trước khi forward.

| FE action | Method + path | Ghi chú req/resp | Readiness |
|---|---|---|---|
| Pipeline submit | `POST /studio/submit` `SubmitIn{request_id,…}` | entry chính; `expected_revision` (None = skip) | CONDITIONAL (F-RVW-02 sanitize) |
| Render / render final | `POST /studio/render`, `POST /studio/render/final` `RenderIn{request_id,…}` | replay/cache theo `request_id` | CONDITIONAL |
| Editor render / restore | `POST /studio/editor/render`, `POST /studio/editor/restore` | như trên | CONDITIONAL |
| Plan / export plan / export ladder | `POST /studio/plan`, `POST /studio/export/plan`, `POST /studio/export/ladder` | read-ish builders, vẫn mang `request_id` | CONDITIONAL |
| Timeline op / undo / redo | `POST /studio/timeline/op`, `…/undo`, `…/redo` `SimpleIn{request_id}` | undo/redo theo `video_id` | CONDITIONAL |
| Track / overlay / canvas set | `POST /studio/track`, `POST /studio/overlay`, `POST /studio/canvas/set` | mutation canvas | CONDITIONAL |
| Captions import / export / save / get | `POST /studio/captions/import`, `GET /studio/captions/export/{video_id}`, `POST /studio/subtitles/save`, `GET /studio/subtitles/{video_id}` | export/get read-only → GO; import/save CONDITIONAL | GO / CONDITIONAL |
| Translate / revoice / beat / separate / audiofx preview | `POST /studio/translate`, `/revoice`, `/beat`, `/separate`, `/audiofx/preview` | media-heavy; STT/VLM/generation cần approval PART L(2) — giữ BLOCKED/DENIED tới khi user duyệt | **BLOCKED** (chờ user H1/H2/H4) hoặc GO nếu handler local-only đã wire — đối chiếu `media_intel` adapter |
| Download | `POST /studio/download` `DownloadIn` | egress policy H4 — cần user duyệt | **BLOCKED** (H4) |
| Handoff | `POST /studio/handoff` `HandoffIn` | chuyển pipeline → task | CONDITIONAL |
| Preview live / cancel | `POST /studio/preview/live`, `POST /studio/cancel` | preview read-ish; cancel lifecycle | GO (preview) / GO (cancel) |
| Media / project / platform / resolve | `GET /studio/media/{video_id}`, `GET /studio/project/{video_id}`, `GET /studio/platform?source=`, `GET /studio/resolve?source=` | read-only resolvers | GO |

### 10.4 Renders / Publications (compat + singleton)

| FE action | Method + path | Ghi chú | Readiness |
|---|---|---|---|
| Tạo render | `POST /renders` `{request_id,…}` → 201 replay / 409 + `existing_render_id` | key `request_id`, rule `expected_revision` vs project | GO |
| Đọc render | `GET /renders/{render_id}` | singleton truth (§5) | GO |
| Đăng đa kênh | `POST /publications` `{channel non-empty,…}` | channel free-form, BFF enum gate (C3) | **BLOCKED production** (như threads publish); GO dry-run |
| Lịch sử publication | `GET /publications/{publication_id}` → attempts | singleton view | GO |

### 10.5 Connections (prefix `/connections`, 10 EP)

| FE action | Method + path | Ghi chú | Readiness |
|---|---|---|---|
| CRUD accounts | `POST /connections/accounts`, `GET /connections/accounts?platform=&status=`, `GET /connections/accounts/{id}` | guard 404/400 | GO |
| Verify / reconnect / pause / revoke / default | `POST /connections/accounts/{id}/{verify\|reconnect\|pause\|revoke\|default}` | `verify` cần `VerifyEvidence`; `reconnect` cần body | GO (verify thật) |
| Default theo platform | `GET /connections/defaults/{platform}` | read-only | GO |
| Mock verify-tab | `POST /connections/mock/verify-tab` | **test-only, không production** | **BLOCKED production** |

### 10.6 Platforms / Research / Schedule / Projects / Desktop / Health

| FE action | Method + path | Ghi chú | Readiness |
|---|---|---|---|
| Platforms list/upsert/history | `GET/POST /platforms`, `GET /platforms/history` | `_persist` nuốt OSError (P1) — UI không assume persist chắc chắn | GO |
| Rollback / clone / capability patch | `POST /platforms/rollback`, `POST /platforms/{id}/clone`, `PATCH /platforms/{id}/capabilities/{cap}` | versioned | GO |
| Research 6 ops | `POST /research/{search\|read\|video\|channel\|compare\|to-project}` | contract `contracts/research.json` (BE-E2) | GO |
| Day-plan đọc/cập nhật/ensure | `GET /schedule/day-plan`, `PATCH /schedule/day-plan/status`, `POST /schedule/ensure` | single-writer P1 — last-writer-wins, hiển thị không che | GO |
| Projects compat (5 EP) | `GET /projects/{id}`, `POST /projects/{id}/{approve\|operations\|renders}`, `PUT /projects/{id}/subtitles/{clip}` | `project id == studio video_id`; revision như studio | CONDITIONAL (F-RVW-02) |
| Desktop Notepad pilot (3 EP) | `POST /desktop/{init\|act\|transfer}` | fail-closed 503 `CLI_UNAVAILABLE` / 409 `STALE_EPOCH`; chỉ Notepad pilot | CONDITIONAL (pilot-only) |
| Health / readiness (BE-A-003) | COMPLETED — 3 EP: `GET /health` → `{status}`,
  `GET /livez`, `GET /readyz` (checks tasks_db/threads/dirs fatal; optional
  deps/bridge/migration informational) |

## 10. Capability readiness matrix (MC-13 recount live-boot 2026-11-28, isolated TEMP)

Live: **104 route entries = 100 EP + 4 docs** (`/docs`, `/docs/oauth2-redirect`,
`/openapi.json`, `/redoc`). Thay the moi con so cu "92 routes = 88 EP" (BE-E Wave 00+01,
truoc library/health-mount day du) va "93 EP" neu con sot o doc khac — KHONG giu stale counts.
OpenAPI `/openapi.json` phan anh du API paths (lech 1 do normalize `{account_id}` vs
`{account_id:path}`, 4 docs routes khong nam trong `paths` — **khong snapshot chet**,
verify = registry test doc live routes moi lan chay, MC-13).

`agent` router rỗng, không mount — không gọi. Mọi EP: mounted ✓, schema ✓ (Pydantic
hoặc dict-documented), validation tại boundary ✓, error envelope
`{ok:false, error:{code,message}}` + legacy `detail` byte-identical ✓, permission
zero-auth localhost-only ✓ (WRITE fail-closed).

| Domain | EP | mounted | schema | validation | error | permission | readiness | blockers |
|---|---|---|---|---|---|---|---|---|
| tasks | 14 | ✅ | ✅ | ✅ boundary | ✅ | localhost | GO | run-message 200-fail: FE branch theo `error` string |
| threads | 5 | ✅ | ✅ | ✅ | ✅ | approval-bound | GO dry-run / **BLOCKED prod-post** | WRITE-disabled; SPLIT history truth ở threads |
| studio | 34 | ✅ | ✅ | ✅ `request_id` pattern | ✅ | localhost | CONDITIONAL (F-RVW-02) / **BLOCKED** media-egress | sanitize `request_id` ở BFF; H1/H2/H4 chờ user (PART L.2) |
| renders/publications | 4 | ✅ | ✅ | ✅ | ✅ | localhost | GO / **BLOCKED prod-post** | SPLIT unify chờ BE-B-001 AMBER-2 |
| connections | 10 | ✅ | ✅ | ✅ 404/400 guard | ✅ | localhost | GO / **BLOCKED** mock-tab prod | mock verify-tab test-only |
| platforms | 6 | ✅ | ✅ | ✅ | ✅ | localhost | GO | `_persist` nuốt OSError (P1) |
| projects compat | 5 | ✅ | ✅ | ✅ | ✅ | localhost | CONDITIONAL (F-RVW-02) | `id == studio video_id` |
| research | 6 | ✅ | ✅ | ✅ | ✅ | localhost | GO | — |
| schedule | 3 | ✅ | ✅ | ✅ | ✅ | localhost | GO | single-writer P1 last-writer-wins |
| desktop | 3 | ✅ | ✅ | ✅ fail-closed | ✅ | localhost | CONDITIONAL pilot-only | chỉ Notepad; 503/409 fail-closed |
| health/livez/readyz | 3 | ✅ | ✅ | n/a | n/a | none | GO | — |
| library | 7 | ✅ | ✅ | ✅ limit clamp | ✅ | none (read-only) | GO | mutations NOT activated (`x-mutations-disabled`) |
| **Tổng** | **100** | **100/100** | ✅ | ✅ | ✅ | — | — | xem §8 + §9 |
| docs (non-EP) | 4 | — | — | — | — | — | n/a | `/docs`, `/docs/oauth2-redirect`, `/openapi.json`, `/redoc` |

\* Phân loại action-level cũ (Wave 03, 88-EP baseline — SUPERSEDED bởi bảng MC-13
100-EP ở trên; giữ để trace, KHÔNG dùng làm evidence mới):
GO-read 49 (tasks 14 + threads 4 + renders/pub read 2 + connections 9 + platforms 6 +
research 6 + schedule 3 + studio read 4 + desktop 0 + health 1);
CONDITIONAL-write 39 (studio mutations 27 + projects 5 + desktop 3 + threads publish dry-run +
publications dry-run + tasks submit/approve/revoke);
BLOCKED-production 5 (threads publish prod, publications prod, studio download egress,
studio translate/revoice/beat/separate/audiofx khi cần model/egress, connections mock-tab).

## 11. Backend readiness — bản tóm tắt 1 bảng (giữ từ BE-E2, vẫn đúng Wave 03)
- Blockers mở (không quảng cáo Post production): WRITE-disabled (P0), SPLIT chưa unify runtime (P0),
  zero-auth (P0 vận hành), C3 enum + C9 base-url (quyết ở BFF — file này).
- Error contract: `detail` legacy byte-identical + additive `{ok:false, error:{code,message}}`;
  run-message fail giữ `{ok:false, error:STRING}`. FE chỉ đọc `error.code`/`error.message`.
