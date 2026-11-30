# WS30B — runtime (còn lại) + extensions (còn lại) + extension-api (còn lại) — read-only

Source: `C:\Miro\repos\deer-flow` @ `5f513a64`. Date: 2026-11-30.
Phương pháp: chỉ đọc (docstring + API bề mặt + body sampling các file then chốt), KHÔNG sửa code.
Phạm vi: `runtime/` còn lại + `extensions/` còn lại 12 files + `extension-api/` còn lại.

## 1. runtime/events/*

| File | Cơ chế | Capability mới | Verdict |
| --- | --- | --- | --- |
| `runtime/events/catalog.py` | `RunEventDefinition` / `RunEventPattern` (frozen dataclass, validate độ dài type/category); các hằng sự kiện chuẩn `run.start/end/error/terminal`, `llm.human.input/ai.response/tool.result/error`, `context:memory`, `subagent.start/step/end`, workspace-changes; pattern `middleware:{tag}`. JSON contract được backend test đối chiếu — đổi một bên fail CI | WS30B-001 canonical run-event catalog | MAPPED |
| `runtime/events/evidence.py` | `JournalSealReceipt` — ack nội bộ khi journal drain bền vững; KHÔNG phải write API cho extension | WS30B-002 journal seal receipt (host-only) | MAPPED |
| `runtime/events/message_identity.py` | `message_identity()` — identity UI ổn định của message persisted: ToolMessage = message id do journal gán (không dùng provider `tool_call_id`); nửa backend của quy ước FE `messageIdentity` (`hooks.ts`), lệch nhau chỉ degrade placement, không raise | WS30B-003 message identity rule (feed↔checkpoint alignment) | MAPPED |
| `runtime/events/message_seq.py` | `stamp_messages_with_seq()` — gắn thread-global feed seq vào checkpoint messages khi đọc REST (request-scoped, batched lookup, không mutate input, fail → "no seq"); đối tác của stamper streaming trong worker; fix placement sau compaction (#4666) | WS30B-004 checkpoint seq stamping (REST open path) | MAPPED |
| `runtime/events/producer.py` | `RunEventAuthority` / `HistorySeedAuthority` (host-only, không reconstruct từ metadata); `current_producer`, `producer_scope`, `publisher_scope`, `takeover_authority`, `audit_authority`; seed theo `reservation` + `seed_kind` checkpoint/branch | WS30B-005 host-only event authority + takeover/audit | MAPPED |
| `runtime/events/terminal.py` | `RecoveryTerminalTarget` (claim một lần, `consume()`), `RecoveryTerminalPublisher` + guard theo session, `TerminalEventConfirmation`; publish terminal evidence có thẩm quyền cho recovery path | WS30B-006 recovery terminal publication | MAPPED |
| `runtime/events/store/base.py` | `RunEventStore` ABC (message + trace qua `category`); `SessionAwareRunEventLifecycleGuard`; `RunEventStoreNotCommittedError` (cơ sở retry sub-agent batch), `RunEventLifecycleRejected`; helpers `normalize_message_ids`, `match_ai_message_run_id` | WS30B-007 run-event store contract + lifecycle guard | MAPPED |
| `runtime/events/store/memory.py` | `MemoryRunEventStore` — dict process-local, mutation trong cùng event loop; copy content lúc admission; dùng khi `run_events.backend=memory` + tests | WS30B-008 memory event store | MAPPED |
| `runtime/events/store/jsonl.py` | `JsonlRunEventStore` — 1 file/run `.deer-flow/threads/{tid}/runs/{rid}.jsonl`, split LF; single-process (seq counter process-local → đa process trùng seq); watermark seq lưu trước khi xóa run, corrupt → fail closed | WS30B-009 JSONL event store (single-process) | MAPPED |
| `runtime/events/store/db.py` | `DbRunEventStore` — SQLAlchemy `run_events`, cắt trace `max_trace_content`, fencing `producer_fencing` + `producer_cutover_id`, transient-DB-error retry | WS30B-010 DB event store + producer fencing | MAPPED |

## 2. runtime/runs/* (còn lại)

| File | Cơ chế | Capability mới | Verdict |
| --- | --- | --- | --- |
| `runtime/runs/input_control.py` | `RunInputControl` + `ChildInputGate` — delivery input thuộc run, giám sát native task, không model polling; `bind_execution`, `resume_children`, failure/cancel paths | WS30B-011 run-owned input delivery | MAPPED |
| `runtime/runs/inputs.py` | `RunInputs` — inputs bounded/durable của một admitted run; store serialize mutation theo status/cancellation; chỉ owning worker ack graph input; HTTP accept không ghi checkpoint | WS30B-012 durable run inputs | MAPPED |
| `runtime/runs/naming.py` | `resolve_root_run_name()` — tên run cho LangChain/LangSmith tracing | WS30B-013 run naming helper | MAPPED |
| `runtime/runs/schemas.py` | `RunStatus` (pending/running/success/waiting_for_input/error/timeout/interrupted), `DisconnectMode` (cancel/continue), `ThreadOperationKind` (run/checkpoint_write/artifact_write/archive/branch/delete); `EVIDENCE_ORIGINS`, `GOAL_RUN_HARD_STOP_REASONS` | WS30B-014 run lifecycle enums + evidence origins | MAPPED |
| `runtime/runs/store/memory.py` | `MemoryRunStore` — dict in-memory, tương đương `RunManager._runs`; dev/test default | WS30B-015 memory run store | MAPPED |
| `runtime/runs/stream_cleanup.py` | `close_agent_stream()` + `AgentStreamCloseCancelledError` — đóng stream agent an toàn dưới cancellation (drain, không nuốt teardown failure) | WS30B-016 stream close cancellation discipline | MAPPED |
| `runtime/runs/store/base.py` | Đã MAPPED ở WS29 (RunStore ABC + LeaseRenewal/StatusFinalization/IdempotencyConflict) — ghi nhận lại để khép seam | (WS29) | MAPPED |

## 3. runtime/store/* + stream_bridge/* + checkpoint_cache/* + checkpointer/*

| File | Cơ chế | Capability mới | Verdict |
| --- | --- | --- | --- |
| `runtime/store/_sqlite_utils.py` | `resolve_sqlite_conn_str`, `ensure_sqlite_parent_dir` — chuẩn hóa conn str + tạo parent dir, dùng chung store/checkpointer | WS30B-017 sqlite conn utils | MAPPED |
| `runtime/store/provider.py` + `async_provider.py` | `get_store` singleton sync / `make_store` async CM (lifespan); backend memory/sqlite/postgres; `reset_store`, `store_context` one-shot | WS30B-018 sync+async store factories | MAPPED |
| `runtime/stream_bridge/base.py` | `StreamBridge` protocol tách worker (producer) khỏi SSE (consumer) theo kiến trúc LangGraph Queue+StreamManager; `StreamEvent` (id đơn điệu → `Last-Event-ID`), `StreamGap` (replay gap ≠ run completion), `StreamProducerLeaseState`, heartbeat/END sentinel | WS30B-019 stream bridge contract + gap semantics | MAPPED |
| `runtime/stream_bridge/memory.py` | Memory bridge: generation fence khi close, subscriber giữ bản copy riêng, reject write sau close, END idempotent | WS30B-020 memory stream bridge + generation fence | MAPPED |
| `runtime/stream_bridge/redis.py` + `async_provider.py` | Redis bridge: Lua-tx validate producer token + detect END + append; factory config→env→memory (mirror checkpoint-cache provider) | WS30B-021 redis stream bridge + factory | MAPPED |
| `runtime/checkpoint_cache/base.py` | `CheckpointHistoryCache`/`SyncCheckpointHistoryCache` Protocol; entry `{"writes":[...],"seed"?}` keyed (db,thread,ns,checkpoint,channel); immutable → không cần invalidation; chỉ `delete_thread` cho lifecycle | WS30B-022 delta-history cache contract | MAPPED |
| `runtime/checkpoint_cache/memory.py` | `MemoryCheckpointHistoryCache` — LRU process-local + stats | WS30B-023 memory history cache | MAPPED |
| `runtime/checkpoint_cache/redis.py` | `RedisCheckpointHistoryCache` — shared backend, TTL chỉ chống leak; purge theo thread khi xóa checkpoint | WS30B-024 redis history cache | MAPPED |
| `runtime/checkpoint_cache/provider.py` | `make_checkpoint_cache()` — config→env→memory; `checkpoint_cache_db_hash` (postgres identity ổn định), key-prefix theo version/namespace | WS30B-025 cache factory + db-hash identity | MAPPED |
| `runtime/checkpointer/provider.py` + `async_provider.py` | `get_checkpointer` singleton / `make_checkpointer` async CM; memory/sqlite/postgres; wrap delta-mode; schema ensure; `reset_checkpointer` | WS30B-026 sync+async checkpointer factories | MAPPED |
| `runtime/checkpointer/cached_saver.py` | `CachedHistorySaver` — read-through delta-history cache trên saver chuẩn; correctness: history là hàm thuần của sealed ancestor chain (LangGraph loại pending writes của target) | WS30B-027 cached history saver | MAPPED |
| `runtime/checkpointer/seed.py` | `put_sql_seed` — publish checkpoint đầu của thread nguyên tử đối với delete; `delete_thread_checkpoints` (postgres tx / sqlite writer) | WS30B-028 atomic thread seed | MAPPED |
| `runtime/checkpointer/thread_spans.py` | `list_thread_spans()` — liệt kê thread theo checkpoint write order (UUID6 id, không dùng `ts` vì goal write copy ts cũ); khắc phục `list(None)` duyệt toàn bộ | WS30B-029 thread-span enumeration | MAPPED |

## 4. runtime/*.py singletons còn lại

| File | Cơ chế | Capability mới | Verdict |
| --- | --- | --- | --- |
| `runtime/assembly_evidence.py` | `capture_assembly()` (ContextVar gate) + `project_assembly_evidence()` — proof host-owned từ `AgentAssemblyDescriptor`: model/thinking params allowlist, HMAC keyed (`_key` process secret) cho model/instructions/tools/skills/policy versions; KHÔNG lộ prompt/URL/credential | WS30B-030 HMAC assembly evidence | MAPPED |
| `runtime/cancellation.py` | `drained_async_context()` + `_drain_context_exit()` — `__aexit__` chạy tới cùng qua repeated caller cancellation; `wait_for_task_until()` chờ task qua deadline mà không cancel task | WS30B-031 drain-safe cancellation primitives | MAPPED |
| `runtime/context_keys.py` | Keys private chia sẻ: `__deerflow_mcp_browser_user`, `__deerflow_pre_run_message_ids`, `deerflow_agent_name` (+`__default__` sentinel — legacy missing không nhầm thành default agent), `__deerflow_project_context` (server-pinned, client không supply được), `__deerflow_mcp_agent_authority`; `checkpoint_agent_binding_metadata()` fail-closed khi unbound | WS30B-032 private runtime context keys + agent-binding gate | MAPPED |
| `runtime/converters.py` | `langchain_to_openai_message/completion` — LangChain→OpenAI wire format thuần túy; hiện KHÔNG wired vào RunJournal (dùng `model_dump`) | WS30B-033 LC→OpenAI converters (unused spare) | MAPPED |
| `runtime/keyed_lock.py` | `AsyncKeyedLockTable` (per-loop entries qua WeakKeyDictionary vì `asyncio.Lock` loop-affine; đếm participants trước await để không tạo lock thứ hai bypass waiter; cancelled waiter checkin qua finally) + `KeyedLockTable` thread-side | WS30B-034 waiter-aware keyed locks | MAPPED |
| `runtime/run_origin.py` | `admit_origin()` — validate toàn-phần `{"kind"∈6 loại, provider≤32, namespace≤96 không ":"}` (thừa key → reject cả); Gateway drop bản client, chỉ server launcher stamp; khác `deerflow_scheduled_origin` message-level; pin bởi `contracts/thread_origin_contract.json` | WS30B-035 server-owned run origin gate | MAPPED |
| `runtime/serialization.py` | `serialize*` — single source LangChain/Pydantic/LangGraph-state → JSON plain; consumer: worker SSE + threads REST; `strip_data_url_image_blocks` | WS30B-036 canonical serialization | MAPPED |

## 5. extensions/ còn lại (12 files)

| File | Cơ chế | Capability mới | Verdict |
| --- | --- | --- | --- |
| `extensions/gateway.py` | `include_contributed_routers()` — mount router extension SAU `AuthMiddleware`; kiểm tra clash: host-reserved/auth paths, convertor-cover, compound-segment static match, method/method-overlap; router lấn host path bị từ chối | WS30B-037 contributed-router clash gate | MAPPED |
| `extensions/host_access.py` | `bind_host_access()` — grant restart-bound `BoundHostAccess.allows(operation, owner_id, name)`; `EvidenceAccess` exact-identifiers, `SkillMutationAccess` exact-targets; trusted Python, không phải sandbox | WS30B-038 host access grants | MAPPED |
| `extensions/injection.py` | `inject_middlewares()` — merge middleware contributed vào host stack tại điểm compose duy nhất | WS30B-039 middleware injection point | MAPPED |
| `extensions/isolation.py` | `IsolatedMiddleware` — wrap mọi middleware contributed: exception → diagnostic + fail-open (run tiếp tục); riêng genuine run cancellation vẫn propagate; `_wrapper_subclass` theo hooks thực implement; `graph_safe_middleware_name` | WS30B-040 extension failure isolation | MAPPED |
| `extensions/ordering.py` | `OrderingConstraint` + `assert_ordering()` — invariant khai báo, validate SAU merge nên contribution không lọt; violation = hard failure duy nhất, nêu tên extension chịu trách nhiệm | WS30B-041 middleware ordering invariants + blame | MAPPED |
| `extensions/policy.py` | `project_host_policy()` — chiếu token-budget/subagent limits vào `HostPolicySnapshot` public; độc lập Gateway plumbing để lead/subagent builder dùng được | WS30B-042 host policy projection | MAPPED |
| `extensions/registry.py` | `ExtensionRegistry` (write-only public) → `build()` ra `LoadedExtensions` immutable; attribution per-source, `mark/rollback_to`, `discard`; contribution kinds: plugin/middleware/knowledge/task-lifecycle/observers/service/routers/workspace-search | WS30B-043 registry build + rollback | MAPPED |
| `extensions/run_evidence.py` | `StoreRunEvidenceReader` — host adapter cho `RunEvidenceReader`: scope fingerprint per-user, cursor mã hóa (change_seq+run), limit validate, status/event views | WS30B-044 host run-evidence adapter | MAPPED |
| `extensions/completed_run_evidence.py` | `HostCompletedRunEvidenceReader` — completed-run snapshots immutable, bounded reads, cursor/position, revision per run, seal-state | WS30B-045 completed-run evidence reader | MAPPED |
| `extensions/documentation.py` | `validate_documentation()` + `read_documentation()` — docs package-owned, strict metadata, không bao giờ inspect deployment config | WS30B-046 extension docs sandbox | MAPPED |
| `extensions/model_invocation.py` | `HostModelInvoker` — host tự construct model, bounded invocation + neutral projection; grant/scope/budget ở `model_access.py` (concurrency budget, retain/finished tasks) | WS30B-047 bounded host model invocation | MAPPED |
| `extensions/plugin_tools.py` | `build_plugin_tools()` — plugin tools đi qua assembly + authorization path thường; `plugin_tool_name(namespace,name)`, schema validate, artifact-keys validate | WS30B-048 plugin tools unified path | MAPPED |

## 6. extension-api/ còn lại

| File | Cơ chế | Capability mới | Verdict |
| --- | --- | --- | --- |
| `agent_runs.py` | `AgentRuns` Protocol — extension điều khiển full Agent run độc lập Gateway import; `ExecutionFence`, `for_plugin(namespace)` per-namespace, `capture_authority()` (restorable authority, revalidate khi restore) | WS30B-049 agent-runs handle (scoped, revocable) | MAPPED |
| `assembly.py` | `AgentAssemblyDescriptor` + `fingerprint()` (model/prompt-hash/tools/middleware/policies); `AgentAssemblyObserver.on_agent_assembled` | WS30B-050 assembly descriptor + fingerprint | MAPPED |
| `auth.py` | `ExtensionPrincipal` từ request (router constructed lúc install nên identity resolve per-request); `require_admin`, `require_plugin_management(ns, scope)` | WS30B-051 per-request principal resolution | MAPPED |
| `compaction.py` | `CompactionEvent` + `ContextCompactionObserver` — transform N→1 destructive, downstream chỉ thấy summary | WS30B-052 compaction observer contract | MAPPED |
| `completed_run_evidence.py` | `CompletedRunSnapshot/Event/Page` immutable bounded + `CompletedRunEvidenceReader`; reference không confer authorization | WS30B-053 completed evidence contract | MAPPED |
| `contracts.py` | `TaskLifecycleContributor`, `MiddlewareContributor`, `SystemModelCallObserver`, `ExtensionService`, `ExtensionRegistry` Protocols (mọi method có default → additive-safe); `ExtensionRuntimeDeps`, `ReadOnlyDict`, `TaskInfo/TaskStopDetail/TaskOutcome`, `SystemModelRequest/Result`; `extension(api=..., name=...)` decorator | WS30B-054 core extension contracts (additive-safe) | MAPPED |
| `host_capabilities.py` | `HostCapabilityError(code, retry_after)` — error dependency-free cho optional capabilities | WS30B-055 host capability errors | MAPPED |
| `model_invocation.py` | `ModelInvoker` Protocol non-streaming provider-neutral; `ModelInvocationRequest/Result/Usage`; error hierarchy `Unavailable/Unauthorized/Failed/OutputValidation` | WS30B-056 model invocation contract | MAPPED |
| `placement.py` | `Placement` StrEnum + `AgentScope` Flag + `MiddlewarePlacement` — semantic guarantee ("observe raw tool return") thay vì index; `AgentBuildContext` | WS30B-057 semantic placement | MAPPED |
| `plugins.py` | `PluginContribution` (backend actions + browser modules + settings): `ActionContext/BackendAction` (host-stamped principal, per-namespace idempotency, interaction session gating), `ToolContext/ModelTool/PluginToolResult`, `BrowserAssets/Module` (allowlist + content-hash serving) | WS30B-058 unified plugin contract | MAPPED |
| `provenance.py` | `MessageProvenance` + `ContentKind` — ai khai producer (date reminder, memory block, compaction summary, durable-context, image payload) | WS30B-059 message provenance | MAPPED |
| `release.py` | `ReleasePolicyProvider` + `collect_release_policies()` + `canonical_json/hash` — behavior-affecting params khai báo bởi owner; reconstruct từ middleware chain | WS30B-060 release policy collection | MAPPED |
| `run_evidence.py` | `RunEvidenceReader` Protocol (RunPage/EventPage, StatusView/EventView, `InvalidRunEvidenceCursor`) + resolvers per-request | WS30B-061 run evidence contract | MAPPED |
| `runtime_bridge.py` | `task_store_from_runtime()` — middleware trong graph chỉ chạm host state qua `request.runtime` + host-owned key | WS30B-062 runtime→task-store bridge | MAPPED |
| `search.py` | `WorkspaceSearchProvider` + `SearchCorpus/Page/Thread/Message` — owner-bound search contributions, không framework/storage dep | WS30B-063 workspace search contract | MAPPED |
| `settings.py` | `SettingsContribution/Field/FrontendBinding` — deployment params khai báo, non-secret, không online edit, không phải code-loading | WS30B-064 plugin settings contract | MAPPED |
| `skill_mutations.py` | `SkillMutationService` — conditional update skill custom hiện có (capabilities/proposal/bundle/operation/assessment), không learning policy | WS30B-065 skill mutation contract | MAPPED |
| `state.py` | `ExtensionData` — per-scope typed storage (`get/get_or_init/set/remove`), scope_id | WS30B-066 extension task state | MAPPED |

## 7. Verdict tổng

- **66 capability IDs mới (WS30B-001 → WS30B-066)**, toàn bộ MAPPED read-only, không sửa code.
- Không phát hiện capability nào mâu thuẫn với các WS trước; các seam đã WS29 chạm (RunStore base, manager.py, extension-api/plugins.py) được khép đầy đủ ở đây.
- Ghi chú trung thực: body chỉ sample sâu ~10 files then chốt (`catalog, schemas, stream_bridge/base, context_keys, message_seq, run_origin, cancellation, assembly_evidence, keyed_lock, policy, ordering`); còn lại dựa trên docstring + top-level API — đủ cho bản đồ, không thay kết luận verify.
