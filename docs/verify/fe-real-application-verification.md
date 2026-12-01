# MIRO — Full Frontend Functional Verification (2026-11-29)

> READ-ONLY verification. Không sửa code, không commit, không push, không live publish/WRITE.
> 7 tổ FE-TEST-A→G chạy song song trên cùng cặp candidate, dữ liệu test cách ly (`fetest-*`).

## 1. Snapshots

| Thành phần | Snapshot |
|---|---|
| FE branch | `ui/port-prototype-v2` @ `85bc426` (dirty: 84 files modified, chưa commit) |
| FE URL | `http://localhost:3000` — 200 (overview, workspace, tasks...) |
| BE commit (main.py) | `85579f0` BE-A-002 GREEN gần nhất |
| BE URL | `http://127.0.0.1:8770` — `/health` 200 `{"status":"ok"}`, `/readyz` ready (tasks_db, threads_base, attempts, ffmpeg/ffprobe/yt-dlp, bridge_wiring ok) |
| API base / BFF | Không `.env` → rewrite `/api/*`→BE tắt; FE đi qua BFF `apps/web/src/app/api/**` forward sang `http://127.0.0.1:8770` |
| Mode | REAL qua BFF (BE-backed) + Demo fixture KANS-377 song song; không silent fallback (fail-closed + nhãn rõ) |
| Storage | BE: `tasks.db`, threads batch/attempts, renders SQLite; FE: zustand persist + `miro-demo-scenario-v1-*` localStorage (demo-only) |

## 2. Build & regression

| Check | Kết quả |
|---|---|
| Typecheck (`tsc --noEmit`) | PASS (exit 0, nhiều lần) |
| Build (`next build`) | PASS — 76 pages, đủ routes + API |
| Hydration | Fix mounted guard Sidebar (`3a49971`) — reload hết lỗi |
| Console/polling risks | `useRuntime*` poll 1.5–5s khi mounted, chưa backoff khi tab ẩn (L3); `request_id fe-{Date.now()}` yếu khi retry (R2); `PublishingPage` idempotency key trong render body (R1, đã guard ref) |
| Duplicate submit | Publishing `disabled={busy}`; BeTaskOpsPanel aggregate busy; assistant empty-guard — OK |

## 3. Maturity matrix (rút gọn theo workstream)

**Thang:** L0 NOT IMPLEMENTED · L1 UI ONLY · L2 INTERACTIVE DEMO · L3 REAL API CONNECTED · L4 FUNCTIONAL VERIFIED (+ PARTIAL/BROKEN/BACKEND BLOCKED/POLICY BLOCKED/NOT TESTED).

### A — Shell & Navigation: **L3** (26/26 routes 200; tab-URL sync L2 PARTIAL — `/workspace?tab=` bị bỏ qua; `/system` redirect `/capabilities`; favorites/recent không persist — D2)

### B — AI Workspace & Agent

| Action | Maturity | Evidence |
|---|---|---|
| Send message → task demo local | L2 | `triggerQuickPromptTask` tạo `task-kans-*` RUNNING + timeline fixture |
| Send message → task BE thật | L3 | `POST /tasks` 201 (`task-d1475abaecae`, queued) khi BE online |
| Actual task ID/state/events trong timeline | L3 | Item `tl-be-*` đọc `GET detail + /events` (6 events `created→blocked APPROVAL_REQUIRED`), link `/tasks/{id}` |
| Fail-closed BE lỗi | L3 | Giữ demo local, không retry, không fake |
| Strategy Auto | L2→L3 | Heuristic FE availability-thật, không hardcode ID demo; metrics giả đã gỡ; sót field-10 claim fixture `MP4 48s sha256:8f9a…` |
| Conversation persistence | L0/BACKEND BLOCKED | **G-CONV-01**: BE chưa có Conversation API (không `conversations` router) — timeline KANS-377 vẫn fixture, đã gắn banner Demo |
| Dual-ID UX | L2 | Demo `task-kans-*` RUNNING vĩnh viễn song song BE `task-*` — dễ nhầm |

### C — Tasks, Live, Scheduler (BE-state-verified, không toast-based)

| Action | Maturity | Evidence |
|---|---|---|
| List recent | L3 | `GET /tasks/recent` 200, ~20 tasks; layer-0 BE list actual id/state |
| Submit valid | L3 | `POST /tasks` 201 queued (schema fix videos min1 OK) |
| Submit videos rỗng | L3 fail-closed | 422 đúng |
| Detail + events | L3 | 200 + 6 events; scenario id → `TASK_NOT_FOUND`/404 đúng |
| Approve/revoke | L3 | `scope=edit revision=1` → `revoked:true` |
| Stop 2-phase | L4 | `stop_requested → stopped`, `worker_stopped:true` (~17s) |
| Resume stopped | L3 guard | `TASK_NOT_RESUMABLE` đúng |
| **Restart sau stop** | **BROKEN (L2)** | BE 200 nhưng status vẫn `stopped`, không run/epoch mới; FE báo "tạo run mới" sai |
| Day-plan + pause/active | L3 | 200, slots rỗng trung thực; PATCH 200, không residue |
| LiveWorkspace | L3 | Panel + stop/resume BE; dead imports `useBeRestart/useBeTask/useBeTasks` |

### D — Library, Research, Media Intelligence

| Action | Maturity | Evidence |
|---|---|---|
| Research search/read/channel/video/compare | L3 | 5/5 `metadata_only` trung thực (NullProvider), lỗi fetch nêu rõ, không bịa frame |
| Research to-project | BROKEN | `POST /research/to-project` **500** (kỳ vọng 202/503) |
| Library trace | L3 | `useLibraryTrace` idle khi thiếu render_id; `threads/history` 500 → `unavailable` đúng |
| Library list/mutations | L1/L2 | `GET /library` **404** (chưa router); delete guard `F_MISSING` đúng |
| MediaIntel video panel | L3 | Hiển thị evidence/shots/sha256/verdict; `include_frames=true` chưa kích hoạt (NullProvider) |
| Timeline/shots/OCR/transcript | L2 | Scenario demo có nhãn; Level 5 VLM khóa approval gate |

### E — Studio & Video Editor: **L1 (UI-only) — BACKEND BLOCKED**

Toàn bộ Studio 9-stage, Editor 5-track, preview canvas (div mô phỏng, không `<video>`), undo/redo local, fake save, render queue hash giả — fixture rev-4. BE có **41 routes sẵn** chưa khai thác (timeline op/undo/redo, subtitles, TTS/revoice, render final, preview, export, approve/handoff). **Không project thật nào** (`stu-kans-review-01` 404, cache trống). FE probe `/api/studio/project/…` là dead code. Nút "Render & Export" chỉ navigate; `sha256:pending_…` beauty-masking.

### F — Browser, Desktop, Publishing

Không fake receipt (verify `owner + post_id/tag exact`), không nâng UNKNOWN, reconcile read-only + cấm replay, dry-run `_ReadOnlyBrowser` (`posted_fake:[]`), Quét Eye guard quyền, receipts chỉ render khi có post_id/receiptUrl thật. Browser profiles/tabs là fixture có nhãn demo; tab-URL sync local. **Defects:** D1 `GET /threads/history` id lạ → **500** (nên 404/empty); D2 `_FakePage.verify_actor` lệch `@` (BE bug, live publish luôn ACTOR_MISMATCH sai lý do); D3 `demo-receipt-<id>` lọt ô receipts; D4 lệch actor Threads (`@haodaojrk5` BE vs `@kemkhongta` scenario).

### G — Projects, Knowledge, Integrations, System

| Action | Maturity | Evidence |
|---|---|---|
| Platform registry + tracks | L4 | `GET /platforms` 200, 8 platforms, READY/DEGRADED/BLOCKED thật |
| Connected accounts | L4 | 2 accounts `tiktok:kemkhongta(-2)`, pending, binding profile-20 |
| Runtime diagnostics | L4 | `/health /livez /readyz /tasks/runtime/status` 200 (tasks ≈90, bridge tabs 0 + URLError) |
| Verify/reconnect/mutations | L3 wired | Chưa test POST live |
| Settings chung | L1 | localStorage-only, không BE |
| Projects (campaign) | L1 | Scenario-only; BE `/projects` là studio-video, 404 mọi campaign id |
| Knowledge/skill/experience | L1 | `promote/rollback` = setState + toast, không endpoint — **mạo nhận quy trình BE** |
| Capabilities/Activity | L1 | Scenario/local |
| Shopee publish | POLICY BLOCKED | Onboarding 1/5, hiển thị BLOCKED đúng |

## 4. User journeys

1. Mở Miro → gửi task → **THÀNH CÔNG** (task thật `task-d1475abaecae`, queued → needs_attention APPROVAL_REQUIRED, events đầy đủ). Nhiễu: dual-ID demo/BE.
2. Theo dõi task → **THÀNH CÔNG** (layer-0 list, detail, events, tasks-live).
3. Stop 2-phase → **THÀNH CÔNG** (stopped thật). Restart sau stop → **THẤT BẠI** (silent no-op).
4. Approve/revoke → **THÀNH CÔNG**. Scheduler → **THÀNH CÔNG**.
5. Library/Research/MediaIntel → **THÀNH CÔNG PARTIAL** (metadata_only trung thực; to-project 500; library 404).
6. Studio/Editor → **KHÔNG DÙNG ĐƯỢC** (fixture hoàn toàn, không project thật).
7. Publishing dry-run/reconcile → **THÀNH CÔNG** (read-only đúng). Live publish → **CHƯA TEST** (đúng luật).
8. Platform/accounts/diagnostics → **THÀNH CÔNG**. Projects/Knowledge → **UI-ONLY**.
9. Reload → shell/mode persist; favorites/recent mất; probe task BE còn (persist BE).

## 5. Network evidence (actual)

`POST /api/tasks` **202/201** · `GET recent/detail/events` **200** · `stop` **200** (BE id) / **404** (scenario id) · `approve` **200** · `PATCH day-plan/status` **200** · `health/platforms/runtime` **200** poll đều · `research/*` **200** metadata_only · `threads/reconcile` **200** `reconciled:false` · `threads/publish allow_post:false` **200** dry-run · `studio/project|media` **404** · `library` **404** · `to-project`, `threads/history` id lạ **500** · FE 26/26 routes **200**.

## 6. Remaining mocks

Timeline KANS-377 (banner Demo) · Studio/Editor toàn bộ · Browser profiles/tabs/eye-records · Projects campaign · Knowledge/skill/experience · Capabilities/Activity · Settings chung · Strategy field-10 claim MP4 · `demo-receipt-*` · `useLibrary()` dead-end.

## 7. Backend Gap Register (mới)

| Gap | Nội dung | Mức |
|---|---|---|
| G-CONV-01 | Chưa có Conversation API (`conversations/messages/turns/SSE`) | BLOCKED — AI Workspace timeline |
| G-RESTART-01 | `restart` sau stop 200 nhưng silent no-op | BROKEN — cần `TASK_NOT_RESTARTABLE` hoặc tạo run thật |
| G-HIST-500 | `GET /threads/history` id lạ → 500 HTML | Nên 404 JSON |
| G-TOPROJ-500 | `POST /research/to-project` → 500 | Nên 202/503 envelope chuẩn |
| G-ACTOR-01 | `_FakePage.verify_actor` lệch `@` | Sai semantics live publish |
| G-LIB-01 | Chưa có `GET /library` + asset mutations | FE guard F_MISSING đúng |
| G-STUDIO-01 | Không project thật nào | Cần seed test project qua API được phép |
| G-KNOW-01 | Không knowledge/skill/experience API | FE đang mạo nhận |
| G-PROJ-01 | Campaign project ≠ BE studio project | Hai thế giới trùng tên |

## 8. Frontend Defect Register (mới)

| ID | Defect | Mức |
|---|---|---|
| F-RESTART-01 | Báo "tạo run mới" trong khi BE no-op — phải đọc lại state | Cao |
| F-DUALID-01 | Demo `task-kans-*` RUNNING vĩnh viễn song song BE task | Trung bình |
| F-FIELD10-01 | Strategy field 10 claim fixture không nhãn demo | Nhỏ |
| F-RECEIPT-01 | `demo-receipt-*` lọt ô receipts | Nhỏ |
| F-PERSIST-01 | Favorites/recent mất sau reload | Nhỏ |
| F-TAB-01 | `/workspace?tab=` bị bỏ qua | Nhỏ |
| F-POLL-01 | Poll 1.5–5s chưa backoff khi tab ẩn | Thấp |
| F-DEAD-01 | Probe `/api/studio/project` dead; LiveWorkspace dead imports; `useLibrary()` dead-end | Thấp |
| F-SAVE-01 | Editor "Saved (rev-4)" fake; render queue hash giả; nút Render chỉ navigate | Trung bình (beauty-masking) |
| F-NAV-01 | `nav-tasks.groupId` lệch; `/system` alias; 4 stub shells ~16KB | Nhỏ |

## 9. Product Owner test guide

| Chức năng | URL | Bước | Nhận biết BE thật |
|---|---|---|---|
| Task thật | `/tasks` | Nhập prompt → Tạo Tác vụ (BE submit) → mở BE task layer-0 → Xem detail + events | ID `task-*`, status/events, revision |
| AI Workspace composer | `/workspace` | Gửi tin nhắn khi BE online → xem item `BE task thật` trong timeline | `tl-be-*`, `linkedRoute /tasks/{id}` |
| Stop 2-phase | `/live` hoặc `/tasks-live/{id}` | Stop P1 → wait-stop P2 | `stopped`, `worker_stopped:true` |
| Approve | `/tasks-live/{id}` | Approve item 0 scope edit rev 1 | `revision:1`, revoked flow |
| Scheduler | `/schedules` | Xem day-plan, pause/active | date/status/slots thật |
| Research | `/research` | Chạy search/read/channel/video/compare | `evidence: metadata_only`, fetched_at |
| Library trace | `/library` | Nhập render_id thật → trace | `threads/history` kết quả |
| Publishing dry-run | `/publishing` | Prepare → dry-run → journal → reconcile lane | `dry_run:true`, `reconciled:false`, UNKNOWN giữ |
| Platforms/accounts | `/integrations`, `/settings/connections` | Xem registry, tracks, accounts | 8 platforms, 2 accounts pending |
| Diagnostics | `/runtime` | Xem health/readyz/tasks count | tasks ≈90, bridge tabs 0 URLError |
| **Không test** | `/studio`, `/editor` | Fixture hoàn toàn | — |
| **Không test live** | publish thật, VLM, eye-collect profile thật | Cấm khi chưa quyền | — |

## 10. Verdict

**Miro hiện là Functional Application PARTIAL — không còn là pure Demo, nhưng chưa phải Product Ready.**

- **Dùng được thật:** Tasks lifecycle (trừ restart), Scheduler, Research metadata, Library trace, Publishing dry-run/reconcile, Platforms/Accounts/Diagnostics, Shell/navigation.
- **UI-only:** Studio/Editor, Projects campaign, Knowledge, Settings chung, Capabilities/Activity.
- **Blocked:** Conversation persistence (G-CONV-01), Studio (không project), Shopee publish (policy), restart (broken), 2 endpoint 500.
- **Không regression hệ thống:** shell L3, 26/26 routes 200, typecheck+build PASS, fail-closed giữ, không fake receipt/evidence mới.
- **Điều kiện Product Acceptance:** sửa F-RESTART-01 + F-SAVE-01, BE sửa G-RESTART-01/G-HIST-500/G-TOPROJ-500/G-ACTOR-01, seed studio test project, gắn nhãn demo các mục UI-only còn lại.

Không push (chờ duyệt). Không mở scope mới.
