# 06 — Tasks, Jobs, Scheduling & Execution — Capability Inventory

- Branch/HEAD (baseline cứng): `ui/port-prototype-v2`, `85bc426780c66887c518fdb241b19b0545dd73a4` (xác nhận bằng `git rev-parse`; `git status` có file khác nhưng không đụng phạm vi này)
- Trạng thái verify M3 (tham khảo, đã đối chiếu code): `docs/verify/verify-foundation.md` ghi M3-phần-1 ĐẠT (T1–T7), Desktop M3 ĐẠT (D1–D6), b2afcdb ĐẠT (R1–R5), da43241 ĐẠT (T1–T4 P0), 91aac73 ĐẠT (P4/P5), 841e5ab ĐẠT (D1/D2/L1/T5, 214 passed), Slice 04 ĐẠT (449 passed). Không coi verify là sự thật — mọi tuyên bố dưới đây đều đọc từ code trực tiếp.
- Nguồn chính: `apps/backend/src/miro/tasks/{models,service,router,bridge_config}.py`, `apps/backend/src/miro/storage/db.py` (TaskStore), `apps/backend/src/miro/scheduling/{schedule,store}.py`, `apps/backend/src/miro/routers/schedule.py`, `apps/backend/src/miro/permissions/store.py`, `apps/backend/src/miro/publishing/publisher.py` (`run_batch`, scheduler gate), `apps/backend/src/miro/main.py` (wiring/boot), FE `apps/web/src/app/tasks-live/`, `tasks/`, `schedules/`, `hooks/data/useRuntime.ts`, `lib/services/runtime.service.ts`.

## 1. Task model & lifecycle / state machine

- `TaskStatus` (`tasks/models.py:22-30`): `queued | running | stop_requested | stopped | completed | awaiting_review | needs_attention`. `TERMINAL = {stopped, completed, awaiting_review}`; `ACTIVE = {queued, running, stop_requested}` (`models.py:32-37`).
- `TaskRecord` (`models.py:125-141`): `id (task-<12hex>), request_id, fingerprint (sha256 payload), status, revision=1, error{code,message}, pending_mutation{item,step}|None, worker_stopped, worker_owner{pid,created_at}, retry_count, stop_grace_seconds=10.0, items[]`.
- `TaskItem` (`models.py:104-110`): `{title, project_id, status=pending→completed, checkpoints{step: TaskCheckpoint{step, revision, result}}}`.
- Chuyển trạng thái thực tế trong code:
  - `submit → QUEUED` (`service.py:164-179`); router auto-fire `run()` nếu còn queued (`router.py:32-33`).
  - `run: QUEUED/RUNNING → RUNNING → COMPLETED`, hoặc `→ NEEDS_ATTENTION + error` khi `TaskConflictError`, hoặc `AGENT_EXECUTION_ERROR` khi exception lạ (`service.py:230-274`).
  - Browser-task finalize: `ok → COMPLETED`, fail → `NEEDS_ATTENTION` (`_finalize_browser_task`, `service.py:431-456`) — sửa lỗi cũ "giữ queued mãi".
  - `request_stop: * → STOP_REQUESTED` (idempotent; terminal → 409 `TASK_NOT_STOPPABLE`) (`service.py:1001-1012`); `acknowledge_worker_stopped: STOP_REQUESTED → STOPPED + worker_stopped=True` (`1014-1023`); `wait_stop` watchdog hết grace → buộc STOPPED (`1025-1050`).
  - `restart`: terminal → trả về nguyên; chủ cũ sống + RUNNING/STOP_REQUESTED → NEEDS_ATTENTION/OWNERSHIP_UNKNOWN; có `pending_mutation` → NEEDS_ATTENTION/REMOTE_RESULT_UNKNOWN; job sạch + recoverable → QUEUED + retry+=1 + `task_recovered`; còn lại → NEEDS_ATTENTION/RESTARTED (`1069-1101`).
  - `resume: NEEDS_ATTENTION → QUEUED` (chỉ khi không pending_mutation, chủ chết, snapshot khớp; reset retry=0 + snapshot mới) (`1103-1129`).
- `awaiting_review` có trong enum nhưng **không có writer nào** trong tasks/service — chỉ terminal-guard. Không có `paused/failed/cancelled/timeout` riêng; fail gộp vào `needs_attention + error.code`.

## 2. Submit: idempotency, fingerprint, dedupe

- Idempotent theo `request_id`: trùng request_id + cùng fingerprint → trả record cũ; khác fingerprint → 409 `REQUEST_ID_CONFLICT` (`service.py:149-156`).
- Fingerprint = sha256 toàn payload (`service.py:150-152`).
- Dedupe revision-level (port dubtool `_start_render`): `_dedupe_key = sha256(projects + remote.revision + preview=handoff)` (`service.py:131-138`); `find_active_by_dedupe` quét `queued/running/stop_requested` (kể cả `stop_requested`, rộng hơn gốc), trả job cũ nhất (`db.py:77-91`). Khác request_id vẫn trả cùng job nếu trùng key.
- Validate submit (`models.py:56-75`): `request_id` regex 80 ký tự, `message` 1–4000, `videos` 1–20, mỗi video đúng 1 trong `source|project_id`, không trùng project trong cùng task.
- Router `POST /tasks` (202) nhận `TaskSubmitRequest`; `POST /tasks/run-message` tự chế `request_id=msg-<uuid>` + 1 video giả từ message (`router.py:185-189, 206-211, 294-297`).

## 3. Execution engine — write-ahead steps pipeline (render pipeline, KHÔNG phải generic job runner)

- `STEPS = (import, track, assemble, apply, render)` (`service.py:94`).
- `_step(record, item, step)`: skip nếu checkpoint đã có → đặt `pending_mutation` + save → `apply` thì check permission trước → `remote.mutate(step, revision)` → checkpoint + xóa marker + save + emit (`service.py:188-224`).
- `run(task_id)`: chỉ từ QUEUED/RUNNING; gán RUNNING + owner mới; lặp items × steps, tôn trọng STOP_REQUESTED giữa chừng; item xong → `completed`; hết → COMPLETED (`service.py:230-257`).
- Remote hiện tại là `FakeRemote` in-memory (`service.py:69-91`): `mutate` bump revision, ném `PROJECT_CHANGED` nếu revision lệch, `REMOTE_RESULT_UNKNOWN` nếu `fail_unknown_on`, TRANSIENT nếu `fail_transient[step]`.
- Approval gate: `_step` apply gọi `permissions.check(task_id, item, scope=edit, revision=remote.revision)`; từ chối → xóa marker, ném lại code gốc (`APPROVAL_REQUIRED/SCOPE_DENIED/STALE_REVISION`) → run ghi NEEDS_ATTENTION (`service.py:194-203`).
- Song song: không có worker pool cho tasks pipeline — mỗi `submit` fire-and-forget 1 coroutine qua `app.state.run_task = asyncio.ensure_future` (`main.py:142`, `router.py:33`). Không Semaphore cho tasks (chỉ studio render có `BoundedSemaphore(_MAX_RENDERS=4)` ở `studio/handlers.py:29,58`).

## 4. Browser-task execution (user-facing, production path thật)

- Router tự nhiên → job (`route_message`, `service.py:308-372`): `browser_actor_check` (pattern tài khoản/profile 20), `browser_video` (pattern video đang mở + regex URL `tiktok.com/.../video/\d{5,}`), `browser_search` (keyword trong quote hoặc sau "tìm kiếm tiktok … tổng hợp/thu thập N video", limit 1–12 default 5), else `unsupported/NO_ROUTE_MATCH`.
- Production entry `run_task_message(task_id, tab_id, live_origin, url, grant_epoch, timeout=30)`: emit `task_routed` rồi dispatch theo job_type; NO_ROUTE → NEEDS_ATTENTION (`service.py:374-429`).
- 4 executor, đều fail-closed, đều tôn trọng STOP_REQUESTED, đều persist `evidence` + `error` vào record:
  - `run_browser_actor_check` → `gateway.read_actor_via_bridge` (session/token/backend_key từ `self.bridge`) + lease check optional (`service.py:459-542`).
  - `run_browser_search_check` → `gateway.read_search_via_bridge`, cắt `items[:want]`, thiếu record → `partial=True + missing` chứ không bịa (`544-626`).
  - `run_browser_video_check` → `gateway.read_video_via_bridge`, emit `aweme_id` (`629-688`).
  - `run_research_video_check(url)` → `research.service.analyze_video` trong `asyncio.to_thread` (yt-dlp + media_intel blocking), lỗi → `metadata_only`, không bịa frames (`690-757`).
- Autonomous search Observe→Decide→Act→Verify (`run_browser_autonomous_search`, `service.py:771-998`): đọc `Bridge /tabs`, lọc cùng instance, **loại tab Miro UI (localhost) — BUG-11 guard** (`837-845`); ưu tiên tab caller → tab TikTok → tab bất kỳ; skip navigate nếu đã đúng destination; navigate qua Gateway; OBSERVATION_TIMEOUT → verify lại URL live (act_recovered) thay vì fail ngay; collect tối đa 3 lần với retry các lỗi `SEARCH_NO_RECORDS/SEARCH_RECORDS_UNPARSEABLE/OBSERVATION_TIMEOUT`.
- `search_url_for(keyword)` (`760-770`): chỉ `https://www.tiktok.com/search?q=<quote>`, từ chối keyword rỗng.
- Wiring Bridge (`tasks/bridge_config.py:32-70`, `main.py:112-141`): env `MIRO_BRIDGE_*` + file `.miro-runtime/bridge-trusted.json` (map Profile 20 → instance_id); `load_bridge_config` trả `auth` riêng cho trusted caller; `main` gắn vào `task_service.bridge`; thiếu backend_key/instance → `BRIDGE_WIRING_INCOMPLETE` fail-closed; `GET /tasks/runtime/status` redact credential, đọc Bridge `/tabs` read-only (`router.py:62-91`).

## 5. Retry / timeout / backoff

- Retry pipeline (`service.py:30-39, 204-220`): chỉ `TRANSIENT_CODES = {REMOTE_TIMEOUT, CONNECTION_ERROR, TAB_LEASE_BUSY, DEPENDENCY_UNAVAILABLE, REMOTE_RATE_LIMITED, REMOTE_502/503/504}` + step `SAFE_RETRY_STEPS={import,track,assemble}` (mutation `apply/render` không replay) + `MAX_ATTEMPTS=3`; backoff đồng bộ `min(2^(n-1),30)` bằng `time.sleep` (giữ thread — verify ghi nhận chấp nhận được, P2); mỗi retry `retry_count+=1` + emit `step_retry`.
- RECOVER budget job-level (`service.py:1057-1067`): `RECOVER_BUDGET=3`, `_recoverable` = không pending_mutation + chủ chết + `retry_count < 2` + có snapshot.
- Timeout: `stop_grace_seconds=10.0` default (`models.py`, `service.py:97`); `wait_stop` poll 0.05s tới deadline; Bridge calls `timeout=30` (actor/search/video), read_current_url 20/25s; `wait_observation` deadline + `_is_cancelled` callback (`bridge_transport.py:178-188`); autonomous collect 3 attempts. Không có deadline tổng cho `run()` pipeline.
- Studio pipeline riêng (`studio/pipeline.py:879-888,1039`): `retry_delays=(0.1,0.2,0.4), max_attempts=3`, chỉ `IDEMPOTENT_RETRY_STEPS` được retry đầy budget.

## 6. Cancel / stop 2 pha / restart / resume / recover

- Stop 2 pha (`service.py:1000-1050`, router `POST /{id}/stop|worker-stopped|wait-stop`): pha 1 `request_stop` idempotent (đã STOP_REQUESTED → trả về; terminal → 409); pha 2 worker ack → STOPPED; watchdog `wait_stop(grace)` poll → buộc STOPPED + `forced=True`. Event `stop_requested/worker_stopped`.
- Restart không replay mù (`1069-1101`): xem §1. Red-test verify: chủ sống → BLOCKED, chủ chết → RECOVER sạch.
- Resume (`1103-1129`): chỉ NEEDS_ATTENTION, không pending_mutation, chủ chết, snapshot khớp → QUEUED + retry=0 + snapshot mới; timeline đổi → 409 CHECKPOINT_STALE; chủ sống → OWNERSHIP_UNKNOWN.
- Auto-RECOVER (T5): job sạch + còn budget + chủ chết → QUEUED + retry+=1 + event `task_recovered` (`1085-1095`).
- Router còn: `GET /{id}`, `GET /{id}/events?limit&after`, `POST /{id}/approve?item&scope&revision`, `POST /{id}/revoke?item` (`router.py:94-332`).

## 7. Checkpoints / snapshots / idempotency / progress

- Checkpoint per (item, step): `{step, revision, result}` persist trong record_json; `_step` skip khi đã có → resume không làm lại bước xong (`service.py:188-191, 221-224`).
- Snapshot signature = sha256(projects + remote.revision) lưu lúc submit, refresh lúc resume/recover thành công; resume so sánh → CHECKPOINT_STALE (`service.py:140-147, 1117-1126`).
- `pending_mutation{item,step}` là write-ahead marker: tồn tại khi crash giữa mutate → restart/resume từ chối replay (`REMOTE_RESULT_UNKNOWN`), phải reconcile tay.
- Events append-only SQLite `events(task_id, sequence UNIQUE)` (`db.py:19-29,69-75`); `_emit` lấy `max(seq_memory, seq_DB)+1` + catch `IntegrityError` đọc lại max → idempotent qua restart instance (`service.py:109-124`, verify R2).
- Progress quan sát: không có % progress; tiến độ = `items[].status` + `checkpoints` + event stream (`task_created/started/routed/browser_*_started/completed/failed/step_retry/task_blocked/completed/recovered/restarted/resumed/stop_requested/worker_stopped`). Events paginated (`GET events?limit≤1000&after=seq`).

## 8. Permissions / approval (human-in-the-loop)

- `permissions/store.py:31-58`: `grant(task,item,scope,revision) → Approval{scope,revision,approved_by,approved_at}` (RAM-only — mất sau restart BE, FE ghi chú rõ); `revoke` đánh `revoked=True`; `check` ném `APPROVAL_REQUIRED/SCOPE_DENIED/STALE_REVISION` (revision-gated: duyệt N không dùng cho N+1).
- Chỉ bước `apply` check `scope=edit` (`service.py:194-203`); từ chối ở apply giữ DB ngoài running/pending (verify R1).
- FE TaskDetail có form approve (item/scope/revision) + revoke, cảnh báo RAM-only (`tasks-live/[id]/page.tsx:157-236`).

## 9. Scheduling — day-plan (không phải cron daemon)

- Không có cron/daemon/queue worker chạy nền cho tasks: không tìm thấy `celery/arq/apscheduler/crontab/interval` trong backend; schedule duy nhất là **day-plan xuất bản Threads** — module tính toán thuần + file JSON, caller-driven.
- `scheduling/schedule.py`: `build_slot_times` (chia đều window, TZ Asia/Ho_Chi_Minh UTC+7); `build_day_plan(date, policy, carryover, new_items)` — carryover ưu tiên giữ task_id, cắt theo `daily_cap`, dư vào `storage`, kèm `reconcile_queue=[]`; `due_slots` chỉ `pending` đến hạn (late boot không burst); `record_submit_unknown` (slot → `unknown_pending_reconcile`, giữ slot tính vào cap) / `mark_slot_verified`; `consecutive_unknowns/should_auto_pause(threshold=2)`; `boot_action(was_clean_shutdown, policy.status)` → `rebuild|respect`; `select_due_intents` — paused outrank mọi slot (lý do PAUSED), không slot → NO_SLOT, chưa đến hạn → NOT_DUE, slot non-pending → SLOT_<STATE>.
- `scheduling/store.py`: `threads-day-plan.json` dưới `MIRO_BE_DB_DIR` (default `C:\Miro\var`); `ensure_day_plan` (respect giữ plan cùng ngày, rebuild khi cần) + `touch_unknown/touch_verified` persist sau mỗi mutate; atomic write tmp→replace.
- Router `routers/schedule.py`: `POST /schedule/ensure{policy,new_items,carryover,date_str,was_clean_shutdown}` (bind vào `threads_publisher.day_plan`, trả `{action,date,slots,pending,status}`); `GET /schedule/day-plan` (memory trước, file sau, 404 NO_DAY_PLAN); `PATCH /schedule/day-plan/status{active|paused}`.
- Boot wiring (`main.py:204-210`): khởi động nạp plan đã persist vào publisher (respect mặc định). `Publisher.run_batch` gọi `select_due_intents` trước mọi intent — deferred trả `DEFERRED_TO_GROUP_RECONCILE` (`publisher.py:686-701`).
- Recurring workflows: chỉ mock FE (`SchedulesPage` tab "Lịch định kỳ" đọc `useMiroScenario().workflows`, hiển thị `Cron: …/Manual`; không có backend cron tương ứng). Missed-run policy hiển thị "Manual Confirm Required", Overlap "Single Lease Lock" — là label FE, enforcement thật nằm ở lease/guard bên publishing.

## 10. Persistence & crash recovery

- `TaskStore` SQLite WAL + busy_timeout 5s (`db.py:33-47`); `record_json` giữ toàn bộ record (kể cả evidence/error/owner/retry/snapshot/dedupe_key); `upsert_task` ON CONFLICT(id) update; `recent(limit)` ORDER BY created_at DESC.
- DB path `MIRO_BE_DB_DIR/tasks.db` default `C:\Miro\var\tasks.db` (`main.py:95-108`); shutdown flush đúng (`_lifespan`, `main.py:37-64`).
- Khởi động lại: task + event còn nguyên (verify Slice 04 live); `restart()` trên cùng DB không trùng sequence (verify R2); registry/connections persist JSON (`platforms-registry.json`, `connections-accounts.json`) — xem R3/R4.
- Không có quét startup tự recover tasks dở (chỉ media_intel sweep workspace). Job RUNNING lúc crash sẽ ở RUNNING với owner chết → lần `restart` đầu tiên RECOVER/RESTARTED theo `_recoverable`.

## 11. Concurrency / ownership / leases

- `worker_owner{pid, created_at(psutil)}` gán mỗi submit+run (`_current_owner`, `service.py:42-50`); `_owner_alive` so cả create_time, fail-closed (trừ NoSuchProcess) (`53-66`).
- Single-owner cho browser tab nằm ở `browser/lease_store` (TTL ≤1800s) + `gateway` CLAIM fence; tasks chỉ check lease optional khi `bridge.require_lease` (`service.py:483-494`). Revoke account → invalidate lease qua hook (`bind_revoke_to_leases`, verify P5).
- Studio render giới hạn `BoundedSemaphore(4)` (`studio/handlers.py:58`); tasks pipeline không giới hạn đồng thời — N submit = N coroutine.

## 12. Results / evidence / notifications

- Kết quả: `record.evidence` (actor/search/video/research) + `items[].checkpoints[].result` + `status/error`. Không có result store riêng, không webhook/email/telegram/push — notification duy nhất là FE poll (`useBeTask/useBeEvents` 1.5–2s) + `GET /tasks/runtime/status` đếm tasks/tabs/wiring.
- FE `tasks-live/page.tsx`: form giao việc (message/tab_id/limit/video URL), route hiển thị, list tasks poll 2s, link detail. `tasks-live/[id]/page.tsx`: status/revision/error/evidence (cắt 500 chars), nút stop/wait-stop(10s)/restart/resume/approve/revoke, event log `#seq · type · timestamp · data`. FE cũ `tasks/` + `api/tasks/*` là BFF proxy song song — luồng Slice 04 dùng `/api/tasks/...` rewrite về BE.
- `GET /tasks` (compat alias của `/recent`) + `GET /tasks/recent?limit` read-only (`router.py:39-60`).

## 13. Timeouts & long-task theo dõi

- Không có progress % hay ETA; long-task browser theo dõi qua `wait_observation` + cancel callback + event `browser_*_started/completed/failed`, watchdog stop cho pipeline tasks.
- Research video chạy `to_thread` để không treo event loop (`service.py:711-713`).

## 14. Cái KHÔNG có (giới hạn trung thực)

- Không cron daemon / recurring scheduler backend / interval trigger / timezone scheduler ngoài day-plan Threads; không priority queue, không DAG/dependencies giữa tasks, không delay/schedule-at, không worker pool riêng, không DLQ, không webhook/notification ngoài poll, không SLA/timeout tổng cho run(), không UI timeline/Gantt — FE chỉ list + detail + events.
- `awaiting_review` không có producer; `revision` không bump trong tasks pipeline; `use_ai/handoff/description/tags/language` trong submit schema chưa dùng trong service.
- Approval RAM-only mất sau restart; `_persist nuốt OSError` (verify P-R3); retry `time.sleep` giữ thread (verify P2).

## 15. Source Evidence (đường dẫn + dòng)

- Lifecycle/status: `apps/backend/src/miro/tasks/models.py:22-37,125-141`; chuyển trạng thái `apps/backend/src/miro/tasks/service.py:230-274,431-456,1001-1050,1069-1129`.
- Submit/dedupe: `service.py:131-179`; store `storage/db.py:49-91,101-110`.
- Write-ahead: `service.py:188-224`; FakeRemote `69-91`; permission gate `194-203`, `permissions/store.py:31-58`.
- Retry: `service.py:30-39,204-220`; RECOVER `1053-1067,1085-1095`.
- Router tasks: `tasks/router.py:27-332` (submit/run-message/run_task_message flow `161-309`, stop/restart/resume/approve `120-332`, runtime/status `62-91`).
- Bridge wiring: `tasks/bridge_config.py:32-70`; `main.py:112-148,164-215`.
- Browser executors: `service.py:459-757`; autonomous `771-998` (BUG-11 guard `826-845`); route `308-372`.
- Schedule: `scheduling/schedule.py:31-173`; `scheduling/store.py:17-76`; `routers/schedule.py:36-95`; gate `publishing/publisher.py:686-701`.
- FE: `apps/web/src/app/tasks-live/page.tsx`, `tasks-live/[id]/page.tsx`, `schedules/page.tsx`, `features/schedules/SchedulesPage.tsx`, `hooks/data/useRuntime.ts:1-151`, `lib/services/runtime.service.ts:94-171`.
- Verify tham khảo: `docs/verify/verify-foundation.md` (M3 T1-T7, D1-D6, R1-R5, P0 T1-T4, P4/P5, T5, Slice 04).

## Capability Inventory (Tasks/Jobs/Scheduling)

| # | Capability | Trạng thái | Bằng chứng |
|---|---|---|---|
| T-01 | Submit idempotent (request_id + fingerprint) | CÓ | `service.py:149-156` |
| T-02 | Dedupe revision-level job active | CÓ | `service.py:131-138`, `db.py:77-91` |
| T-03 | State machine queued/running/stop_requested/stopped/completed/needs_attention (+awaiting_review khai báo) | CÓ (awaiting_review không producer) | `models.py:22-37`, `service.py:230-274` |
| T-04 | Write-ahead steps + checkpoint skip + pending_mutation guard | CÓ | `service.py:188-224` |
| T-05 | Retry TRANSIENT read-only + backoff + budget 3 | CÓ | `service.py:30-39,204-220` |
| T-06 | Stop 2 pha + watchdog buộc STOPPED | CÓ | `service.py:1000-1050` |
| T-07 | Restart liveness-guard + auto-RECOVER có budget | CÓ | `service.py:1059-1101` |
| T-08 | Resume snapshot-guard (CHECKPOINT_STALE) | CÓ | `service.py:1103-1129` |
| T-09 | Approval revision-gated (RAM-only) + revoke | CÓ (mất sau restart) | `permissions/store.py`, `service.py:194-203` |
| T-10 | Events append-only + idempotent seq qua restart | CÓ | `service.py:109-124`, `db.py:69-99` |
| T-11 | Route message tự nhiên → actor/search/video/research | CÓ (rule-based, không LLM planner) | `service.py:276-372` |
| T-12 | Browser executors + autonomous O→D→A→V + BUG-11 guard | CÓ | `service.py:459-998` |
| T-13 | Day-plan schedule (slot/cap/carryover/pause/reconcile) | CÓ (Threads-only, caller-driven, không cron daemon) | `scheduling/schedule.py`, `store.py`, `routers/schedule.py` |
| T-14 | Recurring/cron backend, DAG, priority, delay-at, DLQ, webhook notify | KHÔNG | grep toàn `miro/` không có implementation |
| T-15 | Progress % / ETA / Gantt | KHÔNG (chỉ checkpoints + events poll) | `tasks-live/[id]/page.tsx:242-265` |
| T-16 | FE điều hành (giao việc, stop/wait/restart/resume/approve, events, day-plan ensure/pause) | CÓ | `tasks-live/`, `schedules/`, `useRuntime.ts`, `runtime.service.ts` |

## Coverage Report

- Đã đọc trực tiếp: tasks models/service/router/bridge_config toàn bộ; storage/db.py (TaskStore); scheduling schedule.py + store.py toàn bộ; routers/schedule.py toàn bộ; permissions/store.py toàn bộ; main.py wiring/boot; publisher run_batch gate (§660-701); FE tasks-live (list+detail), schedules page + SchedulesPage, useRuntime hooks, runtime.service.
- Đối chiếu verify-foundation M3/Slice 04: khớp hành vi code hiện tại (state machine, retry budget, stop watchdog, recover, dedupe, day-plan). Không dùng verify thay code.
- Chưa đọc sâu (ngoài phạm vi, ghi nhận): `studio/pipeline.py` retry chi tiết, `browser/*` lease/gateway internals, `publishing/publisher.py` phase B reconcile, `threads/flow.py` approval queue, test files tasks/schedule (chỉ dùng verify-foundation làm tham khảo).
- Không sửa code; chỉ ghi file này.
