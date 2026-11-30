# WS05 — Memory, Context, Conversation, Project, Artifacts, Persistence (DeerFlow)

- Snapshot: `C:\Miro\repos\deer-flow @ 5f513a64ace8da64278fc3f6592024cfce7f960e` (main). Không pull/checkout.
- Phạm vi: memory / knowledge-retrieval / context-compaction / task-continuity / goal-evaluation / conversation / project / artifact / document-processing trong backend, state schema, storage, checkpoint, database/migration.
- Nguyên tắc: SOURCE FIRST, không sửa code, không tích hợp; mọi kết luận có file+symbol+lines+commit.

## 1. L0 — Bối cảnh hệ thống

- DeerFlow = LangGraph-based agent harness: Gateway FastAPI (port 8001) nhúng agent runtime, frontend Next.js (3000), nginx entry (2026), provisioner optional (8002). Nguồn: `backend/AGENTS.md`, `README.md`, `docs/agent-service-topology.md`.
- WS05 sở hữu trục "nhớ / ngữ cảnh / dữ liệu bền": conversation (thread), memory (cross-run user facts), context-compaction (summarization + durable injection), task-continuity (notes/history qua compaction), goal (objective + evaluation), project (container + shelf + project-memory), artifact/tool-output (registry + blob store), persistence (SQL repos + migrations + checkpointer backends).
- Ranh giới tin cậy: checkpoint messages không bao giờ bị memory pipeline sửa (`agents/memory/AGENTS.md`: "Checkpoint messages are never changed"; locale stamp trên queued copies sau PII redaction); durable context giá trị là data, trừ `<active_goal>` duy nhất do renderer phát (`agents/middlewares/durable_context_middleware.py:44-65`); memory tool-call intent không phải memory (mọi backend loại assistant tool-call content).

## 2. L1 — Domain map (module → file)

| Domain | Thư mục/file chính | Ghi chú |
|---|---|---|
| Thread/conversation state | `backend/packages/harness/deerflow/agents/thread_state.py` (ThreadState L464, DeltaThreadState L586), `agents/goal_state.py`, `agents/task_continuity/state.py` | SoT in-checkpoint |
| Durable-context injection | `agents/middlewares/durable_context_middleware.py` (DurableContextMiddleware L361, `_render_durable_context_data` L98, `_inject` L463) | goal/summary/delegations/skills/artifacts/task-notes → 1 hidden HumanMessage, không ghi lại state |
| Compaction/summarization | `agents/middlewares/summarization_middleware.py`, `agents/memory/summarization_hook.py:15 memory_flush_hook`, `agents/task_continuity/archive.py`, `config/summarization_config.py` | summarizer không thấy replayed reasoning/media bytes; PII redaction trước split (middlewares/AGENTS.md) |
| Memory core | `agents/memory/manager.py` (MemoryManager contract + `get_memory_manager` factory, MANAGER_CLASS folder-scan), `agents/memory/tools.py`, `locale.py`, `judging.py`, `prescreen/`, `signals/` | 9-method interface; backend-agnostic call sites |
| Memory backends | `agents/memory/backends/deermem/` (default local; `deermem/core/*.py`: storage, retrieval, updater, eviction, queue, markdown_storage/format, relevance, llm, message_processing, paths, prompt; `deer_mem.py`; `config.py:310 project_memory` hook), `backends/mem0/`, `backends/honcho/`, `backends/openviking/`, `backends/noop/` | DeerMem: fact = 1 Markdown file; `memory.json` chỉ summaries+revision; index là derived data rebuild được (memory/AGENTS.md) |
| Knowledge retrieval | `knowledge/contract.py` (KnowledgeCapabilities, KnowledgeSource, RetrievalHit/Result, RetrievalProvider / ScopedRetrieval / Catalog / Documents / Entries / Relations), `knowledge/providers.py`, `sources.py`, `tools.py` | evidence attributable, ID = sha256(provider,title,excerpt,…) L54-58; fail closed |
| Task continuity | `agents/task_continuity/state.py` (normalize_task_history/notes, TaskNotesChannel L92), `tools.py` (`history_search`/`history_read`/`task_note`), `archive.py` (`lookup`), `config/task_continuity_config.py` | notes ≤8 keys × 750 chars × 4 source IDs; history batches ≤64 IDs hex64; reservation phối hợp parallel calls |
| Goal | `agents/goal_state.py` (GoalState/GoalOutcomeState/GoalEvaluation), `runtime/goal.py` (MAX_GOAL_OBJECTIVE_CHARS), Gateway goal routes (`PUT/DELETE /threads/{id}/goal`, `POST …/goal/from-chat` qua `services.reserve_checkpoint_write`) | active goal survive ordinary updates (reducer `merge_goal` thread_state.py:159) |
| Projects | `projects/context.py` (resolve_project_context + transient `<project>` block, PROJECT_CONTEXT_KEY, marker L39-47), `projects/memory.py` (with_project_memory), `projects/documents.py`, `summaries.py`, `tools.py`, `trash.py`, `config/projects_config.py`, `persistence/projects/{model,sql}.py`, migration `0024_project_documents`, `0037_project_document_summaries`, `0054_project_memory` | run-start pin snapshot; instructions + shelf không persist vào messages/checkpoint |
| Artifacts/tool output | `agents/middlewares/artifact_capture_middleware.py` (→ `state.tool_artifacts`), `artifact_resolution_middleware.py`, `tools/artifact_registry.py` (render_artifact_registry), `storage/contract.py` (BlobStore/BlobRef) + `storage/manager.py` + `storage/backends/local_fs`, Gateway `app/gateway/artifact_archive.py`, `upload_ingestion.py`, `share_snapshot.py`/`share_fork.py` | tool_artifacts survive compaction (thread_state.py:401); blob = content-addressed sha256 |
| Conversation read path | `app/gateway/conversation_reader.py` (`read_visible_message_page`, `default_history_hidden_run_ids`), `conversation_access.py`, `context_usage.py` (count_tokens_approximately heuristic), `history_seed.py`, run event store (`runtime/events/store/`) | request-independent pagination; owner scoping fail-closed |
| Persistence SQL | `persistence/{engine,bootstrap}.py`, `persistence/thread_meta/{model,sql,base}.py`, `persistence/projects/`, `persistence/user/`, `persistence/runs/`, coordination/mcp_tasks/scheduled/tool_approvals/thread_shares/webhook_delivery/mcp_oauth_tokens, `persistence/migrations/versions/0001-0064` | bootstrap allowlist bảng + cột (`bootstrap.py:139-172`); một writer/thread qua RunManager/producer fencing |
| Checkpointer | `runtime/checkpointer/{provider,async_provider,cached_saver,thread_spans}.py`, `runtime/checkpoint_mode.py`, `runtime/checkpoint_history.py`, `checkpoint_patches.py`, `config/database` (DatabaseConfig: sqlite/postgres, delta snapshot_frequency, channel_mode) | LangGraph saver + delta-channel optimization + CachedHistorySaver |
| TUI local | `tui/{persistence,session,input_history}.py` | ngoài Gateway, CLI-local |
| Frontend зеркало | `frontend/` conversation/project/artifact views (ngoài phạm vi đọc sâu WS05; chỉ ghi nhận) | — |

## 3. L2 — State Ownership Map (ai là SoT cho…)

| Thực thể | Source of Truth | Ghi ở đâu | Ai được ghi | Đọc lại bởi ai |
|---|---|---|---|---|
| conversation (messages) | LangGraph checkpoint (`messages` channel; DeltaChannel ở DeltaThreadState) | checkpointer sqlite/postgres (`runtime/checkpointer/`); local file khi embedded | graph nodes + server-owned writes (`reserve_checkpoint_write`); client bị reject server-owned fields (gateway/AGENTS.md) | run worker, conversation_reader (event store), history_search archive |
| thread identity/membership | `threads_meta` SQL (`persistence/thread_meta/model.py:13 ThreadMetaRow`, `sql.py:23 ThreadMetaRepository`) + checkpoint row | `0001_baseline`, `0019_thread_incarnations`, `0020_threads_meta_project_id`; bootstrap allowlist L172 | Gateway thread lifecycle (create/branch/move/delete) | project resolve, run admission (đọc, không đổi membership) |
| goal (active/objective) | checkpoint channel `goal` (`thread_state.py:470`, reducer `merge_goal:159`) | cùng checkpoint write | goal routes + `write_thread_goal(checkpointer…)` (`client.py:769`); from-chat pin expected_checkpoint_id | DurableContextMiddleware render `<active_goal>` đầu block (`durable_context_middleware.py:111-113`); goal evaluation workers |
| goal outcome | checkpoint channel `goal_outcome` (NotRequired, chỉ write khi clear goal: `goal_state.py:37`) | cùng checkpoint write | checkpoint write clear goal | UI/history |
| summary_text | checkpoint channel (`thread_state.py:482`) | summarization middleware write | summarizer (fraction triggers theo model chạy turn) | durable injection (bound 6000 chars, `_SUMMARY_RENDER_CHAR_BUDGET`) |
| task_notes / task_history | checkpoint channels (`task_notes` via TaskNotesChannel validate mọi write incl. Overwrite `state.py:92-103`; `task_history` NotRequired dict) | cùng checkpoint | `task_note` tool (reservation), history retention select input checkpoint + current batch (`task_continuity/AGENTS.md`) | durable injection (JSON notes + history_status/omitted_records, cap 12000 chars L132) |
| delegations / skill_context / tool_artifacts | checkpoint channels (`thread_state.py:476-478`; merge_delegations/merge_skill_context/merge_tool_artifacts; artifact processed list) | durable capture (before_model/after_model) + artifact capture middleware | DurableContextMiddleware capture; ArtifactCaptureMiddleware | durable injection (ledger render, skill render có authz filter, artifact registry render) |
| memory (cross-run facts) | backend store: DeerMem markdown files/user (`memory/AGENTS.md`); remote (mem0/honcho/openviking); noop = rỗng | `DEER_FLOW_HOME` memory buckets (không walk cả root vì thread workspaces nằm chung); `memory.json` summaries+revision | extraction queue (add_nowait tại summarization_hook + middleware), tools (update/delete), import/migration scripts (`scripts/migrate_memory_markdown.py`) | DynamicContextMiddleware injection (recall qua dynamic-context channel, summaries không mang durable); management/export tools |
| project row/shelf | SQL `projects` + `project_documents` (`persistence/projects/`) | migrations 0019-projects, 0024, 0037, 0054 | project routers/tools (owner-scoped) | `resolve_project_context` pin/run (server-owned PROJECT_CONTEXT_KEY); trash sweep (`projects/trash.py`, startup sweep `gateway/app.py:345-353`) |
| project_memory pool | DeerMem project fact pool qua `project_memory` host hook (`deermem/config.py:310`, `manager.py:1000 prepare_project_extraction`, `projects/memory.py:with_project_memory`, `locale.py:18-20`) | cùng DeerMem store, scope = captured membership | extraction (user edits fence queued writes) | memory injection (tuân memory opt-outs) |
| artifacts bytes | thread workspace files + BlobStore content-addressed (`storage/contract.py:77 BlobRef`, `manager.py`) | local_fs backend root; refs trong checkpoint rows (liveness từ checkpoint rows, không từ sidecar `writer_thread_id`) | view_image_tool, ToolOutputBudgetMiddleware externalization | ViewImageMiddleware, gateway artifact routes, IM channels, fallback HTTP route (authorize thread + exact virtual path) |
| run/events/receipts | `runs` + `run_events` SQL (backend db) + in-memory RunManager (owner worker) + event store | migrations 0002/0004/0005/0032/0034/0036/0049…; `run_events.backend: db` cho multi-worker | run admission (`reserve_thread_operation`) | conversation_reader pagination, `/wait`, stream bridges (bounded buffer + `gap` event) |
| credentials/tokens | SQL `mcp_oauth_tokens`, `personal_access_tokens` (0017), channel oauth states; Lark CLI creds (`integrations/lark_cli.py`) | migrations 0047, 0017 | auth boundaries | providers (tự enforce permissions; KnowledgeRequestContext không mang credential: `contract.py:77-94`) |
| config | `config.yaml` (operator, có plugins extension list) + `extensions_config.json` (API-writable, không chứa plugins list) + runtime context server-owned keys (strip list, gateway/AGENTS.md) | root example files copy; Gateway có thể ghi | operator / Gateway routers | `get_memory_config`, AppConfig freeze (`freeze_checkpoint_channel_mode/snapshot_frequency` `client.py:267-269`) |
| token usage | `runs` token columns (0002) + `config/token_usage_config`, `token_budget_config` | SQL | accounting middleware | context_usage route, budget middleware |

## 4. L3 — Luồng dữ liệu chính

1. Run admission → resolve user (`resolve_runtime_user_id`), thread ownership, `reserve_thread_operation`, pin `PROJECT_CONTEXT_KEY` snapshot (`projects/context.py:50 resolve_project_context`).
2. Model loop: sanitization (ngoài cùng) → durable inject (goal/summary/ledger/skills/artifacts/notes, ephemeral HumanMessage + authority SystemMessage) → dynamic inject (memory recall + project block render) → tools (artifact capture/resolution, task_note reservation, memory tools) → capture delegations/skills về checkpoint channels.
3. Compaction trigger (fraction theo model chạy turn): PII redact → split → `memory_flush_hook` (queue own-messages, redact queued, locale stamp; `summarization_hook.py:15-39`) → task history archive capture (`archive.py:180`) → summarizer (không thấy reasoning/media) → write `summary_text` + archived batches, loại messages khỏi state.
4. Memory extraction async (timer, identity đã capture lúc queue): filter tool-call intent, validate per-item, correction/reinforcement detect, project-scoped extraction, eviction một đường (`deermem/core/eviction.py`), index update sau durable locks (fallback substring search).
5. Read paths: UI/transcript qua `conversation_reader` (event store + hidden run IDs: regenerate sources + edit replay visibility); history_search/read qua archive `lookup` (scope + checkpoint reachability + user/thread isolation); context_usage đếm heuristic offline.

## 5. L4 — Cấu hình

- `config/memory_config.py` (enabled, manager_class, prescreen, signal_classification, injection_enabled, shutdown_flush…), `summarization_config.py` (triggers, summary model, DEFAULT_SKILL_FILE_READ_TOOL_NAMES), `task_continuity_config.py` (enabled), `projects_config.py` (trash_retention_days), `database` (type sqlite/postgres, checkpointer path/pool/schema, checkpoint_channel_mode, delta snapshot_frequency), `blob_storage` (enabled/backend/root/backend_config), `token_budget/usage`, `pii_redaction`, `tool_artifact`/`tool_output` (budget/externalization/storage_subdir).
- Nguyên tắc hot-reload: `memory.*` hot-reloadable nhưng manager singleton build một lần; chỉ rebuild judge khi prescreen/signal signature đổi (`manager.py:48-53`).

## 6. L5 — API/Contract bề mặt

- Memory: `MemoryManager` 9 methods + `MANAGER_CLASS` folder-scan (`manager.py:1-15`); `MemoryCallbacks` observability; prescreen + signals contracts (`prescreen/contract.py`, `signals/contract.py`).
- Knowledge: `KnowledgeCapabilities.supports`, `RetrievalProvider.search`, `ScopedRetrievalProvider.search_scoped`, catalog/documents/entries/relations providers (`knowledge/contract.py:71-143`); `KnowledgeRequestContext(user_id, agent_name, scope, authenticated_user_id)`.
- Blob: `BlobStore.from_config/put_bytes/get_bytes/exists/delete/close`, `BlobRef{sha256,size,kind,content_type}` + `validate_blob_kind` (`storage/contract.py`); `STORE_CLASS` folder-scan; golden rule: backend chỉ import contract + nói qua args/backend_config (storage/AGENTS.md).
- State schema: `ThreadState` + `DeltaThreadState` + `get_thread_state_schema(mode, freq)` (`client.py:590`); `TaskNotesChannel` validate mọi write; `merge_goal/merge_message_writes/merge_tool_artifacts…` reducers.
- Run event contract: producer + `deerflow/constants.py` (CONVERSATION_READER_CONTEXT_KEY, CONVERSATION_TOOL_USE/NAME, DELIVERY_PRESENTATION_TOOL_NAMES) + `contracts/run_event_stream_contract.json` + `docs/RUN_EVENT_STREAM.md` đổi cùng nhau.
- Gateway routes liên quan: threads CRUD/branch/regenerate/edit-replay/archive, `/threads/{id}/state`, goal ×3, context-usage, artifacts/archive/download, projects/documents/shelf, memory management/export, shares (`thread_shares`, `share_snapshot/share_fork`), history_seed, checkpoint retention/lineage inspect.

## 7. L6 — Kiểm thử & bench hiện có

- `tests/test_thread_state*.py`, `test_delta_channel_checkpointers.py` (parity merge_message_writes vs LangGraph private reducer; full→delta migration replay cùng thread), `test_goal*.py`, `test_task_note*/test_task_continuity*.py` (capacity qua real graph; excerpts qua real search/read), `test_memory*/test_deermem*/test_mem0*/test_honcho*/test_openviking*/`, `test_bench_deermem_{scope_isolation,eviction}.py`, `test_bench_context_{snapshot,memory_comparison}.py`, `test_bench_checkpoint_{production,channels}.py`, `test_artifact_*.py`, `test_blob_store.py` (mọi backend chạy cùng scenarios), `test_conversation*/test_context_usage*/test_checkpoint_*.py`, `test_project*.py`, `test_client.py::TestGatewayConformance` (client mirror route schema), `test_harness_boundary.py` (harness không import app), `make test-blocking-io` (middlewares/event-loop I/O).
- Scripts: `scripts/manual_task_continuity_check.py`, `migrate_memory_markdown.py`, `migrate_user_isolation.py`, `migrate_agents_to_db.py`, `eval_memory_prescreen.py`, `subagent_history_inventory.py` (read-only child history: identities + 2 row counts từ một SQLite snapshot).

## 8. L7 — Undocumented / Orphan / Experimental

- Orphan-ish (có code+test nhưng ít docs bề mặt): `DeltaThreadState` + `CachedHistorySaver` + `thread_spans` (list_thread_spans first/latest checkpoint load — `client.py:792-827`); `checkpoint_patches.py` (tương thích langgraph-checkpoint 4.2.0 Overwrite behavior); superseded-write elision opt-in; `imported_history` server-owned channel (`thread_state.py:485`); share snapshot/fork (`share_snapshot.py/share_fork.py` + `0055_thread_shares`); `history_seed.py` + `0050_history_seed_authority`; batch continuation (`0052`, `subagent_batches/continuation.py` đọc `read_thread_goal` + THREAD_PREFIX); thread incarnations (`0019_thread_incarnations`, `0019_projects` song song — kiểm tra thứ tự merge); run producer fencing (`0049`, `run/producer.py:44 SELECT … FOR UPDATE`), idempotency request key (`0036`, scope owner+thread trước RunManager).
- Experimental/plan trong docs: blob producers migration issue #4189 item 2 (ViewedImageData.actual_path + oversized tool results externalization — seam additive, store disabled mặc định); project memory (§ guide/projects.md#project-memory); office preview `artifactPreviews` browser contract (examples); `extensions_config` API-writable vs `config.yaml` operator-controlled (loading extension = Gateway-privilege code — chỉ trusted sources).
- TUI (`tui/persistence.py/session.py/input_history.py`) là persistence song song CLI-local, không qua Gateway stores — cần CRC riêng nếu Miro đối chiếu.

## 9. L8 — Rủi ro & câu hỏi mở cho kiến trúc sư trưởng

1. Hai SoT thread-membership (threads_meta.project_id) vs checkpoint state — move/branch/archive có đảm bảo không dangling (`sql.py:68,139 RFC v2 §14.14`)? Reconcile khi lệch?
2. Goal from-chat race: expected_checkpoint_id pin có đủ cho mọi writer (manual state POST, compaction, goal PUT) hay chỉ from-chat?
3. Memory user isolation: `resolve_runtime_user_id` + ambient ContextVar qua thread hop/timer — extraction queue đã capture identity, còn project extraction + import paths?
4. Blob GC liveness từ checkpoint rows: ai/đợt nào quét rows → refs (retention sweeps), tần suất, multi-gateway race?
5. DeltaChannel + CachedHistorySaver: walk/compose depth, cache invalidation khi Overwrite/manual state write?
6. Task history archive reachability sau branch/regenerate/edit-replay: source ID ổn định? expired source = "not evidence" có đủ cho audit?
7. PII redaction coverage: queued memory batch (đã fix #3190 vector 5) vs artifact labels (đã redact) vs `real_ref`/state (giữ nguyên cho server resolution) — import/history_seed paths?

## 10. Component Research Contract (cho người dùng kết quả WS05)

- Input: thread_id + user scope + run_id; Output: ephemeral rendered context (durable + dynamic + project) + checkpoint deltas + queued memory batches + artifact/blob refs.
- Bất biến: (a) checkpoint messages immutable với memory pipeline; (b) mọi history reader validate đầu vào, bad value không abort compaction/model call; (c) provider tự enforce permissions, context không mang credential; (d) một writer/thread/op; (e) untrusted text không bao giờ lên system channel, provenance stamp phân biệt server-written vs user text.
- Owner map rút gọn: conversation+goal+notes+summary+ledger → checkpointer channels (graph + reserve_checkpoint_write); memory facts → backend store (manager factory); knowledge evidence → providers (contract); project rows → SQL repos; artifact bytes → workspace + BlobStore (refs trong checkpoint); runs/events → SQL + RunManager; credentials → token stores + auth boundary; config → config.yaml/DB + server-owned context strip list.
- Tích hợp Miro (không làm trong WS05): chỉ đối chiếu contract (state schema fields, BlobRef, KnowledgeSource/RetrievalResult, event catalog, migration_heads 0064) — không copy logic; khác biệt reducer/semantics phải ghi thành decision log.

## Evidence index (file+symbol+lines @5f513a6)

- `backend/packages/harness/deerflow/agents/thread_state.py:36-46 SandboxState/ThreadDataState/BackgroundTaskState; 159 merge_goal; 401 tool_artifacts survive compaction; 464-485 ThreadState; 586-587 DeltaThreadState`
- `backend/packages/harness/deerflow/agents/goal_state.py:1-47 GoalBlocker/GoalEvaluation/GoalState/GoalOutcomeState`
- `backend/packages/harness/deerflow/agents/task_continuity/state.py:9 RESOLVED_TOOL_CALL_ARGS_KEY (ToolRuntime-only); 20-53 normalize_task_history; 56-89 normalize_task_notes/merge_task_notes; 92-103 TaskNotesChannel`
- `backend/packages/harness/deerflow/agents/task_continuity/tools.py:16 history_search; 47 history_read; 115 task_note caps; 161 append_task_continuity_tools`
- `backend/packages/harness/deerflow/agents/task_continuity/archive.py:180 compaction capture`
- `backend/packages/harness/deerflow/agents/middlewares/durable_context_middleware.py:1-9 contract; 39 key; 44-65 authority contract; 88-95 active goal; 98-137 render; 361 class; 419-461 capture; 463-514 inject (ephemeral, never written back)`
- `backend/packages/harness/deerflow/agents/memory/manager.py:1-15 contract+factory; 43-53 singleton+judge signature; 56-70 context_query_kwargs; 1000 prepare_project_extraction`
- `backend/packages/harness/deerflow/agents/memory/summarization_hook.py:15-39 memory_flush_hook`
- `backend/packages/harness/deerflow/agents/memory/locale.py:18-20 with_project_memory`
- `backend/packages/harness/deerflow/agents/memory/backends/deermem/config.py:310 project_memory hook; deermem.py:180 queued keys`
- `backend/packages/harness/deerflow/knowledge/contract.py:13-143 capabilities/sources/providers/context`
- `backend/packages/harness/deerflow/storage/contract.py:1-199 BlobRef/BlobStore/kind grammar/portability/GC rule`
- `backend/packages/harness/deerflow/projects/context.py:1-12 spec §§7.1/7.2; 39-47 marker+ID prefix+provenance; 50 resolve_project_context`
- `backend/packages/harness/deerflow/projects/memory.py:with_project_memory; documents.py; summaries.py; tools.py; trash.py`
- `backend/packages/harness/deerflow/persistence/bootstrap.py:139-172 table-column allowlist (threads_meta L172, projects L155); 216/228-253 tables+indexes`
- `backend/packages/harness/deerflow/persistence/thread_meta/model.py:13 ThreadMetaRow; sql.py:23 ThreadMetaRepository:68,139 no-dangling project_id`
- `backend/packages/harness/deerflow/persistence/projects/model.py:6; sql.py:186 re-read gone row`
- `backend/packages/harness/deerflow/persistence/migrations/versions/0001_baseline.py:170-183 threads_meta; 0019×2, 0020, 0024, 0037, 0054, 0055, 0064 heads`
- `backend/packages/harness/deerflow/runtime/checkpointer/async_provider.py:40-220 sqlite/postgres/delta-cache/make_checkpointer; cached_saver.py:64 CachedHistorySaver; checkpoint_mode.py:81-146 inject/ensure compatible; checkpoint_history.py:10 recent_checkpoint_history`
- `backend/packages/harness/deerflow/client.py:143 values snapshot; 194-198 checkpointer requirement; 267-269 freeze mode/freq; 366-407 memory_enabled compat; 515-518 task continuity tools; 592-596 get_checkpointer fallback; 658-685 artifact projection; 740-827 thread goal get/set + list_thread_spans`
- `backend/packages/harness/deerflow/checkpoint_patches.py:1-104 langgraph-checkpoint 4.2.0 compat`
- `backend/packages/harness/deerflow/constants.py:16-19 conversation reader key/tool; 24 delivery presentation tools; 38 budget storage_subdir`
- `backend/packages/harness/deerflow/tui/persistence.py + session.py + input_history.py`
- `backend/app/gateway/app.py:96 startup; 194-210 auth persistence/bootstrap; 287-329 memory warm/retrieval/flush/close; 345-353 trash sweep`
- `backend/app/gateway/conversation_reader.py:21 read_visible_message_page; 58 hidden run ids; conversation_access.py; context_usage.py:17-35 heuristic+checkpoint load; history_seed.py; checkpoint_retention/lineage/mode_errors.py; persistent_writes.py; share_snapshot.py/share_fork.py; artifact_archive.py; upload_ingestion.py`
- `backend/app/subagent_batches/continuation.py:24 THREAD_PREFIX; 146 read_thread_goal`
- Guides: `agents/AGENTS.md` (factory/state/reducers/import hygiene), `agents/memory/AGENTS.md` (identity/write-gates/DeerMem/remote/injection), `agents/middlewares/AGENTS.md` (order/provenance/compaction), `agents/task_continuity/AGENTS.md` (reservation/retention/excerpts), `storage/AGENTS.md` (disabled-default/fallback-ref-validation/GC), `gateway/AGENTS.md` (server-owned context+state, one-writer, idempotency, stream gaps, project membership writes), `harness/AGENTS.md` (trace ID, embedded client mirror schema), `backend/AGENTS.md` + `persistence` + `config` guides.
