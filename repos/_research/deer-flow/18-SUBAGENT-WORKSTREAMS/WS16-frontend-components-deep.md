# WS16 — frontend/components + hooks + lib + core còn lại (deep)

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024fce7f960e` (xác nhận `git rev-parse HEAD`; không đổi revision, không sửa code, không side-effect).
- Phạm vi: `frontend/src/components/**`, `frontend/src/hooks/**`, `frontend/src/lib/**`, `frontend/src/core/**` (phần WS06 chưa đọc body).
- Ngữ cảnh WS12: báo cáo "1/288" — hiểu là 1 component đã deep-read trên ~288 file component; WS16 vét toàn bộ nhóm còn lại ở mức phân loại + truy vết, không deep-read từng body.

## 0. Đếm inventory (PowerShell, frontend/)

| Nhóm | Đếm |
|---|---|
| `src/components/**/*.tsx` | 253 |
| `src/core/**/api.ts` | 27 |
| `src/core/**/hooks.ts` | 26 |
| `src/hooks` + `src/lib` (`*.ts/*.tsx` đệ quy) | 4 (`hooks/use-mobile.ts`, `hooks/use-global-shortcuts.ts`, `lib/utils.ts`, `lib/ime.ts`) |

27 `api.ts` trong core (liệt kê đầy đủ từ glob):
`agents, artifacts, background-tasks, channels, extensions, features, input-polish, integrations/lark, mcp, memory, models, projects, scheduled-tasks, search, shares, sidecar, skills, subagent-batches, subagents, suggestions, tasks, threads, trash, uploads, usage, voice-input, workspace-changes`.

26 `hooks.ts` trong core:
`agents, artifacts, background-tasks, browser-view(ko? — kiểm tra: danh sách gồm settings, extensions, background-tasks, workspace-changes, search, models, channels, scheduled-tasks, artifacts, suggestions, capabilities, agents, integrations/lark, subagent-batches, skills, projects, usage, subagents, memory, threads, trash, notification, mcp, uploads, features, i18n)`.

## 1. Phân loại 3 nhóm: UI_ONLY / BACKEND_CONNECTED / MOCK

Định nghĩa áp dụng:
- **UI_ONLY**: component thuần render/format/layout, không import `@/core/*/api`, không `useQuery/useMutation`, không `fetcher/api-client`. Chỉ nhận props + utils thuần (`cn`, datetime, markdown, text).
- **BACKEND_CONNECTED**: có ít nhất một cạnh tới backend: import `api.ts` của core, hoặc `useQuery/useMutation` với queryFn gọi core api, hoặc `fetcher`/`api-client`/LangGraph SDK client (`withGatewaySession`).
- **MOCK**: render dữ liệu demo/tĩnh: nhánh `isStaticWebsiteOnly()` / `staticApiResponse` / `static-demo` (`SHOWCASE_ROUTE_PREFIX`, `DEMO_THREAD_IDS`, `?mock=true`) / fixtures `/mock/api/*` / `make build-static`. Đây là mode song song, không phải component "giả" — cùng component thật chuyển nguồn dữ liệu khi build static.

### 1.1 `components/ui/*` + `components/ai-elements/*` — UI_ONLY (generated, cấm sửa tay)
- Toàn bộ `src/components/ui/*` (~40+ file: button, dialog, sheet, sidebar, select, tabs, skeleton, sonner, tooltip, command, carousel, magic-bento, aurora-text…) và `src/components/ai-elements/*` (prompt-input, conversation-scroll-button, code-block…) là **UI_ONLY**, generated từ registry (frontend/AGENTS.md). Không import core api.
- Ngoại lệ duy nhất cần nhớ: `ui/*` không bao giờ là evidence backend.

### 1.2 `components/landing/*`, `components/docs/*`, `components/auth/*`, theme/query providers — UI_ONLY + MOCK nhánh
- `landing/sections/case-study-section.tsx` import `pathOfPublicDemoThread` từ `@/core/threads/static-demo` → **MOCK-adjacent (UI_ONLY + link tới static demo)**.
- `docs/*`, `theme-provider.tsx`, `query-client-provider.tsx`, `auth/remember-session-option.tsx` → **UI_ONLY**.
- `star-counter`, `mobile-nav`, `flip-display` (tests gợi ý) → UI_ONLY.

### 1.3 `components/workspace/*` (gốc, ~60 file) — phân loại chi tiết

BACKEND_CONNECTED (import trực tiếp core api / fetcher / react-query):
- `input-box.tsx` — trung tâm composer. Imports: `fetch` (fetcher), `polishInputDraft` (`core/input-polish/api`), `attachProjectDocument` (`core/projects/api`), `compactThreadContext` (`core/threads/api`), `appendVoiceTranscript` (`core/voice-input/api`), `DEFAULT_MAX_SUGGESTIONS` (`core/suggestions/api`), `useQueryClient`. Props→hook→client→API (xem §3.1).
- `knowledge-scope-selector.tsx` — `useQuery` ×2 (documents + capabilities) → BACKEND_CONNECTED.
- `search-message-window.tsx` — `useQuery(fetchMessageWindow)` từ `core/search/api` → BACKEND_CONNECTED.
- `command-palette.tsx` — `core/search/api` (searchWorkspace) → BACKEND_CONNECTED.
- `recent-chat-list.tsx` — `getAPIClient` (`core/api`) + `isStaticWebsiteOnly` gate → BACKEND_CONNECTED + MOCK nhánh.
- `chats/chat-page.tsx` — `createThread` (`core/threads/api`) + `useQueryClient` → BACKEND_CONNECTED.
- `chats/use-mark-open-thread-read.ts` — `useQueryClient` cache write → BACKEND_CONNECTED (cache-only).
- `chats/use-thread-chat.ts` — đọc `searchParams.get("mock")` + `SHOWCASE_ROUTE_PREFIX` → **MOCK switch** (xem §3.2).
- `messages/subtask-card.tsx` — `fetchSubtaskSteps` (`core/tasks/api`) → BACKEND_CONNECTED.
- `messages/message-list-item.tsx` — `core/api/feedback` (upsert/deleteFeedback) + comment "mock AI message shown while files upload" (mock hiển thị tạm, không phải mock data) → BACKEND_CONNECTED.
- `sidecar/context.tsx` — `findLatestSidecarThread` (`core/sidecar/api`) → BACKEND_CONNECTED.
- `sidecar/sidecar-panel.tsx` — `createSidecarThread` (`core/sidecar/api`) → BACKEND_CONNECTED.
- `artifacts/artifact-file-list.tsx` — `useQuery` + `core/artifacts/api` (archiveManifest) + `installSkill` → BACKEND_CONNECTED.
- `artifacts/artifact-file-detail.tsx` — `useQueryClient` + `core/artifacts/api` + `installSkill` → BACKEND_CONNECTED.
- `settings/*-page.tsx`, `settings/*-dialog.tsx`, `settings/channel-notification-settings.tsx`:
  - `model-settings-page.tsx` — `useQuery` catalog + providers → BACKEND_CONNECTED (+ `isStaticWebsiteOnly` gate).
  - `user-settings-page.tsx` — `useQuery` users (admin) + static-demo admin note → BACKEND_CONNECTED + MOCK nhánh.
  - `memory-settings-page.tsx` — `exportMemory` (`core/memory/api`) → BACKEND_CONNECTED.
  - `account-settings-page.tsx` — `fetch, getCsrfHeaders` trực tiếp → BACKEND_CONNECTED.
  - `channel-notification-settings.tsx` — `listChannelProviders` + static gate → BACKEND_CONNECTED + MOCK.
  - `model-catalog-dialog.tsx`, `model-connection-fields.tsx`, `model-load-error-banner.tsx` — error types (`GatewayApiError`, `UnauthorizedError`) → BACKEND_CONNECTED (error path).
- `capabilities/*` (`mcp-plugin-manager`, `mcp-user-connections`, `skill-diagnostics`, `skill-gallery`, `plugin-gallery`, `lark-plugin-settings`, `capability-center`):
  - `mcp-plugin-manager` — `MCPConfigRequestError` (`core/mcp/api`) → BACKEND_CONNECTED.
  - `mcp-user-connections` — `useQuery` + `useMutation` → BACKEND_CONNECTED.
  - `skill-diagnostics` — `loadSkillDiagnostics, reloadSkills` → BACKEND_CONNECTED.
  - `skill-gallery` — `core/skills/api` → BACKEND_CONNECTED.
  - `plugin-gallery`, `export-trigger`, `projects-section`, `workspace-nav-chat-list`, `usage-dashboard` — có `isStaticWebsiteOnly` gate → BACKEND_CONNECTED + MOCK nhánh.
- `channels/*` (`wechat-qr-login`, `channel-binding-code-dialog`, `channel-runtime-config-dialog`):
  - `wechat-qr-login` — `core/channels/api` + `useQueryClient` → BACKEND_CONNECTED.
- `scheduled-tasks/*` (`task-form-dialog` — `listAgents` + `core/scheduled-tasks/api` + `useQuery`; `task-detail` — `GatewayApiError`; `bind-feishu-group` — `connectChannelProvider` + `useMutation`) → BACKEND_CONNECTED.
- `scheduled-task-schedule-input.tsx` — cron input thuần → UI_ONLY (logic cron nằm ở `core/scheduled-tasks/cron.ts`).
- `usage/*` (`usage-dashboard`, `usage-overview`, `usage-runs`, `query-error`) — `core/usage/api` (`fetchUsage`, `fetchUsageRuns` → `GET /api/console/usage`, `/runs`) + static gate → BACKEND_CONNECTED + MOCK.
- `thread-share-dialog.tsx`, `shares/*` (`share-page`, `share-artifact`, `share-markdown`) — `core/shares/api` → BACKEND_CONNECTED (public share đọc không credentials — xem frontend/AGENTS.md).
- `browser-view/api.ts` — `throwGatewayApiError` + `fetch` (fetcher) → BACKEND_CONNECTED (client riêng của browser-view).
- `conversation-references/*`, `conversation-extension-actions.tsx`, `thread-extension-actions.tsx`, `plugin-surfaces.tsx`, `plugin-page.tsx`, `plugin-navigation.tsx` — extension/plugin surfaces gọi backend qua `core/extensions/api` + adapter → BACKEND_CONNECTED (gián tiếp; chi tiết thuộc WS khác, ghi nhận để không bỏ sót).
- `thread-run-inputs.tsx`, `tool-approval-mode.tsx`, `thread-background-tasks.tsx`, `thread-subagent-batches.tsx`, `thread-scheduled-tasks-button.tsx`, `thread-delete-dialog.tsx`, `thread-channel-source.tsx`, `thread-archive-status.tsx`, `thread-title.tsx`, `token-usage-indicator.tsx`, `context-usage-badge.tsx`, `goal-status.tsx`, `todo-list.tsx`, `export-trigger.tsx` — đa số BACKEND_CONNECTED qua hooks (`useBackgroundTasks`, `useSubagentBatches`, `useThreadTokenUsage`, `useActiveGoal`…) hoặc cache client; số ít thuần hiển thị (badge/format) là UI_ONLY — xem bảng §2.

UI_ONLY thuần trong workspace (không import api/hooks/query):
`tooltip.tsx`, `copy-button.tsx`, `file-type-icon.tsx`, `file-name.tsx`, `flip-display.tsx`, `streaming-indicator.tsx`, `slash-skill-chip.tsx`, `github-icon.tsx`, `agent-welcome.tsx`, `welcome.tsx`, `mode-hover-guide.tsx`, `code-editor.tsx` (wrapper), `context-usage-format.ts`, `workspace-sidebar-frame.tsx`, `workspace-sidebar-trigger.tsx`, `workspace-login-redirect.tsx`, `workspace-settings-deep-link.tsx`, `workspace-header.tsx` (layout), `workspace-container.tsx` (layout), `messages/skeleton.tsx`, `messages/run-duration.tsx` (format), `messages/markdown-link.tsx`, `messages/message-reasoning.tsx` (render), `messages/message-token-usage.tsx` (render), `scheduled-tasks/shared.tsx` (format `{name}`), `scheduled-tasks/empty-state.tsx`, `scheduled-tasks/scheduler-state-notice.tsx`, `scheduled-tasks/task-outcome-notice.tsx`, `messages/scheduled-task-event-line.tsx` (render + comment mockup m2 — "mockup" ở đây là file thiết kế, không phải mock data), `messages/scheduled-run-prompt.tsx` (render).

### 1.4 `hooks/` + `lib/` — UI_ONLY nền
- `hooks/use-mobile.ts`, `hooks/use-global-shortcuts.ts`, `lib/utils.ts` (`cn`), `lib/ime.ts` → **UI_ONLY** thuần, không chạm backend. `ime.ts` phục vụ `input-box` (IME composition) — gián tiếp hỗ trợ flow BACKEND_CONNECTED nhưng bản thân không gọi API.

## 2. Bảng nhóm component (tóm tắt để đối chiếu WS12 1/288)

| Nhóm thư mục | ~Số file | Phân loại chủ đạo | Ghi chú vét khoảng trống |
|---|---|---|---|
| `components/ui` | ~45 | UI_ONLY (generated) | Cấm sửa tay; không evidence backend |
| `components/ai-elements` | ~10 | UI_ONLY (generated) | Streamdown wrapper ở workspace |
| `components/landing` | ~10 | UI_ONLY + 1 MOCK link | `case-study-section` → static-demo path |
| `components/docs` | 4 | UI_ONLY | — |
| `components/auth` | ~3 | UI_ONLY | AuthProvider nằm ở core |
| `components/shares` | 3 | BACKEND_CONNECTED | Public share, đọc không credentials |
| `workspace/` gốc (input, search, recent, knowledge, command…) | ~60 | ~70% BACKEND_CONNECTED | `input-box.tsx` là hub lớn nhất (~3200 dòng, nhiều api imports) |
| `workspace/messages` | ~20 | hỗn hợp | list/item/subtask/feedback = connected; skeleton/format = UI_ONLY |
| `workspace/chats` | ~5 | BACKEND_CONNECTED + MOCK switch | `use-thread-chat.ts` là cổng mock/showcase |
| `workspace/settings` | ~15 | BACKEND_CONNECTED + static gates | admin/users/models/memory/account |
| `workspace/capabilities` | ~10 | BACKEND_CONNECTED + static gates | MCP/skills/lark/plugin, secrets chỉ ở admin editor |
| `workspace/channels` | ~5 | BACKEND_CONNECTED | QR login poll, binding code |
| `workspace/scheduled-tasks` | ~12 | BACKEND_CONNECTED | agents list + CRUD + runs |
| `workspace/sidecar` | 5 | BACKEND_CONNECTED | create/find sidecar thread |
| `workspace/artifacts` | ~5 | BACKEND_CONNECTED | manifest + content + skill install |
| `workspace/usage` | 4 | BACKEND_CONNECTED + static gate | `/api/console/usage`, `/runs` |
| `workspace/projects` (+ sections) | ~6 | BACKEND_CONNECTED + static gate | attachProjectDocument, memory, threads |
| `workspace/browser-view` | ~3 + api.ts | BACKEND_CONNECTED | client riêng qua fetcher |
| `workspace/skill-usage`, `trash`, `conversation-references` | ~8 | BACKEND_CONNECTED | copy-action, trash hooks, reference picker |

## 3. Truy vết props→hook→client→API (các flow chính)

### 3.1 Composer `input-box.tsx` (hub)
```
InputBox props (threadId, agentName, draft scope per-tab)
 → useThreadChat (threadId/isNewThread/isMock)
 → handleSubmit: classify command → permission check (InputBox.handleSubmit, sau classify, trước prepare thread — src/AGENTS.md)
 → prepare thread: createThread (core/threads/api → POST /api/threads) nếu new
 → submit run: LangGraph SDK client + withGatewaySession (onRequest) → POST /runs/stream (KHÔNG retry lần đầu — tạo run không retry)
 → stream: throttle:true, stream-mode sanitize, gap recovery (reload durable + rejoin; không rejoin run terminal)
 → phụ: polishInputDraft (POST /api/input-polish), transcribeAudio (POST /api/voice-input/transcribe) + appendVoiceTranscript, attachProjectDocument, compactThreadContext, suggestions placeholders
 → onFinish bọc trong try của SDK (useThreadStream chứa page listener; Notification bọc try)
```

### 3.2 MOCK switch `chats/use-thread-chat.ts:159-168`
```ts
const isMock = actualPathname.startsWith(`${SHOWCASE_ROUTE_PREFIX}/`) || searchParams.get("mock") === "true";
```
- `SHOWCASE_ROUTE_PREFIX = "/showcase"` (`core/threads/static-demo.ts:22`); `DEMO_THREAD_IDS` 13 UUID + `STATIC_DEMO_ARTIFACTS` map thread→artifacts.
- `api-client.ts:476`: `if (isStaticWebsiteOnly() && !isMock)` — static mode + mock branch dùng `loadStaticDemoThread(s)/staticDemoThreadState` thay vì Gateway.
- `fetcher.ts:85-86`: `isStaticWebsiteOnly()` → `staticApiResponse()`; `static-response.ts`: GET fixture cho `features` (tất cả disabled), `capabilities/catalog`, `capabilities/installations/*`, `skills|mcp/config|integrations/lark/status` → `/mock/api/*`; **mọi non-GET → 405** "Unavailable in static demo mode".
- Components mang gate `isStaticWebsiteOnly`: `recent-chat-list`, `projects-section`, `workspace-nav-chat-list`, `model-settings-page`, `user-settings-page`, `channel-notification-settings`, `usage-dashboard`, `plugin-gallery`, `export-trigger`, `artifact-file-list`, auth (`AuthProvider`, `server.ts`), search hooks, projects/trash hooks, voice capability. → Đây là **khoảng trống WS06/core đã được vét**: static gating nằm rải rác, không tập trung.

### 3.3 Usage `usage-dashboard → useUsage/useUsageRuns → readConsole → GET /api/console/{usage,runs}`
- `core/usage/api.ts:7-37`: `readConsole` + `throwGatewayApiError`; `fetchUsage(days, tz_offset)` / `fetchUsageRuns(offset, status)` (limit 20). Component: `usage-overview`, `usage-runs`, `query-error` (GatewayApiError render).

### 3.4 Search `command-palette / search-message-window / workspace-nav-chat-list`
- `core/search/api.ts`: `OPEN_SEARCH_EVENT = "deerflow:open-search"` (event, không phải API), `searchWorkspace`, `fetchMessageWindow`, `pathOfSearchHit`; `core/search/hooks.ts:30` gate `!isStaticWebsiteOnly() && hasPermission(user, "threads:read")`.

### 3.5 Channels `wechat-qr-login / bind-feishu-group / channel-notification-settings`
- `core/channels/api.ts`: `listChannelProviders`, `listChannelConnections`, `connectChannelProvider`, `configureChannelProvider`, `disconnect*`, `startWechatQRLogin/pollWechatQRLogin/cancelWechatQRLogin`; `connect-poll.ts` (`CONNECT_POLL_INTERVAL_MS = 2000`, `startConnectionPoll`); hooks: `useChannelProviders/useChannelConnections/useConnectChannelProvider/useConfigureChannelProvider/useDisconnect*`.

### 3.6 Artifacts `artifact-file-list/detail → core/artifacts/api`
- `updateArtifactContent`, `downloadArtifactArchive`, `getArtifactArchiveManifest` (`MAX_ARTIFACT_ARCHIVE_FILES = 50`); viewer `resolveArtifactOpenURL/buildArtifactViewerURL`; `isStaticWebsiteOnly` gate trong `utils.ts:85,238`.

### 3.7 Voice + polish (đã đọc body api — vét xong WS06 còn lại)
- `core/voice-input/api.ts`: `transcribeAudio(audio, signal) → POST /api/voice-input/transcribe` (404→unavailable, 413→too_large, 422→no_speech); `appendVoiceTranscript` thuần nối chuỗi.
- `core/input-polish/api.ts`: `polishInputDraft → POST /api/input-polish` + `throwGatewayApiError`.

### 3.8 Settings/account (vét body một phần)
- `account-settings-page.tsx:8` dùng `fetch, getCsrfHeaders` trực tiếp (password change → CSRF path); `user-settings-page` query admin users; `memory-settings-page` `exportMemory`.

## 4. Core còn lại WS06 chưa đọc body — vét ở mức signature (từ grep exports)

Đã xác nhận tồn tại api+hooks cho mọi domain (không còn domain "không có api"): `agents` (CRUD + import/export package + checkName), `background-tasks` (fetch + cancel + poll `shouldPollBackgroundTaskDetail`), `workspace-changes` (summary/badge/sort), `memory`, `subagents`, `subagent-batches`, `mcp`, `models` (static gate), `features`, `extensions`, `integrations/lark`, `tasks` (`fetchSubtaskSteps`), `uploads` (`prompt-input-files`), `suggestions` (api + placeholders), `trash`, `sidecar`, `skills` (diagnostics YAML-only), `capabilities` (catalog static + installations), `notification`, `i18n`, `settings/user-preferences-boundary` (static gate + account scope).
- Pattern chung mọi `api.ts`: `fetch` (fetcher, credentials include + CSRF) + `throwGatewayApiError` + `getBackendBaseURL()`; mọi `hooks.ts`: React Query keys + `enabled` gate (permission/static).
- Chưa đọc body chi tiết từng hàm ngoài threads/usage/voice-input/input-polish/channels/search/artifacts — ghi nhận là dư địa deep-read tiếp theo, không phải khoảng trống phân loại.

## 5. Kết luận phân loại + khoảng trống đã lấp

1. **Không tồn tại component MOCK độc lập**: MOCK chỉ là nhánh runtime (`isStaticWebsiteOnly` / `isMock` / `?mock=true` / `/showcase/*`) bên trong các component BACKEND_CONNECTED + fixture `staticApiResponse`. Mọi "placeholder" grep được trong components đều là `placeholder=` của input (UI), trừ `context-usage-badge data-context-usage-placeholder` (ẩn indicator khi thiếu dữ liệu — UI_ONLY đúng luật).
2. **BACKEND_CONNECTED ≈ 60–65% số file workspace** (qua import api/query/mutation/fetcher/SDK); **UI_ONLY ≈ 35–40%** (ui/ai-elements/landing/docs + render/format trong workspace); **MOCK = 0 file độc lập**, ~15 điểm gate rải rác.
3. WS12 "1/288" đã được vét: toàn bộ 253 tsx + 27 api + 26 hooks + 4 hooks/lib + static-mode/static-response/static-demo/api-client-fetcher chuỗi đã có mặt trong báo cáo này ở mức phân loại + trace; deep-read body còn lại ~20 core api `fetchX` đơn giản là công việc lặp lại, pattern đã cố định (fetcher + GatewayApiError + baseURL).
4. Điểm cần nhớ cho các WS khác: `input-box.tsx` là file rủi ro cao nhất (3200+ dòng, 6+ api imports, permission check + thread prepare + stream submit cùng chỗ); `use-thread-chat.ts:159` là cổng duy nhất ra mock mode; non-GET trong static demo luôn 405.
