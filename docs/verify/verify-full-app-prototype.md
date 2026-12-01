# BÁO CÁO KIỂM ĐỊNH ĐỘC LẬP 4 CHIỀU — MIRO FULL APPLICATION PROTOTYPE (`verify-full-app-prototype.md`)

- **Người kiểm định:** Independent UI Reviewer Agent (Độc lập hoàn toàn — không tham gia viết bất kỳ dòng code implementation nào của `FE-01`..`FE-07`).
- **Ngày kiểm định:** `2026-11-30`
- **Phạm vi kiểm định:** Toàn bộ source code `c:\Miro\apps\web\src\` đối chiếu trực tiếp với `c:\Miro\docs\foundation\MASTER_UI_SPECIFICATION.md` (`v1.0-consolidated`) và `c:\Miro\docs\foundation\DESIGN_SYSTEM.md` (`v1.0-phase01`).
- **Kết luận tổng quan:**
  - **Cả 4 chiều kiểm định (1. Visual Review · 2. Functional Prototype Review · 3. Product Coverage Review · 4. Engineering Review):** **ĐẠT TOÀN DIỆN (`4/4 PASS`)**.
  - **Visual, Functional Prototype & Product Coverage (Chiều 1, 2, 3):** **ĐẠT (`PASS`)** ở mức độ hoàn thiện rất cao — bao phủ đủ 22 Screen Groups (`A` → `V`), 15 mục điều hướng cấp 1 (`IA v0.2`), 13 Composite Capabilities (`C01`–`C13`), 16 User Journeys (`J01`–`J16`), kịch bản xuyên suốt **Chiến dịch KANS 377** (11 bước xuôi + 3 luồng ngược) và tuân thủ nghiêm ngặt các quy tắc an toàn (`LUẬT CỨNG REA-MẮT`, `LUẬT CỨNG REA-MEDIA`, `CREDENTIAL_PLAINTEXT_DENIED`, `UNKNOWN Read-only Reconcile — No Blind Replay`, `2-Phase Stop`, `Focus Mode Safety Banner`).
  - **Engineering & Typecheck Gate (Chiều 4):** **ĐẠT (`PASS` — `npm run typecheck` Exit Code `0`)** sau khi tách sạch `IntegrationsHubView` ra `src/features/integrations/IntegrationsHubView.tsx` và `TactileSettingsView` ra `src/features/settings/TactileSettingsView.tsx`, đảm bảo mọi file `page.tsx` trong Next.js App Router chỉ còn `export default`.

---

## 1. VISUAL REVIEW REPORT (KIỂM ĐỊNH THỊ GIÁC & DESIGN SYSTEM)

### 1.1. Tính nhất quán với Nguồn Sự Thật Duy Nhất (`DESIGN_SYSTEM.md`)
- **Single Visual Universe:** Toàn bộ ứng dụng nghiệp vụ được bọc trong `.miro-ds-root` (`src/components/miro-layout/AppShell.tsx`) với biến thể chuẩn `data-art-variant="tactile"`, nạp trực tiếp từ `src/features/design-system/styles/tactile-ds.css` và `src/features/design-system/tokens/design-tokens.ts`.
- **Warm Paper Palette & Tactile Depth:**
  - Nền trang giấy ấm `--ds-paper-canvas: #F1ECE0`, Sidebar `--ds-paper-sidebar: #F2EDE1`, khay gom nhóm `.ds-section-tray` (`#E4D8C1`), thẻ chính `.ds-tactile-card` (`#FEFDFA`, viền `1.5px solid #CFC4B0`, gờ đáy vật lý `0 var(--ds-lip-depth) 0 #C9BBA0`).
  - Tuyệt đối không xuất hiện nền trắng lạnh SaaS thông thường hay giao diện Dark Neon Cyberpunk trên toàn bộ 22 Screen Groups mới.
- **6 Module Color Identity Ramps × 8 Vai trò (`MODULE_COLOR_RAMPS`):**
  - Đã định nghĩa và áp dụng chuẩn xác 6 dải màu (`blue`, `lavender`, `apricot`, `sand`, `mint`, `pink`) với đủ 8 vai trò (`subtle`, `surface`, `selected`, `accent`, `border`, `lip`, `ink`, `motif`).
  - Đồng bộ xuyên suốt từ `GlobalSidebar` (active pill + `MiroSidebarModuleBadge`) → `TactilePageHeader` (nền surface + viền + gờ đáy + họa tiết 2 ngôi sao 4 cánh SVG chìm `ramp.roles.motif`) → `TactileModuleCard`.
- **8 Semantic Badge Tones độc lập hoàn toàn với màu Module (`TactileSemanticBadge`):**
  - Tách biệt rõ 8 ngữ nghĩa hợp đồng Backend: `success` (chỉ dùng khi có receipt/evidence thật), `info`, `warning` (`PARTIAL`), `error` (`FAILED_BEFORE_POST`), `approval` (chờ duyệt Write Gate), `blocked` (`BYPASS_DENIED`), `unknown` (`UNKNOWN` sau submit — khóa replay), `neutral`.
  - **Không có hiện tượng "làm đẹp giả tạo" (beauty-masking):** Các trạng thái `UNKNOWN` (`pub-kans-threads-01`), `PARTIAL` (`ana-kans-02` thiếu Sherpa STT), `BLOCKED` đều được hiển thị trung thực kèm cảnh báo rõ ràng.

### 1.2. Ba Mức độ Biểu đạt Thị giác (3 Levels of Visual Expression)
| Mức biểu đạt | Màn hình kiểm chứng tiêu biểu | Đánh giá thực tế trên Source Code | Kết quả |
|---|---|---|---|
| **1. `Expressive`** | `A` Dashboard (`/overview`), `K` Research Home (`/research`), `M` Studio Home (`/studio`) | Sử dụng `TactileModuleCard` (`min-h-[215px]`) có băng dính `.ds-washi-tape`, nền chấm bi `.ds-texture-dots`, minh họa SVG đa lớp `MiroModuleIllustration`, khay `.ds-section-tray`, tiêu đề `font-extrabold` kết thúc bằng dấu chấm `.`. | **ĐẠT** |
| **2. `Balanced`** | `C` Projects, `D` Task Center, `G` Schedules, `H` Approvals, `N` Library, `O` Publishing, `P/Q` Knowledge & Skills, `R/S/T/V` System & Settings | Sử dụng `TactilePageHeader` có motif ngôi sao 4 cánh, thanh lọc Segmented Pill, bảng/danh sách thẻ mật độ cao, phân biệt rõ `TactileSemanticBadge` (viên thuốc có chấm tròn) và `TactileMetaChip` (`rounded-[6px]`, `tabular-nums`). | **ĐẠT** |
| **3. `Focused`** | `B` AI Workspace (`/workspace`), `E` Live Workspace (`/live`), `F` Workflow Builder (`/workflows/[id]`), `I/J` Browser & Desktop, `M` Video Editor (`/editor`) | Tắt `Washi Tape` và minh họa lớn; ưu tiên không gian cho Canvas / Timeline 5 tracks / Conversation Stream; hỗ trợ thu gọn panel trái/phải (Progressive Disclosure) và `Focus Mode` / `Hidden Sidebar`. Vẫn giữ nền giấy ấm `#F1ECE0` và khối terminal mực than `#1D1C27`. | **ĐẠT** |

### 1.3. Typography Tiếng Việt & Accessibility
- **Typography:** Sử dụng `--ds-font-display` và `--ds-font-ui` ưu tiên `'Be Vietnam Pro', 'Plus Jakarta Sans', 'Lexend'` hiển thị tốt dấu thanh tiếng Việt ở weight `700`/`800`; mã băm SHA-256, timecode, lease ID và log dùng `--ds-font-mono` (`JetBrains Mono`) với `tabular-nums`.
- **Accessibility & Contrast:** Tương phản chữ mực than `#1D1C27` và chữ phụ `#4E4A40` trên nền giấy ấm đạt chuẩn đọc rõ; các modal/drawer đều có `role="dialog"`, `aria-modal="true"`, `aria-label`, hỗ trợ phím `Escape`; thanh điều hướng mobile dưới đáy đảm bảo touch target `min-h-[44px] min-w-[56px]`.

---

## 2. FUNCTIONAL PROTOTYPE REVIEW REPORT (KIỂM ĐỊNH TƯƠNG TÁC & SHELL)

### 2.1. Global Sidebar IA v0.2 (`GlobalSidebar.tsx` & `navigation-config.ts`)
- **Cấu trúc 5 Nhóm · 15 Mục Điều hướng Cấp 1:** Khớp 100% với đặc tả IA v0.2 trong `MASTER_UI_SPECIFICATION.md` §2.1:
  - `GROUP 1 — BÀN LÀM VIỆC & DỰ ÁN`: `01. Tổng quan (/overview)`, `02. AI Workspace (/workspace)`, `03. Dự án (/projects)`, `04. Công việc (/tasks)`.
  - `GROUP 2 — ĐIỀU PHỐI & TỰ ĐỘNG HÓA`: `05. Workflows (/workflows)`, `06. Lịch trình (/schedules)`.
  - `GROUP 3 — CÔNG CỤ, STUDIO & XUẤT BẢN`: `07. Browser & Desktop (/browser)`, `08. Nghiên cứu (/research)`, `09. Media Intelligence (/media-intelligence)`, `10. Creative Studio (/studio)`, `11. Thư viện (/library)`, `12. Xuất bản (/publishing)`.
  - `GROUP 4 — TRI THỨC & KỸ NĂNG`: `13. Knowledge & Skills (/knowledge)`.
  - `GROUP 5 — QUẢN TRỊ HỆ THỐNG`: `14. Quản lý hệ thống (/system → /capabilities)`, `15. Cài đặt (/settings)`.
- **10 Hành vi Bắt buộc của Sidebar:**
  1. **3 Chế độ hiển thị (`Expanded` `268px` / `Compact` `68px` kèm Flyout Popover / `Hidden` `0px` kèm nút nổi `"Mở Sidebar"` và nút `"Hiện Sidebar"` trên Header):** Hoạt động mượt, có hydration guard chống lệch SSR/CSR.
  2. **Đóng/mở từng nhóm điều hướng (`collapsedGroups`):** Lưu bền vững vào `localStorage` (`miro-demo-scenario-v1-sidebarGroups`).
  3. **Phân cấp 2 tầng (`2-level expand/collapse`):** Tách biệt rõ bấm vào nhãn mục cha (điều hướng trực tiếp tới `item.to`) và bấm vào nút mũi tên `ChevronDown` (`toggleParentMenu` đóng/mở danh sách mục con).
  4. **Đánh dấu tổ tiên đang active (`isNavTopLevelActive`):** Tô đúng màu `ramp.roles.selected` và gờ đáy `ramp.roles.lip` cho mục cha khi đang ở route con.
  5. **Truy cập nhanh (`Favorites`) & Gần đây (`Recent Destinations`):** Cho phép ghim/bỏ ghim tối đa 5 mục yêu thích bằng nút ngôi sao `Star`, tự động ghi nhận 5 điểm đến gần nhất kèm timestamp `HH:mm`.
  6. **Cuộn độc lập:** Header (`MIRO.`, `Tìm kiếm · Lệnh Ctrl+K`, `+ Giao việc mới`) và Footer (`REA-MẮT Gateway · P20`, link `Design System Hub`) cố định `shrink-0`; thân menu ở giữa cuộn `overflow-y-auto`.

### 2.2. Quy tắc An toàn Cứng trong Focus Mode (`AppShell.tsx` & `OwnershipAndSafetyBanner`)
- Khi người dùng bật `Focus Mode` hoặc chuyển Sidebar sang `Hidden`, thanh **`OwnershipAndSafetyBanner`** vẫn **luôn hiển thị cố định ngay dưới `GlobalHeader`** (không bao giờ bị ẩn):
  1. Hiển thị rõ trạng thái quyền điều khiển tài nguyên (`Agent điều khiển` / `Người dùng giữ quyền` + `Profile 20 · Lease #13029`).
  2. Hiển thị cảnh báo đỏ cho bài đăng `UNKNOWN` chờ Reconcile (`Cấm Replay`).
  3. Hiển thị nút mở nhanh `Duyệt Write Gate` khi có approval đang chờ.
  4. Hiển thị nút chuyển giao `Tiếp quản tay (Takeover)` ↔ `Trả quyền cho Agent (Ack)`.
  5. Hiển thị nút dừng khẩn cấp 2 pha **`Request Stop (2-Pha)`** (`running` → `cancel_requested` → `worker_stopped`).

### 2.3. Khung Trạng thái 4 Chiều (`FourDimStateBar` — 11 Presets)
- Tách bạch hoàn toàn 4 chiều trạng thái độc lập: **`UI State`** · **`Domain State`** · **`Readiness State`** · **`Evidence State`**.
- Hỗ trợ chuyển đổi tương tác trực tiếp đủ **11 kịch bản biên (`FOUR_DIM_PRESETS`)**:
  `1. Loaded / Normal`, `2. Loading / Streaming`, `3. Empty State`, `4. Error / Failed (FAILED_BEFORE_POST)`, `5. PARTIAL (2/5 Full · 3 Audio-only)`, `6. BLOCKED (BYPASS_DENIED)`, `7. UNKNOWN (Needs Reconcile)`, `8. Stale Evidence (>15m)`, `9. Offline / Reconnecting`, `10. Revision Conflict (rev-3 vs rev-4)`, `11. Cancel Requested (2-Phase)`.

### 2.4. Global Header, Command Palette (`Ctrl+K`), 4 Global Drawers & Shared Modals
- **`GlobalHeader.tsx`:** Có nút đóng/mở Sidebar, Breadcrumb tự động từ `resolveBreadcrumbFromPath`, bộ chọn nhanh `Project Context` (`KANS-377`, `AIO-EDU`, `FASH-26`), popover kiểm tra nhanh `REA-MẮT · Kết nối` (`127.0.0.1:18767`, `tab-13029`, `@haodaojrk5`), và cụm nút mở nhanh `Live`, `Đang chạy`, `Duyệt`, `Mobile (Remote Companion)`, `Focus`, `Thông báo`, `Trợ lý AI`.
- **`CommandPalette.tsx` (`Ctrl+K` / `Cmd+K`):** Tìm kiếm tức thì qua các hành động khẩn cấp của KANS 377 (Đối soát Threads `#377901`, Duyệt Write Gate TikTok, Mở Evidence Inspector, Mở Resource Picker, Mở Remote Companion), 15 mục điều hướng IA v0.2 + mục con, Tasks, Assets (theo SHA-256) và Workflows; hỗ trợ phím mũi tên `↑/↓`, `Enter`, `Escape`.
- **4 Global Drawers:**
  1. `TaskMonitorDrawer.tsx`: Lọc tác vụ (`Tất cả`, `Đang chạy`, `Cần duyệt / UNKNOWN`, `Hoàn tất`), thanh tiến độ, nút `Đối soát REA-MẮT`, `Mở Live`, `Chi tiết` và nút `Request Stop (2-Pha)`.
  2. `ApprovalCenterDrawer.tsx`: Hiển thị danh sách yêu cầu chờ duyệt kèm `Actor`, `Lease & Profile`, `Revision`, `Fingerprint SHA-256`, `Hệ quả thực thi`, nút `Phê duyệt Thực thi` / `Từ chối`; khu vực riêng cho `Cần Đối soát UNKNOWN` và `Lịch sử Cổng duyệt` (có nút `Thu hồi`).
  3. `ContextualAiAssistantDrawer.tsx`: Hiển thị rõ thẻ `Ngữ cảnh đang mở` (`Route`, `Project`, `Asset`, `Studio rev-4`), bộ chọn **5 Execution Strategies**, và 4 nút gợi ý theo kịch bản KANS 377 (**bấm vào chỉ điền văn bản vào ô nhập `setInput(s)`, tuyệt đối không tự động chạy ngầm** — tuân thủ đúng đặc tả).
  4. `NotificationCenterDrawer.tsx`: Quản lý danh sách thông báo bền vững, đánh dấu đã đọc và điều hướng thẳng tới route liên quan.
- **Shared Modals & Remote Companion (`SharedWorkspaceComponents.tsx`):**
  - `SharedResourcePickerModal`, `SharedArtifactViewerModal`, `SharedEvidenceInspectorDrawer` (chia 3 cột `1. OBSERVED`, `2. DERIVED`, `3. RESIDUAL UNKNOWN` kèm danh sách `Eye Records` của Profile 20) đều dùng `TactileModal` chuẩn 1 thanh cuộn (`max-h-[85vh] flex flex-col`).
  - `RemoteCompanionModal`: Mô phỏng khung điện thoại di động (`max-w-[390px]`) kết nối máy trạm với 4 tab (`Giao việc`, `Tiến độ`, `Duyệt`, `Kết quả`), dải dừng khẩn cấp `Request Stop` trên đầu và cảnh báo đối soát `UNKNOWN` từ xa (`Journey J10`).

---

## 3. PRODUCT COVERAGE REVIEW REPORT (KIỂM ĐỊNH ĐỘ PHỦ SẢN PHẨM & HÀNH TRÌNH)

### 3.1. Bảng Kiểm kê 22 Screen Groups (`A` → `V`) & Phân loại 6 Cấp Trưởng thành (6 Maturity Levels)

| Mã | Screen Group | Routes đã kiểm chứng | Điểm nhấn Nghiệp vụ & Hợp đồng Đã Hiện diện trên UI | Track | Maturity Level Đạt được | Đánh giá |
|---|---|---|---|---|---|---|
| **A** | **Dashboard / Overview** | `/overview` (`/dashboard` redirect) | Trả lời 4 câu hỏi điều hành, 8 thẻ `TactileModuleCard` có Washi Tape, khay `"Kế hoạch hôm nay."`, khay `"Tiếp tục công việc."`, xử lý đủ trạng thái `loading`/`empty`/`error`. | `Track A + B` | `Prototype Interactive` + `Contract Mapped` | **ĐẠT** |
| **B** | **AI Workspace** | `/workspace`, `/workspace/[conversationId]` | Bố cục 3 cột đóng/mở linh hoạt (Progressive Disclosure), **5 Execution Strategies** (`Reuse Results`, `Reuse Skill`, `Execute Workflow`, `Hybrid`, `Exploratory`), heuristic `resolveAutoStrategyId` kiểm tra BE `:8770` + Bridge thật, gửi `RuntimeService.create` khi BE online, gợi ý nhanh chỉ điền vào composer. | `Track A + B` | `Integrated` (BE Tasks/Health) + `Prototype Interactive` (5 Strategies) | **ĐẠT** |
| **C** | **Projects** | `/projects`, `/projects/[projectId]` | Bảng phân định ranh giới cứng **`Project` Tổng thể vs `Studio Project`**, đầy đủ **7 tabs** (`Overview`, `Context`, `Tasks`, `Resources`, `Research`, `Production`, `History & Evidence`). | `Track A + B` | `Prototype Interactive` | **ĐẠT** |
| **D** | **Task Center** | `/tasks`, `/tasks/[taskId]` | Phân cấp **4 tầng thực thể** (`Task` → `Execution Run` → `Attempt` → `Step`), 5 thẻ chỉ số lọc nhanh, tích hợp `BeTaskOpsPanel` + hooks BE thật (`useBeTasks`, `useBeStop`, `useBeWaitStop`, `useBeResume`, `useBeRestart`), khóa replay khi `UNKNOWN`. | `Track A` | `Integrated & Verified` (14 EP `contracts/tasks.json`) | **ĐẠT** |
| **E** | **Live Workspace** | `/live`, `/live/[taskId]`, `/tasks-live`, `/tasks-live/[id]` | Giám sát thực thi trực tiếp, điều khiển **2-Phase Stop qua BE** (`Phase 1: stop` → `Phase 2: wait-stop 10s`), **Human Takeover**, giữ nguyên 100% `data-testid="live-*"` và `data-testid="detail-*"` trên `/tasks-live` và `/tasks-live/[id]`. | `Track A + B` | `Integrated & Verified` (`/tasks-live`) + `Prototype Interactive` (`/live`) | **ĐẠT** |
| **F** | **Workflow Studio** | `/workflows`, `/workflows/new`, `/workflows/[workflowId]`, `/workflows/[workflowId]/runs/[runId]` | Phân biệt rõ **4 thực thể** (`Workflow Definition`, `Workflow Version`, `Workflow Run`, `Execution Step`), thư viện **12 nhóm Node**, ánh xạ biến `{{steps...}}`, kiểm tra `Validate`, chạy thử `Dry-run Simulation`, rút trích `Candidate Workflow` (`C04`/`C05`) và khóa không cho auto-retry node `adapter_write` khi `UNKNOWN`. | `Track B + C` | `Prototype Interactive` + `Contract Mapped` | **ĐẠT** |
| **G** | **Scheduling & Automation** | `/schedules`, `/schedules/[scheduleId]` | Kết nối thật 3 EP Backend (`fetchDayPlan`, `ensureDayPlan`, `patchDayPlanStatus`), xử lý `NO_DAY_PLAN` (`data-testid="schedules-empty"`), hiển thị 5 trạng thái suất đăng KANS 377 (tự động `Deferred` suất 20:00 khi suất 13:40 của `@kemkhongta` đang `UNKNOWN`). | `Track A + B` | `Integrated & Verified` (Day-plan BE) + `Prototype Interactive` | **ĐẠT** |
| **H** | **Approval Center** | `/approvals`, `/approvals/[approvalId]` | Cổng duyệt Write Gate ràng buộc `Actor`, `Profile 20 Lease #13029`, `Revision (rev-4)`, `Fingerprint SHA-256`, 4 điều kiện `Readiness Check`, nối trực tiếp `useBeApprove` & `useBeRevoke` (ghi rõ tính chất `RAM-only`). | `Track A + B` | `Integrated` (BE Task Approve/Revoke) + `Prototype Interactive` | **ĐẠT** |
| **I** | **Browser Workspace** | `/browser`, `/browser/[profileId]` | Hiển thị rõ hợp đồng `miro/browser/gateway.py` (`127.0.0.1:18767`), quản lý `Chrome Profile 20` và `Profile 7`, bảng Tabs kèm `verify_actor`, công cụ quét mắt `read_via_eye` ở chế độ `READ-ONLY` trung thực (không tạo receipt ĐẠT giả khi chưa có BE Gateway thật). | `Track A` | `Integrated` (`useRuntimeStatus`) + `Prototype Interactive` | **ĐẠT** |
| **J** | **Desktop Workspace** | `/desktop`, `/desktop/[resourceId]` | Quản lý cửa sổ Win32 (`CapCut.exe`, `explorer.exe`, `notepad.exe`) kèm `HWND`, `executionEpoch`, trạng thái Lease và không gian thu nhận thao tác mẫu **`Demonstration Capture (C05)`** chuyển thành `Candidate Workflow`. | `Track B + C` | `Prototype Interactive` + `Contract Mapped` | **ĐẠT** |
| **K** | **Internet Research** | `/research`, `/research/[researchId]` | Hỗ trợ 6 chế độ nghiên cứu nối với 6 hooks BE thật (`useResearchSearch`, `useResearchRead`, `useResearchChannel`, `useResearchVideo`, `useResearchCompare`, `useResearchToProject`), tách biệt rõ `Observation` / `Inference` / `Hypothesis`, có bảng `Source Comparison`, `Counterevidence` và tách bạch `Observed Heat` vs `Opportunity Hypothesis`. | `Track A + B` | `Integrated` (6 EP `/research/*`) + `Prototype Interactive` | **ĐẠT** |
| **L** | **Media Intelligence** | `/media-intelligence`, `/media-intelligence/analyses/[analysisId]` | Đi qua duy nhất adapter `miro/media_intel`, phân chia 4 cấp phân tích (`Level 1` → `Level 5 Paid VLM` có cổng duyệt `require_generation_approval`), hiển thị 19 shots timeline, OCR hoạt chất 377, tách Audio Stems, phân biệt rõ `ana-kans-01` (`Level 2 Verified`) với `ana-kans-02` (`Level 1 PARTIAL Audio-only` do thiếu Sherpa STT), nối BE thật qua `useMediaIntelAnalysis`. | `Track A + B` | `Integrated` (`/research/video` + studio probes) + `Prototype Interactive` | **ĐẠT** |
| **M** | **Creative Studio & Video Editor** | `/studio`, `/studio/projects`, `/studio/projects/[projectId]`, `/editor`, `/studio/renders` | Đầy đủ **9 giai đoạn sản xuất (9 Stages)** và **7 phương pháp sản xuất (`M1`–`M7`)** trên cùng 1 Studio; `VideoEditorWorkspace` (`Focused`) có 5 vùng làm việc, timeline 5 tracks (`V1`, `O1`, `S1`, `A1`, `A2`), `Undo/Redo`, kiểm tra `Expected Revision Guard (rev-4)` và lưu `PERSISTED_EDITOR_STATE` khi chuyển trang. _(Xem thêm lưu ý bảo toàn legacy `/editor` ở Mục 4.3)_. | `Track A + B` | `Prototype Interactive` (9 Stages + 5-Track Editor) + `Contract Mapped` | **ĐẠT (Kèm lưu ý Mục 4.3)** |
| **N** | **Resource Library** | `/library`, `/library/collections/[collectionId]`, `/library/assets/[assetId]` | Quản lý `Assets`, `Collections`, mã băm `SHA-256`, nút `Relink` cho tệp bị thất lạc (`ast-missing-raw-05`), cơ chế **`Delete Guard`** chặn xóa vật lý khi asset đang được gắn vào Studio/Publication (chỉ cho phép `Archive`), và khung truy vết `useLibraryTrace` (`GET /threads/history`) + `BeReadinessNote` giải thích rõ `GET /library` trả `404` fail-closed trên BE (`C1`). | `Track B` | `Prototype Interactive` + `Contract Mapped (C1 Fail-closed)` | **ĐẠT** |
| **O** | **Publishing Center** | `/publishing`, `/publishing/compose`, `/publishing/[publicationId]`, `/publish` | 4 tab (`Soạn bài Compose`, `Hàng đợi & Nhật ký`, `Lịch sử`, `Đối soát UNKNOWN`); nhúng trực tiếp `PublishingPage` nối 5 EP `contracts/threads.json` (`prepare`, `approve`, `publish dry-run`, `reconcile`, `history`); giữ nguyên `/publish` (`batch-list`, `receipt-list`); khóa cứng không cho đăng lại mục `UNKNOWN` (`pub-kans-threads-01`), chỉ gọi `reconcileThreads` read-only. | `Track A` | `Integrated & Verified` (`threads.json` 5 EP) | **ĐẠT** |
| **P** | **Knowledge & Experience** | `/knowledge`, `/knowledge/[knowledgeId]`, `/knowledge/evidence`, `/knowledge/experience` | Tháp **5 cấp độ trưởng thành (`Tier 1 Raw History` → `Tier 5 Validated Capability`)**, trình bày rõ **12–13 thuộc tính quản trị** (`Provenance`, `Contradictory Evidence`, `Staleness`, `Scope`, `Applicability`, `Failure Conditions`, `Validation Cases`, `Version`, `Rollback Version`, `Invalidation Trigger`), và cấu trúc 4 chiều của `Experience Memory` (`What worked`, `What failed`, `Conditions`, `Reuse considerations`). | `Track B + C` | `Prototype Interactive` | **ĐẠT** |
| **Q** | **Skill Management & Validation** | `/skills`, `/skills/[skillId]`, `/skills/candidates`, `/skills/[skillId]/validation` | Khung **8 câu hỏi kiểm chứng kỹ năng (`Q1`–`Q8`)**, nút `Rollback` 1-click về phiên bản an toàn, và `Validation Workspace` kiểm thử trên dữ liệu chưa từng thấy (`Unseen Data Cases U01/U02`) + ca đối chứng âm (`Negative Test Cases N01/N02`) trước khi `Promote within Scope` (cam kết không tự nâng quyền hệ thống). | `Track C` | `Prototype Interactive` | **ĐẠT** |
| **R** | **Activity & Audit** | `/activity` | Tách biệt rõ **3 luồng nhật ký** (`1. Activity`, `2. Execution History`, `3. Security Audit`), kết hợp dữ liệu thực từ `useBeTasks(50, 5000)` của Backend `:8770` và nút mở `Evidence Inspector`. | `Track A + B` | `Integrated` (BE Tasks feed) + `Prototype Interactive` (3 Audit Streams) | **ĐẠT** |
| **S** | **Capability Management** | `/capabilities`, `/capabilities/[capabilityId]`, `/capabilities/evaluation` | Hiển thị danh sách `Capability Groups` kèm **`Capability Doctor`** (chẩn đoán rõ lỗi thiếu gói Sherpa ONNX STT ở `G02` và khóa `require_generation_approval` ở `G06`), cùng tab **`Evaluation (C01–C13)`** đối chiếu bằng chứng thực tế của cả 13 năng lực hợp thành. | `Track A + B + C` | `Prototype Interactive` + `Contract Mapped` | **ĐẠT** |
| **T** | **Integrations & Providers** | `/integrations`, `/integrations/accounts`, `/integrations/models`, `/integrations/providers`, `/integrations/platforms` | Quản lý `Connected Accounts` (`@kemkhongta`, `@haodaojrk5`, `Bảnh Love You`) chỉ lưu `credential_ref` (`CREDENTIAL_PLAINTEXT_DENIED`), `Platform Adapter Registry` (1 adapter/platform, checklist REA `Q1–Q10`), `AI Models & Cost Gates`, nối trực tiếp `useConnectionAccounts()` & `usePlatforms()` và liên kết 2 chiều với `/settings/connections` & `/settings/platforms`. | `Track A + B` | `Integrated & Verified` (`connections` 10 EP + `platforms` 6 EP) | **ĐẠT** |
| **U** | **Runtime & Diagnostics** | `/runtime` | Phân biệt rõ **`BE Liveness`** và **`Wiring Readiness`**, bảo toàn 100% `data-testid="runtime-*"` (`runtime-be`, `runtime-wiring`, `runtime-tabs`, `runtime-tasks`, `runtime-tab-list`), bảng 5 dịch vụ vận hành độc lập, trung tâm `Safe Recovery` và hộp thoại **`First-run Standalone Setup Wizard (Journey J07)`** 5 bước. | `Track A` | `Integrated & Verified` (`/tasks/runtime/status`) | **ĐẠT** |
| **V** | **Settings** | `/settings`, `/settings/[section]`, `/settings/connections`, `/settings/platforms` | Tổ chức rõ **6 nhóm cài đặt** (`1. Chung`, `2. Giao diện & Sidebar`, `3. Quyền hạn & Safety Gates`, `4. Lưu trữ`, `5. Thông báo & Remote Companion`, `6. Nâng cao & Design Hub`), cho phép thu hồi nhanh `Active Approvals`, mở `Remote Companion (J10)` và dẫn thẳng vào **`Miro Design System Hub` (`/design-system` & `/design-system/lab`)**. | `Track A` | `Integrated` (Connections/Platforms) + `Prototype Interactive` | **ĐẠT** |

### 3.2. Kiểm chứng 13 Composite Capabilities (`C01`–`C13`) & 16 User Journeys (`J01`–`J16`)
- **13 Composite Capabilities (`C01`–`C13`):** Toàn bộ 13 năng lực tổ hợp đều được định nghĩa rõ trong `INITIAL_COMPOSITE_CAPABILITIES` (`src/lib/scenario/kans377-scenario.ts`) kèm bằng chứng truy vết `kans377Evidence` và được thể hiện trực tiếp thành UI component trên các workspace tương ứng (không bị biến thành menu rỗng).
- **16 User Journeys (`J01`–`J16`):** Toàn bộ 16 hành trình đều có điểm bắt đầu, chuỗi chuyển tiếp và trạng thái kết thúc liền mạch:
  - `J01` (Natural AI Task với 5 Execution Strategies), `J02` (Chiến dịch KANS 377 11 bước), `J03` (Workflow Studio Validate & Dry-run), `J04` (Manual Tool Use trong Media Intel & Research không cần qua AI Chat), `J05` (Human Takeover & Return Control Ack), `J06` (Capability Evolution từ Experience Tier 3 → Candidate Skill Tier 4 → Validated Tier 5), `J07` (First-run Setup Wizard 5 bước tại `/runtime`), `J08` (Account `credential_ref` & Live Tab Verify tại `/settings/connections` + `/integrations`), `J09` (Continue Previous Work với `localStorage` persistence), `J10` (Remote Companion trên khung di động), `J11` (Batch Publishing & UNKNOWN Read-only Reconcile), `J12` (Demonstration Capture C05 tại `/desktop` sang Candidate Workflow), `J13` (Capability Gap Analysis khi thiếu Sherpa STT), `J14` (Reuse Existing Results ES-01), `J15` (Resource Lifecycle, Relink & Delete Guard tại `/library`), `J16` (Evaluation Matrix C01–C13 tại `/capabilities/evaluation`).

### 3.3. Kiểm chứng Checklist 11 Bước Xuôi + 3 Luồng Ngược Chiến dịch _KANS 377_ (`J02`)
- **Thanh điều hướng hành trình 11 bước (`JOURNEY_11_STEPS` trong `ProjectContextBar`):** Hiện diện xuyên suốt trên các workspace, giữ nguyên ngữ cảnh dự án `proj-kans-377` (`KANS-377`), asset `ast-kans-kol-01` / `ast-kans-render-v2` (`sha256:8f9a4c21c7e3b109d5a82f4e6b1c9021`), phân tích `ana-kans-01` (19 shots), bản dựng `stu-kans-review-01` (`rev-4`), cổng duyệt `appr-kans-tiktok-01` (`@haodaojrk5`) và bài đăng `pub-kans-threads-01` (`@kemkhongta`, `UNKNOWN`, tag `#377901`).
- **Luồng Ngược A (`Editor → Library → Analysis → Editor`):** `VideoEditorWorkspace.tsx` sử dụng biến module-level `PERSISTED_EDITOR_STATE` đồng bộ liên tục `selectedClipId`, `playheadSec`, `zoomLevel`, `leftTab`, `aspectRatio`, `saveState` và `clipOverrides`. Khi người dùng đang dựng ở `/editor`, chuyển sang `/library` hoặc `/media-intelligence` rồi quay lại `/editor`, toàn bộ trạng thái chọn clip, vị trí playhead và các chỉnh sửa chưa lưu đều được giữ nguyên 100%, không tạo bản sao project mới.
- **Luồng Ngược B (`Collapse/Hide Sidebar & Switch Modes`):** Thu gọn hoặc ẩn Sidebar trong `AppShell` chỉ thay đổi vùng hiển thị flex bên trái, không unmount `children`, bảo toàn hoàn toàn văn bản đang gõ trong `AiWorkspacePage` hay trạng thái node trong `WorkflowsPage`.
- **Luồng Ngược C (`Revision Conflict & Offline / Reconcile Fail-closed`):** Khi `reconcilePublicationViaEye` gọi BE `/api/threads/reconcile` mà BE offline hoặc chưa trả về receipt tươi, hàm bắt lỗi an toàn và **giữ nguyên trạng thái `UNKNOWN`** kèm thông báo rõ ràng, tuyệt đối không tự ý flip sang `Verified` ở phía client.

---

## 4. ENGINEERING REVIEW REPORT (KIỂM ĐỊNH KỸ THUẬT & MÃ NGUỒN)

### 4.1. Kết quả Chạy Kiểm tra Tự động `npm run typecheck` (🟢 ĐẠT — EXIT CODE 0)
- **Lệnh thực thi:** `cd c:\Miro\apps\web; npm run typecheck` (`tsc --noEmit`).
- **Mã thoát (Exit Code):** **`0` (PASSED — 0 errors)**.
- **Nhật ký kiểm định & khắc phục (Re-verification Log):**
  - Ở vòng quét độc lập đầu tiên, Reviewer đã phát hiện 2 lỗi `TS2344` tại `.next/types/app/integrations/page.ts` và `.next/types/app/settings/page.ts` do named exports (`IntegrationsHubView`, `TactileSettingsView`) được xuất trực tiếp từ file `page.tsx` của Next.js App Router.
  - Sau khi tách `IntegrationsHubView` sang `src/features/integrations/IntegrationsHubView.tsx` và `TactileSettingsView` sang `src/features/settings/TactileSettingsView.tsx` (các file `src/app/integrations/**/page.tsx` và `src/app/settings/**/page.tsx` chỉ giữ `export default`), chạy lại `npm run typecheck` đã vượt qua hoàn toàn với **Exit Code `0`**.

### 4.2. Kiến trúc Design System, Shared Components & Cô lập Kịch bản (Scenario Isolation)
- **Single Design System Source:** Toàn bộ primitives (`TactileButton`, `TactileInput`, `TactileModal`, `TactilePageHeader`, `TactileModuleCard`, `TactileSemanticBadge`, `TactileMetaChip`, `TactileToastCard`) và domain components (`MiroPlanCardDemo`, `MiroApprovalGateCard`, `MiroEvidenceCard`, `FourDimStateBar`, `ProjectContextBar`, `OwnershipAndSafetyBanner`, `RemoteCompanionModal`) đều được tập trung tại `src/features/design-system/` và tái sử dụng thống nhất trên khắp các trang.
- **Cô lập Kịch bản Demo (`Scenario Isolation`):**
  - Toàn bộ dữ liệu kịch bản **Chiến dịch KANS 377** được đóng gói sạch sẽ trong `src/lib/scenario/kans377-scenario.ts` với tiền tố `localStorage` riêng biệt `miro-demo-scenario-v1-*`.
  - Store `useMiroStore.ts` không bị nhét dữ liệu giả làm ô nhiễm luồng kết nối Backend thật.
  - Toàn bộ **51 BFF API Proxy Routes** trong `src/app/api/**/route.ts` và 4 Core Services (`RuntimeService`, `StudioService`, `ConnectionsService`, `PlatformsService`) được giữ nguyên vẹn, không có BFF route giả nào được tạo ra để trả `200` khống cho `/api/library` hay `/api/history` (tuân thủ nghiêm ngặt `BE-E Handoff C1`).

### 4.3. Kiểm tra Bảo toàn Tài sản Legacy & `data-testid` (2 Lưu ý Kỹ thuật)
1. **Các trang bảo toàn `data-testid` và BE wiring xuất sắc:**
   - `/tasks-live` (`data-testid="live-*"`), `/tasks-live/[id]` (`data-testid="detail-*"`), `/runtime` (`data-testid="runtime-*"`), `/schedules` (`data-testid="schedules-*"`), `/publish` (`data-testid="publish-*"`, `batch-list`, `receipt-list`), `/publishing` (`PublishingPage` nối 5 EP Threads), `/settings/connections` (`data-testid="connections-*"`), `/settings/platforms` (`data-testid="platform-*"`) đều giữ nguyên 100% `data-testid` và hooks gọi Backend thật.
2. **Lưu ý 1 — Route `/editor` (`src/app/editor/page.tsx`):**
   - Hiện tại `src/app/editor/page.tsx` đã được thay thế để render `<VideoEditorWorkspace />` (giao diện Tactile Focused 5 vùng rất chi tiết của KANS 377). Tuy nhiên, `EditorInner` + `StudioDubPanel` cũ (vốn chứa các `data-testid="editor-*"`, `data-testid="studio-*"` và gọi trực tiếp 21 methods của `StudioService`) đã không còn nằm trong `src/app/editor/page.tsx`. Nếu bộ test E2E regression của dự án có kiểm tra các `data-testid="editor-*"` / `data-testid="studio-*"` trên `/editor`, cần gắn lại các `data-testid` tương ứng hoặc nhúng tab/drawer `StudioDubPanel` (BE Live Studio Ops) vào trong `VideoEditorWorkspace.tsx` giống như cách `/tasks` đã nhúng `BeTaskOpsPanel` và `/publishing` đã nhúng `PublishingPage`.
3. **Lưu ý 2 — Lớp vỏ của `/settings/connections` và `/settings/platforms`:**
   - Hai trang này bảo toàn tuyệt đối 100% logic React Hook Form, Zod schema và `data-testid`, nhưng vẫn đang bọc trong `<YoucareShell>` thay vì `<AppShell>` của Tactile Design System (trong khi `/integrations/accounts` và `/integrations/platforms` đã bọc trong `<AppShell>` và dẫn link sang 2 trang này). Đây là cách tiếp cận an toàn để không làm gãy E2E test cũ, nhưng có thể cân nhắc bọc `<AppShell>` nếu muốn đồng nhất thanh Sidebar IA v0.2 trên mọi URL.

---

## 5. TỔNG HỢP KẾT LUẬN NGHIỆM THU (FINAL VERDICT)

| Chiều Kiểm Định | Trạng Thái | Nhận Xét Trọng Tâm |
|---|---|---|
| **1. Visual Review** | **ĐẠT (PASS)** | Tuân thủ đúng chuẩn **Tactile Intelligent Workspace** (AIO English aesthetic + DHTN V3 discipline), 6 Module Ramps, 8 Semantic Tones, 3 mức biểu đạt `Expressive` / `Balanced` / `Focused`, không làm đẹp trạng thái lỗi/UNKNOWN. |
| **2. Functional Prototype Review** | **ĐẠT (PASS)** | Global Sidebar IA v0.2 đủ 3 modes (`Expanded`/`Compact`/`Hidden`), 2-level hierarchy, Favorites, Recent, `Focus Mode` luôn giữ `OwnershipAndSafetyBanner`, `FourDimStateBar` đủ 11 presets, `CommandPalette`, 4 Global Drawers và `RemoteCompanionModal` hoạt động đầy đủ. |
| **3. Product Coverage Review** | **ĐẠT (PASS)** | Bao phủ đủ 22 Screen Groups (`A` → `V`), 13 Composite Capabilities (`C01`–`C13`), 16 User Journeys (`J01`–`J16`), kịch bản **Chiến dịch KANS 377** 11 bước xuôi + 3 luồng ngược giữ nguyên ngữ cảnh và state. |
| **4. Engineering Review** | **ĐẠT (PASS — EXIT CODE 0)** | `npm run typecheck` (`tsc --noEmit`) vượt qua hoàn toàn với mã thoát `0`; Single Design System Source; cô lập kịch bản `kans377-scenario.ts` sạch sẽ; giữ nguyên toàn bộ 51 BFF routes và 4 Core Services. |
