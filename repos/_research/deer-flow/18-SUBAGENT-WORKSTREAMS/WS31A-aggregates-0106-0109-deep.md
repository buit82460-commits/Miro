# WS31A — Deep-dive 4 caps tổng hợp 0106/0107/0108/0109 (body-level, từng file-hàm)

Source: `C:\Miro\repos\deer-flow` @ `5f513a64`. Date: 2026-11-30. Read-only, không sửa code.
Kế thừa WS30B (66 IDs WS30B-001…066 MAPPED). Nhiệm vụ: đọc body trực tiếp từng file của 4 caps, ghi chi tiết cấp file-hàm (class/function/signature/logic/error path/config-flag); đề xuất tách DF-CAP mới khi cơ chế độc lập đủ lớn.

Tổng: **63 files** trong manifest 0106–0109 + 2 files kề đọc thêm (model_access.py, model_schema_worker.py). Tất cả đã đọc body (AST + đọc trực tiếp).

---

## PART A — DF-CAP-0106: runs-events-stores (34 files)

### A1. runtime/events/catalog.py (124L)
- `RunEventDefinition(event_type, category)` frozen+slots; `__post_init__` reject empty, enforce `RUN_EVENT_TYPE_MAX_LENGTH` (constants), `_validate_category` reject empty/over `RUN_EVENT_CATEGORY_MAX_LENGTH`.
- `RunEventPattern(pattern, prefix, category)` + `event_type(suffix)`: budget `max_suffix = MAX - len(prefix)`, reject empty suffix.
- Hằng sự kiện: `run.start/end/error/terminal`, `llm.human.input/ai.response/tool.result/error`, `context:memory`, `subagent.start/step/end`, `WORKSPACE_CHANGES_EVENT` (từ constants), `MIDDLEWARE_EVENT_PATTERN("middleware:{tag}")` + 8 tag constants + `MIDDLEWARE_EVENT_TAGS`.
- Nhóm: `JOURNAL_RUN_EVENT_DEFINITIONS` (8), `SUBAGENT_*` (3), `WORKSPACE_*` (1), `WORKER_*` (run.terminal), `FIXED_*` = union. JSON contract backend test đối chiếu — đổi 1 bên fail CI.

### A2. runtime/events/evidence.py (13L)
- `JournalSealReceipt(run_id, thread_id, upper_event_seq, event_count, retention_revision, session_factory)` frozen dataclass. Ack nội bộ journal drain bền vững; KHÔNG phải write API cho extension.

### A3. runtime/events/message_identity.py (56L)
- `MESSAGE_SEQ_KEY="deerflow_seq"` — server-owned display metadata, attach khi serialize frame, strip khỏi client-replay (không ghi vào checkpoint, vì fork re-seed/reassign seq).
- `message_identity(message: Mapping) -> str|None`: serialized mapping, KHÔNG BaseMessage. ToolMessage = message id do journal gán (bỏ provider `tool_call_id` trùng giữa turns). Human: `strip_injected_user_id_suffix` collapse `X`/`X__user` (DynamicContextMiddleware re-key). System trùng id KHÔNG collapse. Lệch với FE `messageIdentity` chỉ degrade placement, không raise.
- `attach_message_seq(message, seq)`: shallow-copy duy nhất, input never mutated; stamper chung cho worker + REST.

### A4. runtime/events/message_seq.py (52L)
- `stamp_messages_with_seq(store, thread_id, messages)`: request-scoped counterpart của worker stamper. Batched `store.get_message_seqs(thread_id, sorted(wanted))`; mọi fail (store None, non-mapping, unknown identity, lookup exception → warning log) degrade "no seq". Input never mutated. Fix placement sau compaction (#4666).

### A5. runtime/events/producer.py (161L)
- `RunEventProducerRejected(RunEventStoreNotCommittedError)`: admission reject whole batch, no event/seq.
- `RunEventAuthority(run_id, thread_id, user_id, run_incarnation, producer_epoch, owner_worker_id, retention_revision, source="producer"|"publisher"|"takeover"|"audit", event_types)` + `to_storage()=asdict`.
- `HistorySeedAuthority(thread_id, user_id, thread_incarnation, thread_user_id, reservation_id, reservation_incarnation, producer_epoch, owner_worker_id, retention_revision, seed_kind="checkpoint"|"branch")`; `allows(event)`: prefix `{seed}-seed-{thread}-` + regex `(?:0|[1-9][0-9]*)` run_id, category=message, event_type ∈ {llm.human.input, llm.ai.response, llm.tool.result}.
- `history_seed_authority(reservation, thread, seed_kind)`: đòi operation_kind=checkpoint_write, store_only False, run_incarnation+producer_epoch+owner_worker_id hiện diện, thread_id match, "incarnation" in thread, user match.
- `_authority: ContextVar`; `current_producer()`; `producer_authority(record)`: None nếu store_only/incarnation/epoch thiếu; bind admission thật, không từ user context/metadata map.
- `run_producer_context` decorator: host-only authority, raise RunStartupError nếu không phải locally admitted worker (`_runs.get(run_id) is not record` hoặc owner mismatch).
- `producer_scope/publish_scope/takeover_authority/audit_authority`: publisher_scope remark source→publisher + event_types; takeover chỉ cấp từ atomic takeover one-shot (`run.terminal`,`run.delivery`); audit bắt `audit.*` + admitted incarnation, epoch=None.

### A6. runtime/events/terminal.py (331L)
- `TERMINAL_PROTOCOL_VERSION=1`; `TERMINAL_STATUSES={success,error,interrupted,timeout,waiting_for_input}`.
- `RecoveryTerminalTargetConsumed`; `_RecoveryTargetClaimState` (threading.Lock, consume 1 lần, immutable via `__setattr__`).
- `RecoveryTerminalTarget`: one-shot publish error-terminal sau takeover claim; issuer sentinel `_RECOVERY_TARGET_ISSUER`; chỉ operation_kind=run, committed_status=error. `_consume()` → identity.
- `_RecoveryRunLifecycleGuard(RunStore...)`: `_matches` row run_id+thread_id+operation_kind=run+status=error; `check_in_session` dùng `RunRepository.get_in_session` nếu SQL để reuse session.
- `RecoveryTerminalPublisher(store, run_store)`: `authorize_takeover(claimed, ...)` → target hoặc None; `publish(target)` consume 1 lần → takeover_authority → `_publish_identity`; `_ensure_delivery_receipt` best-effort `put_if_absent run.delivery {presented:0,paths:[],by_tool:{}}`; failure → warning, trả `UNKNOWN`, KHÔNG replay. Cancellation (BaseException) propagate độc lập sau consume.
- `TerminalEventConfirmation(CONFIRMED_NEW/CONFIRMED_EXISTING/CONFLICT/UNKNOWN)`; `_matches`: content=={status}, metadata protocol_version int==1 + recovered bool, seq int>0, owner check (DB đòi user_id key).
- `confirm_terminal_event(...)`: tối đa 2 attempts; mỗi attempt đòi `authorized()` trước+sau; `put_if_absent` + lifecycle_guard; `RunEventLifecycleRejected→CONFLICT`; exception attempt0 retry, attempt1→UNKNOWN; tuple shape validate `(event, created)` bool.

### A7. runtime/events/store/base.py (372L)
- `IncompleteMessageRunLookupError`: lookup không chứng minh complete.
- `RunEventStoreNotCommittedError`: batch write KHÔNG commit event nào mới được retry (sub-agent event batch contract).
- `RunEventLifecycleRejected`: guarded singleton write bị từ chối vì Run hết live.
- `SessionAwareRunEventLifecycleGuard`: guard reuse DB writer session; `check_in_session`.
- `normalize_message_ids`, `match_ai_message_run_id`.
- `RunEventStore` ABC — 7 guarantees: put retrievable; seq strictly increasing/thread; list_messages chỉ category=message; list_events full run; envelope fields + detached snapshots (mutate input/receipt/list-result KHÔNG alias stored state, kể cả nested); find_latest… empty input = no storage work + Incomplete thay vì partial; isolation.
- Methods: `put(*)`; `put_batch(list[dict])` (journal flush); `put_if_absent(*, user_id=AUTO, lifecycle_guard)` — check+write serialize với ordinary writers, `(record, created)`, singleton durability cho terminal receipt, guard evaluated under mutation fence (non-reentrant — guard KHÔNG callback vào event store, deadlock), DB dùng active session; `list_messages(limit/before_seq/after_seq)` bidirectional cursor; `find_latest_ai_message_run_ids` (default: backward bounded windows, Incomplete khi full page không safe progressing seq); `list_events(thread,run,event_types/task_id/limit/after_seq)`; `list_messages_by_run`; `get_last_visible_ai_seq_by_run`; `count_messages`; `get_message_seqs(thread,identities)`; `delete_by_thread/delete_by_run`.

### A8. runtime/events/store/memory.py (265L)
- `MemoryRunEventStore`: dict process-local; mutation cùng event loop. Indexes: `_events`, `_messages`, `_events_by_run`, `_messages_by_run`, `_seq_counters` + per-thread asyncio lock. Copy caller-owned content lúc admission (deepcopy).
- `_next_seq` per-thread; `put/put_batch/put_if_absent` (check event_type/run singleton); reads bisect O(log m) trên `_messages_by_run` cho by_run; `get_last_visible_ai_seq_by_run`: newest category=message + type ∈ {llm.ai.response, ai_message}, caller KHÔNG startswith "middleware:"; `get_message_seqs`: earliest seq wins (re-persisted copy thua tiebreak); delete: user_id parity-only.

### A9. runtime/events/store/jsonl.py (544L)
- `JsonlRunEventStore(base_dir)`: 1 file/run `.deer-flow/threads/{tid}/runs/{rid}.jsonl`, split LF (Unicode line-sep trong field = data).
- `_is_safe_id/_validate_id`: filename-safe run/thread id (chặn traversal); `_existing_run_file` reject unsafe run_id.
- Seq: process-local counter + `_compute_max_seq` scan toàn thread + `_read_seq_watermark/_save_seq_watermark` — watermark lưu TRƯỚC delete run, corrupt → fail closed. Multi-process trùng seq (single-process only).
- `_run_mutation`: drain admitted mutation qua cancellation (to_thread chỉ stop awaiter); started mutation drains.
- `put/put_batch`: reserve seq batch dưới 1 per-thread lock; group by run append per-run file; rollback restore original sizes nếu fail → `RunEventStoreNotCommittedError` chỉ khi chưa có thread group nào commit (multi-thread sequential, later fail không rollback earlier — caller nhận RuntimeError partial). `_append_records`: mkdir, crash-recovery newline fix (valid JSON thiếu newline hoặc partial record → không concatenate), append `a+b`.
- `put_if_absent` + lifecycle_guard → `RunEventLifecycleRejected`.
- Reads: `_read_thread_events` sort seq; `find_latest_ai_message_run_ids`, `get_message_seqs` (earliest wins), `get_last_visible_ai_seq_by_run` (non-middleware AI), deletes (user_id parity).

### A10. runtime/events/store/db.py (769L)
- `_is_transient_db_error`, `_parse_created_at`.
- `DbRunEventStore(session_factory)`: SQLAlchemy `run_events`, cắt trace `max_trace_content`, fencing `producer_fencing` + `producer_cutover_id`, transient-DB-error retry.
- `_get_write_lock(thread_id)`: per-thread seq-assignment lock (async).
- `validate_producer_fencing`; `_row_to_dict`; `_truncate_trace`; `_content_to_db` (content_sha256=sha256(db_content)); `_user_id_from_context` soft-read ContextVar (None = no filter/stamp).
- `_prefilter_substrings`: identity `kind:raw_id` → LIKE-match raw ids, None = full-scan.
- `_acquire_thread_mutation_fence(session, thread_id)`: cross-process fence; PG advisory lock; `SELECT max...FOR UPDATE` dialect-guard.
- `_max_seq_for_thread`, `_raise_seq_watermark` (allocation floor).
- `_admit_events(session, events)`: hold T then R đến COMMIT; NO status-derived producer authority. Phân nhánh theo authority.source: producer (row lock match incarnation/epoch/owner/retention, producer_state open), history_seed (`_admit_history_seed`: reservation checkpoint_write/pending/open + lease live + thread incarnation match), takeover (status=error + producer_state=revoked), audit (`audit.*`), else reject. PG: `set_config('deerflow.event_authority', json)`.
- `close_producer(authority)`: explicit drained closure; chỉ source=producer; row match → producer_state=closed; không infer từ Run.status.
- `put` (low-frequency, dedicated txn + FOR UPDATE; caller duy nhất worker.run_agent human_message 1/run); `put_batch` (1 lock/batch, multi-seq); `put_if_absent` (idempotent singleton + `_max_seq_for_thread` cùng PG advisory lock; lifecycle_guard → Rejected).
- Reads: `list_messages`, `evidence_receipt` (durable bounds sau producer drain), `_invalidate_evidence`, `list_events`, `list_messages_by_run`, `get_last_visible_ai_seq_by_run`, `get_message_seqs`, deletes trong mutation fence.

### A11. runtime/runs/input_control.py (317L)
- `ChildInputGate`: `result_id=uuid4`, `can_queue`, `resume` Event set sẵn, `paused` Event; `boundary()` poll 0.05s → HumanMessage `{hide_from_ui, untrusted_input}` hoặc None; `release/close`; `finish(stop_reason)`: hard-stop (token_capped/loop_capped) → close; else loop boundary → `{jump_to:model}`.
- `_dispatch_message_id(request)`: id AIMessage mới nhất phát tool_call id (graph capture parity).
- `RunInputControl(inputs, agent_runs, thread_id, checkpointer, on_result, on_replan)`: per-call gate (`children: call_id→(gate,execution_id)`), `delivered/acknowledged` sets, `interrupted_children`, `receipts`, `deferred_usage`, `pending/finished_calls`, task sets.
- `child(call_id)`: reuse nếu chưa closed; provider reuse finished call id → gate mới (`interrupted_children.discard`).
- `deliver(state)`: claim_steer → entries; attribute_deferred_subagent_usage + receipts; steer mới → `steering_active`, interrupt children snapshot; steer rút trước delivery → chỉ interrupted children giữ paused; HumanMessage steer (`run_input_id/source/run_id`, extension-input name + hide/untrusted khi non-user); update `{messages, applied_run_inputs:{run_id,ids}, delegations}`.
- `confirm_checkpoint()`: durable write graph (kể cả summary xóa Human gốc); acceptance KHÔNG phải ack; track applied_run_inputs → acknowledge.
- `wait_tool(request, handler)`: gate trước schedule (input đến ngay vẫn kịp); native task + close callback; poll pending 0.5s → pause all children, `pending_calls/observed_tasks`, watcher `_observe`, trả ToolMessage subagent_pending (result_id, hide). BaseException → cancel native + gather.
- `_observe`: await native → extract_delegations + token usage deferred + receipt HumanMessage (json {source:subagent...}, name=SUBAGENT_RESULT_MESSAGE, untrusted); failure → `_failure` (cancelled/failed).
- `finish_graph`: hard-stop → stop all; steering end → resume; pending/receipts → jump model; else đợi tasks; `close(delivered)` atomic với input admission (steer concurrent vẫn có turn); task exception propagate.
- `close()`: cancel children execution + gates + tasks; failure cho pending-finished gap.
- `run_input_control(context)`: lấy từ INPUT_CONTEXT_KEY, type-check.

### A12. runtime/runs/inputs.py (221L)
- Bounds: `MAX_INPUTS=16`, `MAX_INPUT_BYTES=16KiB`, `MAX_TOTAL=64KiB`; `INPUT_CONTEXT_KEY`.
- `InputConflict`, `InputCancelled` (dispatch claim thấy cancelled).
- `RunInputs(store, run_id, user_id, worker_id)`: `read` deepcopy; `_change(change, owned)` — owned đòi worker_id, serialize qua `store.mutate_run_inputs` với status/cancel.
- `submit(request_id, text, mode queue|steer, context, source user|extension, attachment_stage)`: idempotent request_id (khác text/mode/context/source/files → Conflict); reject closed/finishing/cancelled; attachment chỉ queue + `queue_attachments` flag; bounds count+bytes; message_id=`uuid5(NAMESPACE_URL, deerflow-input:{run}:{req})`.
- `acknowledge/claim_steer/close/reopen/pause`: owned worker; pause → not_applied; reopen chỉ pending/running + set queue_attachments (rolling-upgrade guard: Gateway cũ không dispatch text lẻ).
- `dispatched/begin_attachment_publication/publication_failed/publication_succeeded`: attempt fencing, run_id binding, published flag; failed retryable (attempt+1, unbind).
- `claim(input_id, retry)`: chỉ sau run finished; applied không run_id → Conflict; queue retry đòi status=success + no stop_reason + mode queue + not not_applied; → dispatching.
- `cancel`: chỉ pending/not_applied/cancelled.

### A13. runtime/runs/naming.py (16L)
- `resolve_root_run_name(config, assistant_id)`: context/configurable `agent_name` non-blank → đó; else assistant_id hoặc "lead_agent". LangChain/LangSmith tracing.

### A14. runtime/runs/schemas.py (37L)
- `ThreadOperationKind`: run/checkpoint_write/artifact_write/artifact_archive/branch/delete (exclusive admission).
- `RunStatus`: pending/running/success/waiting_for_input/error/timeout/interrupted.
- `DisconnectMode`: cancel/continue (SSE consumer).
- `EVIDENCE_ORIGINS={interactive,scheduled,extension_evaluation,unknown}`; `GOAL_RUN_HARD_STOP_REASONS={token_capped,loop_capped}`.

### A15. runtime/runs/store/memory.py (716L)
- `MemoryRunStore`: dev/test default, tương đương RunManager._runs. `put(run_id, *, thread_id, assistant_id, user_id, model_name, status, operation_kind, multitask_strategy, metadata/kwargs, error, stop_reason, goal_verdict, created_at, owner_worker_id, lease..., idempotency_key/evidence_origin/agent_id/idempotency_request)`: snapshot write idempotent; preserve cancel_action/cancel_requested_at + run_inputs qua retry; index thread bucket sau khi build xong.
- `_index/_unindex_run`, `_next_change_seq/_mark_changed`, `get/list_changed/list_by_thread/list_by_thread_created_at/list_successful_regenerate_sources/list_edit_regenerate_runs/get_many_by_thread`.
- `update_status/answer_approval/restore_approval/start_run/update_model_name/delete/delete_by_thread` (chỉ historical runs, giữ internal operation rows — mirror RunRepository); `update_run_completion/update_run_progress/list_pending/list_inflight/aggregate_tokens_by_thread`.
- `merge_owned_metadata/update_lease/renew_lease/request_cancel/finalize_if_not_cancelled/claim_for_takeover/list_inflight_with_expired_lease/create_thread_operation_atomic`.
- `mutate_run_inputs/list_input_runs/active_input_run` (input serialization seam).

### A16. runtime/runs/stream_cleanup.py (111L)
- `close_agent_stream(stream)`: aclose trước khi propagate caller cancellation; teardown (provider/graph/tool) phải xong trước khi caller release run-scoped resources. Đếm `caller.cancelling()`, consume new host cancellations (uncancel) nhưng giữ 1 deferred khi không có active exception; shield close_task; phân biệt close-task tự cancel (`_stream_close_cancelled`) vs host cancel; exit failure chain vào active exception, else re-raise deferred/close_failure.

### A17. runtime/store/_sqlite_utils.py (36L)
- `resolve_sqlite_conn_str`: ":memory:" passthrough; relative path → absolute CWD; `file:` URI giữ nguyên. `ensure_sqlite_parent_dir`: mkdir parent, no-op memory.

### A18. runtime/store/provider.py (225L) + async_provider.py (125L)
- `_ensure_postgres_schema`, `_resolve_store_config` (legacy `checkpointer` section thắng unified khi hiện diện → Store giữ tương thích), `_get_store_config` (không giữ singleton lock khi load config — tránh cross-provider lock inversion), `_sync_store_cm(config)` (tạo/teardown sync Store), `get_store()` singleton (double-check; config resolve ngoài lock; `get_app_config()` FileNotFoundError→None), `reset_store()`, `store_context()` one-shot không cache.
- async: `_async_store` CM (lifespan), `make_store` (legacy/unified/memory-sqlite-postgres).

### A19. runtime/stream_bridge/base.py (163L)
- `StreamEvent(id monotonic→SSE id/Last-Event-ID, event, data)`; `StreamGap(requested_event_id, earliest/latest_available)` — replay gap ≠ run completion; retained bounds cho reload durable state; None khi buffer trống.
- `StreamProducerLeaseState`: untracked/active/expired. `StreamBridge` ABC: `publish/publish_end/subscribe(last_event_id, heartbeat)→ StreamItem (Event|Gap) + HEARTBEAT_SENTINEL/END_SENTINEL`; `cleanup(run_id, delay)`; `ping` (readiness; default True; cross-process override bounded, False thay vì raise); lease: `start/finish/abort/transfer/producer_lease_state/cleanup_expired_producer`; `close` default no-op. Heartbeat validate: finite 0< x ≤ MAX.
- Config: `deerflow.config.stream_bridge_config` DEFAULT/MAX_HEARTBEAT.

### A20. runtime/stream_bridge/memory.py (258L)
- `_RunStream(events, condition, ended, start_offset, last_timestamp_ms, last_evicted_id, retired)`.
- `MemoryStreamBridge(queue_maxsize=256, heartbeat)`: per-run event log; `_next_id` = `{max(ts_ms):int}-{seq}` monotonic trong generation (wall-clock step-back guard); `_parse_event_seq` regex `[0-9]+-([0-9]+)`, digit-limit safe → None; `_resolve_start_offset`: retired→Gap; None→start; last_evicted==cursor→start; seq arithmetic O(1) + verify id tại index (evicted exact = known predecessor → start; below watermark → Gap; unknown ≥ watermark → legacy replay-earliest + warning); `stream_exists`; `publish` deepcopy + reject sau retired/ended/closing (không consume seq); overflow evict + start_offset+=n; `publish_end` idempotent; `subscribe`: retired→END nếu ended+cursor tại tail else Gap + stop; fell-behind→Gap+stop; ended→END; else wait heartbeat→HEARTBEAT; yield deepcopy Event (sentinel identity giữ); `cleanup(delay)`: retire generation (clear payloads, pop registry, notify) — readers cũ giữ object; `close`: generation fence — `_closing` + `_active_closes` đếm; overlapping closes không reopen admission; cancelled close release fence để retry; sau close bridge reusable (generation mới).

### A21. runtime/stream_bridge/redis.py (1075L)
- `_ProducerLease`; `RedisStreamBridge(redis_url, queue_maxsize, heartbeat, max_connections, stream_ttl, legacy_end_scan, producer_lease_recovery_enabled)` — `supports_cross_process=True`. Key: stream/producer-tracking/active; TTL chống leak.
- Producer lease: `_start_producer_lease` (keyed lock + owner_task bắt buộc; same-task reentry True); Lua-tx validate producer token + detect END + append (1 txn); `_renew_producer_lease` loop đến deadline, RedisError/Timeout retry đến deadline rồi `_cancel_lost_producer`; `_ensure_producer_can_publish` (closing/lost/stopped → RuntimeError); `_xadd_owned/_xadd_without_active_producer` (maxlen data / maxlen+1 với END); `_stop/_finish/_abort/_transfer`; `producer_lease_state/cleanup_expired_producer`; `_xadd_retained`.
- Encode/decode: `_encode_data/_decode_data` (NaN/Infinity → JSON an toàn cho SSE decoder), `_decode/_entry_from_redis/_is_end_entry`, `_parse_stream_id/_stream_id_lt/_response_tail_id`, `_normalise_fields`.
- `publish/publish_end` (maxlen / maxlen+1 giữ END marker); `stream_exists`; `ping` lazy-connect, False khi RedisError.
- `subscribe`: cursor `0-0` hoặc last id; unknown id → tail/`0-0` nếu END (không replay toàn bộ); atomic snapshot pipeline (xrange+xrevrange+xread) vì blocking XREAD không vào txn; gap khi cursor < retained earliest; live poll + blocking wake-up; heartbeat; END sentinel; closing → RuntimeError.
- `cleanup/close`.

### A22. runtime/stream_bridge/async_provider.py (108L)
- `_resolve_config` (app_config.stream_bridge else global), `_resolve_redis_url` (config → DEER_FLOW_STREAM_BRIDGE_REDIS_URL → REDIS_URL → localhost). `make_stream_bridge(app_config)`: None/memory → Memory(maxsize, heartbeat); redis → Redis(redis_url, maxsize, heartbeat, max_connections, ttl, legacy_end_scan, producer_lease_recovery); else ValueError. `await_drained(bridge.close())` khi exit lifespan.

### A23. runtime/checkpoint_cache/base.py (94L)
- Entry `{"writes":[...],"seed"?}` keyed (db,thread,ns,checkpoint,channel); append-only lineage, history loại pending writes của target → immutable, không invalidation; delete duy nhất thread-scoped lifecycle purge.
- `CACHE_FORMAT_VERSION=2` (v1 mis-ordered do resort task_id thay vì writes_sort_key; upgraded readers skip bằng prefix mới).
- `valid_history_entry` (writes list of [str,str,?], optional channel match); `make_history_key` (thread readable + sha256(ns\0id\0channel)[:24]); `thread_key_stem`; `CheckpointCacheStats`; `CheckpointHistoryCache` (aget/aset/adelete_thread/stats/aclose) + `SyncCheckpointHistoryCache` (embedded/TUI memory-only).

### A24. runtime/checkpoint_cache/memory.py (87L) / redis.py (170L)
- Memory LRU process-local + stats; `_copy_entry` deep-copy nested writes + seed cả hai chiều; `enabled`; `delete_thread` purge; disabled cache (`max_entries==0`) pass-through.
- Redis shared backend, TTL chỉ chống leak; `adelete_thread` purge cả active + previous default namespace (v1→v2 upgrade cùng DB identity); custom namespace cần operator migrate; `_warn` diagnostics không đổi fallback; lazy client; stats.

### A25. runtime/checkpoint_cache/provider.py (108L)
- `_stable_postgres_identity`: host/port/database (hash raw URL đổi theo credential rotation → cold cache; unparseable → raw string). `checkpoint_cache_db_hash`: memory/sqlite-path/postgres identity → sha256[:12] (2 deployments chung Redis không collide). `_default_key_prefix = ckpt-hist:v{VERSION}:{dbhash}`; custom `key_prefix` override. `make_checkpoint_cache(app_config, serde)`: None/memory/max_entries==0 → disabled memory; redis → RedisCheckpointHistoryCache(ttl, legacy prefix v1 nếu không custom); else ValueError.

### A26. runtime/checkpointer/provider.py (286L) + async_provider.py (257L)
- Sync: `_ensure_postgres_schema`, `_resolve_checkpointer_config` (legacy thắng), `_get_checkpointer_config` (ngoài lock), `_sync_checkpointer_cm` (memory/sqlite/postgres + setup), `_wrap_sync_if_delta` (mode process-frozen thắng; database.checkpoint_config...), `get_checkpointer` singleton (resolve config + app_config ngoài non-reentrant lock trước khi acquire — tránh reload deadlock), `reset_checkpointer` (exit ctx + clear cache/prefix), `checkpointer_context` one-shot.
- Async: `_prepare_sqlite_checkpointer_path/_prepare_database_sqlite_path`, `_build_postgres_pool` (TCP keepalive + check), `_ensure_postgres_schema_with_pool`, `_ensure_postgres_imports` (ImportError khi thiếu extra), `_async_checkpointer/_async_checkpointer_from_database/_select_inner_checkpointer` (ưu tiên legacy → unified), `make_checkpointer` CM (open enter, close exit, không singleton).

### A27. runtime/checkpointer/cached_saver.py (354L)
- `CachedHistorySaver`: read-through delta-history cache trên saver chuẩn. Correctness: history là hàm thuần của sealed ancestor chain (LangGraph loại pending writes của target) → cache an toàn.
- `_checkpoint_ref/_channel_writes` (canonical delta order, InMemorySaver writes_sort_key).
- `aget_delta_channel_history/get_delta_channel_history`: miss→`_compose_or_walk/_aresolve/_resolve_sync` (đệ quy từ nearest warm ancestor; parent materialized có channel → seed hit; depth hết → 1 inner fast-path walk 2 SQL; mỗi level compose được cache → warm frontier theo run; stats compose_hits/full_walks); disabled cache → walk thẳng; sync đòi SyncCheckpointHistoryCache.
- Delegation显式: get_tuple/list/put/put_writes/delete_thread/delete_for_runs/copy_thread/prune + async twins; `ainvalidate_history_cache` (storage retention xóa ngoài chain); `get_next_version`.

### A28. runtime/checkpointer/seed.py (93L)
- `put_sql_seed(saver, config, checkpoint, metadata, validate)`: atomic với delete. Unwrap CachedHistorySaver → source. SQLite: stage empty-root row (`INSERT...WHERE NOT EXISTS`), `BEGIN IMMEDIATE` writer lock, validate rồi commit; rollback khi admission đổi. Postgres: advisory lock `pg_advisory_xact_lock(checkpoints::regclass, hashtext(thread))` + READ COMMITTED (delete chờ seed thấy commit ngay cả repeatable-read), `aget_tuple` None → `aput`. Khác → False.
- `delete_thread_checkpoints`: cùng txn/lock; CachedHistorySaver → `ainvalidate_history_cache`.

### A29. runtime/checkpointer/thread_spans.py (97L)
- `ThreadSpan(thread_id, first_checkpoint_id, latest_checkpoint_id)`; `list_thread_spans(checkpointer, order_by first|latest, limit)`: SQL `MIN/MAX(checkpoint_id) GROUP BY thread_id WHERE checkpoint_ns=''` trên PK index (SQLite params `?`, Postgres `%s` + dict rows); CachedHistorySaver unwrap `_inner`; fallback `_scan_thread_spans` (list(None) 1 lần, chỉ root ns, min/max, sort thread rồi order desc). Dùng checkpoint_id UUID6 order (ts copy từ goal write không phải recency); branch seed (step 0) không giả định first hình dạng.

---

## PART B — DF-CAP-0107: runtime host primitives (7 files)

### B1. runtime/assembly_evidence.py (63L)
- `_capture` ContextVar + `capture_requested/capture_assembly`; `_key=secrets.token_bytes(32)` process secret (restart đổi).
- `_digest` = HMAC-SHA256(json sort_keys, ensure_ascii) — keyed versions, không raw.
- `project_assembly_evidence(descriptor, thread_id, run_id)`: chỉ AgentAssemblyDescriptor else None; parameters allowlist {temperature,top_p,top_k,max_tokens,max_completion_tokens,seed,frequency_penalty,presence_penalty} type bool/int/float; model_version=HMAC(model_parameters, thinking, effort); instructions=HMAC(base_prompt_hash); tools=HMAC(asdict tools + deferred names); skills=HMAC(enabled + catalog hash); policy=HMAC(asdict middlewares + effective_policies); version=HMAC(trừ thread/run); >8000 bytes → ValueError. KHÔNG lộ prompt/URL/credential.

### B2. runtime/cancellation.py (63L)
- `wait_for_task_until(task, deadline)`: chờ qua repeated caller cancellation (except CancelledError → continue) không cancel task; False khi hết deadline.
- `_drain_context_exit(awaitable)`: shield exit; caller cancel trong exit → chờ tiếp; exit failure thay/chain cancellation (match context-manager semantics); exit success → re-raise caller cancellation.
- `drained_async_context(manager)`: giữ entered context đến khi exit settle hoàn toàn (BaseException path: suppressed? else raise).

### B3. runtime/context_keys.py (36L)
- `MCP_BROWSER_USER="__deerflow_mcp_browser_user"`; `CURRENT_RUN_PRE_EXISTING_MESSAGE_IDS`; `CHECKPOINT_AGENT_NAME_METADATA_KEY="deerflow_agent_name"` + `DEFAULT_AGENT "__default__"` sentinel (không nhầm legacy missing thành default agent); `PROJECT_CONTEXT_KEY` (server-pinned `{project_id,name,instructions,shelf,shelf_hash}`, client không supply — Gateway pop cả 2 run-config sections, worker merge từ chối); `AGENT_AUTH_CONTEXT_KEY`.
- `checkpoint_agent_binding_metadata(metadata)`: chỉ từ persisted checkpoint metadata; non-mapping/missing/blank → {} (fail-closed memory write).

### B4. runtime/converters.py (136L)
- `_ROLE_MAP` human→user, ai→assistant, system, tool. `langchain_to_openai_message`: Human/System → {role,content}; Tool → {role:tool, tool_call_id, content}; AI: tool_calls → OpenAI function format (args dict→json, str giữ), content null khi rỗng + tool_calls (OpenAI spec), multimodal list giữ; response_metadata finish_reason.
- `_infer_finish_reason` (tool_calls→"tool_calls" else metadata else "stop"); `langchain_to_openai_completion` ({id, model, choices[0]{message, finish_reason}, usage prompt/completion/total hoặc None}); `langchain_messages_to_openai`. SPARE: không wired vào RunJournal (journal dùng model_dump).

### B5. runtime/keyed_lock.py (147L)
- `AsyncKeyedLockTable`: per-key serialize, không giữ idle keys. Per-loop entries (WeakKeyDictionary loop→dict) vì asyncio.Lock loop-affine; guard thread lock chỉ registry. Participants đếm TRƯỚC await → entry discoverable, caller mới không tạo lock thứ 2 bypass waiter; cancelled waiter checkin qua finally (participants-=1; reclaim khi 0 + unlocked + cùng object; rỗng → pop loop).
- `KeyedLockTable`: thread-side twin (threading.Lock), cùng discipline.

### B6. runtime/run_origin.py (80L)
- `DEERFLOW_ORIGIN_KEY="deerflow_origin"`; `ORIGIN_KINDS={schedule,im_channel,github,extension,mcp_notification,subagent_batch}`. Gateway drop bản client, chỉ server launcher stamp (app.gateway.run_origin). Khác `deerflow_scheduled_origin` message-level.
- `admit_origin(value)`: mapping, keys ⊆ {kind,provider,namespace} (thừa → reject toàn bộ); kind ∈ KINDS; provider `^[a-z0-9_-]{1,32}$` fullmatch; namespace 1–96 chars, không ":". Trả clean copy.
- `make_origin` (server launcher; ValueError khi malformed); `origin_kind_of(metadata)`. Pin `contracts/thread_origin_contract.json`.

### B7. runtime/serialization.py (178L)
- `serialize_lc_object`: None/str/int passthrough (bool ok); float non-finite (NaN/inf từ json.loads("1e400"), logprob -inf) → None (RFC 8259; SSE format_sse/Redis encode lenient phát NaN token làm langgraph-sdk/useStream fail; REST JSONResponse allow_nan=False → HTTP 500). Pydantic v2 model_dump đệ quy (non-finite nested), v1 .dict, LangGraph Interrupt (__slots__ → {value,id}), fallback str/repr.
- `serialize_channel_values`: strip `__pregel_*`, GIỮ `__interrupt__` (SDK phát hiện interrupt từ values #3595).
- `strip_data_url_image_blocks`: chỉ hide_from_ui messages, content list, block image_url data: → drop (legacy checkpoint base64 payloads; text/https/non-hidden giữ; order/count giữ).
- `serialize_channel_values_for_api` (serialize + strip); `serialize_messages_tuple` ((chunk,metadata): metadata non-finite normalize, tuple LangGraph → list JSON wire); `serialize(obj, mode)` (messages/values/default). Consumers: worker SSE + threads REST. Persisted checkpoint KHÔNG qua đây.

---

## PART C — DF-CAP-0108: extension host internals (12 files)

### C1. extensions/gateway.py (667L)
- Mount contributed routers SAU AuthMiddleware; principal per-request (`resolve_principal/require_admin` trên app.state), không host auth context.
- `_RouteClaim(path, matcher, methods, scopes, mount_prefix, standard_convertors)`; `_route_path_matcher/_methods/_scopes/_claim(recompile)` — recompile qua compile_path tại include time (không dùng regex cũ).
- Public/exact-path guard: `_HOST_PUBLIC_PATH_PREFIXES` (/health,/docs,/redoc,/openapi,/api/v1/auth/oauth/,/callback/,/api/webhooks/), `_HOST_PUBLIC_EXACT_PATHS` (login/register/logout/setup/initialize/providers), `_HOST_CSRF_EXEMPT_ME` + `_CSRF_STATE_CHANGING_METHODS`. `_path_template_can_start_with` (tokens literal/parameter + cache đệ quy, convertor witness có thể extend prefix) + `_claim_can_enter_prefix/exact_path` (exact: slash-only witness bounded len(path)+2; custom regex fail-closed). Từ chối router lấn host public/reserved.
- Clash: `_router_routes` (cấm on_startup/shutdown, lifespan, Mount, WebSocketRoute, non-Route; recompile+public check từng route); `_methods_overlap/_dispatches_overlap` (websocket luôn overlap); `_path_shape/_convertor_covers` (path⊃{int,float,uuid}, str⊃{str,int,float,uuid}, float⊃{float,int}); `_path_segments` (literal/parameter/compound); `_static_segment_matches/_compound_segment_covers/_compound_is_ascii_digits/_segment_excludes_newline/_compound_segment_matches_static/_segment_covers/_segmented_path_covers` (path-prefix mount, compound shapes); `_matcher_covers/mount_prefix` (regex equal, no-convertor fail-open, static match, segmented cover); `_find_route_clash` (tentative owners + candidate).
- `include_contributed_routers(app, extensions)`: thu owners từ app.routes; từng source: validate → clash → skip diagnostic (fail-open) else `app.include_router` với route_mark rollback (del routes[mark:]) khi copy fail giữa chừng; owners+=routes; mounted log.
- `start_services`: registration order, fail-open từng item; base ExtensionRuntimeDeps (app_store, policy projection, session_factory, run_evidence_reader, agent_runs_restore); per-source completed_evidence+skill_mutations (replace dataclass, preserve legacy identity khi cả 2 None); ModelInvocationService → start_with_host; CancelledError chỉ propagate khi cancellation_count tăng (host cancel thật), else diagnostic; attempted_services record TRƯỚC await (service fail/cancel vẫn owns stop).
- `stop_services`: reverse order, budget mỗi item `asyncio.timeout(30s)`; Timeout/Cancelled/Exception → diagnostic, tiếp tục shutdown.

### C2. extensions/host_access.py (91L)
- `EvidenceAccess(owners tuple ≤1000, unique, exact nonempty ≤128, strip==self, không *, không control chars)` — frozen, extra forbid.
- `SkillMutationAccess(EvidenceAccess + operations ⊆ {stage,check,commit,revert} + trigger_agents/target_skills exact + topology Literal["single_host_local"]|None` — operator assertion POSIX single host + shared local disk, không NFS/CSI; `skill_names` canonical `[a-z0-9]+(-[a-z0-9]+)*` ≤64.
- `HostAccess(ExtensionHostAccess + evidence + skill_mutations)`; `granted` = evidence.owners/mutations.owners/operations.
- `BoundHostAccess(plugin_id, access).allows(operation, owner_id, name)` — grant ∈ operations + owners + target_skills.
- `bind_host_access(specs)`: chỉ enabled + granted; đòi unique name + use (Counter ==1) — đổi name/entrypoint = durable identity mới; binding key sha256(json[name,use]).

### C3. extensions/injection.py (139L)
- `inject_middlewares(middlewares, anchors, scope, ctx, extensions, isolation_diagnostic_sink)`: merge contributed vào host stack tại điểm compose duy nhất. Validate từng contribution: MiddlewarePlacement type, scope AgentScope, placement Placement, order int (not bool), middleware AgentMiddleware; scope filter `placement.scope & scope`. Sort (order, registration idx) reproducible. Anchor resolve từ cuối (insert đẩy index sau → làm từ back; cùng target index: sort (index,priority) reverse để higher-priority outermost cuối cùng). Secondary anchor → warning diagnostic (observation semantics có thể khác guarantee). LangChain unique names: `extension:{source}:{inner}:{priority}` + suffix _2..; wrap IsolatedMiddleware; provenance {index:source}; construction fail → error diagnostic + skip.

### C4. extensions/isolation.py (380L)
- `IsolatedMiddleware`: mọi contributed middleware — exception → diagnostic + fail-open (run tiếp tục); genuine run cancellation (GraphBubbleUp + CancelledError không phải của contributor) propagate; KHÔNG cộng model request/tool side-effect khi recovery (pre-handler fail → gọi handler(request gốc) 1 lần; post-handler fail → trả captured result; handler fail → owned by graph error policy).
- Interface mirror đầy đủ (LangChain class-level identity check): `_implemented_hooks` (type(inner).hook is not AgentMiddleware.hook); `_wrapper_subclass(hooks)` cached per hook-set (+ silent pass-through counterpart cho wrap pair sync/async thiếu 1 bên, vì LangChain wire cả 2 khi 1 bên tồn tại); `__new__` chọn subclass; `__init__` mirror tools/transformers/state_schema per-instance (copy protocol: `__copy__` state-preserving, không rebuild — giữ narrowed tools qua normalize/copy chain); name graph-safe (`[^A-Za-z0-9_.-]→_`).
- tracked_handler: đúng 1 call (duplicate → RuntimeError), dùng request gốc (observational contract v1 — không substitute sau policy/authorization), capture result/error/traceback; sync+async twins; lifecycle hooks fail-open → None.
- `source` property cho provenance/ordering blame.

### C5. extensions/ordering.py (120L)
- `OrderingConstraint(outer, inner, reason)`; `_indices_of` (unwrap IsolatedMiddleware.inner); `assert_ordering(middlewares, provenance, constraints)`: no-op khi 1 bên vắng; violation → RuntimeError nêu outer/inner indices + reason + culprits (provenance sources hoặc "core middleware order"). Hard failure duy nhất (wrong behaviour không error).
- `core_ordering_constraints()` @cache, resolve lazy (tránh import cycle extensions→middlewares): ToolProgress outer ToolErrorHandling (deerflow_tool_meta stamp); ToolReceipt outer ToolErrorHandling + 5 short-circuiters (ArtifactResolution, Guardrail, SandboxAudit, ReadBeforeWrite, ToolProgress — receipt trước short-circuit); ArtifactResolution outer 4 policy (handle resolve trước auth/audit/write/progress inspection).

### C6. extensions/policy.py (39L)
- `project_host_policy(app_config, token_budget_config, max_subagents_per_run)`: HostPolicySnapshot(token_budget_enabled, max_input/output/total_tokens, warn/hard fractions, max_subagents_per_run). Độc lập Gateway plumbing — lead/subagent builder dùng được. Non-int khi _UNSET → None.

### C7. extensions/registry.py (286L)
- `LoadedExtensions` immutable (app_store + 10 buckets tuple + has_* flags + needs_task_store); mọi entry attributed source (diagnostics/provenance/ordering blame).
- `ExtensionRegistry` (mutable, registration-phase; subclass của public Protocol để type-check): `attributed_to(source)` ctx; `_source`; `plugin/workspace_search/middlewares/knowledge_provider/task_lifecycle/system_model_observer/agent_assembly_observer/context_compaction_observer/service/routers`; `discard(source)` (install fail giữa chừng); `mark()` bucket lengths tuple(10) → `rollback_to(mark)` positional (2 specs chia `use` khác config — delete by source lấy nhầm instance kia); `build()`; `EMPTY_EXTENSIONS`.

### C8. extensions/run_evidence.py (168L)
- `_scope_fingerprint` sha256(user|"*")[:16]; `_encode_cursor` base64url({q:change_seq, r:run_id, s:scope, v:1}); `_decode_cursor` (None→(-1,""); version/scope/type-check → InvalidRunEvidenceCursor).
- `_status_view/_event_view` (deepcopy content + redact_metadata_secrets metadata).
- `StoreRunEvidenceReader(run_store, event_store, user_id)`: `_validate_limit` 1..2000 int non-bool; `list_changed_runs` (limit+1, next_cursor từ last); `get_run_status` (thread match + operation_kind run); `list_run_events` (after_seq validate; invisible run → empty page (không lộ existence); limit+1).
- `StoreRunEvidenceReaderFactory.for_principal`: principal type + user_id nonempty stripped, không normalize auth identity.

### C9. extensions/completed_run_evidence.py (322L)
- `HostCompletedRunEvidenceReader(run_store, event_store, plugin_id, owner_ids)`: bindings từ installation grants (không call args); cùng-DB durable stores (`run_store._sf is event_store._sf`) else UNSUPPORTED; owner allowlist explicit nonempty, không "*"; scope=sha256([plugin_id, sorted owners]); cursor base64([1, scope, kind, reference, position]) ≤2048, kind runs=[seq:int≥0, run_id:str] else int≥0.
- `list_changed_runs(limit≤200→EvidenceLimits)`: SQL change_seq paging, page ≤1MiB (`_size`); `get_snapshot` (seal_state: pending + run hết + lease hết → partial; revision/cursor/position; content bytes/hash; resolve_snapshot per-call authz; `read_events` bounded + LIMIT_EXCEEDED thay vì invent hash: legacy digest cap 1MiB/64 chunks/2s).
- Lưu ý: file đọc 39–158 chi tiết + AST phần còn lại (revision_for_run, _event_conditions, _content_bytes/hash, _resolve_snapshot, resolve_snapshot, read_events).

### C10. extensions/documentation.py (131L)
- `validate_documentation(value, strict_metadata)`: schema_version int==1; id `[A-Za-z0-9][A-Za-z0-9._/-]{0,127}`; locales dict 1..20, key `[a-z]{2}(-[A-Za-z]{2,8})?`, title/description text ≤4000, usage 1..12 steps {title,description}, requirements ≤12; category ∈ CATEGORIES (5) + icon ∈ ICONS (24) — strict raise, runtime omit→"other"/default; docs_url https public (no userinfo, port access validate); public projection JSON UTF-8; unknown/private fields loại.
- `read_documentation(source)`: module đã import (không import disabled plugin), beside entrypoint `deerflow-extension.json`, ≤64KiB, strict=False. Không inspect deployment config.

### C11. extensions/model_invocation.py (263L) + model_access.py (94L) + model_schema_worker.py (57L)
- `ModelInvocationGrant` (roles dict nonempty stripped ≥1, max_concurrency 1..64 default 2, timeout 0..600 default 60, max_input_chars ≤1MiB default 256Ki, max_output ≤1MiB default 64Ki; extra forbid, no inf/nan).
- `ModelInvocationScope(source, grant)`: 1 install = 1 budget; `bind(app_config)` → HostModelInvoker (lazy import, tránh provider import lúc startup).
- `ModelInvocationBudget(concurrency)`: semaphore + capacity=2×concurrency + admitted + workers set (abandoned shielded work alive; `_finished` consume exception không lộ provider text).
- `ModelInvocationService(service, scope)`: `start` raise (bắt buộc start_with_host); `start_with_host` bind invoker → service.start(replace(deps, model_invoker)); fail → close + raise; `stop` close + service.stop. Revocation paired với cleanup.
- `HostModelInvoker(source, grant, budget, app_config)`: loop-affine (khác loop → Unavailable); closed → Unavailable; admitted≥capacity → Failed; timeout validate finite>0, min(request, grant); deadline asyncio.timeout; semaphore acquire; `_provider_call` (to_thread create_chat_model — sync-backed không cancellable; caller rời nhưng slot giữ); `_invoke` (role→model name từ grant; messages ModelMessage→LC; max chars; schema validate qua subprocess worker).
- `_schema_validator`: CPU-bound ngoài Gateway GIL — subprocess `python -I model_schema_worker.py`, pipe JSON lines, poll 0.05s, cancel → kill+reap trước khi release slot; dedicated pipe-I/O thread (Windows selector-safe, không bị sync providers starve default executor). Status words duy nhất qua boundary: ready/valid/invalid_schema/invalid_output — không lộ JSON/schema/provider exception.
- `_usage` (int≥0 type-exact); `invoke` error mapping: copy normalized text only (`type(exc)(str(exc))`), CancelledError phân biệt caller vs provider (shield + provider.cancelled()), TimeoutError→Failed (deadline.expired? invocation : provider), Exception→warning + Failed generic. `close()`: revoke + cancel callers; running providers giữ slots (release callback khi done).
- `model_schema_worker.py`: stdin readline schema → type object + inline (no $ref/$dynamicRef/$recursiveRef, $schema chỉ draft 2020-12) + Draft202012Validator.check_schema → "ready"/"invalid_schema"; readline content → json.loads(parse_constant reject non-finite) → dumps allow_nan=False → validate → "valid"/"invalid_output".

### C12. extensions/plugin_tools.py (145L)
- `plugin_settings`: deployment manifest, không runtime override. `validate_schema`: type object, no $ref family (inline only), reserved args {runtime,config} khi tool, Draft202012Validator.check_schema.
- `plugin_tool_name(namespace, name)`: `ext_{ns[:20]}_{name[:25]}_{sha256(ns:name)[:12]}` (sanitize non [a-z0-9_]).
- `_build_tool`: payload JSON >256KiB hoặc validator fail → ToolException invalid; settings enabled check per-call (to_thread); ToolContext(principal từ runtime user, settings MappingProxy, thread_id/run_id, agent_runs.for_plugin(namespace)); `asyncio.timeout(30)`; response content_and_artifact → PluginToolResult(content str + artifact Mapping, keys str đệ quy) envelope 64KiB + JSON roundtrip detach; else result JSON 64KiB; mọi Exception khác → warning + ToolException generic (không lộ internals).
- `build_plugin_tools(loaded, groups, reserved_names)`: skip disabled/policy-unavailable (warning); group filter; name collision → ValueError.

---

## PART D — DF-CAP-0109: extension-api contracts (17 files)

### D1. agent_runs.py (229L)
- `AgentRunError(status 403/404/409/412/422/503)`; `ExecutionFence` (opaque generation, atomic với durable admission; lease phải tồn tại trong host DB + thuộc generation; `__post_init__` validate).
- `AgentRun` (dataclass result). `AgentRuns` Protocol — process-local delegated capability, host recheck permissions+ownership mỗi op; giữ sau handler cho service orchestration; không serialize/reuse sau shutdown/restart:
  - `for_plugin(namespace)` partition idempotency, không widen perms, không rebound.
  - `capture_authority()` mint-time ceiling (token_version, source, permissions) hoặc None; restore revalidate.
  - `send_input/create_thread/start/resume/get/get_state/wait/cancel` (start: ordinary admission, scoped idempotency, active run conflict (không implicit cancel), execution_fence host-only không vào input/context, artifact_imports ≤4 receipts verified under admission; resume explicit interrupt response, không auto-approve; wait timeout/cancel caller không cancel run; cancel persist under live extension generation với fence).
  - `list_inputs/authorize_control(cancel + Goal-write recheck, no write)/dispatch_input(configuration_evidence (immutable host evidence, fail-closed, không config re-read/credentials/mutable fallback)/validate_artifact_source (executing keyed Run + safe capture; durable key cover admission-ack lag)/read_artifact (≤2MiB, no symlink, reject concurrent mutation, expected_checkpoint_id pin, remote cần sandbox)/import_artifact (≤2MiB idle thread uploads, plugin-scoped + thread-write, content-addressed filename, identical reuse, changed dest reject, cancel drains IO)/configuration_revision (HMAC opaque; app+extensions+Custom Agent/SOUL; loại memory/file-contents/provider/assembly; durable=True cross-restart cùng signing secret, rotation invalidates; invalidation guard, không attestation)`.
- `resolve_agent_runs(request)` từ host-authenticated request state (không supplied user ID); `require_agent_runs` (unsupported→NotImplementedError, deny→PermissionError). `AGENT_RUNS_CONTEXT_KEY`.

### D2. assembly.py (124L)
- `ToolDescriptor(name, description_hash, schema_hash, source, mcp_server, mcp_transport)`; `MiddlewareDescriptor(name, module, policy_parameters, extension?)` (extension phân biệt contributions trong shared wrapper class name).
- `AgentAssemblyDescriptor(namespace, agent_name, requested_model, effective_model, model_parameters, thinking_enabled, reasoning_effort, base_prompt_hash, tools, middlewares, deferred_tool_names, enabled_skills, effective_policies, build)`: factory emit cạnh graph (factory biết model/prompt/tools/stack — observer sau không thấy đủ).
- `fingerprint` cached_property: tools/skills sorted (order incidental), middlewares KHÔNG sort (order = wraps semantics); LOẠI build (redeploy đổi hết fingerprint → giữ 2 câu hỏi riêng) + requested_model (chỉ effective tới provider). `AgentAssemblyObserver.on_agent_assembled` sync (construction không loop; cheap, không raise).

### D3. auth.py (142L)
- `ExtensionPrincipal` (neutral projection, không host auth context). `resolve_principal(request)` hoặc None (không suy đoán). `require_admin` fail-closed (absent/failing resolver → PermissionError). `_plugin_management_resolver/_scope/_require_plugin_namespace`; `require_plugin_management(ns, scope)` + `arequire_plugin_management` (async reads ASYNC resolver key only; sync resolver không dùng cho async path).

### D4. compaction.py (68L)
- `CompactionEvent` (consumed N + produced 1, capture khi cả 2 tồn tại); `ContextCompactionObserver.on_context_compacted` — downstream chỉ thấy summary (destructive N→1).

### D5. completed_run_evidence.py (90L)
- `EvidenceLimits(max_events; __post_init__ clamp)`; `CompletedRunSnapshot/Event/Page` immutable bounded (Event.content JSON strings — nested detached; content_sha256 persisted UTF-8 bytes); `CompletedRunEvidenceReader` Protocol (list_changed_runs/get_snapshot/read_events). Reference không confer authorization.

### D6. contracts.py (350L)
- `HostPolicySnapshot` (token budget + subagent limits projection; không expose AppConfig).
- `_freeze/_read_only`, `ReadOnlyDict` (deep-frozen, nested Mapping→ReadOnlyDict, list→tuple; `__reduce__/__copy__/__deepcopy__` giữ frozen).
- `TaskOutcome/TaskStopDetail (coarse stable + detail)/TaskInfo (lead/subagent identity)`; `TaskLifecycleContributor (on_task_start/stop)`; `SystemOperationKind/SystemModelRequest (frozen snapshot pre-call; messages tuple)/SystemModelResult/SystemModelCallObserver`; `MiddlewareContributor.contribute_middlewares`; `ExtensionRuntimeDeps` (app_store, policy, session_factory, run_evidence_reader, agent_runs_restore, model_invoker, completed_evidence, skill_mutations — bound sau Gateway infra ready); `ExtensionService (start/stop)`; `ExtensionRegistry` Protocol (mọi method có default → additive-safe; plugin→bool (False = host không hỗ trợ UI), knowledge_provider (validate KnowledgeCapabilities; Any để không phụ thuộc harness/Pydantic), workspace_search, middlewares, task_lifecycle, system_model_observer, agent_assembly_observer, context_compaction_observer, service, routers (Any — không FastAPI dep; host validate shapes; runtime resources vào service riêng)).
- `extension(api=, name=)` decorator: stamp `__deerflow_api__/__deerflow_name__`; pip resolution là compat chính; cover --no-deps/editable skew → actionable startup diagnostic.

### D7. host_capabilities.py (12L)
- `HostCapabilityError(code, retry_after)` — dependency-free, cho optional capabilities (NOT_FOUND/UNSUPPORTED/INVALID_CURSOR/LIMIT_EXCEEDED...).

### D8. model_invocation.py (70L)
- `ModelInvocationError/Unavailable (stopped/unconfigured)/Unauthorized (role không granted)/Failed (limit/timeout)/OutputValidation (schema parse fail)` — không provider exception/credential. `ModelMessage/ModelInvocationRequest (__post_init__ normalize)/ModelUsage/ModelInvocationResult`; `ModelInvoker.invoke` non-streaming provider-neutral; schema request chỉ success với validated object; caller cancellation propagate.

### D9. placement.py (70L)
- `Placement`: MODEL_LOGICAL (outer retry/error; 1/logical decision), MODEL_PHYSICAL (inner mọi request-transform; 1/physical call, retry re-enter), TOOL_VISIBLE (outer truncation/sanitization/error-wrap; model-thấy gì), TOOL_RAW (sát callable; raw return), STANDARD (không guarantee, order với STANDARD khác không đảm bảo).
- `AgentScope` Flag LEAD/SUBAGENT/BOTH; `AgentBuildContext(scope, agent_name, model_name, policy)`; `MiddlewarePlacement(middleware Any — import-light, host validate type; placement; scope BOTH; order 0)`.

### D10. provenance.py (95L)
- `ContentKind`; `MessageProvenance` (producer stamp: date reminder, memory block, compaction summary, durable-context, image payload); `provenance_kwargs` (chỉ set present fields, không None); `read_provenance` (cả 2 required fields str, else None — partial/wrong-type → None).

### D11. release.py (102L)
- `ReleasePolicyProvider.release_policy_parameters` (JSON-serialisable; hash text dài — identity không copy prompt).
- `canonical_json` (sorted, compact; TypeError khi unserialisable — không repr-collide) + `canonical_hash` (sha256). Chung host↔extension (khác release schedule vẫn comparable).
- `_unwrap_release_policy_source` (duck-type `.inner` ≤4 levels — không import wrapper, future wrappers free; mô tả wrapper shared-class-name sẽ collapse mọi contributions thành 1).
- `collect_release_policies`: keyed class name, duplicate → Name#2 (không overwrite; stack chạy cùng middleware 2 lần giữ cả 2); declaration raise → {error: Type} (failed-describe ≠ nothing-to-say); non-dict → {error: NonMappingDeclaration}; không abort assembly.

### D12. run_evidence.py (126L)
- `InvalidRunEvidenceCursor`; `RunStatusView/RunEventView (seq monotonic/thread; content+metadata detached)/RunPage/RunEventPage`; `RunEvidenceReader` Protocol (list_changed_runs: persist next_cursor chỉ sau output của mình; list_run_events: thread-scoped seq>after_seq, missing/invisible → empty page (không lộ existence); get_run_status: None khi invisible). `resolve_run_evidence_reader` (resolver nhận request, không caller user ID) / `require_run_evidence_reader` (unsupported→NotImplementedError, deny→PermissionError; extensions translate).

### D13. runtime_bridge.py (25L)
- `task_store_from_runtime(runtime)`: task-scoped store hoặc None khi không live task; middleware trong graph chỉ chạm host state qua `request.runtime` + host-owned key.

### D14. search.py (64L)
- `SearchThread/Message/Page/Corpus` (host-scoped visible conversation; IDs không grant access; revision); `WorkspaceSearchProvider.search` (literal case-insensitive; host recheck candidate owner-visible trước khi trả text; cursor provider-owned opaque scoped; services own index — rebuildable).

### D15. settings.py (53L)
- `FrontendBinding` (module names — không remote URL; chỉ explicitly listed non-secret; `__post_init__` validate); `SettingsField/SettingsContribution` (deployment params khai báo, non-secret, không online edit, không code-loading).

### D16. skill_mutations.py (161L)
- `AssetRevision/SkillRevisionView/MutationCapabilities (__post_init__ bounds)/Proposal/BundleFile/ProposalBundle/HostCheckResult/AssessmentRef/Operation`; `SkillMutationService` Protocol (capabilities/read_skill/stage/get_proposal/read_proposal_bundle/check/commit/discard/revert/get_operation/find_operation) — conditional update skill custom hiện có; capabilities/proposal/bundle/operation/assessment; không learning policy.

### D17. state.py (57L)
- `ExtensionData(scope)`: per-scope typed storage (`get/get_or_init (init chạy under lock, may compose)/set/remove`, scope_id host identity). Keyed by type không string → extensions không collide key.

---

## PART E — Đề xuất tách DF-CAP mới (WS31A-xxx)

Cơ chế độc lập đủ lớn, có file+symbol+lines riêng, vượt quá mô tả hiện tại của cap tổng hợp:

| ID | Tên | Evidence (file + symbol + lines) | Lý do tách |
|---|---|---|---|
| WS31A-001 | Redis producer-lease + Lua-tx END protocol | `stream_bridge/redis.py: _start_producer_lease L398, _renew_owned_producer_lease L461, _xadd_owned L478, _cancel_lost_producer L286 (1075L total)` | Cơ chế liveness cross-process + exactly-once END atomic phức tạp nhất bridge; memory impl không có; đáng cap riêng về fencing/recovery semantics |
| WS31A-002 | Producer fencing + history-seed admission (DB) | `events/store/db.py: _admit_events L240, _admit_history_seed L275, close_producer L298` | 4-source authority state machine (producer/seed/takeover/audit) + PG advisory + set_config; là security boundary riêng, không chỉ "store backend" |
| WS31A-003 | JSONL crash-recovery + watermark protocol | `events/store/jsonl.py: _run_mutation L89, _save_seq_watermark L156, _append_record_groups L365 (544L)` | Single-process durability semantics (newline fix, watermark-before-delete, partial-commit RuntimeError) là correctness contract riêng |
| WS31A-004 | Run-owned subagent input delivery (wait_tool/_observe) | `runs/input_control.py: wait_tool L172, _observe L209, finish_graph L268 (317L)` | Native-task supervision + pending-subagent ToolMessage + delegation/usage harvest là scheduling mechanism độc lập với input bounds (inputs.py) |
| WS31A-005 | RunInputs attachment dispatch state machine | `runs/inputs.py: dispatched L137, begin_attachment_publication L154, publication_failed L166, publication_succeeded L182, claim L193 (221L)` | Attempt-fenced attachment publication + queue_attachments rolling-upgrade guard là protocol riêng |
| WS31A-006 | Stream generation fence (memory close) | `stream_bridge/memory.py: cleanup L226, close L245` + AGENTS.md memory-close contract | Retired-generation + overlapping-close fence + END idempotency là correctness primitive dùng chung, không chỉ "memory impl" |
| WS31A-007 | CachedHistorySaver compose-vs-walk | `checkpointer/cached_saver.py: _aresolve L143, _compose_or_walk L140, _resolve_sync L229` | Recursive warm-frontier composition (depth budget + 2-SQL fallback) là performance/correctness mechanism riêng khỏi factory |
| WS31A-008 | Atomic thread seed vs delete | `checkpointer/seed.py: put_sql_seed L50, _postgres_thread_transaction L19, _sqlite_writer L37` | Advisory-lock + isolation-level + CachedHistorySaver unwrap là concurrency protocol riêng |
| WS31A-009 | Host model invocation budget + subprocess schema validator | `extensions/model_invocation.py: invoke L130, _schema_validator L42` + `model_schema_worker.py (57L)` + `model_access.py: ModelInvocationBudget L51` | Loop-affine budget (capacity 2×concurrency, abandoned workers) + isolated-process JSON Schema là sandboxing/admission mechanism riêng |
| WS31A-010 | Contributed-router clash gate (segment/convertor covering) | `extensions/gateway.py: _router_routes L269, _matcher_covers L473, _segmented_path_covers L449, include_contributed_routers L527 (~400L logic)` | Static route-shape covering analysis (convertor lattice, compound segments, mount prefix, CSRF/public fail-closed) là security mechanism riêng, không chỉ "mount routers" |
| WS31A-011 | Completed-run evidence bounded reader | `extensions/completed_run_evidence.py: HostCompletedRunEvidenceReader L39–322` | Same-DB session binding + owner allowlist + cursor scope + 1MiB/64-chunk/2s digest caps là capability boundary riêng khỏi run_evidence adapter |
| WS31A-012 | Plugin tool unified path (name/hash/caps) | `extensions/plugin_tools.py: _build_tool L74, build_plugin_tools L125, plugin_tool_name L58` | Hashed tool naming + 256KiB input/64KiB result/30s timeout + per-call settings + artifact envelope là execution path riêng |
| WS31A-013 | AgentRuns artifact + revision guards | `extension-api/agent_runs.py: validate_artifact_source L115, read_artifact L123, import_artifact L133, configuration_revision L144` | 2MiB bounded artifact IO + checkpoint pin + content-addressed import + HMAC revision là safety contract riêng khỏi run control |
| WS31A-014 | Release policy + canonical hash | `extension-api/release.py: collect_release_policies L73, canonical_hash L48` + `assembly.py: fingerprint L67` | Behavior-identity hashing (sorted tools vs ordered middlewares, build/requested exclusions, #2 dedup) là versioning mechanism riêng |

Không đề xuất tách: catalog/evidence/identity/seq (quá nhỏ, gắn chặt), naming/schemas (enums), sqlite_utils/providers (factory thuần), converters (spare), keyed_lock/run_origin/serialization (đã đủ rõ trong 0107, mỗi cái 1 file nhỏ nhưng gắn với runtime AGENTS.md — giữ nguyên để tránh mảnh vụn), documentation/policy/registry/run_evidence (host plumbing gắn chặt 0108), auth/compaction/provenance/runtime_bridge/search/settings/skill_mutations/state (contract declarations nhỏ, đúng chỗ trong 0109).

---

## Verdict
- 63/63 files manifest 0106–0109 đã đọc body trực tiếp (class/function/signature/logic/error/config). +2 files kề (model_access, model_schema_worker) đọc để khép seam model invocation.
- Không phát hiện mâu thuẫn với WS30B; các seam WS29 chạm (RunStore base, manager) không thuộc phạm vi 4 caps này — đúng như manifest đã exclude (`runs/store/base`, `plugins.py` thuộc DF-CAP-0098/0099).
- 14 đề xuất tách WS31A-001…014 kèm evidence file+symbol+lines đầy đủ.
