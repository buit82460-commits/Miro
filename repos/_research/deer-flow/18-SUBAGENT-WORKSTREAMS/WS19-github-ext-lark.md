# WS19 — github-app integration, extension examples/packaging còn lại, lark/IM tracing sâu, browser_capability / share_fork / skill_export

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (không đổi revision, không sửa code, read-only).
- Phạm vi: github-app integration; extension examples/packaging còn lại; adapters chưa đọc body — `buzz_nostr`, `feishu_card_interaction`, `wechat_qr_login`, `notification_groups`; các router mảng `console` / `coordination` / `features` / `integrations` / `suggestions`; `browser_capability`, `share_fork`, `skill_export`.

## 1. GitHub App integration (đầy đủ chuỗi webhook → agent)

| File | Vai trò |
|---|---|
| `backend/app/gateway/routers/github_webhooks.py` | Route `POST /api/webhooks/github`; fail-closed khi thiếu `GITHUB_WEBHOOK_SECRET` (404 trừ khi opt-in `DEER_FLOW_ALLOW_UNVERIFIED_GITHUB_WEBHOOKS=1`); verify HMAC-SHA256 `X-Hub-Signature-256` (constant-time); unknown event → 200 no-retry; fan-out lỗi transient → 503 để GitHub ghi failed (redelivery thủ công/REST, không auto-retry bất kể status). |
| `backend/app/gateway/github/dispatcher.py` (`fanout_event`) | Webhook → N `InboundMessage` (1/agent binding): resolve registry → self-event gate → trigger filter → redundant-review-comment gate → build prompt + thread_id deterministic → `bus.publish_inbound`. |
| `backend/app/gateway/github/triggers.py` | Pure function `event_should_fire`: opt-in theo event; `actions` whitelist; authorize fail-closed (`allow_authors` / `allow_author_associations`, sender↔author khớp login); `require_mention` với match boundary-aware (`_mentions` regex, case-insensitive). Default: `issue_comment`/`pull_request_review_comment` require_mention; `pull_request` actions=[opened]. |
| `backend/app/gateway/github/identity.py` | `resolve_thread_id(repo, number, agent)` = UUID5(namespace cố định); `extract_target` lấy `(repo, number)`. Mỗi agent/PR một thread riêng (tránh silent-drop multitask + lẫn history). |
| `backend/app/gateway/github/registry.py` | Index `(repo, event)` từ agent store (file/db), cache theo signature/mtime; pre-resolve trigger đã merge default. |
| `backend/app/gateway/github/prompts.py` | Template prompt mô tả (không mệnh lệnh), truncate 4000 chars, embed comment body verbatim, không dump raw payload. |
| `backend/app/gateway/github/run_policy.py` | `fire_and_forget=True`, `recursion_limit=250`, `is_interactive=False`, `requires_bound_identity=False`, `buffer_followups_on_busy=True` (log-only-send). |
| `backend/app/gateway/github/app_auth.py` | App JWT (RS256, TTL 9', iat-60s skew, key cache theo PEM) → installation token (TTL 60', refresh leeway 5', per-installation asyncio.Lock + double-checked cache). Env: `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY[_PATH]`. |
| `backend/app/channels/github.py` | `GitHubChannel`: webhook-driven, start/stop chỉ subscribe outbound; `send` log-only (agents tự post bằng `gh` CLI trong sandbox). |

Điểm đáng chú ý: `_is_self_event` (bot_login → mọi mention_login → fallback agent.name), `_is_redundant_review_comment` (per-binding gate + require_mention gap, PR #4131), dedupe key `delivery:user:agent`, operator default mention fallback chain.

## 2. Lark / IM tracing sâu

- `integrations/lark_cli.py` (harness): managed skill pack first-party (không qua custom-skill archive path); version theo runtime `lark-cli --version`, fallback `FALLBACK_LARK_CLI_VERSION` pin theo Dockerfile; integrity bằng structural guards + content-SHA256 sau inject guidance (không pin archive bytes); stage privately + rename publish; switch app → clear OAuth cũ trước `config init`.
- `integrations/lark_broker.py`: Pattern B (issue #4338) — broker loopback `127.0.0.1:8788` (`/v1/exec`, `/v1/health`, `DEERFLOW_LARK_BROKER_URL`); sandbox chỉ có shim, credential không vào sandbox FS; guard 1MiB request / 4MiB output / timeout 120s / concurrency 8 / socket timeout chống thread-park.
- Router `integrations.py` (`/api/integrations/lark/*`): status/install/config-start+complete/auth-start+complete/credentials-switch; install require admin; status/complete redact host path cho non-admin (`_is_admin_user` fail-closed); mọi blocking call qua `asyncio.to_thread`; install dùng `await_drained`; 409 `LarkFlowSupersededError`, 504 Timeout.
- `channels/buzz_nostr.py`: pure NIP-01 helpers, không I/O/clock; bech32 nsec/npub decode, BIP-340 qua `coincurve` lazy (extra `buzz`); `sign_event`/`event_id`; kinds: CHAT=9, EDIT=40003, AUTH=22242, CHANNEL_META=39000, MEMBER_ADDED/REMOVED=44100/44101.
- `channels/feishu_card_interaction.py` (outbound half): `ClarificationCardRequest.from_metadata` (chỉ `choice_with_other`); `PendingCardRegistry` process-local, token 1 lần, TTL 30'; `MAX_CARD_OPTIONS=4`; callback sai process → fail-closed.
- `channels/wechat_qr_login.py`: session process-local của admin, TTL 180s (`_Session`); chỉ chấp nhận HTTPS origin `*.weixin.qq.com` (`_wechat_api_url`); bot credential không rời server.
- `channels/notification_groups.py`: SDK-free predicate thuần — feishu group (`chat_type/group` + chat_id==workspace), QQ (`workspace=:group:` + app_id match + metadata cross-check), WeCom (`group:`/`bot:group:` + aibotid/bot_id match); `is_notification_group` OR 3 loại; `notification_group_display_name` bound 256 chars. Scheduler (`scheduler/service.py`, `notification_delivery.py`) gọi `is_notification_group` ở send-time.

## 3. console / coordination / features / suggestions

- `routers/console.py`: read-only ops console (`/api/console/stats|runs|usage`), truy vấn harness `runs`/`threads_meta` (không mở rộng RunStore); 503 nếu memory backend; pricing từ `models[*].pricing` (single-currency, NaN/inf/malformed → bỏ, `float("...")`-junk/`bool`/overflow → 0); missing-usage → cost null (không đoán); batch tokens cộng riêng.
- `routers/coordination.py` (`/api/coordination/tasks`): task execution có session-auth; `request_id`/`objective` bounded (200/16384 chars), worker settings strict (`StrictBool`, recursion≥1).
- `routers/features.py` (`GET /api/features`): flags cho frontend — agents_api, browser_control (từ `browser_capability`), mcp_tasks + subagent_batches (startup-scoped, không đọc config hot), conversation_references, knowledge scope-selection (catalog+dataset_filter), scheduled_tasks, thread_activity, voice/hitl/run_inputs.
- `routers/suggestions.py`: `GET /suggestions/config` + `POST /threads/{id}/suggestions`; fail-soft về `[]` (disabled/empty/LLM lỗi) nhưng giữ 403 cho `authorize_model_use`; parse JSON-array tolerant (strip think-blocks/code-fence, chỉ lấy item str non-empty, cắt `n`).

## 4. browser_capability / share_fork / skill_export

- `gateway/browser_capability.py`: `browser_capability(config)` → `{configured, available, reason}` — chưa config `browser_navigate` / multi-worker error / `cdp_url` thiếu `allow_unguarded_cdp` (SSRF guard) / thiếu playwright → unavailable; `ensure_browser_runtime_available` fail startup khi configured-but-broken. `routers/browser.py` + `features.py` cùng dùng helper này.
- `routers/shares.py` + `gateway/share_fork.py` + `share_snapshot.py`: owner-managed snapshot (`POST/GET/DELETE /threads/{id}/shares`, tối đa 10 active, TTL 1h–30d, `PRIVATE_HEADERS` no-store/noindex); fork import sang thread mới owner-scoped (`fork_share`, `request_id` UUID); file import descriptor-confined POSIX-only; history import có marker `IMPORTED_HISTORY_*`; checkpoint write qua `reserve_checkpoint_write` + `await_drained`.
- `gateway/skill_export.py` + `routers/skills.py` (`preview`/`download` export): 2 slot process-wide (`BoundedSemaphore`), streaming idle-timeout 120s, client-disconnect → cancel+drain (không synthetic cancellation); giới hạn 4096 entries / 64MiB file / 100MiB raw+ZIP / frontmatter 1MiB + YAML preflight (no alias, depth 32, 16384 events); mã lỗi `skill_export_*` (404/409/413/422/429/503/500); export bỏ credentials/memory/conversation/installation bindings; memory-backup import yêu cầu `facts`显式 (thiếu → 422).

## 5. Extension examples / packaging còn lại

- 19 examples có `pyproject.toml` dưới `examples/`: workspace-search, workflows, knowledge-management, bookmarks, retrieval, knowledge-platform, weknora, report-sections, lightrag, jev-context, agent-teams, example, run-postmortem, knowledge-center, knowledge, jev-screening, skill-evolution, jev-classify, office-preview.
- Mẫu packaging: `deerflow-extension.json` manifest + `__init__.py` entry + `ui_manifest.json`/`static/` (workflows, bookmarks, agent-teams) + `AGENTS.md`/`CONTRACT.md`/`VALIDATION.md` ở một số gói; office-preview dùng `build.mjs` + `notices.mjs` + `package.json` (frontend build + third-party notices); jev-context có `scripts/verify_package.py` + `verify_live.py`; skill-evolution/run-postmortem có `tests/`.
- Quy ước (root `AGENTS.md`): core chỉ cho bugfix/agent-loop/memory/auth; tính năng mới ưu tiên packaged extension (`plugins:` trong `config.yaml`, operator-controlled, restart sau đổi); contract + guide ở `packages/harness/deerflow/extensions/AGENTS.md`.
- Bundled-extension behavior suites chạy riêng (`make test-bundled-extensions`), không nằm trong `make test`.

## 6. Ghi chú vét nốt

- Không phát hiện thêm adapter IM nào ngoài danh sách đã nêu; `buzz.py` (channel) đọc body qua `buzz_nostr` + `buzz_seen_events`/`buzz_run_policy` đã có ở WS khác.
- Không có route `share_fork`/`skill_export` độc lập ngoài `shares.py`/`skills.py` đã ghi; `fork` trong `agents.py` chỉ là silent-fork legacy shared agent (user-isolation migration), `mcp.py --fork-strategy` là MCP subprocess flag — không liên quan share-fork.
