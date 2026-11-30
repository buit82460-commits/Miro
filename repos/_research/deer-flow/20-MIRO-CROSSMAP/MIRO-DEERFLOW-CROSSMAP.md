# MIRO ↔ DEERFLOW CROSSMAP (mapping, không tích hợp, không sửa code)

- Miro baseline: `C:\Miro @ ui/port-prototype-v2` — BE `apps/backend/src/miro/` (12 routers),
  166 capability IDs (`docs/research/miro-capability-inventory/capabilities.json`:
  133 × B0 + 15 × B1/B2 library + 18 × B3 conversation/LLM).
- DeerFlow baseline: `C:\Miro\repos\deer-flow @ 5f513a64` — Atlas
  `repos\_research\deer-flow\05-CAPABILITIES\capabilities.jsonl` (89 DF-CAP) + `00-EXECUTIVE-OVERVIEW.md`.
- Phạm vi: chỉ mapping + evidence. Không quyết định tích hợp, không roadmap, không chạm code hai bên.
- Evidence DeerFlow: **78 STATIC_TRACED + 11 TEST_VERIFIED (partial, rounds WS24→WS25→WS26) + DOC_ONLY / BLOCKED** (WS18 gốc: chưa chạy suite nào —
  thiếu `backend/.venv` + `node_modules`; live cần key; WS24–WS26 đã gỡ BLOCKED một phần bằng venv-df offline, chi tiết `WS24-runtime-round2.md` / `WS25-runtime-round3.md` / `WS26-runtime-round4.md`). Mọi "sâu hơn" dưới đây là sâu ở mức static trừ 11 caps đã TEST_VERIFIED partial,
  chưa có runtime PASS full.

## Bảng tổng hợp domain × counterpart × verdict

| # | Domain Miro (IDs) | Counterpart DeerFlow | Ai sâu hơn ở điểm nào | Verdict | Lý do 1 dòng |
|---|---|---|---|---|---|
| 1 | Task engine (CORE-02..05, T-01) | DF-CAP-0009 (runs/admission/checkpoint) + DF-CAP-0006/0084 (durable batch) | Miro sâu: write-ahead steps + approval gate, two-phase stop + watchdog, idempotent submit fingerprint. DF sâu: LangGraph worker, StreamBridge memory/redis, gap event + reconnect cursor, checkpoint full/delta | REFERENCE-ONLY | Kiến trúc không tương thích (Miro sync service vs LangGraph runs); chỉ mượn được pattern admission-fence + idempotent replay |
| 2 | Browser gateway (B-01..B-18, G-01/G-08) | DF-CAP-0014 (browser automation + delegated fetch) | Miro sâu: reuse-only CDP Chrome có sẵn, eye collectors → `rea-eye` evidence TTL 300s, `verify_actor` trước mọi READ/WRITE. DF sâu: Playwright stateful per-thread nội bộ, egress SOCKS5, SSRF guard, Live WS, `web_fetch` mutually-exclusive | REFERENCE-ONLY | Mô hình sở hữu ngược nhau (Miro điều khiển Chrome của user vs DF tự quản browser); chỉ tham khảo SSRF/egress guards + provider contract |
| 3 | Desktop (D-01..D-11) | — (không có) | Miro là bên duy nhất có (epoch gate, window lock, Notepad pilot, CLI allowlist) | NOT-APPLICABLE | DF sandbox (DF-CAP-0013/0051..0056) là exec trong container, không có OS-window automation |
| 4 | Research (R-01..R-11, P-10/P-11, AI-09) | DF-CAP-0066 + DF-CAP-0045 (search/fetch providers) + DF-CAP-0011 (knowledge contract) | Miro sâu: multimodal E2E (eye + anti-spoof + ephemeral yt-dlp), evidence 2 provenance `rea-eye`/`media-analysis`. DF sâu: ~17 search + ~14 fetch providers, contract `web_fetch` stateless, env/BLOCKED matrix từng provider (WS15 §5) | REFERENCE-ONLY | Mượn được provider-contract + ma trận env/BLOCKED; reuse trực tiếp bị chặn vì provider DF gắn config v68 + credentials DF + chưa runtime nào PASS |
| 5 | Media-intel / Studio (M-01..M-11) | — (DF chỉ có DF-CAP-0027 blob off-mặc-định + DF-CAP-0047 artifact capture/resolve) | Miro sâu toàn diện: render pipeline 8 bước, STT/MT/dub, separate stems, captions/OCR, remake planning | NOT-APPLICABLE | DF không có render/dub/STT; chiều ngược lại DF-CAP-0047 (artifact survive compaction) là reference cho Miro nếu cần |
| 6 | Publishing (M-13/M-14, P-01..P-07) | DF-CAP-0017 (channels) + DF-CAP-0018/0076 (GitHub App) | Miro sâu: adapters publish Threads/FB/TikTok/IG/YT + journal + guard_duplicate + reconcile không replay UNKNOWN + approval fingerprint-bound. DF sâu: 10 IM providers, leader lease, MessageBus queue 1000, fan-out dedupe | REFERENCE-ONLY | Hướng khác nhau (publish mạng xã hội vs IM notify hai chiều); mượn được leader-lease + fan-out dedupe + notification-groups predicate (DF-CAP-0077) |
| 7 | Scheduling (CORE-08, M-14) | DF-CAP-0012 (scheduler + notifications) | DF sâu: cron/interval/once math, ledger single-active, `finalize_occurrence` first-terminal-wins, auto-pause unmet-streak, observer lifecycle. Miro: pure-function `build_day_plan` + carryover/cap | REUSE-CANDIDATE (phạm vi hẹp) | `scheduler/schedules.py` (cron math, 129 dòng) + ngữ nghĩa `finalization.py:112-203` là logic thuần, ít phụ thuộc (đã đọc body: SQLAlchemy lease + goal-verdict projection — F-AUD-08); toàn bộ `ScheduledTaskService` thì không (gắn run worker + SQL + channels) |
| 8 | Connections / Platforms (CORE-07, P-15/P-16) | DF-CAP-0028 (config v68) + DF-CAP-0064 (managed models) + DF-CAP-0029/0065 (credentials) | Miro sâu: account/profile binding 8 platforms + `verify_via_browser` + state machine. DF sâu: Fernet multi-instance, redaction đa tầng, 14 model presets, placeholder set ~45 | REFERENCE-ONLY | DF không có registry tài khoản mạng xã hội; chiều mượn là credential hygiene (`resolve_api_key/redact_secret/reject_url_userinfo`, DF-CAP-0065) |
| 9 | Agent (CORE-09, AI-01..AI-10) | DF-CAP-0001/0002/0003 (assembly + ordering) + 0004/0081 (tools) + 0005 (subagent) + 0008 (planning) + 0042..0044 + 0083/0084 | DF sâu vượt trội: LangGraph assembly, middleware chain ~40–58, task delegation + durable batches, Todo/plan_mode, ACP launcher. Miro: regex router + template planner + mock executor (orphaned, không production wiring) | REFERENCE-ONLY | Miro muốn reuse phải nhận cả harness (factory `create_deerflow_agent`, `SubagentRuntime`, checkpointer) — đó là quyết định kiến trúc, ngoài phạm vi mapping; mượn được ordering-contract + tool-assembly phân nhánh |
| 10 | Workflow (CORE-12, D-09, F-07 mock) | DF-CAP-0006 + DF-CAP-0084 (BatchRuntime durable batch) | DF sâu: idempotent submission_key, 1-lease/item + heartbeat, paused-reconcile, continuation prepare/dispatch/cancel. Miro: Notepad pilot hard-coded + FE builder mock-only | REFERENCE-ONLY | Miro chưa có workflow engine thật để nhận code; mượn ngữ nghĩa lease/continuation khi thiết kế engine sau này |
| 11 | Conversations (B3-CONV-01..09, B3-SET, B3-LLM) | DF-CAP-0015 (threads/runs SSE) + DF-CAP-0048 (conversation read) + DF-CAP-0089 (history seeding) + DF-CAP-0007/0063 (model factory) | DF sâu: runs stream/stream-wait/cancel, `read_visible_message_page`, branch/checkpoint history seeding, 11 model adapters + admission FIFO. Miro: CRUD + SSE turn + Fake/Real/Budget provider (exposed-not-integrated) | REFERENCE-ONLY | Miro B3 còn noních (chưa integrated); mượn được read-path pagination + seeding + budget/admission ý tưởng, không reuse code vì gắn Gateway auth + checkpointer DF |
| 12 | Library (M-12, T-03..T-06, B1/B2-LIB) | DF-CAP-0026 (projects + shelf + trash) + DF-CAP-0027 (uploads + artifacts + blob) | DF sâu: shelf content-addressed `{project}/documents/{sha256[:2]}/{sha256}/{doc_id}` (có 2-char shard dir — F-AUD-08), trash restore/purge, uploads atomic (mkstemp + os.link no-overwrite), artifact caps, blob digest-verify. Miro sâu: trace asset↔render↔post hai chiều + auto-tag `mi:*` + delete-safety report | REFERENCE-ONLY | Bổ sung hai chiều (DF mạnh lưu trữ/trash/uploads; Miro mạnh traceability); reuse bị chặn bởi persistence DF (SQL repos + migrations ≤0064) |
| 13 | Security (G-01..G-15, B-14/B-15, CORE-06) | DF-CAP-0016/0040 (authN/RBAC) + 0029/0065 (credentials) + 0030/0062 (MCP OAuth) + 0031/0041/0060 (HITL) + 0057..0059 (TypeSafe/guardrails) + 0061 (PII) | DF sâu: OIDC/PAT/session, RBAC provider, guardrail pre-tool-call, TypeSafe judge transport, PII middleware, OAuth 2 documented flows (browser-delegated `browser_oauth.py:138` + deployment client_credentials `oauth.py:101`; xem thêm `agent_auth.py`, `user_scoped_auth.py`, `personal_access.py` — F-AUD-05). Miro sâu: `verify_actor` + evidence freshness/binding 300s, fingerprint-bound approval, UNKNOWN-hold không replay, secret-reject + sha-journal | REFERENCE-ONLY (hai chiều) | Hai hệ bổ sung, không thay thế: DF không có browser-write gate; Miro không có OIDC/RBAC/PII-middleware — mỗi bên là reference cho bên kia |
| 14 | Frontend (F-01..F-15) | DF-CAP-0024 (chat stream) + 0025 (35 REST flows) + 0069/0070 (components/composer) + 0087 (settings/i18n/notify/browser-stream) | DF sâu: `useThreadStream` → state fold, gap recovery ≤5 + rejoin guard, fetchStateHistory limit 1, input-box hub đã vét. Miro: 15 pages, đa số hybrid/mock, chưa có stream-state machine | REFERENCE-ONLY | Mượn được stream-state reducers + gap-recovery + mock/static branching (`isStaticWebsiteOnly`) khi Miro BE-first hóa FE |
| 15 | Persistence / Infra (T-01/T-02/T-07..T-09) | DF-CAP-0049 + DF-CAP-0073 (stores + checkpointer) + DF-CAP-0085 (config tail) + DF-CAP-0039 (contracts-as-tests) | DF sâu: ~30 SQL stores, migrations ≤0064, CachedHistorySaver + DeltaChannel, 8 JSON contracts khóa behavior. Miro: SQLite TaskStore append-only + Render/Publication stores idempotent + IdempotentStore | REFERENCE-ONLY | Mượn được bootstrap allowlist + revision rule (nullable-no-default) + contracts-as-tests khi Miro ổn định schema |
| — | (Miro không có) TUI / IM-inbound / Lark / Tracing / Helm | DF-CAP-0033 (TUI) + 0017/0077 (IM tail) + 0035/0086 (Lark) + 0036 (tracing) + 0038 (deploy) | Chỉ DF có | NOT-APPLICABLE | Không có phía Miro để map; ghi nhận để khỏi ngộ nhận "DF có gì Miro cũng cần" |

## Reusability facts (import path · constructor deps · coupling — từ WS reports)

- DF-CAP-0012 (scheduler — REUSE-CANDIDATE hẹp): pure part `backend/packages/harness/deerflow/scheduler/schedules.py:1-129` (129 dòng, cron math, imports `datetime`/`zoneinfo`/`croniter` only, không SQL/Gateway — F-AUD-06)
  (cron math, không deps) + `backend/packages/harness/deerflow/persistence/scheduled_task_runs/finalization.py:112-203`
  (ngữ nghĩa finalize, deps SQL repos). Service `backend/app/scheduler/service.py:207+` gắn chặt
  run worker (DF-CAP-0009) + channels notify (DF-CAP-0018) + DB — phần này REFERENCE-ONLY.
  Runtime verify còn mở: single-active race + multi-instance clock (WS10 hotspot 1–3), cần Postgres.
- DF-CAP-0014 (browser): `…/community/browser_automation/session.py:302-1129` (Manager keyed thread_id,
  32 sessions/1800s idle) + `backend/app/gateway/routers/browser.py:1-534` (Gateway WS). Coupling:
  Gateway auth (DF-CAP-0016), single-worker (multi-worker fail-closed). Ngược mô hình Miro (CDP reuse-only,
  `miro/browser/runtime.py:202-213,495-554`) → không reuse.
- DF-CAP-0001/0002 (agent assembly): `deerflow.agents.lead_agent.make_lead_agent` (bare graph, LangGraph ABI),
  `deerflow.agents.create_deerflow_agent` (SDK feature-driven, deps `SubagentRuntime` + model factory
  DF-CAP-0007 + middleware chain). Reuse = nhận LangGraph + config v68 + credentials DF → ngoài phạm vi mapping.
- DF-CAP-0017 (channels): `backend/app/channels/service.py:33` (registry 10 providers) + `manager.py`
  (ChannelManager loopback `runs.create/wait`) + `message_bus.py` (queue 1000). Coupling: Gateway runs
  (DF-CAP-0015). Mượn pattern, không reuse adapter (transport per-provider chưa sâu, live tests BLOCKED).
- DF-CAP-0026/0027 (projects/uploads): `…/projects/documents.py:57-79` (shelf validate + relpath `{project}/documents/{sha256[:2]}/{sha256}/{doc_id}` — F-AUD-08),
  `…/projects/trash.py:1-60`, `backend/app/gateway/routers/uploads.py:221-309` (staging mkstemp + os.link),
  `…/storage/manager.py:11-20` (blob factory, disabled-by-default). Coupling: sandbox perms (DF-CAP-0013),
  persistence (DF-CAP-0049).
- DF-CAP-0060/0031/0041 (HITL): `…/approvals/middleware.py` (fingerprint + policy-digest rebind-deny,
  max_actions 32, reviewer 30s/64KiB) + `…/config/hitl_approval_config.py` (default off, non-interactive deny).
  Coupling: runs + checkpoint interrupt. Tương đồng ý tưởng với Miro CORE-06/G-02/G-03
  (revision-gated, fingerprint-bound) nhưng cài đặt khác hệ → tham khảo chéo.
- DF-CAP-0061 (PII): `…/agents/middlewares/pii_redaction_middleware.py` (detector order pinned,
  HMAC placeholder, fail-open có log, default-off). Không có phía Miro (Miro chỉ có G-13 secret-reject) →
  là reference một chiều Miro←DF nếu Miro cần.
- DF-CAP-0024/0025 (frontend): `frontend/src/core/threads/hooks.ts:2153 useThreadStream`,
  `stream-state.ts:33-120 reducers`, `api-client.ts:354-444 gap recovery`. Coupling: Gateway runs SSE
  (DF-CAP-0015) + nginx rewrite. Mượn được reducer/guard logic (thuần client), không reuse nguyên cụm.
- DF-CAP-0066/0045 (providers): mỗi provider = 1 implementation của contract `web_fetch` stateless,
  chọn provider = chọn implementation; env/creds tra trong `community/*/` + `provider_credentials.py`
  (DF-CAP-0065). BLOCKED toàn bộ khi cần key/mạng (WS15+WS18) → không có runtime evidence để reuse an toàn.
- DF-CAP-0076/0078/0079/0080/0088/0089 (đuôi WS19–WS23): GitHub webhook chain (HMAC fail-closed → fanout →
  UUID5 thread → run_policy fire-forget), ops routers, browser-capability/share-fork/skill-export,
  workspace-search extension slot, history seeding — đều STATIC_TRACED, coupling Gateway/auth/persistence;
  phía Miro tương ứng non trẻ hoặc không có → REFERENCE-ONLY / NOT-APPLICABLE theo từng dòng, không đổi verdict bảng.

## Ghi chú trung thực

- Mọi DF-CAP: 78 `STATIC_TRACED` + 11 `TEST_VERIFIED` (partial, rounds WS24→WS25→WS26) + `DOC_ONLY` / `BLOCKED` — không có PASS runtime full nào (WS18 gốc).
  Mọi verdict REUSE-CANDIDATE/REFERENCE-ONLY ở trên là kết luận static (trừ phạm vi partial của 11 caps TEST_VERIFIED), cần runtime verify đầy đủ trước khi dùng thật.
- Đếm DF-CAP trong Atlas là 89 (khớp `capabilities.jsonl`; F-AUD-01 đã sửa 00-EXECUTIVE-OVERVIEW từ 75 → 89).
- Không quyết định tích hợp, không roadmap — đúng phạm vi cross-system mapping.
