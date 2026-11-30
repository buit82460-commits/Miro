# 12 — Frontend & User-Facing Product Inventory

- Branch: `ui/port-prototype-v2`, HEAD `85bc426780c66887c518fdb241b19b0545dd73a4` (repo `C:\Miro`)
- Phạm vi: `apps/web/src/app/**`, `apps/web/src/features/**`, `apps/web/src/components/miro-layout/**`, `apps/web/src/lib/be-proxy.ts`, `apps/web/src/lib/api/**`, `apps/web/src/lib/services/**`, `apps/web/src/lib/threads/flow.ts`, `apps/web/src/lib/readiness/page-action-matrix.ts`, `apps/web/src/lib/scenario/kans377-scenario.ts`
- Nguyên tắc phân loại: **production nối BE thật** = handler gọi `/api/*` → `be-proxy`/`proxyBe`/`threads/flow`/`runtime.service`/`connections.service`/`platforms.service`/`miro.service` và fail-closed khi BE down; **prototype/mock/scenario** = `useMiroScenario()` trong `lib/scenario/kans377-scenario.ts`, `proto-services/mock/*`, `lib/fixtures/store.ts`, `FourDimStateBar`/scenario badges.

## 1. AppShell, Navigation, Global Overlays

- **User làm được:** điều hướng toàn app qua sidebar IA_V02 (5 nhóm, 15 topic), Cmd/Ctrl+K CommandPalette, mobile bottom-nav, TaskMonitor/ApprovalCenter/Notification/AI-Assistant drawers, SharedResourcePicker/ArtifactViewer/EvidenceInspector/RemoteCompanion modals, OwnershipAndSafetyBanner luôn hiện.
- **Handler:** `AppShell.tsx`, `GlobalSidebar.tsx`, `GlobalHeader.tsx`, `CommandPalette.tsx`, `TaskMonitorDrawer.tsx`, `ApprovalCenterDrawer.tsx`, `NotificationCenterDrawer.tsx`, `ContextualAiAssistantDrawer.tsx`; nav data `navigation-config.ts:IA_V02_NAV_ITEMS/IA_V02_NAV_GROUPS`.
- **API/service:** không gọi BE — đọc `useMiroStore` + `useMiroScenario` (scenario) để đếm `pendingApprovals`; CommandPalette điều hướng `navigate()` + mở drawer, reconcile via `reconcilePublicationViaEye`.
- **BE triển khai chưa:** không áp dụng (shell thuần UI).
- **Thật hay mock:** Shell + nav là thật (static); **số liệu hiển thị là mock** (`pendingApprovals` từ scenario, `TaskMonitorDrawer` đọc scenario tasks).
- **Hoạt động hay chỉ UI:** điều hướng/tìm kiếm/mở drawer hoạt động; badge số là demo.
- **BE trả gì + UI xử lý:** không có.
- **BE có gì FE chưa tới được:** không áp dụng.
- Source: `components/miro-layout/AppShell.tsx:33-188`, `navigation-config.ts:72-294`.

## 2. AI Workspace (`/workspace`, `/workspace/[conversationId]`)

- **User làm được:** chat giao việc tự nhiên, quick-composer chips, chọn model/strategy (5 execution strategies), xem plan/inspector (plan/strategy/context/resources/artifacts/evidence tabs), tạo BE task thật song song demo local.
- **Handler:** `features/ai-workspace/AiWorkspacePage.tsx`; `RuntimeService.create/get/events` + `useWorkspaceRuntime` + `setSelectedStrategy`; `DeveloperToolsPanel` hiện FourDimStateBar.
- **API/service:** `POST /api/tasks` (BE `POST /tasks` 202) qua `RuntimeService.create`; `GET /api/tasks/{id}` + `/events` để đọc lại actual state; fallback demo local `executionEngine` khi BE unreachable.
- **BE triển khai chưa:** rồi (`/tasks`, `/tasks/{id}`, `/events`, `run-message`, `runtime/status`) — `app/api/tasks*/route.ts` + `runtime.service.ts`.
- **Thật hay mock:** **hybrid**: panel BE Task Ops là thật; hội thoại/timeline KANS 377 là **fixture local** (file ghi rõ "Demo local … fixture local", "Task thật — tách biệt fixture demo local").
- **Hoạt động hay chỉ UI:** tạo/đọc BE task hoạt động (fail-closed message khi BE 404/unreachable); chat scenario chỉ demo.
- **BE trả gì + UI xử lý:** BE trả `{id, status, revision, evidence, error}` + events list; UI render `stateLine/eventsLine` "Đã tạo trên Backend".
- **BE có gì FE chưa tới được:** `wait-stop/resume/restart` có ở Tasks/Live nhưng Workspace chỉ create/get/events.
- Source: `AiWorkspacePage.tsx:281-325,767`, `useWorkspaceRuntime.ts`, `api/tasks/route.ts:4-38`.

## 3. Tasks (`/tasks`, `/tasks/[taskId]`)

- **User làm được:** Task Center: lọc status, chọn task, chat/run-message, tạo BE task, stop 2-phase (stop→wait-stop), resume/restart, approve/revoke, xem events/detail; scenario panel (timeline/attempts/reconcile demo).
- **Handler:** `features/tasks/TasksPage.tsx` + `BeTaskOpsPanel.tsx`; hooks `useBeTasks/useBeTask/useBeEvents/useBeStop/useBeWaitStop/useBeResume/useBeRestart/useCreateBeTask/useRunMessage/useBeApprove/useBeRevoke`.
- **API/service:** `RuntimeService` → `/api/tasks/recent?limit=`, `/api/tasks/{id}`, `/events`, `/stop`, `/wait-stop?grace_seconds=`, `/resume`, `/restart`, `/approve?scope=&revision=`, `/revoke?item=`, `/api/tasks/run-message`, `/api/tasks/chat`, `/api/tasks/review`; BFF `app/api/tasks*/route.ts` forward `be-proxy.beFetch` → BE, BE down → fail-closed 503/fixture-read.
- **BE triển khai chưa:** rồi (tasks router: CRUD + stop/watchdog + approve/revoke + events + run-message + runtime/status).
- **Thật hay mock:** **hybrid**: `BeTaskOpsPanel` + list/create/stop/resume là thật; danh sách/timeline chi tiết scenario (`useMiroScenario().tasks`) là mock; BE 404 với scenario id được báo trung thực ("id scenario trình diễn, không có task tương ứng").
- **Hoạt động hay chỉ UI:** BE ops hoạt động thật; scenario timeline/filter là demo tương tác local.
- **BE trả gì + UI xử lý:** BE trả task object + events; UI poll 1.5–5s (`useBeTasks(20,5000)`), map lỗi qua `RuntimeService.errMessage` → banner + "Thử lại".
- **BE có gì FE chưa tới được:** `worker-stopped` webhook route tồn tại (`api/tasks/[id]/worker-stopped`) nhưng TasksPage không surface riêng.
- Source: `TasksPage.tsx:70-91,460-504`, `BeTaskOpsPanel.tsx:24-161`, `runtime.service.ts:94-109`, `page-action-matrix.ts` (live/approvals rows).

## 4. Live Workspace (`/live`, `/live/[taskId]`, `/tasks-live`)

- **User làm được:** giám sát task live (running/cancel_requested/awaiting_approval/unknown_reconcile/partial), yêu cầu dừng phase-1 → confirm wait-stop, resume/restart, request Human Takeover / trả quyền, mở task detail/approvals.
- **Handler:** `features/live/LiveWorkspacePage.tsx`; `beStop/beWaitStop/beResume/beRestart` + `requestHumanTakeover/acknowledgeAndReturnToAgent` (scenario ownership).
- **API/service:** `POST /api/tasks/{id}/stop` → `POST .../wait-stop?grace_seconds=`, `POST .../resume|restart` qua `RuntimeService`; poll `useBeTasks/useBeTask`.
- **BE triển khai chưa:** rồi (stop + wait-stop watchdog).
- **Thật hay mock:** **hybrid**: stop/resume/restart panel là thật (BE id); danh sách live + takeover là **scenario-local** (takeover = Write Gate concept, BE `write_task_context=None` → `G_BLOCKED`).
- **Hoạt động hay chỉ UI:** BE stop-flow hoạt động với BE id thật; với scenario id → BE 404 trung thực; takeover chỉ flip local.
- **BE trả gì + UI xử lý:** BE trả task status mới/watchdog result; UI `sayBe()` message, không tự flip local.
- **BE có gì FE chưa tới được:** `GET /threads/history`, reconcile read-only có ở Publishing nhưng Live chỉ link sang.
- Source: `LiveWorkspacePage.tsx:33-42,204-283`, `page-action-matrix.ts:37-57`.

## 5. Approvals (`/approvals`, `/approvals/[approvalId]`)

- **User làm được:** xem/lọc queue (all/pending/approved/rejected/revoked), duyệt/từ chối/thu hồi approval (scenario + BE), xem publication liên kết.
- **Handler:** `features/approvals/ApprovalCenterPage.tsx`; `approveRequest/rejectRequest/revokeApproval` (scenario) + `beApprove/beRevoke` (BE).
- **API/service:** BE `POST /api/tasks/{id}/approve?scope=&revision=` + `/revoke?item=` và Threads `POST /api/threads/approve {intent, revision}`; sai scope/revision → BE 409.
- **BE triển khai chưa:** rồi (tasks approve/revoke + threads approve).
- **Thật hay mock:** **hybrid**: BE approve panel thật; queue/filter/detail mặc định là **scenario-local** ("Scenario approval là nhãn trình diễn").
- **Hoạt động hay chỉ UI:** BE approve/revoke hoạt động với BE id tươi; nút scenario Duyệt/Từ chối chỉ đổi local.
- **BE trả gì + UI xử lý:** BE trả `{scope, revision, approved_by/at, revoked}`; lỗi map qua `RuntimeService.errMessage` → banner đỏ.
- **BE có gì FE chưa tới được:** threads approval `fingerprint` binding hiển thị ở Publishing, Approvals chưa surface fingerprint compare.
- Source: `ApprovalCenterPage.tsx:26-60,188-244`, `page-action-matrix.ts:59-73`.

## 6. Publishing & Publish (`/publishing`, `/publishing/compose`, `/publishing/[publicationId]`, `/publish` legacy)

- **User làm được:** soạn + đăng Threads **dry-run** (prepare→approve→publish `allow_post:false`→reconcile→history), đăng thật `allow_post:true` sau approval tươi, xem queue/history/journals, đối soát UNKNOWN read-only, xem day-plan.
- **Handler:** `features/publishing/PublishingPage.tsx` (BE-first, "không mock/fixture") + `features/tactile-publishing/TactilePublishingPage.tsx` (shell scenario tabs compose/queue/history/reconcile + nút Reconcile).
- **API/service:** `lib/threads/flow.ts`: `prepareThreads→/api/threads/prepare`, `approveThreads→/threads/approve`, `publishThreads→/threads/publish {channel:'threads', allow_post}`, `reconcileThreads→/threads/reconcile`, `fetchThreadsHistory→/threads/history?publication_id=&render_id=`, `createRender→/renders`, `createPublication→/publications`, `ensureDayPlan/fetchDayPlan/patchDayPlanStatus→/schedule/*`; `mapThreadsError` map `APPROVAL_REQUIRED/STALE_REVISION/FINGERPRINT_CONFLICT/.../UNCONFIRMED_NO_REPLAY`.
- **BE triển khai chưa:** rồi (threads prepare/approve/publish/reconcile/history, renders, publications, schedule); đa kênh FB/YT/TikTok → BE 502 trung thực (chỉ Threads thật).
- **Thật hay mock:** `PublishingPage` **thật 100%**; `TactilePublishingPage` shell là **scenario** (reconcile demo `reconcilePublicationViaEye`); `/publish` là legacy BE-first dry-run giữ để link sang `/publishing`.
- **Hoạt động hay chỉ UI:** full flow dry-run hoạt động; post thật bị gate (WRITE-disabled → BLOCKED); UNKNOWN cấm nút post lại (`retryPost:false`).
- **BE trả gì + UI xử lý:** prepare→`{asset, render{render_id,replayed}}`; publish dry-run→`{posted_fake[], worker.results[].dry_run}`; reconcile→`{url, post_id|null, status}` — claim "đã đăng" chỉ khi `remote_id/post_id non-null`; history→`{assets, renders, posts, queue, journals}`.
- **BE có gì FE chưa tới được:** receipts `publish/receipts`, `batches` API tồn tại nhưng PublishingPage chưa surface batch view riêng.
- Source: `PublishingPage.tsx:1-60,112-160`, `flow.ts:72-217`, `navigation-config.ts:333-339`, `page-action-matrix.ts:148-176`.

## 7. Workflows (`/workflows`, `/workflows/new`, `/workflows/[workflowId]`, `/workflows/[workflowId]/runs/[runId]`)

- **User làm được:** duyệt 12 node-group library, kéo-thả builder (ReactFlow), tạo/cấu hình node (adapter/input-output schema, WriteGate flag), xem runs/detail, promote candidate (C04/C05), demo KANS Radar v2.1.
- **Handler:** `features/workflows/WorkflowsPage.tsx`; `promoteCandidateWorkflow`, `setEvidenceInspectorOpen`; node templates `NodeLibraryTemplate`.
- **API/service:** không gọi BE — toàn bộ `useMiroScenario().workflows/demonstrations`; không có `/api/workflows/*` BFF.
- **BE triển khai chưa:** **chưa** (F_MISSING tương đương; matrix không liệt kê workflow write endpoints).
- **Thật hay mock:** **mock/scenario 100%** (prototype).
- **Hoạt động hay chỉ UI:** builder tương tác local (thêm node/toast/navigate) nhưng không thực thi gì.
- **BE trả gì + UI xử lý:** không có.
- **BE có gì FE chưa tới được:** không áp dụng — ngược lại, FE có builder mà BE chưa có engine để chạy.
- Source: `WorkflowsPage.tsx:1-70`, `navigation-config.ts:131-143`.

## 8. Schedules (`/schedules`, `/schedules/[scheduleId]`)

- **User làm được:** xem day-plan (slots/state/platform), Ensure day-plan, pause/active day-plan status, tab calendar + reconcile, link workflow/slot.
- **Handler:** `features/schedules/SchedulesPage.tsx`; `load/onEnsure/onPatchStatus` + scenario `dayPlanSlots/workflows/reconcilePublicationViaEye`.
- **API/service:** `ensureDayPlan→POST /api/schedule/ensure`, `fetchDayPlan→GET /api/schedule/day-plan`, `patchDayPlanStatus→PATCH /api/schedule/day-plan/status`; BFF `app/api/schedule/*/route.ts` forward BE.
- **BE triển khai chưa:** rồi (schedule ensure/day-plan/status).
- **Thật hay mock:** **hybrid**: day-plan panel thật (NO_DAY_PLAN → gợi Ensure); calendar/slot demo + reconcile tab là scenario.
- **Hoạt động hay chỉ UI:** Ensure/load/patch hoạt động; calendar chỉ hiển thị.
- **BE trả gì + UI xử lý:** `{date, status, slots[{intent_id, state}]}` hoặc `NO_DAY_PLAN`; lỗi map `mapThreadsError` → banner.
- **BE có gì FE chưa tới được:** slot-level reconcile API chưa được Schedules surface (phải sang Publishing).
- Source: `SchedulesPage.tsx:27-70`, `flow.ts:137-168`.

## 9. Browser & Desktop (`/browser`, `/browser/[profileId]`, `/desktop`, `/desktop/[resourceId]`, `/editor`)

- **User làm được:** xem Browser Profile 20 tabs/desktop windows, chạy manual eye tools (Read Tab/Verify Actor/Read Video Feed + tag 6 số), takeover/trả quyền, mở evidence inspector, promote workflow từ demo, điều hướng editor.
- **Handler:** `features/browser/BrowserPage.tsx` (`initialMode browser|desktop`); `runManualEyeTool`, `requestHumanTakeover/acknowledgeAndReturnToAgent`.
- **API/service:** không gọi BE/BFF — `useMiroScenario().browserProfiles/desktopWindows/demonstrations`; eye tools là **stub local** (toast), không qua `miro/browser/gateway.py`.
- **BE triển khai chưa:** không áp dụng (luật REA-MẮT: thao tác trình duyệt qua Browser Gateway phía Python, FE không gọi trực tiếp).
- **Thật hay mock:** **mock/scenario** (P20 là nhãn trình diễn trong FE).
- **Hoạt động hay chỉ UI:** chỉ UI demo — không đọc/bấm tab thật từ FE.
- **BE trả gì + UI xử lý:** không có ở FE.
- **BE/Gateway có gì FE chưa tới được:** toàn bộ `read_via_eye/write_via_adapter/verify_actor` thật nằm ở `miro/browser/gateway.py` + `miro/eye/` — FE chưa wire.
- Source: `BrowserPage.tsx:39-60,157-236,373-543`, `editor/page` → `VideoEditorWorkspace`.

## 10. Research (`/research`, `/research/[researchId]`)

- **User làm được:** search/read/compare/video/channel/to-project research, xem sessions KANS (15 KOLs), findings, reports, chuyển findings sang Studio.
- **Handler:** `features/research/ResearchPage.tsx`; hooks `useResearchSearch/useResearchRead/useResearchCompare/useResearchVideo/useResearchChannel/useResearchToProject` + scenario sessions.
- **API/service:** `ResearchService` (`lib/services/miro.service.ts`) → `/api/research/search|read|compare|video|channel|to-project`; BFF `app/api/research/*/route.ts` forward BE.
- **BE triển khai chưa:** rồi (research operations BE thật).
- **Thật hay mock:** **hybrid**: nút search/read/compare gọi BE thật (lỗi → "BE không reachable — giữ dữ liệu scenario"); danh sách sessions/findings mặc định là scenario.
- **Hoạt động hay chỉ UI:** operations BE hoạt động; session browser là demo.
- **BE trả gì + UI xử lý:** BE trả kết quả search/read/compare + `beError` banner khi fail, giữ scenario bên dưới.
- **BE có gì FE chưa tới được:** `history`/`to-project` routes tồn tại nhưng nút to-project ít được surface ngoài 1 chip.
- Source: `ResearchPage.tsx:58-60,312,665-703`, `useMiro.ts:78-80`, `app/api/research/*`.

## 11. Media Intelligence (`/media-intelligence`, `/media-intelligence/analyses/[analysisId]`, `/media`, `/media/[assetId]`)

- **User làm được:** xem analyses/shots/transcript 19 shots mẫu, đổi analysis level (L1→L5-VLM), probe BE analysis + studio media, compare media.
- **Handler:** `features/media-intelligence/MediaIntelligencePage.tsx`; `useMediaIntelAnalysis(analysisId)` + `useStudioMediaProbe` + scenario `mediaShots`.
- **API/service:** `MediaIntelService` → BE media-intel; `GET /api/studio/project/{id}` + `GET /api/studio/media/{id}` probe; `/media` debug page `fetch /api/studio/project/{videoId}`.
- **BE triển khai chưa:** một phần — BE chỉ trả **metadata** ("chưa phân tích frames"); timeline/shots giữ scenario, sync URL `analysisId` vào scenario context.
- **Thật hay mock:** **hybrid nghiêng mock**: probe BE thật nhưng nội dung phân tích là scenario; đã ghi rõ "frames_analyzed = có shots/frames thật" vs "BE chỉ trả metadata".
- **Hoạt động hay chỉ UI:** probe/poll hoạt động; shots/timeline/compare là demo.
- **BE trả gì + UI xử lý:** `{evidence, metadata}` hoặc lỗi → `beAnalysisError` banner + giữ timeline scenario; không thay timeline khi chưa đối chiếu sha256.
- **BE có gì FE chưa tới được:** phân tích frames/audio thật (REA-MEDIA `miro/media_intel`) chưa có endpoint để FE gọi.
- Source: `MediaIntelligencePage.tsx:39,150-201,528-563`, `page-action-matrix` studio rows.

## 12. Studio & Editor (`/studio`, `/studio/projects`, `/studio/projects/[projectId]`, `/studio/renders`, `/editor`)

- **User làm được:** duyệt 9-stage pipeline + 7 production methods, chọn project/method, queue/cancel render (local), probe BE studio project, mở Video Editor timeline (rev-4).
- **Handler:** `features/studio/CreativeStudioWorkspace.tsx` + `VideoEditorWorkspace.tsx`; `probeBackendStudioProject` (`fetch /api/studio/project/{videoId}`), `handleQueueNewRender/handleCancelRender` (local state).
- **API/service:** `GET /api/studio/project/{id}` → BE `GET /studio/project/{video_id}` (B_CONNECTED_UNVERIFIED); submit/render/timeline/translate/revoice/beat/separate/download tồn tại ở BE nhưng FE chưa wire (C/G).
- **BE triển khai chưa:** một phần (project/media probe + submit/render routers tồn tại; media-heavy BLOCKED egress).
- **Thật hay mock:** **hybrid nghiêng mock**: probe thật; stages/methods/renders/queue/editor timeline là scenario.
- **Hoạt động hay chỉ UI:** probe hiển thị receipt BE; render queue/cancel chỉ toast local.
- **BE trả gì + UI xử lý:** 200 → "BE Online … Tải thành công project"; lỗi → giữ scenario KANS 377.
- **BE có gì FE chưa tới được:** toàn bộ `POST /studio/submit|render|timeline/op|translate|revoice|beat|separate|download` — FE chưa có form wire (request_id sanitize C-condition).
- Source: `CreativeStudioWorkspace.tsx:382-417`, `page-action-matrix.ts:74-95`.

## 13. Library (`/library`, `/library/collections/[collectionId]`, `/library/assets/[assetId]`)

- **User làm được:** duyệt assets/collections KANS 377, xem SHA-256/evidence, trace asset↔render↔post, mở phân tích/Studio project, relink/xóa (Delete Guard FE-local).
- **Handler:** `features/library/LibraryPage.tsx`; `useLibrary/useLibraryTrace` + scenario `assets`; resolvers mở BE khi có `linkedStudioProjectId (video_id thật)`.
- **API/service:** `LibraryService.list→GET /api/library` (BE **404 — không có router**), `traceHistory→/api/threads/history?publication_id=&render_id=`; `GET /api/studio/media|project/{video_id}` resolvers.
- **BE triển khai chưa:** **chưa có library production** (verified 404); threads-history + studio resolvers thì có.
- **Thật hay mock:** **mock + fail-closed trung thực**: BFF `/api/library` fail-closed, UI gắn nhãn scenario rõ.
- **Hoạt động hay chỉ UI:** trace với id thật hoạt động; registry/relink/delete là luật FE-local.
- **BE trả gì + UI xử lý:** library 404 → empty state trung thực; trace 404/500 → empty (id chưa có/không hợp lệ).
- **BE có gì FE chưa tới được:** không có BE library để tới; ngược lại FE có Delete Guard/relink mà BE không có endpoint.
- Source: `LibraryPage.tsx:6,98`, `useMiro.ts:66-76`, `page-action-matrix.ts:126-147`.

## 14. Knowledge & Skills (`/knowledge`, `/knowledge/evidence`, `/knowledge/experience`, `/skills`, `/skills/candidates`, `/skills/[skillId]`, `/skills/[skillId]/validation`, `/activity`)

- **User làm được:** duyệt Knowledge 5 tiers (Raw History→Evidence→Experience→Skills→Validation), skills library, candidates promote, validation workspace, activity/audit event list + detail.
- **Handler:** `features/knowledge/KnowledgePage.tsx` (`initialTab` knowledge/evidence/experience/skills/validation), `features/activity/ActivityPage.tsx`; `promoteCandidate*` + toast.
- **API/service:** không gọi BE — `useMiroScenario().skills/knowledge/activityEvents`; không có `/api/knowledge|skills/*` BFF.
- **BE triển khai chưa:** **chưa** (F_MISSING; evaluation C01–C13 là scenario evidence).
- **Thật hay mock:** **mock/scenario 100%**.
- **Hoạt động hay chỉ UI:** filter/select/promote tương tác local, không persist BE.
- **BE trả gì + UI xử lý:** không có.
- **BE có gì FE chưa tới được:** không áp dụng — FE có promote/validation flow mà BE chưa có store.
- Source: `KnowledgePage.tsx:23-60`, `ActivityPage.tsx:11,110-144`, `navigation-config.ts:246-266`, `page-action-matrix.ts:111-117`.

## 15. System: Capabilities/Runtime/Integrations/Settings/Overview/Dashboard/Design-System/Prototype

- **User làm được:**
  - `/capabilities` + `/capabilities/[capabilityId]` + `/capabilities/evaluation`: xem capability groups/composites C01–C13, Doctor check (health + runtime/status dry_run badge), gap note platform thật.
  - `/runtime`: `useRuntimeStatus` poll BE status/bridge/tabs/tasks count.
  - `/integrations` (+`/providers|platforms|models|accounts`): platforms list/history, accounts CRUD + verify/pause/reconnect/revoke/set-default với VerifyEvidence (tab_id + observed_account_id từ tab thật), upsert/clone/rollback platform registry, capability patch.
  - `/settings` (+`/[section]`, `/connections`, `/platforms`): 16 sections local (general/appearance/language/…/runtime/about) qua `useMiroStore.updateSettings`, reset demo data; connections/platforms sub-routes dùng chung hooks integrations.
  - `/overview` (root `/` redirect, `/dashboard` redirect): module cards, quick-delegate, strategy select, resource picker; deep-links sang workspace/projects/tasks/live/approvals/publishing.
  - `/design-system`, `/design-system/lab`, `/prototype`: visual lab + tactile tokens gallery (static).
  - Global drawers/modals/toasts: sonner `Toaster`, `FourDimStateBar`, `ProjectContextBar`, `BeReadinessNote(page)`, `OwnershipAndSafetyBanner`.
- **Handler:** `CapabilitiesPage.tsx`, `IntegrationsPage.tsx:18-70`, `SettingsPage.tsx:51-65`, `OverviewPage.tsx:146-472`, `CommandPalette`, drawers; hooks `usePlatforms/usePlatformsHistory/useConnectionAccounts/.../useVerifyAccount/useUpsertPlatform/useClonePlatform/useRollbackRegistry/usePatchCapability/useRuntimeStatus/useHealth`.
- **API/service:** `PlatformsService→/api/platforms|history|rollback|clone|capability`, `ConnectionsService→/api/connections/accounts CRUD + /verify|pause|reconnect|revoke|default`, `RuntimeService.status→/api/tasks/runtime/status`, `HealthService→/api/health`, `SettingsService→/api/settings/platforms|connections`; BFF forward BE, envelope unwrap `{success, result}` lẫn JSON thô.
- **BE triển khai chưa:** rồi cho platforms/connections/runtime/health/settings (platforms + history **200 verified live**); capabilities Doctor dùng health+runtime có thật; evaluation tĩnh không có BE.
- **Thật hay mock:** **hybrid**: integrations/runtime/platforms/health là **thật** (verify bằng evidence tab thật, không mock; credential chỉ ref `vault:/ref:/env:`); capability cards/evaluation/settings sections là **scenario/local**.
- **Hoạt động hay chỉ UI:** verify/reconnect/pause/revoke/upsert/clone/rollback/status poll hoạt động thật; capability filter + settings toggles local.
- **BE trả gì + UI xử lý:** platforms `[{id, status SUPPORTED/PARTIAL/BLOCKED}]`; accounts `{credential_ref|null, status, verified_at, evidence_sha}`; runtime `{be.status, wiring, bridge.tabs[], tasks.count}` + `dry_run` badge DRAFT; lỗi map `MiroApiError` kinds (BAD_REQUEST/…/UNAVAILABLE) → action message.
- **BE có gì FE chưa tới được:** `POST /connections/mock/verify-tab` bị **cấm ở production UI** (chỉ test); secret plaintext bị BE từ chối — FE đã tuân thủ (chỉ nhập ref).
- Source: `CapabilitiesPage.tsx:20-60`, `IntegrationsPage.tsx:32-70`, `SettingsPage.tsx:51-65`, `useConnections.ts:14-70`, `connections.service.ts:1-50`, `http.ts:38-99`, `page-action-matrix.ts:96-125`, `providers.tsx` (QueryClient), `stores/useMiroStore.ts`, `i18n/translations.ts:182`.

## Capability Inventory (user-facing, dedup)

| # | Capability | Route | Thật/Mock | BE endpoint | Trạng thái |
|---|---|---|---|---|---|
| 1 | Điều hướng IA_V02 + palette + drawers | tất cả | Thật (số liệu mock) | — | Hoạt động |
| 2 | Chat giao việc + tạo BE task | /workspace | Hybrid | POST /tasks, GET /tasks/{id}/events | Hoạt động |
| 3 | Task Center + stop 2-phase + approve/revoke | /tasks | Hybrid | /tasks/*, /stop, /wait-stop, /resume, /restart, /approve, /revoke, /run-message | Hoạt động (BE id) |
| 4 | Live monitor + takeover (local) | /live, /tasks-live | Hybrid | stop/wait-stop/resume/restart | BE-flow hoạt động; takeover demo |
| 5 | Approval queue + BE approve | /approvals | Hybrid | /tasks/{id}/approve|revoke, /threads/approve | Hoạt động (BE id) |
| 6 | Threads publish dry-run + reconcile + history | /publishing, /publish(legacy) | Thật | /threads/*, /renders, /publications, /schedule/* | Hoạt động; post thật BLOCKED |
| 7 | Workflow builder (local) | /workflows | Mock | — (BE chưa có) | Chỉ UI |
| 8 | Day-plan ensure/status | /schedules | Hybrid | /schedule/ensure|day-plan|status | Hoạt động |
| 9 | Browser P20 / Desktop quan sát | /browser, /desktop | Mock | — (Gateway Python) | Chỉ UI |
| 10 | Research ops BE | /research | Hybrid | /research/search|read|compare|video|channel|to-project | Hoạt động |
| 11 | Media probe + shots scenario | /media-intelligence, /media | Hybrid-nghiêng-mock | /studio/project|media, media-intel metadata | Probe hoạt động |
| 12 | Studio probe + render queue local | /studio, /editor | Hybrid-nghiêng-mock | GET /studio/project/{id} | Probe hoạt động |
| 13 | Library registry + trace | /library | Mock + trace thật | /library 404; /threads/history + /studio/* resolvers | Trace hoạt động |
| 14 | Knowledge 5-tier + skills + activity | /knowledge, /skills, /activity | Mock | — (BE chưa có) | Chỉ UI |
| 15 | Platforms/accounts verify + runtime status + settings local | /integrations, /capabilities, /runtime, /settings, /overview, /system | Hybrid | /platforms*, /connections/accounts*, /tasks/runtime/status, /health, /settings/* | Hoạt động (BE phần) |

## Coverage Report

- **Đọc kỹ (file + handler + API wiring):** `navigation-config.ts`, `AppShell.tsx`, `be-proxy.ts`, `be.ts`, `api/http.ts`, `threads/flow.ts`, `readiness/page-action-matrix.ts`, `AiWorkspacePage` (đầu + đoạn BE 281-325), `TasksPage` + `BeTaskOpsPanel`, `LiveWorkspacePage`, `ApprovalCenterPage`, `PublishingPage` + `TactilePublishingPage`, `SchedulesPage`, `BrowserPage` (đầu + eye-tool đoạn), `ResearchPage` (đầu + BE đoạn), `MediaIntelligencePage` (đầu + probe đoạn), `CreativeStudioWorkspace` (render/probe đoạn), `KnowledgePage` (đầu), `CapabilitiesPage` (đầu), `IntegrationsPage` (đầu), `SettingsPage` (đầu), `OverviewPage` (đầu + quick-delegate), `useRuntime/useConnections/useMiro` hooks, `runtime/connections` services, `api/tasks/route.ts`, `CommandPalette` (đầu), `scenario/kans377-scenario.ts` (đầu).
- **Mới lướt (chưa đọc sâu handler từng dòng):** `projects`, `workflows` (ngoài 70 dòng đầu), `studio/projects*`, `studio/renders`, `editor` full timeline, `library/collections|assets` detail, `knowledge/evidence|experience`, `skills/[skillId]/validation`, `settings/[section]|connections|platforms`, `integrations/providers|platforms|models|accounts`, `desktop/[resourceId]`, `browser/[profileId]`, `live/[taskId]`, `tasks/[taskId]`, `tasks-live/[id]`, `workflows/[workflowId]/runs/[runId]`, `media-intelligence/analyses/[analysisId]`, `publishing/[publicationId]|compose`, `research/[researchId]`, `projects/[projectId]`, `schedules/[scheduleId]`, `system`, `dashboard` (redirect), `design-system/lab`, `prototype`, drawers còn lại (`TaskMonitor/Notification/AI-Assistant`), `stores/useMiroStore`, `proto-services/mock/*`, `fixtures/store.ts`.
- **Phân biệt prototype vs production:** production = mọi file gọi `/api/*` qua 6 service (`runtime`, `threads/flow`, `connections`, `platforms`, `research/library/publish` trong `miro.service`, `settings`) + BFF `app/api/**/route.ts` forward `be-proxy`; prototype = `useMiroScenario` + `proto-services/mock` + `fixtures/store` + `FourDimStateBar` presets + KANS-377 ids (`proj-kans-377`, `pub-kans-threads-01`, `ast-kans-*`, `ana-kans-01`).
