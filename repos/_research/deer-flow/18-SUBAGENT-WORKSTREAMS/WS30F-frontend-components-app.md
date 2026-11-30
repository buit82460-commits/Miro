# WS30F — frontend/src/components/* + frontend/src/app/* (workspace, routes, pages)

> Source: `C:\Miro\repos\deer-flow @ 5f513a64`. READ-ONLY. Body-read theo nhóm (không full 324 files — sampling đại diện + grep endpoint + AGENTS.md quy ước).
> Phạm vi yêu cầu: `components/` 287 files + `app/` 37 files. Thực tế đo được: `components/workspace/` ~150+ files, `components/ui/` ~40, `components/ai-elements/` 14, `components/{auth,shares,docs,landing}/` ~20, `app/` ~50 routes (workspace/*, share/*, artifacts/*, mock/api/*, blog, showcase).

## Nhóm 1 — Workspace chat/composer (BACKEND_CONNECTED)

Cơ chế:
- `workspace/chats/chat-box.tsx` + `chat-page.tsx` + `use-thread-chat.ts`: khung 3-panel `ResizablePanelGroup` (chat | artifact | browser), stream qua LangChain SDK `BaseStream` (`messages/context.ts`), `withGatewaySession` bắt buộc cho mọi SDK client (AGENTS.md).
- `input-box.tsx` (131KB, lớn nhất): composer — POST run/stream (`/api/threads/{id}/...`), suggestions (`/api/threads/{id}/suggestions`), permission check trong `InputBox.handleSubmit`, mention/commit, slash-picker (composer commands only, skills qua `@`).
- `messages/*` (message-group, message-list, virtual-message-list, markdown-content, tool-call-details, reasoning, token-usage, run-duration): overlay theo message-ID, 1 message-2 renderer, tool-error từ structured status (`core/messages/tool-error.ts`), link qua `isSafeHref`/`UnsafeLink`.
- Panel phụ: `command-palette.tsx`, `conversation-references/*` (gate bởi `/api/features: read_conversation`), `mentions/*`, `citations/*` (chỉ từ native tool artifacts), `changes/*`, `message-details/*`, `thread-*` (archive/delete/share/channel-source/background-tasks/subagent-batches/run-inputs/title), `thread-list-virtualizer.tsx`, `recent-chat-list.tsx`, `search-message-window.tsx`, `conversation-extension-actions.tsx`, `thread-extension-actions.tsx`, `export-trigger.tsx`, `goal-status.tsx`, `todo-list.tsx`, `streaming-indicator.tsx`, `token-usage-indicator.tsx`, `context-usage-badge.tsx`, `knowledge-scope-selector.tsx` (useQuery capabilities), `slash-skill-chip.tsx`, `mode-hover-guide.tsx`, `tool-approval-mode.tsx`, `code-editor.tsx`, `copy-button.tsx`, `file-name/type-icon.tsx`, `gateway-offline-*` (probe `/api/v1/auth/me`), `workspace-sidebar*` + `workspace-nav-*` + `workspace-container/header/*`, `welcome.tsx`, `overscroll.tsx`, `move-to-project-menu.tsx`, `plugin-navigation/surfaces/page.tsx`.

Capability mới:
- WS30F-001 Workspace 3-panel chat shell (chat/artifact/browser) + streaming + permission-gated composer — BACKEND_CONNECTED.

## Nhóm 2 — Settings (BACKEND_CONNECTED)

Cơ chế: `workspace/settings/` 19 files — `settings-dialog.tsx` + `settings-dialog-store.ts` + `settings-dialog-host.tsx` (abort request khi đóng dialog, ignore late-callback sai user/thread), pages: user/appearance/account/notification/memory/model/channels/subagent/about. `model-settings-page.tsx` + `model-catalog-dialog.tsx` + `model-connection-fields.tsx` (đổi destination → clear credential draft; blank key giữ saved, remove gửi empty key). `user-settings-page.tsx` (preferences scoped theo account, late-response account cũ bị drop). Agent dialog persist `PUT /api/agents/{name}`.
- WS30F-002 Settings dialog system + account-scoped preferences + model/agent persistence — BACKEND_CONNECTED.

## Nhóm 3 — Channels / integrations (BACKEND_CONNECTED)

Cơ chế: `workspace/channels/` 9 files + `settings/channels-settings-page.tsx` + `channel-notification-settings.tsx` + `scheduled-tasks/channel-scheduled-updates.tsx`, `bind-feishu-group.tsx`. `workspace-channels-list.tsx`, `channel-binding-code-dialog.tsx` (GatewayApiError), `channel-runtime-config-dialog.tsx`, `channel-provider-icon.tsx`, `wechat-qr-login.tsx` + `wechat-qr-completion.tsx` (QR login flow, useQueryClient invalidate), `buzz-provider-icon.tsx`. Lark mock routes đầy đủ dưới `app/mock/api/integrations/lark/*` (auth/start/complete, config/start/complete/credentials, install, status).
- WS30F-003 Channel binding/management UI (binding-code, runtime-config, WeChat QR, Lark/Feishu, provider icons) — BACKEND_CONNECTED.
- WS30F-004 Lark integration mock API set (auth/config/install/status under mock/api) — UI_ONLY (fixture cho `make build-static` demo).

## Nhóm 4 — Artifacts (BACKEND_CONNECTED)

Cơ chế: `workspace/artifacts/` 12 files — `artifact-viewer.tsx`, `artifact-trigger.tsx`, `artifact-file-list.tsx` (useQuery archiveManifest), `artifact-file-detail.tsx` (useQueryClient), `artifact-file-preview.tsx` (+ `artifact-table-preview.tsx` — CSV parse trong worker, bounded + cancel stale + timeout, record-separator explicit), `artifact-download-button.tsx` (download handoff ≠ saved — không báo stored), `plugin-artifact-preview.tsx` (Office preview thuộc extension contract), `markdown-preview-plugins.ts`, `use-artifact-selection.tsx`, `context.tsx` (rewrite state outlives panel — giữ source-range/revision trong sidecar provider). URL qua `resolveArtifactURL(frame.screenshot, threadId)`. Route `app/artifacts/view/*` + `app/share/*` (read-only share, rewrite file-link qua manifest, auth chỉ khi import).
- WS30F-005 Artifact viewer/list/detail/preview/download + rewrite-review flow — BACKEND_CONNECTED.

## Nhóm 5 — Voice input (BACKEND_CONNECTED)

Cơ chế: `voice-input-controls.tsx` (button: phase idle/recording/stopping, Ctrl+M, Tooltip) + `core/voice-input/api.ts: transcribeAudio()` → `POST {backend}/api/voice-input/transcribe` qua `core/api/fetcher`; `use-voice-input.ts` + `capability.ts` (feature-detect, supported fallback).
- WS30F-006 Voice-input button + transcribe API hook — BACKEND_CONNECTED (UI_ONLY khi browser không hỗ trợ — nút disabled + tooltip).

## Nhóm 6 — Scheduled/background tasks (BACKEND_CONNECTED)

Cơ chế: `workspace/scheduled-tasks/` 12 files (task-list/form-dialog/detail/run-row/delete-dialog/empty-state/notification-group/renew-limits-dialog/scheduler-state-notice/outcome-notice/shared) + `messages/scheduled-task-card.tsx` + `scheduled-task-event-line.tsx` + `scheduled-run-prompt.tsx` + `thread-background-tasks.tsx` + `thread-scheduled-tasks-button.tsx` + `scheduled-task-schedule-input.tsx` + route `app/workspace/scheduled-tasks/page.tsx`.
- WS30F-007 Scheduled-task CRUD UI + run history/outcome/limits notices — BACKEND_CONNECTED.

## Nhóm 7 — Skills / Capability Center / plugins (BACKEND_CONNECTED)

Cơ chế: `workspace/capabilities/` 17 files — `capability-center.tsx`, `capability-card.tsx`, `extension-gallery/detail.tsx`, `plugin-gallery/directory/adapters/icon*.tsx`, `plugin-catalog.ts` (source `capabilities/builtin.json` trong harness; demo snapshot generated + unit test so sánh), `mcp-plugin-manager.tsx`, `mcp-user-connections.tsx` (useQuery/useMutation), `lark-plugin-settings.tsx`, `skill-gallery.tsx`, `skill-diagnostics.tsx` (`queryKey ["skill-diagnostics", userId]`, `loadSkillDiagnostics` — chỉ check YAML syntax), `skill-export-dialog.tsx`, `skill-presentation.ts`. Quy ước: installed/enabled/credential-configured/auth-verified là 4 state riêng; provider identity từ catalog metadata (không đoán từ display-name); secrets ở admin editor, view khác đọc safe projection; icon chỉ PNG data-URL bounded; `pluginPages` = enabled runtime entries. `workspace/skill-usage/*` (panel/menu/copy-action/snapshot-markdown/source-label) — label không cấp quyền, backend re-check registry + agent allowlist. `workspace/agents/*` (gallery/card/capability-selection/settings-dialog, installation-IDs: null=all, []=none, submit delta). Routes: `app/workspace/capabilities/page.tsx`, `app/workspace/agents/*`, `app/workspace/extensions/[namespace]/[surface_id]/page.tsx`, mock `app/mock/api/skills/route.ts` + `app/mock/api/mcp/config/route.ts`.
- WS30F-008 Capability Center + plugin/MCP/skill galleries + diagnostics/export — BACKEND_CONNECTED.

## Nhóm 8 — Models picker/catalog (BACKEND_CONNECTED)

Cơ chế: `model-picker-content.tsx` (13KB) + `model-load-error-banner.tsx` (UnauthorizedError → refetch) + `settings/model-catalog-dialog.tsx` + mock `app/mock/api/models/route.ts`. Auto model/mode resolution không ghi account; chỉ explicit user choice mới write.
- WS30F-009 Model picker + catalog dialog + load-error recovery — BACKEND_CONNECTED (mock route UI_ONLY).

## Nhóm 9 — Uploads / attachments (BACKEND_CONNECTED)

Cơ chế: `input-attachment.tsx` (render qua `AttachmentUploadSession`: subscribe/snapshot, status uploading/uploaded, cancel/retry/remove) + `core/uploads/*` (`api.ts`: `POST /api/threads/{threadId}/uploads`, `GET .../uploads/limits`, `GET .../uploads/list`, `DELETE ...`; `attachment-upload-session.ts`, `file-validation.ts`, `hooks.ts`, `prompt-input-files.ts`). Typed session errors giữ per-file cause. Office worker budget trong `docs/file preview ownership`.
- WS30F-010 Thread-scoped file upload session UI + limits/list/delete — BACKEND_CONNECTED.

## Nhóm 10 — Browser live view (BACKEND_CONNECTED)

Cơ chế: `workspace/browser-view/` 9 files (+ AGENTS.md riêng) — `browser-view-panel.tsx` (486 dòng, đã body-read): live screencast qua `use-browser-stream.ts` (mỗi socket attempt có handshake deadline riêng, backoff bounded, `closedReason = handshake_timeout | connection_failed`, giữ failure visible khi retry, clear khi open/disable/đổi thread), `api.ts: navigateBrowser()` → `POST /api/threads/{id}/browser/navigate` + WS URL `/api/threads/{id}/browser/stream?...`; `keyboard.ts` (`decideBrowserKeyInput`), `frame-buffer.ts`, `context.tsx` (pushFrame/openPanel/close), `browser-trigger.tsx`. Input mapping object-contain letterbox, wheel listener native non-passive (React passive bỏ qua preventDefault), IME-aware key forwarding.
- WS30F-011 Browser live-view panel (navigate/click/wheel/key/back/forward + static screenshot fallback) — BACKEND_CONNECTED.

## Nhóm 11 — Projects / trash / usage / sidecar (BACKEND_CONNECTED)

Cơ chế: `workspace/projects/*` (documents/memory/threads sections + `projects-section.tsx`; memory promotion so sánh saved instructions, disable khi unsaved, refetch sau promote) + route `app/workspace/projects/[id]/page.tsx`; `workspace/trash/trash-view.tsx` + `app/workspace/trash/page.tsx`; `workspace/usage/*` (dashboard/overview/runs/query-error) + `app/workspace/usage/page.tsx`; `workspace/sidecar/*` (panel/trigger/context/reference-attachments/artifact-rewrite-review); `workspace/chats/*` (chat-box/page/providers/use-chat-mode/use-thread-chat/use-mark-open-thread-read).
- WS30F-012 Projects/trash/usage/sidecar panels + routes — BACKEND_CONNECTED.

## Nhóm 12 — ui/ + ai-elements/ (UI_ONLY, generated)

Cơ chế: `components/ui/` ~40 files (button/dialog/sheet/sidebar/tabs/select/dropdown/command/carousel/card/badge/avatar/alert/sonner/skeleton/progress/switch/toggle/textarea/resizable/scroll-area/separator/hover-card/empty/item/input-group/spotlight-card/shine-border/aurora-text/number-ticker/magic-bento/flickering-grid/galaxy/confetti-button/terminal/tooltip) + `components/ai-elements/` 14 files (artifact/chain-of-thought/code-block/conversation/loader/message/prompt-input/queue/reasoning/shiki-highlight/shimmer/streamdown/suggestion/task). Theo AGENTS.md: **generated từ component registries — sửa bằng regenerate, manual edit mất khi update**. Wrapper behaviour ở workspace, config shared `core/streamdown`.
- WS30F-013 Generated primitive UI kit (ui + ai-elements) — UI_ONLY.

## Nhóm 13 — auth / shares / docs / landing / app routes (hỗn hợp)

Cơ chế:
- `components/auth/remember-session-option.tsx` + `app/(auth)/*` (layout/login/setup/auth/callback) — BACKEND_CONNECTED (session/CSRF cookie, Gateway probe).
- `components/shares/*` (share-page/artifact/markdown) + `app/share/[share_token]/page.tsx` + `app/share/layout.tsx` — BACKEND_CONNECTED (read, no session; rewrite link qua manifest).
- `components/docs/*` + `app/[lang]/docs/*` + `app/blog/*` — UI_ONLY (static/MDX).
- `components/landing/*` (header/hero/footer/sections/post-list/star-counter/animations) + `app/page.tsx` + `app/layout.tsx` (no cookies, no chat styles → `/` static) — UI_ONLY.
- `app/workspace/*` routes (page/layout/chats + [thread_id] + agents + capabilities + projects + scheduled-tasks + trash + usage + extensions) + `workspace-content.tsx` (Server Component: cookies sidebar_state, QueryClientProvider, UserPreferencesBoundary, ExtensionPageBootstrap, SidebarProvider, GatewayOfflineBanner, CommandPalette, SettingsDialogHost, Toaster) — BACKEND_CONNECTED.
- `app/api/memory/*` (proxy tới Gateway) — BACKEND_CONNECTED; `app/mock/api/*` (models/skills/mcp/threads/search/history/artifacts/lark/*) + `app/github-stars/route.ts` + `app/showcase/*` + `app/artifacts/view/*` — UI_ONLY/fixture.
- WS30F-014 Auth + share + workspace/app shell + memory proxy — BACKEND_CONNECTED.
- WS30F-015 Landing/docs/blog/showcase/mock-api/github-stars static & fixtures — UI_ONLY.

## Verdict tổng

- BACKEND_CONNECTED: chat/composer/messages, settings, channels, artifacts, voice, tasks, skills/capabilities/plugins, models, uploads, browser-view, projects/trash/usage/sidecar, auth/share/workspace-shell/memory-proxy (WS30F-001–012, WS30F-014).
- UI_ONLY: generated ui/ai-elements kit, landing/docs/blog, mock/api fixtures, showcase/github-stars (WS30F-013, WS30F-015).
- Lưu ý kế thừa: WS06/WS16 đã sampling — báo cáo này补 body-read `browser-view-panel.tsx`, `workspace-content.tsx`, grep endpoint voice/uploads/skills/channels + liệt kê toàn bộ `agents/capabilities/chats/scheduled-tasks/projects/changes/message-details/messages/settings/channels/artifacts/browser-view` và `app/workspace` + `app/mock,api`.
