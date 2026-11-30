# 01 — Core Architecture & System Foundation

- Baseline: branch `ui/port-prototype-v2`, HEAD `85bc426780c66887c518fdb241b19b0545dd73a4`
- Ngày khảo sát: 2026-11-30 (UTC)
- Phạm vi: application lifecycle, service init, config, core services, dependency, runtime architecture, event system, internal communication, module boundaries, local/cloud, workspace/project/tenant boundaries, cơ chế mở rộng
- Nguyên tắc: chỉ source đọc trực tiếp; không suy diễn từ tài liệu cũ; không sửa code sản phẩm

## 1. Executive Summary

- Miro BE là **một FastAPI app duy nhất** (`miro.main:app`, `apps/backend/src/miro/main.py:67`), alias tương thích `miro.app:create_app` (`app.py:15-26`). Không có microservices, không worker process riêng — mọi domain (tasks, threads/library/renders/publications, research, connections, schedule, desktop, studio, platforms, publishing) được **init ngay tại import-time trong `main.py`** và gắn vào `app.state`.
- Runtime model: **BE sở hữu state** (SQLite dưới `C:\Miro\var`, default qua `MIRO_BE_DB_DIR`), async fire-and-forget qua `app.state.run_task = asyncio.ensure_future` (`main.py:142`). Task engine (`tasks/service.py`, ~1100+ dòng) là trung tâm: idempotent submit, write-ahead steps, stop 2 pha + watchdog, restart/recover, và production browser chain (Slice 01/02/02B/04) qua Gateway → Bridge → extension.
- Điểm mạnh kiến trúc: idempotency keys (`request_id` fingerprint + `dedupe_key`), unified error envelope (`http_errors.py`), revision-gated approval (`permissions/store.py`), profile/account binding + credential-ref-only (`connections/`), pure-function scheduling (`scheduling/`), epoch-gated desktop (`desktop/gate.py`), provider-injected research (`research/service.py`).
- Điểm yếu cấu trúc: **mọi thứ init ở module import-time** (`main.py:108-215` chạy ngay khi import) → khó test isolation, khó tách process; `PermissionStore` in-memory (mất khi restart); `connections/store.py` in-memory + JSON file (không SQLite); không có authN/authZ layer, không multi-tenant thực sự, không event bus nội bộ (chỉ bảng `events` SQLite + `_emit`).
- Không phát hiện cloud deployment descriptor nào trong phạm vi (không Dockerfile/helm/compose cho BE trong source đã đọc); runtime giả định **local Windows** (`C:\Miro\var`, `C:/dubtool`, Profile 20).

## 2. Phạm vi (Scope)

Trong phạm vi:
- `apps/backend/src/miro/main.py`, `app.py`, `config.py`, `models.py`, `http_errors.py`
- `tasks/` (models, service, router, bridge_config), `storage/` (db, registry)
- `permissions/store.py`, `agent/` (registry, planner, router, executor)
- `connections/` (router, service, store, models, defaults), `scheduling/` (schedule, store), `workflows/notepad_pilot.py`
- `research/service.py`, `research/router.py`, `routers/health.py`, `routers/schedule.py`
- `desktop/gate.py` (ownership/epoch), contract discovery (env vars, router registration)
- Cross-check: `routers/__init__.py`, FE route list theo yêu cầu baseline

Ngoài phạm vi (thuộc agent khác): chi tiết browser Gateway/REA, eye collectors, media_intel adapter, studio pipeline, platforms/publishing adapters, threads flow, workers/, services/youtube, FE từng màn hình.

## 3. File/module đã đọc

| # | File | Dòng đọc | Ghi chú |
|---|------|-----------|---------|
| 1 | `apps/backend/src/miro/main.py` | 1-215 (toàn file) | entrypoint, lifespan, 11 router, init threads state |
| 2 | `apps/backend/src/miro/app.py` | 1-26 (toàn file) | alias `create_app` |
| 3 | `apps/backend/src/miro/config.py` | 1-11 (toàn file) | `Settings` tối giản |
| 4 | `apps/backend/src/miro/models.py` | 1-22 (toàn file) | RenderRequest/Response |
| 5 | `apps/backend/src/miro/http_errors.py` | 1-45 (toàn file) | unified envelope |
| 6 | `apps/backend/src/miro/storage/db.py` | 1-113 (toàn file) | TaskStore SQLite |
| 7 | `apps/backend/src/miro/storage/registry.py` | 1-309 (toàn file) | RenderStore/PublicationStore + migration |
| 8 | `apps/backend/src/miro/tasks/service.py` | 1-1075 + (phần còn lại chưa đọc hết từ 1076) | TaskService core |
| 9 | `apps/backend/src/miro/tasks/router.py` | 1-332 (toàn file) | 11 endpoints tasks |
| 10 | `apps/backend/src/miro/tasks/models.py` | 1-141 (toàn file) | TaskStatus, TaskSubmitRequest… |
| 11 | `apps/backend/src/miro/tasks/bridge_config.py` | 1-70 (toàn file) | trusted runtime wiring |
| 12 | `apps/backend/src/miro/permissions/store.py` | 1-58 (toàn file) | Approval/PermissionStore |
| 13 | `apps/backend/src/miro/agent/registry.py` | 1-97 (toàn file) | 6 tools mặc định |
| 14 | `apps/backend/src/miro/agent/executor.py` | 1-103 (toàn file) | AgentExecutor |
| 15 | `apps/backend/src/miro/agent/router.py` | 1-70 (toàn file) | CapabilityRouter regex |
| 16 | `apps/backend/src/miro/agent/planner.py` | 1-72 (toàn file) | Planner voice_change |
| 17 | `apps/backend/src/miro/connections/router.py` | 1-91 (toàn file) | 9 endpoints |
| 18 | `apps/backend/src/miro/connections/service.py` | 1-344 (toàn file) | verify/pause/reconnect/revoke |
| 19 | `apps/backend/src/miro/connections/store.py` | 1-111 (toàn file) | in-memory + JSON persist |
| 20 | `apps/backend/src/miro/scheduling/schedule.py` | 1-173 (toàn file) | pure scheduling rules |
| 21 | `apps/backend/src/miro/scheduling/store.py` | 1-76 (toàn file) | day-plan JSON persist |
| 22 | `apps/backend/src/miro/workflows/notepad_pilot.py` | 1-180 (đọc tới 180) | epoch-gated pilot |
| 23 | `apps/backend/src/miro/desktop/gate.py` | 1-98 (toàn file) | epoch gate |
| 24 | `apps/backend/src/miro/research/service.py` | 1-109 (đọc tới 109) | pure orchestration |
| 25 | `apps/backend/src/miro/research/router.py` | 1-71 (toàn file) | 6 endpoints research |
| 26 | `apps/backend/src/miro/routers/health.py` | 1-81 (toàn file) | /health /livez /readyz |
| 27 | `apps/backend/src/miro/routers/schedule.py` | 1-95 (toàn file) | ensure/day-plan/status |
| 28 | `apps/backend/src/miro/routers/__init__.py` | 1-1 | package marker |

Chưa đọc trực tiếp (ghi nhận trung thực): phần cuối `tasks/service.py` từ dòng 1076 (restart/resume còn lại), `connections/models.py`, `connections/defaults.py`, `research/models.py`, `research/providers.py`, `research/media_provider.py`, `desktop/{act,backend,dispatch,watcher}.py`, `workflows/__init__.py`, env/config ngoài `MIRO_*` grep, FE source, workers/, services/.

## 4. Kiến trúc domain

```
Entry: FastAPI app duy nhất (miro.main:app)
  ├─ lifespan: media sweep best-effort → yield → close stores + flush audit
  ├─ app.state: task_service, bridge_wiring, run_task, research_provider,
  │             threads_services, threads_publisher, threads_audit, threads_browser
  ├─ 11 routers: health, tasks, renders, publisher, threads, platforms,
  │              studio, projects, desktop, schedule, research, connections
  ├─ State layer:
  │    tasks.db (TaskStore: tasks + events) ── SQLite WAL
  │    threads-renders.db / threads-publications.db ── SQLite WAL
  │    threads-day-plan.json, connections-accounts.json ── JSON file
  │    PermissionStore ── RAM (mất khi restart)
  └─ Production browser chain (tasks/service.py):
       run_task_message → route_message → run_browser_{actor,search,video}_check
       → gateway.read_*_via_bridge → bridge_transport → extension → wait_observation
       → eye.evaluate_* → Evidence rea-eye → persist vào task record
```

Module boundaries:
- `tasks/` sở hữu task lifecycle; gọi `browser.gateway`, `research.service`, `permissions`, `storage` — là hub, không phải leaf.
- `storage/` thuần persist (không business logic ngoài idempotency/dedupe/migration).
- `permissions/` thuần RAM guard, không persist.
- `connections/` registry account + verify identity, có hook revoke→lease (`bind_revoke_to_leases`).
- `scheduling/` thuần hàm tính toán (caller-owned persist), router thin.
- `agent/` (registry/planner/router/executor) là subsystem độc lập kiểu tool-calling cổ điển, **không được `main.py` wire vào runtime chính** — khả năng chết/treo.
- `workflows/notepad_pilot.py` + `desktop/gate.py`: epoch ownership cho desktop automation.
- `research/`: service thuần orchestration trên provider injectable; `main.py:143-148` thử `MediaIntelProvider`, fallback `NullProvider`.

Local/cloud: toàn bộ default local Windows (`C:\Miro\var`, `C:/dubtool`, `http://127.0.0.1:18767`, Profile 20). Không phát hiện tenant isolation, workspace/project boundaries ở tầng core (project_id chỉ là string trong TaskVideo/TaskItem, không có bảng workspace/tenant).

## 5. Tính năng (Features — góc người dùng/hành vi hệ thống)

1. Khởi động BE một lệnh với state khôi phục (tasks + threads + day-plan + connections).
2. Liveness/readiness probe 3 cấp (`/health`, `/livez`, `/readyz`).
3. Submit task idempotent + dedupe revision-level + event timeline.
4. Chạy task qua message tự nhiên tiếng Việt (route actor/search/video) tới browser thật.
5. Autonomous search (Observe→Decide→Act→Verify) khi không có tab chỉ định.
6. Stop 2 pha + watchdog + restart/recover + resume.
7. Approval gate gắn revision cho mutation.
8. Quản lý account/profile binding + verify danh tính + revoke lan tới lease.
9. Day-plan scheduling (carryover, cap, UNKNOWN giữ slot, auto-pause).
10. Research provider-injectable (search/read/channel/video/compare/to-project).
11. Agent tool-calling nội bộ (voice_change/timeline_cut/preview/search/read/synthesize) — hiện không wire vào runtime.
12. Notepad pilot epoch-gated (desktop automation an toàn).
13. Unified error envelope tương thích ngược.

## 6. Capability (khả năng hệ thống có thể làm)

Xem bảng §13 (10 capabilities CORE-*).

## 7. API/execution paths

| Entry | Path/Handler | Service chain | Kết quả |
|-------|--------------|---------------|---------|
| HTTP | `POST /tasks` (`tasks/router.py:27`) | `TaskService.submit` → `run_task(run)` fire-and-forget | 202 + record; auto-run nếu queued |
| HTTP | `GET /tasks`, `GET /tasks/recent` | `store.recent(limit)` read-only | list |
| HTTP | `GET /tasks/{id}`, `GET /tasks/{id}/events?limit&after` | `get` / `store.events` + pagination | record / events |
| HTTP | `POST /tasks/{id}/{stop,worker-stopped,wait-stop,restart,resume,approve,revoke}` | service tương ứng | state chuyển |
| HTTP | `POST /tasks/run-message` (`router.py:161`) | submit msg-task → route → autonomous/tabbed browser chain → `_finalize_browser_task` | evidence hoặc NO_ROUTE_MATCH/TAB_UNKNOWN |
| HTTP | `GET /health /livez /readyz` | checks tasks_db + dirs (fatal) + deps/wiring/sweep (info) | status |
| HTTP | `POST /research/{search,read,channel,video,compare,to-project}` | `research.service.*` trên `app.state.research_provider` | SourcedResult / task 202 |
| HTTP | `POST /connections/accounts…` (9 routes) | `connections.service.*` | AccountOut |
| HTTP | `POST /schedule/ensure`, `GET /day-plan`, `PATCH /day-plan/status` | `scheduling.store` + bind `threads_publisher.day_plan` | plan/action |
| Internal | `TaskService.run` (`service.py:230`) | STEPS import→track→assemble→apply→render, permission check ở apply, retry TRANSIENT | COMPLETED/NEEDS_ATTENTION |
| Internal | `run_browser_autonomous_search` (`service.py:771`) | /tabs → chọn tab (loại Miro UI) → navigate → collect ×3 retry | evidence PARTIAL hoặc lỗi |
| Internal | `run_research_video_check` (`service.py:690`) | `asyncio.to_thread(analyze_video)` | evidence metadata/frames |

## 8. Integration liên domain

- tasks → browser.gateway → bridge_transport → extension (Chrome Profile 20) → eye evaluate → evidence.
- tasks → research.service (+ MediaIntelProvider) cho video URL không tab.
- tasks → permissions (apply step), connections revoke hook → browser LeaseStore.
- schedule router → threads_publisher.day_plan (bind memory) + scheduling.store JSON.
- research/to-project → tasks.submit (handoff URL thành task).
- lifespan → media_intel.sweep_stale_workspaces (best-effort).
- connections.service.verify_via_browser → Browser M1 runtime (acquire_tab + verify_actor trước/sau).
- workflows/notepad_pilot → desktop gate/dispatch/watcher + desktop backend CLI.

## 9. Capability chưa khai thác

- `agent/` (registry+planner+router+executor): đầy đủ 6 tools + Planner + Executor có approval/receipt nhưng **không router nào expose, `main.py` không init** → chết lâm sàng; có thể thành AI tool-calling runtime nếu wire vào `/tasks` hoặc endpoint riêng.
- `CapabilityRouter` (regex tiếng Việt không dấu) có thể thay thế/gộp với `TaskService.route_message` đang trùng vai trò route message.
- `research.compare` (delta code-computed) và `analyze_channel` chưa thấy FE nào trong phạm vi gọi (cần agent FE xác nhận).
- `PublicationStore`/`RenderStore` chỉ có create/get — thiếu list/update/delete APIs.
- `PermissionStore` RAM → có thể persist vào tasks.db để approval sống restart.
- Env `MIRO_BE_MIGRATE_STORES`/`MIRO_BE_MIGRATE_FORCE` — migration path ít dùng, có thể dọn.
- `RECOVER_BUDGET=3` + `_recoverable` — auto-recover logic nằm trong service nhưng chưa rõ scheduler nào gọi định kỳ (restart chỉ manual qua endpoint).

## 10. Điều kiện/giới hạn

- Windows-only paths mặc định (`C:\Miro\var`, `C:/dubtool`, `MIRO_DUBTOOL_ROOT`).
- Bridge wiring fail-closed: thiếu backend_key/instance_id → INCOMPLETE, browser chain không chạy.
- `PermissionStore` mất khi restart → mọi approval phải cấp lại.
- connections store là JSON file + in-memory, không transactional như SQLite.
- Không authN/authZ trên HTTP; BE tin caller nội bộ/FE proxy.
- Không multi-tenant: không workspace/tenant id trong core models.
- Autonomous search giới hạn 12 video/lần, retry collect 3 lần, navigate timeout theo `timeout` param.
- Research mặc định `NullProvider` (honest-empty) nếu `MediaIntelProvider` import fail.
- Unknown-status policy: slot UNKNOWN giữ, không replay trong cùng plan.

## 11. Test/runtime evidence

- Tests tồn tại (chưa chạy trong phiên này — ghi nhận PASS/FAIL không xác minh): `apps/backend/tests/test_agent.py` (agent subsystem), `test_connections*.py`, `test_schedule_*.py`, `test_research*.py`, `test_slice02_production_caller.py`, `test_slice04_*.py`, `test_bee_01b_contracts.py`, `test_no_direct_browser.py` / `test_no_direct_media.py` (luật REA), `test_registry_persist.py`, `test_publisher_threads.py`.
- `git status` cho thấy working tree bẩn (nhiều file FE + docs modified/untracked) trên HEAD 85bc426 — baseline code đã đọc là commit HEAD, nhưng file modified có thể lệch; evidence source lấy từ file trên disk tại thời điểm đọc.
- Không có runtime verification (không chạy `pytest`, không boot BE) trong phạm vi subagent này → mọi capability ở mức IMPLEMENTED/EXPOSED, không RUNTIME VERIFIED.

## 12. Vấn đề chưa xác minh

1. Phần cuối `tasks/service.py` (dòng 1076+): restart/resume còn lại chưa đọc → semantics recover/resume chưa đầy đủ.
2. `agent/` có được FE/worker nào gọi gián tiếp không (grep `default_registry\|AgentExecutor\|CapabilityRouter` toàn repo chưa chạy).
3. `research/media_provider.py` + `multimodal.py` chưa đọc → provider thật làm gì.
4. `desktop/{act,backend,dispatch,watcher}.py` chưa đọc → execution desktop thật.
5. FE wiring (`apps/web/src/lib/be-proxy.ts`, `features/...`) chưa đọc → EXPOSED trên UI chưa xác nhận.
6. workers/ + services/youtube chưa đọc → runtime phụ nào còn sống.
7. Test suite chưa chạy → TESTED chưa xác nhận, chỉ biết file tồn tại.
8. `MIRO_*` env đầy đủ (grep mới 31 match trong `miro/`, còn env FE/infra chưa quét).

## 13. Capability Inventory

| ID | Name | Domain | Description | User Value | Implementation | Entry Point | Input | Output | Dependencies | API/AI/Workflow/Frontend Exposure | Runtime Support | Configuration | Security | Test/Runtime Evidence | Limitations | Status đa chiều | Source Evidence | Confidence |
|----|------|--------|-------------|------------|----------------|-------------|-------|--------|--------------|-----------------------------------|-----------------|---------------|----------|----------------------|-------------|-----------------|----------------|------------|
| CORE-01 | Application lifecycle & state bootstrap | core/runtime | FastAPI app duy nhất + lifespan sweep/close + app.state wiring toàn domain | BE boot một lệnh, state sống restart | `main.py:23-215` (`_lifespan`, `_init_threads_state`, `_init_bridge_wiring`) | `miro.main:app` / launcher `miro.main:app` | env `MIRO_BE_DB_DIR/THREADS_BASE/THREADS_ATTEMPTS` | app ready, `readyz` checks | SQLite files, media_intel sweep | HTTP `/health /livez /readyz`; FE `/runtime` (chưa verify) | lifespan best-effort, shutdown close+flush | `MIRO_BE_DB_DIR` (default `C:\Miro\var`) | Không auth; credential chỉ trong `app.state.bridge_auth`, `/runtime/status` redacted | Chưa chạy test/boot trong phiên | Import-time init → khó isolate test; sweep fail thì note skipped | IMPLEMENTED: có; EXPOSED: có (`/health /livez /readyz`); INTEGRATED: có (state init); TESTED: chưa chạy; RUNTIME VERIFIED: chưa; E2E: chưa | `apps/backend/src/miro/main.py:23-68,95-215` | Cao |
| CORE-02 | Idempotent task submit + dedupe + events | core/tasks | Submit theo `request_id` fingerprint; dedupe job active theo (project,revision,preview); event timeline SQLite | Gửi trùng không tạo job đôi; tra cứu được lịch sử | `tasks/service.py:126-179` (`submit`, `_dedupe_key`, `_snapshot_signature`), `storage/db.py:33-113` | `POST /tasks`, `POST /tasks/run-message`, `POST /research/to-project` | `TaskSubmitRequest` (request_id, message, videos[1..20]) | TaskRecord + `task_created` event | TaskStore, PermissionStore, FakeRemote | HTTP tasks router (11 endpoints); FE tasks/tasks-live (chưa verify) | `run_task=ensure_future`, `store.recent`, events pagination | `MIRO_BE_DB_DIR` | Envelope lỗi thống nhất; conflict → 404/409 | Chưa chạy test trong phiên | Dedupe chỉ xét active statuses; fingerprint mismatch → 409 không merge | IMPLEMENTED: có; EXPOSED: có; INTEGRATED: có; TESTED: chưa chạy; RUNTIME: chưa; E2E: chưa | `apps/backend/src/miro/tasks/service.py:149-179`; `tasks/router.py:27-60`; `storage/db.py:49-76` | Cao |
| CORE-03 | Task execution pipeline (write-ahead + approval + retry) | core/tasks | 5 steps import→render; write-ahead `pending_mutation`; approval revision-gated ở apply; retry TRANSIENT có ngân sách | Mutation an toàn, lỗi mạng thử lại, lỗi thật block rõ mã | `tasks/service.py:188-274` (`_step`, `run`); `permissions/store.py:47-58` (`check`) | `TaskService.run` (auto sau submit / resume) | task_id (status queued/running) | COMPLETED / NEEDS_ATTENTION + events | PermissionStore, remote (FakeRemote prod), `TRANSIENT_CODES`, `SAFE_RETRY_STEPS`, `MAX_ATTEMPTS=3` | Không endpoint trực tiếp (gián tiếp qua submit/resume) | async run, `asyncio.sleep(0)` cooperative | `stop_grace_seconds=10.0` | Mutation không approval → NEEDS_ATTENTION (APPROVAL_REQUIRED…) | Chưa chạy test | `FakeRemote` mặc định là stub; remote thật do caller inject (chưa verify ai inject) | IMPLEMENTED: có; EXPOSED: gián tiếp; INTEGRATED: có (permissions); TESTED: chưa chạy; RUNTIME: chưa; E2E: chưa | `apps/backend/src/miro/tasks/service.py:30-39,93-107,188-274`; `permissions/store.py:1-58` | Cao |
| CORE-04 | Natural-language browser task routing | core/tasks→browser | Route message TV → browser_actor_check/search/video/unsupported; run-message production entry với tab resolve + finalize | User gõ tiếng Việt, Miro tự làm trên browser thật | `tasks/service.py:281-457` (`route_message`, `run_task_message`, `_finalize_browser_task`); `tasks/router.py:161-309` | `POST /tasks/run-message` | `{message, tab_id, live_origin?}` | `{ok, evidence/observation/route/task_id}` hoặc NO_ROUTE_MATCH/TAB_UNKNOWN | Bridge /tabs, gateway, eye, research provider | HTTP run-message; FE tasks-live (chưa verify) | Autonomous khi tab_id≤0; collect retry 3; Miro-UI-tab loại trừ | `MIRO_BRIDGE_*`, `.miro-runtime/bridge-trusted.json` | Fail-closed (NO_MANAGED_TAB, TAB_UNKNOWN → NEEDS_ATTENTION) | Chưa chạy test | Keyword-based, không NLP/LLM; limit 12; chỉ TikTok search URL | IMPLEMENTED: có; EXPOSED: có; INTEGRATED: có (bridge/gateway/eye); TESTED: chưa chạy; RUNTIME: chưa; E2E: chưa | `apps/backend/src/miro/tasks/service.py:307-372,374-457,760-998`; `tasks/router.py:161-309` | Cao |
| CORE-05 | Stop/restart/recover/resume lifecycle | core/tasks | Stop 2 pha (request vs worker-stopped) + watchdog grace; restart kiểm worker_owner liveness; recover budget 3 | Dừng an toàn, restart không mất việc, treo thì cưỡng bức STOPPED | `tasks/service.py:1000-1075+` (`request_stop`, `acknowledge_worker_stopped`, `wait_stop`, `restart`, `_recoverable`) | `POST /tasks/{id}/{stop,worker-stopped,wait-stop,restart,resume}` | task_id (+ grace_seconds) | record trạng thái mới | TaskStore, psutil (optional), `_owner_alive` fail-closed | HTTP 6 endpoints | `asyncio.sleep(0.05)` poll watchdog | `stop_grace_seconds`, `RECOVER_BUDGET=3` | Fail-closed: chủ không xác minh được → coi như còn sống | Chưa chạy test; phần 1076+ chưa đọc | Resume semantics chưa đọc hết; PermissionStore RAM làm recover mất approval | IMPLEMENTED: có (phần đọc); EXPOSED: có; INTEGRATED: có; TESTED: chưa chạy; RUNTIME: chưa; E2E: chưa | `apps/backend/src/miro/tasks/service.py:42-66,1000-1075`; `tasks/router.py:120-159` | Trung bình-Cao |
| CORE-06 | Revision-gated permission & approval | core/permissions | Grant/check/revoke scope theo (task,item); approval gắn đúng revision đã review | Không mutation lén; review revision cũ không dùng cho revision mới | `permissions/store.py:31-58` | `POST /tasks/{id}/{approve,revoke}`; nội bộ `_step` apply | `{task_id, item, scope, revision}` | Approval / PermissionError (APPROVAL_REQUIRED/SCOPE_DENIED/STALE_REVISION) | Không (RAM thuần) | HTTP approve/revoke; agent executor check | RAM — mất khi restart | Không config | Scope+revision binding; revoke block mutation tiếp | Chưa chạy test | Không persist; không expiry; không multi-approver | IMPLEMENTED: có; EXPOSED: có; INTEGRATED: có (tasks+agent); TESTED: chưa chạy; RUNTIME: chưa; E2E: chưa | `apps/backend/src/miro/permissions/store.py:1-58`; `tasks/router.py:312-332`; `agent/executor.py:57-75` | Cao |
| CORE-07 | Account/profile connection registry | core/connections | Registry account 1 platform + 1 profile binding; credential chỉ ref; verify observed-identity; revoke lan tới lease | Đúng tài khoản đúng thiết bị mới được đăng; thu hồi có hiệu lực ngay | `connections/service.py:58-344`; `store.py:18-111`; `router.py:27-91` | `POST/GET /connections/accounts…` | AccountCreate, VerifyEvidence (tab_id, platform, profile_binding, observed…) | AccountOut (status pending/connected/paused/unverified/revoked) | Browser M1 runtime (verify thật), LeaseStore hook, JSON file persist | HTTP 9 endpoints; FE integrations (chưa verify) | `_load()` lúc import; `_persist()` mỗi put | `MIRO_BE_DB_DIR` (file connections-accounts.json) | Credential-ref-only (deny plaintext); evidence chỉ lưu sha; PROFILE_MISMATCH check | Chưa chạy test | In-memory + JSON (không transactional); mock verify-tab cho test | IMPLEMENTED: có; EXPOSED: có; INTEGRATED: có (browser/lease); TESTED: chưa chạy; RUNTIME: chưa; E2E: chưa | `apps/backend/src/miro/connections/service.py:58-233,313-344`; `connections/router.py:27-91` | Cao |
| CORE-08 | Day-plan scheduling (pure + persisted) | core/scheduling | Pure functions build/due/unknown/reconcile/boot-action; store JSON atomic; caller-owned | Lên lịch đăng theo cap/window; UNKNOWN không mất slot; boot phân biệt pause/shutdown | `scheduling/schedule.py:32-173`; `scheduling/store.py:17-76`; `routers/schedule.py:36-95` | `POST /schedule/ensure`, `GET /day-plan`, `PATCH /day-plan/status` | policy (window/cap/timezone/account/platform/status) + items | plan + action rebuild/respect | threads_publisher.day_plan (bind), JSON file | HTTP 3 endpoints | Không worker nền — caller/FE kích | Timezone default Asia/Ho_Chi_Minh (+7) | Không authz | Chưa chạy test | Không scheduler daemon; auto-pause chỉ là hàm `should_auto_pause` chờ caller gọi | IMPLEMENTED: có; EXPOSED: có; INTEGRATED: có (publisher); TESTED: chưa chạy; RUNTIME: chưa; E2E: chưa | `apps/backend/src/miro/scheduling/schedule.py:48-173`; `scheduling/store.py:44-76`; `routers/schedule.py:36-95` | Cao |
| CORE-09 | Agent tool runtime (chưa wire) | core/agent | Registry 6 tools + Planner + regex Router + Executor approval-gated + receipts | (Tiềm năng) AI gọi tool an toàn có phê duyệt | `agent/registry.py:46-97`; `planner.py:35-72`; `router.py:42-70`; `executor.py:49-103` | Không endpoint; chỉ dùng nội bộ/test | message / Plan | StepResult list + receipts | PermissionStore, EditorRemote (giả lập) | Chưa expose HTTP/FE/Workflow nào | RAM thuần | Không | Mutating đòi approval+revision; web.* là honest-empty stub | File test `test_agent.py` tồn tại, chưa chạy | web.search/read là stub; EditorRemote giả lập; không LLM | IMPLEMENTED: có; EXPOSED: không; INTEGRATED: không (mồ côi); TESTED: chưa chạy; RUNTIME: chưa; E2E: chưa | `apps/backend/src/miro/agent/registry.py:46-97`; `agent/executor.py:49-103`; `agent/router.py:32-70` | Cao |
| CORE-10 | Research orchestration + provider injection | core/research | Service thuần trên provider; evidence level metadata_only/frames_analyzed; to-project handoff sang tasks | Nghiên cứu video/kênh/so sánh có nguồn; đưa URL thành task dựng | `research/service.py:26-109`; `research/router.py:26-71`; `main.py:143-148` (provider init) | `POST /research/{search,read,channel,video,compare,to-project}` | query/url/channel_url + limits | SourcedResult (kind/summary/items/sources/evidence) | NullProvider default / MediaIntelProvider (thử import) | HTTP 6 endpoints | `to_thread` cho analyze nặng (trong tasks chain) | Không env riêng (dùng provider import) | Không fetch bí mật ở tầng service | Chưa chạy test | NullProvider trả rỗng trung thực; compare delta chỉ 4 fields số | IMPLEMENTED: có; EXPOSED: có; INTEGRATED: có (tasks+media provider); TESTED: chưa chạy; RUNTIME: chưa; E2E: chưa | `apps/backend/src/miro/research/service.py:26-109`; `research/router.py:26-71`; `main.py:143-148` | Cao |

## 14. Source Evidence (tổng hợp)

- Entrypoint & wiring: `apps/backend/src/miro/main.py:23-215` (lifespan 23-64, app 67-68, handlers 71-93, `_resolve_tasks_db_path` 95-105, stores 108-109, `_init_bridge_wiring` 112-137, state 140-148, `include_router` ×11 tại 150-161, `_init_threads_state` 164-215); alias `app.py:15-26`.
- Error envelope: `http_errors.py:32-45` (`envelope`); tasks legacy shape `tasks/router.py:18-24`; global handlers `main.py:71-93`.
- Tasks core: `tasks/models.py:22-141` (Status, SubmitRequest, Record); `storage/db.py:33-113`; `storage/registry.py:51-155` (+migration 164-309); `tasks/service.py:30-40` (transient), `42-66` (owner liveness), `69-91` (FakeRemote), `93-179` (submit), `188-274` (steps+run), `281-457` (route+message+finalize), `459-758` (browser callers), `760-998` (autonomous), `1000-1075+` (stop); `tasks/router.py:27-332`; `bridge_config.py:32-70`.
- Permissions: `permissions/store.py:21-58`.
- Agent: `agent/registry.py:46-97`; `agent/planner.py:35-72`; `agent/router.py:32-70`; `agent/executor.py:49-103`.
- Connections: `connections/router.py:27-91`; `service.py:58-344`; `store.py:18-111`.
- Scheduling: `scheduling/schedule.py:32-173`; `scheduling/store.py:17-76`; `routers/schedule.py:36-95`.
- Research: `research/service.py:26-109`; `research/router.py:26-71`.
- Health: `routers/health.py:20-81`.
- Desktop ownership: `desktop/gate.py:56-98`; pilot `workflows/notepad_pilot.py:85-180`.
- Env/config discovery: grep `MIRO_` → `MIRO_BE_DB_DIR`, `MIRO_THREADS_BASE/ATTEMPTS`, `MIRO_BRIDGE_{BASE,INSTANCE,BACKEND_KEY,SESSION,TOKEN}`, `MIRO_BRIDGE_TRUSTED`, `MIRO_ROOT`, `MIRO_REA_VIDEO_PYTHON`, `MIRO_ADAPTER_BASELINE`, `MIRO_ALLOW_UNVERIFIED_ACTOR`, `MIRO_BE_MIGRATE_STORES/FORCE`, `MIRO_YOUTUBE_ACCOUNTS`, `MIRO_STUDIO_ROOT`, `MIRO_TTS_ENGINE`, `MIRO_DUBTOOL_ROOT`, `MIRO_NLLB_MODEL/TOKENIZER`.
- Baseline git: branch `ui/port-prototype-v2`, HEAD `85bc426780c66887c518fdb241b19b0545dd73a4` (xác minh qua `git rev-parse`); working tree bẩn (nhiều FE/docs modified + untracked, xem `git status`).

## 15. Coverage Report

- Đã đọc trực tiếp (full/toàn file): main, app, config, models, http_errors, storage/db, storage/registry, tasks/models, tasks/router, tasks/bridge_config, permissions/store, agent registry/planner/router/executor, connections router/service/store, scheduling schedule/store, routers health/schedule/__init__, desktop/gate, research/service/router — khoảng 28 files, là lõi phạm vi core.
- Mới khảo sát (chưa đọc sâu): `tasks/service.py` dòng 1076+ (restart/resume tail), FE wiring, workers/, services/, media/studio/platforms/publishing/threads/eye/browser chi tiết (thuộc agent khác).
- Chưa nghiên cứu: test execution (chỉ liệt kê file), runtime boot thực tế, cloud/infra descriptors, multi-tenant (không tồn tại trong core đã đọc), workspace/project boundary enforcement (chỉ là string field, không bảng/quyền).
- Tuyên bố trung thực: **không bao phủ toàn bộ** — mới bao phủ lõi lifecycle + tasks + permissions + agent + connections + scheduling + research + desktop-gate ở mức source-direct; các domain liên kề cần agent chuyên trách đối chiếu. Mọi ACCEPTED đều để trống (không nghiệm thu trong phiên này).
