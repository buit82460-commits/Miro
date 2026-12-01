# Miro — Full Frontend Verification & Product Acceptance Audit

**Ngày:** 2026-11-28  
**Trạng thái:** `PARTIAL / NOT VERIFIED` — source audit và typecheck hoàn tất; browser/runtime acceptance bị chặn.  
**Mục tiêu:** Đối chiếu triển khai đang có với `docs/foundation/MASTER_UI_SPECIFICATION.md`, `docs/foundation/DESIGN_SYSTEM.md` và checklist người dùng cung cấp trong `Pasted text.txt`.

## A. Executive verdict

Frontend **chưa đủ bằng chứng để nghiệm thu** và **chưa sẵn sàng tích hợp production**. Source cho thấy nhiều workspace được dựng như prototype tương tác, nhưng các luồng quan trọng đang báo “Verified”/“đã đọc qua REA-MẮT” bằng dữ liệu giả lập tại client. Đây là defect ưu tiên cao vì UI có thể khiến người dùng tin rằng đã có receipt/evidence thật.

Audit hiện mới xác minh source tĩnh và typecheck. Chưa xác minh giao diện render, thao tác control, network, console hay journeys trên browser. Vì vậy không có screen/action/journey nào được kết luận runtime `PASS`.

## B. Test environment

- **Branch / HEAD:** `ui/port-prototype-v2` / `3d71635`.
- **Source được phục vụ:** working tree hiện tại, có nhiều file sửa và file mới chưa commit; không phải snapshot chỉ gồm HEAD.
- **Frontend:** Next.js 15.5.29 báo `Ready` tại `http://127.0.0.1:3100`.
- **URL dự kiến:** Application `http://127.0.0.1:3100/overview`; Dashboard cùng URL; AI Workspace `http://127.0.0.1:3100/workspace`; Design Hub `http://127.0.0.1:3100/design-system`.
- **URL access:** chưa xác minh được bằng HTTP/browser. GET từ môi trường kiểm tra bị từ chối bởi quyền socket (`An attempt was made to access a socket in a way forbidden by its access permissions`). Các URL trên là địa chỉ Next dev server đã in ra, không phải bằng chứng người dùng/browser truy cập thành công.
- **Backend/CDP:** chưa xác minh được listener ở `8770`/`9222` do giới hạn truy cập socket của môi trường; không có browser session được xác nhận/gắn với Browser Gateway.
- **Application mode:** Prototype / Interactive Demo theo metadata `KANS 377 Prototype` và việc root luôn mount `MiroScenarioProvider`.
- **Typecheck:** `npm run typecheck -- --incremental false` — **PASS**, exit code `0`.
- **Giới hạn:** chưa chạy build/lint/browser tests; không kiểm tra screenshots/viewport hay thao tác thật. Eye collectors trong backend hiện có cho Threads/Freelance; không thấy collector tổng quát cho UI Miro. `read_via_eye` yêu cầu browser session đã được bind, không tự mở/navigate trang.

## C. Screen coverage

Master UI spec khai báo 22 screen groups A–V. Source có route cho phần lớn workspace chính (overview, workspace, projects, tasks/live, workflows/schedules, browser/desktop, research, media intelligence, studio/editor, library/publishing, knowledge/skills, capabilities/system, integrations/settings/runtime). **Route tồn tại không được tính là màn hình đã kiểm chứng.** Chưa trực tiếp mở được route nào trên browser.

Một số route ownership còn mơ hồ:

- `/publish` giữ giao diện batch/receipt legacy trong khi `/publishing` là giao diện publishing mới.
- `/media` giữ trang legacy nhập `video_id` và xem JSON trong khi `/media-intelligence` là màn mới.
- `/desktop` mount lại `BrowserPage` ở chế độ desktop; chưa thấy workspace Desktop độc lập.
- `/skills` và `/skills/candidates` tái sử dụng `KnowledgePage` theo tab.
- `/editor` dùng `VideoEditorWorkspace`; source cũ mô tả timeline/clip/subtitle/render. Việc giữ đủ chức năng cũ chưa được runtime xác minh.
- Không thấy route First-run Setup hoặc Remote Companion chuyên biệt.

## D. Defect register — source evidence

### CRITICAL

1. **Approval có thể tạo kết quả đăng “Verified” giả.** `approveRequest()` cập nhật publication/task thành verified/completed, gắn URL và post ID cố định; không thấy API call hay receipt mới. Ảnh hưởng: báo sai kết quả external action. Evidence: `apps/web/src/lib/scenario/kans377-scenario.ts:2687–2720`.
2. **Reconcile giả lập `rea-eye` evidence.** `reconcilePublicationViaEye()` tự tạo Threads URL, post ID và `eyeEvidenceId`, rồi chuyển trạng thái sang Verified trong scenario store. Evidence: `apps/web/src/lib/scenario/kans377-scenario.ts:2751–2785`.
3. **Nút Browser “read_via_eye”/“verify_actor” giả thành công.** `runManualEyeTool` chỉ đợi timer rồi ghi action/toast thành công; không gọi Browser Gateway hoặc eye collector. Evidence: `apps/web/src/features/browser/BrowserPage.tsx:107–114,494–522`.

### HIGH

4. **Các trang nghiệp vụ chính dùng fixture/scenario thay Backend.** Projects, Tasks, Research, Media Intelligence và Workflows lấy dữ liệu từ `useMiroScenario()`; provider seed entity vào React state. Phân loại: `D — Interactive Demo`, chưa phải Backend integration đã xác minh. Evidence: `apps/web/src/app/providers.tsx`; `apps/web/src/lib/scenario/kans377-scenario.ts:2540–2599` và feature page call sites.
5. **Tạo task nhanh tạo task RUNNING tổng hợp.** Tiến độ 25%, lease/run/epoch và event plan được tạo tại client; không có bằng chứng task service được gọi. Evidence: `apps/web/src/lib/scenario/kans377-scenario.ts:2897+`; `apps/web/src/features/tasks/TasksPage.tsx:420`.
6. **Stop/Resume/Restart trong Task Center là scenario state.** Resume/Restart chỉ đổi local state/banner; Stop không được xác minh gọi task lifecycle API. Evidence: `apps/web/src/features/tasks/TasksPage.tsx:186`; `apps/web/src/lib/scenario/kans377-scenario.ts:2663+`.
7. **Research “live scan” khẳng định đã đọc 15/15 qua eye bằng timer.** Không thấy Gateway call trong handler. Trang cũng đánh dấu maturity `Verified`. Evidence: `apps/web/src/features/research/ResearchPage.tsx:205–214,243–245`.
8. **Workflow preflight/simulation/execution báo thành công giả.** Preflight tự đặt pass, simulation dùng `setTimeout` chạy node và lên 100%, nút “real execution” không gọi runner/backend. Evidence: `apps/web/src/features/workflows/WorkflowsPage.tsx:456–502`.
9. **Media Intelligence gắn nhãn Verified từ scenario; action cấp Level 5 chỉ đổi lựa chọn/toast.** Không xác minh approval VLM hay generation API. Evidence: `apps/web/src/features/media-intelligence/MediaIntelligencePage.tsx:68–101,217–222,990–1004`.
10. **Library và Studio có thao tác không persist.** Archive/relink chỉ notice/local scenario; render được enqueue giả; video editor lưu draft module-memory, playback timer và nút Save đổi state cục bộ. Evidence: `apps/web/src/features/library/LibraryPage.tsx:61–68,194–205`; `apps/web/src/features/studio/CreativeStudioWorkspace.tsx:377–411`; `apps/web/src/features/studio/VideoEditorWorkspace.tsx:69–87,162–208,252–275`.
11. **“Online/Connected” hiển thị bằng chuỗi cố định.** Header/Sidebar dùng chấm xanh và nhãn REA-MẮT/Profile 20/Connected mà không có runtime health source. Evidence: `apps/web/src/components/miro-layout/GlobalHeader.tsx:154–159`; `GlobalSidebar.tsx:486–490,505`.

### MEDIUM

12. **Sidebar không thu gọn được menu cha đang active.** `isParentExpanded = expandedParents[item.id] || isActive` khiến active parent luôn mở dù người dùng toggle false. Evidence: `GlobalSidebar.tsx:78–95`.
13. **Child route dùng query không active/breadcrumb đúng; compact flyout thiếu keyboard focus.** Query child bị so với URL không query; flyout mở/đóng bằng hover. Evidence: `GlobalSidebar.tsx:99–106,203–206`; `GlobalHeader.tsx:66`.
14. **Tìm task trong Command Palette không mở đúng task.** Chọn kết quả luôn điều hướng `/tasks`, bỏ task ID. Evidence: `CommandPalette.tsx:131–139`.
15. **Trang Projects có trạng thái khởi đầu/deep-link sai.** `/projects` mặc định detail view; ID không hợp lệ fallback sang active project. Thêm project rule chỉ ở state cục bộ. Evidence: `ProjectsPage.tsx:87,102,173`.
16. **Vi phạm quy tắc Design System trong luồng chính.** Nhiều component dùng raw `<button>`, `<table>` và HEX literals thay vì shared controls/tokens; phát hiện ở GlobalSidebar, BrowserPage, TasksPage, ProjectsPage, ResearchPage, WorkflowsPage, Library/Publishing và Integrations. Evidence ví dụ: `GlobalSidebar.tsx:129,164,182,209`; `BrowserPage.tsx:305`; `TasksPage.tsx:288,296`; số literal HEX được reviewer đếm trong các file còn lại.
17. **Một số màn còn style legacy/split presentation.** `/publishing` ghép shell tactile với form cũ; `/schedules`, `/integrations`, `/runtime`, `/media` còn YoucareShell/style legacy. Cần xác nhận visual quality trên browser.

## E. API / interaction classification

- **A — REAL API VERIFIED:** chưa có action nào được xếp loại này từ bằng chứng hiện tại.
- **B — REAL API CONNECTED BUT NOT VERIFIED:** có một số hooks/service thật, gồm Connections, Runtime, Platforms, day-plan Schedule và Publishing compose. Chưa xác minh response/behavior runtime. Không bấm thao tác publish live.
- **C — CONTRACT MAPPED:** có BFF/API routes nhưng backend route/capability còn thiếu hoặc trả danh sách rỗng/dry-run; cần phân loại theo từng operation khi runtime audit tiếp tục.
- **D — INTERACTIVE DEMO:** các trang scenario-backed và interactions nêu trong defects 4–10.
- **E/F/G:** số action static/missing/blocked chưa được đếm toàn diện.

Không có mẫu số action/screen đáng tin để công bố tỷ lệ hoàn thành. Chưa kiểm tra từng button/tab/filter/form, error status, network request, console hay responsive viewport.

## F. J01–J16 journey status

`P/U` = route/source có một phần nhưng chưa được xác minh khi chạy; `M/U` = chưa thấy luồng cần thiết và cũng chưa runtime verify. Không journey nào đủ evidence để kết luận PASS.

| Journey | Kết quả | Ghi chú |
|---|---|---|
| J01 Natural AI Task | P/U | Workspace/live routes; task source là scenario. |
| J02 Content Research & Production | P/U | Domain routes có mặt; identity/E2E chưa xác minh. |
| J03 Workflow Automation | P/U | Workflow/schedule routes; execution/persistence chưa xác minh. |
| J04 Manual Tool Use | P/U | Research/media/editor routes; thao tác thật chưa xác minh. |
| J05 Human Takeover & Recovery | P/U | UI có mặt; lifecycle controls hiện dùng local state. |
| J06 Capability Evolution | P/U | Knowledge/Skills/Candidates routes; promotion/validation chưa xác minh. |
| J07 First-run Setup | M/U | Chưa thấy route/wizard. |
| J08 Provider & Account Setup | P/U | Settings/Connections routes và hooks; chưa runtime verify. |
| J09 Continue Previous Work | M/U | Persistence sau reload chưa được chứng minh; scenario dùng `useState`. |
| J10 Remote Delegation | M/U | Scenario có quick delegation; chưa thấy Remote Companion flow độc lập. |
| J11 Batch Publishing & UNKNOWN Reconciliation | P + CRITICAL | Flow có trong scenario nhưng có thể tạo receipt/evidence giả. |
| J12 Demonstration to Candidate Workflow | P/U | Route/data có mặt; capture và promotion durable chưa xác minh. |
| J13 Capability Unavailable | P/U | Capability states có trong scenario; readiness thật chưa xác minh. |
| J14 Reuse Existing Knowledge | P/U | Knowledge/Experience seeded; retrieval thật chưa xác minh. |
| J15 Resource Lifecycle | P/U | Library routes; persistence/delete guard chưa xác minh. |
| J16 User Feedback & Evaluation | P/U | Views có mặt; evidence-backed feedback loop chưa xác minh. |

## G. Preservation review

Không thấy route cũ nào bị xóa trong diff đã xem. Có nguy cơ domain ownership bị chia đôi (`/publish`–`/publishing`, `/media`–`/media-intelligence`). `/editor` được thay implementation, giữ query `project`, nhưng cần thao tác thật để xác nhận timeline, subtitles, render và các chức năng cũ còn đủ.

## H. Verdict matrix

| Dimension | Verdict | Lý do |
|---|---|---|
| Design System consistency | FAIL | Raw controls/hex và các trang style legacy. |
| Visual quality | NOT VERIFIED | Không truy cập được browser pixels/viewport. |
| Screen coverage | NOT VERIFIED | Có route inventory nhưng chưa mở và kiểm tra screens. |
| Functional completeness | FAIL | Các luồng quan trọng demo/local và báo success giả. |
| Interaction completeness | NOT VERIFIED | Chưa thao tác kiểm tra toàn bộ controls. |
| API integration | FAIL / PARTIAL | Một số route nối API; core screens scenario-backed; chưa runtime verify. |
| State management | FAIL / PARTIAL | Scenario và editor state không persist; một số service có thật. |
| Responsive | NOT VERIFIED | Chưa kiểm tra viewport. |
| Accessibility | FAIL / NOT VERIFIED | Có raw controls/keyboard gap; chưa chạy kiểm tra đầy đủ. |
| Existing functionality preservation | NOT VERIFIED | Route còn nhưng migration semantics chưa kiểm tra. |
| User journeys | NOT VERIFIED | 0/16 journey có runtime evidence. |
| Engineering quality | CONDITIONAL PASS | Typecheck PASS; các kiểm tra khác chưa chạy. |
| Prototype readiness | FAIL | Các trạng thái verified/evidence giả làm sai lệch demo. |
| Production readiness | FAIL | Chưa chứng minh integration/runtime và có critical false-success paths. |

## I. Correction batch đề xuất

1. Tách scenario demo khỏi action production; hiển thị nhãn DEMO rõ trên shell và mọi state.
2. Gỡ/khóa các nút tạo Verified/receipt/read_via_eye giả; chỉ cho success khi có Backend response và evidence phù hợp.
3. Nối Task Center, Research, Workflows và Media Intelligence vào API thật hoặc ghi rõ trạng thái demo/blocked; không sinh tiến độ/lease/receipt thành công giả.
4. Nối và persist Library/Studio/Editor; phân biệt draft/local preview với đã save/render thật.
5. Sửa route ownership `/publish`/`/publishing`, `/media`/`/media-intelligence`, và xác định rõ Desktop/Skills workspace.
6. Sửa Sidebar active-collapse, query child breadcrumbs, compact keyboard access, Command Palette task deep-link và Projects landing/deep-link.
7. Chuyển raw controls và màu trực tiếp sang shared tactile components/tokens; rà toàn bộ shell/legacy pages theo Design System.
8. Khi Browser Gateway có session đọc hợp lệ và URL reachable, tiếp tục browser audit: route/viewport screenshots, interactions, console/network, persistence, error cases, rồi chạy các journey J01–J16 trong môi trường cách ly.

## J. Audit limits / next evidence required

Để chuyển kết luận từ source-only sang live acceptance cần URL mà browser test environment truy cập được, Backend/fixture mode được xác định, và một Gateway-managed read session/eye collector phù hợp với ứng dụng Miro. Tới lúc có các bằng chứng đó, giữ verdict UI visual, interaction, network, console và user journeys ở `NOT VERIFIED`; không ghi báo cáo này thành full acceptance PASS.
