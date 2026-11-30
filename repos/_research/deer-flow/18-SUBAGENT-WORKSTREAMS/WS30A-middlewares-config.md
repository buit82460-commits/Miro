# WS30A — Middlewares + Config Map (deer-flow @ 5f513a64)

> Phạm vi: `backend/packages/harness/deerflow/agents/middlewares/` (58 files .py) + `backend/packages/harness/deerflow/config/` (~70 files). Phương pháp: READ-ONLY — AST docstring/class/hooks scan toàn bộ middlewares, chain order từ `tool_error_handling_middleware._build_runtime_middlewares`, sampled deep-read (`knowledge_scope`, `receipt_verification`, `harness_guard_config`, `app_config`). Không sửa code.

## 1. Thứ tự chain (order is behaviour)

`_build_runtime_middlewares` (base, lead+subagent dùng chung) → lead-only append trong `lead_agent/agent.py::build_middlewares`.
Ngoại biên → nội tâm: `InputSanitization → KnowledgeScope → ToolResultSanitization → PII → ThreadData/Uploads/Sandbox → DanglingToolCall → LLMErrorHandling → ToolReceipt → ArtifactResolution → Guardrails → SandboxAudit → ReadBeforeWrite → HarnessGuard → ToolProgress → ToolErrorHandling → ArtifactCapture → SkillActivation → PromotionAudit → ViewImage → McpRouting → DeferredToolFilter → LoopDetection → TokenBudget → … → Safety/LengthFinishReason → DurableContext → Summarization → ModelContentCompat → DateContext → SystemCoalescing`. Tool wrappers lồng nhau: Receipts ⊃ auth/audit/write-checks; Progress ⊃ error-handling.

## 2. Bảng middlewares (file → hooks → cơ chế)

| File | Class chính | Hooks | Cơ chế (1–2 dòng) |
|---|---|---|---|
| `_bounded_dict.py` | `BoundedDict` | — (util) | OrderedDict giới hạn size, state per-run_id cho guard middlewares chống phình vô hạn. |
| `audit_context.py` | — (helpers) | — (util) | Runtime-context helpers phạm vi hẹp cho audit recorder. |
| `message_utils.py` | — (helpers) | — (util) | Helpers thao tác message-list dùng chung giữa middlewares. |
| `model_response.py` | — (helpers) | — (util) | Phân loại shared: content + termination của model response; `is_empty_stop_response` dùng cho retry. |
| `tool_call_args.py` | `ToolCallOccurrence` | — (util) | Rewrite args của historical tool-call đồng thời trên mọi provider surface, chỉ trong model-request (không chạm graph state). |
| `tool_call_metadata.py` | — (helpers) | — (util) | Giữ metadata tool-call của AIMessage nhất quán. |
| `tool_declarations.py` | `ToolPolicyNameResolver` | — (util) | Layer-1 authorization cho middleware-declared tools; `DeclaredToolViewError`, `LayerOneOutcome`. |
| `tool_receipt.py` | `ToolReceipt` | — (util) | Receipt xác định cho mọi tool result + `parse_citations` (`[rN]`); lớp verification zero-LLM. |
| `tool_result_meta.py` | `ToolResultMeta` | — (util) | Ngữ nghĩa thống nhất cho tool result (`deerflow_tool_meta` trong additional_kwargs); tín hiệu structured cho downstream. |
| `tool_transform_meta.py` | — (helpers) | — (util) | Trail metadata cho mọi rewrite ToolMessage (raw→visible); observer phân loại từ trail, không từ wording. |
| `tool_output_synopsis.py` | `ToolOutputSynopsis` | — (util) | Synopsis xác định cho preview tool output quá khổ. |
| `delegation_ledger.py` | — (helpers) | — (util) | Capture + render xác định cho task delegations. |
| `skill_context.py` | `SkillEntryMetadata` | — (util) | Capture + render xác định cho loaded skill files. |
| `skill_usage.py` | — (helpers) | — (util) | Snapshot bounded, display-only của skill content đã load, gắn trên message sản sinh (ownership/order/persistence từ history). |
| `model_length_termination_detectors.py` | `…LengthDetector` ×4 | — (util) | Detector per-provider (OpenAI-compat, Responses, Ollama, Anthropic) cho tín hiệu hit output-token-limit. |
| `safety_termination_detectors.py` | `…Detector` ×4 | — (util) | Detector per-provider (OpenAI-compat, Responses, Anthropic, Gemini) cho safety-stop; tách khỏi length. |
| `receipt_verification.py` | `ReceiptVerdict` | — (pure fns) | Parent-side verify citation `[rN]` trong subagent report đối chiếu execution record; advisory (`citation_resolved`, không dùng từ mạnh), không phải gate. |
| `configured_extensions.py` | — (loader) | — (util) | Load middleware khai báo từ config theo scope explicit (lead/subagent), không có default ngầm. |
| `input_sanitization_middleware.py` | `InputSanitizationMiddleware` | wrap_model_call | Guardrail prompt-injection (#3630): escape tag XML-like trong user message thật (`<system>`→`&lt;system&gt;`); outermost wrapper. |
| `knowledge_scope_middleware.py` | `KnowledgeScopeMiddleware` | before_agent, wrap_model_call, wrap_tool_call | Ép per-message knowledge scope ở biên model/tool; scope chỉ thu hẹp, không authorize (retrieval vẫn check allowlist). |
| `tool_result_sanitization_middleware.py` | `ToolResultSanitizationMiddleware` | wrap_tool_call | Neutralize control-token prompt-injection trong tool result không tin cậy. |
| `pii_redaction_middleware.py` | `PiiRedactionMiddleware` | wrap_model_call, wrap_tool_call | Redact PII (#3190) tại 2 entry untrusted (user msg + remote tool result), chạy trước split/budget. |
| `thread_data_middleware.py` | `ThreadDataMiddleware` | before_agent | Đọc/annotate thread-scoped data (lazy_init). |
| `uploads_middleware.py` | `UploadsMiddleware` | before_agent | Inject file upload của run hiện tại; history cũ discover on-demand qua `list_uploaded_files`. |
| `dangling_tool_call_middleware.py` | `DanglingToolCallMiddleware` | wrap_model_call | Sửa AIMessage có tool_calls thiếu ToolMessage + orphan ToolResult; strip ID missing/empty/duplicate. |
| `llm_error_handling_middleware.py` | `LLMErrorHandlingMiddleware` | wrap_model_call | Retry/backoff lỗi LLM + fallback user-facing; retry empty-stop-response; circuit admission + cross-loop waiter; hint queue được trả lại khi retry. |
| `tool_receipt_middleware.py` | `ToolReceiptMiddleware` | wrap_model_call, wrap_tool_call | Stamp receipt xác định vào `additional_kwargs` mọi tool result + render receipt ledger cho model; hash đọc từ stored value. |
| `artifact_capture_middleware.py` | `ArtifactCaptureMiddleware` | before_model | Capture artifact từ tool result vào `ThreadState.tool_artifacts`; chạy before_model để không wrap ToolMessage trong Command. |
| `artifact_resolution_middleware.py` | `ArtifactResolutionMiddleware` | wrap_tool_call | Resolve handle ngắn `art_xxxxxxxx` trong tool args thành reference thật trước khi tool chạy. |
| `sandbox_audit_middleware.py` | `SandboxAuditMiddleware` | wrap_tool_call | Audit phân loại lệnh bash (defense-in-depth, không phải security boundary; sandbox mới là isolation). |
| `read_before_write_middleware.py` | `ReadBeforeWriteMiddleware` | wrap_model_call, wrap_tool_call | Gate xác định read-before-write (#3857) cho tool sửa file; chặn mode append-mù gây duplicate output. |
| `harness_guard_middleware.py` | `HarnessGuardMiddleware` | wrap_tool_call | Interceptor tool-loop: optional Write-Verify gate (ast.parse/JSON splice check), targeted hints từ error signature, phát hiện loop lặp + xen kẽ A→B→A→B. |
| `tool_progress_middleware.py` | `ToolProgressMiddleware` | before_agent, wrap_model_call, wrap_tool_call | State machine per-(thread,tool) theo RFC #3177: tín hiệu structured từ tool result → phát hiện stagnation, fence late result, hint retry theo graph entry. |
| `tool_error_handling_middleware.py` | `ToolErrorHandlingMiddleware` | wrap_model_call, wrap_tool_call | Chuẩn hóa lỗi tool + chứa `_build_runtime_middlewares` (định nghĩa chain order toàn cục); phân loại failure từ structure (status/exception/metadata), không từ text. |
| `skill_activation_middleware.py` | `SkillActivationMiddleware` | wrap_model_call | Kích hoạt skill: slash explicit + in-context secret binding; catalog/activation/projection chia sẻ sandbox mount. |
| `tool_promotion_audit_middleware.py` | `DeferredToolPromotionAuditMiddleware` | wrap_tool_call | Persist quyết định promotion deferred-tool (không payload nhạy cảm). |
| `view_image_middleware.py` | `ViewImageMiddleware` | wrap_model_call | Inject chi tiết ảnh vào model request. |
| `mcp_routing_middleware.py` | `McpRoutingMiddleware` | before_model | Tương thích metadata advisory cho MCP capability routing. |
| `deferred_tool_filter_middleware.py` | `DeferredToolFilterMiddleware` | before_model, wrap_model_call, wrap_tool_call | Khi tool_search bật: giữ MCP tool cho ToolNode thực thi nhưng lọc schema khỏi model binding. |
| `loop_detection_middleware.py` | `LoopDetectionMiddleware` | after_model, before_agent, wrap_model_call | P0 safety: phát hiện tool-call lặp (same tool+args) trước khi recursion-limit giết run; state per-run_id bounded. |
| `token_budget_middleware.py` | `TokenBudgetMiddleware` | after_model, before_agent, wrap_model_call | Budget token per-run (soft-warning + hard-stop); theo dõi input/output/total lũy kế. |
| `token_usage_middleware.py` | `TokenUsageMiddleware`, `CompletedSubagentUsageMiddleware` | after_model | Log token usage + annotate step attribution (gồm usage subagent đã xong). |
| `model_length_finish_reason_middleware.py` | `ModelLengthFinishReasonMiddleware` | after_model | Surface response bị provider cắt do hết output budget (#4271); chặn truncated tool-call thực thi. |
| `safety_finish_reason_middleware.py` | `SafetyFinishReasonMiddleware` | after_model | Sửa AIMessage bị provider safety-terminate (#3028/#4393) để không execute cũng không persist rỗng. |
| `durable_context_middleware.py` | `DurableContextMiddleware` | after_model, before_model, wrap_model_call | Inject goal/summary/delegation-ledger/skills bền qua checkpoint; capture delegations + loaded skills trước compaction. |
| `summarization_middleware.py` | `DeerFlowSummarizationMiddleware` | before_model | Compaction DeerFlow: summarizer không thấy replayed-reasoning/media bytes; trigger fraction theo model của turn; superseded-write elision opt-in. |
| `model_content_compatibility_middleware.py` | `ModelContentCompatibilityMiddleware` | wrap_model_call | Read-time sanitizer block nội dung không tương thích model (vd file-block từ MCP ResourceLink); clear OpenAI chain-ID trên bản copy request, checkpoint giữ gốc. |
| `dynamic_context_middleware.py` | `DynamicContextMiddleware` (+`SubagentDateContextMiddleware`) | before_agent, wrap_model_call | Inject memory + current date dạng system-reminder; system prompt tĩnh để tái dùng prefix-cache; memory recalled vào dynamic channel (summary không mang). |
| `system_message_coalescing_middleware.py` | `SystemMessageCoalescingMiddleware` | wrap_model_call | Gộp nhiều SystemMessage thành 1 leading (vLLM/SGLang/Qwen/Anthropic từ chối non-leading). |
| `memory_middleware.py` | `MemoryMiddleware` | (state hooks) | Cơ chế memory (state `MemoryMiddlewareState`). |
| `clarification_middleware.py` | `ClarificationMiddleware` | after_model, wrap_tool_call | Chặn clarification request, present cho user. |
| `subagent_limit_middleware.py` | `SubagentLimitMiddleware` | after_model | Ép giới hạn tool-call của subagent; delegation định danh bằng (run, call-id, AIMessage) vì call-id chỉ unique trong 1 response. |
| `terminal_response_middleware.py` | `TerminalResponseMiddleware` | after_model | Chặn terminal response rỗng sau tool thành silent-success. |
| `title_middleware.py` | `TitleMiddleware` | after_model | Sinh thread title tự động. |
| `todo_middleware.py` | `TodoMiddleware` | after_model, before_agent, before_model, wrap_model_call | Mở rộng TodoListMiddleware: phát hiện context-loss sau truncate + chặn premature-exit. |
| `run_input_middleware.py` | `RunInputAdmissionMiddleware`, `RunInputMiddleware`, `ChildInput…` ×2 | (admission) | Áp direct user input qua Agent graph đang sở hữu (gồm child input/continuation). |

## 3. Config (`deerflow/config/`, ~70 files) — pattern xác nhận

- **Pattern chuẩn (Pydantic + loader):** mọi `*_config.py` là `BaseModel` + `Field(default, description)` với cờ `enabled` (vd `HarnessGuardConfig.enabled=True`, `TokenBudgetConfig.enabled=False`, `LoopDetectionConfig.enabled` + `ToolFreqOverride`); `AppConfig` (app_config.py) aggregate toàn bộ + `get_app_config()` reload theo signature file (giữ last-good revision khi reload fail; run đang chạy giữ snapshot) + `_check_config_version` so với `config.example.yaml`.
- **Ngoại lệ đúng-pattern (utility, không phải model config):** `paths.py`, `runtime_paths.py`, `reload_boundary.py` (`STARTUP_ONLY_FIELDS`), `shared_reset_marker.py` (`SharedResetMarker`), `secret_file.py`, `credentials_key.py`, `file_signature.py`, `managed_models.py`, `managed_model_providers.py`, `postgres_schema.py`, `prompt_overlay.py`, `plugin_settings.py`, `typesafe_config.py`, `_boolean_guards.py` — sampled, không deep-read từng file.
- **Quy ước nhớ:** config đọc qua `get_app_config()` mỗi request (async qua worker), `$NAME` resolve 1 lần lúc load, `plugins`/`middlewares` chỉ ở `config.yaml` (import code → không API-writable), secrets qua env key xoay vòng.

## 4. Capability mới đề xuất

| ID | Tên | Gốc (file hiện tại) | Mô tả 1–2 dòng |
|---|---|---|---|
| WS30A-001 | Receipt-anchored claim verifier | `receipt_verification.py` | Nâng verdict advisory thành gate tùy chọn: citation `[rN]` không resolve → block subagent report, trả về sửa thay vì chỉ gắn cờ. |
| WS30A-002 | Cross-run loop memory | `loop_detection_middleware.py` + `_bounded_dict.py` | Persist error-signature/loop-pattern qua run (hiện chỉ per-run_id sliding window) để phát hiện doom-loop xuyên phiên. |
| WS30A-003 | HarnessGuard write-verify default-on | `harness_guard_middleware.py` | Bật `write_verify_syntax` mặc định cho `.py`/`.json` (hiện default False) + đo false-positive trước khi enforce `block_on_syntax_error`. |
| WS30A-004 | Budget-aware summarization trigger | `token_budget_middleware.py` + `summarization_middleware.py` | Khi tiến gần hard-stop, kích hoạt compaction sớm ưu tiên giữ tool-receipt thay vì cắt đuôi history. |
| WS30A-005 | Promotion-audit → deferred-filter feedback | `tool_promotion_audit_middleware.py` + `deferred_tool_filter_middleware.py` | Dùng log promotion để auto-tune danh sách deferred (tool hay promote → bind sẵn; tool chưa từng promote → giữ deferred). |
| WS30A-006 | Unified termination classifier | `model_length_termination_detectors.py` + `safety_termination_detectors.py` + `model_response.py` | Gộp length vs safety detector thành một `TerminationClassifier` trả về union verdict, tránh after_model double-scan. |
| WS30A-007 | Knowledge-scope-aware retrieval gate | `knowledge_scope_middleware.py` | Đẩy scope check xuống tool-execution (không chỉ projection message) để tool search bị chặn ngay khi scope disabled. |
| WS30A-008 | Stagnation-signal dashboard | `tool_progress_middleware.py` + `tool_result_meta.py` | Export state machine per-(thread,tool) ra observer API để UI vẽ stagnation/progress thay vì chỉ hint nội bộ. |

## 5. Verdict

- **Middlewares: ĐẠT-khảo-sát.** 58/58 files có docstring phân loại được (15 util/pure-helpers + 43 middleware có hooks rõ ràng); chain order + trust/compaction/concurrency rules đã ghi trong `middlewares/AGENTS.md` khớp với code (`_build_runtime_middlewares` + lead append). Không phát hiện file lệch pattern nghiêm trọng ở mức scan; deep-read xác nhận 3 mẫu (`knowledge_scope`, `receipt_verification`, `harness_guard_config`).
- **Config: ĐẠT-khảo-sát-mẫu.** Pattern Pydantic+`enabled`+loader/`get_app_config`+`config_version` xác nhận trên 4 file mẫu + `config/AGENTS.md`; ~12 utility modules (paths/reload/markers/secrets) phân loại theo tên, chưa body-read từng file — residual risk thấp, đề xuất đọc sâu khi chạm tới.
- **Chưa làm (ngoài phạm vi read-only):** body-read ~50 files middleware chưa đọc sâu; verify bằng `pytest -k middleware` chưa chạy (cần xác nhận user trước khi chạy lệnh).
