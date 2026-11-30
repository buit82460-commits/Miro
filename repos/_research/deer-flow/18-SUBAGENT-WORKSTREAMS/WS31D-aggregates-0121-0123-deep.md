# WS31D — Deep-aggregate DF-CAP-0121 / 0122 / 0123 (fe-core-rest, fe-components-rest, migrations-scripts-rest)

- Source: `C:\Miro\repos\deer-flow` @ `5f513a64` (fix runtime fence delayed memory stream cleanup #8784)
- Input: `05-CAPABILITIES\capabilities.jsonl` — DF-CAP-0121 (fe-core-rest), DF-CAP-0122 (fe-components-rest), DF-CAP-0123 (migrations-scripts-rest) + báo cáo gốc WS30E / WS30F / WS30G
- Phương pháp: READ-ONLY. Body-read trực tiếp các file nền tảng; quét `export` + endpoint toàn bộ nhóm còn lại; đối chiếu WS30E/F/G. Không sửa code.
- Đếm thực tế tại snapshot:
  - `frontend/src/core/`: 43 subdirs (~200 files .ts/.tsx, không tính locales/AGENTS) — WS30E đếm 282 files/44 dirs (gồm cả tests/locales/config), brief nói 196 → WS30E giải thích chênh lệch.
  - `frontend/src/components/`: ui (~40) + ai-elements (14) + workspace (~200 incl. subdirs) + auth/docs/landing/shares (~25).
  - `frontend/src/app/`: ~45 route files (workspace/*, (auth)/*, share/*, artifacts/view, mock/api/*, blog, showcase, api/memory, github-stars).
  - migrations: 67 files versions/ (0001…0064, có trùng prefix) — khớp WS30G.
  - scripts/: 45 files root + wizard/ (4) + wizard/steps/ (5: `__init__` + llm/search/execution/channels); `scripts/setup_wizard.py` orchestrator.
  - backend/scripts/: 13 files; `.agent/skills/`: 4 dirs; `tests/skills/`: 24 test files + loader + requirements.

---

## PART A — DF-CAP-0121: fe-core-rest (frontend/src/core/ + hooks/ + lib/)

### A1. Transport + config + static mode (`core/api/`, `core/config/`, `core/static-mode.ts`)

| File | Body đã đọc — cơ chế chi tiết |
|---|---|
| `core/api/api-client.ts` | `withGatewaySession(url, init)`: SDK `onRequest` hook — ép `credentials:"include"` (SDK mặc định same-origin nên cross-origin Gateway 401 nếu thiếu), mint `X-CSRF-Token` từ live cookie cho state-changing methods, share `readCsrfCookie` + `STATE_CHANGING_METHODS` với `fetcher.ts`. Terminal-run short-circuit trước `joinStream` (success/error/timeout/interrupted/waiting_for_input) vì bridge bị reap sau 60s → block forever + kẹt `isLoading`. `StreamReplayGapError` + `recoverStreamReplayGap` (reload durable state, rejoin ≤5 lần). `createStaticClient` cho demo tĩnh. |
| `core/api/fetcher.ts` | REST `fetch()` wrapper: CSRF double-submit + `credentials:include` + auto-redirect `/login` on 401 (trừ `account_disabled`). SSR-safe. |
| `core/api/stream-mode.ts` | Ép chat stream về `messages-tuple/updates/custom`, cấm `streamResumable`, throw khi gặp mode không hỗ trợ (fail-fast thay vì default `values` giấu bug). |
| `core/api/errors.ts`, `feedback.ts`, `index.ts`, `static-response.ts` | `GatewayApiError` typed (status+code+detail); `POST /api/threads/{id}/runs/{run}/feedback`; fixture response cho static demo. |
| `core/config/index.ts` | `getBackendBaseURL()` / `getLangGraphBaseURL()` từ env, fallback `/api/langgraph` qua nginx rewrite. |
| `core/static-mode.ts` | `isStaticWebsiteOnly()` — công tắc demo tĩnh: toàn bộ REST/LangGraph thay bằng fixture local, write fail local. |

### A2. Threads (`core/threads/` — 19 files)

| File | Store/hook → API flow |
|---|---|
| `types.ts` | `AgentThreadState` (title/messages/artifacts/tool_artifacts/todos/goal/goal_outcome/applied_run_inputs) + `AgentThreadContext` (model/thinking/plan_mode/subagent/reasoning_effort/tool_approval_mode/agent_name) + `unread` marker. |
| `api.ts` (body-read 61–120+) | `fetchThreadTokenUsage` → `GET /api/threads/{id}/token-usage` (403/404 → null); `branchThreadFromTurn` → `POST .../branches {message_id, message_ids[], title?}`; `patchThreadMetadata` → `PATCH /api/threads/{id}` (chỉ subset meaningful — PATCH không trả `values`/`interrupts`); `createThread` → `POST /api/threads`; `moveThreadToProject` → `POST .../move`; `compactThreadContext` → `POST .../compact`; `searchThreadsByArchive` → `POST /api/threads/search`. |
| `stream-state.ts` (body-read) | `reduceThreadStateUpdates`: fold `updates` frame theo reducer backend (`merge_todos`/`merge_goal`) — **loại trừ `messages`** (SDK messages-tuple sở hữu chunk assembly). `goal_outcome` không fold qua `updates` (chỉ worker clear). Null = "node không chạm", empty list = clear显式. |
| `hooks.ts` | `useThreadStream`: submit/stop/branch/HITL-approve; queue & steer run-inputs (giữ run + run-input sau 409/không chắc chắn); subtask backfill; message-window paging (`/messages/page`). |
| `run-inputs.ts` (body-read) | `fetchRunInputState` → `GET .../inputs {items[], active_run_id}`; `submitRunInput` → `POST .../runs/{run}/inputs` (JSON, hoặc FormData khi có files); `changeRunInput` → `POST .../inputs/{id}/retry` / `DELETE .../inputs/{id}`. Mode `queue\|steer`. |
| `tool-approvals.ts` (body-read) | `useToolApprovalFeature` (gate `/api/features.tool_approval`, stale 60s); `fetchToolApprovals` → `GET .../tool-approvals` → `{requests: HitlApprovalRequest[], grantCount}`; `submitLiveApproval` → `POST .../runs/{run}/tool-approvals/{req}` (đòi `transport:"live"` + run_id); `revokeThreadGrants` → `DELETE .../tool-approvals/grants`; `combineNativeApprovals` gộp multi-request (intersect `allowed_decisions`). |
| `thread-branch-tree.ts` (body-read) | `flattenThreadBranches`: projection lineage an toàn — chỉ parent đã load + cùng pinned-partition sở hữu con; missing/malformed/cross-pin/self-parent/cycle → top-level (không bao giờ giấu conversation). Sort: pinned trước, rồi group-recency. |
| `activity.ts` (body-read toàn bộ 411 dòng) | `GET /api/thread-activity?cursor&limit=200` poll 15s (`refetchInterval`, no-background, refetchOnFocus, retry:false). Seed-once cursor; `applyThreadActivity` pure: relevant = `origin_kind !== null`; `readChanged = read_version > local`. Invalidate thread-lists + scheduled-tasks (khi origin=schedule). `POST /api/threads/{id}/read` + debounce 1s (`useMarkThreadRead`); optimistic patch `unread`; `read_version` jump >+1 → refetch (read từ device khác). Reset state khi sidebar unmount (đổi account). `invalid_cursor` 422 → reseed. |
| `composer-draft.ts` (body-read) | `deerflow:composer-draft:v1:{user}:{agent}:{thread}` trong **sessionStorage per-tab**; version-gated; `retireSentComposerDraft` chỉ xóa khi text trùng đã gửi (tránh xóa nhầm draft mới); `resolveComposerDraft` hạ skill bị disable thành `/skill text`. |
| `message-order.ts`, `origin.ts`, `token-usage.ts`, `archive.ts`, `export.ts`, `thread-list-model.ts`, `thread-search-query.ts`, `utils.ts`, `static-demo.ts`, `index.ts` | Thứ tự message stable-ID; `origin_kind` (schedule/IM/extension/server); token usage by_model/by_caller + context usage; archive/delete; export đọc **mọi persisted page** (loaded window + compacted checkpoint đều thiếu); infinite-list model + search query; `pathOfThread()` (encode agent+thread); static-demo fixture loader. |

**API gọi ra từ nhóm threads**: `POST/GET/PATCH /api/threads`, `.../{id}/token-usage|branches|move|compact|read|inputs|runs/{run}/inputs(+/retry)|tool-approvals(+/grants)|messages/page`, `GET /api/thread-activity`, `POST /api/threads/search`.

### A3. Messages (`core/messages/` — 13 files)

| File | Cơ chế |
|---|---|
| `human-input.ts` (body-read 915 dòng) | `HumanInputRequest` v1/v2 (free_text/single_choice/choice_with_other/**form=v2-only**, binding version/mode cứng), `parseHumanInputRequest` validate strict (options non-empty dedup, fields required-type check, **RESERVED_FIELD_NAMES** chống `__proto__`/constructor). `HitlApprovalRequest` (approve/approve_thread/edit/reject, `allowed_decisions` intersect, v2 đòi `args`+`args_schema`); `createHitlApprovalResponses` atomic (null khi thiếu decision/edit-args/grant). `parsePythonStringDict` (Python repr → JSON, escapes/octal/hex). `deriveHumanInputThreadState`: answered-map + latestOpen; legacy-fallback: human text đóng **request mới nhất chưa trả lời** (không đóng hàng loạt). `buildHumanInputFormSubmissionValue`: summary + `[values: {...JSON}]` (chống ambiguity separator). |
| `derived-state.ts` | `MessageGroup` union 7 loại (human / assistant:processing / assistant / present-files / clarification / subagent / scheduled-task); overlay history–checkpoint–live **by message ID**; tool-call args đọc qua `stringArg` (không render object thô → React throw). |
| `tool-error.ts` | Phân loại lỗi từ structured status, không đoán từ text. |
| `tool-result.ts`, `tool-detail-preview.ts`, `model-control.ts`, `run-duration.ts`, `usage.ts`, `usage-model.ts`, `conversation-outline.ts` (chapters khi ≥5 turns), `workspace-change-anchor.ts` (1 run → 1 anchor), `artifact-archive.ts` | Token attribution per-turn/subagent; run-scoped badge neo theo run; outline; artifact archive manifest. |

### A4. Models (`core/models/` — 13 files)

| File | Cơ chế |
|---|---|
| `api.ts` | `GET /api/models` (list), `POST /api/models/resolve` (task/turn/conversation scope). |
| `reasoning.ts` (body-read) | **Reader duy nhất** của reasoning contract: `getReasoningCapabilities` (contract `reasoning` → fallback legacy booleans deprecated); `resolveReasoningEffort` (legacy giữ generic-values; contract map alias → default); `getResolvedMode` (clamp: no-thinking model không flash-required). |
| `control.ts`, `use-model-control.ts` | Per-thread model + effort override; resolve scope task/turn/conversation. |
| `favorites.ts`, `favorites-store.ts`, `recent.ts`, `use-model-favorites.ts` | Favorites per-user-per-browser localStorage; recent. |
| `catalog.ts`, `hooks.ts`, `types.ts` | Contract projection `ModelReasoningCapabilities` (thinking/effort/history/source legacy\|contract). |
| `management.ts` | Admin CRUD: whitelist field (không post source metadata/`has_api_key`); draft credential chỉ ở editor memory; blank key giữ saved, remove gửi empty key; probe abortable; save/toggle → invalidate `MODELS_QUERY_KEY` + admin catalog. |

### A5. Skills / Subagents / Batches / Tasks / Todos

| Nhóm | File → API flow |
|---|---|
| `skills/` (8f: api, hooks, slash, usage, export, error-detail, type, index) | `GET /api/skills`, `POST /api/skills/reload`, `GET .../diagnostics/custom` (chỉ check YAML syntax), `POST /api/skills/install` + `/install/upload` (**100MB cap**, lockstep backend `_MAX_SKILL_ARCHIVE_UPLOAD_BYTES`), `GET /api/skills/custom/{path}` export + handoff download. `/slash` regex + reserved names (composer commands only; skills qua `@`); `SkillRequestError` + security findings format. |
| `subagents/` (api, hooks, types, index) | Managed CRUD (builtin/config/managed source). |
| `subagent-batches/` (body-read) | `fetchSubagentBatches` → `GET .../subagent-batches?limit=20`; items (offset/limit/status) → `.../{batch}/items`; detail → `.../items/{pos}`; `controlSubagentBatch` → `POST .../{batch}/{pause\|resume\|cancel}`; progress + evidence + export results URL; capability gate `fetchSubagentBatchesCapability`. |
| `tasks/` (api, context, lifecycle, steps, presentation, subtask-*) | `Subtask` (status/stopReason capped/token-turn-loop/model_length, steps full history backfill #3779, result brief+sha256, token usage); `messageToStep/eventsToSteps/mergeSteps`; `SubtaskStep` = 1 assistant-turn (kind ai + tool-calls) hoặc 1 tool result (kind tool) — `messageToStep` mirror backend `subagent.step` shaping cho live `task_running` event. |
| `todos/` | `Todo` trong thread state — render-only, không API riêng. |

### A6. Scheduled-tasks (`core/scheduled-tasks/` — 19 files)

CRUD full (`GET/POST/PATCH/DELETE /api/scheduled-tasks`, pause/resume/trigger/delete, renew): `fetchScheduledTasks/Task`, `fetchThreadScheduledTasks` → `GET /api/threads/{id}/scheduled-tasks`; events → `GET /api/threads/{id}/scheduled-task-events?limit`; schedule types once/cron/interval (cron preset + weekday + timezone, `scheduler.min_once_delay_seconds` từ features); stop conditions (maxRuns/endAt/goal); goal verdict enum (missingEvidence/needsUserInput/externalWait/…); run history pagination; notification-groups binding-code (wecom/qq…); recipes (trending/news/issues/weekly); lifecycle event lines render trong chat gốc. Mọi failure qua `GatewayApiError` + localized copy (`errors.ts` + `error-toast.tsx`).

### A7. Artifacts + Uploads

| Nhóm | Cơ chế |
|---|---|
| `artifacts/` (19f) | api (update content, archive download ≤50 files, manifest); `editing.ts` (body-read): `ArtifactDraftState` (baselineContent/baselineSha256/draftContent/conflict), `reconcileArtifactDraft` (ETag guard — sha khác + draft đã sửa → conflict; **truncated preview cấm làm baseline**), `canEditOpenedArtifact` (chỉ `mnt/user-data/outputs/`, code-file, không write/skill/mock, có revision, không static). `delimited-preview` (CSV parse **trong worker**, bounded + cancel stale + timeout, record-separator explicit); `html-assets` sandbox; `download` (buffer cap 64MB, binary preview 25MB); `selection/selection-dom` (rewrite flow, artifact-rewrite state outlives panel — giữ source-range/revision trong sidecar provider); `reading-state`, `draft-context`, `loader` (Content-Range parse), `viewer`, `utils` (`resolveArtifactURL`, mock path khi static). |
| `uploads/` (6f, grep exports) | `uploadFiles` → `POST /api/threads/{threadId}/uploads`; `getUploadLimits` → `.../uploads/limits`; `listUploadedFiles` → `.../uploads/list`; `deleteUploadedFile` → `DELETE .../uploads/{file}`. `file-validation.ts`: client pre-validate (max_files/size/total_size), chặn `.app` macOS bundle. `attachment-upload-session.ts` (body-read): `AttachmentUploadSession` — per-file status machine (pending/uploading/uploaded/failed/cancelled), `AttachmentUploadError` typed (inactive/thread_changed/not_ready/failed, giữ per-file cause), deactivate abort. `hooks.ts`: `useUploadLimits/Files/UploadedFiles/Delete/OnSubmit`. |

### A8. Agents / Channels / MCP / Capabilities / Extensions / Features / Lark

| Nhóm | API flow |
|---|---|
| `agents/` (api, feature-cache, hooks, types, index) | `GET/POST /api/agents`, `GET .../{name}`, `GET .../{name}/export`, `POST .../import`, `PATCH/PUT/DELETE .../{name}`, `GET .../check?name=`; `useAgentsApiEnabled` gate + **feature-cache fail-open** (outage `/api/features` không giấu UI đang chạy; transient outage không flip disabled→enabled). |
| `channels/` (body-read api.ts) | `channelsUrl = /api/channels…`: `listChannelProviders` → `GET /providers`; `listChannelConnections` → `GET /connections`; connect/configure/disconnect; WeChat QR login (start/poll/cancel); `connect-poll` 2s; binding-code hooks; `notification-preferences` (provider×event matrix `POST /api/channels/notification-preferences`); provider-state; open-connect-url. |
| `mcp/` (body-read api.ts) | Scope `deployment` → `/api/mcp/config`, `user` → `/api/mcp/personal/config`; load/update config + server CRUD + enable toggle + user-oauth + icon validation (2MB/100k chars) + parse definition errors; `MCPConfigRequestError.isAdminRequired` (403). |
| `capabilities/` | Catalog copy/static/demo-json; install/uninstall hooks per adapter. |
| `extensions/` (grep 34 exports) | `fetchFrontendExtensions` → queryKey `["frontend-extensions"]` (+user.id), `staleTime/gcTime: Infinity`, no-refetch; `loadFrontendExtensions` + `activeFrontendExtensions`; `mountSurface` (body-read): Shadow DOM (scope styles, **không phải privilege** — packages là admin-trusted), AbortController lifecycle, wrap `requestBackend/callBackend/openConversation` với abort-signal; `services.ts` (`conversationText`, `latestVisibleAnswer`, `openConversation`, `showMessage` toast); `mentions.ts` (MAX 16, parse + search); `pages.ts` (`pluginPages` = enabled runtime entries); `asset-module` dynamic import; `artifact-previews` (Office preview thuộc extension contract); `registry` icon map; `documentation` (bundled doc + localize). |
| `features/` (body-read api.ts) | `GET /api/features`: voice_input{enabled,max_audio_bytes,max_duration}, run_inputs, tool_approval{enabled,default_mode,allowed_modes}, agents_api, browser_control, mcp_tasks, subagent_batches{enabled,repository_available,worker_running,max_running}, conversation_references, knowledge_base, scheduled_tasks{available,running,tool_enabled,group_notifications,min_interval}, thread_activity. |
| `integrations/lark/` | api/cache/hooks/types — cache + hooks riêng cho Lark. |

### A9. Knowledge / Memory / Search / Projects / Shares / Trash / Sidecar / Suggestions

| Nhóm | API flow |
|---|---|
| `knowledge/` | Scope selection (all\|datasets+documents), retrieval catalog paging, provider capabilities, `collectKnowledgeSources` **chỉ từ native tool artifacts** (message text không tạo source; excerpt plain-text). |
| `memory/` (body-read api.ts head + AGENTS.md) | `GET/POST /api/memory`, `GET/DELETE /api/memory/facts/{id}`, `POST /api/memory/facts`, `GET /api/memory/export`, `POST /api/memory/import`; `normalizeUserMemory`; **mutation thành công cancel exact `["memory"]` query trước khi cache response** (chống read cũ undo edit). |
| `search/` | `POST /api/search` + filters; `GET /api/threads/{id}/messages/around`; `OPEN_SEARCH_EVENT`; giữ historical window tách live stream. |
| `projects/` (body-read api.ts head) | `GET /api/projects/config`, `GET/POST /api/projects`, `.../{id}` (+suffix docs/thread-files/memory), upload/promote dedup (200 dedup-hit vs 201 created), documents shelf (byte limit + conflict/reload), memory tab, config gate. |
| `shares/` (body-read) | zod schemas (link/artifact/conversation); `sourceURL = /api/threads/{id}/shares`, `shareURL = /api/shares/{token}`, artifact URL rewrite qua manifest; list/create/revoke/read/fork; **read ngoài auth layout**, auth chỉ khi import. |
| `trash/` | `GET /api/trash…` (documents list), list/restore/purge/empty, conflict + not-found errors, 100/page. |
| `sidecar/` (body-read) | `createSidecarThread` → `POST /api/threads {metadata: SIDECAR_METADATA_KEY}` + **in-flight coalesce per parentThreadId** (chống double-click tạo duplicate); `findLatestSidecarThread` via search client; context build (referenced-message/parent-conversation); sidecar ẩn khỏi primary list. |
| `suggestions/` | config load + template placeholder; `GET /api/threads/{id}/suggestions`. |

### A10. Settings / Auth-surface / Background-tasks / Usage / Misc

| Nhóm | Cơ chế |
|---|---|
| `settings/` | `LocalSettings` + per-thread model/effort override; `PreferencesSync` (zod, account-scoped, legacy unscoped không upload, explicit-choice-only writes); `reportUiLocale` → sync `locale`. Hooks: `store`, `local`, `user-preferences`, `user-preferences-boundary`, `preferences-sync`. |
| `auth/` (14f) | admin-users, permissions (+contract test kép backend), gateway-config zod, setup, remember-login, next-path, query-scope context, static-user/auth-disabled. |
| `background-tasks/` | fetch/detail/cancel `.../mcp-tasks` (per-thread); `shouldPollBackgroundTaskDetail` + active-status sets. |
| `usage/` | summary + runs filter + format (`/api/usage`…). |
| `voice-input/` | `transcribeAudio` → `POST {backend}/api/voice-input/transcribe`; `capability` feature-detect; `use-voice-input` (MediaRecorder phases + Ctrl+M). |
| `input-polish/` | polish API. |
| `workspace-changes/` | fetch + diff summary/sort/badge (`GET /api/threads/{id}/…`). |
| `conversation-references/` | index + metadata (gate `features.conversation_references`). |
| `citations/sources`, `notification/` (body, hooks), `blog/`, `todos`, `dom/render-activity`, `utils/` (datetime/files/json/markdown/text/uuid), `tools/utils` (`stringArg`), `streamdown/` (fences/mermaid/plugins/preprocess/safe-children — config render Markdown chung), `clipboard.ts` | Render/safety/format toolkit. |
| `i18n/` | en-US + zh-CN, `Translations` ~2000+ dòng (khóa cho mọi domain), locale detect/normalize/cookie, client context + server helper. |

### A11. `src/hooks/` + `src/lib/` + `frontend/*.config.ts`

`use-global-shortcuts.ts` (Cmd+K xuyên input, còn lại skip trong input/textarea/contentEditable); `use-mobile.ts` (useSyncExternalStore matchMedia ≤767px, SSR false); `lib/utils.ts` (`cn()` clsx+tailwind-merge); `lib/ime.ts` (IME composing guard + Safari confirm Enter 50ms). Configs: playwright (auth/real-backend/record/config) + rstest (Node vs happy-dom theo `.dom.test`).

---

## PART B — DF-CAP-0122: fe-components-rest (components/* + app/*)

### B1. Workspace chat/composer (`components/workspace/chats/`, `input-box.tsx`, `messages/`)

- `chat-box.tsx` + `chat-page.tsx` + `use-thread-chat.ts`: khung 3-panel `ResizablePanelGroup` (chat | artifact | browser — **chung 1 group, không tách branch**), stream qua LangChain SDK `BaseStream` (`messages/context.ts`), `withGatewaySession` bắt buộc mọi SDK client.
- `input-box.tsx` (~131KB, lớn nhất): composer — POST run/stream (`/api/threads/{id}/…`), `suggestions`, **permission check trong `handleSubmit` sau classify command, trước prepare thread/clear draft**, mention/commit, slash-picker (composer commands only, skills qua `@`).
- `messages/` (17f): message-group/list(-item)/virtual-list/markdown-content(-link)/tool-call-details/reasoning/token-usage/run-duration/human-input-card/knowledge-scope-summary/conversation-outline/scheduled-run-prompt/scheduled-task-card/scheduled-task-event-line/subtask-card/skeleton/context — overlay by message-ID, 1 message-2 renderer, tool-error từ structured status, link qua `isSafeHref`/`UnsafeLink`.
- Panel phụ: `command-palette`, `conversation-references/*` (gate `features.conversation_references`), `mentions/*` (commit text trước restore focus, cùng tick), `citations/*` (chỉ native artifacts), `changes/*` (badge+panel), `message-details/*`, `thread-*` (archive/delete/share/channel-source/background-tasks/subagent-batches/run-inputs/title), `thread-list-virtualizer`, `recent-chat-list`, `search-message-window`, `conversation/thread-extension-actions`, `export-trigger`, `goal-status(+helpers)`, `todo-list`, `streaming-indicator`, `token/context-usage-indicator/badge/format`, `knowledge-scope-selector` (useQuery capabilities), `slash-skill-chip`, `mode-hover-guide`, `tool-approval-mode`, `code-editor(+extensions)`, `copy-button`, `file-name/type-icon`, `gateway-offline-banner(+helpers)/fallback` (probe `/api/v1/auth/me`), `workspace-sidebar*/nav/frame/trigger`, `workspace-container/header/login-redirect`, `overscroll`, `move-to-project-menu`, `plugin-navigation/surfaces/page`, `welcome`, `input-attachment` (render qua `AttachmentUploadSession`), `thread-run-inputs`, `thread-share-dialog`, `thread-subagent-batches`, `thread-title/archive-status/delete-dialog`, `thread-scheduled-tasks-button`, `thread-background-tasks`, `thread-channel-source`, `thread-extension-actions`, `use-active-goal`, `use-thread-archive-action`, `flip-display`, `github-icon`, `tooltip`, `workspace-settings-deep-link`, `voice-input-controls` (phase idle/recording/stopping, Ctrl+M), `goal-status`, `todo-list`.
- → **WS30F-001** Workspace 3-panel chat shell + streaming + permission-gated composer — BACKEND_CONNECTED.

### B2. Settings (`workspace/settings/` — 20f + index)

`settings-dialog.tsx` + `settings-dialog-store.ts` + `settings-dialog-host.tsx` (**abort request khi đóng dialog, ignore late-callback sai user/thread**); pages: user/appearance/account/notification/memory/model/channels/subagent/about(+about.md/content); `model-settings-page` + `model-catalog-dialog` + `model-connection-fields` (đổi destination → clear credential draft; blank key giữ saved, remove gửi empty key); `user-settings-page` (preferences scoped theo account, late-response account cũ bị drop); agent dialog persist `PUT /api/agents/{name}`; `channel-notification-settings`; `settings-section`; `subagent-settings-helpers`.
→ **WS30F-002** — BACKEND_CONNECTED.

### B3. Channels / integrations (`workspace/channels/` 9f + settings pages + mock Lark)

`workspace-channels-list`, `channel-binding-code-dialog` (GatewayApiError), `channel-runtime-config-dialog`, `channel-provider-icon` (+`buzz-provider-icon`), `wechat-qr-login` + `wechat-qr-completion` (QR flow, invalidate queryClient), `bind-feishu-group`, `channel-scheduled-updates`; `mock/api/integrations/lark/*` (auth start/complete, config start/complete/credentials, install, status).
→ **WS30F-003** binding/management UI — BACKEND_CONNECTED; **WS30F-004** Lark mock set — UI_ONLY fixture.

### B4. Artifacts (`workspace/artifacts/` — 12f + routes)

`artifact-viewer/trigger/file-list(useQuery archiveManifest)/file-detail(useQueryClient)/file-preview` + `artifact-table-preview` (CSV worker, bounded + cancel stale + timeout, record-separator explicit) + `artifact-download-button` (handoff ≠ saved — **không báo stored**) + `plugin-artifact-preview` (Office thuộc extension contract) + `markdown-preview-plugins` + `use-artifact-selection` + `context` (rewrite state outlives panel — giữ source-range/revision trong sidecar provider). URL qua `resolveArtifactURL(frame.screenshot, threadId)`. Routes `app/artifacts/view/*` + `app/share/*` (read-only share, rewrite file-link qua manifest, auth chỉ khi import).
→ **WS30F-005** — BACKEND_CONNECTED.

### B5. Voice input

`voice-input-controls.tsx` + `core/voice-input/*`: button phase idle/recording/stopping, Ctrl+M, Tooltip; `transcribeAudio()` → `POST {backend}/api/voice-input/transcribe` qua `core/api/fetcher`; `use-voice-input` + `capability` (feature-detect, unsupported → disabled + tooltip).
→ **WS30F-006** — BACKEND_CONNECTED (UI_ONLY khi browser không hỗ trợ).

### B6. Scheduled/background tasks

`workspace/scheduled-tasks/` (12f: task-list/form-dialog/detail/run-row/delete-dialog/empty-state/notification-group/renew-limits-dialog/scheduler-state-notice/outcome-notice/shared) + `messages/scheduled-task-card` + `scheduled-task-event-line` + `scheduled-run-prompt` + `thread-background-tasks` + `thread-scheduled-tasks-button` + `scheduled-task-schedule-input` + route `app/workspace/scheduled-tasks/page.tsx`.
→ **WS30F-007** — BACKEND_CONNECTED.

### B7. Skills / Capability Center / plugins

`workspace/capabilities/` (17f): `capability-center/card`, `extension-gallery/detail`, `plugin-gallery/directory/adapters/icon*.tsx`, `plugin-catalog.ts` (source `capabilities/builtin.json` trong harness; demo snapshot generated + unit test so sánh), `mcp-plugin-manager`, `mcp-user-connections` (useQuery/useMutation), `lark-plugin-settings`, `skill-gallery/diagnostics` (`queryKey ["skill-diagnostics", userId]`, **chỉ check YAML syntax**, không diễn giải parser wording)/`export-dialog`/`presentation/usage`. Quy ước: installed/enabled/credential-configured/auth-verified 4 state riêng; provider identity từ catalog metadata; secrets ở admin editor, view khác đọc safe projection; icon chỉ PNG data-URL bounded (remote URL/SVG không render); `pluginPages` = enabled runtime entries. `workspace/skill-usage/*` (panel/menu/copy-action/snapshot-markdown/source-label — label không cấp quyền, backend re-check registry + agent allowlist). `workspace/agents/*` (gallery/card/capability-selection/settings-dialog/helpers, installation-IDs null=all/[]=none, submit delta). Routes: `workspace/capabilities`, `workspace/agents/*`, `workspace/extensions/[namespace]/[surface_id]`. Mock `app/mock/api/skills` + `mock/api/mcp/config`.
→ **WS30F-008** — BACKEND_CONNECTED.

### B8. Models picker/catalog

`model-picker-content.tsx` + `model-load-error-banner.tsx` (UnauthorizedError → refetch) + `settings/model-catalog-dialog` + mock `app/mock/api/models`. Auto model/mode resolution không write account; chỉ explicit user choice mới write.
→ **WS30F-009** — BACKEND_CONNECTED (mock UI_ONLY).

### B9. Uploads / attachments

`input-attachment.tsx` (render qua `AttachmentUploadSession`: subscribe/snapshot, uploading/uploaded, cancel/retry/remove) + `core/uploads/*` (`POST /api/threads/{threadId}/uploads`, `GET .../limits`, `GET .../list`, `DELETE .../{file}`; typed session errors giữ per-file cause). Office worker budget trong file-preview-ownership doc.
→ **WS30F-010** — BACKEND_CONNECTED.

### B10. Browser live view (`workspace/browser-view/` — 9f + AGENTS.md)

`browser-view-panel.tsx` (486 dòng): live screencast qua `use-browser-stream.ts` (**mỗi socket attempt có handshake deadline riêng**, backoff bounded, `closedReason = handshake_timeout|connection_failed`, giữ failure visible khi retry, clear khi open/disable/đổi thread); `api.ts` (body-read): `navigateBrowser` → `POST /api/threads/{id}/browser/navigate`; `browserStreamURL` (+seedUrl, SSRF-screened server-side, same-origin fallback qua nginx); `keyboard.ts` (`decideBrowserKeyInput`, IME-aware), `frame-buffer.ts`, `context.tsx` (pushFrame/openPanel/close), `browser-trigger.tsx`. Input mapping object-contain letterbox, wheel listener native non-passive.
→ **WS30F-011** — BACKEND_CONNECTED.

### B11. Projects / trash / usage / sidecar

`workspace/projects/*` (documents/memory/threads sections + `projects-section`; memory promotion so sánh saved instructions, disable khi unsaved, refetch sau promote) + route `projects/[id]`; `workspace/trash/trash-view` + route; `workspace/usage/*` (dashboard/overview/runs/query-error) + route; `workspace/sidecar/*` (panel/trigger/context/reference-attachments/artifact-rewrite-review); `workspace/chats/*` (chat-box/page/providers/use-chat-mode/use-thread-chat/use-mark-open-thread-read).
→ **WS30F-012** — BACKEND_CONNECTED.

### B12. `ui/` + `ai-elements/` (UI_ONLY, generated)

~40 primitives + 14 AI elements. AGENTS.md: **generated từ registries — sửa bằng regenerate, manual edit mất khi update**. Wrapper behaviour ở workspace, config shared `core/streamdown`.
→ **WS30F-013** — UI_ONLY.

### B13. auth / shares / docs / landing / app routes

- `components/auth/remember-session-option` + `app/(auth)/*` (layout/login/setup/auth/callback) — session/CSRF cookie, Gateway probe — BACKEND_CONNECTED.
- `components/shares/*` + `app/share/[share_token]` + `share/layout` — read ngoài auth layout; rewrite link qua manifest — BACKEND_CONNECTED (read).
- `components/docs/*` + `app/[lang]/docs/*` + `app/blog/*` — static/MDX — UI_ONLY.
- `components/landing/*` (header/hero/footer/sections/case-study/community/sandbox/skills/whats-new/post-list/star-counter/mobile-nav/progressive-skills-animation) + `app/page.tsx` + `app/layout.tsx` (no cookies, no chat styles → `/` static) — UI_ONLY.
- `app/workspace/*` (page/layout/chats + [thread_id] + agents + capabilities + projects + scheduled-tasks + trash + usage + extensions) + `workspace-content.tsx` (Server Component: cookies sidebar_state, QueryClientProvider, UserPreferencesBoundary, ExtensionPageBootstrap, SidebarProvider, GatewayOfflineBanner, CommandPalette, SettingsDialogHost, Toaster) — BACKEND_CONNECTED.
- `app/api/memory/*` (proxy tới Gateway) — BACKEND_CONNECTED; `app/mock/api/*` (models/skills/mcp/threads/history/search/artifacts/lark/*) + `github-stars` + `showcase/*` + `artifacts/view/*` — UI_ONLY/fixture.
→ **WS30F-014** (auth/share/shell/memory-proxy — BACKEND_CONNECTED) + **WS30F-015** (landing/docs/blog/mock/showcase — UI_ONLY).

---

## PART C — DF-CAP-0123: migrations + scripts + skills + suites

### C1. Migrations catalog (67 files, chain = `down_revision`, không phải numeric prefix)

- Pattern chung: `safe_add_column/safe_drop_column` (idempotent helpers), nullable + no server-default, `batch_op.create_index`, guard after_create kép (revision + metadata). Chuỗi chain theo `down_revision`; 3 cặp trùng prefix: `0019_projects`/`0019_thread_incarnations`, `0023_run_change_seq`/`0023_user_preferences`, `0049_run_inputs`/`0049_run_producer_fencing`; `0025_repair_run_change_seq` sinh ra để sửa insertion 0023 (#5516).
- **10 files phi-DDL (logic dữ liệu/trigger/PG-catalog)** — body/grep xác minh (`UPDATE|DELETE|INSERT INTO|DROP TRIGGER|pg_index` chỉ trúng đúng các file này):
  - `0004_run_ownership` — UPDATE dedupe active runs/thread (giữ newest theo created_at DESC, run_id tiebreak, mark error + message) trước unique index `uq_runs_thread_active`. PHI-DDL.
  - `0007_scheduled_run_active_index` — UPDATE dedupe status trước one-active-occurrence unique index. PHI-DDL.
  - `0013_mcp_task_notifications` — UPDATE backfill `event_version=1` cho terminal rows (completed/failed/cancelled, pending, version 0). PHI-DDL hẹp.
  - `0015_scheduled_task_enqueue` — 3× UPDATE downgrade-safe (queued→interrupted, skip↔enqueue, launching→queued + clear lease). PHI-DDL.
  - `0018_oauth_identity_pg_partial` — SELECT `indpred` từ `pg_index` (read-only introspection) cho PG partial predicate. PHI-DDL read-only.
  - `0029_scheduler_agent_tasks` — UPDATE unmet→failed. PHI-DDL.
  - `0034_run_event_seq_watermark` — `INSERT…SELECT MAX(seq) GROUP BY thread_id` (aggregate seed). PHI-DDL.
  - `0043_runtime_im_notices` — UPDATE COALESCE backfill (source_kind/source_key) + **DELETE orphans** (`task_id IS NULL OR task_run_id IS NULL`) — destructive nhưng WHERE hẹp, hợp lệ theo docstring.
  - `0049_run_producer_fencing` — DROP TRIGGER/FUNCTION PG producer guard (no historical backfill). PHI-DDL (PG trigger DDL).
  - `0050_history_seed_authority` — guard alter (host history-seed authorization). PHI-DDL.
  - (WS30G liệt kê 0058 vào phi-DDL qua `DELETE scope='delegated'` fence — grep tại snapshot chỉ thấy DELETE ở 0043; 0058 được ghi nhận theo WS30G, không phát hiện thêm DELETE nào khác ngoài 0043.)
- 57 files còn lại mechanical DDL (baseline stamp → channel-origin head 0064): WS30G-001…067 catalog đầy đủ; ĐẠT.
- Verdict C1: ĐẠT — backfill/dedupe/seed/guard đều có điều kiện hẹp, phù hợp docstring + migrations AGENTS.md (idempotent helpers, nullable-no-default, dedupe-trước-unique).

### C2. Setup wizard (7 files + steps)

`setup_wizard.py` (body-read): orchestrator 5 steps (LLM → search/fetch → execution → channels → write), non-interactive guard (exit 1 + hướng dẫn edit tay), reconfigure prompt, ghi `config.yaml` + `.env` (+copy từ `.env.example` nếu chưa có). `wizard/providers.py` (body-read dataclass): `LLMProvider` (name/display/description/use/models/default/env_var/package/api_key_field/extra_config/vision-overrides/model_omitted_config/sandbox_env_vars…) với `extra_config_for()` (per-model vision override + omit keys — không mutate shared), `WebProvider`; 27 LLM + 13 search + 10 fetch presets (theo WS30G). `wizard/ui.py`: ANSI menu, arrow-key raw-mode (termios/tty), number fallback, `ask_*` primitives. `wizard/writer.py` (body-read): `CHANNEL_CONNECTION_PROVIDERS` 7 (telegram/slack/discord/feishu/dingtalk/wechat/wecom); `read_env_file`/`write_env_file` (merge in-place, giữ comment/format; update key tại chỗ, append key mới); `write_config_yaml` minimal + channel_connections enable map. `steps/llm.py` (body-read): chọn provider → model (default index) → base_url prompt → thinking-support prompt (cho generic OpenAI-compatible) → key/secret. `steps/search.py` (reuse key khi trùng env_var), `steps/execution.py` (Local vs Container sandbox; bash chỉ khi container; write tools default on), `steps/channels.py` (multi-choice 7 IM providers).
→ WS30G-101…108 — ĐẠT, data-driven, không side-effect ngoài 2 file output đã khai báo.

### C3. Operator toolchain (`scripts/*.py|*.sh`, `backend/scripts/`, `backend/debug.py`)

- `scripts/` root (45 files): check.py/check.sh (repo checks), check_agent_guidance.py, check_extension.py, check_label_declarations.py, ci_changed_scopes.py, configure.py (non-interactive config), detect_*.py + scan_changed_blocking_io.py (static approx), detect_uv_extras.py, dev_multi_instance(.py/.sh — IM channels disabled trừ khi hỏi), docker.sh, doctor.py (không echo credentials, resolve đúng config path qua harness), dotenv_exports.py, export_claude_code_oauth.py, load_memory_sample.py, nginx*.sh, pnpm.py (launcher theo os.name), review_changed_public_skills.py, sandbox-memory-profile/mode, setup-sandbox.sh, skill_review_waivers.py (waiver từ base revision, blocker không waiver), support_bundle.py (no secrets, `{DEER_FLOW_HOME}` mask), sync_*.py, tool-error-degradation-detection.sh, verify_versions.sh, wait-for-port.sh → WS30G-109, ĐẠT (header/AGENTS-level, không audit sâu ngoài phạm vi).
- `backend/scripts/` (13 files): `record_gateway.py` (hermetic gateway + LangChain callback capture → JSONL, dùng bởi Playwright record config), `run_replay_gateway.py` (hermetic replay + seed router test-only `DEER_FLOW_ENABLE_TEST_SEED=1`), `run_producer_fencing.py` (offline PG producer fencing — yêu cầu `--all-gateways-stopped`, lỗi không lộ credentials), `migrate_agents_to_db.py` (file→db one-shot, idempotent skip), `migrate_memory_markdown.py` (JSON facts → Markdown, lazy-read đã có, CLI preview/audit multi-user), `migrate_user_isolation.py` (legacy dirs → per-user layout, owners từ threads_meta), aux (manual_task_continuity_check, subagent_history_inventory, build_fixture_from_jsonl, e2e_safety_termination_demo, eval_memory_prescreen/eval_typesafe_risk_gate) → WS30G-201…207, ĐẠT.
- `backend/debug.py`: REPL tương tác lead_agent (`debug-thread-001`, plan mode, kimi-k2.5 default), log `debug.log`, resolve artifact virtual→physical → WS30G-301, dev-only, ĐẠT.

### C4. `.agent/skills/` (4) + `tests/skills/` (24 + loader)

blocking-io-guard (SOP 6 bước: scan changed/full-repo → GUARD/FIX+ANCHOR/NO-ACTION/RULE → anchor trong tests/blocking_io → teeth check RED→GREEN); deerflow-maintainer-orchestrator (comment-plane GitHub triage, high-confidence ≥P2, no-question policy); engineer-system-change (6 decision gates, verdicts STOP/REDUCE/REVISE/PROCEED/NEEDS_EVIDENCE); smoke-test (SOP 6 phases local/docker, template report bắt buộc) → WS30G-401…404, ĐẠT. `skill_loader.py` (load `generate.py` theo path); 7 data-analysis (cache_lifecycle DuckDB real, dependency_setup, export_paths, input_identity, json_export no-silent-dup-col-drop, legacy_xls BIFF no-GDAL, markdown_export); chart_visualization; find_skills_install; github_deep_research/issues; image_generation/output_preservation; music_generation; podcast_cli/generation; ppt_exif_orientation/transparency; skill_creator_benchmark/eval_output/frontmatter; skill_packager_cli; video_generation/cli/reference_mime → WS30G-501…524, ĐẠT.

---

## PART D — Đề xuất tách (ID WS31D-xxx + evidence)

| ID | Cơ chế độc lập đủ lớn | Evidence (file/symbol/endpoint) |
|---|---|---|
| WS31D-001 | **Thread-activity/unread subsystem**: poll cursor + read_version clock + debounce read + cross-device invalidation — state machine khép kín, testable không cần stream. | `core/threads/activity.ts` (411 dòng: `pollThreadActivity`, `applyThreadActivity` pure, `markThreadRead`, `cachedThreadUnread`); `GET /api/thread-activity`, `POST /api/threads/{id}/read`; QueryClient-scoped `ThreadActivityState`. |
| WS31D-002 | **Run-inputs queue/steer protocol**: mode queue/steer, status machine pending→applying→dispatching→applied/not_applied/cancelled, 409-retry + uncertain-failure receipt — giao thức tương tác run độc lập với composer. | `core/threads/run-inputs.ts` (`submitRunInput` FormData/JSON, `changeRunInput` retry/cancel); `POST .../runs/{run}/inputs`, `GET .../inputs`, `POST .../inputs/{id}/retry`. |
| WS31D-003 | **HITL approval pipeline**: parse/validate strict (v1/v2, decisions intersect, Python-repr args_summary), atomic response batch, live-transport resume, grant revoke — cầu nối agent↔người dùng. | `core/messages/human-input.ts` (915 dòng) + `core/threads/tool-approvals.ts` (`combineNativeApprovals`, `submitLiveApproval`); `POST .../runs/{run}/tool-approvals/{req}`, `DELETE .../grants`. |
| WS31D-004 | **Branch-tree projection engine**: pure function lineage an toàn (cycle/cross-pin/self-parent guards), group-recency sort — logic thuần UI có thể tách lib. | `core/threads/thread-branch-tree.ts` (`flattenThreadBranches`); metadata keys `deerflow_branch`/`branch_parent_thread_id`; `POST .../branches`. |
| WS31D-005 | **Composer-draft store**: versioned per-tab sessionStorage, key user:agent:thread, retire-sent guard, skill-fallback resolve — persistence cục bộ độc lập. | `core/threads/composer-draft.ts` (8 exports); không gọi API. |
| WS31D-006 | **Subtask step model** (live SSE ↔ reload mirror): `SubtaskStep` ai/tool, `messageToStep` mirror backend shaping — cầu nối hiển thị agent-team. | `core/tasks/steps.ts` + subtask-* (`subtask-render/result/update`, lifecycle, presentation); backend `subagent.step` event. |
| WS31D-007 | **Artifact editing/draft engine**: ETag reconcile, truncated-preview guard, worker CSV preview, rewrite-selection flow — editor subsystem. | `core/artifacts/editing.ts` (`reconcileArtifactDraft`, `canEditOpenedArtifact`) + delimited-preview worker + selection-dom; archive API ≤50 files. |
| WS31D-008 | **Upload session manager**: 3-worker pool, per-file status machine, typed errors giữ cause — tách khỏi composer render. | `core/uploads/attachment-upload-session.ts` (`AttachmentUploadSession`, `AttachmentUploadError`) + file-validation + prompt-input-files; `POST/GET/DELETE /api/threads/{id}/uploads*`. |
| WS31D-009 | **Extension runtime surfaces**: Shadow-DOM mount + abort lifecycle + backend-call wrapping + mentions/pages/services — plugin host độc lập. | `core/extensions/surfaces.ts` (`mountSurface`), `registry.ts` (`loadFrontendExtensions`), `services.ts`, `mentions.ts`, `pages.ts`; queryKey `["frontend-extensions"]`. |
| WS31D-010 | **Browser live-view stream**: handshake-deadline per-attempt, bounded backoff, retained-frame failure display, IME-aware input mapping — subsystem realtime. | `components/workspace/browser-view/` (panel 486 dòng, `use-browser-stream.ts`, `frame-buffer.ts`, `keyboard.ts`); `POST .../browser/navigate`, WS `.../browser/stream`. |
| WS31D-011 | **Sidecar (side-chat) flow**: find-or-create + in-flight coalesce + context build + ẩn khỏi primary list — conversation phụ khép kín. | `core/sidecar/` (api/context/thread/reference-*) + `components/workspace/sidecar/`; `POST /api/threads` + metadata `SIDECAR_METADATA_KEY`. |
| WS31D-012 | **Share (public link) subsystem**: zod schemas, manifest link rewrite, read ngoài auth layout — trust boundary riêng. | `core/shares/api.ts` + `links.ts`; `/api/threads/{id}/shares`, `/api/shares/{token}[/artifacts/…]`. |
| WS31D-013 | **Scheduled-task surface** (FE mirror của scheduler): cron/interval/recurrence + goal verdict + notification-group binding + run history — đủ lớn thành cap FE riêng. | `core/scheduled-tasks/` (19f) + `components/workspace/scheduled-tasks/` (12f); `/api/scheduled-tasks*`, `/api/threads/{id}/scheduled-tasks|scheduled-task-events`. |
| WS31D-014 | **Capability Center + galleries**: 4-state install/enable/credential/auth, catalog-sync test, skill diagnostics/export, agent install-delta — quản trị plugin độc lập. | `components/workspace/capabilities/` (17f) + `agents/` + `skill-usage/`; `/api/skills*`, `/api/mcp/config`, catalog `builtin.json`. |
| WS31D-015 | **Model catalog + reasoning contract projection**: contract reader duy nhất + admin management + favorites/recent — tách khỏi chat. | `core/models/` (13f: `reasoning.ts`, `management.ts`, `favorites-store.ts`…); `GET /api/models`, `POST /api/models/resolve`. |
| WS31D-016 | **Setup-wizard provider catalog**: 27 LLM + 13 search + 10 fetch presets + thinking/vision overrides — data-driven catalog có thể version riêng. | `scripts/wizard/providers.py` + steps (llm/search/execution/channels) + writer; output `config.yaml` + `.env`. |
| WS31D-017 | **Migration data-repair set**: 10 phi-DDL (dedupe/backfill/seed/fence/PG-introspection) — nhóm audit dữ liệu riêng khỏi DDL mechanical. | versions/0004, 0007, 0013, 0015, 0018, 0029, 0034, 0043, 0049-fencing, 0050 (+0058 theo WS30G). |

Không phát hiện logic bypass trong phạm vi đọc (transport tập trung `withGatewaySession`/`fetcher`, error typed `GatewayApiError`, untrusted-input qua allowlist `isSafeHref`/reserved-names/`stringArg`, không hardcode secret, credentials ngoài browser storage).

## Coverage — không bỏ sót

- DF-CAP-0121: 11 nhóm A1–A11 = toàn bộ `core/` (~43 dirs) + `hooks/` (2) + `lib/` (2) + configs; khớp WS30E-001…104 (transport/threads/messages/models/skills-tasks/scheduled/artifacts-uploads/platforms/knowledge/settings/i18n/hooks-lib-configs) + file `content/` được xác nhận **không tồn tại** tại snapshot.
- DF-CAP-0122: 13 nhóm B1–B13 = toàn bộ `components/` (workspace/ui/ai-elements/auth/shares/docs/landing) + toàn bộ `app/` routes (workspace/(auth)/share/artifacts-view/mock/blog/showcase/api-memory/github-stars); khớp WS30F-001…015.
- DF-CAP-0123: 4 nhóm C1–C4 = 67 migrations (catalog WS30G-001…067, 10 phi-DDL liệt kê) + wizard (101…108) + toolchain (109) + record/replay/fencing/migrate/debug (201…207/301) + 4 agent-skills (401…404) + 24 skill suites (501…524).
