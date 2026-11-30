# WS01 — Agent Intelligence & Runtime (DeerFlow)

Snapshot: repo `C:\Miro\repos\deer-flow`, commit `5f513a64ace8da64278fc3f6592024cfce7f960e` (main, 2026-11-30), working tree sạch tại thời điểm `git rev-parse HEAD` (lệnh `git status --short` bị lỗi `head` trên PowerShell nên chưa đối chiếu lại, coi như UNKNOWN cho working-tree-clean).
Phạm vi: `backend/packages/harness/deerflow/{agents,runtime,models,subagents,tools,scheduler,sandbox,mcp}` + `backend/app/{gateway,channels,mcp_tasks,scheduler,subagent_batches}` + entrypoint `make_lead_agent`/`assemble_lead_agent`. Không `langgraph.json` ở root (file không tồn tại — langgraph entry là `deerflow.agents.lead_agent.agent:make_lead_agent` khai báo trong code/config, cần WS khác xác nhận manifest).

Phương pháp: SOURCE FIRST, read-only. Không sửa code, không chạy test/runtime, không pull/checkout. Mọi trạng thái dưới đây là STATIC_TRACED trừ khi ghi rõ khác.

## 1. File/symbol đã đọc (evidence)

- `backend/packages/harness/deerflow/agents/factory.py:73-203` — `create_deerflow_agent(...)` (SDK entry, pure-argument, không đọc YAML).
- `backend/packages/harness/deerflow/agents/factory.py:211-472` — `_assemble_from_features` (chuỗi middleware 18 bước, order cố định, `ClarificationMiddleware` luôn cuối).
- `backend/packages/harness/deerflow/agents/lead_agent/agent.py:99-127` — `LeadAgentAssembly`, `unwrap_agent_graph`.
- `backend/packages/harness/deerflow/agents/lead_agent/agent.py:483-828` — `build_middlewares` (lead chain đầy đủ: runtime base → DynamicContext → SkillActivation → DurableContext → Summarization → Todo → Title → Memory → ViewImage → deferred/MCP routing → coalescing → LoopDetection → SubagentLimit → TokenBudget → ModelContentCompatibility → custom/configured → TerminalResponse → ModelLength → Safety → Clarification → RunInput).
- `backend/packages/harness/deerflow/agents/lead_agent/agent.py:882-931` — `make_lead_agent` (graph-only, LangGraph Server ABI) / `assemble_lead_agent` (graph + descriptor + freeze checkpoint mode).
- `backend/packages/harness/deerflow/models/factory.py:542-757` — `create_chat_model` (duy nhất nơi build model: reasoning contract, thinking payload, stream_chunk_timeout default 240s, gpt-6 Responses-API backport, request admission, tracing attach flag).
- `backend/packages/harness/deerflow/models/selection.py:52-90` — `resolve_model_control` (read-only parse lựa chọn model của user, không chạm state).
- `backend/packages/harness/deerflow/models/selection.py:93-124` — `authorize_selected_model`, `bind_selected_task_model` (authz + clone task tool schema).
- `backend/packages/harness/deerflow/subagents/executor.py:104-122` — `SubagentStatus` (PENDING/RUNNING/COMPLETED/FAILED/CANCELLED/TIMED_OUT + `is_terminal`).
- `backend/packages/harness/deerflow/subagents/executor.py:134-328` — `SubagentResult` + `try_set_terminal` (first-terminal-wins, deadline fence).
- `backend/packages/harness/deerflow/subagents/executor.py:349-441` — `_extract_final_result`, `_extract_llm_error_fallback` (marker `deerflow_error_fallback`, chỉ đọc last AIMessage để tránh stale parent marker).
- `backend/packages/harness/deerflow/subagents/executor.py:682-939` — isolated subagent loop (`_get_isolated_subagent_loop`, persistent daemon thread, ContextVar copy trừ loop-bound callbacks).
- `backend/packages/harness/deerflow/subagents/executor.py:975+` — `SubagentExecutor.__init__` (nhận config/tools/app_config/parent_model/sandbox_state/thread_data/uploads/thread_id/trace/user/knowledge_scope/extensions/capacity/acceptance/recorders/approval/snapshot/incarnation/gate/authority).
- `backend/packages/harness/deerflow/subagents/runtime.py:22-77` — `SubagentRuntime` (share capacity + optional durable batch worker cho direct `create_deerflow_agent`).
- `backend/packages/harness/deerflow/tools/tools.py:36-55` — `BUILTIN_TOOLS`, `SUBAGENT_TOOLS=[task_tool]`, `_HOST_GRANTED_TOOL_USES` (schedule_task/stop do host grant, YAML không mở rộng được).
- `backend/packages/harness/deerflow/runtime/runs/worker.py:1-120` — background execution (`graph.astream(stream_mode=[...])`, từ chối `events` mode, RunJournal/event-store/producer wiring).
- `backend/packages/harness/deerflow/runtime/stream_modes.py:1-47` — `RunStreamMode` (values/messages-tuple/updates/debug/tasks/checkpoints/custom), `normalize_stream_modes`, `to_langgraph_stream_modes`.
- `backend/packages/harness/deerflow/runtime/checkpoint_mode.py:1-60` — dual-mode full/delta, freeze process-wide, fail-closed gate, metadata key `deerflow_checkpoint_channel_mode`.
- `backend/packages/harness/deerflow/runtime/context_compaction.py:1-60` — manual compaction helpers, agent-binding check, `ContextCompactionPendingWork` (không compact khi còn pending send).
- `backend/packages/harness/deerflow/scheduler/runtime.py:1-32` — `SchedulerRunCapability` protocol (`mode`, `manage`, `stop_current_schedule`), `SCHEDULER_CAPABILITY_CONTEXT_KEY="__scheduler_capability"`, fail-closed host authority.
- `backend/app/subagent_batches/service.py:1-5` — chỉ re-export `SubagentBatchService` từ harness (app không sở hữu logic).
- `backend/app/mcp_tasks/service.py:1-60` — `_BatchRecordState/_ClaimOwner`, durable MCP task batch state machine (claim/handoff/cancel, poll caps).
- Thư mục đã liệt kê (chưa đọc sâu từng file): `agents/middlewares/` (60 entries), `tools/builtins/` (task, batch_task, tool_search, clarification, ACP, inspect_run_status...), `runtime/{runs,checkpointer,events,store,stream_bridge}`, `scheduler/`, `agents/memory/`, `agents/task_continuity/`.

## 2. Cây phân rã L0–L8

- L0 Domain: Agent Intelligence & Runtime — vòng đời run của lead agent + delegation + model routing + tool/MCP execution + memory/context + streaming/checkpoint/recovery + scheduler/event-driven.
- L1 Subsystem:
  - S1 Lead agent assembly & loop (`agents/lead_agent`, `agents/factory`, `agents/thread_state`, `agents/features`)
  - S2 Middleware chain (`agents/middlewares/` — ~40 middleware)
  - S3 In-memory subagent delegation (`subagents/executor`, `subagents/runtime`, `subagents/capacity`, `tools/builtins/task_tool`)
  - S4 Durable batch delegation (`subagents/batch_service`, `batch_runtime`, `batch_lease`, `batch_dependencies`, `app/subagent_batches`)
  - S5 Model providers & routing (`models/factory`, `models/selection`, `models/reasoning*`, `models/request_admission`, provider adapters claude/codex/vllm/mindie/patched_*)
  - S6 Tools & MCP (`tools/tools`, `tools/builtins/*`, `mcp/*`, `mcp/tasks/*`, `app/mcp_tasks`)
  - S7 Memory/context/compaction (`agents/memory`, `agents/middlewares/{memory,dynamic_context,durable_context,summarization}`, `runtime/context_compaction`, `runtime/goal*`)
  - S8 Run runtime: admission/worker/streaming/checkpoint/recovery (`runtime/runs/{manager,worker}`, `runtime/stream_bridge`, `runtime/checkpoint*`, `runtime/events`, `runtime/journal`, `runtime/cancellation`)
  - S9 Scheduler & event-driven (`scheduler/*`, `app/scheduler`, `tools/scheduled_tasks`)
  - S10 Gateway/channels hosting (`app/gateway/*`, `app/channels/*`) — ranh giới WS khác, chỉ ghi điểm cắm.
- L2 Capability → L3 Feature/Operation → L4 Mechanism → L5 Implementation → L6 Relationship → L7 Runtime evidence: xem bảng inventory (mỗi DF-CAP-xxx ánh xạ 1 capability, mechanism = hàm/middleware/tool, implementation = file+line, relationship = caller/callee/capability-key, runtime evidence = STATIC_TRACED).

## 3. Capability inventory

| ID | Capability | Trạng thái | Evidence |
|---|---|---|---|
| DF-CAP-001 | Lead graph assembly (`assemble_lead_agent` → graph+descriptor+effective_model) | STATIC_TRACED | `agents/lead_agent/agent.py:887-931, 1010+` |
| DF-CAP-002 | LangGraph Server ABI (`make_lead_agent`, bare graph) | STATIC_TRACED | `agents/lead_agent/agent.py:882-884` |
| DF-CAP-003 | SDK pure-argument factory (`create_deerflow_agent`, feature-driven, middleware takeover) | STATIC_TRACED | `agents/factory.py:73-203, 211-472` |
| DF-CAP-004 | Middleware ordering contract (sanitization outermost, Clarification cuối, SubagentLimit trước loop obs) | STATIC_TRACED | `agents/factory.py:220-250`; `agents/middlewares/AGENTS.md`; `lead_agent/agent.py:472-482, 715-798` |
| DF-CAP-005 | Tool assembly theo capability server (`get_available_tools`, subagent/bootstrap/embedded hẹp hơn, scheduled run không có clarification) | STATIC_TRACED | `tools/tools.py:1-80`; `tools/AGENTS.md` |
| DF-CAP-006 | In-memory delegation `task` (1 subagent, recorder hẹp, drain 1 lần, journal không lọt vào child) | STATIC_TRACED | `subagents/executor.py:975+`; `tools/AGENTS.md` (Delegation boundary) |
| DF-CAP-007 | Durable batch delegation (`batch_task/status/cancel/read_result`, lease 1 execution/item, SQL fence, parent-first lock) | STATIC_TRACED | `subagents/batch_service.py`, `batch_runtime.py`, `batch_lease.py` (liệt kê); `app/subagent_batches/service.py:1-5` re-export |
| DF-CAP-008 | Acceptance & evidence (`acceptance_checks`, first-terminal-wins, tool receipts, bash evidence bounded 20, knowledge sources) | STATIC_TRACED | `subagents/acceptance_checks.py` (liệt kê); `executor.py:134-328, 455-679` |
| DF-CAP-009 | Model factory duy nhất (`create_chat_model`: reasoning contract, thinking dialects, admission FIFO, 429/Retry-After, stream_chunk_timeout 240s, gpt-6 Responses backport) | STATIC_TRACED | `models/factory.py:542-757`; `models/AGENTS.md` |
| DF-CAP-010 | Provider adapters (Claude/Codex/vLLM/MindIE/OpenAI-compatible, prompt-cache copy-before-mark, thinking/redacted block) | STATIC_TRACED | `models/claude_provider.py`, `openai_codex_provider.py`, `vllm_provider.py`, `mindie_provider.py`, `patched_*.py` (liệt kê, chưa đọc body) |
| DF-CAP-011 | User model control parse + authz (`resolve_model_control` read-only, `model:use` enforcement, fallback allowed default) | STATIC_TRACED | `models/selection.py:52-124`; `lead_agent/agent.py:242-334` |
| DF-CAP-012 | Planning (`TodoMiddleware`, plan_mode, write_todos, blocked/waiting terminal) | STATIC_TRACED | `agents/factory.py:44-65, 306-310`; `lead_agent/agent.py:358-469` |
| DF-CAP-013 | `tool_search` deferred-schema promotion (duy nhất path promote, regex budget, routing-priority coercion trùng ở 2 nơi) | STATIC_TRACED | `tools/builtins/tool_search.py` (liệt kê); `tools/AGENTS.md` |
| DF-CAP-014 | Clarification/HITL (`ask_clarification`, `ToolApprovalMiddleware`, addressable execution IDs, non-interactive policy) | STATIC_TRACED | `tools/builtins/clarification_tool.py`; `lead_agent/agent.py:839-859`; backend `AGENTS.md` (HITL policy) |
| DF-CAP-015 | Memory (manager backends, tool vs passive mode, generation fence, PII redaction trước split) | STATIC_TRACED | `agents/memory/` + `middlewares/memory_middleware.py`, `dynamic_context_middleware.py` (liệt kê) |
| DF-CAP-016 | Context compaction/summarization (fraction trigger theo run model, durable context re-enter, summary không mang delegation/skill/memory) | STATIC_TRACED | `middlewares/summarization_middleware.py`; `durable_context_middleware.py`; `runtime/context_compaction.py:1-60` |
| DF-CAP-017 | Run admission/worker (ownership, terminal commit duy nhất bởi owner, lease fence, idempotent replay, server execution IDs) | STATIC_TRACED | `runtime/runs/manager.py`, `runtime/runs/worker.py:1-120`; `runtime/AGENTS.md` |
| DF-CAP-018 | Streaming (modes values/messages-tuple/updates/debug/tasks/checkpoints/custom, Redis/memory bridges, reconnect cursor untrusted, gap≠completion) | STATIC_TRACED | `runtime/stream_modes.py:1-47`; `runtime/stream_bridge/`; `runtime/runs/worker.py:1-14` |
| DF-CAP-019 | Checkpoint full/delta (freeze restart-required, metadata stamp, fail-closed gate, DeltaChannel snapshot cadence) | STATIC_TRACED | `runtime/checkpoint_mode.py:1-60`; `agents/thread_state.py`; `runtime/checkpoint_state.py` (liệt kê) |
| DF-CAP-020 | Run events/journal/event-store (changed-on-owner-loop, retry chỉ `RunEventStoreNotCommittedError`, fence per-thread, JSONL single-process) | STATIC_TRACED | `runtime/events/`, `runtime/journal.py`, `runtime/runs/worker.py`; `runtime/AGENTS.md` |
| DF-CAP-021 | Scheduler runs (capability `__scheduler_capability`, interactive/scheduled, fresh thread cho scheduled goal, remove trước terminal commit) | STATIC_TRACED | `scheduler/runtime.py:1-32`; `scheduler/schedules.py`; `app/scheduler/service.py` (liệt kê) |
| DF-CAP-022 | Durable MCP tasks (remote-handle không lộ, cancel ghi nhận rồi return, driver registry, notification retry ≤5) | STATIC_TRACED | `mcp/tasks/{driver,runtime,ordinary,models}.py`; `app/mcp_tasks/service.py:1-60, errors.py` |
| DF-CAP-023 | Goal/synthesis/evaluator (read-only, PII redaction, oneshot path, 12k char budget, retry chỉ malformed verdict) | STATIC_TRACED | `runtime/goal*.py`, `runtime/goal_progress.py`, `runtime/goal_synthesis.py` (liệt kê) |
| DF-CAP-024 | Server-installed capabilities (scheduler/conversation-reader/client-hints qua context key `__`-prefixed, caller-supplied bị reject, không restore từ checkpoint) | STATIC_TRACED | `scheduler/runtime.py:10`; `tools/conversation.py`; `runtime/client_context.py`, `runtime/user_context.py`; `runtime/AGENTS.md` |
| DF-CAP-025 | AuthN/Z + sandbox lease cho subagent (principal từ server, `sandbox_lease_owner_id`/`command_scope_id` ổn định theo task) | STATIC_TRACED | `subagents/executor.py:88-89, 975-1010`; `authz/`; `subagents/AGENTS.md` |
| DF-CAP-026 | Gateway hosting (run worker, SSE, checkpoint lineage/retention, run_origin, approval, upload ingestion) | STATIC_TRACED | `app/gateway/*.py` (~60 files, mới đọc tên) → DOC_ONLY tại WS01, nhường WS gateway/channels |
| DF-CAP-027 | IM channels inbound → run params (channel manager, run policy, dedupe, credential staging) | STATIC_TRACED (tên file) → UNKNOWN chi tiết | `app/channels/*.py` (~30 files, mới liệt kê) |
| DF-CAP-028 | ACP agents launcher (message-chunks-only, stderr drain, race vs exit, resolve command off-loop) | STATIC_TRACED (guide) | `tools/builtins/invoke_acp_agent_tool.py` (chưa đọc body) → SOURCE_EXISTS |
| DF-CAP-029 | `langgraph.json` entrypoint | UNKNOWN | File không tồn tại ở root; entry thực tế là `make_lead_agent` — cần WS config/manifest xác nhận nơi khai báo deploy |

Không có mục nào đạt IMPORT/CALL/TEST/RUNTIME/E2E vì WS01 không import, không chạy test, không khởi Gateway.

## 4. Dependency map

- `app/*` → `deerflow.*` (1 chiều; `tests/test_harness_boundary.py` enforce, theo backend AGENTS.md). `app/subagent_batches/service.py` chỉ re-export harness.
- `assemble_lead_agent` → `get_app_config` → `create_chat_model` (mọi caller: lead, subagent, summarization, title, oneshot) → provider adapters → request admission (FIFO cross instance/thread/loop).
- `assemble_lead_agent` → `build_middlewares` → base (`tool_error_handling_middleware._build_runtime_middlewares`) + lead-only append + `compose_with_extensions` (MODEL_PHYSICAL anchor, AgentScope.LEAD).
- `create_deerflow_agent` → `_assemble_from_features` → `create_agent` (langchain) + optional `SubagentRuntime` (capacity + batch submitter); thiếu runtime → fallback process-global (application path).
- `task_tool` → `SubagentExecutor` → isolated loop + checkpoint capture + tool filter (allow/deny, audit trước `create_agent`) + `bind_task_tool(execution_capacity)`.
- `batch_task` → `SubagentBatchService`/`SubagentBatchSubmitter` → repository (SQLite/Postgres) → worker (Gateway hoặc riêng) → `read_batch_result`.
- Run path: Gateway route → `RunManager` (admission) → worker `Task` → `graph.astream` → StreamBridge (memory/redis) → SSE → journal/event-store → terminal commit (owner duy nhất).
- Scheduler occurrence / MCP notification / IM message / embedded `DeerFlowClient` đều bind trace ID + user + capability rồi mới vào cùng worker path (`trace_context.ensure_trace_id`, `user_context.resolve_config_user_id`).

## 5. Execution/data flows (top-down)

1. Turn inbound (HTTP/SSE, channel webhook, schedule tick, MCP notify, client trực tiếp) → bind `deerflow_trace_id` + user + capability keys (`__scheduler_capability`, `AGENT_RUNS_CONTEXT_KEY`, `PROJECT_CONTEXT_KEY`...).
2. `assemble_lead_agent(config)`: freeze checkpoint mode, resolve model (`_resolve_model_name` → `_authorize_model_name`), build prompt + tools (`get_available_tools` + deferred setup + MCP catalog) + middlewares + checkpointer → `LeadAgentAssembly(graph, descriptor, effective_model)`.
3. Worker chạy graph: InputSanitization (outermost) → ... → model call → tool node (receipt→authz→audit→write-check→exec→error-handle→progress) → ... → Clarification (cuối) → stream events (values/messages/updates) → journal.
4. Delegation: lead gọi `task` → `SubagentExecutor` (filter tools, snapshot parent context, inherit scope không inherit state/history, thinking không inherit) → child graph trên isolated loop → harvest receipts/bash-evidence/knowledge-sources → acceptance check in-code → report contract → lead nhận text + evidence.
5. Compaction: khi vượt ngưỡng fraction theo run model → summarizer (không thấy reasoning replay/media, PII redact trước) → `summary_text` + durable ledger (delegations/skill names) re-enter qua DurableContext; memory flush qua MemoryMiddleware.
6. Terminal: owner worker commit terminal state → cleanup streams/journal/graph refs → goal evaluator (nếu có) → SSE END (Redis Lua 1 txn) → checkpoint retention/lineage.

## 6. Reusability facts (cho Miro reuse)

- Import path: `from deerflow.agents.lead_agent.agent import make_lead_agent, assemble_lead_agent, build_middlewares`; `from deerflow.agents.factory import create_deerflow_agent`; `from deerflow.models import create_chat_model`; `from deerflow.subagents.executor import SubagentExecutor, SubagentResult`; `from deerflow.subagents.runtime import SubagentRuntime`; `from deerflow.tools import get_available_tools`.
- Constructor deps: `create_deerflow_agent(model, tools, system_prompt, middleware|features, plan_mode, state_schema, checkpoint_*, checkpointer, subagent_runtime, pii_redaction_config)`; `SubagentExecutor(config, tools, app_config, parent_model, sandbox_state, thread_data, uploads, thread_id, trace_id, user_id/role, oauth, run_id, knowledge_scope, extensions, execution_capacity, acceptance_criteria, recorders, approval_runtime, context_snapshot, thread_incarnation, input_gate, authority, principal_resolver)`; `SubagentRuntime(config, max_total_per_run, batch_submitter|batch_repository+batch_config+app_config)`.
- Global state: process-frozen checkpoint mode + snapshot frequency; process-global subagent capacity/batch runtime (application path); model admission FIFO singleton; isolated subagent loop singleton (daemon thread + atexit shutdown); `get_app_config()` cache.
- Lifecycle: Gateway startup cài capacity/batch worker/tracing; mỗi run bind trace/user/capability → worker task → terminal cleanup bắt buộc (drain, release slot, remove waiter, close streams); shutdown drain checkpoint runtimes trước khi stop loop.
- Extension seams: `AgentMiddleware` custom qua `middleware=` takeover / `extra_middleware` + `@Next/@Prev` / `configured_extensions` (scope lead/subagent) / `compose_with_extensions` (AgentScope.LEAD); `deerflow-extension-api` contract; tool mới đăng ký theo assembly scope (lead/subagent/bootstrap/embedded).

## 7. Limitations

- Chưa đọc body: hầu hết middlewares (~40), memory manager/backends, `tools/builtins/{task,tool_search,batch_task}.py`, `batch_service/runtime/lease`, `runs/{manager,worker}` phần sau dòng 120, `checkpointer/*`, `events/*`, `store/*`, providers, `scheduler/*`, toàn bộ `app/gateway` + `app/channels`.
- Chưa verify: harness boundary test, middleware order test, checkpoint mode test, subagent/batch tests — đều chưa chạy (cấm side-effect + chưa được phê duyệt chạy test).
- `langgraph.json` root không tồn tại: entrypoint deploy thực tế chưa xác định (có thể nằm trong config deploy khác).
- Trạng thái cao nhất của mọi capability trong WS01 là STATIC_TRACED (đọc source/guide), một số là SOURCE_EXISTS/DOC_ONLY/UNKNOWN như bảng.

## 8. Remaining questions

1. `langgraph.json`/manifest deploy ở đâu (docker/deploy/config nào trỏ `make_lead_agent`)?
2. `_build_runtime_middlewares` (base chain share lead+subagent) nội dung chính xác từng middleware?
3. `get_available_tools` phân nhánh assembly (lead/subagent/bootstrap/embedded/scheduled) ra sao?
4. Batch worker chạy trong Gateway hay process riêng trong deploy mặc định?
5. Checkpoint backends khả dụng (SQLite/Postgres/Redis?) và retention policy mặc định?
6. Managed shared-model catalog (`managed_models`) có thuộc phạm vi WS01 hay WS config?
7. ACP launcher hỗ trợ adapter cụ thể nào (codex CLI không tương thích — vậy cái gì tương thích)?

## 9. Coverage note (trung thực)

WS01 đọc trực tiếp ~12 file lõi (factory, lead agent assembly, model factory/selection, subagent executor/runtime, worker đầu, stream_modes, checkpoint_mode, context_compaction, scheduler runtime, tools registry, 2 service re-export) + liệt kê toàn bộ cây thư mục `agents/`, `runtime/`, `models/`, `subagents/`, `tools/`, `scheduler/`, `app/`. Các thư mục con sâu (middlewares body, memory, batch_service, checkpointer, events, providers, gateway, channels) mới ở mức liệt kê tên + guide. Không import module, không chạy pytest, không khởi động Gateway, không gọi paid provider — nên không có kết luận IMPORT/CALL/TEST/RUNTIME/E2E. Báo cáo này là bản đồ static-first, đủ để WS tiếp theo khoan sâu từng subsystem.
