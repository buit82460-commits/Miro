# TEAM B — BLIND INDEPENDENT DISCOVERY MAP (DeerFlow @ 5f513a64a)

> Phương pháp: bottom-up mù. Chỉ đọc source tại `C:\Miro\repos\deer-flow` (git AST + grep + dir).
> KHÔNG đọc `C:\Miro\repos\_research\deer-flow\` (00-*, 05-*, 15-*, 17-*, 18-*, 20-*).
> Không sửa code, không side-effect. Commit pin: `5f513a64ace8da64278fc3f6592024cfce7f960e`.

## 1. INVENTORY (đếm file .py thực tế)

| Vùng | Đếm | Ghi chú |
|---|---|---|
| `backend/packages/harness/deerflow/` toàn bộ | ~847 | package publishable `deerflow-harness` 2.3.0-dev, requires-python ≥3.12 |
| `config/` | 69 file | Pydantic models + loader; `app_config.py` ~50KB, `extensions_config.py` ~52KB |
| `agents/` | 124 (gồm `middlewares/` 61 file ~1.1MB) | factory + features + thread_state + memory + task_continuity |
| `persistence/` | 174 (gồm ~25 repo thư mục + migrations) | engine + bootstrap + json_compat + postgres_schema |
| `community/` | 100 (30+ thư mục provider) | search/fetch/sandbox providers |
| `tools/` + `tools/builtins/` | 26 (builtins 14 file) | get_available_tools + artifact_registry + skill_manage_tool |
| `extensions/` | 23 | loader + registry + manager (~50KB) + isolation + plugin_tools |
| `models/` | 19 | factory ~43KB + 8 provider adapter + selection + admission |
| `skills/` | 51 (gồm skillscan/, review/, storage/, mutations/) | catalog + projection (~41KB) + installer + scanners |
| `sandbox/` (+ local/) | 26 | provider ABC + sandbox/tools.py (~169.5KB/3863L, đính chính WS28) + lease + middleware |
| `mcp/` (+ tasks/) | 25 | cache (~70KB) + tools (~75KB) + session_pool + oauth |
| `runtime/` | 63 (gồm journal ~97KB, goal ~47KB) | runs/, store/, events/, stream_bridge/, checkpointer/ |
| `subagents/` | 22 (executor ~144KB, acceptance ~120KB) | batch_service + registry + checkpoints |
| `authz/` | 14 | rbac + plugin_authz + skill/tool/sandbox filter |
| `scheduler/` | 5 | schedules + runtime + stop_rule (mỏng — logic nặng ở `app/scheduler/`) |
| `guardrails/` / `openai_decisions/` / `capabilities/` / `tracing/` / `typesafe/` / `reflection/` | 6 / 2 / 4 / 4 / 5 / 2 | guardrails.typesafe ~24KB; decisions client /v1/decisions |
| `uploads/` / `storage/` / `uploads`... `workspace_changes/` / `integrations/` / `projects/` / `knowledge/` | 3 / 6 / 6 / 3 / 7 / 5 | nhỏ, vệ tinh |
| `backend/app/` (KHÔNG publish) | gateway ~60 file + `routers/` 48 file (~920KB) + `channels/` 37 file (~1.1MB) + scheduler/ + mcp_tasks/ + subagent_batches/ | Gateway FastAPI + IM channels, import `deerflow.*`, chiều ngược lại bị cấm |
| `backend/packages/extension-api/` (`deerflow_extension_api/`) | 20 file .py | contract public: agent_runs, assembly, auth, compaction, contracts, host_capabilities, model_invocation, placement, plugins, provenance, release, runtime_bridge, run_evidence, search, settings, skill_mutations, state |
| `backend/tests/` | (chưa đếm hết; có `tests/AGENTS.md`) | suite module-sở-hữu, có `test_harness_boundary.py` |
| `frontend/src/` | app/, components/, core/, hooks/, lib/, content/, styles/ | Next.js (pnpm); nginx :2026 → frontend :3000 + Gateway :8001 |
| `skills/public/` + `skills/custom/` + `examples/` + `contracts/` + `scripts/` | tồn tại ở root | skill pack + extension ví dụ + JSON contract + wizard/benchmark/doctor |

## 2. ENTRY POINTS (điểm vào quan sát được)

- **Gateway**: `backend/app/gateway/app.py::create_app()` + `lifespan()` — ~46 `include_router(...)`, lifespan khởi động engine, checkpointer, stream-bridge, channel service, scheduler, mcp_tasks, subagent_batch, summary generator, trash/upload sweep.
- **Agent runtime**: `deerflow/agents/factory.py::create_deerflow_agent()` — ĐIỂM DỰNG GRAPH DUY NHẤT (AGENTS.md: mọi caller qua đây; path thứ hai = vi phạm).
- **Model**: `deerflow/models/factory.py::create_chat_model()` — ĐIỂM DỰNG MODEL DUY NHẤT (lead agent, title, summarization, subagent, probe đều qua).
- **Tool**: `deerflow/tools/tools.py::get_available_tools()` — điểm hợp nhất builtin + skill + MCP + ACP + personal + browser-MCP.
- **Sandbox**: `deerflow/sandbox/sandbox_provider.py::get_sandbox_provider()` — singleton `_default_sandbox_provider`, resolve qua `config.sandbox.use` (class path).
- **Extension**: `deerflow/extensions/loader.py::load_extensions(specs)` đọc `plugins:` trong config.yaml; `ExtensionSpec.enabled=false` → skip không import.
- **Config**: `AppConfig.resolve_config_path()` + `get_app_config()` (reload mỗi request, giữ revision tốt khi reload fail); `ExtensionsConfig` tương tự.
- **Client nhúng**: `deerflow/client.py::DeerFlowClient` — mirror schema Gateway (conformance test), không xóa thread data dir.
- **TUI**: `deerflow/tui/cli.py:main` = console script `deerflow` (textual optional; headless khi thiếu).
- **Scheduler/MCP-tasks/Batch**: service khởi động 1 lần trong lifespan (xem §5).

## 3. DOMAIN MAP (phân cụm do Team B tự đặt tên)

| # | Domain | Trụ sở source | Mô tả 1 dòng |
|---|---|---|---|
| D1 | Loop & Assembly | `agents/factory.py`, `features.py`, `assembly_descriptor.py`, `middlewares/` (61) | LangGraph + middleware chain lắp từ feature flag |
| D2 | Model Fabric | `models/factory.py`, `managed_model_providers.py`, `managed_models.py`, `selection.py`, `request_admission.py`, 8 adapter | một cửa dựng model + admission FIFO + reasoning contract |
| D3 | Tool Surface | `tools/tools.py`, `tools/builtins/` (14), `sandbox/tools.py` | builtin + skill + MCP + ACP + personal + browser |
| D4 | Skill Lifecycle | `skills/` (catalog, projection, installer, skillscan, review, security_scanner, mutations) | SKILL.md → scan → review → project vào sandbox → mutate |
| D5 | Extension System | `extensions/` (loader, registry, manager, isolation, host_access, plugin_tools, model_invocation) + `extension-api/` (20 module) | plugin operator-controlled, contract pin `==0.2.13` |
| D6 | Gateway API | `app/gateway/app.py` + `routers/` (46) | REST + SSE + lifespan services |
| D7 | IM Channels | `app/channels/` (10 adapter file lớn) + `manager.py` 217KB + `service.py` | 2 chiều IM ↔ agent run |
| D8 | Retrieval Providers | `community/` 30+ dir | search/fetch ma trận (xem TB-060) |
| D9 | Execution Sandbox | `sandbox/` + `community/{aio_sandbox,boxd_sandbox,boxlite,e2b_sandbox,opensandbox,vefaas_sandbox}` | 6 backend qua 1 ABC |
| D10 | Persistence | `persistence/` (~25 repo) + `runtime/journal.py` 97KB + `runtime/runs/` + `store/` + `checkpointer/` | SQL/asyncpg + sqlite/aiosqlite + alembic + LangGraph checkpoint |
| D11 | Background Work | `scheduler/`, `mcp/tasks/`, `subagents/batch_service.py`, `app/scheduler/`, `app/mcp_tasks/`, `app/subagent_batches/` | 3 poller service + executor song song |
| D12 | Policy & Trust | `authz/` (14), `guardrails/`, `config/reload_boundary.py`, `auth/` routers | RBAC + filter (skill/tool/sandbox/plugin) + startup-only boundary |
| D13 | Knowledge & Memory | `agents/memory/` (manager 56KB + backends + prescreen + signals), `knowledge/` | memory tool + prescreen + scope narrowing |
| D14 | Decisions Transport | `openai_decisions/client.py` (`ENDPOINT_PATH=/v1/decisions`) + `guardrails/openai_decisions.py` | question-set → 1 request (module tự xưng taxonomy riêng) |
| D15 | Capability Catalog | `capabilities/` (builtin.json, business.py, catalog.py, runtime.py) + `app/gateway/capabilities.py` (MCP/Business/Lark/Skill adapter) | manifest cài đặt (tools/skills/cli/mcp) |
| D16 | Frontend | `frontend/src/{app,components,core,hooks,lib}` | Next.js qua nginx :2026 |

## 4. CAPABILITY LIST (ID TB-xxx, suy từ source — KHÔNG dùng taxonomy ngoài)

- TB-001 Declarative agent assembly: `RuntimeFeatures` (sandbox/memory/subagent/vision/auto_title/loop_detection/token_budget on/off hoặc middleware instance) → `_assemble_from_features()` ráp chain cố định (sandbox→thread-data→uploads→…→DanglingToolCall→guardrail→ToolError→PII→DurableContext→coalesce→summarization→todo→title→memory→vision→subagent…).
- TB-002 Middleware full-takeover escape hatch: `middleware=` thay toàn bộ chain (cấm kết hợp features/extra_middleware; subagent_runtime đòi features.subagent).
- TB-003 Middleware do extension đóng góp: `ExtensionRegistry.middlewares()` + `@Next/@Prev` positioning + `assembly_descriptor.describe_middleware()` (declared beats probed).
- TB-004 Single model construction: mọi model qua `create_chat_model`; thinking-template chỉ add/override key; `reasoning.effort.path` là cách duy nhất serialize effort.
- TB-005 Provider matrix (managed, server-owned): 14 provider id trong `managed_model_providers.PROVIDERS` (openai, anthropic, deepseek, qwen-cn, doubao, doubao-coding, byteplus-agent-plan, moonshot-cn, zhipu-cn, zai, minimax, minimax-cn, stepfun, openai-compatible) + adapter string `"module:Class"` (ChatOpenAI / ChatAnthropic / PatchedChat{DeepSeek,MiniMax,StepFun} / …). CẤM suy adapter từ substring tên model.
- TB-006 Exact opt-in capability rules: `_capabilities(provider, model)` match literal (gpt-6-astra/sol/terra/luna, claude-sonnet-4-*/opus-4-*, deepseek-v4-*, glm-4.5/4.6/4.7/5.3-flash, doubao-seed-1-8-251228, dola-seed-2.1-turbo…, kimi-k2.5/k3.1, MiniMax-M2.7/M3/M3.1-Flash). Model lạ = không capability bịa.
- TB-007 Model-selection NLU: `selection.py` regex song ngữ (conversation/task/turn scope, CamelCase initials, version-safe tokenize) — chỉ UI control, visibility ≠ permission; `authorize_selected_model()` + `bind_selected_task_model()` (clone schema, Literal[model]).
- TB-008 Request admission FIFO: permit + join-queue một quyết định dưới một lock; Retry-After qua `utils.retry_after`; 429 mở rộng nhóm opted-in; paced model retry 1 lớp.
- TB-009 Tool assembly 6 nguồn: builtin (13 file: task, batch_task, clarification, inspect_run_status, invoke_acp_agent, list_uploaded_files, present_file, review_skill_package, setup/update_agent, view_image, background_tasks, tool_search) + skill tools + MCP cache + personal MCP + browser-MCP + ACP agents; `skill_evolution.enabled` gắn thêm skill_manage_tool.
- TB-010 MCP runtime: cache ~70KB + session_pool + user_scoped_auth + browser_oauth + `mcp_tasks/` background poller + task_tool_caller.
- TB-011 Skill deferred discovery: `SkillCatalog` prefix-cache friendly; `SKILL.md` = package boundary (dừng recurse); projection ~41KB đưa skill vào sandbox; installer + `.skill` archive scan; mutation_lock/history_lock.
- TB-012 Skill review pipeline: `skillscan/` (offline deterministic) + `review/` + `security_scanner` + `review_skill_package_tool`; cancel/timeout = không cached verdict.
- TB-013 Extension lifecycle: `ExtensionSpec` (enabled/version/manifest) → `load_extensions()` → `ExtensionRegistry` (plugin/workspace_search/knowledge_provider/task_lifecycle/observers/service/routers) → `rollback_to(mark)`; `plugins` KHÔNG qua API ghi (chỉ config.yaml), đổi plugin = restart.
- TB-014 Extension isolation: `isolation.py` + `host_access.py` + `model_access.py`/`model_invocation.py` (ModelInvocationScope) + `plugin_authz.py`/`plugin_targets.py`.
- TB-015 Gateway 46-router surface (đếm từ include_router): agents, artifacts, assistants_compat, auth, admin_users, browser, capabilities, channels, channel_connections, console, coordination, features, feedback, github_webhooks, integrations, knowledge, managed_models, models, mcp, mcp_agent_auth, mcp_tasks, mcp_user_oauth, memory, personal_mcp, plugins, projects, project_documents, project_thread_files, runs, thread_runs, thread_activity, scheduled_tasks, search, shares, skills, skill_mutations, subagents, subagent_batches, suggestions, input_polish, voice_input, trash, uploads, user_preferences, im_notification_preferences + github_webhooks có điều kiện.
- TB-016 Channel matrix (10 platform, suy từ file): telegram, feishu (+card_interaction), wechat (+qr_login), wecom, slack, discord, dingtalk, qq, buzz (+nostr, run_policy, seen_events), github (webhook/inbound). `CHAT_SCOPED_WORKSPACE_CHANNELS={telegram,feishu,wechat}`; dedupe_store; leader_lease multi-instance gate.
- TB-017 Retrieval matrix (30+ community dir): search — brave, searxng, ddg_search, exa, tavily, serper, serply, webz, youcom, sofya, specstream, infoquest, image_search, groundroute; fetch — firecrawl, jina_ai, jsonify, unbrowse, crawl4ai, fastcrw, browserless, browser_automation, tencent_wsa, tenki; RAG — lightrag, ragflow; creds 1 chủ (`provider_credentials.py`, strip whitespace, anti-leak `.env.example` có SERPER/EXA/SERPLY/TAVILY/WEBZ/JINA/INFOQUEST/SOFYA/SPECSTREAM/UNBROWSE keys).
- TB-018 Sandbox matrix (6 backend qua 1 ABC `SandboxProvider`): local, aio_sandbox (Docker, warm pool, ownership memory/redis), boxd_sandbox, boxlite (OCI), e2b_sandbox, opensandbox (+vefaas dir). Network mode open/isolated/allowlist + trusted proxy sidecar image `ghcr.io/bytedance/deer-flow-sandbox-network-proxy`; `read_before_write`, command_scope, path_patterns, env_policy.
- TB-019 Sandbox selection = class-path driven: `config.sandbox.use` resolve class (không registry tên); `is_local_sandbox_use()` nhận diện local; provider singleton cache → đổi `sandbox.use` cần restart.
- TB-020 Persistence: repo/migration-per-domain (~25: agents, channel_*, coordination, extension_leases, feedback, login_throttle, managed_subagents, mcp_*, models, notification_deliveries, personal_access_tokens, projects, run, scheduled_*, skill_mutations, subagent_batches, thread_*, tool_approvals, user, webhook_delivery) + `bootstrap.py` 38KB + SQLite WAL/busy_timeout + Postgres (asyncpg optional) + Redis URL chain.
- TB-021 Journal & lineage: `runtime/journal.py` 97KB + `checkpoint_state/history/lineage/mode/patches` + `context_compaction.py` + `serialization.py` + `secret_context.py` + `user_context.py`.
- TB-022 Scheduler: croniter-based `schedules.py` + `stop_rule.py` + `service.py` (app) + notification_delivery/text; startup-only (enabled/poll/lease/concurrency/queue/multi_instance).
- TB-023 Subagent batch durability: `batch_service` + `batch_lease` + `batch_dependencies` + `checkpoints` + acceptance_checks 120KB + report/status/step_events contracts + capacity + turn_budget + token_collector.
- TB-024 AuthZ 3 lớp: `rbac.py` + `activation_decisions.py` + `enforcement.py` + `provider.py`/`runtime.py` + filter skill/tool/sandbox + `principal.py`; model:use explicit-deny + fail_closed tùy chọn.
- TB-025 Startup-only boundary registry: `reload_boundary.py::STARTUP_ONLY_FIELDS` ~20 path (plugins, database, checkpointer, run_events, agent_storage, stream_bridge, sandbox, skills.container_path, log_level, logging, channels, leader_lease, channel_connections, scheduler, mcp_tasks, subagent_runtime, subagent_batches, deployment, run_ownership, dedupe_storage, auth.local.throttle_storage, projects.summary_*); test 2 chiều schema↔registry.
- TB-026 Env-flag layer (vận hành qua env, ngoài config.yaml): DEER_FLOW_{CONFIG_PATH,EXTENSIONS_CONFIG_PATH,HOME,CREDENTIALS_KEY,MULTI_INSTANCE,ENV,IMAGE_DIGEST,GIT_COMMIT,SANDBOX_* (HOST,BIND_HOST,MEMORY,CPUS,PIDS_LIMIT,NETWORK,SECCOMP_*,CONTAINER_USER,OWNERSHIP_REDIS_URL,IMAGE_STARTUP_CAPS),STREAM_BRIDGE_REDIS_URL,CHECKPOINT_CACHE_REDIS_URL,SANDBOX_OWNERSHIP_REDIS_URL} + REDIS_URL + SERPER/EXA/…_API_KEY + GATEWAY_CORS_ORIGINS/BIND_HOST/PORT + DEER_FLOW_RUN_LIVE_TESTS.
- TB-027 Secrets: `DEER_FLOW_CREDENTIALS_KEY` chỉ từ env (multi-key rotation, first-encrypt/rest-decrypt); `credentials_key_consumers` registry; `read_or_create_secret_file` (concurrent-safe); decrypt-fail = missing-data, không lộ key material.
- TB-028 Tool-approval/HITL: `hitl_approval_config` + `tool_approvals` persistence + run interaction policy (strip missing/empty/duplicate call id); phía channel: feishu task subcommand + goal replies.
- TB-029 Trace & observability: `trace_context.py` ContextVar (X-Trace-Id/deerflow_trace_id, bind mỗi entry point, không inherit qua HTTP, không leak qua poller loop); `logging_config.py` URL redaction; langfuse tracing; token_usage/context_usage/cost.
- TB-030 TUI workbench: `tui/` (textual optional, extra `tui`), degrade headless khi thiếu dep.
- TB-031 Decisions endpoint: `openai_decisions/` client nói `/v1/decisions` (criteria/predicate/answers/refusal-as-answer), ownership kiểu typesafe.
- TB-032 Capability install adapters: MCP / Business (credentials) / Lark (oauth, contributions tools+skills) / Skill — 4 adapter trong `app/gateway/capabilities.py` + `builtin.json` catalog.
- TB-033 Knowledge scope narrowing: `knowledge_scope.py` + `knowledge_scope_middleware.py` + admission allowlist (scope thu hẹp, không authorize).
- TB-034 Frontend: Next.js src/{app,components,core,hooks,lib,content} + dev-origins + env.js; office-preview đóng gói qua extension (artifactPreviews contract).
- TB-035 Checkpoint surgery: `checkpoint_patches.py` (`ensure_binop_overwrite_first_write_patch`) — patch hành vi checkpointer LangGraph (rủi ro drift khi upgrade langgraph).
- TB-036 Harness boundary: `deerflow/` KHÔNG import `app.*` (test_harness_boundary CI); `app.*` import `deerflow.*` một chiều — cho phép publish harness độc lập.

## 5. DEPENDENCY MAP (hướng import thực tế)

```
frontend (Next.js) ──HTTP/SSE──▶ nginx :2026 ──/api/*──▶ Gateway app/* (unpublished)
Gateway ──▶ deerflow.* (harness, published) ──▶ langgraph/langchain/* adapters
   │                ├─▶ community/* providers (httpx/SDK)
   │                ├─▶ sandbox provider (docker/e2b/remote)
   │                ├─▶ persistence (SQLAlchemy/asyncpg/aiosqlite/alembic/duckdb?)
   │                └─▶ extension-api contract (==0.2.13, pin cứng)
extensions (plugins:) ──import──▶ deerflow_extension_api + host_access (code chạy với quyền Gateway)
config.yaml ──▶ AppConfig (reload/request) ──▶ snapshot/run; extensions_config.json (ghi được qua Gateway, lock kép + atomic replace + reset marker)
channels/* ──▶ ChannelManager/Service ──▶ Gateway runs (dedupe → run → reply)
scheduler/mcp_tasks/subagent_batches ──▶ poller trong lifespan ──▶ dispatch run (trace id riêng, crash giữ id cũ)
```

Pin đáng chú ý: `deerflow-extension-api==0.2.13` (exact, chống resolve drift), `langgraph>=1.2.9,<1.3`, `langgraph-checkpoint>=4.3.0,<5`, `langchain-openviking==0.1.0`.

## 6. NGHI NGỜ (suspicion — chưa verify, cần Team A đối chiếu)

1. **Middleware order là behavior ẩn**: chain ráp trong `_assemble_from_features()` (PII→DurableContext→summarization→memory…) — đổi thứ tự = đổi semantics nhưng không có contract test nào Team B thấy pin order. Hỏi: có test nào lock order không?
2. **Capability literal-match dễ stale**: model mới (gpt-6.x, kimi-k4…) không match → rơi về default không vision/thinking; ngược lại model lạ tên gần giống không bị nhầm (by design). Hỏi: ai sở hữu việc cập nhật ma trận, cadence?
3. **Sandbox `use` là class-path tự do** (không allowlist): operator trỏ任意 import path → RCE-by-config; doc AGENTS.md coi là operator-controlled nhưng không thấy validate. Hỏi: có kiểm tra class path không?
4. **`checkpoint_patches.py` monkey-patch LangGraph internals** (`_binop_*`): nâng langgraph minor có thể silent-break. Hỏi: có pin test hành vi patch không?
5. **Extension = code với quyền Gateway**, `plugins:` chỉ config.yaml nhưng MCP servers/skill state lại API-writable (`extensions_config.json`) — ranh giới "code vs data" nằm ở loader phân biệt plugin/mcp_server. Hỏi: biên này có test bypass không (mcp server trỏ local command)?
6. **Channel dedupe + workspace scoping** (chat-scoped telegram/feishu/wechat, `users/{platform_user}`): nhầm platform_user = nhầm workspace. Hỏi: sanitize/slug rules có đủ chống collision không?
7. **Thinking-template merge (add/override, không remove; null = absent)** + strip `reasoning_effort` leftover: 2 serialization path của cùng 1 setting. Hỏi: có fuzz test 2 path đồng thuận không?
8. **Admission FIFO + 429-hint mở rộng pause**: tương tác giữa wait-cap, cancellation, deadline, multi-event-loop — dễ starvation/reorder. Hỏi: có stress test FIFO dưới cancel không?
9. **`get_app_config()` mỗi request + hash cả 2 file**: stat+hash/config-read trên hot path; async phải offload worker. Hỏi: có benchmark regression cho reload check không?
10. **Thiếu sót Team B tự nhận**: chưa đọc `runtime/journal.py`, `subagents/executor.py`, `sandbox/tools.py`, `mcp/cache.py`, `extensions/manager.py` nội dung chi tiết; chưa đếm router prefix/method; chưa dựng graph import đầy đủ; frontend mới đọc cây thư mục. Các TB-xxx là suy từ tên file + signature grep, có thể sai chi tiết.
