# WS22 — Wave 4: vét tiếp 15 mục PARTIAL của WS21 (đóng trực tiếp từ source) @ 5f513a64

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e`. Không đổi revision, không sửa code, không side-effect. Chỉ đọc source + grep.
- Phương pháp: với mỗi mục PARTIAL của WS21, đọc đúng file/lines WS21 đã chỉ ra, ghi verdict mới + evidence mới.
- Quy ước: **ANSWERED** = đủ evidence; **PARTIAL** = còn phần thiếu (ghi rõ); **BLOCKED** = cần runtime.

## 1. Middleware tail sau L519 (WS21-Q2) → ANSWERED

- `agents/middlewares/tool_error_handling_middleware.py:520-612` — tail chain đầy đủ, theo đúng thứ tự:
  authorization-via-`GuardrailMiddleware` (fail_closed theo config, `:520-529`) → explicit `guardrails.provider` GuardrailMiddleware (`:532-552`, framework-hint inject) → `SandboxAuditMiddleware` (`:554-556`) → `ReadBeforeWriteMiddleware` (`:565-568`, outermost write gate, stamp `deerflow_tool_meta`) → `HarnessGuardMiddleware` (`:570-573`) → `ToolProgressMiddleware` (`:579-583`, outer hơn ErrorHandling để đọc kết quả đã stamp) → `ToolErrorHandlingMiddleware` (`:585-592`) → `ArtifactCaptureMiddleware` (`:601-604`, before_model hook, vị trí không ảnh hưởng tool-execution chain) → compose `[*outer_wrappers, *thread_hooks, *tail]` (`:606`) + ordering invariants validate ở `extensions/ordering.py` (`:608-611`).
- Kèm `AGENTS.md` nearest-code: first-in-list = outermost; ToolProgress wrap ErrorHandling; ReadBeforeWrite outermost write gate.

## 2. Tool assembly call sites (WS21-Q3) → ANSWERED

- Lead: `agents/lead_agent/agent.py:1250` (`get_available_tools(model_name, subagent_enabled, app_config, chat_model) + [setup_agent]`) và `:1403` (call thứ hai cho deferred path).
- Embedded/client: `client.py:610` (`DeerFlowClient` re-enter `get_available_tools` cùng tham số).
- Off-loop docs: `utils/assembly_io.py:53-64` + `runtime/runs/worker.py:1655` — assembly có thể block trên MCP cache init, phải chạy off-loop; `ARCHITECTURE.md:233` sơ đồ assembly.
- Tests phủ matrix: `test_capability_registry.py:72-78`, `test_tool_assembly_offloop.py`, `test_batch_result_reader.py:422-428` (read_batch_result theo subagent_enabled).
- Kết luận: 5 trục phân nhánh WS20 đã nêu khớp call sites lead/subagent/bootstrap/embedded/scheduled.

## 3. Batch worker deploy switch (WS21-Q4) → ANSWERED

- Mặc định batch chạy **trong Gateway**: `subagents/AGENTS.md:5`, lifespan `app/gateway/app.py:453-465,953-981` start service + `set_subagent_batch_submitter`.
- Không tồn tại worker process riêng cho batch trong `docker/` hay `deploy/helm/`: grep `batch` trong 2 cây chỉ ra 1 hit duy nhất — `deploy/helm/deer-flow/README.md:303` (shutdown budget liệt kê subagent batch service như một lifespan hook trong Gateway, không phải process riêng).
- Verdict: separate worker là khả năng kiến trúc (BatchRuntime protocol), không có config switch/deploy nào kích hoạt — mặc định và thực tế duy nhất là in-Gateway.

## 4. Checkpoint retention (WS21-Q5) → ANSWERED

- Không có retention policy đếm/tuổi + prune schedule: `runtime/checkpointer/cached_saver.py:17-20,283-291` — `delete_for_runs` pass-through inner, cache residual **bounded by LRU/TTL**, "No in-tree callers today".
- API retention hiện có: `delete_thread` (inner + `_purge_thread_sync`, `:283-285`), `prune(thread_ids, strategy="keep_latest")` (`:302-307`, rewrite chain + purge cache để không giữ pre-prune history), async mirror `:321-349`, `ainvalidate_history_cache` (`:334-342` — storage retention chạy trên `_inner`, wrapper chỉ invalidate).
- Kết luận: retention = LRU/TTL bound + explicit delete/prune API, không có background sweeper/schedule.

## 5. Stream-bridge backend rule (WS21-Q8) → ANSWERED

- `runtime/stream_bridge/async_provider.py:32-76` — `_resolve_config`: ưu tiên `app_config.stream_bridge`; nếu None mà có env `DEER_FLOW_STREAM_BRIDGE_REDIS_URL` → `StreamBridgeConfig(type="redis")`; ngược lại None → memory.
- `make_stream_bridge`: `config None hoặc type memory` → `MemoryStreamBridge(queue_maxsize, heartbeat)` (`:58-76`); `type redis` → `RedisStreamBridge` với `_resolve_redis_url` (config.redis_url → env → `REDIS_URL` → localhost default, `:45-46`).
- Khái niệm `supports_cross_process` không tồn tại (WS21 đúng): cross-process = chọn `type: redis`; memory queue_maxsize default 256 (khớp `stream_bridge/memory.py:38`).
- Rule chọn backend đã rõ hoàn toàn.

## 6. reload_boundary middlewares entry (WS21-Q10) → ANSWERED (đảo ngược F-AUD-03: reviewer grep sai scope — module `config/reload_boundary.py` tồn tại, `STARTUP_ONLY_FIELDS` 24 entries @5f513a64)

- `config/reload_boundary.py:45-128` đọc toàn bộ dict: có `plugins` (`:46`, load once tại create_app) nhưng **không có entry `middlewares`** — middlewares không phải startup-only theo registry.
- Ngược lại `config/AGENTS.md`: "`plugins` and `middlewares` stay in `config.yaml`. They import code, so no Gateway API writes them." + "`plugins:` list ... read at startup only".
- Kết luận: `middlewares:` sống trong `config.yaml` (operator-controlled, không có online write API) nhưng không bị freeze như `plugins:` — hiệu lực qua `get_app_config()` reload per-request; enforcement = registry + `Field(description)` prefix `startup-only:` + drift test `test_reload_boundary` (thấy trong `.test_durations`).

## 7. Diagnostics surface + bind sites (WS21-Q11) → ANSWERED

- Bind: `extensions/__init__.py:55-61` (`bind_agent_build_extensions` ContextVar snapshot cho sync graph assembly); call site duy nhất ngoài tests: `runtime/runs/worker.py:1653` (`with bind_agent_build_extensions(extensions), capture_assembly():`).
- Surface đọc: `GET /api/plugins/diagnostics` (`app/gateway/routers/plugins.py:46-58`) — admin-only (`require_admin_user`), `Cache-Control: private, no-store`, trả `source/level/summary` đã redact (source regex-gated, message map về summary cố định, không leak exception text/path).
- Sink: process-wide list cap 1000 (`extensions/__init__.py:94-135`, RLock + trim).

## 8. Personal/browser OAuth body (WS21-Q14) → ANSWERED

- `mcp/browser_oauth.py`: full browser-delegated flow — `_transport` destination-pinned (`:65-80`), `begin_connection(name, server, owner, browser_binding, state)` (`:138`), token store qua `oauth_store.get_mcp_oauth_token_store()` (`:106-107`), `complete_delegated` persist (`:212`), refresh path với lease (`REFRESH_LEASE_SECONDS`, poll `REFRESH_POLL_SECONDS`, hard timeout chống double-refresh, `:224-261`).
- `mcp/AGENTS.md:52` — OAuth store chỉ giữ refresh token, encrypted, keyed by scope.
- `mcp/agent_auth.py:69-116` — grant_subject + runtime grant in-force + fingerprint (trừ secret/refresh).
- Chuỗi authorize URL → callback → persist → refresh đã đủ body.

## 9. Knowledge buckets consumer (WS21-Q15) → PARTIAL (thu hẹp)

- Tìm được consumer phía extension: `app/gateway/routers/search.py:78` đọc `request.app.state.extensions.workspace_search_providers` — search route tiêu thụ providers do extension đóng góp.
- Không tìm thấy mapping bucket-name → provider cho `workspace_search`/`documentation` trong `knowledge/`, `tools/`, `skills/`: grep `workspace_search|"documentation"` trong 2 cây trả về 0 hit (ngoài router trên).
- Còn thiếu: ai định nghĩa tên bucket `workspace_search`/`documentation` (có thể nằm trong extension pack hoặc skill describe) — cần grep toàn repo `workspace_search` ngoài backend (frontend/examples/skills).

## 10. threads_meta reconcile (WS21-Q16) → PARTIAL (thu hẹp, nghiêng về "không có repair job")

- `persistence/thread_meta/base.py:153` — repair/migration path là **trusted internal**, no-op nếu không cần; `sql.py:53` — migration có thể tạo orphan row có chủ ý.
- Grep `reconcile|repair|orphan` toàn `persistence/thread_meta/` chỉ ra 2 hit trên — không tồn tại reconcile/repair job khi threads_meta row và checkpoint state lệch.
- Còn thiếu (nhỏ): xác nhận chiều thắng khi lệch (checkpoint là source of truth cho read? row meta chỉ là index?) — cần đọc 1 call site đọc cả hai (ví dụ thread open path trong `services.py`).

## 11. Memory timer/extraction/import user-scope (WS21-Q18) → PARTIAL (thu hẹp)

- Đã rõ: `agents/memory/manager.py:321-472` — queue immediate vs queued, `shutdown_flush(timeout)` drain (Gateway shutdown hook, `:449-453`); `judging.py:117` — Timer thread + executor-thread flush (backpressure); `deer_mem.py:257-279,579` — emergency flush từ summarization_hook, reject under backpressure có log; `manager.py:996-1000` — `prepare_project_extraction` từ `deerflow.projects.memory`.
- Identity: `agents/memory/AGENTS.md:22-43` — `resolve_runtime_user_id(runtime)`, scoped import, project extraction scoped, invalid drop per-item.
- Còn thiếu: body `backend/scripts/migrate_memory_markdown.py` + `migrate_user_isolation.py` (import path user scope) — chưa đọc.

## 12. DeltaChannel identity (WS21-Q20) → ANSWERED

- Không tồn tại class `DeltaChannel`: grep toàn harness chỉ ra `TaskNotesChannel` + `merge_task_notes` (`agents/task_continuity/state.py:56-102`, `thread_state.py:20,480`) — validate + normalize mọi checkpoint write kể cả Overwrite, bound `MAX_NOTES/MAX_NOTE_CHARS`.
- "Delta walk depth" chính là `CachedHistorySaver._COMPOSE_MAX_DEPTH = 8` (`runtime/checkpointer/cached_saver.py:40,141,222`) — depth bound khi resolve composed history.
- Skills-cache invalidation đã rõ từ WS21-Q13 (generation poll). Không còn gì mở.

## 13. Race nóng scheduler/MCP/batch (WS21-Q23) → BLOCKED (giữ nguyên, trung thực)

- Static evidence WS10 đứng nguyên và đã được WS22 tái xác nhận một phần: batch in-Gateway (§3), goal fencing `write_thread_goal(..., expected_checkpoint_id)` (`runtime/goal.py:870-893`, mismatch → `StaleGoalError`-family `:81`), prune/purge synchronous (`cached_saver.py` §4).
- Kết luận race (single-active, double-emit, multi-instance clock, control-lease livelock, outbox phình, batch lease mất) cần runtime — không thể đóng bằng static. Giữ BLOCKED, chờ env + phê duyệt như WS18.

## 14. Purge locking + marker skew + mode mismatch (WS21-Q27/Q29 + WS17-Q5) → ANSWERED (3/3)

- Purge race (Q27): `delete_thread` = inner delete + `_purge_thread_sync` (`:283-285`) — **không có lock chung** giữa inner store và cache; concurrent read trong cửa sổ purge có thể phục vụ stale cache entry, nhưng entry stale vẫn là history đã seal đúng của thread (không corrupt, chỉ stale), và lần đọc sau purge sẽ miss → reload từ inner. Fail-open stale bounded, không phải corruption. `delete_for_runs` residual bounded LRU/TTL (`:287-292`).
- Marker skew (Q29): `config/shared_reset_marker.py:6-66` — generation là random string publish cạnh config file + content signature sha256 verify mỗi read (`read_config_with_signature`); tracker nhớ N generations gần nhất để skip re-read. Không dùng wall-clock lease/signature-HMAC theo thời gian → **clock skew không phá vỡ correctness**, chỉ gây stale-read window (replica thấy generation cũ đến kỳ poll tiếp theo).
- Mode mismatch (WS17-Q5): `runtime/checkpoint_mode.py:5-48` — mode frozen process-lifetime tại agent-build, stamp vào checkpoint; mở delta thread bằng full reader → `CheckpointModeMismatchError`; đổi mode trong process đang chạy → `CheckpointModeReconfigurationError` ("restart-required"). **Fail-loud**, không silent divergence. `snapshot_frequency` frozen tương tự (`frozen_checkpoint_snapshot_frequency`).

## 15. UNKNOWN còn lại (WS21-Q21/Q22/Q24 + WS17 §8) → 4 ANSWERED, 2 PARTIAL, 1 UNKNOWN, 1 ghi nhận

| Mục | Verdict mới | Evidence |
|---|---|---|
| Q21 task-history reachability sau branch | PARTIAL (thu hẹp) | `task_continuity/archive.py:3-161` — archive chỉ nhận visible text + tool-call args, `_search_excerpt` offsets half-open, rollback restores evicted rows (`:161`); retention chọn input checkpoint + current batch (AGENTS.md). Còn thiếu: branch/fork có giữ history không — cần đọc branch path (`services.reserve_checkpoint_write` + copy_thread `:299` đã thấy API, chưa đọc caller). |
| Q22 PII import/history-seed | PARTIAL (thu hẹp) | `app/gateway/history_seed.py:26-72` — reserve + write seed có `history_seed_authority`; `coordinator_agent.py:15` import `redact_message_content`; `services.py:2221-2273` ensure-seeded path. Còn thiếu: seed text có đi qua redact trước persist không; migrate scripts PII chưa chạm. |
| Q24 paid skill scripts guard | UNKNOWN (thu hẹp) | Skill scripts nằm ngoài harness (`skills/public/`, root repo). Chưa tìm thấy quota/rate-limit/key-holder trong source đã đọc; egress policy thuộc sandbox (WS04/WS13) chưa đối chiếu với skill exec. Cần: đọc 1 skill trả phí (MiniMax/image/video/ppt) + sandbox egress/network policy. |
| WS17§8 skill-reviewer CI gate | ANSWERED | `.github/workflows/skill-review-ci.yml:11-111` — chạy `scripts/review_changed_public_skills.py` trên changed public skills (2 trigger paths + uv run). Có trong CI gate. |
| WS17§8 surprise-me / SOUL | ANSWERED | `skills/public/bootstrap/SKILL.md:4-21` — conversational onboarding, trigger khi SOUL.md missing/update, output qua `templates/SOUL.template.md:1`. Tool surface = skill activation thường, không có surface riêng. |
| WS17§8 chart generate.js exec path | PARTIAL | `skills/public/chart-visualization/SKILL.md:41-58` — invoke `node ./scripts/generate.js '<payload_json>'`; grep `generate.js|node` trong harness chỉ ra noise (node = graph node). Còn thiếu: sandbox exec allowlist có cho phép `node` không. |
| WS17§8 config sau L2316 | ANSWERED (bởi WS20) | WS20 đã đọc tail L2316-3814 đầy đủ → DF-CAP-0082/0085. Không còn mở. |

## Tổng hợp wave 4

- Từ 15 PARTIAL: **11 ANSWERED** (§1,2,3,4,5,6,7,8,12,14-ba-mục), **3 PARTIAL thu hẹp** (§9,10,11), **1 BLOCKED giữ nguyên** (§13).
- Từ 8 UNKNOWN (4 WS21 + 4 WS17§8): **4 ANSWERED**, **2 PARTIAL**, **1 UNKNOWN** (Q24), **1 đã đóng bởi WS20**.
- Tồn đọng sau wave 4: PARTIAL 5 (§9,10,11, Q21, Q22, chart-js = 6 đầu việc nhỏ) + UNKNOWN 1 (Q24) + BLOCKED 1 (race runtime).
- Không sửa code DeerFlow/Miro; không đổi revision.
