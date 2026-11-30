# WS28 — Bung body 8 subsystem tồn đọng (read-only, @5f513a64)

Source: `C:\Miro\repos\deer-flow`, backend harness `packages/harness/deerflow/`.
Phương pháp: đọc trực tiếp body code + AGENTS.md lân cận, không sửa code.

---

## (1) Memory scope-vs-authz

**Files + symbols + lines:**
- `agents/memory/AGENTS.md` L22–24: "server-owned auth identity wins"; L27–30 agent-scoped management opt-in/501.
- `agents/memory/manager.py` L199–206 `supports_agent_scoped_management: ClassVar[bool] = False`; L903–937 scope-gate metrics logging (`rejected_by_scope_gate`, `scope_gate_rejections`).
- `agents/memory/backends/deermem/deermem/core/updater.py` L129–171: `_normalize_gate_label`, `_fact_scope_gate_reason` (fact phải scope=user + durability=durable + authority=descriptive), `_summary_scope_gate_reason`, `_removal_scope_gate_reason`; L2203–2211 `reject_by_scope_gate`, L2723–2725 metrics `facts_passed_scope_gate / rejected_by_scope_gate / scope_gate_rejections`.
- `knowledge_scope.py` L1–60: `KNOWLEDGE_SCOPE_KEY/RUNTIME_KEY/VERSION`, caps (64KiB, 100 datasets, 1000 docs), `_clean_id/_stable_unique_ids`, `KnowledgeDocumentFilter`.
- `agents/middlewares/knowledge_scope_middleware.py` (chưa mở body — tồn đọng hẹp).
- `community/ragflow/tools.py` L267–269 + L336: operator allowlist check `requested_dataset_ids ⊆ settings.datasets`, fail với "outside the operator allowlist"; L505–528 `_runtime_knowledge_scope()` → `execution_scope(canonicalize_knowledge_scope(...))`.
- `config/AGENTS.md` L88: **"A knowledge scope narrows; it does not authorize.** Retrieval still checks the operator allowlist."
- `authz/enforcement.py` L22–50 `filter_tools_by_authorization()` (tool authz, tách lớp với memory).

**Cơ chế chính:** ba lớp tách biệt — (a) identity scope: memory bucketed per `(agent_name, user_id)`, server-owned identity thắng (`resolve_runtime_user_id`); (b) write-time scope-gate: deterministic label check trên output LLM (scope/durability/authority), reject đếm ở đúng filter site; (c) retrieval-time: knowledge_scope chỉ thu hẹp (execution_scope), operator allowlist vẫn check độc lập và fail-closed. Tool authz (`filter_tools_by_authorization`) là lớp thứ tư, không dính memory.

**Verdict: ANSWERED** — evidence: `config/AGENTS.md:88`, `updater.py:137-171`, `ragflow/tools.py:267-269`, `authz/enforcement.py:22-50`.

---

## (2) Redis fallback matrix (stream_bridge)

**Files + symbols + lines:**
- `runtime/stream_bridge/__init__.py` L1–32: export `MemoryStreamBridge`, `make_stream_bridge`; `RedisStreamBridge` KHÔNG import eager (optional extra, lazy trong `make_stream_bridge` khi type==redis).
- `runtime/stream_bridge/async_provider.py` L32–108: `_resolve_config` (None → check env `DEER_FLOW_STREAM_BRIDGE_REDIS_URL` → redis type; else None), `_resolve_redis_url` (config → env `DEER_FLOW_STREAM_BRIDGE_REDIS_URL` → env `REDIS_URL` → `redis://localhost:6379/0`); `make_stream_bridge`: config None hoặc type==memory → `MemoryStreamBridge`; type==redis → lazy import `.redis.RedisStreamBridge`; else `ValueError`.
- `runtime/stream_bridge/base.py` L58–163: `StreamBridge` ABC — `publish/publish_end/subscribe/cleanup` abstract; `ping()` default True (memory không backend ngoài); producer-lease no-op default (`start/finish/abort/transfer/state/cleanup_expired`).
- `runtime/stream_bridge/memory.py` L31–60: `MemoryStreamBridge(queue_maxsize=256)`, `_RunStream{events, condition, ended, start_offset, ...}`, `_get_or_create_stream` raise khi closing.
- `runtime/stream_bridge/redis.py` L1–31: import `redis.asyncio` lazy với ImportError hint (`uv sync --all-packages --extra redis`); L170–214 `RedisStreamBridge.__init__(redis_url, queue_maxsize=256, key_prefix, heartbeat, max_connections, stream_ttl_seconds=86400, lease_recovery, legacy_end_scan)`; L788–801 `ping()` PING thật, fail → False (readiness probe); L802+: `subscribe` với `_XREAD_COUNT=64`, `_MAX_SUBSCRIBE_RETRIES=3` backoff capped heartbeat, gap detection; L1047–1075 `close()` generation fence.
- `config/stream_bridge_config.py` L15–108: `StreamBridgeConfig{type: memory|redis default memory, redis_url, queue_maxsize=256, heartbeat=15s, max_connections, stream_ttl=86400, legacy_end_scan_enabled=True, producer_lease_recovery_enabled=False}` + singleton get/set/load.

**Cơ chế chính (matrix):**

| config | env | kết quả |
|---|---|---|
| None | không env | Memory(256) |
| None | `DEER_FLOW_STREAM_BRIDGE_REDIS_URL` set | Redis(env url) |
| type=memory | bất kỳ | Memory |
| type=redis, redis_url set | — | Redis(url đó) |
| type=redis, không url | `DEER_FLOW_STREAM_BRIDGE_REDIS_URL`→`REDIS_URL`→localhost | Redis(resolved) |
| type=redis, thiếu package | — | ImportError + hint |
| type lạ | — | ValueError |

**Verdict: ANSWERED** — evidence: `async_provider.py:32-108`, `__init__.py:14-20`, `redis.py:19-31,788-801`.

---

## (3) Channel dedupe matrix

**Files + symbols + lines:**
- `app/channels/manager.py` L127–129 (Gateway scopes internal caller key), L240–283 (comment: dedupe window, Idempotency-Key dẫn xuất từ cùng key; chat_id là tenant scope khi thiếu workspace), L2625–2666 `_inbound_dedupe_key(msg)→(channel,workspace,chat,message)|None`: metadata keys → discord snowflake đặc biệt `(discord, guild|dm, channel|chat, msg_id)` → fail-closed (thiếu workspace → None, trừ `CHAT_SCOPED_WORKSPACE_CHANNELS` fallback chat_id) ; L2669–2681 `_run_idempotency_key` (sha256 4-tuple → `prefix+digest`), `_human_message_id` (uuid5); L2683+ `_claim_inbound`.
- `app/channels/dedupe_store.py` L1–170: `InboundDedupeStore` Protocol (`try_record→True=duplicate`, `release`); `MemoryInboundDedupeStore` (OrderedDict, TTL 10p=600s, max 4096, evict front O(k)); `PostgresInboundDedupeStore` (issue #4120: 1-row/4-tuple, atomic `INSERT...ON CONFLICT DO UPDATE WHERE first_seen < now()-TTL RETURNING`, fail-open on DB error L186).
- `app/channels/buzz_seen_events.py` L26+: `BuzzSeenEventStore` — bounded JSON-persisted `channel→newest MAX_IDS processed`, per `AGENTS.md` channel: relay host scopes inbound dedupe, NIP-01 `since` inclusive + manager dedupe.
- `app/channels/AGENTS.md` L37–38: **"Final reply before dedupe release"** — publish final outbound trước khi release key, kẻo redelivery overtake reply.
- `app/channels/service.py` L253–266 `make_inbound_dedupe_store(app_config)` inject vào manager (Memory default / Postgres multi-pod).

**Cơ chế chính (matrix):**

| case | key | hành vi |
|---|---|---|
| key mới | 4-tuple | proceed, record |
| redelivery trong TTL | trùng key | drop |
| hết TTL (Memory evict / PG re-admit) | trùng key cũ | proceed lại |
| thiếu workspace id | None | skip dedupe (fail-closed, chạy 2 lần có thể) |
| discord | (discord, guild/dm, channel, snowflake) | dedupe toàn cục theo snowflake |
| không message id | None | không dedupe + không Idempotency-Key |
| DB lỗi (PG store) | — | fail-open, proceed |

**Verdict: ANSWERED** — evidence: `manager.py:2625-2681`, `dedupe_store.py:24-106,122-170`, `channels/AGENTS.md:37-38`.

---

## (4) Tool 6-nguồn priority

**Files + symbols + lines:** `tools/tools.py` L36–55 `BUILTIN_TOOLS/SUBAGENT_TOOLS/_HOST_GRANTED_TOOL_USES`; L116–143 `_select_tool_configs` (5 exclusion predicates); L163–386 `get_available_tools()` — assembly L219–238 (config-loaded via `resolve_variable`, warn name-mismatch #1803), L241–270 builtins (+scheduler/interactive-vs-own, +MCP-task runtime, +upload, +skill_manage, +subagent/batch, +inspect_run_status, +vision), L277–344 MCP (disk `ExtensionsConfig.from_file`, `get_cached_mcp_tools`, `tag_mcp_tool`, personal tools + collision-skip, browser-OAuth, `filter_mcp_plugins`), L346–361 ACP (`build_invoke_acp_agent_tool`), L365–386 dedupe `itertools.chain(loaded, builtin, mcp, acp, plugin)` first-wins + warn #1803; L373 `build_plugin_tools(extensions or get_agent_build_extensions(), groups)`.

**Cơ chế chính:** 6 nguồn theo thứ tự ưu tiên first-wins theo **tên tool**:
1. config-loaded (`config.tools[]` qua `resolve_variable`, trừ host-grant/scheduler-gated/conversation-reader/knowledge-off/host-bash-denied),
2. built-in (present/clarify/review + conditional scheduler/MCP-task/upload/skill/subagent/vision/inspect),
3. MCP deployment cached (tagged),
4. MCP personal user (bỏ collision với deployment),
5. ACP (`invoke_acp_agent`),
6. plugin (`build_plugin_tools`, plugin-vs-plugin collision → raise strict, host-vs-plugin → ordinary-first-wins).
Trùng tên → giữ bản đầu, `logger.warning` (issue #1803: LLM nhận 1 tên nhưng router nhận tên khác).

**Verdict: ANSWERED** — evidence: `tools/tools.py:220-238,272-344,365-386`.

---

## (5) Plugin-vs-MCP boundary

**Files + symbols + lines:**
- `extensions/plugin_tools.py` L74–122 `_build_tool` (validate 256KiB input + Draft202012Validator, `ToolContext(ExtensionPrincipal(resolve_runtime_user_id), settings MappingProxy, thread_id, run_id, agent_runs.for_plugin(ns))`, 30s timeout, result cap 64KiB, `PluginToolResult` content+artifact, `_validate_artifact_keys`) + `tag_plugin_tool`; L125–145 `build_plugin_tools(loaded, groups, reserved_names)` — skip disabled plugin, group filter, **plugin-vs-plugin collision → `raise ValueError`**.
- `extensions/AGENTS.md`: trust model (extension = Gateway privileges, `plugins:` chỉ đọc startup, required-load-fail stops startup), composition (IsolatedMiddleware, 1 snapshot/run, assembly descriptor fingerprint).
- MCP phía tools: `tools/tools.py` L291–302 `get_cached_mcp_tools` + `tag_mcp_tool`; `mcp/cache.py` L101 `_ServerToolCacheEntry`, L1188 `get_cached_mcp_tools()`; `mcp/user_tools.py` L66 `get_user_mcp_tools()`; `capabilities/runtime.py` `selected_mcp_server_names/filter_mcp_plugins`.

**Cơ chế chính:** hai pipeline song song, gặp nhau ở dedupe chain của `get_available_tools`: plugin = in-process Python handler + ToolContext có principal/settings/agent-runs-namespaced, tên `ext_{ns}_{name}_{digest12}`, tools disabled bị skip, trùng tên plugin-plugin → raise (strict); MCP = external servers qua cache (deployment + personal + browser-OAuth), `tag_mcp_tool`, trùng tên với host → thua host (first-wins). Authz chung phía sau: `authz/enforcement.filter_tools_by_authorization` + client `apply_tool_authorization` (client.py L523–533).

**Verdict: ANSWERED** — evidence: `plugin_tools.py:74-145`, `tools/tools.py:301-338,376`, `extensions/AGENTS.md` trust/composition.

---

## (6) Reflection / resolve_class hub

**Files + symbols + lines:**
- `reflection/resolvers.py` L1–125 toàn bộ: `MODULE_TO_PACKAGE_HINTS` (4 provider packages); `_build_missing_dependency_hint` (uv/pip hint); `resolve_variable(path "mod:attr")` L25–100 (4-shape validation: thiếu colon / colon trong module / leading dot / trailing dot+whitespace → ImportError format-message; ModuleNotFoundError → hint; getattr fail → ImportError; `expected_type` isinstance check → ValueError); `resolve_class(path, base_class=None)` L103–125 = resolve_variable + issubclass check.
- Callers: `models/factory.py:576` (`model_class = resolve_class(model_config.use, BaseChatModel)`), `sandbox/sandbox_provider.py:284`, `skills/storage/__init__.py:61`, `agents/middlewares/configured_extensions.py:45`, `app/channels/service.py:780-782` (`channel_cls = resolve_class(import_path, base_class=None)`), `docs/ARCHITECTURE.md:268` diagram.
- Tests monkeypatch `deerflow.reflection.resolve_class` ở ~10 files (channel service/leader-lease/capabilities/buzz-seen).

**Cơ chế chính:** single hub `mod:attr` → import_module → getattr → type/subclass validate; contract lỗi: path-malformed → ImportError format hint, missing dep → ImportError + `uv add` hint, sai base → ValueError; `base_class=None` = không check (channels dùng). Đây là điểm mở rộng duy nhất cho model/sandbox/skill-storage/middleware/channel/provider.

**Verdict: ANSWERED** — evidence: `reflection/resolvers.py:25-125`, callers `models/factory.py:576`, `sandbox_provider.py:284`, `channels/service.py:780-782`.

---

## (7) Goal / journal body

**Files + symbols + lines:**
- `runtime/journal.py` L299–447 `RunJournal(BaseCallbackHandler)` (`deerflow_loop_bound=True`, `run_inline=True`, owner-loop binding, buffer + owned-writes + quarantine no-replay, dedup sets, token buckets lead/sub/middleware + per-model, skill-usage lock, feed_generation); callbacks: L474–537 chain start/end/error (root-only run.start/end), L541–601 chat_model_start (reconcile consumed tool msgs + first human input + run_input_id), L606–734 llm_end (dedup rid, usage deepcopy, P0 telemetry, skill snapshot attach, progress flush), L735–744 llm_error, L805–848 tool start/end (artifact attribution, Command artifacts, deferred-task guard), L921–954 adopt/resume + persist, L1012–1077 reconcile (middleware-answered tool calls #4666), L181–296 branch/checkpoint seed builders (per-turn synthetic run-id, #4458).
- `runtime/goal.py` L43–77 consts (`MAX_GOAL_CONTINUATIONS=8`, `MAX_NO_PROGRESS=2`, evidence caps, `GOAL_BLOCKERS`, `GOAL_FROM_CHAT_TOKEN`, `GOAL_OUTCOME_CHANNEL`); L93–120 `parse_goal_command` (status/clear/set/from_chat); L123–167 build/is_active/build_outcome; L169–212 `parse_goal_evaluation_response` (JSON fence-strip, satisfied bool, blocker normalize `none|missing_evidence|needs_user_input|run_failed|external_wait|goal_not_met_yet`, `relied_on_assumption`); L375–427 `format_visible_conversation` (window 30 msgs, tool calls+results rút gọn, hidden skipped trừ ask_clarification, card answer line); L461–591 `evaluate_goal_completion` (fail-closed missing_evidence, system prompt strict, PII redact, Langfuse inject, usage_callback, `GoalEvaluationFormatError`); L626–674 continue/budget/wake (`should_continue` chỉ khi blocker==goal_not_met_yet + budget; `wake_goal_after_external_wait` idempotent theo run_id); L709–741 progress-key (blocker+evidence signature, no_progress_count); L744–771 continuation message (hidden + PII redact); L863–935 `write_thread_goal` (checkpoint parent-chain, channel_versions, outcome clearing, `GoalWriteConflict`).
- `runtime/goal_progress.py`, `agents/goal_state.py` (GoalState/GoalEvaluation TypedDicts).

**Cơ chế chính:** Journal = LangChain callback → chuẩn hoá RunEvent rows (human/ai/tool/run.start/end/error), token/telemetry tích luỹ, reconcile bù kết quả middleware tự trả, quarantine batch UNKNOWN không replay. Goal = thread-scoped state machine trên checkpoint `goal` channel: parse cmd → build → evaluator LLM nhỏ (non-thinking, evidence window 30 msgs/12k chars) verdict JSON → attach (progress_key + no-progress breaker) → continuation hidden message hoặc outcome clear; wake external_wait idempotent.

**Verdict: ANSWERED** — evidence: `journal.py:299-447,606-734,1012-1077`, `goal.py:93-212,375-427,461-591,626-674,863-935`.

---

## (8) tools.py 173KB cấu trúc

**Đính chính size:** file bị gọi "173KB" là `sandbox/tools.py` = **169.5 KB / 3863 lines / 135 symbols** (đo `Get-ChildItem` + `ast.parse`), KHÔNG phải `tools/tools.py` (18.5 KB / 386 lines, đã bung ở mục 4).

**Files + symbols + lines (`sandbox/tools.py`, 3863 lines):**
- Path/mount resolve L181–660: `_get_skills_container_path/_host_path`, `_is_skills_path`, `_extract_skill_name`, `_is_disabled_skill_path/_drop_disabled`, `_resolve_skills_path`, `_is_acp_workspace_path`, `_get_custom_mounts`, `_extract_thread_id`, `_get_acp_workspace_host_path`, `_get_mcp_allowed_paths`, `_get_tool_config_int/_clamp/_resolve_max_results`, `_resolve_local_read_path`, `_format_glob/grep_results`, `_path_variants/_separator/_join/_parent`, `_sanitize_error/_truncate_write_file_error/_format_write_file_error`.
- Virtual-path masking L782–976: `replace_virtual_path`, `_thread_virtual_to_actual/_actual_to_virtual_mappings`, `_mask_source_roots/_compiled_mask_patterns`, `mask_local_paths_in_output`, `_windows_incompatible_path_reason`, `_host_path_exists/_stored_host_path_exists`, `_reject_unstored_windows_incompatible_path/_reject_path_traversal`, `validate_local_tool_path` (L1047), `_validate_resolved_user_data_path/_resolve_and_validate`, `_user_data_root_dirs/_list_user_data_root`.
- Shell-token scanner L1170–1753: `_is_non_file_url_token/_non_file_url_spans`, `_has_dotdot`, `_split_shell_tokens`, `_awk_word_before/_program_code_spans`, `_ShellWord` class + `scan/find/flush`, `_shell_arithmetic_end/_scan_shell_words`, `_awk_inline_program_span`, `_shell_commands_for_exemptions`, `_awk_program_field_spans`, `_absolute_path_token_occurrences/_extend_absolute_path_within_span/_shell_absolute_path_candidate`, separators/redirects/assignments, `_reject_allowed_bash_path/_is_allowed_local_bash_absolute_path`, `_next_cd_target/_validate_local_bash_cwd_target/_root_path_args/_shell_tokens`, `validate_local_bash_command_paths` (L1906), `replace_virtual_paths_in_command` (L2014).
- Sandbox binding L2073–2456: `get_thread_data`, `is_local_sandbox`, `sandbox_from_runtime`, `_rollback_failed_sandbox_lookup(_async)`, `sandbox_authorization_scope(_async)`, `_resolve_runtime_thread_id`, `ensure_sandbox_initialized(_async)`, `_sandbox_capacity_result`, `_run_sync_tool_after_async_sandbox_init`, `_execute_bash_command`, `ensure_thread_directories_exist`, `mask_secret_values`.
- Tool surfaces L2565–3863: `_truncate_bash_output`, `_read_file_truncation_marker/_reserve`, `_truncate_read/ls_output`, `_channel_identity_prefix/_resolved_user_id/_user_identity_prefix`, `_lark_cli_env_from_runtime`, `bash_tool/_bash_command_result/_bash_tool_async`, `ls/glob/grep_tool(+_async)`, `_read_file_from_sandbox/read_current_file_content/_ranged_read/_read_file_result/_read_file_failure/read_file_tool(+_async)`, `_reject_elision_placeholder`, `_effective_write_file_max_bytes`, `write_file_tool(+_async)`, `_replace_keeping_line_endings/_flat_spans/_spelled_spans/_crlf_safe_finder/_splice_keeping_line_endings`, `str_replace_tool(+_async)`.

**Cơ chế chính:** file = sandbox tool-surface monolith: mọi tool file/bash đi qua resolve → validate (traversal/windows-incompatible/user-data-root/allowed-bash) → virtual-path replace/mask → execute → truncate/mask output. Shell scanner là phần nặng nhất (~600 lines) để phát hiện absolute-path tokens trong lệnh bash (kể cả awk/quoting/arithmetic) mà không chạm URL/dotdot.

**Verdict: ANSWERED (với đính chính)** — evidence: đo trực tiếp `169.5KB/3863 lines/135 defs`, symbol list L181–3844 ở trên.

---

## Tổng verdict

| # | Subsystem | Verdict |
|---|---|---|
| 1 | memory scope-vs-authz | ANSWERED |
| 2 | Redis fallback matrix | ANSWERED |
| 3 | channel dedupe matrix | ANSWERED |
| 4 | tool 6-nguồn priority | ANSWERED |
| 5 | plugin-vs-MCP boundary | ANSWERED |
| 6 | reflection/resolve_class hub | ANSWERED |
| 7 | goal/journal body | ANSWERED |
| 8 | tools.py 173KB cấu trúc | ANSWERED (file thực = sandbox/tools.py 169.5KB) |

Tồn đọng hẹp còn lại (ngoài phạm vi bung body): `knowledge_scope_middleware.py` body, `sandbox_provider` lease细节, `goal_progress.py` operation-progress — đều là lá phụ, không đổi verdict.
