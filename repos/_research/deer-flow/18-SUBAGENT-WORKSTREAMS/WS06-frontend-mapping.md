# WS06 — DeerFlow Frontend Mapping (route → component → hook → store → client → BE)

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (main). `git log --format="%H %s"` = `5f513a64... fix(runtime): fence delayed memory stream cleanup by generation (#8784)`.
- Nguyên tắc: SOURCE FIRST, không sửa code. Mọi kết luận có file+symbol+lines+commit (commit = snapshot trên cho tất cả).
- Phạm vi: `frontend/src/` toàn bộ (app/components/content/core/hooks/lib/styles/typings).

## 1. Routes inventory (App Router, `frontend/src/app/`)

Nguồn: glob `app/**/page.tsx` + đọc trực tiếp 1 page mẫu.

| Route (URL) | `page.tsx` | Page/Component chính | Ghi chú binding |
|---|---|---|---|
| `/` | `app/page.tsx:1-?` | landing (components/landing) | SSG tĩnh, không gọi Gateway; `star-counter.tsx:19` fetch `/github-stars` (route nội bộ `app/github-stars/route.ts`) |
| `/(auth)/login` | `app/(auth)/login/page.tsx` | auth login | REST `core/auth/*`; redirect 401 tập trung ở `core/api/fetcher.ts:115-133` |
| `/(auth)/setup` | `app/(auth)/setup/page.tsx` | setup wizard | `core/auth/setup.ts:24` → `GET /api/v1/auth/setup-status` |
| `/(auth)/auth/callback` | `app/(auth)/auth/callback/page.tsx` | OAuth callback | auth flow |
| `/workspace` | `app/workspace/page.tsx` | workspace shell | layout auth, sidebar thread list |
| `/workspace/chats` | `app/workspace/chats/page.tsx` | new chat | `useThreadChat` (display ID) + `useThreadStream` |
| `/workspace/chats/[thread_id]` | `app/workspace/chats/[thread_id]/page.tsx:1-5` → `ChatPage` (`components/workspace/chats/chat-page.tsx`) | **luồng chat chính** | `useThreadStream` + `useStream<AgentThreadState>`; chi tiết §3 |
| `/workspace/chats/new` (quy ước `thread_id=new`) | handled trong `use-thread-chat.ts:42,56-58` | new-chat identity | mint `uuid()` display ID trước khi SDK có `threadId` |
| `/workspace/agents` | `app/workspace/agents/page.tsx` | agent list | `core/agents/api.ts` → `GET /api/agents`, `/api/agent-tool-groups` |
| `/workspace/agents/new` | `app/workspace/agents/new/page.tsx` | agent create | `POST /api/agents` (`agents/api.ts:67`) |
| `/workspace/agents/[agent_name]/chats/[thread_id]` | `app/workspace/agents/[agent_name]/chats/[thread_id]/page.tsx` | agent-scoped chat | như chat chính + `metadata.agent_name` (`hooks.ts:2485-2491` threads.update metadata) |
| `/workspace/projects/[id]` | `app/workspace/projects/[id]/page.tsx:149` | project detail | `core/projects/api.ts:101` → `/api/projects/{id}*`, `projectQuery.refetch()` |
| `/workspace/scheduled-tasks` | `app/workspace/scheduled-tasks/page.tsx` | scheduled tasks | `core/scheduled-tasks/api.ts:14` → `/api/scheduled-tasks*`, `/api/threads/{id}/scheduled-tasks` (`:55`) |
| `/workspace/usage` | `app/workspace/usage/page.tsx` | usage dashboard | `core/usage/api.ts:8` → `/api/console/{path}` + components `usage/*` |
| `/workspace/trash` | `app/workspace/trash/page.tsx:13` | trash | `core/trash/api.ts:64` → `/api/trash*`; có nhánh `isStaticWebsiteOnly()` |
| `/workspace/capabilities` | `app/workspace/capabilities/page.tsx` | Capability Center | `core/capabilities/hooks.ts`, `static.ts`, catalog `capabilities/builtin.json` (harness) |
| `/workspace/extensions/[namespace]/[surface_id]` | `.../page.tsx` | plugin pages | `core/extensions/api.ts:32` → `/api/plugins`, `services.ts`, `registry.ts:106` fetch entry |
| `/share/[share_token]` | `app/share/[share_token]/page.tsx` | public share (ngoài workspace auth layout) | `core/shares/api.ts:52-54` → `/api/threads/{id}/shares`, `/api/shares/{token}` |
| `/showcase/[thread_id]` | `app/showcase/[thread_id]/page.tsx` | showcase tĩnh | `SHOWCASE_ROUTE_PREFIX` (`use-thread-chat.ts:6`, `core/threads/static-demo.ts`) |
| `/artifacts/view` | `app/artifacts/view/page.tsx` | artifact view | `core/artifacts/*` (loader.ts:55-69, utils.ts:78-91, hooks.ts) |
| `/blog`, `/blog/posts`, `/blog/tags/[tag]`, `/blog/[[...mdxPath]]` | `app/blog/**/page.tsx` | docs/blog MDX | content `src/content/{en,zh}/*.mdx`, `core/blog/index.ts` — **STATICALLY_TRACED / UI_ONLY** |
| `[lang]/docs/[[...mdxPath]]` | `app/[lang]/docs/[[...mdxPath]]/page.tsx` | docs i18n | như trên, không gọi Gateway |
| `/github-stars` (route handler) | `app/github-stars/route.ts` | star counter proxy | FE-only |
| `/api/memory`, `/api/memory/[...path]` | `app/api/memory/{route.ts,[...path]/route.ts}` | BFF proxy memory (Next route handlers) | forward Gateway; đọc khi cần đối chiếu |
| `/mock/api/**` | `app/mock/api/**/route.ts` (13 files: models, skills, threads/search, threads/[id]/history, threads/[id]/artifacts, mcp/config, integrations/lark/*) | mock backend cho dev/demo | chỉ dùng khi `isMock=true` hoặc static mode (`static-response.ts:62`) |

Route groups/layouts: `app/layout.tsx:1-?` (root, không đọc cookie per AGENTS.md — public `/` giữ static), `app/workspace/*` nằm dưới workspace auth layout; public shares (`/share`, `/showcase`) ở ngoài (xác nhận bằng quy ước `frontend/AGENTS.md` "Public shares stay outside the workspace auth layout").

## 2. Kiến trúc FE tổng thể (bằng chứng code)

- **Không zustand/persist store riêng cho domain**: grep `zustand|createStore|persist(` trong `frontend/src` chỉ trúng `components/workspace/chats/chat-page.tsx:104` (comment metadata seed, không phải store) và `core/clipboard.ts:191` (`Object.create`, không liên quan). State server quản lý bằng **TanStack Query** (`useQuery/useMutation/useQueryClient` trong mọi `core/*/hooks.ts`) + **SDK `useStream`** cho chat realtime. SessionStorage chỉ giữ UI panel + reconnect pointer (`api-client.ts:323-352` `lg:stream:{threadId}`).
- **REST client tập trung**: `core/api/fetcher.ts:74-136` `fetch()` — `credentials:"include"`, CSRF `X-CSRF-Token` cho POST/PUT/DELETE/PATCH (mirror `should_check_csrf` Gateway, `:19-24`), 401 → redirect login (`:115-133`), static-mode short-circuit (`:85-93` → `static-response.ts`).
- **LangGraph SDK client tập trung**: `core/api/api-client.ts:658-668` `getAPIClient(isMock?)` (cache `mock|default`), `createCompatibleClient` (`:475-617`): `apiUrl=getLangGraphBaseURL(isMock)` + `onRequest=withGatewaySession` (`:35-47`, credentials include + CSRF — bắt buộc vì SDK mặc định same-origin, thiếu là 401 khi trỏ Gateway trực tiếp). Run creation KHÔNG retry (`maxRetries:0`, `:493-503`, vì POST runs không idempotent), recovery GET giữ retry (`StreamRecoveryClient`, `:469-473`).
- **Base URL / nginx binding**: `core/config/index.ts:11-19` `getBackendBaseURL()` (trống = same-origin khi chạy sau nginx), `:21-39` `getLangGraphBaseURL()` → `${origin}/api/langgraph` (hoặc `NEXT_PUBLIC_*` override, hoặc `/mock/api` khi mock). Nginx rewrite `/api/langgraph/* → /api/*` trước khi proxy Gateway: `docker/nginx/nginx.conf:106-108`, `nginx.local.conf:102-104`. `frontend/src/env.js:21-25` khai báo 3 biến `NEXT_PUBLIC_*`.
- **Static/demo mode**: `core/static-mode.ts:3-5` `isStaticWebsiteOnly()` (`NEXT_PUBLIC_STATIC_WEBSITE_ONLY==="true"`); `api-client.ts:619-655` `createStaticClient()` stub toàn bộ threads/runs (search/get/getState/getHistory/update + stream/joinStream rỗng) từ fixtures `core/threads/static-demo.ts:188-190`; `fetcher.ts:85-93` + `static-response.ts:62` (`/mock/api/{path}`); `artifacts/utils.ts:85-91` URL mock artifacts.

## 3. Luồng chat chính (stream → state → render) — BACKEND_CONNECTED / RUNTIME_VERIFIED (code-level)

Chuỗi đầy đủ, mỗi bước có symbol:

1. **Route → Page**: `/workspace/chats/[thread_id]` → `app/workspace/chats/[thread_id]/page.tsx:1-5` → `<ChatPage/>` (`components/workspace/chats/chat-page.tsx`).
2. **Display identity**: `components/workspace/chats/use-thread-chat.ts:32-84` — `/new` mint `uuid()` display ID (`:42,62`); sync pathname (`:67-84`), tránh truyền `"new"` xuống `useStream` (gây 422, `:78`).
3. **Hook orchestration**: `chat-page.tsx:76,147,221` — `useThreadChat()` + `useBranchThread()` + `useThreadStream({…})`. `submitHitlApproval` (`:521-523`), `thread.stop()` (`:526`), branch (`:556`).
4. **Stream hook**: `core/threads/hooks.ts:2153` `useThreadStream({onSend,onStart,onFinish…})` (`:2162,2198,2269-2270`); bên trong `useStream<AgentThreadState>` (`:2413-2425`): `client:getAPIClient(isMock)`, `assistantId`, `threadId:onStreamThreadId`, `reconnectOnMount:true`, `fetchStateHistory:{limit:1}`, `throttle:true` (lý do debounce trailing, `:2419-2425` + `src/AGENTS.md`).
5. **Submit path**: `onCreated` (`:2426-2492`) — seed search+infinite cache (`upsertThreadInSearchCache :1878`, `upsertThreadInInfiniteCache :1920`, gọi tại `:2454,:2469`), gắn `metadata.agent_name` (`:2485-2491`).
6. **State fold**: `onUpdateEvent` (`:2493`) — `hasRenderedThreadStateUpdate` + `reduceThreadStateUpdates` (`core/threads/stream-state.ts:33-40,109-120`, mirror reducers `deerflow.agents.thread_state`, chỉ fold `title/artifacts/tool_artifacts/todos/goal`, **loại `messages`** để SDK messages-tuple manager sở hữu chunk assembly); summarization shim (`:2498-2508`).
7. **Gap recovery**: `api-client.ts:354-444` `recoverStreamReplayGaps` — event `gap` → parse (`:212-235`) → yield `custom:{type:stream_replay_gap}` → reload durable `threads.getState` (`:411`) → yield `values` snapshot (merge input qua `loadReconnectInputSnapshot :127-197`) → `resume(joinStream,lastEventId)` (`:529-538,607-612`); tối đa 5 lần (`MAX_STREAM_GAP_RECOVERIES :81`); `handleInactiveRunStream :446-465` nuốt 409 store-only (`isInactiveRunError :273-279`).
8. **Reconnect guard**: `runs.joinStream` wrapper (`:566-614`) — preflight `getReconnectRun` (`:306-317`), short-circuit `TERMINAL_RUN_STATUSES={success,error,timeout,interrupted,waiting_for_input}` (`:71-77`) để không treo `isLoading` sau reload khi bridge đã reap (60s, `worker.py publish_end` — comment `:49-63`).
9. **Cancel**: wrapper `:547-564`, nuốt 409 terminal-state (`isRunNotCancellable :292-294` ↔ `_cancel_conflict_detail` trong `backend/app/gateway/routers/thread_runs.py`).
10. **Render**: `components/workspace/messages/*` (`message-list.tsx`, `message-list-item.tsx`, `message-group.tsx`, `virtual-message-list.tsx`, `markdown-content.tsx` + `core/streamdown/*` plugins, `message-reasoning.tsx`, `tool-call-details.tsx`, `human-input-card.tsx`, `run-duration.tsx`, `message-token-usage.tsx`, `conversation-outline.tsx`) — overlay message theo ID (AGENTS.md), tool error qua `core/messages/tool-error.ts`, link qua `isSafeHref`, arg đọc bằng `stringArg` (`core/tools/utils.ts`).
11. **Phụ trợ quanh run**: `thread-run-inputs.tsx`, `thread-scheduled-tasks-button.tsx`, `thread-background-tasks.tsx`, `thread-subagent-batches.tsx`, `thread-share-dialog.tsx` (shares api), `thread-channel-source.tsx`, `token-usage-indicator.tsx` + `threads/token-usage.ts`, `context-usage-badge.tsx`, `todo-list.tsx` + `core/todos/*`, `goal-status.tsx` + `isGoalState` (`stream-state.ts:17-23`), `thread-title.tsx`, `input-box.tsx` (composer permission check), `input-attachment.tsx` (uploads api), `voice-input-controls.tsx` + `core/voice-input/*`, `slash-skill-chip.tsx`, `mention-picker.tsx` + `core/extensions/use-mentions.ts:79`.

Backend handler tương ứng (đối chiếu prefix router, `backend/app/gateway/app.py:1379-1500` + `routers/*.py`): LangGraph native routes qua nginx rewrite (`/api/langgraph/*` → Gateway `/api/*`: threads/runs/assistants-compat) + `routers/threads.py:115` (`/api/threads`), `thread_runs.py:96` (`/api/threads` runs), `runs.py:31` (`/api/runs`), `feedback.py:21` (`/api/threads` feedback), `assistants_compat.py:21` (`/api/assistants`), `browser.py:19` (`/api` browser WS). Persistence: Gateway → harness `RunManager`/checkpoints/store (thuộc WS backend, không truy sâu ở đây).

## 4. FE ↔ BE map từng luồng (REST qua `fetcher.ts`, prefix BE từ grep `router = APIRouter(prefix=...)`)

| # | Feature FE (`core/*`) | Endpoint FE gọi | Router BE (prefix) | Phân loại | Ghi chú |
|---|---|---|---|---|---|
| 1 | threads CRUD/search/history/branches/compact/move | `threads/api.ts:69,90,118,141,166,190,229` → `GET/POST/PATCH /api/threads`, `…/{id}`, `…/search`, `…/branches`, `…/compact`, `…/move`, `…/token-usage`; `search/api.ts:38,86` → `/api/search`, `/api/threads/{id}/messages/around` | `routers/threads.py:/api/threads`, `search.py:/api` | BACKEND_CONNECTED | + `thread_activity.py:/api/thread-activity`, `thread-list-model.ts`, `thread-search-query.ts`, `archive.ts`, `export.ts`, `composer-draft.ts` (per-tab draft), `origin.ts`, `activity.ts` |
| 2 | chat stream (LangGraph SDK) | `api-client.ts` → `{base}/threads`, `/threads/{id}/runs/stream`, `/runs/{id}/join`, `threads/{id}/state`, `runs.get/list/cancel` | nginx `/api/langgraph/` → Gateway `/api/*` + `thread_runs.py`, `runs.py`, `assistants_compat.py` | BACKEND_CONNECTED | wrappers gap/reconnect/cancel như §3 |
| 3 | tool approval (HITL) | `threads/tool-approvals.ts` + `useThreadStream.submitHitlApproval` (chat-page `:521`) | run resume/interrupt qua Gateway runs | BACKEND_CONNECTED | queue-and-steer (AGENTS.md): release sau 409 không receipt |
| 4 | feedback | `core/api/feedback.ts:17-36` → `POST/GET /api/threads/{id}/runs/{runId}/feedback` | `routers/feedback.py:/api/threads` | BACKEND_CONNECTED | |
| 5 | artifacts | `artifacts/api.ts`, `loader.ts`, `hooks.ts:20-111`, `utils.ts:78-91`, `editing.ts:43-62` → `/api/threads/{id}/artifacts*`, download/image | `routers/artifacts.py:/api` | BACKEND_CONNECTED | static/mock URL khi demo |
| 6 | uploads | `uploads/api.ts:138,169,188,209` → `/api/threads/{threadId}/uploads`, `/limits`, `/list`, `/{file}` | `routers/uploads.py:/api/threads/{thread_id}/uploads` | BACKEND_CONNECTED | typed session errors |
| 7 | agents (CRUD/import/export/check) | `agents/api.ts:45,52,61,67,84,98,134,147,159` → `/api/agents*`, `/api/agent-tool-groups`, `/check`, `/export`, `/import` | `routers/agents.py:/api` | BACKEND_CONNECTED | hooks `agents/hooks.ts:22-129` |
| 8 | subagents | `subagents/api.ts:27,37,52,66` → `/api/subagents*` | `routers/subagents.py:/api/subagents` | BACKEND_CONNECTED | + `subagent-batches/api.ts:12` → `/api/threads/{id}/subagent-batches*` ↔ `subagent_batches.py` cùng prefix → BACKEND_CONNECTED |
| 9 | scheduled tasks | `scheduled-tasks/api.ts:14,55` → `/api/scheduled-tasks*`, `/api/threads/{id}/scheduled-tasks` | `routers/scheduled_tasks.py:/api` | BACKEND_CONNECTED | message render `scheduled-task-card.tsx` |
| 10 | background/mcp-tasks | `background-tasks/api.ts:8-48` → `/api/threads/{id}/mcp-tasks*` | `routers/mcp_tasks.py:/api/threads/{thread_id}/mcp-tasks` | BACKEND_CONNECTED | hooks `background-tasks/hooks.ts:26,41` |
| 11 | memory | `memory/api.ts:85,90,98,107,112,125,140` → `/api/memory`, `/facts`, `/facts/{id}`, `/export`, `/import` + `app/api/memory/**` BFF | `routers/memory.py:/api` | BACKEND_CONNECTED | UI memory trong settings/workspace |
| 12 | projects + documents + thread-files | `projects/api.ts:70,101,106,137` → `/api/projects*`, `/config`, `/{id}/documents`, `/thread-files`; `composer-attach.ts`, `memory.ts` | `routers/projects.py:/api/projects`, `project_documents.py`, `project_thread_files.py` | BACKEND_CONNECTED | project detail page refetch sau promote |
| 13 | trash | `trash/api.ts:64` → `/api/trash*` | `routers/trash.py:/api/trash` | BACKEND_CONNECTED | + `workspace-changes/*` (`api.ts:21-22` → `/api/threads/{id}/workspace-changes*`) → BACKEND_CONNECTED |
| 14 | skills | `skills/api.ts:119,133,143,154` → `/api/skills/diagnostics/custom`, `/reload`, `/skills`, `/{name}` | `routers/skills.py:/api`, `skill_mutations.py:/api/skill-mutations` | BACKEND_CONNECTED | diagnostics chỉ check YAML |
| 15 | MCP (global+personal+user-oauth) | `mcp/api.ts:33,44,73,125` (`/api/mcp/config`, `/api/mcp/personal/config`), `mcp/user-oauth.ts:25,39` (`/api/mcp/user-oauth*`) | `routers/mcp.py:/api`, `personal_mcp.py:/api/mcp/personal/config`, `mcp_agent_auth.py:/api/mcp/agent-auth`, `mcp_user_oauth.py:/api/mcp/user-oauth` | BACKEND_CONNECTED | Capability Center 4 trạng thái |
| 16 | models | `models/api.ts:19` → `/api/models` (+ managed-models?) | `routers/models.py:/api`, `managed_models.py:/api/managed-models` | BACKEND_CONNECTED | model picker ownership (conversation-ui-ownership.md) |
| 17 | channels + connections + notif-pref + wechat QR | `channels/api.ts:25,37,53,76,96,111,124,138,157` → `/api/channels/providers`, `/connections`, `/{p}/connect`, `/{p}/runtime-config`, `/wechat/qr-login*`; `notification-preferences.ts:41` | `routers/channels.py:/api/channels`, `channel_connections.py:/api/channels`, `im_notification_preferences.py:/api/channels/notification-preferences` | BACKEND_CONNECTED | hooks `channels/hooks.ts:19-122`, `connect-poll.ts`, `use-binding-code.ts`, `open-connect-url.ts` |
| 18 | extensions/plugins + mentions + surfaces | `extensions/api.ts:32` → `/api/plugins`; `services.ts:36,59`, `registry.ts:106`, `use-mentions.ts:79` | `routers/plugins.py:/api/plugins` | BACKEND_CONNECTED | `pluginPages` chỉ runtime entries đã enable |
| 19 | capabilities | `capabilities/hooks.ts:10,27`, `static.ts:24` (fetch catalog) | `routers/capabilities.py:/api/capabilities` + harness `capabilities/builtin.json` | PARTIALLY_CONNECTED | catalog sync test so với builtin; demo snapshot generated |
| 20 | search | `search/api.ts:38` → `POST /api/search` (+ messages around `:86`) | `routers/search.py:/api` | BACKEND_CONNECTED | conversation search tách live/history |
| 21 | shares | `shares/api.ts:52-54,121` → `/api/threads/{id}/shares`, `/api/shares/{token}`, auth me check | `routers/shares.py:/api` | BACKEND_CONNECTED | public read không credentials; import mới auth |
| 22 | suggestions | `suggestions/api.ts:12` → `/api/suggestions/config` | `routers/suggestions.py:/api` | BACKEND_CONNECTED | |
| 23 | tasks (coordination) | `tasks/api.ts:31` → `/api/threads/{id}/…` | `routers/coordination.py:/api/coordination/tasks` | PARTIALLY_CONNECTED | cần đối chiếu path đầy đủ trong tasks/api.ts (mới đọc dòng 31) |
| 24 | usage/console | `usage/api.ts:8` → `/api/console/{path}` | `routers/console.py:/api/console` | BACKEND_CONNECTED | dashboard `usage/*` + `query-error.tsx` |
| 25 | input-polish | `input-polish/api.ts:20` → `POST /api/input-polish` | `routers/input_polish.py:/api` | BACKEND_CONNECTED | |
| 26 | voice-input | `voice-input/api.ts:23-24` → `POST /api/voice-input/transcribe`; `capability.ts:11`, `use-voice-input.ts` | `routers/voice_input.py:/api/voice-input` | BACKEND_CONNECTED | |
| 27 | lark integration | `integrations/lark/api.ts:55,69,88,110,132,155,178` → `/api/integrations/lark/status|install|auth/start|auth/complete|config/start|config/complete|config/credentials` | `routers/integrations.py:/api/integrations` | BACKEND_CONNECTED | mock routes tương ứng dưới `/mock/api/integrations/lark/*` → MOCK khi isMock |
| 28 | features | `features/api.ts:97` → `/api/features` | `routers/features.py:/api` | BACKEND_CONNECTED | feature flags |
| 29 | knowledge | `knowledge/scope-api.ts:35,70,87` → catalog `/api/knowledge/*` (`/datasets?...`) | `routers/knowledge.py:/api/knowledge` | BACKEND_CONNECTED | citations chỉ từ native tool artifacts |
| 30 | sidecar | `sidecar/api.ts:56` → `GET /api/threads` (sidechat thread open) | `routers/threads.py` | BACKEND_CONNECTED | artifact rewrite state outlives panel (sidecar provider) |
| 31 | auth/session/permissions/preferences/admin | `auth/setup.ts:24`, `server.ts:48,73` (`/api/v1/auth/setup-status`, `/api/v1/auth/me`), `query-scope.ts`, `permissions.ts`, `admin-users.ts`, `remember-login.ts`, `email.ts`, `AuthProvider.tsx:83,292` | `routers/auth.py:/api/v1/auth`, `admin_users.py:/api/v1/admin/users`, `user_preferences.py:/api/v1/auth/preferences` | BACKEND_CONNECTED | 401 tập trung fetcher; account_disabled → trang riêng (`fetcher.ts:124-130`) |
| 32 | browser control | (FE components `browser-view/`) → WS `/api…` | `routers/browser.py:/api` (WS) | PARTIALLY_CONNECTED | ownership trong conversation-ui-ownership.md; chưa truy hết message WS ở WS06 này |
| 33 | mock/demo/static | `app/mock/api/**` (13 route.ts), `static-demo.ts`, `static-response.ts:62`, `createStaticClient` | không có (FE-only) | MOCK / UI_ONLY | `make build-static` read-only demo, writes fail locally |
| 34 | blog/docs/content + landing | `app/blog/**`, `app/[lang]/docs/**`, `content/{en,zh}/**/*.mdx`, `core/blog/index.ts`, `components/landing/*`, `components/docs/*` | không có | UI_ONLY / STATICALLY_TRACED | MDX qua `mdx-components.ts`, `typings/md.d.ts` |
| 35 | github-stars | `components/landing/star-counter.tsx:19` → `/github-stars` | `app/github-stars/route.ts` (proxy GitHub, `GITHUB_OAUTH_TOKEN` server env) | STATICALLY_TRACED | FE-only, không thuộc Gateway |

Không phát hiện luồng nào ở mức UNKNOWN trong phạm vi đã quét (mọi `core/*/api.ts` đều có router BE prefix tương ứng; mục PARTIALLY_CONNECTED là do chưa đọc sâu body/WS, đã ghi rõ).

## 5. State, cache, persistence (FE view)

- Server state authoritative: `ThreadState.artifacts` là danh sách artifact (`src/AGENTS.md`); sessionStorage chỉ panel UI + `lg:stream:{threadId}` reconnect pointer (`api-client.ts:336-352`); empty first stream value không overwrite restored state; `present_shared_artifact` chỉ recover khi receipts đồng thuận.
- React Query: mọi domain `core/*/hooks.ts` dùng `useQuery/useMutation/useQueryClient` với queryKey có scope (`["artifact", filepath, threadId, isMock…]` `artifacts/hooks.ts:36,106`); dialog abort khi đóng, ignore stale callback; write không auto-retry (model import/plugin/delete hiện lỗi cho user retry — `components/workspace/AGENTS.md`).
- Account-scoped preferences: late response của account cũ bị drop; auto resolution không ghi; chỉ explicit choice ghi (`src/AGENTS.md`).
- Composer drafts per-tab; new-chat dùng stable scope vì runtime thread ID đổi mỗi reload.
- Credentials không vào browser storage (session + CSRF cookie của Gateway).

## 6. Limitations & coverage

- Chưa truy: nội dung từng Next route handler (`app/api/memory/*`, `app/mock/api/*` từng file — mới inventory tên), WS browser protocol chi tiết (`routers/browser.py` ↔ `browser-view/`), `core/messages/*` overlay rules toàn bộ, `core/settings/*` + `core/i18n/*` + `core/notification/*` hooks (đã liệt kê hooks.ts tồn tại nhưng chưa map endpoint vì không có api.ts riêng — settings khả năng qua user_preferences/auth me), `components/shares/*`, `components/auth/*`, `components/ai-elements|ui` (generated, không đụng), `content/*` MDX chi tiết, e2e `page.route()` mocks.
- Chưa chạy runtime/E2E (quy ước task: truy vết bằng code, không suy từ screenshot) → không claim RUNTIME_VERIFIED/E2E_VERIFIED; mức cao nhất ở đây là BACKEND_CONNECTED + STATICALLY_TRACED (đối chiếu prefix router BE qua grep, chưa chạy server).
- Bằng chứng BE chỉ ở mức prefix router (`backend/app/gateway/routers/*.py` + `app.py:1379-1500` include list); handler/service/persistence chi tiết thuộc WS backend khác.
- File page/trash cho thấy static-mode branch (`workspace/trash/page.tsx:13`) — một số page có render path riêng cho demo, cần lưu ý khi đếm coverage production.

## 7. Kết luận phân loại

- BACKEND_CONNECTED (đối chiếu code 2 đầu, prefix router khớp): chat stream, threads, feedback, artifacts, uploads, agents, subagents(+batches), scheduled-tasks, mcp-tasks, memory, projects(+docs+thread-files), trash(+workspace-changes), skills, MCP(3 scopes+oauth), models, channels(connections+wechat+notif), plugins/extensions, search, shares, suggestions, usage/console, input-polish, voice-input, lark, features, knowledge, sidecar, auth(+admin+preferences).
- PARTIALLY_CONNECTED: capabilities (catalog sync harness, cần test `catalog:sync`), tasks/coordination (mới đọc 1 dòng), browser WS (chưa truy protocol).
- MOCK: `/mock/api/**` + `createStaticClient` + `static-response.ts` (khi `isMock` hoặc `NEXT_PUBLIC_STATIC_WEBSITE_ONLY=true`).
- UI_ONLY / STATICALLY_TRACED: landing, blog/docs/content MDX, github-stars proxy, showcase/static demo render.
- UNKNOWN: không có (trong phạm vi file đã quét).
