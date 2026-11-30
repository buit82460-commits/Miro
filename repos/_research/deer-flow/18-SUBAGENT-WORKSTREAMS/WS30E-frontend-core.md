# WS30E — Frontend Core (`frontend/src/core/`) Survey

- Source: `C:\Miro\repos\deer-flow` @ `5f513a64` (fix runtime fence delayed memory stream cleanup #8784)
- Scope actual: **`frontend/src/core/` = 282 files / 44 dirs** (brief nói 196 — chênh +86, đã liệt kê toàn bộ)
- Ngoài scope đính kèm: `frontend/src/hooks/` (2 files), `frontend/src/lib/` (2 files; **không có `lib/` ở root repo**), `frontend/*.config.ts` (5 files), `content/` (**không tồn tại** trong snapshot — 0 file, brief nói 22)
- Phương pháp: chỉ đọc, không sửa. Đọc sâu ~12 file nền tảng + quét `^export` toàn bộ module còn lại.
- Trừ: `core/extensions/contracts.ts` đã có DF-CAP-0104 — không lập capability mới cho file đó.

## Nhóm 1 — API transport + config + static mode (BACKEND_CONNECTED)

| File | Cơ chế |
|---|---|
| `core/api/api-client.ts` (668 dòng) | `getAPIClient()` bọc `@langchain/langgraph-sdk` Client: `withGatewaySession` (credentials include + X-CSRF-Token), `forceChatRunStreamOptions`, recovery `StreamReplayGapError` + `recoverStreamReplayGap` (reload durable state, rejoin tối đa 5 lần), short-circuit terminal run (`success/error/timeout/interrupted/waiting_for_input`), nuốt 409 cancel terminal-state, `createStaticClient` cho demo tĩnh |
| `core/api/fetcher.ts` | `fetch()` wrapper: CSRF double-submit + `credentials:include` + auto-redirect `/login` on 401 (ngoại lệ `account_disabled`); SSR-safe |
| `core/api/stream-mode.ts` | Ép chat stream về `messages-tuple/updates/custom`, cấm `streamResumable`, throw khi gặp mode không hỗ trợ |
| `core/api/{errors,feedback,index,static-response}.ts` | Lỗi Gateway, feedback, index, response giả cho static demo |
| `core/config/index.ts` | `getBackendBaseURL()` / `getLangGraphBaseURL()` từ env, fallback `/api/langgraph` qua nginx rewrite; Windows/dev origin notes |
| `core/static-mode.ts` | `isStaticWebsiteOnly()` — công tắc demo tĩnh toàn frontend |

- **WS30E-001 BACKEND_CONNECTED** — Authenticated gateway transport (session cookie + CSRF double-submit trên cả REST `fetcher` và LangGraph SDK `onRequest`).
- **WS30E-002 BACKEND_CONNECTED** — Stream gap recovery: reload durable `threads.getState` + resume từ `lastEventId`, tối đa 5 lần, `StreamReplayGapError` khi cạn budget.
- **WS30E-003 BACKEND_CONNECTED** — Terminal-run short-circuit: không rejoin run đã kết thúc (tránh treo `isLoading`), nuốt 409 cancel terminal.
- **WS30E-004 UI_ONLY** — Static-website-only mode: toàn bộ REST/LangGraph được thay bằng fixture local, write fail local.
- Verdict: transport layer hoàn chỉnh, đáng tin; mọi SDK client bắt buộc qua `withGatewaySession` (quy ước AGENTS.md).

## Nhóm 2 — Threads (BACKEND_CONNECTED, lõi lớn nhất)

17 files: `types, api, hooks, stream-state, thread-branch-tree, message-order, run-inputs, tool-approvals, activity, archive, composer-draft, export, origin, token-usage, thread-list-model, thread-search-query, static-demo, utils, index`.

| Cơ chế | File |
|---|---|
| `AgentThreadState` (title/messages/artifacts/tool_artifacts/todos/goal/goal_outcome/applied_run_inputs) + `AgentThreadContext` (model/thinking/plan_mode/subagent/reasoning_effort/tool_approval_mode/agent_name) + `unread` marker | `types.ts` |
| `reduceThreadStateUpdates` fold `updates` frame theo reducer backend (`merge_todos`/`merge_goal`), loại trừ `messages` (do SDK messages-tuple sở hữu) | `stream-state.ts` |
| CRUD + compact + branch + patch metadata + move-to-project + token usage | `api.ts` (createThread, compactThreadContext, branchThreadFromTurn, patchThreadMetadata, moveThreadToProject, fetchThreadTokenUsage, searchThreadsByArchive) |
| Stream hooks `useThreadStream`, queue/steer run-inputs, HITL approvals, subtask backfill | `hooks.ts` |
| Composer draft per-tab sessionStorage, versioned key user:agent:thread | `composer-draft.ts` |
| Tool approval fetch/submit + grants | `tool-approvals.ts` (+ `messages/human-input.ts`) |
| Branch tree projection an toàn (chống cycle/self-parent/cross-pin) | `thread-branch-tree.ts` |
| Thread activity polling 15s + unread dot + mark-read debounce | `activity.ts` |

- **WS30E-010 BACKEND_CONNECTED** — Checkpoint-backed thread state + incremental updates fold.
- **WS30E-011 BACKEND_CONNECTED** — Queue & Steer run-inputs (giữ run + run-input sau 409/không chắc chắn).
- **WS30E-012 BACKEND_CONNECTED** — Branch-from-turn (clone workspace) + branch tree hiển thị.
- **WS30E-013 BACKEND_CONNECTED** — Thread activity/unread cross-surface (schedule/IM/extension/server-originated run).
- **WS30E-014 BACKEND_CONNECTED** — Token usage per-thread (by_model/by_caller) + context usage.
- **WS30E-015 UI_ONLY** — Composer draft per-tab session persistence.
- Verdict: ĐẠT nền tảng; quy ước "two thread identities / match-by-message-id / no timers in render" được code thực thi đúng.

## Nhóm 3 — Messages (UI_ONLY dẫn xuất, BACKEND_CONNECTED nguồn)

13 files: `utils, derived-state, human-input, model-control, run-duration, tool-detail-preview, tool-error, tool-result, usage(-model), artifact-archive, conversation-outline, workspace-change-anchor`.

- `MessageGroup` union 7 loại (human / assistant:processing / assistant / present-files / clarification / subagent / scheduled-task); overlay history–checkpoint–live **by message ID**; tool-call args đọc qua `stringArg` (không render object thô).
- `human-input.ts`: form schema + HITL approval request/response/resume (`HitlApprovalRequest/Response`).
- `tool-error.ts`: phân loại lỗi từ structured status (không đoán từ text).
- `run-duration` + `workspace-change-anchor`: badge neo theo run (một run → một anchor).
- `conversation-outline.ts`: chapters khi ≥5 turns; `usage.ts`: token attribution per-turn/subagent.
- **WS30E-020 UI_ONLY** — Message grouping/overlay engine (stable ID, dual-renderer text+toolcall).
- **WS30E-021 BACKEND_CONNECTED** — HITL human-input + tool-approval resume protocol.
- **WS30E-022 UI_ONLY** — Conversation outline + run-scoped badges + token attribution view.
- Verdict: ĐẠT; logic thuần dẫn xuất, testable không cần backend.

## Nhóm 4 — Models (BACKEND_CONNECTED)

12 files: `api, catalog, control, favorites(-store), hooks, management, reasoning, recent, types, use-model(-control/-favorites), index`. Quy tắc trong `core/models/AGENTS.md`.

- Contract `ModelReasoningCapabilities` (thinking/effort/history/source legacy|contract), fallback booleans deprecated; `reasoning.ts` là reader duy nhất.
- `resolveModelControl` (task/turn/conversation scope), per-thread model override + effort override, favorites per-user-per-browser localStorage, recent.
- Admin `management.ts`: chỉ cho phép field whitelist, draft credential chỉ ở editor memory, probe abortable.
- **WS30E-030 BACKEND_CONNECTED** — Model catalog + reasoning contract projection (`/api/models`).
- **WS30E-031 UI_ONLY** — Favorites/recent/per-thread override store (local).
- **WS30E-032 BACKEND_CONNECTED** — Admin model management (CRUD + probe + toggle, invalidate `MODELS_QUERY_KEY`).
- Verdict: ĐẠT; tách bạch capability-read vs admin-write tốt.

## Nhóm 5 — Skills / Subagents / Tasks / Todos (BACKEND_CONNECTED)

- **skills/** (8f: api, hooks, slash, usage, export, error-detail): enable/disable, install + upload archive (100MB cap), export manifest + handoff download, `/slash` regex + reserved names, security findings format. → **WS30E-040 BACKEND_CONNECTED** skill lifecycle + slash dispatch; **WS30E-041 UI_ONLY** slash parsing/usage view.
- **subagents/** (api, hooks, types): managed CRUD (builtin/config/managed source). → **WS30E-042 BACKEND_CONNECTED**.
- **subagent-batches/** (api, hooks, types): batch list/items/detail/control/pause-resume-cancel/retry + progress + evidence + export results URL. → **WS30E-043 BACKEND_CONNECTED** (mới, có capability gate `fetchSubagentBatchesCapability`).
- **tasks/** (api, context, lifecycle, steps, presentation, subtask-*): `Subtask` (status/stopReason capped/token-turn-loop-model_length, steps full history backfill #3779, result brief+sha256, token usage); `taskEventToSubtaskUpdate`, `messageToStep/eventsToSteps/mergeSteps`. → **WS30E-044 BACKEND_CONNECTED** live subtask stream + historical backfill.
- **todos/** (index, types): `Todo` trong thread state. → **WS30E-045 UI_ONLY** (render từ state, không API riêng).
- Verdict: ĐẠT; tasks/subtask là cầu nối hiển thị agent-team tốt.

## Nhóm 6 — Scheduled-tasks (BACKEND_CONNECTED, lớn thứ hai)

19 files: actions, api, cron, errors, error-toast, events, format, goal-outcome, hooks, notification-groups, polling, recipes, run-error, run-history, search, status, tool-result, types.

- CRUD full + pause/resume/trigger/delete, schedule types once/cron/interval (cron preset + weekday + timezone), stop conditions (maxRuns/endAt/goal), goal verdict enum (missingEvidence/needsUserInput/externalWait/...), run history pagination, notification-groups binding-code (wecom/qq...), recipes (trending/news/issues/weekly), lifecycle event lines render trong chat gốc.
- **WS30E-050 BACKEND_CONNECTED** — Scheduled task CRUD + cron/interval scheduler surface.
- **WS30E-051 BACKEND_CONNECTED** — Run history + goal-outcome verdict rendering.
- **WS30E-052 BACKEND_CONNECTED** — Notification-group binding (bot `/connect` code flow).
- Verdict: ĐẠT, module hoàn chỉnh nhất trong core; i18n keys riêng ~200 entries.

## Nhóm 7 — Artifacts + Uploads (BACKEND_CONNECTED + UI_ONLY)

- **artifacts/** (18f): api (update content, archive download ≤50 files, manifest), editing (draft/reconcile/conflict/ETag guard — truncated preview cấm làm baseline), loader, preview (binary/delimited worker, CSV table pagination, HTML assets sandbox), viewer, selection/selection-dom (rewrite flow), reading-state, draft-context, download (buffer cap 64MB, binary preview 25MB). → **WS30E-060 BACKEND_CONNECTED** artifact content/archive API; **WS30E-061 UI_ONLY** preview/editing/selection engine (worker CSV, ETag conflict).
- **uploads/** (api, hooks, file-validation, attachment-upload-session, prompt-input-files, index): `uploadFiles/list/getLimits/delete` per-thread; client pre-validate (max_files/size/total_size, chặn .app macOS); `AttachmentUploadSession` 3-worker pool, per-file status machine pending/uploading/uploaded/failed/cancelled, typed `AttachmentUploadError`. → **WS30E-062 BACKEND_CONNECTED** thread-scoped upload API; **WS30E-063 UI_ONLY** session upload manager (concurrency 3, retry/cancel).
- Verdict: ĐẠT; guard "truncated preview ≠ editing baseline" + typed session errors là điểm mạnh.

## Nhóm 8 — Agents / Channels / MCP / Capabilities / Extensions-surfaces (BACKEND_CONNECTED)

- **agents/**: CRUD + import/export package + name check + tool-groups + `feature-cache`/`useAgentsApiEnabled` gate. → **WS30E-070 BACKEND_CONNECTED** custom-agent management.
- **channels/**: providers/connections, connect/configure/disconnect, WeChat QR login (start/poll/cancel), `connect-poll` 2s, binding-code hooks, provider-state, notification-preferences (provider×event matrix). → **WS30E-071 BACKEND_CONNECTED** IM channel connect surface.
- **mcp/**: load/update config (deployment|user scope), server CRUD + enable toggle, user-oauth, icon validation (2MB/100k chars), definition parse errors. → **WS30E-072 BACKEND_CONNECTED** MCP server management.
- **capabilities/**: catalog copy/static/demo-json, install/uninstall hooks per adapter. → **WS30E-073 BACKEND_CONNECTED** (static fallback UI_ONLY một phần).
- **extensions/** (trừ contracts.ts): actions, api (`fetchFrontendExtensions`), artifact-previews, asset-module dynamic import, catalog, documentation, mentions/use-mentions, pages, registry, services, **surfaces.ts `mountSurface`**. → **WS30E-074 BACKEND_CONNECTED** extension runtime surfaces (page slot hiện chỉ `"page"`).
- **features/**: `fetchFeatures` + gates (runInputs, browserControl, mcpTasks, subagentBatches, conversationReferences, knowledgeBase, scheduledTasks, threadActivity, agentsApi). → **WS30E-075 BACKEND_CONNECTED** feature-flag center.
- **integrations/lark/**: api/cache/hooks/types — cache + hooks riêng cho Lark. → **WS30E-076 BACKEND_CONNECTED**.
- Verdict: ĐẠT; mọi platform/integration đi qua đúng 1 adapter + feature gate, khớp runbook.

## Nhóm 9 — Knowledge / Memory / Search / Projects / Shares / Trash (BACKEND_CONNECTED)

- **knowledge/** (index, scope, scope-api, sources): scope selection (all|datasets+documents), retrieval catalog paging, provider capabilities, `collectKnowledgeSources` chỉ từ native tool artifacts (message text không tạo source). → **WS30E-080 BACKEND_CONNECTED**.
- **memory/** (+AGENTS.md): load/clear/delete-fact/export/import/create/update, `normalizeUserMemory`, import normalize. → **WS30E-081 BACKEND_CONNECTED**.
- **search/**: `searchWorkspace` + filters + `fetchMessageWindow` + `OPEN_SEARCH_EVENT`; hooks. → **WS30E-082 BACKEND_CONNECTED** workspace search + message window.
- **projects/**: CRUD + archive/restore/delete, threads/docs/instructions (byte limit + conflict/reload), shelf upload/attach/promote, memory tab, config gate. → **WS30E-083 BACKEND_CONNECTED** projects + documents shelf.
- **shares/**: zod schemas (link/artifact/conversation), create/list/revoke/read/fork, URL builders, manifest link resolve. → **WS30E-084 BACKEND_CONNECTED** public share (read ngoài auth layout).
- **trash/**: list/restore (merged/restored)/purge/empty, conflict + not-found errors, 100/page. → **WS30E-085 BACKEND_CONNECTED** project trash.
- **sidecar/**: create/find-latest thread, context build (referenced-message/parent-conversation prompt), reference-metadata/state, `SIDECAR_METADATA_KEY` + ẩn khỏi primary list. → **WS30E-086 BACKEND_CONNECTED** sidechat.
- **suggestions/**: config load + template placeholder. → **WS30E-087 BACKEND_CONNECTED** (nhẹ).
- Verdict: ĐẠT; shares/sidecar tuân thủ auth-layout riêng đúng quy ước.

## Nhóm 10 — Settings / Auth-surface / Background-tasks / Usage / Misc (hỗn hợp)

- **settings/**: `LocalSettings` (model/mode/effort...), per-thread model + effort override, PreferencesSync (zod, account-scoped, legacy unscoped không upload, explicit-choice-only writes), `reportUiLocale` → sync `locale`. → **WS30E-090 UI_ONLY** local store + **WS30E-091 BACKEND_CONNECTED** account preferences sync.
- **auth/** (trong core, 12f): admin-users, permissions (+contract test kép backend), gateway-config zod, setup, remember-login, next-path, query-scope context, static-user/auth-disabled. → **WS30E-092 BACKEND_CONNECTED** (đọc để phối hợp, không thay auth).
- **background-tasks/**: fetch/detail/cancel + `shouldPollBackgroundTaskDetail` + active-status sets. → **WS30E-093 BACKEND_CONNECTED**.
- **usage/**: summary + runs filter + format. → **WS30E-094 BACKEND_CONNECTED**.
- **scheduled/background**, **notification/** (body, hooks), **blog/** (index), **conversation-references/** (index, metadata), **voice-input/** (transcribe + MediaRecorder phases + capability gate), **input-polish/** (api), **workspace-changes/** (fetch + diff summary/badge/sort), **citations/sources**, **todos**, **dom/render-activity**, **utils** (datetime/files/json/markdown/text/uuid), **tools/utils** (`stringArg`), **streamdown/** (fences/mermaid/plugins/preprocess/safe-children — config render Markdown chung), **clipboard.ts**. → **WS30E-095 UI_ONLY** render/safety/format toolkit; **WS30E-096 BACKEND_CONNECTED** voice-transcribe + workspace-changes fetch + polish API.
- **i18n/**: en-US + zh-CN, `Translations` type ~2000+ dòng (khóa cho mọi domain trên), locale detect/normalize/cookie, client context + server helper. → **WS30E-097 UI_ONLY** full-locale dictionary (không hardcode copy trong component).
- Verdict: ĐẠT; preferences/account-scoping + safe-href/markdown-sanitize đúng luật untrusted-input.

## Nhóm 11 — `frontend/src/hooks/` + `frontend/src/lib/` + `frontend/*.config.ts` + `content/`

| Path | Nội dung | Loại |
|---|---|---|
| `src/hooks/use-global-shortcuts.ts` | Global keydown (Cmd+K xuyên input, còn lại skip trong input/textarea/contentEditable) | UI_ONLY — **WS30E-100** |
| `src/hooks/use-mobile.ts` | `useSyncExternalStore` matchMedia ≤767px, SSR snapshot false | UI_ONLY — **WS30E-101** |
| `src/lib/utils.ts` | `cn()` (clsx+tailwind-merge) + external link classes | UI_ONLY — **WS30E-102** |
| `src/lib/ime.ts` | IME composing guard + Safari composition-confirm Enter 50ms | UI_ONLY — **WS30E-103** |
| `playwright.{auth,real-backend,record,config}.ts` + `rstest.config.ts` | E2E (mock/real-backend/record/auth) + unit (Node vs happy-dom theo `.dom.test`) | TOOLING — **WS30E-104** (không phải runtime capability) |
| `content/` (brief nói 22) | **Không tồn tại** trong snapshot này | KHÔNG VERDICT được — cần DF khác kiểm tra |

## Tổng verdict

- **ĐẠT** cho toàn bộ `core/` (282 files): phân loại **~2/3 BACKEND_CONNECTED, ~1/3 UI_ONLY**; không phát hiện logic bypass (transport tập trung, error typed, untrusted-input qua allowlist, không hardcode secret).
- 2 điểm cần đối chiếu chéo: (a) `content/` 22 files không có trong source @5f513a64 — brief WS30E có thể chỉ nhầm sang `skills/` hoặc docs-site; (b) `frontend/src/core/` thực tế 282 files, không phải 196 — các workstream đếm file cần cập nhật mẫu số.
- Không thay đổi code (read-only đúng phạm vi).
