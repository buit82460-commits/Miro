# WS02 — Gateway, Channels & Remote Interaction

Workstream: DeerFlow Master System Atlas — WS02 (Gateway, Channels, Remote interaction)
Snapshot cứng: `C:\Miro\repos\deer-flow @ 5f513a64ace8da64278fc3f6592024cfce7f960e` (main).
Ngày khảo sát: 2026-11-30. Không pull/checkout. Không sửa code.

Phạm vi: `backend/app/gateway/` (FastAPI app, routers, auth, SSE/streaming, webhook GitHub, Live Browser WS), `backend/app/channels/` (provider IM, MessageBus, ChannelManager, ChannelService), tương tác remote (langgraph-sdk loopback, nội bộ internal-auth), cross-system gateway↔agent-runtime↔frontend streaming.

Source-first: README/docs chỉ là tham chiếu. Kết luận dưới đây đều trỏ file+symbol+lines tại commit trên. Trạng thái evidence: IMPL = đã đọc code; REG = có đăng ký/mount; TEST = có test file; RUNTIME/E2E = chưa chạy (ngoài phạm vi subagent, cần Checker chạy `make test`).

---

## 1. Files/symbols đã đọc (evidence trực tiếp)

Gateway core:
- `backend/app/gateway/app.py:1141` `create_app()`, `:1551 app = create_app()`; mount routers `:1379-1500` (~40 `include_router`); `github_webhooks` mount có điều kiện `:1500` (fail-closed khi thiếu secret).
- `backend/app/gateway/app.py:661-858` `lifespan`/`_gateway_lifespan`: thứ tự startup/shutdown (runs, extensions, MCP, sandbox), channel service khởi động sau scheduler recovery (`:856-858`).
- `backend/app/gateway/deps.py` — `langgraph_runtime` (`:857`), `get_stream_bridge`, `get_run_manager`, `get_run_store`, `get_checkpointer`, `get_thread_store`, `get_current_user*`; `_channel_leader_lease` (`:301`), `enabled_channel_transport_providers` (`:309`).
- `backend/app/gateway/sse_headers.py:15` `sse_response_headers()` — `Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no`, `Content-Location` cho run.
- `backend/app/gateway/auth_middleware.py:38-48,64-73` `_PUBLIC_PATH_PREFIXES` (có `/api/webhooks/`), `AuthMiddleware` fail-closed; `backend/app/gateway/request_path.py`, `csrf_middleware.py`, `trace_middleware.py`, `internal_auth.py` (`create_internal_auth_headers`, `get_trusted_internal_owner_user_id`), `auth_disabled.py`, `authz.py` (`require_permission`, `require_cancel_permission_if`, `authorize_model_use`), `persistent_writes.py::run_drained_write`.
- `backend/app/gateway/AGENTS.md`, `backend/app/gateway/routers/AGENTS.md` (đã đọc toàn bộ — trust boundary, run admission, router rules).

Routers (46 prefix, grep `APIRouter(prefix` trên `routers/`):
- Threads/lifecycle: `routers/threads.py:115` `/api/threads` (CRUD, state, history, branch, goal, compact, delete); `routers/runs.py:31` `/api/runs` (stream/wait/messages/feedback); `routers/thread_runs.py:96` `/api/threads` (runs create/stream/wait/cancel, regenerate, tool-approvals, run-inputs); `routers/assistants_compat.py:21` `/api/assistants` (LangGraph compat search/get/graph/schemas).
- Streaming/SSE: `routers/thread_runs.py:1134` `POST /{thread_id}/runs/stream` → `StreamingResponse(sse_consumer(...))` (`:1168-1181`); `POST /{thread_id}/runs/wait` (`:1184`); `POST /{thread_id}/runs` create (`:1116`); `GET /{thread_id}/tool-approvals`, `POST .../tool-approvals/{request_id}`, `DELETE .../grants`; run-input routes (`:117-158`); `routers/runs.py:40,61` `POST /api/runs/stream|/wait`.
- Auth: `routers/auth.py:47` `/api/v1/auth` (login/register/logout/me/PATs/OAuth); `auth/` package (local_provider, oidc, pat, jwt, session_cookie, login_throttle); `routers/admin_users.py:33`, `routers/user_preferences.py:14`, `routers/channel_connections.py:31` + `channels.py:14` + `im_notification_preferences.py:9` (`/api/channels...`).
- Webhook: `routers/github_webhooks.py:42` `/api/webhooks`, `POST /api/webhooks/github`; HMAC-SHA256 `_get_webhook_secret` (`:61`), fail-closed mount, `_KNOWN_EVENTS` (`:49-58`: ping/issues/issue_comment/pull_request/...).
- Remote/browser WS: `routers/browser.py:19` `/api`, `router.websocket("/threads/{thread_id}/browser/stream")` (`:214`), `_authenticate_ws` (`:118`), `_ws_origin_allowed` (`:150`); `browser_capability.py`, `langgraph_studio.py`, `langgraph_auth.py`.
- Phụ trợ đã liệt kê qua grep: agents, artifacts, mcp(+agent_auth/tasks/user_oauth/personal), memory, models, managed_models, skills(+mutations), subagents(+batches), scheduled_tasks, search, shares, projects(+documents/thread-files), trash, uploads, suggestions, input_polish, voice_input, feedback, coordination, console, features, integrations, knowledge, capabilities, channel_connections, thread_activity, plugins.

Channels:
- `app/channels/AGENTS.md` (đọc toàn bộ — shared loop, allowlist stream, leader lease, stop-timeout, dedupe, proactive...).
- `channels/base.py:124` `class Channel` (start/stop/send abstract; `send_file`, `send_notification` `:192`, `send_group_notification_for_owner` `:235`, `_send_with_retry` `:245`); `:71 shutdown_private_loop`, `:95 abort_connection_transport`, `:113 _ThreadsafeSubmission`.
- `channels/service.py:33` `_CHANNEL_REGISTRY` (10 providers: buzz/dingtalk/discord/feishu/github/qq/slack/telegram/wechat/wecom); `:47 _CHANNEL_CREDENTIAL_KEYS`; `:62 _UNARBITRATED_PROVIDERS={"github"}`; `:77 enabled_transport_providers()`; `ChannelService` lifecycle (`stop()` retry, generation fence).
- `channels/manager.py:1` `ChannelManager` — Gateway client qua `langgraph_sdk` (`:342-361` build client, mirror `get_client`); `runs.wait`/`runs.create` (`:887-889`, `:2138`); `CHANNEL_RUN_ON_DISCONNECT="continue"` (`:124`); `Idempotency-Key` `channel-inbound:v1:` (`:132-136`); `STREAM_MODES=["messages-tuple","values"]` (`:112`), `MESSAGE_STREAM_EVENTS` (`:113`); assistant-allowlist publish.
- `channels/message_bus.py` `MessageBus`, `InboundMessage/OutboundMessage`, `HUMAN_INPUT_REQUEST/RESPONSE_METADATA_KEY`, `INBOUND_FILE_CONTENT_KEY/_CLEANUP_KEY`, `DEFAULT_INBOUND_QUEUE_MAXSIZE=1000` (`:20`).
- `channels/capabilities.py:20` `CHANNEL_CAPABILITIES` — streaming: buzz/feishu/telegram/wecom=true; proactive: feishu/qq/wechat/wecom=true; group: feishu/qq/wecom=true; github/dingtalk/discord/slack=false/false.
- Provider modules: `telegram.py`, `feishu.py` (+`feishu_card_interaction.py`, `feishu_run_policy.py`), `wecom.py`, `wechat.py` (+`wechat_qr_login.py`), `discord.py`, `slack.py`, `dingtalk.py`, `qq.py`, `buzz.py` (+`buzz_nostr.py`, `buzz_seen_events.py`, `buzz_run_policy.py`), `github.py`; infra: `store.py`, `dedupe_store.py`, `runtime_config_store.py`, `run_policy.py`, `allowed_users.py`, `commands.py`, `connection_identity.py`, `credential_staging.py`, `goal_status.py`, `leadership.py`, `notification_groups.py`, `reply_locale.py`, `inbound_files.py`, `sandbox_files.py`, `leadership.py`, `dedupe_store.py`.
- GitHub phía gateway: `gateway/github/` (`app_auth.py`, `dispatcher.py::fanout_event`, `identity.py`, `prompts.py`, `registry.py`, `run_policy.py`, `triggers.py`); `channels/github.py` (outbound log-only theo AGENTS.md).

Cross-system:
- Agent runtime nhúng trong Gateway: `deps.py:857 langgraph_runtime` (StreamBridge/RunManager/checkpointer/store); `contracts/run_event_stream_contract.json` + `docs/RUN_EVENT_STREAM.md` (chưa đọc sâu — thuộc WS khác, chỉ ghi nhận).
- Frontend: `frontend/src/core/threads/hooks.ts:2413 useStream(...)` (langgraph-sdk react), e2e `chat.spec.ts` route `**/runs/stream`; `frontend/src/AGENTS.md:22` "Creating a run is not retried".

Tests (tồn tại, chưa chạy): `test_channels*.py`, `test_<provider>_channel*.py` (telegram/feishu/wecom/qq/dingtalk/discord/slack/wechat/buzz/github), `test_channel_*.py` (leadership/lease/dedupe/config/intake/stream-errors...), `test_thread_run_*.py`, `test_gateway_*.py`, `blocking_io/test_channel*.py`, `test_channel_capabilities.py` (giữ sync registry↔capabilities↔class).

---

## 2. Cây phân rã L0–L8

- L0 DeerFlow System → L1 API & Messaging Plane (Gateway + Channels).
- L2: (a) Gateway HTTP/WS Surface; (b) Gateway Auth & Trust Boundary; (c) Run Streaming & Run Admission; (d) IM Channel Adapters; (e) Remote Interaction (webhook/GitHub App/Live Browser); (f) Lifecycle & Multi-worker Ops.
- L3:
  - (a): FastAPI `create_app` + 46 router prefixes; LangGraph-compat (`/api/threads`, `/api/runs`, `/api/assistants`); console/plugins/integrations phụ trợ.
  - (b): AuthMiddleware fail-closed + public prefixes; CSRF/session-cookie/PAT/internal-auth; `authz.require_permission`; server-owned strip (context/config/metadata), owner scoping, thread-id validation.
  - (c): `POST runs` / `runs/stream` (SSE) / `runs/wait`; StreamBridge bounded buffer + `gap` event; Idempotency-Key scope owner+thread; `require_cancel_permission_when_action`; `Content-Location` CORS-exposed.
  - (d): `ChannelService` (registry 10 providers, lazy import, credential keys, leader-lease arbitration trừ github) → `ChannelManager` (langgraph-sdk loopback client, runs.create/wait, on_disconnect=continue, idempotent inbound) → `MessageBus` (inbound queue 1000, pub/sub) → provider `Channel` impls.
  - (e): GitHub webhook HMAC router → `dispatcher.fanout_event` → bus → `GitHubChannel` (log-only outbound; agent dùng GitHub tools); Live Browser WS (`/threads/{id}/browser/stream`, cookie-auth + origin check + shared `authorize_model_use`).
  - (f): lifespan ordering; `reserve_thread_operation`/`reserve_checkpoint_write` (one-writer); run-event `backend: db` cho multi-worker; channel stop-timeout retry; run drain/cancel/takeover/orphan-recovery; persistent writes qua `run_drained_write`.
- L4 (điểm neo quan trọng):
  - Run lifecycle HTTP: create→stream/wait→cancel/takeover; regenerate/edit-regenerate prepare; tool-approvals (HITL); run-inputs submit/retry; thread branch/goal/compact/state/history.
  - Channel inbound pipeline: transport→validate→dedupe→connect-code→allowlist→binding lookup→upload pipeline→run admission (idempotency)→stream consume (allowlist assistant types)→outbound send (retry) → dedupe release sau final reply.
  - Outbound/notification: outbox scheduler→`send_notification[_for_owner|group]`→capability gate (test sync 3 nơi).
- L5–L8 (triển khai trong từng provider/router): L5 transport (polling/long-poll/websocket/webhook/SDK); L6 mapping message (text/chunk/edit/card/button → Inbound/Outbound); L7 policy (allowlist/connect-code/run-policy/goal-handoff/locale); L8 hardening (retry/backoff 429/Retry-After, file fallback Telegram, size/host validation media, secret masking logs, file-lock đa worker, await_drained writes).

---

## 3. Capability inventory (DF-CAP-xxx)

| ID | Capability | Evidence (file:symbol:lines@5f513a6) | Trạng thái |
|---|---|---|---|
| DF-CAP-001 | FastAPI Gateway composition (40+ routers mount, fail-closed webhook) | `gateway/app.py:create_app:1141`, `include_router:1379-1500`, `github_webhooks` cond `:1500` | IMPL+REG (TEST qua `test_gateway_*.py`, RUNTIME chưa chạy) |
| DF-CAP-002 | Session/JWT/PAT/OIDC auth + fail-closed middleware | `gateway/auth_middleware.py:AuthMiddleware:75`, `_PUBLIC_PATH_PREFIXES:38`; `routers/auth.py:47`; `auth/*.py` | IMPL+REG+TEST (`test_auth*.py`) |
| DF-CAP-003 | CSRF + WS origin defense + internal-auth | `gateway/csrf_middleware.py`, `routers/browser.py:_ws_origin_allowed:150`, `gateway/internal_auth.py` | IMPL (TEST `test_authorization_*.py`, E2E chưa) |
| DF-CAP-004 | Thread CRUD/state/history/branch/goal/compact/delete | `routers/threads.py:router:115`, `create_thread:1019`, `_delete_thread_data_with_reservation:839` | IMPL+REG+TEST (acceptance `test_workflow_gateway_acceptance.py`) |
| DF-CAP-005 | Run create/stream(SSE)/wait/cancel + gap + idempotency | `routers/thread_runs.py:stream_run:1136`, `wait_run:1184`, `_scope_http_run_idempotency_key:184`; `sse_headers.py:15`; `routers/runs.py:40,61` | IMPL+REG+TEST (`test_thread_run_*.py`) |
| DF-CAP-006 | LangGraph-compat surface (assistants/runs/threads) cho SDK + Studio | `routers/assistants_compat.py:21`; `gateway/langgraph_studio.py`, `langgraph_auth.py`; frontend `hooks.ts:2413 useStream` | IMPL+REG (tích hợp frontend: IMPORT, chưa E2E ở đây) |
| DF-CAP-007 | Live Browser WebSocket | `routers/browser.py:browser_stream:215`, `_authenticate_ws:118` | IMPL+REG (TEST chuyên biệt cần Checker xác nhận) |
| DF-CAP-008 | GitHub webhook HMAC + fanout + agent bindings | `routers/github_webhooks.py:42`, `_get_webhook_secret:61`, `_KNOWN_EVENTS:49`; `gateway/github/dispatcher.py:fanout_event` | IMPL+REG+TEST (`test_github_channel.py`) |
| DF-CAP-009 | Channel registry/service lifecycle + leader lease | `channels/service.py:_CHANNEL_REGISTRY:33`, `enabled_transport_providers:77`, `_UNARBITRATED_PROVIDERS:62` | IMPL+REG+TEST (`test_channel_service_*.py`, `test_channel_leader_lease*.py`) |
| DF-CAP-010 | Manager loopback client (runs.create/wait, on_disconnect=continue, idempotent inbound) | `channels/manager.py:CHANNEL_RUN_ON_DISCONNECT:124`, `build client:342`, `runs.create:2138` | IMPL+TEST (`test_channels.py`, intake/backpressure/idempotency suites) |
| DF-CAP-011 | MessageBus pub/sub + inbound file protocol | `channels/message_bus.py:MessageBus`, `INBOUND_FILE_*`, `DEFAULT_INBOUND_QUEUE_MAXSIZE:20` | IMPL+TEST |
| DF-CAP-012 | 10 provider adapters (stream/proactive matrix) | `channels/{telegram,feishu,wecom,wechat,discord,slack,dingtalk,qq,buzz,github}.py`; `capabilities.py:20` | IMPL+REG+TEST (mỗi provider có suite; live `test_qq_channel_live.py` opt-in) |
| DF-CAP-013 | Proactive/group notifications (outbox→capability gate→send_notification) | `channels/base.py:send_notification:192`; `capabilities.py:supports_proactive*:34`; `AGENTS.md` contract | IMPL+TEST (`test_channel_capabilities.py` sync-flag test) |
| DF-CAP-014 | Run admission trust (server-owned strip, owner scoping, cancel-permission split) | `gateway/AGENTS.md` trust boundary; `thread_runs.py:require_cancel_permission_when_action:427`; `threads.py:_strip_reserved_metadata:167` | IMPL (đọc code+guide; TEST ở `test_authorization_*.py`) |

---

## 4. Dependency / execution / data flows

- Dependency: `channels/*` → `langgraph_sdk` → Gateway HTTP (`channels.langgraph_url/gateway_url`, default `http://localhost:8001`, compose `http://gateway:8001`); `app/*` → `deerflow.*` một chiều (harness không import app — `test_harness_boundary.py` CI). Kênh lazy-load qua `_CHANNEL_REGISTRY` import-path strings. Scheduler đọc `capabilities.py` (dependency-free) thay vì import SDK.
- Execution: HTTP request → CORS→Trace→Auth→CSRF middlewares → `require_permission` → handler (`asyncio.to_thread` cho config/file I/O) → RunManager reserve → runtime/stream bridge → SSE (`sse_consumer`, bounded buffer, gap) hoặc `wait` (durable status). IM chiều ngược: platform event → provider adapter → bus → manager (dedupe→bind→upload→admit run với Idempotency-Key) → `runs.wait` giữ suốt run (`on_disconnect=continue`) → consume stream (assistant-allowlist) → `send` (+retry) → release dedupe sau final reply. GitHub: webhook→HMAC→fanout→bus→manager; outbound qua GitHub tools (không qua channel send).
- Data: thread_meta SQL (+incarnation, owner), checkpoint/checkpointer, run store + run-event feed (`run_events.backend: db` cho multi-worker), channel bindings (`channel_thread_bindings`, migration 0038/0042/0044), runtime configs, outbox/notif prefs, uploads/sandbox buckets theo storage-owner, approval store, batch repo. In-process caches/marker (follow-up buffer GitHub, stream buffers, branch sibling pages) không đồng bộ cross-worker — đã được AGENTS.md cảnh báo.

---

## 5. Reusability facts (cho Miro tái dùng)

- `sse_response_headers()` (`gateway/sse_headers.py:15`) — copy nguyên cho mọi SSE endpoint (đã gồm anti-buffering proxy + Content-Location pattern).
- `run_drained_write` (`gateway/persistent_writes.py`) — wrap mọi persistent write chống half-write khi client disconnect.
- `require_permission`/`require_cancel_permission_if` (`gateway/authz.py`) + `strip server-owned keys` pattern (`threads.py:167`, run admission) — mẫu trust boundary hoàn chỉnh.
- `Channel` base (`channels/base.py:124`) + `_send_with_retry`, `_submit_threadsafe_coroutine`, `abort_connection_transport`, `shutdown_private_loop` — khung adapter mới (kèm checklist AGENTS.md: registry+credential+config+lease đồng bộ).
- `CHANNEL_CAPABILITIES` static map (`channels/capabilities.py:20`) + test sync 3 chiều — mẫu capability-gate không kéo SDK.
- Idempotency pattern kép: HTTP (`_scope_http_run_idempotency_key` owner+thread) và channel-inbound (`channel-inbound:v1:` digest + human-msg UUIDv5 namespace) — chống double-run khi redelivery/restart.
- `resolve_outputs_confined_path` (`gateway/path_utils.py`) + `make_safe_user_id`/single-storage-owner — mẫu confine filesystem uploads/artifacts.
- `enabled_transport_providers` + leader-lease arbitration trừ webhook-driven providers — mẫu multi-worker transport ownership.

---

## 6. Limitations (đã xác minh trong code/guide, không suy đoán)

- Multi-worker: in-memory run records/bridges chỉ tồn tại trên worker sở hữu run; stream-join cross-worker 409 trừ khi `run_events.backend: db` (`threads` AGENTS + `thread_runs.py:1162-1166`).
- Channels chia sẻ event loop với HTTP: mọi blocking SDK/file/teardown phải `to_thread`; provider callback từ thread lạ qua `_submit_threadsafe_coroutine` (channels AGENTS).
- `ChannelService.stop()` có thể timeout — instance cũ bị giữ và retry; provider mới phải idempotent stop (channels AGENTS).
- GitHub follow-up buffering process-local; outbound channel log-only; webhook route mount fail-closed (thiếu secret → 404).
- Slack 429: không retry trong SDK, tự chờ `Retry-After` ≤15s trong retry chung, hơn thì bỏ reply (channels AGENTS). Telegram photo fallback chỉ 2 mã lỗi, retry 1 lần dạng document.
- Stream text ra platform là allowlist assistant-types; denylist leak hidden HumanMessage (memory/rewritten turns).
- Goal handoff phải recheck binding sau confirm; `/connect` trước allowlist (code là secret, không echo).
- Docker: `localhost` trong channel URLs trỏ container gateway — compose dùng `http://gateway:8001`.
- Inbound media: chỉ fetch URL/host đã validate, giới hạn size khi stream, token bot không vào log/metadata.
- Branch/replay/compact có nhiều guard (lineage timeout, duration-only skip, write reservation) — logic nặng ở `threads.py:250-458`, `checkpoint_lineage.py`, `run_input*` — thuộc ranh giới WS runtime, WS02 chỉ ghi nhận interface.

---

## 7. Undocumented / orphan / experimental

- `channels/buzz_nostr.py` (Nostr keys/sign/verify thuần, `coincurve` optional) + `buzz_seen_events.py` + relay subscription model channel-scoped — ít tài liệu ngoài 1 đoạn AGENTS.md + `IM_CHANNEL_CONNECTIONS.md#buzz-subscription-model`; cần đối chiếu doc khi tái dùng (candidate undocumented-deep).
- `channels/feishu_card_interaction.py`, `wechat_qr_login.py`, `notification_groups.py`, `goal_status.py`, `sandbox_files.py`, `credential_staging.py`, `feishu_run_policy.py`/`buzz_run_policy.py` + `gateway/github/*_policy|prompts|registry|triggers` — hạ tầng phụ trợ không có test/showcase riêng trong phạm vi đọc; Checker nên grep test-cover từng file.
- `routers/console.py`, `coordination.py`, `features.py`, `integrations.py`, `suggestions.py`, `input_polish.py`, `voice_input.py`, `thread_activity.py`, `skill_mutations.py`, `im_notification_preferences.py`, `capabilities.py`, `channels.py` (status/debug?) — tồn tại + mount nhưng quy tắc nghiệp vụ nằm rải; chưa thấy doc tập trung (candidate orphan-docs).
- `gateway/browser_capability.py`, `artifact_archive.py`, `share_snapshot.py`/`share_fork.py`, `skill_export.py`, `model_discovery.py`, `context_usage.py`, `hitl_approval.py`, `coordination_workers.py`, `coordinator_agent.py`, `extension_agent_runs.py`/`extension_artifacts.py` — module gắn kèm gateway, có thể thuộc WS extension/scheduler; liệt kê để tránh double-count, không kết luận.
- Không phát hiện flag `experimental` tường minh trong phạm vi; `DEER_FLOW_ALLOW_UNVERIFIED_GITHUB_WEBHOOKS=1` là dev-opt-in (không phải experimental code path production).

---

## 8. Component Research Contract (subsystem quan trọng nhất: Run Streaming + Run Admission)

- Đối tượng: `routers/thread_runs.py` (stream_run/wait_run/start_run/idempotency/cancel/approve/input) + `routers/runs.py` + `gateway/sse_headers.py` + `gateway/deps.py` (bridge/manager wiring) + `deerflow/runtime` StreamBridge/RunManager (WS runtime sở hữu impl, WS02 chỉ tiêu thụ interface) + consumer `channels/manager.py` + `frontend hooks.ts useStream`.
- Câu hỏi phải trả lời khi tích hợp: (a) tạo run nào trả `Content-Location` và SDK regex parse ra sao; (b) khi nào reuse trả 409 vs durable status; (c) gap phát khi nào và client resume thế nào; (d) `on_disconnect` mặc định vs `continue` cho IM; (e) cancel cần quyền gì khi kèm `action`.
- Evidence đã có: `:1150-1230` (stream/wait reuse branch), `:427-438` (cancel-permission split), `sse_headers.py:15-27`, manager `:116-142` + `:2138`, frontend `hooks.ts:2413` + e2e `runs/stream` routes.
- Test phải chạy trước khi đụng: `tests -q -k "thread_run or runs_router or stream"` + `make test-blocking-io` (blocking-I/O suite bắt `to_thread`).

---

## 9. Remaining questions (cho Checker/WS khác, không chặn WS02)

1. `routers/channels.py` vs `channel_connections.py` phân chia trách nhiệm status/debug/runtime-config ra sao? (chỉ liệt kê prefix, chưa đọc sâu).
2. `mcp_agent_auth.py` + `mcp_user_oauth.py` + `mcp_tasks.py` thuộc luồng remote-auth nào — WS02 hay WS MCP? Cần phân công để khỏi double-count.
3. StreamBridge bounded-buffer size + `supports_cross_process` flag nằm ở runtime (WS runtime) — WS02 cần số dòng chính xác từ WS sở hữu.
4. `console.py`/`coordination.py` có phải remote-execution surface (agent teams/subagent batches) không — ranh giới với WS subagent/scheduler?
5. Frontend `useStream` throttle/retry config (`hooks.ts:2413`, `stream-throttle/stream-options` tests) — thuộc WS frontend, WS02 chỉ ghi nhận endpoint.

---

## 10. Coverage note

- Đã bao phủ: toàn bộ file listing `gateway/` + `channels/`, AGENTS.md 3 lớp, toàn bộ router prefixes (46), luồng SSE/stream/wait/cancel/idempotency, auth/CSRF/WS-origin/internal-auth public-paths, GitHub webhook verify+fanout, registry/service/manager/bus/capabilities, 10 providers ở mức interface+policy, cross-system gateway→manager→frontend-stream.
- Chưa đọc sâu (ghi rõ, không kết luận): body chi tiết từng provider (`send`/transport internals), `services.py` (187KB), `deps.py` lifespan toàn văn ngoài đoạn grep, `authz.py` full, `mcp*.py` routers, `artifacts/uploads/projects/*` routers, `scheduled_tasks` outbox wiring, runtime StreamBridge/RunManager impl (thuộc WS runtime), docs `RUN_EVENT_STREAM.md`/`AUTH_DESIGN.md`/`THREAD_LIFECYCLE.md` (chỉ tham chiếu).
- Không chạy test/runtime/E2E (đúng nguyên tắc snapshot-read-only của task). Đề nghị Checker chạy: `cd backend && python -m pytest tests -q -k "gateway or router or auth or run_manager or channel"` + `make test-blocking-io`.
- Không sửa code DeerFlow/Miro, không side-effect ngoài việc ghi file báo cáo này.
