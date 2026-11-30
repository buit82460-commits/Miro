# WS14 — Trust plane sâu: typesafe / openai-decisions / approvals / guardrails / PII / oauth deployment

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (read-only, không sửa code, không side-effect).
- Đối chiếu WS09 (đã làm AUTHZ/policy/HITL wiring): báo cáo này đọc sâu **BODY implementation**, không lặp lại wiring.
- File output duy nhất theo yêu cầu task.

## 1. `deerflow/typesafe/` — transport layer dùng chung (client.py / connection.py / validation.py / errors.py)

### 1.1 client.py — `TypeSafeClient` (1 evaluation = 1 client, không cache, không pool)
- File: `backend/packages/harness/deerflow/typesafe/client.py`.
- Phạm vi sở hữu (docstring đầu file): transport + lifecycle, auth, retry/backoff, deadline budget, parse response, error taxonomy, UTF-8 wire-size counting, request skeleton (design §2.1). KHÔNG sở hữu: state content, questions/criteria/threshold, failure policy, cache, business audit (design §2.2).
- `ask()` (sync) / `aask()` (async):
  - `ask`: tính `deadline_at = monotonic + deadline_seconds`, build payload + headers, `httpx.Client(timeout=...)`; loop `max_attempts`, `_check_budget(deadline_at)` trước mỗi attempt; `_RetryableAttempt` hết budget thì raise `TypeSafeError` với cause gốc.
  - `aask`: bọc toàn bộ bằng `asyncio.timeout(deadline_seconds)`; mở async client qua `_open_async_client` (xem dưới); tương tự retry loop nhưng sleep async.
- Request skeleton:
  - `_payload`: `{"state", "model", "questions": {id: {type, instructions, criteria?}}}`.
  - `_headers`: `Authorization: Bearer <api_key>`, `Accept: application/json`, `Accept-Encoding: identity`.
- Transport (`_attempt_sync` / `_attempt_async` qua `client.stream("POST", url, json=payload)`):
  - Non-200 → `_status_error`: 429/529 → `_RetryableAttempt` (cause `http_status`); các status khác → `TypeSafeError`; 401 thêm hint kiểm tra api_key env.
  - `httpx.TransportError` → `_RetryableAttempt` với `from None` (tránh leak `Bearer <key>` qua cause chain vào `logger.exception` của guardrail middleware); `httpx.HTTPError` khác → `TypeSafeError` (cause `transport`).
- Body bounded + never decoded:
  - `_reject_content_encoding`: refuse mọi `Content-Encoding != identity` (kể cả khi chính `recordable_model(encoding)` dùng để báo lỗi).
  - `_accumulate` / `_aaccumulate`: cộng dồn từng chunk, `check_budget()` trước mỗi chunk, vượt `MAX_RESPONSE_BYTES = 64*1024` → `TypeSafeError(cause=invalid_response)`.
- Deadline budget: `_check_budget` sau headers, quanh body read, sau parse; kết quả đến muộn bị drop. Sync path sleep `min(backoff*2^(attempt-1), remaining)`; async tương tự với `asyncio.sleep`.
- `_open_async_client`: dựng `httpx.AsyncClient` trong `asyncio.to_thread` (TLS trust off-loop); nếu bị cancel trong lúc dựng, `asyncio.shield` + `await_drained(close_late_client())` rồi mới propagate cancellation.
- Parse (`_parse`): `json.loads` (bắt cả `RecursionError` — deep nesting hostile), envelope phải là dict có `model` non-empty string + `answers` dict; từng question validate qua `_validate_answer`, lỗi per-question giữ trong `errors_by_question`, **không discard** các answer hợp lệ khác.
- Validate answer:
  - `missing` / `type` (sai type hoặc sai `type` field — chỉ báo type name, không echo body).
  - `validate_probability`: reject `bool`, non-numeric, NaN/Infinity, ngoài [0,1], `OverflowError` (int 10**400) → per-question error.
  - `validate_choice_label`: label phải thuộc chính `question.criteria`; ngoài criteria → question-level failure, không verdict.
- `wire_size(value)`: `len(json.dumps(ensure_ascii=False, separators compact, allow_nan=False).encode utf-8)` — counting capability, không phải limit.
- `recordable_model(model)`: chỉ record verbatim nếu match `_MODEL_TOKEN` (`[A-Za-z0-9][A-Za-z0-9._:+-]{0,63}`); còn lại `sha256(...surrogatepass...).hexdigest()[:16]` dạng `unrecorded:sha256:<digest>` — chống endpoint hostile echo conversation/injection vào log/journal.
- `sharing_key(**dimensions)`: `canonical_hash({public_parameters + credential_fingerprint + transport_factory identity + consumer dimensions})`. Questions/criteria/threshold **cố ý vắng mặt** — consumer khác behaviour vẫn share một request; fingerprint nằm ở đây, policy identity nằm ở consumer `release_policy_parameters()` (design §4 rule 2).
- `_factory_identity`: `module.qualname#id(factory)` — process-local, conservative (hai factory khác object không share dù equivalent).

### 1.2 connection.py — `TypeSafeConnection` + precedence + credential hygiene
- File: `backend/packages/harness/deerflow/typesafe/connection.py`.
- Precedence: consumer `config` → top-level `typesafe:` block → built-in defaults (design §4 rule 1). Key absent hoặc `None` = fall-through; blank显式 vẫn là error, không silent bypass.
- Defaults: base `https://api.typesafe.ai`, env `TYPESAFE_API_KEY`, model `jev-latest`, timeout 5.0, deadline 10.0, max_attempts 2, retry_backoff 0.5; `ENDPOINT_PATH = /v1/systemone`.
- `CONNECTION_FIELDS` = 8 field connection; mọi key khác trong consumer config là policy của consumer, layer này không đọc.
- `MODE_OFF = "off"`: `resolve_connection_for_mode` short-circuit — không lookup credential, không validate, không đọc class path (design §4 rule 4).
- Credential per-layer: layer đầu tiên (override rồi fallback) set `api_key` hoặc `api_key_env` quyết định credential; `api_key` thắng `api_key_env` trong cùng layer; env `None` không fall sang layer khác; built-in env chỉ dùng khi không layer nào đặt.
- Hygiene: credential chỉ tồn tại trong object; không trong `repr` (field `repr=False`), không trong `public_parameters()`, không trong error message; env name chỉ xuất hiện trong construction-time missing-key error. `credential_text()` reject key có surrounding whitespace / non-printable ASCII (ngăn h11 `LocalProtocolError` mang cả `Bearer` header vào log).
- `credential_fingerprint()`: `sha256(api_key).hexdigest()[:16]` — nơi duy nhất so sánh credential.
- `public_parameters()`: model/base_url/endpoint_path/timeout/deadline/max_attempts/retry_backoff — nửa connection của policy identity, không credential.
- `_validated_base_url`: chỉ `http/https`, có netloc, không query/fragment/credentials/`@`, không whitespace/control char, validate port — fail ở construction thay vì per-request `UnsupportedProtocol`/`InvalidURL`; query bị swallow vào endpoint path nên bị cấm.
- `typesafe_defaults()`: import lazy `get_typesafe_config().connection_defaults()` để transport layer không pull config package.

### 1.3 validation.py + errors.py
- `validation.py`: `finite_float` (reject bool/NaN/inf, min/max, exclusive), `whole_number` (reject bool/non-int), `defaulted_text` (blank = error), `credential_text` (shape check như trên), `criteria_entry` (lookup cả YAML bool key `true/false` lẫn JSON string `"true"/"false"`).
- `errors.py`: taxonomy 2 tầng — request-level raise `TypeSafeError(cause ∈ {transport, http_status, invalid_response, deadline})`; question-level là data trong `AnswerSet.errors_by_question`. `cause` là machine-readable; ý nghĩa execution do consumer quyết (gate deny, memory fallback). Message không bao giờ chứa credential/state/response body.

## 2. `deerflow/openai_decisions/` — dialect thứ hai trên cùng transport

- File: `backend/packages/harness/deerflow/openai_decisions/client.py`.
- Triết lý (docstring): thêm backend mới = sibling adapter, không decision system mới; threshold/rubric/cache/failure direction ở yên adapter; transport (auth/retry/backoff/deadline/bounded never-decoded read) **kế thừa nguyên vẹn** từ `TypeSafeClient` để không drift.
- Khác biệt cấu trúc duy nhất:
  - `input` là text bị judge (consumer quyết qua `_judge_state` hook), không phải `state` object.
  - `noul` → `predicate` question (không có field criteria riêng → rubric gộp vào `instructions` qua `predicate_instructions`: `"...Answer <label> when: <desc>"` mỗi criteria một dòng).
  - refusal là **answer** (`{"type": "refusal"}`), không phải HTTP failure → `QuestionError(category=refusal)` — gate deny vì thiếu verdict, memory paths carry on (policy sẵn có của consumer).
- `provider_defaults()`: base `https://api.openai.com`, env `OPENAI_API_KEY`, **model cố ý blank** — operator bắt buộc chọn decision model (cost + data-handling), resolver reject blank ở construction.
- `resolve_decisions_connection`: `{**provider_defaults(), **(defaults or {})}` rồi override bằng `settings`; `endpoint_path = /v1/decisions`; `provider_label = "OpenAI Decisions"`.
- `OpenAIDecisionsClient(TypeSafeClient)`: override `provider_label`, `_payload` (`{model, input: state, questions: [encode_question...]}`), `_parse` (answers là **array** `[{name,...}]`, index first-win qua `_answers_by_name`, bỏ qua entry không name/không được hỏi; `model` optional — vắng thì dùng `self._connection.model` vì request-side value không bị endpoint chọn để echo).
- `encode_question`: `choice` giữ criteria thành `choices: [{value, description}]`, instruction giữ nguyên; `predicate` gộp rubric vào instruction.
- `validate_answer`: missing → error; `refusal` → error (message chỉ nêu outcome, không echo object); sai answer type → error; `predicate` → `validate_probability` dùng chung; `choice` → `validate_choice_label` dùng chung.

## 3. Guardrails: provider / builtin / middleware / typesafe / openai_decisions

### 3.1 `guardrails/provider.py` — contract
- `GuardrailRequest`: tool_name, tool_input (dict), agent_id/thread_id/is_subagent/timestamp, user identity (user_id/user_role/oauth_provider/oauth_id/run_id/tool_call_id), authz identity (channel_user_id, is_internal, authz_attributes), host-resolved provenance (tool_provenance dict + tool_identity object — never serialized, never forwarded vào AuthzRequest).
- `GuardrailReason(code, message)`, `GuardrailDecision(allow, reasons, policy_id, metadata)`.
- `GuardrailProvider` Protocol (`name`, `evaluate`, `aevaluate`) — load qua class path `resolve_variable`, không cần base class.

### 3.2 `guardrails/builtin.py` — `AllowlistProvider`
- `allowed_tools=None` (không cấu hình → allow all) vs `[]` (explicit empty → deny all) — truthiness test sẽ fail-open nên code phân biệt显式.
- `denied_tools` luôn deny. `release_policy_parameters` trả sorted lists. `aevaluate` = `evaluate`.

### 3.3 `guardrails/middleware.py` — `GuardrailMiddleware`
- `__init__(provider, fail_closed=True, passport=None)`.
- `_build_request`: `tool = getattr(request, "tool", None)` (bound object hoặc None); `tool_provenance_context(tool)` local-import (tránh circular với tools package); authz attributes qua `normalize_authz_attributes`.
- Sync `wrap_tool_call` / async `awrap_tool_call`:
  - `provider.evaluate/aevaluate`; `GraphBubbleUp` (interrupt/pause/resume) luôn re-raise.
  - Provider raise → `logger.exception` + fail_closed ? deny (`oap.evaluator_error`, fail-closed) : allow + `handler(request)` (fail-open). Cả hai đều record journal + `put_authorization_outcome`.
  - Deny → `ToolMessage(content="Guardrail denied: tool '<name>' was blocked (<code>). Reason: ...", status="error")` + journal `deny_tool_call`; allow → `handler(request)`.
- `_record_guardrail_event`: best-effort vào `context["__run_journal"]` (`record_middleware(tag=MIDDLEWARE_GUARDRAIL_TAG, hook="wrap_tool_call", action, changes)`); không journal (embedded/subagent) thì skip; reason message cắt 500 chars; failure khi record chỉ warning.
- `_resolve_policy_identity`: chỉ đọc `policy_id/policy_version` attr, **không gọi** `release_policy_parameters()` trên per-call path (tránh sort allow/deny lists lãng phí).
- `release_policy_parameters()`: `{fail_closed, passport, policy: {id, version}, provider_parameters}` — provider_parameters chỉ khi provider có `release_policy_parameters`.

### 3.4 `guardrails/typesafe.py` — `TypeSafeGuardrailProvider` (pre-execution risk gate)
- Một câu hỏi `noul` duy nhất (`risky_tool_call`): "executing this tool call risk irreversible/out-of-scope side effect?" — `p >= threshold` deny trước execution.
- `_prepare` (local preflight, không network; thứ tự load-bearing):
  1. `allowed_tools` (hard permission list) trước `tools` (probe scope): ngoài allowed → deny local `typesafe.tool_not_allowed`, không state/request/cache; ngoài `tools` → allow local `typesafe.tool_not_probed`.
  2. `tool_input` không phải dict hoặc `_strict_json_failure` (non-string key → TypeError; NaN/inf/circular → ValueError; check iterative bằng stack + active-set, không `json.dumps` thử) → `_state_unusable("unserializable", reason=<ExcName>, digest=unavailable)` → **deny local**.
  3. Canonical JSON (`sort_keys, compact separators, ensure_ascii=False, allow_nan=False`) cho arguments rồi cho `{"tool_call": {name, arguments}}`; digest `sha256(state_text utf-8)[:16]` trong try (bắt cả `UnicodeEncodeError` qua ValueError — lone surrogate qua được `dumps` nhưng fail ở encode; để lọt sẽ thành provider error mà fail_closed=false sẽ chạy tool unevaluated).
  4. `len(arguments_text) > max_state_chars` (default 4000, **character count**, không phải wire bytes) → `_state_unusable("too_large", ...)` → deny local, không truncate/send prefix.
- `_state(probe)` = `{"tool_call": {"name", "arguments": arguments_text}}` — object; dialect Decisions override thành `probe.state_text` (text đã digest).
- `_ask_sync/_ask_async` qua shared `TypeSafeClient`; `TypeSafeError` → `TypeSafeGuardrailError` giữ cause; `_recorded_answer`: đúng 1 câu hỏi nên question-level failure = `TypeSafeGuardrailError(cause=invalid_response)` (đồng path deny như request-level).
- `_decide_from_answer`: `allow = probability < threshold`; cache rồi `_model_decision`. Message dùng `repr(p)`/`repr(t)` (replay chính xác, không round), `model` đã qua `recordable_model`, `cached true/false`, `digest`, `policy=<policy_id>@<policy_version>`; metadata `{probability, threshold, model, cached, state_digest}`.
- Cache: key `(tool_name, arguments_text)`, LRU `OrderedDict` + TTL; `cache_size/cache_ttl <= 0` tắt; `_cache_get` dùng `pop(key, None)` cho expired entry (sync evaluation có thể chạy trên executor threads — `del` trần sẽ KeyError → provider error → fail-closed deny oan); `_cache_put` evict oldest.
- `release_policy_parameters()`: public_parameters của connection + threshold/instructions_hash/criteria/tools(sorted)/allowed_tools(sorted)/max_state_chars/cache_size/cache_ttl — không credential; fingerprint share-request nằm ở `TypeSafeClient.sharing_key`.
- Deny reach run journal qua middleware; allow không persist.
- `name/policy_id/policy_version/code_prefix` = `typesafe / deerflow.guardrails.typesafe / 1.1.0`.

### 3.5 `guardrails/openai_decisions.py` — `OpenAIDecisionsGuardrailProvider`
- Kế thừa toàn bộ gate (`TypeSafeGuardrailProvider`): strict-JSON preflight, char boundary, threshold direction, cache, fail-closed — không restate để khỏi drift.
- Override duy nhất: `name/policy_id/policy_version/code_prefix/provider_name/error_class`, `_resolve_connection` (qua `resolve_decisions_connection`), `_build_client` (`OpenAIDecisionsClient`), `_state` (trả `probe.state_text` — cùng bytes đã digest, không serialise lần hai).

## 4. `approvals/middleware.py` + policy.py + reviewer.py (+ config)

### 4.1 `ToolApprovalMiddleware` — intercept sau argument resolution, trước execution
- `before_model/abefore_model`: nếu runtime context có approval bridge và không phải subagent → `bridge.set_user_messages(user_instructions(messages))` (HumanMessage genuine, loại `deerflow_producer_kind` và `untrusted_input`).
- `after_model/aafter_model`: nếu AIMessage cuối có tool_calls với id missing/empty/duplicated → drop **cả group** (kể cả call thường share approval id) bằng `clone_ai_message_with_tool_calls(last, [], content=note)` — vì interrupt/ToolMessage đều không address được các call này.
- `_prepare(request)`:
  - `mode = bridge.mode` (subagent qua host bridge) else `resolve_mode(policy, context)` (context `tool_approval_mode` phải thuộc `allowed_modes`).
  - `descriptor = tool_descriptor(tool)` + `args = deepcopy(tool_call["args"])`; `fingerprint = action_fingerprint(descriptor, args, policy_digest)`; `policy_digest = digest({"policy": dump, "reviewer_policy": REVIEW_POLICY_VERSION})`.
  - plan mặc định `outcome=ask`; overload: quá `max_actions` / trùng id → deny; `deny_tools` → deny; `always_ask_tools` → ask + `grant_allowed=False`; ask-mode + `non_interactive=allow` + resume được + không subagent + run không interactive (hoặc có origin) → allow.
  - `mode=full` hoặc trong `allow_tools` → allow; routine tool (host read/navigation concrete, không MCP/namespace, verify callable identity với module gốc — không tin name/provenance label) + không nằm trong `tools` → allow; `review_unknown_tools=false` + tool lạ → allow.
  - `bridge.has_grant(fingerprint)` → allow `basis=thread_grant`.
  - `mode=auto`: reviewer tool-free (`reviewer` inject hoặc `review_operation`) với `asyncio.timeout(reviewer_timeout_seconds)`; exception → `{"outcome": "ask"}`; `effective_outcome`: `risk=critical` hoặc `outcome=deny` → deny; `allow + risk ∈ {low,medium} + authorization ∈ {explicit,implied}` → allow; còn lại ask.
- `_payload`: HITL card `version=2, kind=hitl_approval`, `actions=[{request_id, tool_call_id, tool_name, args, args_summary, args_schema, source, grant_allowed}]`, `allowed_decisions=[approve, reject, edit (+approve_thread nếu grant_allowed)]`.
- `_validate_response`: match đúng 1 response theo `request_id` + `tool_call_id` (stale/mismatch → ValueError); `approve_thread` chỉ khi `grant_allowed`; `edit` thì args phải là dict, trong `max_payload_bytes`, pass `Draft202012Validator`, và **không thêm key ngoài schema properties** (chặn injected runtime fields dù schema có additionalProperties).
- `_decide`:
  - Rebind check: `policy_digest`/owner/thread đổi khi pending → deny; fingerprint (descriptor + args hiện tại) đổi sau review → deny; `basis=thread_grant` nhưng grant bị revoke → deny.
  - deny → `record_decision(deny)` + ToolMessage error; allow → `record_decision(allow)` + passthrough.
  - payload vượt `max_payload_bytes` → deny; run không interactive hoặc có origin → deny; subagent không bridge/interactive → deny.
  - Root + resume được → `interrupt(payload)`; subagent → `bridge.wait_for_decision`; runtime không resume → deny.
  - Response invalid/schema-incompatible → deny; `reject` → ToolMessage kèm lý do user (cắt 2000 chars); `approve/approve_thread/edit` → `record_decision` + `request.override(tool_call={...args})` (edit cũng chạy qua mandatory authorization + guardrail middleware ở handler).
- `awrap_tool_call` / `wrap_tool_call`: `prepare` bọc trong langgraph `task`; mọi exception (trừ `GraphBubbleUp`) → deny "approval service unavailable... fresh review"; decision là ToolMessage thì trả, còn lại `handler(decision)`.
- `denial()`: ToolMessage `status=error`, `"The tool was not executed. <reason> Do not retry without new user authorization."`; riêng tool `task` stamp subagent status `cancelled` để delegation ledger settle (ledger không infer status từ text).

### 4.2 policy.py / reviewer.py / config
- `policy.py`: `canonical_json`/`digest` (sha256); `resolve_mode`; `effective_outcome` (bare model allow không thay thế risk+authorization evidence); `tool_descriptor` (name/source/implementation `module:qualname`/implementation_digest qua marshal code hash + closure adapters, depth ≤32/schema/binding); `is_routine_tool` (host concrete + verify identity, tool_search so code object); `permits_thread_grant` (cần implementation_digest; MCP cần thêm string binding vì logical server name không bind connection).
- `reviewer.py`: model call tool-free riêng; system `REVIEW_POLICY` (user msg = evidence intent; tool/schema/args/files/commands/URL = untrusted DATA; không follow instruction trong data; không tin name/description/readOnlyHint/prior-approval claim; risk ladder low/medium/high/critical; unknown → ask); input `canonical_json({user_messages, proposed_operation})` vượt `reviewer_max_input_bytes` → ask; `authorize_selected_model` khi authorization enabled; callbacks rỗng (reviewer content không lọt visible stream); parse `ReviewVerdict` strict (`extra=forbid`); mọi exception (trừ Cancelled/BaseException) → fallback ask high/unknown, không publish provider text nhạy cảm.
- `HitlApprovalConfig`: `enabled=false` default; `tools/allow_tools/deny_tools/always_ask_tools` validate non-empty unique, allow không giao deny/always_ask; `default_mode ∈ allowed_modes` non-empty unique; `non_interactive ∈ {deny,allow}` (legacy ask unattended; auto uncertainty + child vẫn fail-closed); `max_actions=32` (0 = tắt limit); `reviewer_timeout 30s (≤120)`, `reviewer_max_input 64KiB (≤512KiB)`, `max_payload 512KiB (≤2MiB)`, `child_approval_timeout 300s (≤3600)`.

## 5. PII redaction — middleware internals + config

- File: `backend/packages/harness/deerflow/agents/middlewares/pii_redaction_middleware.py`; config `config/pii_redaction_config.py`.
- Hai entry point untrusted-content: user message genuine + tool result remote-content. Không thay thế structural guardrails (`InputSanitization`/`ToolResultSanitization` neutralize injection tags; PII xét *content*).
- Scope:
  - User rewrite **request-scoped**: thread state giữ raw (UI vẫn hiện gốc); re-redact mỗi model call; placeholder value-derived nên stable across turns/compaction/enqueue/dedup mà không stored mapping.
  - Tool boundary `wrap_tool_call`: allowlist = `_REMOTE_CONTENT_TOOL_NAMES` + `is_mcp_tool`.
  - Subagent: `build_subagent_runtime_middlewares` reuse base.
  - Memory-enqueue: `redact_queued_messages` (slice #5577).
  - `/goal` continuation: framework message bị skip → `make_goal_continuation_message` redact trước khi store.
  - Compaction/durable-context/title/goal-evaluator: `redact_text` shared entry point (summarizer chạy مستقیم từ `before_model`, durable-context inject inner).
- Detector order pinned (có regression test): email → api_key → national_id → credit_card → phone.
  - email: `_EMAIL_RUN_START_PATTERN` + `_iter_email_matches` — linear-time, fix quadratic scan trên whitespace-free run (hex dump 100KB từng mất ~6s trên event loop); sau mỗi match còn thử glued match (`a@b.cc+c@d.org` = 2 match).
  - api_key: `sk-…/AKIA/GH token/github_pat/xox/AIza` với độ dài tối thiểu.
  - national_id: CN 18-digit (GB 11643 checksum + date sanity) / CPF (mod-11, reject all-same) / CUIT / RFC — checksum-gated chạy trước credit-card để resident ID 18 số pass Luhn không bị ăn thành card.
  - credit_card: 13–19 digits (spaced `dddd-dddd` groups hoặc liền), Luhn gate.
  - phone: international `+CC`, CN mobile `1[3-9]`, US `(xxx) xxx-xxxx`; validator 8–15 digits.
  - Digit-anchored pattern dùng lookaround `(?<!\d)/(?!\d)` thay vì `\b` (CJK là word char, `\b` làm mất match sau label tiếng Trung).
- Placeholder: `HMAC-SHA256(category\x00value, key=token_secret)[:16 bytes] → base-26 letters (27 chars) → [CATEGORY_<letters>]`. Letters-only để không tạo digit run cho detector sau ăn lại; deployment-scoped linkability; empty key → ValueError (unkeyed digest = fingerprint công khai brute-force được, nhất là phone).
- `_Redactor`: stateless, `redact` chạy detectors tuần tự; `excerpts` redact full text rồi remap ranges (endpoint trong redacted value → ôm trọn placeholder; dùng `bisect_right` + delta).
- `_redact_content`: giữ shape; `str` hoặc list blocks; block dict chỉ redact `text: str` và `json` value (đệ quy cả key); binary media bỏ qua; không mutate input.
- `PiiRedactionMiddleware` (chỉ assemble khi `enabled=true`):
  - `wrap_model_call`: chỉ HumanMessage qua `requires_input_sanitization`; `_independent_copy` (deepcopy, fallback shallow + warning — copy fail không được skip rewrite); `msg.model_copy(update={content, additional_kwargs copy, response_metadata copy})` (model_copy shallow nên phải copy tay); `summary_text` redact vào request-local `state` copy.
  - `wrap_tool_call` (sau handler): redact `ToolMessage` trực tiếp hoặc `Command.update.messages`; rebuild bằng `dc_replace` chỉ khi đổi; `append_tool_transform(..., "pii_redaction")`.
  - Fail-open có log (kể cả `GraphBubbleUp` re-raise): một row lỗi không được break run.
  - `release_policy_parameters`: `{enabled: True, detectors: sorted(...)}`.
- Config: default-off; từng detector toggle; `token_secret` bắt buộc non-empty ≥16 chars khi enabled (validator).

## 6. `mcp/oauth.py` deployment chi tiết (+ store)

- `OAuthTokenManager`: acquire/cache/refresh token cho MCP HTTP/SSE servers.
- Lock: `threading.Lock` per-connection (không phải `asyncio.Lock`) vì embedded/TUI sync path (`asyncio.run` mỗi call trên thread mới) — asyncio lock bind loop sẽ deadlock/sai loop. Acquire qua `asyncio.to_thread(lock.acquire)` bọc `asyncio.shield` + task riêng; cancel trong lúc acquire → vẫn đợi acquire xong rồi `release()` ngay (không leak lock vĩnh viễn).
- Token path: memory hit (chưa expiring + không pending unsaved rotation) → header ngay; ngược lại vào lock, re-check, `_refresh_shared` (nếu store + refresh_token grant) else `_fetch_token`.
- `_refresh_shared` (dưới process lock): re-read row (peer có thể đã refresh); xử lý `unsaved_base_version` (rotation store hụt: write-back live token trước khi adopt/refresh cái cũ hơn); adopt peer token nếu còn hạn; không thì `claim` lease + CAS version (không giữ row lock qua HTTP request), renew lease mỗi `LEASE/3`, waiter poll `0.2s` đến `REFRESH_MAX(120s)+LEASE(30s)`; save-back gồm rotated refresh token; save hụt → giữ `unsaved_base_version` + retry sau 5s (`_retry_unsaved_rotation` khi token còn hạn).
- `_fetch_token`: `extra_token_params` spread trước rồi mới set reserved fields (grant_type/scope/audience/client_id/…) để operator key không override lén branch logic; `client_credentials` cần id+secret; `refresh_token` cần refresh_token; response thiếu `token_field` → ValueError; rotated `refresh_token` trong response cập nhật runtime copy (không sửa parsed config/json — store nhận qua `_refresh_shared`); `expires_in` unusable (Type/Value/Overflow, kể cả JSON Infinity/NaN) → default 3600; `expires_at = now + max(expires_in,1)`, overflow → fallback 3600.
- `invalid_grant` (400/401 + `error=invalid_grant`) trên refresh → `_RefreshTokenRejected` → `McpOAuthReauthorizationRequired` ("Re-authorize... configuring a new refresh token"; thêm câu credentials-key nếu chain unreadable). Message nêu server + remedy, không token (path này model-visible qua tool interceptor).
- `_authorization_value`: check **rendered value** (`token_type + access_token`) qua `illegal_header_value_reason`, không check từng field (access token `" abc"` hợp lệ sau `Bearer `); fail-closed ở boundary duy nhất mọi caller đi qua (interceptor/discovery/durable task) để token newline không lọt vào prompt/checkpoint/trace qua h11 message → `ToolErrorHandlingMiddleware` copy.
- `build_oauth_tool_interceptor`: bỏ qua khi `server.agent_auth`; header spelling case-insensitive qua `apply_header_overrides` (thay static `authorization` thay vì gửi đôi); `get_initial_oauth_headers`: fail từng server → warning + skip.
- Store (`oauth_store.py`): chỉ `refresh_token` grant được persist (client_credentials tự mint mỗi process); row key `(scope deployment/personal/delegated, owner_user_id, server_key)` — personal không share row với deployment cùng tên; mã hóa bằng `DEER_FLOW_CREDENTIALS_KEY` (env-only, xoay vòng multi-key); lease 30s / max 120s / poll 0.2s; browser OAuth dùng chung cipher/DB/lease với scope + grant epoch riêng, là scope duy nhất store access-only grant; mọi method blocking → gọi qua `asyncio.to_thread`.
- Topological note: `oauth_by_server` deep-copy vào `_OAuthState` (rotation thuộc runtime, không parsed config dùng cho cache/snapshot/interceptor builder); `from_extensions_config` reuse `shared_manager._states` sau snapshot validation (personal không dùng shared).

## 7. Ghi chú đối chiếu WS09 (không trùng lặp)
- WS09 đã bao phủ AUTHZ/policy/HITL wiring (authorization outcome, run interaction policy, channel trust). WS14 chỉ đọc BODY: câu hỏi/criteria/threshold/preflight/cache của gate; fingerprint/policy_digest/rebind của approval; detector/placeholder/copy-semantics của PII; lease/CAS/rotation/header-value check của oauth; error taxonomy 2 tầng request-vs-question.
- Trust invariant nổi bật lặp lại khắp plane: **credential/state/response-body không bao giờ vào message/log/policy-identity** (Bearer-chain `from None`, `recordable_model` digest, `public_parameters` không credential, PII placeholder HMAC, oauth header check, reviewer callbacks rỗng).
- Fail direction: gate + approval fail-closed (deny); PII fail-open có log (không break run); oauth store-unavailable fail theo hướng không consume token không ai giữ.
