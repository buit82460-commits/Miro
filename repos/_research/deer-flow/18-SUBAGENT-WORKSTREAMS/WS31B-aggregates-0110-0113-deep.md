# WS31B — Khoan sâu DF-CAP-0110 / 0111 / 0112 / 0113 (file → hàm)

- Source: `C:\Miro\repos\deer-flow` @ `5f513a64` — **chỉ đọc, KHÔNG sửa code**.
- Đầu vào: `05-CAPABILITIES\capabilities.jsonl` dòng 0110–0113 + báo cáo `18-SUBAGENT-WORKSTREAMS\WS30C-memory-models-tools-skills.md`.
- Phương pháp: đọc body trực tiếp từng file (class / function / signature / logic / error-path / config), đối chiếu WS30C. Không bỏ sót file nào thuộc 4 caps.
- Ghi chú đường dẫn: cây thật là `backend/packages/harness/deerflow/...` (không phải `src/`).

---

## A. DF-CAP-0110 — Memory signals/prescreen judge + DeerMem storage internals

Child của DF-CAP-0010/0083 (WS30C-001…025). Manager/backends surface đã có ở DF-CAP-0083; cap này sở hữu **judge/signals/storage body**.

### A.1 `agents/memory/__init__.py`
- Re-export duy nhất: `MemoryManager`, error taxonomy (`MemoryManagerError`, `MemoryDuplicateFactIdError`, `MemoryReadError`, `MemoryConflictError`, `MemoryCorruptionError`), `get_memory_manager` / `reset_memory_manager`.
- DeerMem-private symbols KHÔNG re-export (import trực tiếp từ `core.*`). → ranh giới contract/backend rõ.

### A.2 `agents/memory/manager.py` (~1230 dòng)
- `context_query_kwargs(get_context, query)` — build kwargs cho context query.
- `class MemoryManager(BaseModel)`: contract backend-trung lập.
  - `backend_config: dict` (None→{}), `mode: middleware|tool`, `callbacks: MemoryCallbacks|None`.
  - ClassVar: `supports_search=False`, `supports_agent_scoped_management=False`, `requires_passive_writes_in_tool_mode=False`.
  - `_coerce_backend_config` (field_validator before); `_check_invariants` (model_validator after): **flag `supports_search` phải khớp đúng `type(self).search is not MemoryManager.search`**; mode=tool mà không override `search()` → ValueError fail-fast.
  - `read_failures_are_fatal_for_config` / `read_failures_are_fatal` — honor legacy `fail_closed` chỉ từ in-memory config, không I/O.
  - Tier-1 abstract: `add` / `get_context`; tier-2/3 default raise/ no-op. `delete_memory`/`export_memory` là dead contract (0 caller, `/memory/export` đi qua `get_memory`).
- `_scan_backends()` — discovery: folder name == backend name == `manager_class`; `_resolve_manager_class(manager_class, allow_discovery)`; `backend_requires_passive_writes_in_tool_mode(manager_class)`.
- `class MemoryCallbacks` + `LangfuseMemoryCallbacks` — hook `on_memory_llm_call` trước invoke.
- Host hooks: `_host_default_should_keep_hidden_message`, `_host_default_llm`, `_host_default_extraction_callback`, `_collect_host_hooks`, `_host_default_judge`, `_judging_config_signature`, `_effective_connection_signature`, `_refresh_judge_for_reconfig`.
- `resolve_deermem_storage_path(backend_config)`, `memory_read_failures_are_fatal(...)`, `get_memory_manager()` / `reset_memory_manager()` (singleton process-wide).
- Error-path: misconfig search-flag → ValueError lúc instantiate (không đợi tới `memory_search` đầu tiên); scoped read/write trên backend không `supports_agent_scoped_management` → HTTP 501 ở tầng Gateway.

### A.3 `agents/memory/tools.py` (283 dòng)
- `_resolve_scope(runtime)` — lấy `agent_name` từ `runtime.context["agent_name"]` (ưu tiên hơn ContextVar), `user_id` qua `resolve_runtime_user_id(runtime)`.
- `_memory_content_key(content)` = `strip().casefold()` — dedup key.
- 5 tool `@tool`: `memory_search_tool(query, category?, limit=10)`, `memory_get_tool(runtime, fact_id)`, `memory_add_tool(runtime, content, category="context", confidence=0.7)`, `memory_update_tool(...)`, `memory_delete_tool(...)`.
- Logic đáng chú ý: `memory_add` fast-path dedup bằng content_key trước khi gọi `create_fact`, nhưng **authoritative check nằm trong backend create critical section** (DeerMem re-check snapshot mới mỗi retry revision-conflict) → concurrent tool-call cùng user không double-store. `fact_id None` = capacity policy evict → trả JSON error (không báo id treo). Unsupported backend (tier-3 raise NotImplementedError) → JSON `{"error": ...}` thay vì crash.
- `get_memory_tools()` — factory cho agent khi `memory.mode=="tool"`.

### A.4 `agents/memory/judging.py` (132 dòng)
- `batch_digest(batch_text)` = sha256 hex [:16] — identity batch, key cache + audit.
- `conversation_tail_state(batch_text)` = `{"conversation_tail": {"text": batch_text}}` — wire state duy nhất; KHÔNG gửi memory hiện có, fact id, tool args, signals (L10/S8).
- `batch_chars` — **đếm ký tự, không đếm byte** (CJK 1 char = 3 bytes; đếm byte sẽ trip fallback sớm 3×).
- `CachedVerdict(answers, models)` + `model_for(question_ids)` — provenance per-answer; merge partial response không re-attribute answer cũ sang model mới.
- `AnswerCache(size, ttl)` — FIFO + monotonic TTL; chỉ write **validated answers**; partial response = partial entry (consumer phải trừ phần đã có rồi re-ask); whole-request failure writes nothing; `size<=0 or ttl<=0` = disable; `get` dùng `pop(key,None)` để Timer-thread + executor-thread cùng chạm expired key không raise.

### A.5 `agents/memory/locale.py`
- `with_memory_locale(messages, context)` — gắn run preference (locale) lên queued copies, không đổi checkpoint/backend API.

### A.6 `agents/memory/summarization_hook.py`
- `memory_flush_hook(event, pii_redaction_config)` — flush trước khi summarization xóa message khỏi state (chống mất fact); emergency snapshot bypass index watermark (xem queue).

### A.7 `agents/memory/signals/contract.py` (158 dòng)
- Modes: `off/shadow/hints`; combine: `auto/always/never`. Labels: `reinforcement/correction`.
- `MemorySignalRequest` (batch_text, digest, signals, thread/user/agent/trace, bypass_watermark, message_count).
- `MemorySignalDecision(labels: frozenset, probabilities: Mapping, model, cached)` — chỉ mang directions có validated answer (failure tính per-question, không per-side).
- `MemorySignalProvider` Protocol: `decide()` sync (updater chạy trên debounce Timer/executor thread, cấm chạm event loop); `None` = no model result; **request-level failure phải raise `TypeSafeError`** để audit ghi `request_failed`.
- `resolve_memory_signal_classifier(mode, use, config)` — off = resolve nothing/validate nothing; mode khác mà thiếu `use`/class-path hỏng → ValueError loud, không silent degrade.
- `direction_labels(affirmation, negation, hint_threshold)` — mapping cố định §5: affirmation≥threshold → reinforcement; negation≥threshold → correction; cả hai có thể đồng thời.

### A.8 `agents/memory/signals/coordinator.py` (600 dòng)
- `MemoryBatchContext` / `MemoryBatchVerdict(skip, vetoed_by_model_signal, hints, payload)` — `skip` đã là effective decision; `decided` = payload non-empty.
- `CombinablePrescreen/CombinableClassifier` Protocols (runtime_checkable): `questions()`, `ask(batch_text, questions)`, `interpret(answers, model, cached)`, `sharing_key(**dims)`, + `max_state_chars/cache_size/cache_ttl`.
- `MemorySignalCoordinator(prescreen, prescreen_mode, classifier, classifier_mode, combine)`:
  - Constructor validate `combine`; `_both_combinable()` + `_configuration_matches()` (sharing_key hai phía phải bằng nhau mới combined); `combine=always` mà settings lệch → ValueError.
  - Cache chung keyed `(sharing_key, logical_question_set, digest)`; cache_size = max hai phía, TTL = min hai phía.
  - `__call__(context: Mapping)` — adapt payload vendored backend (không import host judging types) → `MemoryBatchContext`; digest suy ra qua `batch_digest` nếu caller không đưa.
  - `judge(context)` — **never raise cho request-level failure** (locks S2/L2). Phase A eligibility → Phase B cache+assembly → Phase C consume.
  - `_prescreen_eligibility`: off/drain(`judged=False`)/emergency(`bypass_watermark`)/deterministic-signals (L3: positive evidence thắng model negative)/maintenance (staleness/consolidation — skip sẽ bỏ luôn maintenance review)/over-limit → ineligible.
  - `_classifier_eligibility`: tương tự trừ deterministic-signals (classifier vẫn chạy khi có signals).
  - `_over_limit` — char-count của `format_conversation_for_update` output, không byte.
  - `_judge_combined`: bucket keyed **full logical question set** (không phụ thuộc phía nào eligible) → round chỉ còn 1 phía eligible vẫn reuse answers phía kia đã cache; `wanted` = union questions các phía eligible trừ phần cache đã có; asker = prescreen nếu eligible else classifier (combined deployment đảm bảo settings match nên client nào hỏi cũng được); TypeSafeError → cả hai phía eligible đều `_request_failure`, phía ineligible giữ reason riêng; merge answers + per-answer models; `put` chỉ khi có answers mới.
  - `_interpret_side`: phía nào không fetch question nào của mình → cache hit (model = bucket.model_for); ngược lại network sample (model = served model).
  - `_consume`: `skip = prescreen eligible + verdict==skip + mode==enforce`; `hints = classifier labels khi mode==hints`; **veto duy nhất**: skip + hints non-empty → skip=False, `vetoed_by_model_signal=True`, payload `skip_vetoed_by_model_signal=True` (§2.2.7). Payload hai phía ghi `mode/verdict-or-labels/probabilities/model/cached/digest/signals/message_count/batch_chars/duration_ms/fallback_reason`.
  - `release_policy_parameters()` — policy identity hai phía + combine, không credential.
- Helpers: `_request_failure` (log warning + audit), `_fallback_reason`, `_optional_str`, `_prescreen_request`, `_signal_request`, `build_memory_judge(config)` — đọc `get_memory_config()`, resolve hai phía, cả hai None → None (extraction path byte-identical như deployment không judging: L1/S1).

### A.9 `agents/memory/signals/typesafe.py` (258 dòng) + `openai_decisions.py`
- `TypeSafeSignalClassifier(mode, api_key/env, base_url, model, hint_threshold=0.5, instructions/criteria override, max_state_chars=6000, timeout/deadline/max_attempts/retry_backoff, cache 256/300s, transport_factory)`:
  - 2 câu `noul`: `signal_affirmation` / `signal_negation` với rubric mặc định (endorse "keep using X" vs reject "stop using Y"); approval task/result/file hiện tại không tính.
  - `_resolve_connection` (consumer config + `typesafe_defaults()`), `_build_client` → `TypeSafeClient`; `_judge_state` = `conversation_tail_state`.
  - `questions/ask/sharing_key/interpret/release_policy_parameters` (policy có instructions_hash + criteria text, không key).
  - `decide(request)` single-side path với per-question bucket (giữ 1 direction, chỉ hỏi direction thiếu; whole-request failure → không result round này).
- `OpenAIDecisionsSignalClassifier(TypeSafeSignalClassifier)` — cùng 2 hints qua `/v1/decisions` endpoint (dialect override `_judge_state`/client).

### A.10 `agents/memory/prescreen/contract.py` (140 dòng)
- **Cost gate, never safety gate**: 1 câu hỏi "có đáng trả tiền extraction call?"; mọi failure (error/deadline/unusable/over-limit/no verdict) → **extract** (L2).
- Modes `off/shadow/enforce`; verdicts `extract/skip`.
- `MemoryPrescreenProvider.decide()` sync; `None` = no opinion → extract; request failure → raise `TypeSafeError` (auditable), bug khác → updater vẫn extract.
- `resolve_memory_prescreen` — off không construct/validate credential (deployment không prescreen trả 0 cost + không thể fail build); mode khác fail loudly.

### A.11 `agents/memory/prescreen/typesafe.py` (195 dòng) + `openai_decisions.py` + `__init__.py`
- `TypeSafeMemoryPrescreen(..., skip_threshold=0.2, max_state_chars=6000, cache 256/300s)`: 1 câu `noul` `memory_worth_keeping`; rubric true (durable identity/preference/working-style/goal/decision/correction — take precedence) vs false (task-local progress/greeting/restatement/process-chatter/approval-only).
- `interpret`: `probability < skip_threshold → skip else extract`; reason string ghi `p vs threshold`.
- `decide` single-side: cache hit → interpret cached; miss → `client.ask`, `put` chỉ khi decision non-None (failure không remembered).
- `OpenAIDecisionsMemoryPrescreen` subclass qua `/v1/decisions`.

### A.12 DeerMem backend (`backends/deermem/__init__.py` + `deer_mem.py` + `deermem/core/*` + `config.py`)
- `deer_mem.py`: `DeerMem(MemoryManager)` default backend self-contained; `_resolve_agent_name`, `_call_backend`, `_legacy_source_value`, `_compat_document` (compat doc cũ).
- `core/queue.py`: `MemoryUpdateQueue(config, updater)` — debounce per-key `(thread_id, user_id, agent_name)`; coalesce normal contexts; monotonic deadline cap `max_wait_seconds`; 1 Timer cho earliest deadline; **signal-bearing updates luôn admit** (QueueFull chỉ reject non-signal khi `queue_max_depth`); emergency pre-compaction snapshot separate + immediately eligible + bypass watermark; pending items mất khi process exit (best-effort; normal update được re-feed turn sau vì middleware pass full conversation + watermark không advance khi fail); `flush_sync` join in-flight worker (không báo completed giả).
- `core/storage.py`: facts = 1 Markdown file/fact dưới agent dir; `memory.json` chỉ summaries+revision; user lock + revision check; snapshot reload/recompute sau manifest conflict (Gateway→409); unreadable file = corruption (raise), deleted-after-listing = skip; v1→v2 one-way + backup; sidecars (usage/audit/watermark) không chạm canonical; `MEMORY_CACHE_MAX_SCOPES=256` LRU; `CORE_CATEGORIES` 10 loại; `RetrievalPort` Protocol (upsert/remove/search/clear/rebuild); compat doc `facts: list`.
- `core/retrieval.py` + `relevance.py`: FTS5 engine + deterministic lexical ranking (không embedding); `warm_tokenizer()`; index là derived data (rebuild được từ Markdown; search fallback substring khi rebuild chưa xong; chỉ recreate index files cho SQLite corruption codes).
- `core/updater.py`: `MemoryUpdater` — CRUD fact (`create/update/delete/import/clear`), `save/load/reload`; item-level drop khi extraction output invalid (không abort cả batch); removal kèm replacement chỉ apply khi replacement qua mọi write gate; confirmation chỉ từ human evidence; staleness age/category/removal-count guardrails cho automatic cleanup; thread-pool `_SYNC_MEMORY_UPDATER_EXECUTOR` (4 workers, sync `model.invoke`, không chạm event loop / không reuse langchain async httpx pool cross-loop); `_extract_text` xử lý content list-of-blocks; `_coerce_source_confidence` guard null/bool/NaN.
- `core/eviction.py`: **one eviction path** `select_facts_for_capacity` cho auto/manual/tool/import; score = decay(half-life) × confirmation-freshness × access-heat; `EVICTION_POLICY_CONFIDENCE` vs `HYBRID_V1`; reserved correction slots; search chỉ raise heat cho facts trả về.
- `core/llm.py`: `build_llm(model_config)` — DeerMem tự build LLM, **không qua `create_chat_model`** (tránh circular dep).
- `core/{prompt,message_processing,markdown_format,markdown_storage,paths}.py`: templates injection/update; `format_conversation_for_update` / `filter_messages_for_memory` (loại tool-call intent + clarification response); `detect_correction/detect_reinforcement/detect_signals` (regex patterns, `load_patterns`); Markdown-aware summary parse/storage (opt-in); path resolution riêng (`safe_user_id`, `validate_agent_name`, `memory_file_path`, `agent_facts/metadata/usage/audit/watermark paths`, `fact_file_path`) — không dùng host `get_paths`/`AGENT_NAME_PATTERN`.
- `config.py`: `DeerMemConfig/DeerMemModelConfig` parse từ `MemoryConfig.backend_config`.

### A.13 Remote adapters
- `backends/mem0/{mem0_manager,client,config,message_filtering}.py`: stateless sync httplib adapter qua mem0 Platform API (v3; delete v1); `_build_filters`, `_deduplicate_context_records`, `_to_fact`; filters loại tool-call intent + clarification response khỏi write path; read policy bao mọi read path (search/injection/management/export), unknown policy fail-closed; diagnostics redacted (không memory content); `Mem0APIError/Mem0AuthError`.
- `backends/honcho/{honcho_manager,client,config}.py`: Honcho v3 minimal sync HTTP; capture incremental bằng stable source ID (**không dedup theo text** — 2 message cùng text khác ID đều store); `_capture_lock(base_url, workspace, session_id)`; `sanitize_id`, `_stable_id`, `_content_to_text`; reject owner khác trước mọi remote call; shutdown drain.
- `backends/openviking/{openviking_manager,session,credentials,config}.py`: adapter chính thức qua LangChain OpenViking integration; dynamic provider loading (`load_credential_provider`, `validate_provider_path`, `normalize_resolved_credential`); stable session identity + transcript cursor (`_session_id`, `_canonical_peer_id`, `_advanced_cursor`, `_message_signature`, `_matching_prefix_count`); `is_safe_peer_id`, credential validators (control-chars/tenant/user-key); `_ScopedClientEntry`; `_should_retry_with_home_alias`; `_format_documents`/`_document_to_fact` (max_chars).
- `backends/noop/{noop_manager,config}.py`: empty functional adapter (pluggability proof + template); agent-scoped request → 501 nếu backend không `supports_agent_scoped_management`.

### A.14 Không sót file 0110
`__init__`, `manager`, `tools`, `judging`, `locale`, `summarization_hook`, `signals/{contract,coordinator,typesafe,openai_decisions}`, `prescreen/{contract,typesafe,openai_decisions,__init__}`, `backends/deermem/{__init__,deer_mem,deermem/{config,core/{queue,storage,retrieval,relevance,updater,eviction,llm,prompt,message_processing,markdown_format,markdown_storage,paths}}}`, `backends/{mem0/{4},honcho/{3},openviking/{4},noop/{2}}` — đã đọc hết mặt hàm (chi tiết body queue/storage/updater/eviction/judge/contracts/tools như trên; các file còn lại đã quét signature + WS30C).

---

## B. DF-CAP-0111 — Model runtime helpers

Child của DF-CAP-0007 (WS30C-037…040). Adapters (`patched_*`, factory…) đã ở DF-CAP-0063/0102; cap này sở hữu helpers.

### B.1 `models/assistant_payload_replay.py` (118 dòng)
- `restore_assistant_payloads(payload_messages, original_messages, restore)` — duyệt assistant payloads theo ordinal, match AIMessage gốc qua `restore` callback.
- `_match_ai_message(payload_msg, ai_messages, used_indexes, fallback_ordinal)`: match chính xác bằng signature `(content, tool_call_ids)` — 1 match duy nhất mới dùng; else fallback `_next_unused_index_at_or_after` (scan forward từ ordinal, không wrap về index cũ vì payload entries đã drop có thể chiếm).
- `_assistant_signature/_ai_signature/_signature/_stable_repr/_tool_call_ids` — stable JSON repr (sort_keys) + join tool-call ids; `(None,"")` content + no ids → None (không match được).
- `restore_additional_kwargs_field(payload_msg, orig, field)` / `restore_reasoning_content(...)` — copy provider field (reasoning_content) sang payload.
- Tác dụng: giữ tool-call identity qua checkpoint resume (multi-turn tool calls không gãy pairing).

### B.2 `models/reasoning_capture.py` (56 dòng) + `models/reasoning.py` (217 dòng)
- `with_reasoning_content(message, reasoning)` — trả **copy** (`model_copy`) mang `additional_kwargs["reasoning_content"]`, không mutate message gốc (LangChain pass cùng object cho callbacks/journal/history).
- `typed_choice_message(response, index)` — `response.choices[index].message` khi đúng shape, else None (dict payload / SDK object ngắn hơn / chunk không choices → fallback payload sẵn có, không raise).
- `reasoning.py`: `ReasoningPolicyError`; `EffortContract(values, default, aliases, path=reasoning_effort, strict)`; `ReasoningContract(thinking: unsupported|optional|required, effort?, on_disable_request: keep_enabled|reject, dialect: auto|openai_extra_body|anthropic|vllm_chat_template|ollama|none, history: preserve|clear|None, source: legacy|contract)`.
  - `resolve_reasoning_contract(model_config)` — genuine `ReasoningCapabilities` → strict contract; else legacy booleans → non-strict (`GENERIC_EFFORT_VALUES`, forward verbatim).
  - `resolve_reasoning_request(contract, thinking_enabled, reasoning_effort)` — unsupported→force off (+adjustment); required + ask-off + reject→raise, else force on; effort strict: exact→giữ, alias→map, unknown/non-string→default (+adjustment); non-strict: forward verbatim. Trả `ResolvedReasoning(thinking_enabled, reasoning_effort, adjustments)`.
  - `reasoning_capabilities_payload(contract)` — projection JSON cho `/api/models` + client.

### B.3 `models/request_admission.py` (129 dòng)
- `AdmissionError`; `RequestAdmission(BaseRateLimiter)` — FIFO cross model-instance/thread/loop.
  - `_try_or_enqueue(blocking)`: **1 quyết định dưới 1 lock** (admit ngay hoặc join queue) → newcomer không overtake waiter cũ; queue đầy (`max_queue_size`) → AdmissionError (local, never retried).
  - `_try`: head-only + schedule due (`_next = now + interval`).
  - `defer_for(seconds)` — 429/Retry-After extend shared schedule; hint ngắn hơn không rút ngắn pause (`max`); không revoke in-flight.
  - `_delay(deadline)` — sleep cap 50ms, rút ngắn khi dispatch/deadline gần; non-head vẫn yield khi schedule due.
  - `acquire/aacquire(blocking)` — sync + async; timeout → AdmissionError; `finally: _remove(ticket)`.
- `get_request_admission(model_name, config)` — registry keyed `("group", group)` hoặc `("model", name)`; config conflict trong shared group → ValueError (align + restart).

### B.4 `models/response_errors.py` (20 dòng)
- `EmptyModelResponseError(RuntimeError, code="EMPTY_RESPONSE", response_message?)` — model completed nhưng không persistent content; mọi OpenAI-compatible adapter giữ `OpenAIEmptyChoicesMixin` chuyển `choices: []` thành error này trước khi LangChain index (tránh IndexError + crash provider Trung Quốc/vLLM).

### B.5 Không sót file 0111
Đủ 5 file helpers: `assistant_payload_replay`, `reasoning_capture`, `reasoning`, `request_admission`, `response_errors`.

---

## C. DF-CAP-0112 — Agent tool surface remainder

Beyond DF-CAP-0004/0081 assembly; batch overlap DF-CAP-0006 noted, không duplicate.

### C.1 `tools/builtins/background_tasks_tool.py`
- `_public_task(record)` — chỉ expose safe local fields (incarnation-scoped).
- `_list_background_tasks_impl` / `list_background_tasks` / `cancel_background_task` — NL management cho MCP tasks của thread hiện tại; fail-closed khi thiếu server-owned incarnation; cancel chỉ record request (background service owns remote call), không expose remote handle.

### C.2 `tools/builtins/batch_task_tool.py`
- `BatchTaskItem(BaseModel)` — stable item keys, self-contained prompt, `acceptance_criteria` (`file:<path> exists|non-empty`, `file_written:<path>`, `tests_passed:<cmd>`, `file:<path> json-valid` ≤50KB UTF-8, NaN/Infinity reject; khác → UNVERIFIED; acceptance không auto-retry).
- `batch_task(runtime, title, items, subagent_type, tool_call_id, max_live_items?, max_running_items?, continuation?)`:
  - Guard: submitter None → error (cần SQL + restart); items rỗng → error; continuation 1–4000 chars; item keys unique.
  - Thread incarnation guard; originating AIMessage phải có id + đúng 1 tool-call `batch_task` trùng id (chống replay/forgery).
  - Resolve subagent registry trên assembly pool (`run_assembly`, issue #5172); unknown/disallowed type → error liệt kê available.
  - `interaction_policy.apply_to_subagent`; `_merge_skill_allowlists(parent, child)` = intersection (child ⊆ parent).
  - `submission_key = "batch:" + sha256(thread_id, incarnation, dispatch.id, tool_call_id)` → idempotent submit; execution_spec mang model/tool_groups/mcp/authz/knowledge-scope/agent-authority.
  - Trả batch id ngay, không dump results vào lead context; `continuation` chỉ cho follow-up user đã yêu cầu; Goal resume chỉ từ external waiting.
- `batch_status` / `cancel_batch` / `read_batch_result(batch_id, position, offset, max_chars, expected_revision)` — compact snapshot + result window paging + revision check; `_batch_result_window`, `_batch_result_response_limit`.
- `bind_batch_tools` / `_bind_batch_tool` / `restrict_batch_continuation` / `_BatchTaskWithoutAdvertisedContinuation` (giấu continuation schema khi không available).

### C.3 `tools/builtins/inspect_run_status_tool.py`
- `_nonnegative_int`, `_current_messages` (dùng worker pre-run message IDs để scope current-run; compaction xóa hết pre-run IDs → label `visible_state`, không nhận vơ run-scoped).
- `snapshot_run_status(state, context, context_window)` — counters content-free: message hiện tại, usage reported (input/output/total/missing), compaction boundary, subagent attribution (TokenUsageMiddleware fold usage vào dispatch AIMessage → input không còn là context proxy → `last_input=None`), todo counts (pending/in_progress/blocked/waiting; missing/null status = pending). **Không message/todo text nào rời tool.**
- `build_inspect_run_status_tool(context_window)` — fill fraction từ `last_reported_model_input`.

### C.4 `tools/builtins/present_file_tool.py`
- `_get_thread_id`, `_normalize_presented_filepath` — normalize host/outputs path, từ chối path ngoài outputs; cùng họ `artifact_handoff.present_shared_artifact` (publish host output + sha256).

### C.5 `tools/builtins/review_skill_package_tool.py`
- `review_skill_package(target|inline)` — non-activating review: snapshot target (local path guard theo user_id + package/archive check, hoặc inline), `_neutralize_review_content` (chống prompt injection từ skill được review), `_semantic_artifacts` + `_is_semantic_artifact`, `_snapshot_for_target`, `_ensure_local_target_allowed/_is_package_or_archive`, `_tool_message_content_payload`.

### C.6 `tools/builtins/setup_agent_tool.py` + `update_agent_tool.py` + `task_tool.py`
- `setup_agent` (`_publish_text`) / `update_agent` (`_is_nullish_string`, `_normalize_nullish_string`) — soul/description receipt semantics; empty-soul = error receipt; loop-detection key bao description payload.
- `task_tool.py` (delegation, ~900 dòng): `_preflight_delegation_checks`, `_record_middleware_on_parent_loop`, `_ParentLoopMiddlewareRecorderProxy` (child loop không bao giờ thấy journal/event-store; 1 narrow recorder schedule callbacks lên loop sở hữu RunJournal, drain 1 lần trước khi `task` return), `_is_subagent_terminal`, `_peek_subagent_result`, `_await_subagent_terminal`, `_main_wait_poll_budget` / `_cleanup_poll_budget`, `_finalize_interrupted_subagent`, `_deliver_final_usage_report`, `_deferred_cleanup_subagent_task`, `_log_cleanup_failure`, `bind_task_tool`, `_schedule_deferred_subagent_cleanup`, `_find_usage_recorder`, `_summarize_usage`, `_report_usage_records/_report_subagent_usage`, `_supervise_terminal_usage_tail`, `_get_runtime_app_config`, `_merge_skill_allowlists`, `_task_result_command`, `task_tool`.

### C.7 `tools/builtins/view_image_tool.py`
- `_is_allowed_image_virtual_path` (path allowlist; disallowed → error receipt), `_detect_image_mime`, `_sanitize_image_error`, `_get_thread_id`, `_is_file_not_found_error`, `_read_verified_host_copy`, `_view_image`, `_missing_image_result`, `_view_image_authorized`, `_aview_image` — vision inject tool khi có sandbox; middleware giữ `viewed_images` reducer.

### C.8 `tools/scheduled_tasks.py`
- `SchedulerRunCapability` theo mode; capability resolve từ runtime (scheduled background run không clarification tool, non-interactive policy).

### C.9 `tools/skill_manage_tool.py` (437 dòng)
- `_SkillLock` per-(user, skill): waiter park trên Future riêng, wake trên loop riêng (không strand như `asyncio.Lock` cross-`asyncio.run` #5846); release hand thẳng cho oldest waiter (FIFO, không overtake); cancel pass lock tiếp (không strand hàng đợi).
- `_skill_manage_impl(runtime, action, name, content?, path?, find?, replace?, expected_count?)` — actions create/patch/edit/delete/write_file/remove_file:
  - Static preflight scan (`enforce_static_scan` trên temp copy, bytes UTF-8 `newline=""` khớp bytes publish) + model scan (`scan_skill_content`) **trước lock**; write+record **dưới lock** (`custom_skill_mutation` cross-process, re-read điều scans assumed).
  - create: name validate for_creation (Windows reserved device names mọi host); double-create race re-check dưới lock.
  - patch: `expected_count` mismatch → error; write chỉ khi stored content còn == prev_content (chống revert revision mới hơn).
  - write_file: `is_code_file` shared rule (scripts/ dir, code-suffix, shebang) — executable thì scan verdict phải allow (không chỉ non-block).
  - `_settle_skill_mutation`: write + history + prompt-cache refresh + shared cache-reset marker = 1 drained unit (`await_drained`); cancelled run vẫn settle worker; marker fail → raise `SkillCacheResetPublishError` nhưng durable đã land (model không retry mù).
- `skill_manage_tool.func = make_sync_tool_wrapper(...)` (cho batch sync path).

### C.10 `tools/sync.py` / `tool_provenance.py` / `mcp_metadata.py` / `resource_placeholder.py`
- `make_sync_invocation_wrapper` (sync wrapper cho async tool).
- Provenance tagging (builtin/MCP/…) — `tool_provenance`.
- `tag/is_mcp_tool`, `get_mcp_source`, `tag_mcp_routing/get_mcp_routing` — routing tags (advisory; `tool_search` + `McpRoutingMiddleware` đua nhau, xem WS31B-004).
- `model_visible_location`, `resource_placeholder_text` — placeholder thay URL/path thật (anti-leak).

### C.11 Không sót file 0112
Đủ 15 symbols: 9 builtins + `scheduled_tasks` + `skill_manage_tool` + `sync` + `tool_provenance` + `mcp_metadata` + `resource_placeholder`. (Các builtins khác như `tool_search`, `clarification`, `invoke_acp`, `list_uploaded_files` thuộc caps khác — xem đề xuất tách WS31B-003/004.)

---

## D. DF-CAP-0113 — Skills subsystem internals

Child của DF-CAP-0022/0072 (WS30C-070…082).

### D.1 `skills/container_registry.py` / `describe.py` / `diagnostics.py`
- `build_container_path_registry` + `canonical_skill_name` — map skill_md path → canonical name cho sandbox/projection.
- `build_describe_skill_tool`, `build_skill_search_setup`, `get_skill_index_prompt_section` — render metadata + search setup cho model.
- `SkillLoadDiagnostic` + `yaml_load_diagnostic` — gắn line/source cho lỗi frontmatter.

### D.2 `skills/export.py`
- `SkillExportError`, `SkillExportArchive`, `_Budget/_limit/_changed`, `_walk(root_fd, root_stat, ...)` fd-based walk với dirfd snapshot, `_guard_frontmatter` (unsupported frontmatter → block), `_manifest` (blockers/warnings), `_open_directory_chain` chống TOCTOU, `_LimitedWriter` + cancel_event, `_capture` dưới owner lock + re-check, `export_manifest` / `build_skill_export` — trả raw files + relative paths (không phải secret audit).

### D.3 `skills/installer.py`
- `is_unsafe_zip_member` (traversal/absolute/colon), `is_symlink_member`, `should_ignore_archive_entry`, `resolve_skill_dir_from_archive`, `safe_extract_skill_archive`, staged install + atomic rename (`_move_staged_skill_into_reserved_target`), `_host_path_length/limit`, `scan_archive_preflight_or_raise` (static + model review `_prepare_model_review`, `_scan_skill_archive_contents_or_raise`), `_is_prompt_input`, `_has_shebang`, `_is_code_file`, `_run_async_install`. Archive reject → ValueError (route→400); lỗi khác → 500 nhưng message có thể lộ extraction temp path (đã ghi nhận, check tree trước khi đọc).

### D.4 `skills/parser.py` + `frontmatter.py` + `package_paths.py` + `package_files.py`
- Single frontmatter parser (runtime/install/review dùng chung → không disagree).
- `SKILL.md` = package boundary (dừng recurse; fixture lồng nhau không thành catalog entry).
- `is_code_file` + `EXEC_SNIFF_BYTES` (shebang, ELF magic).
- Eval-fixture path detect.

### D.5 `skills/permissions.py` + `validation.py` + `security_scanner.py` + `security_static_scanner.py`
- Quyền + strict validation package.
- `scan_skill_content` (model-based screening, LLM verdict JSON `ScanResult{decision,reason,available}`, fail-closed default True, chạy sau SkillScan — layer 2).
- `enforce_static_scan` preflight entrypoint (shim cho installer/skill_manage).

### D.6 `skills/skillscan/{orchestrator,models,__init__}.py`
- Deterministic offline scanner, pure sync functions (off event loop): `scan_archive_preflight/scan_skill_dir`, policy 1 hằng số (CRITICAL block, còn lại warning), kill switch `skill_scan.enabled`.
- Rule spec cạnh analyzer (trigger + look-alike quiet cases: real API key trong Bearer header vs placeholder), regex alternatives disjoint (chống ReDoS quadratic), evidence redacted, limits archive (512MB total/64MB file/4096 members).
- Detectors: secrets (text + AST python assignments/unpack/literal-parts + shell tokenizer `_tokenize_shell` + env-redirection/invocation + network/resource sinks + client-handle dataflow `_ClientAnalysis` + yaml safe-loader check), shell (`_scan_shell`, quoted-moderation, inferred critical evidence), nested archive (magic bytes, symlink/traversal/colon guards), hidden sensitive paths, placeholder look-alikes (`_looks_like_placeholder`), outbound URL host check.
- `format_static_findings`, `_dedupe`, `_line_number`, `_redact_secret_evidence`.

### D.7 `skills/mutations/*` (14 files)
- `guard.py`: `configure_mutation_runtime`, `runtime_for`, `owner_is_managed`, `managed_read/global_read`, `read_optional_text`, `managed_name_writes`, `managed_global_state_write`, `SkillMutationRuntime`, `managed_writer` — **coordination point duy nhất**.
- `service.py`: `HostSkillMutationService` — bound P0 exact proposals + fail-closed checks + durable CAS.
- `validation.py`: `_StrictLoader`, `_metadata`, `_typed`, `validate_candidate` — strict authority-preserving, never activate candidate.
- `scanner.py`: `ScanVerdict`, `CandidateScanner` — check exact detached packages.
- `scan_budget.py`: `reserve_scan/release_scan` — cross-worker leases + hourly quota (**cancelled scan vẫn tính quota, không cache verdict**).
- `workers.py`: `MutationWorkers` — bounded off-loop (caller cancel không release lock).
- `repository.py`: `SkillMutationRepository`, `revision`, `supersede_views` — short sync tx sau owner guard.
- `topology.py`: `PublicationTopology`, `mutation_session_factory` — single_host_local admission + durable pool.
- `recovery.py`: `SkillMutationRecovery` — host-owned recovery + deletion fencing; unresolved owner barrier → `NEEDS_REPAIR` (chỉ host-wide sweep được skip).
- `publication.py`: `replace_main` (same-dir temp + replace), `assert_temporary_absent`, `durable_current`, `cleanup_temporary`, `finalize`, `resolve_prepared`, `publish_prepared` — one-file durable (PREPARED journal trước replace).
- `history.py`: `mirror_operations` — bounded mirror (DB authoritative).
- `enrollment.py`: `require_unenrolled` — fail-closed khi thiếu owner runtime.
- `codec.py`: `fingerprint/encode_package/decode_package`, `operation_packages`, `timestamp`, `proposal_view/operation_view/check_view` — detached DB encoding (blob không vào loading roots).
- `assets.py`: `PackageFile/PackageSnapshot`, `capture_package` (fd-chain; portable fallback), `open_directory_chain` chống TOCTOU, `_resolve_unlinked_ancestors`.

### D.8 `skills/review/*` (8 files)
- `analyzer.py`: `analyze_skill_package(snapshot, profile)` + `_analyze_skill_md`, `_add_agentskills_findings`, `_scan_with_skillscan`, `_snapshot_entry_bytes`, `_valid_skill_name`, `_is_nested_archive`, `_is_hidden_sensitive_path`.
- `readers.py`: `_sha256`, `_decode_text`, `_file_entry`, `_truncate_utf8_bytes`, `_subject`, `_empty_snapshot`, `build_inline_snapshot`, `LocalDirectoryReader`, `ArchivePackageReader` (bounded member read, symlink detect), `InstalledSkillReader`, `parse_skill_uri`, `_installed_skill_root`.
- `resource_graph.py`: `build_resource_graph`, `_extract_references`, `_resolve_reference`, `_quoted_title_end`.
- `digest.py`: `compute_package_digest` (canonical).
- `eval_schema.py`: `analyze_eval_manifests`, `_classify_manifest`, `_case_stats`.
- `models.py` (review): `PackageLimits`, `stable_json_dumps`, `normalize_relative_path`, `make_finding`, `sort_findings`, `summarize_findings`.
- `renderer.py`: `readiness_from_facts`, `build_static_report`, `render_report_markdown` (localized en), `_semantic_severity`, `_dimensions_from_facts`, `_recommended_actions`.
- `cli.py`: `main(argv)`, `_print_text`, `_exit_code`.
- Tính chất: deterministic read-only; không import `app.*`; không execute skill scripts.

### D.9 `skills/storage/*` + locks + misc
- `storage/skill_storage.py`: `SkillStorage(ABC)` + `validate_injected_skill_storage`, `walk_skill_directories`, `read_text_or_none`.
- `storage/local_skill_storage.py`: `LocalSkillStorage` (+ `_publication_path_limit`).
- `storage/user_scoped_skill_storage.py`: `UserScopedSkillStorage`.
- `storage/__init__.py`: `get_or_new_skill_storage`, `get_or_new_user_skill_storage`, `user_should_see_legacy_skills`, `reset_skill_storage(s)`.
- `mutation_lock.py` (`custom_skill_mutation` per-owner cross-process) + `history_lock.py` (`locked_history_file`, JSONL LF-only, shared/exclusive fd lock).
- `slash.py`, `projection.py` (sandbox projection readers share owner lock), `types.py` (`SKILL_MD_FILE`), `catalog.py` (SkillCatalog, MAX_RESULTS=5 literal ranking), `frontmatter.py` (đã nêu).

### D.10 Không sót file 0113
Đủ: container_registry, describe, diagnostics, export, installer, parser, frontmatter, package_paths, package_files, permissions, validation, security_scanner, security_static_scanner, skillscan/{orchestrator,models,__init__}, mutations/(14), review/(8: analyzer, readers, resource_graph, digest, eval_schema, models, renderer, cli), storage/(local, skill_storage, user_scoped, __init__), history_lock, mutation_lock, slash, projection, types (+ catalog thuộc DF-CAP-0022 nhưng liên quan).

---

## E. Cơ chế độc lập đủ lớn — đề xuất tách (ID WS31B-xxx)

| ID | Tên | Evidence | Vì sao tách khỏi 0110–0113 |
|---|---|---|---|
| WS31B-001 | TypeSafe shared transport client (`deerflow/typesafe/`) | `client.py` (TypeSafeClient/ask/sharing_key), `connection.py` (resolve_connection), `validation.py`, `errors.py` (TypeSafeError); dùng bởi prescreen + signals + guardrails | Cơ chế độc lập (auth/retry/deadline/validation/cache-key) phục vụ ≥3 consumers, không phải memory-internals; không file nào trong 0110 sở hữu transport. |
| WS31B-002 | DeerMem FTS5 retrieval engine | `backends/deermem/deermem/core/retrieval.py` + `relevance.py` (upsert/remove/search/clear/rebuild, lexical ranking, warm_tokenizer) | Search subsystem thay thế được (SQLite FTS5 ↔ substring fallback ↔ remote vector); 0110 hiện gộp storage+retrieval; tách giúp track index-derived-data lifecycle riêng. |
| WS31B-003 | ACP agent launcher tool | `tools/builtins/invoke_acp_agent_tool.py` (`build_invoke_acp_agent_tool`, `_select_session_model`, `_drain_agent_stderr`, `_await_while_agent_runs`, PATHEXT/stdio/race/teardown rules) | External-agent protocol (ACP SDK, stderr-drain, exit-race, command-resolve off-loop) khác hẳn tool remainder 0112; cần AGENTS.md riêng đã tồn tại trong tools/AGENTS.md §ACP. |
| WS31B-004 | Deferred tool catalog + tool_search promotion | `tools/builtins/tool_search.py` (`DeferredToolCatalog/Setup`, `build_tool_search_tool`, `assemble_deferred_tools`, `build_mcp_routing_middleware`, regex budget + stdlib-re fallback, routing-priority duplication) | Promotion-only path + regex time-budget + MCP routing keywords advisory là cơ chế assembly độc lập, hiện nằm ngoài 0112 (thuộc DF-CAP-0004) nhưng chưa cap nào sở hữu body. |
| WS31B-005 | Skill request-scoped secrets injection | `skills` frontmatter `required-secrets` + run `context.secrets` + bash env per-activation-turn + injection-set recompute mỗi model call (AGENTS.md §Request-scoped secrets) | Secret lifecycle cross-cutting (không message/tool-arg/trace/checkpoint/journal); chưa cap nào trong 0113 sở hữu body code (cần khoan tiếp sandbox projection + run context). |
| WS31B-006 | Mutation scan-budget host (quota + workers + guard) | `mutations/scan_budget.py` (reserve/release, cancelled-vẫn-tính-quota), `workers.py` (bounded off-loop), `guard.py` (coordination point) | Durable-execution host pattern (lease + quota + fencing + NEEDS_REPAIR) tái dùng cho Miro batch; 0113 gộp chung evolution host, nên tách mặt scheduling/quota. |

Không phát hiện BYPASS/MEDIA/scope vi phạm trong phạm vi đọc (read-only).

## F. Verdict tổng
- **0110 ĐẠT sâu**: judge 3-phase + per-question cache/provenance + fail-additive; DeerMem file-per-fact + revision concurrency + one-eviction-path + char-count limits.
- **0111 ĐẠT sâu**: payload replay (signature+ordinal fallback), reasoning contract (strict/non-strict + adjustments audit), FIFO admission (single-decision lock + defer_for max-semantics), EMPTY_RESPONSE taxonomy.
- **0112 ĐẠT sâu**: batch idempotent (submission_key + incarnation + skill-intersection + revision-checked paging), inspect content-free, review neutralize, skill_manage (scan-trước/lock-sau + settle drained + cache-reset marker), sandboxed image viewing.
- **0113 ĐẠT sâu**: 3 lớp phòng thủ (SkillScan deterministic → LLM screening → mutations P0 fail-closed durable) + export/installer chống TOCTOU/zip-slip + review read-only + storage cross-process locks.
- Tái dùng tốt nhất cho Miro: prescreen cost-gate + AnswerCache provenance (0110), submission_key idempotency + revision-checked paging (0112), scan-quota-kể-cả-cancel + PREPARED-journal publication + JSONL-fd-lock history (0113).
