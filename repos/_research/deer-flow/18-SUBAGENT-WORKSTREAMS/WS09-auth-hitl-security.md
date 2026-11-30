# WS09 — Auth / HITL / Security (vét 4 mảng còn thiếu)

- Snapshot: `5f513a64ace8da64278fc3f6592024cfce7f9608` (main), xác nhận `git rev-parse HEAD` tại `C:\Miro\repos\deer-flow`.
- Phạm vi: CHỈ 4 mảng dưới đây. WS04 đã làm sandbox execution (provider/acquire/lifecycle) — ở đây chỉ nói mặt AUTHZ/policy của guardrails + HITL approval + tool-approval middleware, không lặp execution.
- Nguyên tắc: source-first; mọi kết luận có file + symbol + lines (line numbers theo snapshot trên).

---

## 1. Credential store / token handling — DF-CAP: CÓ (IMPLEMENTED)

### 1.1. Deployment credentials key (Fernet, env-only, rotation)

- `backend/packages/harness/deerflow/config/credentials_key.py`
  - `CREDENTIALS_KEY_ENV_VAR = "DEER_FLOW_CREDENTIALS_KEY"` (L39), key file `.credentials_key` (L40), ciphertext `fernet:v2:` + legacy `fernet:v1:` (L41–42).
  - `parse_credentials_keys` (L58–70): split comma, validate urlsafe-base64 32 bytes qua `Fernet(key)`; blank entries bị bỏ.
  - `CredentialsCipher` (L83–93): `MultiFernet` — key đầu encrypt, mọi key decrypt; `rotate_text` (L114–116) re-encrypt dưới primary key.
  - `load_credentials_cipher` (L119–145): env-only; nếu unset thì generate file `{base_dir}/.credentials_key` mode 0600 qua `read_or_create_secret_file`, log nhắc backup (L144). Losing key → values coi như missing (docstring L16–17).
  - `get_credentials_cipher` (L152–158): process-wide singleton + lock; `reset_credentials_cipher` (L161–165) cho test/rotation-restart.
- Trust boundary thực thi tại Gateway startup — `backend/app/gateway/deps.py`:
  - `credentials_key_consumers(config)` (L320–345): liệt kê features đang bật mà store credentials — `channel_connections.enabled`, `mcpServers.{name}.user_oauth.enabled`, `mcpServers.{name}.oauth.enabled` (grant `refresh_token`). Personal MCP OAuth lưu runtime nên load key lazily tại first-use (comment L326–328).
  - `_enforce_credentials_key(config)` (L348–379): env key sai → `SystemExit`; multi-instance declaration + có consumers mà thiếu env key → `SystemExit` (L374–379). Deploy không lưu credential vẫn boot không cần key.
- `.env.example` L145–149: document `DEER_FLOW_CREDENTIALS_KEY`, cách generate, cảnh báo backup.
- Trạng thái giải mã lỗi: `CredentialsDecryptError(InvalidToken)` (L54–55); callers coi value như missing (config guide: "A value that cannot be decrypted is missing data", `backend/packages/harness/deerflow/config/AGENTS.md`).

Evidence: `tests/test_compose_contracts.py` (gateway receives credentials key — theo `.test_durations` L6705+).

### 1.2. Các credential stores cụ thể

| Store | File | Cơ chế |
|---|---|---|
| Channel credentials (IM) | `backend/packages/harness/deerflow/persistence/channel_connections/sql.py` — `ChannelCredentialCipher(CredentialsCipher)` (L38) | Fernet per-row, reuse `CredentialsCipher` |
| MCP OAuth refresh tokens | `backend/packages/harness/deerflow/mcp/oauth_store.py` — `McpOAuthTokenStore` (L161+), refresh lease `REFRESH_LEASE_SECONDS = 30.0` (L43), renew (L392–393) | Chỉ giữ refresh tokens, encrypted, keyed by (scope, owner, server) |
| MCP OAuth SQL repo | `backend/packages/harness/deerflow/persistence/mcp_oauth_tokens.py` — `SqlMcpOAuthTokenRepository`; migration `0058_mcp_browser_oauth.py`, `0047_mcp_oauth_tokens.py` | sqlite/postgres; memory backend → tokens ở process |
| Managed shared models catalog | `deerflow/config/managed_models.py` (`merge_managed_models` L256) + `managed_model_providers.py` | Encrypted catalog + key dưới `runtime_home()/managed-models`; missing key → fail closed; response chỉ `has_api_key`, không trả credential (theo models AGENTS.md) |
| Admin bootstrap credential | `backend/app/gateway/auth/credential_file.py` — `write_initial_credentials` (L21–48) | Atomic `os.open` mode `0600`, trả path để log **path** thay vì password (chống `py/clear-text-logging`) |
| IM credential staging cleanup | `backend/app/channels/credential_staging.py` — `cleanup_stale_credential_staging` (L27–56) | Xóa file staging `.target.deerflow-*.tmp` > 24h, chỉ regular files, không follow symlink |
| CLI credential auto-load (models) | `backend/packages/harness/deerflow/models/credential_loader.py` — `ClaudeCodeCredential` (L48), `CodexCliCredential` (L64), fd-secret cache process-lifetime (L38–39), beta header `oauth-2025-04-20,claude-code-20250219` (L27) | Đọc per model instance → login mới áp dụng ở run kế tiếp |

### 1.3. Redaction (không để secret lọt vào log/context/checkpoint)

- `backend/packages/harness/deerflow/community/provider_credentials.py`:
  - `resolve_api_key` (L100), `redact_secret` (L117, marker `[REDACTED]` L30), `reject_url_userinfo` (L130, error `URL_USERINFO_ERROR` L31) — single owner cho mọi retrieval providers (docstring L1–8).
  - `is_template_placeholder` (L91–97) + `ENV_TEMPLATE_PLACEHOLDERS` (L38–88): định nghĩa duy nhất giá trị `.env.example`.
- `backend/packages/harness/deerflow/runtime/secret_context.py`:
  - `redact_config_secrets` (L220–260+): strip secret keys khỏi `body.config` trước khi persist vào `runs.kwargs_json` và echo qua run API; drop `deerflow_trace_id` và `client` hints (server-owned, request-scoped).
- `backend/packages/harness/deerflow/sandbox/tools.py`:
  - `mask_secret_values` (L2565–2582): redact injected env secrets khỏi bash output trước khi vào context; longest-first; bỏ qua values < `_MIN_MASK_LENGTH = 8` (L2562) để không shred output.
  - `mask_local_paths_in_output` (L890): dịch host paths → virtual paths tại sandbox boundary.
- PII redaction middleware: `pii_redaction: PiiRedactionConfig` trong `config/app_config.py` (L347); config `config/pii_redaction_config.py` — `PiiRedactionConfig` (L10), `enabled=true` bắt buộc `token_secret` non-empty (L59–71, HMAC deployment-scoped).
- MCP config secrets masking: `tests/test_mcp_config_secrets.py` — `mask_*_oauth_secrets`, `merge_*_preserves_omitted_extras`, reject masked-value writes (theo `.test_durations` L17531+). UI catalog responses chỉ trả projection, không trả raw config (routers AGENTS.md: "Catalog responses are projections").
- Trust boundary liên quan: Bearer token invalid → 401, không fallback session cookie; PAT chỉ allowlisted routes; proxy Host dùng direct header (gateway AGENTS.md).

**DF-CAP 1: IMPLEMENTED** — Fernet env-only key + rotation + multi-instance gate; per-store ciphers; refresh-token-only OAuth store; redaction đa tầng (provider key, run config, bash output, PII).

### 1.4. Reusability (Miro)

Tái dùng được: `CredentialsCipher` + `parse/load/get` (env-only key, rotation, singleton) làm mẫu cho Miro credential-at-rest; `credentials_key_consumers` + `_enforce_credentials_key` làm mẫu fail-fast gate; `redact_config_secrets` làm mẫu strip-before-persist; `mask_secret_values` (min-length + longest-first) cho sandbox output.

---

## 2. MCP OAuth — DF-CAP: CÓ (IMPLEMENTED, 2 documented flows + grant/user-scoped/personal mechanisms — F-AUD-05)

### 2.1. Flow A — Browser-owned user OAuth (per-user, delegated grant)

Dành cho HTTP/SSE MCP servers có `user_oauth` — user tự authorize qua browser.

- Router: `backend/app/gateway/routers/mcp_user_oauth.py` (prefix `/api/mcp/user-oauth`, L22):
  - `GET ""` → `list_connections` (L70–92): `connection_state` per (server, owner) + rows `removed` cho delegated servers đã lưu; `Cache-Control: no-store` (L91).
  - `POST /{server_key}/connect` → `connect` (L95–110): `_owner` từ session (`require_session_source` + `get_current_user_from_request`, L37–40); `begin_connection(...)` trả `authorization_url`; set cookie `df_mcp_<state>` = browser binding, `max_age=300`, `httponly`, `samesite=lax`, `secure` theo request (L109).
  - `GET /callback` → `callback` (L113+): validate `state` regex `[A-Za-z0-9_-]{43}` (L23), đối chiếu cookie binding, redirect về `/workspace/capabilities?...mcp_oauth={status}...` (L24).
  - Trust: bind attempt với login session qua `sha256(session:nonce)` trong `_browser_binding` (L43–46).
- Core: `backend/packages/harness/deerflow/mcp/browser_oauth.py`:
  - `begin_connection(name, server, owner, browser_binding, state)` (L138–179): probe `POST initialize` (protocolVersion `2025-11-25`) chỉ đọc challenge headers, không consume SSE stream (L143–152); discover `ProtectedResourceMetadata` + `OAuthMetadata` (L153–158); yêu cầu PKCE S256 + `response_type=code` (L159–160); kiểm tra `token_endpoint_auth_methods_supported` (`client_secret_basic` vs `none`, L161–163); `_trusted_endpoint` pin origin (L58–63, L164–165); DNS screening `resolve_public_addresses` trừ khi `allow_private_addresses` (L167); **scope challenge không được vượt operator-approved scope** (L170–171); `scope = required_scope or oauth.scope or scopes_supported` (L172); lưu `DelegatedOAuthContext(issuer, resource, token_url, scope)` (L173) + PKCE verifier + binding qua `begin_delegated` (L177–178); trả authorize URL với `response_type=code, client_id, redirect_uri, resource, code_challenge S256, state` (L174–179).
  - `finish_connection(attempt, server, code)` (L205–212): fingerprint check (L206) + re-check config hiện tại (L209–211); `_exchange` grant `authorization_code` (L208); `complete_delegated` lưu token (L212).
  - `_exchange` (L182–202): `grant_type` + `resource`; `client_secret_basic` (BasicAuth quote_plus) hoặc public client (L185–189); `follow_redirects=False, trust_env=False`, timeout 5s/10s (L190–191); size cap `_MAX_RESPONSE` (L118); `invalid_grant` → `_InvalidGrant` (L192–193); validate bearer token charset + `illegal_header_value_reason` (L197–198); `expires_in` vắng mặt → bounded local lifetime (default 3600s, cap 1 năm, L199–202).
  - `connection_state` (L215–226): `connected | disconnected | reconnect_required | unavailable`; hết hạn mà không có refresh → `reconnect_required` (L224–225).
  - `get_call_token/_call_token` (L229–274): lấy authority tại dispatch, không replay side-effect; lease refresh `REFRESH_LEASE_SECONDS + 12` deadline (L243); `rejected_token` compare via `secrets.compare_digest` (L249); hết hạn không refresh → `mark_delegated_reconnect` (L253–255); refresh giữ `refresh_token` cũ nếu provider không rotate (L273), flag `rotated` (L274).
- Store: `mcp/oauth_store.py` — `McpOAuthTokenKey` (L59), `DelegatedOAuthContext` (L97), `DelegatedOAuthAttempt` (L105), `DelegatedOAuthToken` (L114), `DelegatedOAuthGrant` (L121), `McpOAuthTokenStore` (L161), `REFRESH_LEASE_SECONDS = 30.0` (L43), `get/set_mcp_oauth_token_store` (L412–419).
- Gateway wiring: `app/gateway/app.py` L780–783 (`mcp_oauth_token_persistence`), L1401 (`mcp_user_oauth.router`); `app/gateway/mcp_oauth_tokens.py` — `build_mcp_oauth_token_store` (L14–29, chỉ sqlite/postgres, sync engine; credentials key load tại first refresh), context manager `mcp_oauth_token_persistence` (L32–45, enter trước / exit sau LangGraph runtime để refresh trong drain vẫn tới DB), `forget_unconfigured_mcp_oauth_tokens` (L48–63, best-effort xóa token của servers đã gỡ).
- Migration: `persistence/migrations/0047_mcp_oauth_tokens.py`, `0058_mcp_browser_oauth.py` (+ tests `test_migration_0047_*`).

### 2.2. Flow B — Deployment/agent OAuth `client_credentials` (service account)

- Config: `backend/packages/harness/deerflow/config/mcp_agent_auth_config.py` — `McpAgentCredentialBinding` (L21–57): `grants: config|runtime` (L29); validator `_client_credentials` (L47–57): **chỉ `grant_type == "client_credentials"`** (L53–54); `grants: config` bắt buộc `definition_digests` (L49–50); `grants: runtime` lấy owners/digests từ admin API, chưa có grant thì admit nobody (L51–52 + comment L27–28); enabled binding bắt buộc OAuth enabled + client_id + client_secret (L55–56). `McpAgentGrant` (L60), `McpAgentGrantSubject` (L79–92: grant chỉ hiệu lực khi agent/server/destination/OAuth-client-digest còn khớp — rotate secret cùng account giữ grant), `StoredMcpAgentGrant` (L95).
- Enforcement: `mcp/agent_auth.py` — `AgentCredentialReference` (L34), `AgentMcpAuthority` (L48), `capture_agent_authority` (L135), `runtime_grant_in_force`/`binding_grant` (L77/L93: recheck live policy mỗi call), `build_agent_auth_interceptor` (L273). Theo mcp AGENTS.md: agent grants là live policy — recheck operator binding + stored grant mỗi protected call; unreadable grant store → deny.
- `deerflow.mcp.oauth` (`oauth.py`): deployment OAuth (client_credentials/refresh_token) + interceptors (`interceptors.py`, `headers.py` qua `apply_header_overrides`, case-insensitive).
- Không fallback cross-user/deployment: missing credential → fail call, không rơi sang user khác (mcp AGENTS.md).

### 2.3. Scopes

- Browser flow: scope bị chặn trên bởi `oauth.scope` của operator (L170–171); fallback `scopes_supported` từ protected resource metadata (L172). Không có flow xin scope tùy ý từ client.
- Deployment flow: scope nằm trong `McpOAuthConfig` của server/binding (config-owned).

**DF-CAP 2: IMPLEMENTED** — 2 documented flows đầy đủ authorize/metadata/PKCE/callback/token/refresh/scope-bound + per-user store + admin-grant service accounts. (F-AUD-05: "2 flows" là 2 flows được document sâu — browser-delegated `browser_oauth.py:138-274` + deployment `oauth.py:101` — ngoài ra còn các mechanisms cùng auth surface: `agent_auth.py:69-116` grant-subject/fingerprint, `user_scoped_auth.py`, `personal_access.py`, `personal_network.py`; không claim chỉ có đúng 2 mechanisms.)

### 2.4. Reusability (Miro)

Mẫu `begin/finish_connection` + `DelegatedOAuthContext` + fingerprint/binding + reconnect-state machine tái dùng cho Miro MCP OAuth; mẫu `McpAgentCredentialBinding(grants: config|runtime)` + `GrantSubject` digest-pinned tái dùng cho service-account grants.

---

## 3. Sandbox isolation — mặt AUTHZ/policy — DF-CAP: CÓ (IMPLEMENTED, tách khỏi WS04)

> WS04 đã làm execution (provider/acquire/leases/mounts). Dưới đây chỉ mặt AUTHZ/policy: guardrails pre-tool-call + HITL approval + các gate liên quan.

### 3.1. GuardrailProvider contract (pre-tool-call authorization)

- `guardrails/provider.py`:
  - `GuardrailRequest` (L10–36): `tool_name, tool_input, agent_id, thread_id, is_subagent, user_id, user_role, oauth_provider/id, run_id, tool_call_id` + authz fields `channel_user_id, is_internal, authz_attributes` (L28–30) + `tool_provenance, tool_identity` — identity của bound tool object cho infrastructure exemption, không serialize/không forward vào AuthzRequest (L31–36).
  - `GuardrailDecision` (L48–54): `allow + reasons[] + policy_id + metadata` (aligned OAP Decision); `GuardrailReason(code, message)` (L40–44).
  - `GuardrailProvider` Protocol (L58–73): `name, evaluate, aevaluate`; load qua class path `resolve_variable()` như models/tools/sandbox (L62–63).
- `guardrails/middleware.py` — `GuardrailMiddleware` (L25–38): deny → error `ToolMessage` để agent adapt; provider raise → `fail_closed=True` block mặc định / `False` allow + warning (L29–31). `_build_request` (L76+) trích runtime context → `GuardrailRequest` (gồm authz attributes + tool identity cho exemption). Deny được journal qua middleware; allow không persist (typesafe docstring L36–37). `release_policy_parameters` (L55–68) công bố policy identity cho assembly.
- `guardrails/builtin.py` — `AllowlistProvider` (L6–35): `allowed_tools=None` = allow all vs `[]` = allow nothing — truthiness test collapse sẽ fail open (L14–18 + typesafe L451–461 cùng rule). Deny codes `oap.tool_not_allowed` (L29–30).

### 3.2. TypeSafe (Jev `noul`) risk gate — AUTHZ policy focus

- `guardrails/typesafe.py` — `TypeSafeGuardrailProvider` (L122+), `name="typesafe"`, `policy_id="deerflow.guardrails.typesafe"`, version `1.1.0` (L135–137).
- Policy đáng chú ý (mặt authz, không phải execution):
  - `allowed_tools` = hard permission list (check trước probe scope, L303–310); `tools` = probe scope (L311–317). Thứ tự load-bearing (docstring L296–302).
  - Local preflight deny-không-network: strict JSON (`_strict_json_failure` L411–447: non-string keys/NaN/cycles), `max_state_chars` đếm **characters** của canonical JSON (L337), state digest `sha256[:16]` (L330) — không truncate-and-send, không verdict trên prefix (docstring L17–21).
  - Fail-closed: `TypeSafeGuardrailError` (L80–89) → middleware map thành `guardrails.fail_closed`, không downgrade thành allow (openai_decisions docstring L16–18).
  - `release_policy_parameters` (L218–239): công bố threshold/instructions-hash/criteria/tools — **không bao giờ gồm credential**; fingerprint share-request thuộc `TypeSafeClient.sharing_key` (L224–226).
  - Audit: denial message replay được threshold comparison (`p=... t=... model=... digest=... policy=...`, L367); `model` là response content → chỉ echo verbatim khi fit conservative shape, còn lại ghi digest (L40–42, L361–366).
- `guardrails/openai_decisions.py` — `OpenAIDecisionsGuardrailProvider` (L46+): kế thừa toàn bộ gate từ TypeSafe (không restate để khỏi drift, docstring L1–8); chỉ khác wire: `input` là text = canonical JSON đã digest (L67–68), `noul` → `predicate` question; refusal là answer, thiếu answer → `invalid_response` → deny (L14–18). Config cùng slot `guardrails.provider.{use,config}` (L20–28).

### 3.3. HITL tool approval (runtime human review) + ToolApprovalMiddleware

- Config: `config/hitl_approval_config.py` — `HitlApprovalConfig` (L8+): `enabled=false` default (L11–14); `tools[]` review list (L15–18); `non_interactive: deny|allow = deny` (L19–22, unattended/Auto/child vẫn fail closed); `max_actions=32` (L23–27); `default_mode=ask, allowed_modes=[ask, auto]` (L28–29); `review_unknown_tools=true` — review unknown/extension/MCP tools, bỏ qua remote read-only hints (L30); `allow/deny/always_ask_tools` (L31–33, validator chống conflict L46–47); `reviewer_model/timeout/max_input_bytes/max_payload_bytes/child_approval_timeout_seconds` (L34–38).
- Wiring: `agents/lead_agent/agent.py` — `_insert_hitl_approval_middleware` (L839–859): skip khi `enabled is not True` (L841); warn tool names không tồn tại (L846–848); insert `ToolApprovalMiddleware(hitl_config, ...)` (L859); gọi tại L1303 (`supports_resume=False`) và L1470 (resume escape `_hitl_disabled_resume_escape`).
- Gateway: `app/gateway/app.py` L698–700 — warn khi `hitl_approval.enabled is not True`: tool calls có thể chạy không qua human review + link docs.
- Checkpoint/interrupt: `app/gateway/checkpoint_lineage.py` — `is_hitl_approval_payload` (L31–34, `kind == "hitl_approval"`), `hitl_approval_payloads` (L36–38). Worker: `runtime/runs/worker.py` L1530 (`hitl_approval.enabled=True` cho path yêu cầu), `_hitl_action_calls` (L3513), `_pending_hitl_resume_actions` (L3523), `_is_all_reject_hitl_resume` (L3570). Tests: `tests/test_hitl_approval_api.py` (pause→approve executes, reject→reason, checkpoint survives restart, owner/run fencing…).
- Tương tác với guardrails (không trùng, mà là 2 lớp): guardrails = pre-tool-call authorization tự động (policy); HITL = human pause/resume tại runtime. `backend/AGENTS.md` L64–66: tool approvals cần addressable calls (strip missing/empty/duplicate IDs trước pause).

### 3.4. Các gate AUTHZ khác chạm sandbox/tools

- `sandbox:execute` gate trước mọi sandbox-backed tool call, trước cả reuse persisted sandbox ID (sandbox AGENTS.md). Network approval cần human; non-interactive runs (scheduled/webhook/autonomous/subagent) auto-deny, không show approval card không ai trả lời.
- `build_sandbox_env()` scrub inherited credential vars; secrets thêm sau scrub; mọi subprocess launch đi qua nó.
- Authorization adapter exemption dựa trên tool object identity (provider.py L31–36 + middleware `_build_request`), same-named foreign tool không kế thừa.

**DF-CAP 3: IMPLEMENTED (mặt AUTHZ/policy)** — GuardrailProvider contract + middleware fail-closed + TypeSafe/OpenAI-Decisions risk gates + Allowlist + HITL approval config/middleware/checkpointing + `sandbox:execute`/network gates. Execution plane thuộc WS04, không đánh giá lại ở đây.

### 3.5. Reusability (Miro)

Tái dùng: `GuardrailProvider` Protocol + `GuardrailRequest/Decision` (OAP-aligned) cho Miro tool-call authz; rule `None vs []` fail-open guard; `release_policy_parameters` (policy identity không credential); HITL `HitlApprovalConfig` schema (modes/non-interactive/unknown-tools) cho human-in-the-loop của Miro.

---

## 4. TUI implications cho auth/security — DF-CAP: PARTIAL (embedded, không có auth riêng)

TUI = shell trên embedded `DeerFlowClient`, không đổi agent behavior (`tui/AGENTS.md`).

### 4.1. Những gì TUI làm (16 files trong `tui/`)

- `tui/cli.py` — `plan_launch` (L119–204, pure, fully unit-tested): quyết định `tui|print|json|headless-help` từ argv/TTY/env; không auth, không credential handling. `_make_session` (L270–276): headless one-shots `open_session(persistence=False)` — không dựng background loop/engine/pool.
- `tui/session.py` — `open_session(persistence=True)` (L84–103): embedded session với persistent checkpointer + `ThreadMetaWriter` (background `_LoopThread`). `resolve_ref` (L37–54): match thread theo id rồi exact title; fallback literal ref phải qua `validate_thread_id` (L56–64) — cùng canonical thread-ID contract với Gateway (đúng trust rule "Thread IDs become paths").
- `tui/persistence.py` — `ThreadMetaWriter` (L56–97) ghi `threads_meta` rows **owned by `DEFAULT_USER_ID`** (`runtime/user_context.py` L123: `DEFAULT_USER_ID = "default"`) vào cùng DB Gateway đọc — để terminal threads hiện trong Web UI (docstring L1–16). Best-effort: memory backend → no-op writer (L99–119). Mọi lỗi swallow (L76–78, L93–95).
- `tui/app.py` L758: threads_meta write cho local default user; token usage chỉ là display (`render.py` L107 `total_tokens`, `command_registry.py` L54 `usage` command, `view_state.py` L250 streaming note) — không liên quan auth tokens.
- Không có login/session-cookie/CSRF/PAT/authz trong TUI: `grep auth|token|password|credential` trong `tui/` chỉ ra token-usage display + `DEFAULT_USER_ID` (9 matches, không có auth flow nào).

### 4.2. Khác biệt auth/security TUI vs Web

| Mặt | Web (Gateway) | TUI (embedded) |
|---|---|---|
| Identity | Session cookie / Bearer / PAT + `get_current_user_from_request`; owner-scoped queries, fail closed | Không auth; mọi thread ghi dưới `DEFAULT_USER_ID="default"` (single local user) |
| MCP user OAuth | Browser flow qua `/api/mcp/user-oauth/*` gắn owner = session user | Không có; TUI dùng deployment/personal config đã lưu, không khởi authorize flow |
| HITL approval | Interactive approval cards qua run interrupts/resume API | TUI interactive chạy embedded — approval middleware vẫn theo `app_config.hitl_approval`; headless `--print/--json` là non-interactive → `non_interactive: deny` fail closed (cần verify runtime, xem limitations) |
| Persistence | Gateway owns thread lifecycle | TUI tự ghi `threads_meta` best-effort; không xóa thread data dir (chỉ Gateway xóa — harness AGENTS.md) |
| Secret handling | Redaction + credentials key + audit | Dùng chung harness (`mask_secret_values`, `redact_config_secrets`); không có TUI-specific secret path |

### 4.3. Kết luận TUI

**DF-CAP 4: PARTIAL/DOC — TUI không có auth/security riêng.** Nó là embedded client chạy local, single default user, reuse toàn bộ harness policy (guardrails/HITL config/PII redaction/secret masking). Implications duy nhất: (a) mọi TUI thread thuộc `default` user — multi-user isolation là trách nhiệm Gateway/Web, TUI không enforce; (b) headless modes là non-interactive context (fail-closed approvals, no network-approval card); (c) persistence writer best-effort, no-op trên memory DB.

### 4.4. Reusability (Miro)

Mô hình "embedded client + default local user + best-effort shared persistence writer + `persistence=False` cho headless" tái dùng cho Miro CLI/local companion: không dựng auth riêng khi chạy local single-user, nhưng phải document rõ trust boundary (local = trusted operator).

---

## Coverage note (trung thực)

- Đã tìm thấy implementation đầy đủ cho cả 4 mảng: credential store + OAuth 2 flows + guardrails/HITL AUTHZ + TUI session/persistence. Không có mảng nào UNKNOWN.
- Chưa đọc sâu (ghi rõ, không claim): `ToolApprovalMiddleware` implementation chi tiết (chỉ đọc wiring + config + tests); `oauth.py` deployment flow chi tiết (đọc agent_auth + browser_oauth + config, đủ phân biệt 2 flows); `pii_redaction_middleware` internals (đọc config + call sites); MCP config-secrets mask/merge implementation (đọc test names + router rule, đủ kết luận behavior).
- Line numbers theo snapshot `5f513a6`; file duy nhất ngoài scope đọc là `.env.example` + docs/CHANGELOG để lấy document cross-check (không dùng làm evidence chính).
- Không sửa code, không side-effect; chỉ đọc + grep.
