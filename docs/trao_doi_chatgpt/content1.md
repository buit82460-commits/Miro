Đúng, bây giờ tôi hiểu chính xác kết quả Antigravity đã tạo ra. **Đó là Miro Design System Hub — nơi quản lý, thử nghiệm và chuẩn hóa thiết kế, chưa phải giao diện của ứng dụng Miro thực tế.**

Sidebar hiện tại gồm Visual Lab, Product Architecture, Visual Identity, Design Foundation, Common Components… là Sidebar của Design System, không phải Sidebar nghiệp vụ của Miro.

Bây giờ chúng ta cần bước quan trọng hơn:

**MIRO — Product Architecture, Information Architecture & Master Application UI Specification.**

Đây sẽ là tài liệu mô tả toàn bộ ứng dụng Miro để Antigravity biết phải xây dựng sản phẩm gì, có những menu nào, từng trang có chức năng gì, các trang liên kết với nhau như thế nào và người dùng thực hiện công việc ra sao.

Tôi đã mở lại báo cáo `web-screens-report.md` và Frontend Phase 01 Audit. Trong các báo cáo này, Miro đã có khoảng 32 page routes, hơn 50 API proxy routes, nhiều feature components, hooks, services và một AppShell cũ chứa 16 mục điều hướng cùng các drawer toàn cục. Đây là nguồn tài sản nghiệp vụ quan trọng cần tận dụng, mặc dù không phải tất cả implementation đều hoạt động hoặc còn phù hợp.&#x20;

Tôi sẽ **không yêu cầu Antigravity sao chép bố cục UI cũ**, nhưng bắt buộc nó đọc UI cũ, source code và luồng nghiệp vụ cũ để không bỏ sót chức năng.

# **1. Định hình hai sản phẩm giao diện của Miro**

# **Miro.**

## **Design Hub.**

Đã xây dựng nền tảng

Visual Foundation Lab

Product Architecture

Visual Identity

Design Tokens

Common Components

Domain Components

Interaction Patterns

Reference Screens

Governance

## **Miro Application.**

Phạm vi thiết kế tiếp theo

Dashboard

AI Workspace

Projects & Tasks

Workflow & Automation

Browser & Desktop

Research & Creative Studio

Library & Publishing

Knowledge & Skills

System Management

**Shared Design Tokens · Components · Illustrations · Patterns**

Một nguồn implementation dùng chung. Không tạo Design System thứ hai.

Design Hub tiếp tục được giữ lại để quản lý và phát triển thiết kế lâu dài. Miro Application là nơi người dùng thực sự giao việc cho AI, nghiên cứu, sản xuất nội dung, tự động hóa và quản lý công việc.

# **2. Đề xuất cấu trúc Sidebar của ứng dụng thật**

Tôi muốn Sidebar có cấu trúc phân cấp và khả năng mở rộng lâu dài. Không muốn sau này mỗi lần thêm capability mới thì lại phải thiết kế lại toàn bộ hệ thống điều hướng.

Hai yêu cầu bạn vừa bổ sung sẽ trở thành tính năng bắt buộc:

- **Collapse / Expand Sidebar:** Thu gọn thành thanh icon, mở rộng trở lại hoặc ẩn hoàn toàn khi cần tập trung làm việc.
- **Expandable Navigation:** Menu cha và nhóm menu có thể mở rộng, thu gọn để tổ chức thêm các chức năng con trong tương lai.

Dưới đây là mô hình điều hướng tôi đề xuất cho ChatGPT B phản biện. Bạn có thể thử trực tiếp thao tác thu gọn Sidebar và mở menu con.

Mở rộngThu gọnẨn

# **Miro.**

Tìm kiếm · Ctrl+K

&#x20;Giao việc mớiWORKSPACE

Tổng quan

AI Workspace

Hội thoạiLịch sử hội thoạiArtifacts

Dự án

Tác vụ

Live Workspace

AUTOMATION

Workflows

Lịch trình

Phê duyệt

TOOLS & CREATION

Trình duyệt

Desktop

Nghiên cứu

Media Intelligence

Creative Studio

Content PlanningMedia ProjectsVideo EditorRender & Export

Thư viện

Xuất bản

KNOWLEDGE

Tri thức

Skills

SYSTEM

Hoạt động

Năng lực

Tích hợp

Runtime

Cài đặt

Local Workspace

Miro / AI Workspace

# **AI Workspace.**

Your intelligent workspace.

**Khu vực làm việc**

Nội dung thay đổi theo menu đang chọn. Khi Sidebar thu gọn hoặc ẩn, không gian làm việc được mở rộng.

Đây là demo điều hướng để phản biện IA, không phải giao diện hoàn chỉnh hoặc danh sách menu đã phê duyệt.

Tôi cố tình đưa ra một phạm vi tương đối rộng để ChatGPT B có thể xem xét khả năng gộp nhóm, tổ chức lại và phát hiện những chức năng còn thiếu. Không nhất thiết mỗi mục đều phải trở thành một menu cấp một.

# **3. MASTER SPECIFICATION — MIRO FULL APPLICATION UI**

Đây là bản đặc tả tôi muốn bạn gửi cho ChatGPT B trước. Sau khi bên kia phản biện, chúng ta sẽ hợp nhất thành bản chính thức dành cho Antigravity.

Tôi viết toàn bộ bằng văn bản, không sử dụng các bảng tương tác thu gọn bên trong prompt để tránh mất nội dung khi sao chép.

# MIRO — MASTER PRODUCT & APPLICATION UI SPECIFICATION

## Full Application Prototype — Draft v0.1

## Product Architecture · Information Architecture · Screen Specifications · Interaction Design

**DOCUMENT STATUS: PROPOSED — CHATGPT A/B REVIEW REQUIRED**

Tài liệu này là bản đề xuất kiến trúc sản phẩm và đặc tả giao diện toàn bộ ứng dụng Miro.

Chưa phải lệnh triển khai chính thức.

ChatGPT B cần phản biện, bổ sung và xác định các khoảng trống trước khi Product Owner phê duyệt để Antigravity hiện thực hóa.

---

# PART I — PRODUCT CONTEXT & DESIGN FOUNDATION

## 1. PROJECT CONTEXT

Miro hiện đang được phát triển với nhiều luồng công việc song song:

- Claude A + Claude B: Technical Research, nghiên cứu tám repository và các tổ hợp năng lực.
- ChatGPT A + ChatGPT B: Product Architecture, Capability Map, Information Architecture và Master UI Specification.
- Antigravity: Design System, Application Prototype và Frontend Engineering.
- OpenCode Engineering Agents: Backend Cleanup, Stabilization, Completion & Activation.
- OpenCode Independent Reviewer: kiểm tra độc lập Backend.
- Product Owner: phê duyệt nghiệp vụ, kiến trúc, giao diện và kết quả cuối cùng.

Antigravity đã xây dựng được Miro Design System Hub và Visual Foundation Lab.

Design System hiện tại đã hình thành ngôn ngữ thị giác rõ ràng, dựa trên AIO English và phương pháp chuẩn hóa DHTN V3.

Không bắt đầu lại quá trình thiết kế Design System.

Không tiếp tục nghiên cứu những phong cách thẩm mỹ hoàn toàn khác.

Nhiệm vụ tiếp theo là sử dụng chính Design System đó để xây dựng giao diện ứng dụng Miro thực tế.

---

## 2. PRODUCT VISION

Miro là một:

**Independent, Local-first, Capability-Accumulating AI Operating Workspace.**

Miro là một không gian làm việc AI có khả năng phối hợp nhiều công cụ và nhiều loại nghiệp vụ.

Miro không phải chỉ là:

- Chatbot.
- Dashboard quản trị.
- Công cụ điều khiển trình duyệt.
- Công cụ chỉnh sửa video.
- Công cụ đăng bài.
- Workflow Builder.
- Công cụ nghiên cứu Internet.

Miro kết hợp những năng lực này để giúp người dùng hoàn thành công việc thực tế.

Miro cần có khả năng:

- Hiểu mục tiêu người dùng.
- Hiểu ngữ cảnh dự án.
- Xác định năng lực cần sử dụng.
- Lựa chọn phương pháp thực hiện.
- Lập kế hoạch.
- Thực thi thông qua các công cụ được cấp quyền.
- Theo dõi trạng thái thực thi.
- Xin phê duyệt khi cần.
- Cho phép người dùng tiếp quản.
- Kiểm chứng kết quả.
- Xử lý lỗi và phục hồi.
- Quản lý tài nguyên, kết quả và artifact.
- Tích lũy kinh nghiệm.
- Trích xuất quy trình có thể tái sử dụng.
- Phát triển skill đã kiểm chứng.

Miro phải hoạt động độc lập sau khi được xây dựng.

Coding Agent không phải một thành phần bắt buộc để Miro vận hành.

---

## 3. FOUR EXPERIENCE MODES

Miro có bốn phương thức sử dụng chính.

### 3.1. Manual Workspace

Người dùng trực tiếp sử dụng các công cụ.

Ví dụ:

- Tìm kiếm video.
- Phân tích một video.
- Quản lý tài nguyên.
- Chỉnh sửa timeline.
- Chuẩn bị bài đăng.
- Kiểm tra browser profile.
- Quản lý tài khoản.

Người dùng không bắt buộc phải đi qua AI Chat.

### 3.2. AI-driven Workspace

Người dùng giao công việc bằng ngôn ngữ tự nhiên.

Miro xác định context, lập kế hoạch, chọn công cụ, thực thi, báo cáo và xác minh kết quả.

AI Workspace là điểm giao việc chính nhưng không phải con đường duy nhất để truy cập năng lực.

### 3.3. Workflow-driven Workspace

Người dùng xây dựng, chỉnh sửa và thực thi quy trình có cấu trúc.

Một workflow có thể kết hợp:

- Browser.
- Desktop.
- Research.
- Media.
- AI.
- Resources.
- Publishing.
- Conditions.
- Approval.
- Verification.

Các node và thao tác khả dụng phải được xác định từ capability và contract thực tế.

### 3.4. Scheduled Workspace

Người dùng lên lịch hoặc thiết lập trigger để Miro thực hiện công việc tự động.

Các task theo lịch phải tuân thủ quyền hạn, readiness, ownership và recovery.

Không tự động retry hành động có trạng thái external effect UNKNOWN.

### 3.5. Cross-cutting Experiences

Các trải nghiệm sau xuất hiện xuyên suốt bốn phương thức trên:

- Live monitoring.
- Human takeover.
- Approval.
- Contextual AI assistance.
- Task tracking.
- Evidence inspection.
- Artifact management.
- Recovery.
- Knowledge accumulation.

Không tạo bốn sản phẩm độc lập cho bốn phương thức sử dụng.

---

## 4. PRESERVE THE EXISTING DESIGN SYSTEM

Bắt buộc sử dụng Miro Design System hiện có.

Các nguồn tham chiếu:

- Ảnh AIO English gốc.
- Miro Visual Foundation Lab.
- Miro Design Tokens.
- Common Components.
- Miro Domain Components.
- UI & Interaction Patterns.
- Illustration Registry.
- Texture Registry.
- Icon Mapping.
- Reference Screens.

DHTN V3 tiếp tục là tài liệu tham chiếu về Design Engineering:

[https://dhtnv3prototype.vercel.app/design-system#icons](https://dhtnv3prototype.vercel.app/design-system#icons)

AIO English là nguồn tham chiếu thị giác.

DHTN V3 là nguồn tham chiếu phương pháp chuẩn hóa.

Không sao chép nghiệp vụ của hai sản phẩm này.

### 4.1. Visual Foundation

Art Direction:

Tactile Intelligent Workspace.

Giữ 12 nguyên tắc:

1. Paper-like Canvas.
2. Tactile Surfaces.
3. Module Color Identity.
4. Layered Composition.
5. Bold Expressive Typography.
6. Custom Illustrations.
7. Scrapbook Details.
8. Soft Physical Depth.
9. Warm Neutral Information.
10. Tactile Controls.
11. Purposeful Visual Rhythm.
12. Controlled Playfulness.

Giữ ba mức biểu đạt:

- Expressive.
- Balanced.
- Focused.

Không tạo ba bộ component hoặc ba hệ thống token độc lập.

### 4.2. Design Tokens

Sử dụng trực tiếp nguồn token hiện có của Design System.

Các dải màu ứng viên đã được phát triển:

- Powder Blue.
- Lavender.
- Apricot.
- Warm Sand.
- Soft Mint.
- Dusty Pink.

Warm Neutral Paper Palette đã có các ứng viên:

- Page Paper: #F1ECE0.
- Sidebar Paper: #F2EDE1.
- Inset Surface: #EDE8DE.
- Section Tray: #E4D8C1.
- Cream Card: #FAF5EC.
- Clean Surface: #FEFDFA.
- Primary Ink: #1D1C27.
- Warm Bronze Accent: #9B8043.

Không sao chép những mã màu này thành một CSS universe mới.

Đọc giá trị hiện tại từ token source.

Lựa chọn Tactile, Editorial hoặc Refined cuối cùng phải theo thiết lập được Product Owner phê duyệt.

Be Vietnam Pro, radius 18px, depth 3px và paper grain 38% là các giá trị đã xuất hiện trong Lab, không mặc định toàn bộ đã được khóa thành thông số production.

### 4.3. Design Hub và Application

Design Hub tiếp tục tồn tại như một môi trường quản lý Design System.

Application là giao diện nghiệp vụ thực tế.

Hai khu vực phải sử dụng chung:

- Tokens.
- Common Components.
- Domain Components.
- Illustrations.
- Icons.
- Textures.
- Layout primitives.
- Interaction patterns.

Không sao chép component từ Design Hub sang một bộ component cạnh tranh.

Không sử dụng Sidebar của Design Hub làm Sidebar ứng dụng thực tế.

---

# PART II — SOURCE DISCOVERY & PRODUCT COVERAGE

## 5. REQUIRED REPOSITORY CONTEXT

Trước khi xây dựng Full Application Prototype, bắt buộc đọc source Miro hiện có.

Không chỉ đọc nội dung Design System.

Đọc và đối chiếu:

- AGENTS.md.
- Repository instructions.
- Frontend Phase 01 Audit.
- Backend Phase 01 Audit.
- FE–BE Reconciliation.
- web-screens-report.md.
- MIRO-Research-Consolidation-v1.md.
- Existing capability inventories.
- Existing API inventories.
- Accepted Slice reports.
- Backend Engineering Phase 01B reports.
- Independent Backend Review.
- Technical Research outputs mới nhất nếu đã có.
- Design System implementation hiện tại.

Không thực hiện lại toàn bộ Discovery Audit.

Sử dụng tài liệu đã có, sau đó xác minh thay đổi từ snapshot trước đến HEAD hiện tại.

### 5.1. Frontend Source

Kiểm tra toàn bộ phần có liên quan trong apps/web/src hoặc cấu trúc tương đương tại HEAD hiện tại:

- App routes.
- Features.
- Layouts.
- Shells.
- Navigation.
- Components.
- Shared components.
- Domain types.
- Hooks.
- Services.
- API proxy routes.
- React Query configuration.
- State stores.
- Validators.
- Schemas.
- Internationalization.
- Existing editor implementation.
- Workflow canvas implementation.
- Design System.
- Mock/prototype services.
- Tests.

Đặc biệt đọc các implementation từng được ghi nhận:

- YoucareShell.
- AppShell.
- GlobalSidebar.
- GlobalHeader.
- CommandPalette.
- TaskMonitorDrawer.
- ApprovalCenterDrawer.
- ContextualAiAssistantDrawer.
- LiveTaskCard.
- LiveWorkspacePanel.
- OwnershipBanner.
- RuntimeBridgeBanner.
- AiWorkspacePage.
- OverviewPage.
- TasksPage.
- Existing Studio Editor.
- Research features.
- Workflow features.
- Knowledge features.

Tên và đường dẫn thực tế cần xác minh lại.

Các implementation chưa được mount có thể vẫn chứa tương tác hoặc ý tưởng nghiệp vụ có giá trị.

Không mặc định orphan component là production feature.

Không mặc định component cũ là rác.

### 5.2. Backend Source & Contracts

Đọc các interface và source cần thiết để hiểu:

- TaskService.
- TaskStore.
- Browser Gateway.
- Bridge.
- REA-MẮT.
- Desktop dispatch.
- Research.
- Media Intelligence.
- REA Video.
- Studio.
- Library.
- RenderStore.
- PublicationStore.
- Publishing.
- Scheduler.
- Agent Registry.
- Planner.
- Executor.
- Providers.
- Connections.
- Platforms.
- Permission.
- Evidence.
- Project Context.

Không tự sửa Backend.

Backend Engineering đang thuộc ownership của OpenCode.

Sử dụng API Registry, OpenAPI và Backend Handoff đã xác minh khi kết nối production.

### 5.3. Source Priority

Phân biệt bốn nguồn:

1. Source hiện tại: hành vi implementation.
2. Accepted reports: bằng chứng trong phạm vi đã nghiệm thu.
3. Product Blueprint: mục tiêu sản phẩm.
4. Approved Design System: quy chuẩn thị giác và tương tác.

Không lấy mock cũ làm contract production.

Không lấy screenshot làm bằng chứng Backend đã hoạt động.

Không lấy một route chưa mount làm bằng chứng capability không có giá trị.

---

## 6. EXISTING SCREEN INVENTORY

Báo cáo Frontend trước đó ghi nhận các route sau.

### Workspace

- / — redirect vào workspace.
- /overview — tổng quan.
- /workspace — AI Workspace.
- /tasks — danh sách tác vụ.
- /tasks/[taskId] — chi tiết tác vụ dạng rút gọn.
- /tasks-live — giao việc và theo dõi live.
- /tasks-live/[id] — live task detail.

### Projects & Media

- /projects — danh sách dự án.
- /projects/[projectId] — chi tiết dự án.
- /library — thư viện.
- /media — media.
- /media/[assetId] — media detail.
- /editor — timeline editor.

### Research

- /research — nghiên cứu.
- /research/[researchId] — research detail.

### Automation

- /workflows — danh sách workflow.
- /workflows/[workflowId] — workflow detail.
- /schedules — lịch.
- /schedules/[scheduleId] — schedule detail.

### Browser & Runtime

- /browser — trình duyệt.
- /browser/[profileId] — profile/tab detail.
- /runtime — runtime status.

### Publishing

- /publish — implementation xuất bản cũ.
- /publishing — xuất bản.
- /publishing/[publicationId] — chi tiết xuất bản.

### Knowledge & System

- /knowledge — tri thức.
- /activity — hoạt động.
- /integrations — tích hợp.
- /settings — cài đặt.
- /settings/connections — quản lý kết nối.
- /settings/platforms — quản lý platform.
- /prototype — prototype mock cũ.

Đây là snapshot lịch sử, không phải yêu cầu duy trì nguyên số route.

Route nào trùng trách nhiệm cần có phương án hợp nhất hoặc redirect phù hợp.

Những route quan trọng chỉ có EmptyState không được mặc định là đã hoàn thành.

---

## 7. CAPABILITY COVERAGE

Ứng dụng cần bao quát toàn bộ 15 nhóm năng lực trong Product Blueprint đang được nghiên cứu.

1. Standalone Runtime.
2. Browser Connection.
3. Autonomous Browser.
4. Desktop Automation.
5. Media Intelligence.
6. Media Studio.
7. Publishing.
8. Internet Research.
9. Content & Marketing.
10. Scheduler & Workflow.
11. Agent Intelligence.
12. Project Context.
13. Quality & Security.
14. Knowledge & Learning.
15. Live & Remote Workspace.

Library & Resource Management là capability xuyên domain cần có vị trí rõ ràng.

Các nhóm năng lực không nhất thiết tương ứng một-một với menu.

Một capability có thể:

- Có dedicated workspace.
- Được sử dụng từ AI Workspace.
- Được sử dụng từ Workflow Studio.
- Có contextual action.
- Được truy cập từ Project.
- Được truy cập từ Command Palette.
- Xuất hiện dưới dạng global drawer.

Các điểm truy cập có thể nhiều, nhưng dữ liệu và nghiệp vụ phải có một authoritative owner phù hợp.

### 7.1. Composite Capabilities

Đặc biệt bảo toàn không gian thiết kế cho các hướng nghiên cứu:

- C01 — Reliable Execution.
- C02 — Capability Self-awareness.
- C03 — Intent Routing.
- C04 — Workflow Extraction.
- C05 — Learning from Demonstration.
- C06 — Targeted Regression.
- C07 — Experience Memory.
- C08 — Creative Intelligence.
- C09 — Recoverable Automation.
- C10 — Live Workspace.
- C11 — Strategy Optimization.
- C12 — Capability Gap Analysis.
- C13 — Independent Evaluation.

Đây là các năng lực ứng viên từ Research Consolidation.

Không khẳng định chúng đã được triển khai.

### 7.2. Capability Maturity

Mỗi screen, interaction hoặc action cần được mapping tới:

- Existing and verified.
- Existing but unverified.
- Partial implementation.
- Missing wiring.
- Missing contract.
- Research candidate.
- Planned capability.
- Blocked by dependency or policy.

Đây là cách quản lý readiness trong đặc tả, không phải yêu cầu tạo enum mới tùy tiện.

Prototype được phép mô phỏng những trải nghiệm định hướng đã được phê duyệt.

Production không được giả vờ các capability tương lai đang hoạt động.

---

# PART III — INFORMATION ARCHITECTURE & APPLICATION SHELL

## 8. PROPOSED NAVIGATION TREE

Đây là cây điều hướng ứng viên để Product Owner và ChatGPT B phản biện.

Không tự chốt nó trước khi hoàn thành Product Blueprint.

### GROUP 01 — WORKSPACE

- Tổng quan.
- AI Workspace.
  - Hội thoại.
  - Lịch sử hội thoại.
  - Artifacts.
- Dự án.
  - Tất cả dự án.
  - Dự án đang hoạt động.
  - Project Context.
  - Project Resources.
- Tác vụ.
  - Tất cả tác vụ.
  - Đang thực thi.
  - Cần can thiệp.
  - Lịch sử.
- Live Workspace.
  - Execution Monitor.
  - Browser Live.
  - Desktop Live.

### GROUP 02 — AUTOMATION

- Workflows.
  - My Workflows.
  - Workflow Templates.
  - Workflow Executions.
- Lịch trình.
  - Calendar.
  - Day-plan.
  - Schedule History.
- Phê duyệt.
  - Pending Approvals.
  - Approval History.

### GROUP 03 — TOOLS & CREATION

- Trình duyệt.
  - Connections.
  - Profiles & Tabs.
  - Browser Tools.
- Desktop.
  - Applications & Windows.
  - Desktop Tools.
  - Demonstrations — proposed.
- Nghiên cứu.
  - Internet Search.
  - URL Reader.
  - Content Discovery.
  - Research Projects.
  - Reports.
- Media Intelligence.
  - Video Analysis.
  - Audio & Transcript.
  - Media Comparison.
  - Analysis History.
- Creative Studio.
  - Content Planning.
  - Creative Projects.
  - Media Projects.
  - Video Editor.
  - Audio & Voice.
  - Subtitles.
  - Render & Export.
- Thư viện.
  - All Assets.
  - Collections.
  - Artifacts.
  - Archived Resources.
- Xuất bản.
  - Compose.
  - Publication Queue.
  - Drafts.
  - Publication History.
  - Reconciliation.

### GROUP 04 — KNOWLEDGE

- Tri thức.
  - Knowledge Base.
  - Project Knowledge.
  - Experience Memory.
  - Evidence.
- Skills.
  - Skill Library.
  - Candidate Skills.
  - Validation.
  - Versions.

### GROUP 05 — SYSTEM

- Hoạt động.
- Năng lực.
  - Capability Registry.
  - Capability Readiness.
  - Capability Gaps.
  - Evaluation.
- Tích hợp.
  - Connected Accounts.
  - Browser Connections.
  - AI Models.
  - Providers.
  - Platforms.
- Runtime.
  - Services.
  - Diagnostics.
  - Recovery.
- Cài đặt.
  - General.
  - Appearance.
  - Language.
  - Permissions.
  - Storage.
  - Advanced.
- Design System.
  - Link tới Design Hub, ưu tiên đặt trong developer/advanced tools thay vì navigation nghiệp vụ thường xuyên.

Một số mục con có thể được hiện thực hóa dưới dạng tabs, local navigation, filters hoặc views trong trang thay vì tạo route riêng.

Không biến mọi mục con thành một trang rỗng.

Không tạo menu chỉ để hiển thị tên capability.

---

## 9. APPLICATION SHELL

Miro Application cần một Application Shell thống nhất.

Không duy trì đồng thời YoucareShell, MedicalShell, Legacy AppShell và New MiroShell như bốn hệ thống điều hướng production.

Trong giai đoạn prototype, giữ shell cũ để nghiên cứu và migration.

Sau khi tích hợp thật và regression đạt, loại bỏ các implementation presentation đã được thay thế.

Application Shell gồm:

- Global Sidebar.
- Global Header hoặc contextual top bar.
- Main Workspace.
- Global overlays.
- Contextual navigation.
- Notification presentation.
- Status indicators.
- Mobile navigation.
- Focus Mode.

Không ép mọi trang vào một header quá lớn.

Dashboard, Studio Editor, AI Workspace và Live Workspace cần bố cục khác nhau nhưng cùng Design System.

---

## 10. GLOBAL SIDEBAR — MANDATORY REQUIREMENTS

Sidebar là một trong những component quan trọng nhất của Miro.

Phải được thiết kế và hiện thực hóa đầy đủ.

### 10.1. Visual Appearance

Sidebar sử dụng:

- Warm paper surface.
- Floating tactile panel nếu phù hợp.
- Border và physical depth vừa phải.
- Wordmark Miro.
- Module icons riêng.
- Module active colors.
- Clear typography.
- Consistent navigation hierarchy.
- Subtle group separators.

Không sử dụng Sidebar generic màu đen hoặc nền trắng xám của SaaS.

Không bê nguyên Sidebar của Design Hub sang ứng dụng.

### 10.2. Sidebar Display Modes

Bắt buộc có ba chế độ.

**Expanded Mode**

- Logo đầy đủ.
- Search.
- New Task/New Chat.
- Workspace selector nếu có.
- Group labels.
- Menu icons.
- Menu labels.
- Expand/collapse chevrons.
- Nested navigation.
- Status counts nếu hữu ích.
- Footer.

Kích thước tham khảo để thử nghiệm: khoảng 240–290px.

**Compact Mode**

- Chỉ hiển thị icon và những control cần thiết.
- Tooltip cho icon.
- Active state rõ ràng.
- Flyout cho menu có children.
- Không làm mất khả năng điều hướng.
- Có nút mở rộng trở lại.

Kích thước tham khảo: khoảng 56–76px.

**Hidden Mode**

- Sidebar được ẩn hoàn toàn.
- Main Workspace sử dụng phần diện tích được giải phóng.
- Có nút khôi phục Sidebar luôn truy cập được.
- Không làm mất navigation state.
- Không reset nội dung workspace đang làm việc.

Phù hợp cho Video Editor, Workflow Canvas, AI Workspace và Live Workspace.

Các kích thước là ứng viên layout, không phải token đã duyệt.

### 10.3. Expandable Navigation

Hỗ trợ hai cấp mở rộng độc lập:

- Expand/collapse Navigation Group.
- Expand/collapse Parent Menu.

Ví dụ:

Creative Studio

- Content Planning
- Media Projects
- Video Editor
- Render & Export

Yêu cầu:

- Menu cha có thể có overview route.
- Chevron chỉ điều khiển trạng thái expand/collapse.
- Click tên menu cha không bị nhầm với click chevron.
- Active child làm active ancestor rõ ràng.
- Có thể giữ nhiều nhóm mở nếu phù hợp.
- Navigation dài phải scroll trong vùng riêng.
- Header và footer không bị đẩy ra ngoài màn hình.
- Tránh truncate tên mục quan trọng.
- Có tooltip cho tên bị giới hạn.
- Có khả năng bổ sung menu mới trong tương lai.
- Hỗ trợ keyboard navigation.

### 10.4. Config-driven Navigation

Không hard-code danh sách menu ở nhiều component.

Sử dụng navigation configuration hoặc source chuẩn phù hợp với codebase.

Mỗi navigation item có thể có:

- Stable ID.
- Label.
- Translation key.
- Icon.
- Module identity.
- Route.
- Children.
- Group.
- Capability reference.
- Availability condition.
- Badge source.
- Feature visibility.

Không cần xây plugin engine chỉ để điều khiển Sidebar.

### 10.5. Persistent Preferences

Bảo toàn các thiết lập:

- Sidebar expanded/compact.
- Sidebar hidden preference nếu phù hợp.
- Open navigation groups.
- Open parent menus.
- Workspace UI preferences.

Phân biệt user preference với server/domain state.

Không dùng store mock làm authoritative source cho task count hoặc permission.

### 10.6. Responsive Sidebar

Desktop: expanded hoặc compact.

Laptop: compact nếu cần mở rộng workspace.

Tablet: overlay drawer hoặc compact navigation.

Mobile: drawer và navigation phù hợp.

Không để Sidebar chiếm phần lớn diện tích màn hình nhỏ.

---

## 11. GLOBAL HEADER

Global Header cần cung cấp những chức năng có giá trị xuyên toàn bộ ứng dụng.

Ứng viên:

- Toggle Sidebar.
- Breadcrumb.
- Contextual page title.
- Current Project.
- Workspace status.
- Global Search.
- Running Tasks.
- Pending Approvals.
- Notifications.
- Contextual AI Assistant.
- Runtime/Connection health.
- Settings hoặc account menu.

Không buộc hiển thị toàn bộ cùng lúc.

Global Header không cạnh tranh thị giác với Page Header.

Technical Workspace sử dụng toolbar và header compact.

Không hiển thị Runtime Healthy khi chưa xác minh.

Không hiển thị số task đang chạy dựa trên fixtures trong production.

---

## 12. GLOBAL COMMAND PALETTE

Truy cập qua Ctrl+K hoặc nút tìm kiếm.

Có thể tìm:

- Pages.
- Projects.
- Tasks.
- Resources.
- Workflows.
- Skills.
- Tools.
- Settings.
- Capabilities.

Các quick actions ứng viên:

- New Conversation.
- Create Task.
- Create Project.
- Open Editor.
- Analyze Video.
- Search Internet.
- Create Workflow.
- Import Asset.
- Check Runtime.

Chỉ hiện hành động phù hợp quyền và capability readiness.

Tìm kiếm global không được giả vờ có full-text indexing toàn hệ thống nếu Backend chưa hỗ trợ.

Prototype dùng fixtures được ghi rõ.

Production có thể hỗ trợ navigation search trước và bổ sung entity search theo API thật.

---

## 13. GLOBAL DRAWERS & OVERLAYS

### Task Monitor

Hiển thị task đang chạy từ mọi trang.

- Task name.
- Current step.
- Status.
- Elapsed time nếu có.
- Progress từ events.
- Error hoặc blocker.
- Open Task Detail.
- Request Stop.

### Approval Center

Hiển thị yêu cầu phê duyệt.

- Action.
- Target.
- Scope.
- Account.
- Expected effects.
- Revision.
- Fingerprint nếu cần.
- Expiration.
- Approve.
- Reject.
- Open related task.

### Contextual AI Assistant

Có thể mở trên các workspace phù hợp.

Sử dụng context rõ ràng:

- Current Project.
- Current Resource.
- Current Task.
- Selected Item.
- Selected Timeline Clip.
- Selected Research Finding.

Người dùng có thể thấy dữ liệu nào được đưa vào context.

Không tự gửi toàn bộ workspace cho provider ngoài.

### Notification Center

Phân biệt:

- Toast feedback.
- Persistent notifications.
- Task status.
- Approval request.
- Connection failure.
- Actionable warnings.

Không sử dụng toast ngắn để thay thế thông tin cần người dùng giải quyết.

---

# PART IV — DETAILED APPLICATION SCREEN SPECIFICATIONS

## 14. SCREEN GROUP A — DASHBOARD / OVERVIEW

### Proposed route

/overview

### Product purpose

Điểm tổng quan và truy cập nhanh vào các năng lực Miro.

Không phải landing page marketing.

### Visual expression

Expressive.

Đây là màn hình cần thể hiện rõ nhất ngôn ngữ AIO English.

### Layout

**Header**

- Greeting.
- Tóm tắt workspace.
- Primary action: Giao việc mới.
- Secondary action: Mở AI Workspace.
- Runtime status gọn.

**Module Discovery Area**

Các module cards có illustration riêng.

Ứng viên:

- AI Workspace.
- Workflows.
- Research.
- Media Intelligence.
- Creative Studio.
- Browser & Desktop.
- Publishing.
- Knowledge.

Không bắt buộc hiển thị toàn bộ menu dưới dạng card.

Ưu tiên các capability thường dùng, có tùy chọn mở tất cả công cụ.

Card gồm:

- Module identity.
- Title.
- Short description.
- Meaningful contextual metric nếu có.
- Illustration.
- Navigation action.
- Readiness warning nếu module có blocker.

Sử dụng paper, layered assets, tape và physical depth.

**Work Today**

- Tasks đang chạy.
- Tasks chờ.
- Approvals.
- Due schedules.
- Needs attention.
- Continue recent work.

**Recent Projects**

- Project name.
- Last activity.
- Project context.
- Relevant resources.
- Open Project.

**Recent Results**

- Research reports.
- Media analysis.
- Rendered artifacts.
- Completed tasks.
- Publication receipts.

**System Overview**

Chỉ hiển thị những trạng thái cần thiết:

- Backend.
- Browser connection.
- Available providers.
- Important blockers.

Không biến Dashboard thành một trang diagnostics.

### Interactions

- Giao việc mới mở AI Workspace hoặc task composer phù hợp.
- Click task mở Task Detail.
- Click module chuyển workspace.
- Click project mở Project Detail.
- Click approval mở Approval Center.
- Click artifact mở preview.

### Existing functionality to preserve

OverviewPage, recent tasks, task counters, task detail selection, error/status presentation.

### States

First run, empty workspace, running tasks, backend offline, partial readiness, pending approvals.

Không tạo doanh thu, số lượng người dùng, tỷ lệ AI success hoặc biểu đồ hiệu suất giả để lấp khoảng trống.

---

## 15. SCREEN GROUP B — AI WORKSPACE

### Proposed routes

- /workspace
- /workspace/[conversationId]

Conversation detail route là ứng viên mới nếu contract phù hợp.

### Product purpose

Điểm giao việc tự nhiên và điều phối công việc với Miro.

Đây là workspace quan trọng nhất.

Không được thay thế bằng một trang có hai nút dẫn sang Tasks.

### Visual expression

Focused hoặc Balanced.

Cảm giác như một AI workspace hiện đại nhưng thuộc ngôn ngữ Tactile Miro.

### Main layout

Ba vùng linh hoạt:

1. Conversation Navigation.
2. Main Conversation.
3. Context & Execution Inspector.

Hai panel phụ có thể thu gọn hoặc ẩn.

### Conversation Navigation

- New Conversation.
- Search conversations.
- Recent conversations.
- Project grouping.
- Pinned conversations nếu được phê duyệt.
- Rename.
- Archive.
- Delete confirmation.
- Empty conversation list.

### Empty Conversation Screen

- Greeting.
- Main composer.
- Suggested actions.
- Quick capability shortcuts.
- Select project context.
- Current readiness information phù hợp.

Suggestion ví dụ:

- Nghiên cứu một sản phẩm.
- Phân tích video.
- Tìm video theo chủ đề.
- Tạo workflow.
- Kiểm tra trình duyệt.
- Tiếp tục dự án đang làm.

Không tạo suggestions cho hành động không được hỗ trợ mà không ghi rõ trạng thái.

### Composer

- Multiline text input.
- Send.
- Stop generation nếu có.
- Attach files.
- Select resource.
- Select project context.
- Model selector nếu có provider contract.
- Tool/capability selection.
- Execution mode selection nếu được hỗ trợ.
- Scope indicator.
- Keyboard shortcuts.
- Input validation.

Không mặc định một model có sẵn khi chưa kiểm tra readiness.

Không tạo generic shell execution cho Runtime Agent.

### Conversation Timeline

Hỗ trợ:

- User message.
- Assistant message.
- Task started.
- Clarification request.
- Plan card.
- Tool call summary.
- Tool result.
- Evidence card.
- Approval request.
- Artifact.
- Partial result.
- Error.
- Final result.

Không hiển thị private chain-of-thought.

Chỉ hiển thị kế hoạch, rationale có thể chia sẻ, trạng thái và evidence thực tế.

### Execution Inspector

Có thể gồm tabs:

- Plan.
- Activity.
- Context.
- Resources.
- Artifacts.
- Evidence.

Plan:

- Goal.
- Steps.
- Current step.
- Requested capability.
- Status.
- Expected result.
- Verification result.

Context:

- Project.
- Attached resources.
- Selected tools.
- Permission scope.
- Model/provider.
- Relevant memory hoặc skills nếu được hỗ trợ.

### Execution States

- Draft.
- Planning.
- Running.
- Awaiting input.
- Awaiting approval.
- Partial.
- Blocked.
- Failed.
- Unknown external effect.
- Completed within verified scope.

Tên trạng thái runtime phải mapping theo contract thực tế.

### Existing functionality to preserve

AiWorkspacePage nếu còn giá trị, run-message, task creation, browser task routing, result/evidence, task links, contextual assistant ideas và composer interactions.

### Important limitation

Backend từng chỉ hỗ trợ keyword routing và một số execution paths.

Không coi nó là general LLM agent đã hoàn thành.

Full AI conversation management và orchestration có thể được prototype trước nhưng cần Backend readiness rõ ràng khi chuyển production.

---

## 16. SCREEN GROUP C — PROJECTS

### Proposed routes

- /projects
- /projects/[projectId]

### Product purpose

Tổ chức công việc, context, tài nguyên và kết quả theo mục tiêu dự án.

Project không chỉ là một video project.

Cần phân biệt general Project Context với Studio editing project.

### Project List

Balanced layout.

- Header và New Project.
- Search.
- Filter theo trạng thái.
- Sort theo last activity.
- Grid/List view.
- Recent projects.
- Archived projects.

Project card:

- Name.
- Description.
- Status.
- Last updated.
- Related task count nếu có.
- Resource summary.
- Open Project.
- Context menu.

### Project Detail

Header:

- Project name.
- Status.
- Description.
- Primary action: Giao việc trong dự án.
- Project actions.

Tabs:

**Overview**

- Project objectives.
- Current work.
- Recent activity.
- Important deliverables.
- Open decisions.
- Next tasks nếu có căn cứ.

**Context**

- Goals.
- Instructions.
- Constraints.
- Attached documents.
- References.
- Current decisions.
- Relevant skills.

**Tasks**

- Task list theo project.
- Active/Completed/Needs attention.
- Task details.

**Resources**

- Files.
- Media.
- Research sources.
- Collections.
- Assets linked from Library.

**Research**

- Research sessions.
- Findings.
- Reports.

**Production**

- Related Studio projects.
- Render artifacts.
- Draft publications.

**History**

- Project events.
- Revisions.
- Decisions.
- Evidence.

### Interactions

Tạo dự án, mở dự án, chỉnh thông tin, liên kết tài nguyên, giao việc trong project, mở Studio/Research đúng context, archive hoặc delete khi contract cho phép.

### Existing functionality to preserve

Project detail API, revision, operations, renders, existing project associations.

Không dùng project listing qua một endpoint lỗi rồi giả dữ liệu production.

---

## 17. SCREEN GROUP D — TASK CENTER

### Proposed routes

- /tasks
- /tasks/[taskId]

### Product purpose

Một nơi quản lý toàn bộ công việc của Miro.

Task từ AI, Manual, Workflow hoặc Schedule đều phải có khả năng được truy xuất theo contract phù hợp.

Không tạo một TaskStore mới trong FE.

### Task List

Balanced data management screen.

Header:

- Tác vụ.
- Create Task.
- Open Live Workspace.

Summary:

- Running.
- Queued.
- Awaiting approval.
- Needs attention.
- Completed nếu có.

Filters:

- Status.
- Project.
- Capability.
- Trigger/source.
- Date.
- Search by task name/ID.

Views:

- Table.
- Optional card list.
- Master-detail.

Table columns:

- Task name.
- Source.
- Project.
- Capability.
- Status.
- Current step.
- Updated time.
- Actions.

Chỉ hiển thị field Backend thực sự cung cấp hoặc mapping có căn cứ.

### Task Detail

**Overview**

- Task identity.
- User intent.
- Source.
- Project.
- Target.
- Status.
- Revision.
- Created/updated.
- Runtime owner.

**Execution Plan**

- Steps.
- Expected behavior.
- Current state.
- Failure code.

**Events**

- Timeline.
- Event sequence.
- Timestamp.
- Event type.
- Source.
- Details.

**Results**

- Output.
- Artifacts.
- Evidence.
- Limitations.

**Controls**

- Request Stop.
- Wait for Stop nếu phù hợp.
- Resume.
- Restart.
- Review.
- Approve.
- Revoke.

Controls phải xuất hiện theo state và quyền thực tế.

Không đưa internal worker acknowledgement thành nút điều khiển thông thường cho người dùng.

### Special requirements

Phân biệt:

- Stop requested.
- Worker stopped.
- Force/timeout result.
- Retry.
- Resume.
- Restart.

Không gom mọi hành động thành một nút Retry chung.

Nếu effect UNKNOWN, cung cấp Reconcile theo contract, không cung cấp Replay mù quáng.

### Existing functionality to preserve

TasksPage, task list, detail, events, stop/wait-stop/restart/resume/approve/revoke và live task data.

---

## 18. SCREEN GROUP E — LIVE WORKSPACE

### Proposed routes

- /live
- /live/[taskId]

Existing /tasks-live và detail routes cần mapping hoặc compatibility redirects sau khi phê duyệt.

### Product purpose

Theo dõi Miro đang thực hiện công việc gì và cho phép người dùng can thiệp khi được phép.

### Visual expression

Focused.

### Layout

Top toolbar:

- Current Task.
- Execution mode.
- Runtime status.
- Connection status.
- Ownership.
- Stop.
- Request Takeover nếu có.

Left panel:

- Active executions.
- Running tasks.
- Browser/Desktop/Domain filter.
- Awaiting intervention.

Center workspace:

Tùy loại task:

- Browser observation.
- Desktop observation.
- Structured execution progress.
- Media processing.
- Research activity.
- Workflow execution.
- Artifact production.

Right inspector:

- Plan.
- Current step.
- Events.
- Context.
- Evidence.
- Approvals.
- Errors.

Bottom panel tùy workspace:

- Execution logs.
- Event timeline.
- Step history.
- Verification result.

### Browser Live

Có thể hiển thị screenshot, observation hoặc live view nếu implementation hỗ trợ.

Không dùng iframe tĩnh hoặc video giả để tuyên bố đang nhìn trình duyệt thật.

### Desktop Live

Hiển thị selected application/window, observation, ownership và receipts nếu Backend hỗ trợ.

Không giả vờ đã có desktop streaming/control khi mới chỉ có pilot.

### Human Takeover

Trạng thái cần hỗ trợ về mặt thiết kế:

- Agent owns execution.
- Takeover requested.
- Human owns resource.
- Return control requested.
- Ownership acknowledged.
- Transfer failed.
- Disconnected.
- Unknown.

Không tự đổi owner trên FE trước acknowledgement.

### Existing functionality to preserve

Live run-message, tab selection, runtime status, task monitor, events, approvals và task controls.

Các streaming, remote control, replay và takeover mở rộng là proposed nếu chưa có contract.

---

## 19. SCREEN GROUP F — WORKFLOW STUDIO

### Proposed routes

- /workflows
- /workflows/new
- /workflows/[workflowId]
- /workflows/[workflowId]/runs/[runId]

### Product purpose

Cho phép xây dựng, kiểm tra, lưu và tái sử dụng quy trình tự động hóa.

Workflow Builder không chỉ là một sơ đồ trang trí.

### Workflow List

- My Workflows.
- Templates.
- Drafts.
- Validated workflows.
- Archived.
- Search.
- Filters.
- Create Workflow.
- Import/Export nếu được hỗ trợ.

Workflow card hoặc table:

- Name.
- Trigger.
- Description.
- Version.
- Validation status.
- Required capabilities.
- Last execution.
- Availability.

### Workflow Editor

Focused workspace.

Layout:

**Top toolbar**

- Workflow name.
- Save.
- Undo/Redo.
- Validation.
- Run Test.
- Publish/Activate theo quyền.
- Versions.
- More actions.

**Left node library**

- Search nodes.
- Trigger category.
- AI/Agent.
- Browser.
- Desktop.
- Research.
- Media.
- Studio.
- Resource.
- Publishing.
- Logic.
- Approval.
- Verification.

Các node thực tế phải có capability contract.

**Center canvas**

- Nodes.
- Edges.
- Connection handles.
- Pan.
- Zoom.
- Fit view.
- Minimap khi cần.
- Selection.
- Context menu.
- Delete.
- Duplicate.
- Layout controls.

Có thể tái sử dụng @xyflow/react nếu phù hợp với repository.

**Right Inspector**

- Node configuration.
- Input schema.
- Output schema.
- Parameters.
- Resource references.
- Permissions.
- Preconditions.
- Retry policy.
- Timeout.
- Error behavior.

**Bottom panel**

- Validation results.
- Execution logs.
- Test results.
- Node outputs.

### Workflow Node Anatomy

- Icon.
- Node type.
- Name.
- Input/output ports.
- Required capability.
- Configuration state.
- Execution state.
- Validation warning.
- Optional compact summary.

### Workflow Runtime Visualization

- Not started.
- Running.
- Waiting.
- Passed.
- Failed.
- Skipped.
- Partial.
- Blocked.

Không coi node đổi màu xanh là bằng chứng execution thành công.

### Additional experiences

- Workflow templates.
- Version history.
- Run history.
- Candidate workflow from task history.
- Workflow from user demonstration.
- Validation before activation.
- Readiness check.

Workflow extraction và learning from demonstration là research candidates nếu chưa có implementation.

### Current implementation warning

Existing /workflows từng là EmptyState, có local feature cũ và Notepad pilot ở Backend.

Không tuyên bố General Workflow Engine đã hoạt động.

Prototype cần mô phỏng workflow editing và execution states nhưng cách ly khỏi production runtime.

---

## 20. SCREEN GROUP G — SCHEDULING & AUTOMATION

### Proposed routes

- /schedules
- /schedules/[scheduleId]

### Product purpose

Quản lý những công việc cần chạy theo thời gian hoặc trigger.

### Main views

- Calendar.
- Upcoming.
- Day-plan.
- Schedule List.
- Execution History.

### Calendar

- Day.
- Week.
- Month.
- Today.
- Timezone.
- Scheduled item.
- Status.

Không tạo trạng thái scheduled execution thật chỉ vì calendar event tồn tại.

### Day-plan

Bảo toàn nghiệp vụ hiện có:

- Date.
- Account/platform.
- Slots.
- Pending.
- Unknown.
- Verified.
- Deferred nếu contract có.
- Ensure day-plan.
- Pause/Enable.
- Slot detail.
- Reconciliation queue.

### Create/Edit Schedule

- Name.
- Task hoặc workflow reference.
- Trigger type.
- Date/time.
- Timezone.
- Recurrence nếu có.
- Target resource/account.
- Approval requirements.
- Conflict/readiness validation.
- Failure behavior nếu được hỗ trợ.

### Schedule Detail

- Configuration.
- Next run nếu tính được.
- Last run.
- Execution history.
- Related task.
- Related publication.
- Error.
- Recovery.
- Pause/Resume.
- Cancel.

### Existing functionality to preserve

Day-plan API, ensure, status update và slot data.

### Important limitation

Day-plan calculation không đồng nghĩa durable background scheduler.

Recurrence, event triggers và automated workflow dispatch phải được ghi nhận đúng readiness.

---

## 21. SCREEN GROUP H — APPROVAL CENTER

### Proposed routes

- /approvals
- /approvals/[approvalId]

Có thể sử dụng dedicated page kết hợp global drawer.

### Product purpose

Một nơi người dùng kiểm soát hành động có rủi ro hoặc cần quyền bổ sung.

### Approval List

Tabs hoặc filters:

- Pending.
- Approved.
- Rejected.
- Revoked.
- Expired.
- History.

Không tự tạo trạng thái persisted approval nếu Backend chưa có.

### Approval Card

- Action summary.
- Requested by.
- Related task.
- Target resource.
- Account.
- Scope.
- Expected side effect.
- Requested time.
- Expiration nếu có.
- Readiness.
- Approve.
- Reject.
- Open details.

### Approval Detail

- Human-readable action.
- Exact destination.
- Account identity.
- Content/media preview.
- Expected revision.
- Fingerprint.
- Permission scope.
- Cost nếu có nguồn đáng tin cậy.
- Consequence.
- Evidence.
- Preconditions.
- What happens after approval.

### Mandatory semantics

Approval của Task edit scope và approval của publication intent không mặc định giống nhau.

Không gom các domain approval thành một API mới do FE tự suy luận.

Approval trong prototype chỉ mô phỏng.

Production approval không tự kích hoạt hành động ngoài quyền được cấp.

Không dùng button approve để bypass trusted runtime context.

---

## 22. SCREEN GROUP I — BROWSER WORKSPACE

### Proposed routes

- /browser
- /browser/[profileId]

### Product purpose

Quản lý Browser Connection, Profiles, Tabs, observations và browser capabilities.

### Browser Overview

- Bridge status.
- Browser runtime.
- Connected profiles.
- Available tabs.
- Errors.
- Last connection.
- Reconnect/readiness information.

### Profile Management

Profile card:

- Profile identity.
- Connection.
- Account association.
- Number of tabs.
- Ownership.
- Verification status.
- Open Profile.

### Profile Detail

Table hoặc list các tab:

- Tab title.
- URL.
- Platform.
- Actor/account nếu có evidence.
- Tab ID.
- Observation time.
- Lease state.
- Availability.

Actions theo contract:

- Inspect.
- Open observation.
- Select for task.
- Copy URL.
- Navigate nếu được phép.
- View associated execution.

Không tự cung cấp Create Tab, Close Tab hoặc quyền điều khiển arbitrary nếu Backend không hỗ trợ.

### Browser Tools

Manual tools ứng viên:

- Read current page.
- Read account/actor.
- Read video.
- Search videos.
- Read feed.
- Inspect evidence.
- Existing navigation operation.

### Observation Inspector

- Source.
- Target.
- URL.
- Profile.
- Tab.
- Timestamp.
- Structured records.
- Observed.
- Derived.
- Residual unknown.
- Evidence validity.

### Connection Setup

- Existing pairing flow.
- Setup instructions.
- Runtime readiness.
- Connection errors.
- Reconnect guidance.

### Existing functionality to preserve

Browser route, profile detail, bridge.tabs, Gateway, existing task navigation/search/read capabilities.

Không mở Browser WRITE production.

---

## 23. SCREEN GROUP J — DESKTOP WORKSPACE

### Proposed routes

- /desktop
- /desktop/[resourceId]

### Product purpose

Quản lý Desktop Automation, ứng dụng Windows và các tài nguyên desktop được cấp quyền.

### Overview

- Desktop runtime status.
- Available applications nếu discovery đã có.
- Active jobs.
- Ownership.
- Worker status.
- Recent receipts.

### Applications & Windows

- Application name.
- Window title.
- Window identity.
- Availability.
- Active/selected state.
- Ownership.
- Open details.

### Desktop Tool Inspector

- Selected window.
- Supported actions.
- Current observation.
- Job identity.
- Execution epoch.
- Action result.
- Receipt.
- Error.

### Demonstration Workspace — Proposed

- Start recording.
- Pause.
- Stop.
- Capture scope.
- Captured steps.
- Redaction.
- Review demonstration.
- Create candidate workflow.

Không thu password hoặc nội dung ngoài scope.

Không kích hoạt recorder thật khi chưa có implementation và permission phù hợp.

### Human Takeover

Sử dụng chung ownership presentation với Live Workspace.

### Existing functionality to preserve

Desktop gate, dispatch, epoch ownership, window locking, receipts, Notepad pilot.

Desktop Agent tổng quát và user demonstration capture là năng lực cần nghiên cứu tiếp.

---

## 24. SCREEN GROUP K — INTERNET RESEARCH

### Proposed routes

- /research
- /research/[researchId]

### Product purpose

Một workspace thực tế dành cho tìm kiếm, đọc nguồn, thu thập dữ liệu, nghiên cứu nội dung và tổng hợp kết quả.

Không chỉ là một ô input và JSON response.

### Research Home

Header:

- New Research.
- Recent Research.
- Provider readiness.

Search workspace:

- Search input.
- URL input.
- Research mode.
- Source selection nếu có.
- Limit/sample settings.
- Run Research.

Modes ứng viên:

- Web Search.
- Read URL.
- Content Search.
- Creator/Channel Research.
- Video Research.
- Compare.

### Search Results

- Search query.
- Source/provider.
- Result count thực tế.
- Filters.
- Sort.
- Result cards hoặc table.

Result card:

- Title.
- Source.
- URL.
- Description.
- Metadata.
- Thumbnail nếu có.
- Evidence.
- Open source.
- Save resource.
- Add to Project.
- Analyze nếu capability phù hợp.

### Content Discovery

Có thể nghiên cứu:

- TikTok.
- YouTube.
- Social content sources.
- Creator channels.
- Video metadata.
- Products/trends khi có provider tương ứng.

Không tự tuyên bố một platform khả dụng chỉ vì adapter tồn tại.

### Research Detail

Tabs:

- Overview.
- Sources.
- Findings.
- Media.
- Comparison.
- Report.
- Evidence.

### Research Findings

Phân biệt:

- Observation.
- Inference.
- Hypothesis.
- Counterevidence.
- Unknown.
- Limitation.

### Research Reports

- Summary.
- Key findings.
- Source references.
- Analysis.
- Comparison.
- Recommendations.
- Export/save nếu được hỗ trợ.
- Send to AI Workspace.
- Add to Project.
- Send selected media to Library/Media Intelligence.

### Existing functionality to preserve

Research search, read, channel, video, compare, to-project interface hoặc implementation tương ứng.

NullProvider và thiếu provider phải thể hiện unavailable hoặc partial, không tạo kết quả giả.

---

## 25. SCREEN GROUP L — MEDIA INTELLIGENCE

### Proposed routes

- /media-intelligence
- /media-intelligence/analyses/[analysisId]

Route cuối cùng cần xác định sau source mapping.

### Product purpose

Phân tích và hiểu media để phục vụ nghiên cứu, sáng tạo, chỉnh sửa và sản xuất nội dung.

Tách Media Intelligence khỏi Video Editor.

Hai nhóm có thể phối hợp chặt chẽ nhưng khác mục đích sử dụng.

### Input Workspace

- Import video.
- Select Library asset.
- Video URL nếu hỗ trợ.
- Multiple assets nếu hỗ trợ.
- Analysis mode.
- Provider readiness.
- Selected scope.
- Start Analysis.

### Analysis Overview

- Media identity.
- Duration.
- Resolution.
- Format.
- Analysis status.
- Processing steps.
- Available modalities.
- Provider information.
- Limitations.

### Visual Analysis

- Video preview.
- Shot timeline.
- Keyframes.
- Scene cards.
- Timestamps.
- Transitions.
- OCR.
- Objects hoặc visual findings khi được hỗ trợ.
- Shot details.

### Audio Analysis

- Waveform khi có dữ liệu.
- Audio properties.
- Audio segments.
- Music/voice segmentation nếu hỗ trợ.
- Audio findings.

### Transcript

- Timestamped segments.
- Speaker labels nếu diarization khả dụng.
- Search.
- Select segment.
- Export.
- Missing transcript warning.

Không tự sinh transcript khi STT chưa chạy hoặc chỉ có audio statistics.

### Comparison

- Selected media.
- Side-by-side preview.
- Shot patterns.
- Content structure.
- Metrics có căn cứ.
- Differences.
- Findings.
- Evidence.

### Analysis Results

- Observed.
- Derived.
- Residual unknown.
- Artifact outputs.
- Export.
- Add to Project.
- Send to Creative Studio.

### Existing functionality to preserve

REA Video, probe, keyframes, shot detection, OCR, audio, native analysis và analysis evidence.

Hiện trạng từng có Level 1–2 accepted, Level 3–4 partial, Level 5 blocked.

Đọc kết quả Backend mới nhất để cập nhật.

Không trình bày audio-only như visual analysis.

Không tự mở VLM hoặc provider bị policy denied.

---

## 26. SCREEN GROUP M — CREATIVE STUDIO

### Proposed routes

- /studio
- /studio/projects
- /studio/projects/[projectId]
- /editor hoặc route editor được duyệt
- /studio/renders

### Product purpose

Không gian làm việc phục vụ sản xuất nội dung từ nghiên cứu đến sản phẩm media cuối cùng.

Creative Studio có thể chứa các công cụ nghiệp vụ khác nhau, nhưng không được tự tạo một hệ thống Library, Research hoặc Publishing cạnh tranh.

### Studio Home

Expressive/Balanced.

- Create Media Project.
- Continue Editing.
- Recent Projects.
- Available production tools.
- Recent renders.
- Library shortcuts.
- Content Planning nếu đã được phê duyệt.

### Content Planning — Proposed

- Creative brief.
- Product context.
- Audience.
- Objectives.
- Research findings.
- Content ideas.
- Script options.
- Shot list.
- Available footage.
- Creative decisions.
- Send to Production.

Không ép mọi nội dung marketing vào một template cố định.

### Media Projects

Grid/List.

- Project title.
- Preview.
- Duration.
- Revision.
- Current editing stage.
- Render status.
- Last updated.
- Open Editor.

### Video Editor — Detailed Specification

Focused layout.

Cần dành tối đa không gian cho chỉnh sửa.

**Top toolbar**

- Back to Studio.
- Project name.
- Save state.
- Revision.
- Undo.
- Redo.
- Preview.
- Export.
- More actions.

**Left workspace panel**

Tabs ứng viên:

- Media.
- Audio.
- Text.
- Subtitles.
- Effects.
- Transitions.
- Analysis.
- Library.

**Center preview**

- Video canvas.
- Aspect ratio.
- Preview controls.
- Play/Pause.
- Current time.
- Duration.
- Seek.
- Fullscreen.
- Canvas overlays khi hỗ trợ.

**Right Inspector**

Tùy selected object:

- Position.
- Scale.
- Rotation.
- Opacity.
- Crop.
- Clip duration.
- Speed nếu có.
- Audio volume.
- Text style.
- Subtitle content.
- Canvas properties.
- Effect parameters.

**Bottom Timeline**

- Time ruler.
- Playhead.
- Tracks.
- Video clips.
- Audio clips.
- Subtitle clips.
- Overlay clips.
- Track labels.
- Track visibility nếu hỗ trợ.
- Selection.
- Zoom.
- Scroll.
- Drag/drop.
- Trim/split/reorder khi operation tương ứng tồn tại.
- Undo/redo.

Không tự phát minh timeline semantics.

Local drag preview phải phân biệt với persisted operation.

### Translation & Subtitles

- Source language.
- Target language.
- Transcript.
- Subtitle segments.
- Start/end timestamps.
- Edit text.
- Import/export.
- Validation.
- Apply changes.

### TTS & Revoice

- Source text.
- Voice selection.
- Language.
- Preview nếu khả dụng.
- Generate.
- Provider readiness.
- Processing status.
- Output audio.
- Cost/approval nếu có.

### Audio Tools

- Volume.
- Audio effects.
- Separation.
- Beat detection.
- Track operations.
- Waveform.

Chỉ thực hiện production actions có contract.

### Render & Export

- Project revision.
- Format.
- Resolution.
- Aspect ratio.
- Export settings.
- Render request.
- Validation.
- Queue.
- Status.
- Error.
- Result preview.
- Artifact location.
- Download/Open nếu được phép.

### Render Detail

- Render ID.
- Project.
- Revision.
- Request identity.
- Status.
- Output file.
- Integrity.
- Created time.
- Related publication.
- Retry nếu an toàn.

### Handoff

- Save Artifact to Library.
- Prepare Publication.
- Open Artifact.
- Return to Project.
- Related task/evidence.

### Existing functionality to preserve

Toàn bộ Studio operation inventory.

Đặc biệt:

- Resolve.
- Download.
- Platform.
- Translation.
- TTS.
- Revoice.
- Subtitles.
- Timeline.
- Undo/redo.
- Audio effects.
- Separation.
- Beat detection.
- Canvas.
- Tracking.
- Preview.
- Render.
- Export plan.
- Export.
- Cancel.
- Submit.
- Handoff.

Đọc Studio handlers, routers, pipeline, project schemas và EditorInner hiện có.

Không bỏ những operation chưa có FE consumer.

Không biến tất cả operation thành nút bấm nếu chưa có UX phù hợp; tổ chức theo đúng workflow chỉnh sửa và domain contract.

---

## 27. SCREEN GROUP N — RESOURCE LIBRARY

### Proposed routes

- /library
- /library/collections/[collectionId]
- /library/assets/[assetId]

### Product purpose

Nguồn tài nguyên dùng chung của Miro.

Library phục vụ AI Workspace, Research, Studio, Publishing, Workflow và Projects.

### Library Home

- Import Assets.
- Search.
- Filters.
- All Assets.
- Collections.
- Recent.
- Archived.
- Grid/List toggle.

### Resource Categories

- Video.
- Image.
- Audio.
- Documents.
- Text.
- Research sources.
- Rendered artifacts.
- Other supported assets.

Không mặc định Backend hỗ trợ mọi file type.

### Asset Card

- Preview.
- Name.
- Type.
- Size.
- Duration nếu media.
- Tags.
- Collection.
- Source.
- Missing/available status.
- Context menu.

### Asset Table

- Name.
- Type.
- Source.
- Size.
- Updated.
- Tags.
- Status.
- Actions.

### Asset Detail

- Preview.
- Metadata.
- Source.
- Asset identity.
- Hash nếu cần diagnostics.
- Tags.
- Collections.
- Related projects.
- Related analyses.
- Related renders.
- Related publications.
- Provenance.
- Storage status.

### Resource Actions

- Open.
- Preview.
- Rename nếu hỗ trợ.
- Add tags.
- Move/add collection.
- Link to project.
- Analyze.
- Open in Studio.
- Use in workflow.
- Prepare publication.
- Archive.
- Relink missing resource.
- Delete.

Delete phải tuân thủ delete guard và references.

Không tự xóa file thật khi chỉ cần xóa một UI association.

### Import Dialog

- File picker.
- Dropzone.
- File list.
- Validation.
- Progress.
- Duplicate handling.
- Result.
- Error.

### Existing functionality to preserve

LibraryService, LibraryStore, SHA-based deduplication, tags, collections, archive, relink, delete guard và asset–render–publication trace.

Báo cáo trước ghi nhận LibraryService tồn tại nhưng endpoint /library thiếu ở Backend.

Không giả vờ API đã được activate nếu OpenCode chưa xác nhận.

---

## 28. SCREEN GROUP O — PUBLISHING CENTER

### Proposed routes

- /publishing
- /publishing/compose
- /publishing/[publicationId]

Existing /publish cần xem xét redirect hoặc compatibility mapping.

### Product purpose

Chuẩn bị, kiểm tra, lên lịch và quản lý xuất bản nội dung.

Publishing là thao tác có external side effect.

### Overview

- Drafts.
- Pending approval.
- Scheduled.
- Submitted.
- Verified.
- Unknown.
- Failed trước submit.
- Needs reconciliation.

Chỉ sử dụng metric từ publication state thật.

### Compose Publication

- Select platform.
- Select account.
- Account verification.
- Text/caption.
- Media picker.
- Render artifact.
- Preview.
- Content warnings.
- Target destination.
- Scheduling.
- Validation.
- Prepare.
- Request Approval.

Platform-specific fields được hiển thị theo platform schema/capability thực tế.

Không giả định mọi platform có cùng publish operation.

### Approval Preview

- Exact post content.
- Media.
- Destination.
- Account.
- Revision.
- Fingerprint.
- Current readiness.
- Dry-run/live distinction.
- Expected effect.

### Publication Queue

Table hoặc structured list:

- Publication name.
- Platform.
- Account.
- Schedule.
- Status.
- Attempt.
- Updated time.
- Actions.

### Publication Detail

Tabs:

- Overview.
- Content.
- Attempts.
- Journal.
- Receipts.
- Reconciliation.
- Related resources.

### UNKNOWN State

Đây là state đặc biệt quan trọng.

Nếu mất kết nối sau khi submit:

- Hiển thị chưa xác minh được kết quả.
- Hiển thị last known state.
- Hiển thị journal/receipt evidence nếu có.
- Cung cấp Reconcile khi contract cho phép.
- Không tự động publish lại.
- Không hiển thị như failed-before-submit.

### Existing functionality to preserve

Threads prepare, approve, publish dry-run, reconcile, history, batches, receipts, publications, asset/render references.

Production Browser WRITE và live publishing từng bị chặn bởi trusted context chưa đầy đủ.

Không mở WRITE để làm cho prototype hoạt động.

---

## 29. SCREEN GROUP P — KNOWLEDGE & EXPERIENCE

### Proposed routes

- /knowledge
- /knowledge/[knowledgeId]
- /knowledge/experience
- /knowledge/evidence

### Product purpose

Tổ chức những gì Miro biết, đã quan sát, đã thực hiện và có thể tái sử dụng.

### Knowledge Overview

- Knowledge collections.
- Project knowledge.
- Documents.
- Research findings.
- Evidence.
- Experience.
- Related skills.

Không hiển thị số lượng knowledge giả trong production.

### Knowledge Base

- Search.
- Collections.
- Tags.
- Project filter.
- Source.
- Updated date.
- Status.
- Open item.

### Knowledge Detail

- Title.
- Content.
- Source references.
- Context.
- Related projects.
- Related tasks.
- Revision.
- Last verification.
- Limitations.
- Related evidence.

### Experience Memory — Proposed

Experience records có thể gồm:

- Original task.
- Intent.
- Strategy.
- Conditions.
- Outcome.
- Failure.
- What worked.
- What did not work.
- Evidence.
- Reuse considerations.
- Related candidate skill.

Phân biệt experience với raw history.

Không tự biến mọi task thành experience đúng.

### Evidence Library

- Evidence type.
- Source.
- Provenance.
- Related task.
- Related artifact.
- Observation time.
- Verification.
- Limitations.
- Scope.

### Knowledge Maturity

- Raw History.
- Evidence.
- Experience.
- Candidate Skill.
- Validated Capability.

Đây là mức trưởng thành tri thức, không phải lifecycle của mọi Task.

### Existing functionality to preserve

Existing knowledge feature ideas, task history, events, artifacts và evidence sources.

Knowledge/Experience Memory tổng quát chưa được xác nhận production đầy đủ.

---

## 30. SCREEN GROUP Q — SKILL MANAGEMENT

### Proposed routes

- /skills
- /skills/[skillId]
- /skills/candidates
- /skills/[skillId]/validation

### Product purpose

Quản lý năng lực có thể tái sử dụng mà Miro tích lũy qua quá trình hoạt động.

### Skill Library

- Skill name.
- Description.
- Category.
- Version.
- Origin.
- Required capabilities.
- Validation status.
- Availability.
- Last used nếu có.

### Candidate Skill

Ứng viên được tạo từ:

- Task history.
- Workflow.
- User demonstration.
- Research.
- Imported knowledge.

### Skill Detail

- Purpose.
- Inputs.
- Outputs.
- Preconditions.
- Required tools.
- Permissions.
- Steps/method.
- Expected effects.
- Failure behavior.
- Verification method.
- Evidence.
- Version history.

### Validation Workspace

- Test cases.
- New/unseen inputs.
- Negative cases.
- Expected outcome.
- Actual outcome.
- Result.
- Failure details.
- Review.
- Approval/promotion.

### Lifecycle

- Candidate.
- Under validation.
- Validated within scope.
- Deprecated.
- Invalidated.
- Disabled.

Tên trạng thái là thiết kế ứng viên, không phải enum Backend đã xác nhận.

Không tự tăng quyền khi skill được validate.

Không tự cho phép Miro sửa source code hoặc tự cài tool dưới danh nghĩa học thêm skill.

### Existing implementation

Nghiên cứu từ Agent Registry, workflow history, task evidence và research assets.

Skill Evolution là nhóm năng lực tương lai, cần contract và research trước production.

---

## 31. SCREEN GROUP R — ACTIVITY & HISTORY

### Proposed route

/activity

### Product purpose

Nhìn lại các sự kiện và công việc đã xảy ra trên toàn hệ thống.

Không phải một Task Center thứ hai.

### Layout

- Header.
- Search.
- Date range.
- Event type.
- Domain.
- Project.
- Severity.

### Timeline

- Task created.
- Task started.
- Task stopped.
- Approval requested.
- Approval granted/revoked.
- Research result.
- Artifact generated.
- Publication status.
- Connection event.
- Runtime event.
- Error/recovery.

Chỉ hiển thị event type có nguồn thực tế.

### Event Detail

- Timestamp.
- Source.
- Related entity.
- Event identity.
- Actor.
- Result.
- Evidence.
- Open related page.

### Existing functionality to preserve

Activity timeline dựa trên recent tasks và events hiện có.

Không tạo event stream toàn hệ thống giả.

---

## 32. SCREEN GROUP S — CAPABILITY MANAGEMENT

### Proposed routes

- /capabilities
- /capabilities/[capabilityId]
- /capabilities/evaluation

### Product purpose

Giúp người dùng và Miro biết hệ thống có thể thực hiện những gì, còn thiếu gì và cần điều kiện nào để hoạt động.

Không chỉ là danh sách icon công cụ.

### Capability Overview

- Available.
- Conditional.
- Partial.
- Blocked.
- Unverified.
- Planned.

Các trạng thái được suy ra từ contract phù hợp, không từ tên provider.

### Capability Registry

Group theo domain.

Capability card/table:

- Name.
- Description.
- Provider.
- Implementation.
- Verification.
- Availability.
- Authorization.
- Integration.
- Readiness.
- Blocker.
- Last checked.

### Capability Detail

- Supported operations.
- Required inputs.
- Expected outputs.
- Dependencies.
- Required resources.
- Permissions.
- Known limitations.
- Verification evidence.
- Related integrations.
- Related workflows.
- Related skills.

### Capability Doctor

- Missing dependency.
- Provider offline.
- Connection missing.
- Permission required.
- Configuration invalid.
- Integration gap.
- Verification stale.

Có action phù hợp:

- Open settings.
- Check connection.
- View diagnostics.
- Review requirements.

Không tự cài dependency hoặc mở quyền.

### Capability Gap Analysis — Proposed

- Requested capability.
- Actual available capability.
- Reason for gap.
- Existing alternatives được phép.
- Related failure evidence.
- Candidate improvement.
- Owner decision.

### Evaluation — Proposed

- Test/evaluation scope.
- Expected outcome.
- Actual outcome.
- Evidence.
- Negative controls.
- Independent verification.
- Limitations.

Không đánh đồng model response với independent evaluation.

### Existing functionality to preserve

Platform registry, provider interfaces, diagnostics, Backend capability inventory, tool registry và verification evidence nếu có thể expose an toàn.

---

## 33. SCREEN GROUP T — INTEGRATIONS & PROVIDERS

### Proposed routes

- /integrations
- /integrations/accounts
- /integrations/models
- /integrations/providers
- /integrations/platforms

Existing /settings/connections và /settings/platforms cần mapping.

### Product purpose

Quản lý các kết nối, provider và công cụ mà Miro sử dụng.

### Integration Overview

Cards hoặc table:

- Browser connections.
- Social accounts.
- AI providers.
- Media providers.
- Research providers.
- External tools.
- Platform adapters.

### Connected Accounts

Fields phù hợp contract:

- Account name.
- Platform.
- Actor identity.
- Profile binding.
- Credential reference.
- Connection status.
- Verification state.
- Default account.
- Last verified.

Actions:

- Add.
- Verify.
- Reconnect.
- Pause.
- Revoke.
- Set default.

Không hiển thị hoặc lưu plaintext credentials trái contract.

### AI Models & Providers

- Provider name.
- Configured/not configured.
- Supported models.
- Availability.
- Capabilities.
- Test connection nếu implementation hỗ trợ.
- Default model setting nếu contract có.
- Capability restrictions.
- Cost metadata nếu xác minh được.

Không bịa token usage, pricing hoặc model availability.

### Platform Registry

Bảo toàn nghiệp vụ hiện có:

- Platform.
- Adapter identity.
- List.
- Download.
- Draft.
- Publish.
- Reconcile.
- Watch.

Theo capability flags thực tế.

- READY.
- DEGRADED.
- BLOCKED.
- Registry version.
- Clone.
- Update.
- Rollback.
- History.

Các mutation phải đúng API và authorization.

### Integration Detail

- Connection identity.
- Configuration summary.
- Last checks.
- Capabilities.
- Errors.
- Related account.
- Related runtime.
- Documentation.
- Setup guidance.

### Existing functionality to preserve

Integrations route, Connections service, Platform registry, account lifecycle và các provider wrappers.

---

## 34. SCREEN GROUP U — RUNTIME & DIAGNOSTICS

### Proposed route

/runtime

### Product purpose

Quản lý và hiểu trạng thái vận hành độc lập của Miro.

### Runtime Overview

- Backend liveness.
- Backend readiness.
- Browser Bridge.
- Browser connection.
- Desktop runtime.
- Workers.
- Storage.
- Required dependencies.
- Optional providers.

Liveness không đồng nghĩa readiness.

### Services

- Service name.
- Status.
- Process identity nếu có.
- Environment.
- Start time.
- Last check.
- Dependency.
- Error.
- Version nếu có.

### Diagnostics

- Startup issues.
- Connection errors.
- Missing dependencies.
- Database errors.
- Storage warnings.
- Provider unavailable.
- Runtime ownership issues.

### Recovery

- Existing reconnect operations.
- Existing safe restart operations.
- Task recovery.
- Error resolution guidance.

Không tạo nút kill process hoặc restart service không có contract.

### Standalone Setup

First-run setup experience ứng viên:

- Environment checks.
- Backend readiness.
- Browser pairing.
- Provider configuration.
- Storage location.
- Optional capabilities.
- Finish setup.

Chỉ đưa vào sản phẩm những bước đúng launcher/runtime architecture.

### Existing functionality to preserve

GET tasks/runtime/status, bridge.tabs, backend/wiring/task information, launcher status và runtime diagnostics hiện có.

---

## 35. SCREEN GROUP V — SETTINGS

### Proposed routes

- /settings
- /settings/[section]

### Product purpose

Quản lý cấu hình và tùy chọn của ứng dụng.

Không tạo Settings form chỉ để có giao diện.

### General

- Workspace name nếu hỗ trợ.
- Default workspace.
- Startup preferences.
- Timezone.
- Language.

### Appearance

- Design preference đã được duyệt.
- Density.
- Sidebar display preference.
- Reduced motion nếu phù hợp.

Không đưa toàn bộ Visual Foundation Lab vào Settings production.

Design Lab thuộc Design Hub.

### Permissions

- Policy summary.
- Existing grants.
- Active approvals.
- Revocation.
- Scope.
- Expiration nếu có.

Không giả định toàn bộ permission policy có thể chỉnh sửa.

### Storage

- Data location.
- Workspace directories.
- Artifact storage.
- Storage usage nếu có dữ liệu.
- Cache information.
- Retention nếu có contract.

Không cung cấp nút reset/delete toàn bộ dữ liệu như hành động thông thường.

### Notifications

- Notification preferences.
- Task notifications.
- Approval notifications.
- Error notifications.

### Advanced

- Runtime diagnostics link.
- Developer information.
- Design System link.
- Version information.
- Existing safe configuration interfaces.

### Existing functionality to preserve

Settings, Connections, Platforms, language/theme/sidebar preferences có giá trị từ implementation cũ.

Không dùng fixture settings trong production.

---

# PART V — CROSS-DOMAIN USER JOURNEYS

## 36. USER JOURNEY 01 — NATURAL AI TASK

Người dùng:

1. Mở AI Workspace.
2. Chọn project context nếu có.
3. Nhập mục tiêu.
4. Xem capability readiness.
5. Xem plan.
6. Theo dõi execution.
7. Mở Live Workspace khi cần.
8. Phê duyệt nếu có yêu cầu.
9. Xem kết quả.
10. Xem evidence.
11. Lưu artifact.
12. Quay lại conversation hoặc project.
13. Tạo candidate workflow nếu tính năng này đã được hỗ trợ.

Prototype cần nối các trang với nhau thông qua cùng demo entity identity.

Không tạo mỗi trang một bộ dữ liệu không liên quan.

---

## 37. USER JOURNEY 02 — CONTENT RESEARCH & PRODUCTION

Ví dụ nghiên cứu sản phẩm KANS 377.

1. Tạo hoặc mở Project.
2. Tìm video/creator.
3. Xem kết quả Research.
4. Chọn nguồn có giá trị.
5. Import assets vào Library.
6. Phân tích video bằng Media Intelligence.
7. Xem shot timeline, keyframes, audio và transcript nếu có.
8. Phân biệt video full analysis với audio-only.
9. Tổng hợp findings.
10. Xây dựng hướng content.
11. Chọn footage và script.
12. Tạo Media Project.
13. Chỉnh sửa Video Editor.
14. TTS/Subtitles nếu cần.
15. Render.
16. Kiểm tra artifact.
17. Prepare Publication.
18. Request Approval.
19. Schedule hoặc publish trong phạm vi quyền thực tế.
20. Verify/reconcile.
21. Lưu evidence và kết quả vào Project.

Đây là luồng mục tiêu.

Không coi toàn bộ luồng đã có Backend E2E implementation.

---

## 38. USER JOURNEY 03 — WORKFLOW AUTOMATION

1. Mở Workflow Studio.
2. Tạo workflow.
3. Chọn trigger.
4. Thêm node.
5. Chọn capability.
6. Cấu hình parameters.
7. Liên kết resources.
8. Validate.
9. Run Test trong môi trường phù hợp.
10. Xem node outputs.
11. Kiểm tra lỗi.
12. Sửa workflow.
13. Lưu version.
14. Activate sau khi đủ điều kiện.
15. Lên lịch nếu hỗ trợ.
16. Theo dõi execution trong Live Workspace.
17. Xem history và evidence.

Không biến Run Test thành external action thật không được phê duyệt.

---

## 39. USER JOURNEY 04 — MANUAL TOOL USE

Ví dụ người dùng muốn phân tích video.

Không bắt buộc mở AI Chat.

1. Mở Media Intelligence.
2. Chọn video.
3. Chọn analysis mode.
4. Kiểm tra provider readiness.
5. Run.
6. Theo dõi progress.
7. Xem kết quả.
8. Mở từng evidence.
9. Save to Project/Library.
10. Send to Studio hoặc AI Workspace.

Miro cần cung cấp trải nghiệm manual đầy đủ cho các công cụ phù hợp.

---

## 40. USER JOURNEY 05 — HUMAN TAKEOVER & RECOVERY

1. Task đang thực thi.
2. Có lỗi hoặc yêu cầu can thiệp.
3. UI hiển thị lý do.
4. Người dùng mở Live Workspace.
5. Request Takeover nếu được hỗ trợ.
6. Chờ ownership acknowledgement.
7. Người dùng thực hiện thao tác trong scope.
8. Trả quyền điều khiển.
9. Runtime xác minh lại state.
10. Resume hoặc replan nếu hợp lệ.
11. Verify kết quả.
12. Record evidence.

Không mô phỏng ownership transfer thành công trong production.

---

## 41. USER JOURNEY 06 — CAPABILITY EVOLUTION

1. Task đã có kết quả.
2. Người dùng xem execution history.
3. Miro hoặc người dùng xác định phương pháp có khả năng tái sử dụng.
4. Tạo candidate workflow/skill.
5. Xác định input parameters.
6. Xác định preconditions.
7. Kiểm thử trên input mới.
8. Kiểm tra failure cases.
9. Xem evidence.
10. Phê duyệt version trong scope.
11. Sử dụng lại khi đủ readiness.
12. Invalidate nếu điều kiện thay đổi.

Đây là trải nghiệm nghiên cứu dài hạn.

Không triển khai tự học hoặc auto-promotion chỉ để prototype có thêm tính năng.

---

# PART VI — COMMON INTERACTION & DOMAIN SEMANTICS

## 42. COMPONENT COVERAGE

Sử dụng Common Components hiện có trong Design System.

Bổ sung những component còn thiếu khi thực sự cần thiết.

### Navigation

- Sidebar.
- Navigation Group.
- Navigation Item.
- Nested Item.
- Breadcrumb.
- Tabs.
- Command Palette.
- Context Menu.

### Data Management

- Data Table.
- Filter Bar.
- Search.
- Pagination.
- Sorting.
- Column visibility.
- Row selection.
- Bulk actions nếu có nghiệp vụ.
- Master-detail.
- Grid/List switch.

### Forms

- Input.
- Textarea.
- Select.
- Combobox.
- Checkbox.
- Radio.
- Switch.
- Date/time picker.
- File uploader.
- Form validation.

### Feedback

- Toast.
- Alert.
- Inline validation.
- Loading.
- Empty.
- Error.
- Partial.
- Blocked.
- Unknown.
- Confirmation.

### Miro Domain Components

- Task Card.
- Task Status.
- Execution Plan.
- Execution Step.
- Tool Call Card.
- Tool Result Card.
- Evidence Card.
- Artifact Card.
- Resource Card.
- Approval Gate.
- Ownership Banner.
- Runtime Banner.
- Provider Readiness.
- Capability Card.
- Workflow Node.
- Workflow Inspector.
- Media Analysis Card.
- Timeline Clip.
- Render Status.
- Publication Journal.
- Receipt Viewer.
- Knowledge Item.
- Skill Card.
- Validation Result.

Không sao chép mỗi component một lần cho từng workspace.

Không biến toàn bộ page-specific layout thành Common Component nếu nó không có khả năng tái sử dụng thực tế.

---

## 43. STATE DESIGN

Mỗi screen phải có các state phù hợp.

### Loading

- Skeleton.
- Inline spinner.
- Indeterminate processing.

Không fake phần trăm tiến độ.

### Empty

Phân biệt:

- Chưa có dữ liệu.
- Chưa tạo tài nguyên.
- Không có kết quả.
- Chưa kết nối provider.
- Capability chưa implement.
- Không đủ quyền.

### Error

- Human-readable message.
- Error code khi hữu ích.
- Recovery action.
- View details.
- Retry chỉ khi an toàn.

### Partial

- Những gì đã hoàn thành.
- Những gì còn thiếu.
- Nguyên nhân.
- Limitations.
- Next action.

### Blocked

- Blocker.
- Missing prerequisite.
- Permission/dependency.
- Related settings hoặc diagnostics.

### Unknown

Đặc biệt với external actions:

- Không khẳng định thành công.
- Không khẳng định thất bại trước khi có evidence.
- Không tự replay.
- Reconcile khi được phép.

### Success

Success phải phù hợp loại operation.

Một operation cục bộ thành công không nhất thiết cần REA-MẮT receipt.

Một external publication thành công cần verification phù hợp với domain.

Không áp dụng một tiêu chuẩn success duy nhất cho mọi capability.

---

## 44. VISUAL EXPRESSION BY WORKSPACE

### Expressive

Ưu tiên:

- Dashboard.
- Module overview.
- Studio home.
- Research home.
- First-run experience.

Có illustration, module cards, paper trays, decorative motifs và hierarchy mạnh.

### Balanced

Ưu tiên:

- Projects.
- Tasks.
- Library.
- Research results.
- Publishing queue.
- Knowledge.
- Skills.
- Integrations.
- Settings.

Giảm illustration lớn.

Ưu tiên scanability, data density và actions.

### Focused

Ưu tiên:

- AI Workspace.
- Workflow Editor.
- Video Editor.
- Live Workspace.
- Media analysis timeline.
- Logs.
- Diagnostics.

Giảm padding không cần thiết.

Cho phép panel resize, collapse, fullscreen hoặc focus mode.

Giữ identity Miro bằng:

- Tokens.
- Typography.
- Surface.
- Module accents.
- Controls.
- Border.
- Icons.

Không biến Focused mode thành generic dark dashboard hoàn toàn khác sản phẩm.

---

## 45. LANGUAGE & CONTENT

Miro ưu tiên tiếng Việt cho trải nghiệm hiện tại.

Hỗ trợ English nếu hệ thống i18n phù hợp.

Không đưa mọi tiêu đề thành một câu dài gồm tiếng Việt và bản dịch tiếng Anh trong ngoặc.

Sử dụng thuật ngữ quen thuộc:

- AI Workspace.
- Workflow.
- Studio.
- Runtime.
- Provider.
- Model.
- Evidence.
- Artifact.

Giữ tiếng Anh nếu nó dễ hiểu hơn trong ngữ cảnh kỹ thuật.

Menu label cần ngắn gọn.

Technical details có thể dùng English identifiers.

Ngôn ngữ lỗi nên dễ hiểu, kèm error code khi cần.

Không thay thuật ngữ domain chính xác bằng nội dung marketing.

---

## 46. DATA VISUALIZATION

Sử dụng biểu đồ khi giúp người dùng hiểu dữ liệu hoặc ra quyết định.

Ví dụ:

- Task status distribution.
- Execution timeline.
- Schedule calendar.
- Media shot distribution.
- Audio waveform.
- Workflow graph.
- Resource relationships.
- Capability readiness.
- Knowledge maturity.
- Publication results nếu có evidence.

Không thêm biểu đồ chỉ để lấp chỗ trống.

Không bịa số liệu.

Graph và timeline phải phản ánh relationships và time chính xác.

Three.js hoặc visualization 3D chỉ được đề xuất nếu có mục đích rõ ràng, ví dụ phân tích dependency hoặc resource relationships mà 2D không đáp ứng tốt.

Không dùng 3D như trang trí mặc định.

---

## 47. ACCESSIBILITY & RESPONSIVE

Kiểm tra desktop, laptop, tablet, mobile.

Ưu tiên desktop application experience vì Miro có nhiều workspace kỹ thuật.

Không ép Video Editor hoặc Workflow Canvas thu nhỏ nguyên bố cục desktop vào điện thoại.

Có thể thiết kế mobile companion view phục vụ:

- Task monitoring.
- Approvals.
- Project summary.
- Notifications.
- Chat.
- Read-only results.

Các thao tác editing phức tạp có thể giới hạn theo viewport một cách rõ ràng.

Yêu cầu:

- Keyboard navigation.
- Visible focus.
- Contrast.
- Tooltip.
- Labels.
- Accessible dialogs.
- Scroll ownership.
- Reduced motion.
- Long Vietnamese text.
- Long IDs/URLs.
- Zoom.
- Touch targets.

Không tuyên bố đạt WCAG chỉ dựa trên quan sát.

---

# PART VII — PROTOTYPE ENGINEERING & IMPLEMENTATION STRATEGY

## 48. FULL APPLICATION PROTOTYPE

Sau khi Product Owner phê duyệt tài liệu này, Antigravity cần xây dựng một Full Application Prototype.

Không chỉ Dashboard.

Không chỉ Landing Page.

Không chỉ Design System.

Không chỉ bốn Reference Screens.

Prototype phải bao phủ toàn bộ phạm vi screen và user journey đã được duyệt.

Có thể triển khai nội bộ theo từng workstream để bảo đảm chất lượng.

Không bắt buộc tạo mọi màn hình trong một lần sinh code.

Nhưng deliverable cuối cùng phải là một ứng dụng có điều hướng hoàn chỉnh, các workspace nhất quán và các tương tác mẫu có thể sử dụng.

---

## 49. SHARED PROTOTYPE SCENARIO DATA

Không tạo fixture độc lập, không liên quan cho từng page.

Sử dụng một nhóm scenario dữ liệu nhất quán.

Ví dụ:

- Một Project nghiên cứu sản phẩm.
- Một nhóm Research Sessions.
- Một số video assets.
- Một Media Analysis full.
- Một Media Analysis partial.
- Một Studio project.
- Một Render Artifact.
- Một Publication Draft.
- Một Pending Approval.
- Một Scheduled Task.
- Một Failed Task.
- Một UNKNOWN publication attempt.
- Một Candidate Workflow.
- Một Candidate Skill.

Các entity phải có relationship phù hợp.

Click Project → Research → Library → Media Intelligence → Studio → Publication cần duy trì context.

Dữ liệu demo phải được ghi rõ.

Không sử dụng account thật, credential thật, thông tin private hoặc dữ liệu production không cần thiết làm fixture.

Prototype có thể dùng state local hoặc demo adapters được cách ly.

Không tạo fake API production.

---

## 50. ROUTING & SCREEN COVERAGE

Tạo Screen Registry hoặc Route Map có thể truy xuất.

Mỗi screen cần mô tả:

- Screen ID.
- Page title.
- Navigation group.
- Parent.
- Route candidate.
- Product purpose.
- Existing source references.
- Required capabilities.
- Main sections.
- Components.
- Actions.
- Required data.
- Loading state.
- Empty state.
- Error state.
- Permission/readiness state.
- Related screens.
- Implementation maturity.

Không tạo một runtime database mới cho registry nếu tài liệu có cấu trúc đã đủ.

Đối chiếu từng route cũ và quyết định:

- Preserve.
- Replace.
- Merge.
- Redirect.
- Keep as internal.
- Retire after migration.
- Research required.

Không xóa route cũ trước khi có replacement và migration evidence.

---

## 51. PROTOTYPE SCOPE CONTROL

Trong quá trình xây dựng Prototype:

Được phép:

- Tạo application layouts.
- Tạo pages.
- Tạo components.
- Tái sử dụng Design System.
- Tạo fixtures.
- Mô phỏng interaction.
- Mô phỏng domain states.
- Tạo user journeys.
- Bổ sung component và pattern vào Design System khi cần.

Không được:

- Thay đổi Backend.
- Mở live WRITE.
- Gọi external actions thật.
- Thực hiện publishing thật.
- Tự thay đổi security policy.
- Tự tạo API contract.
- Tự đổi Product Architecture.
- Tự loại bỏ capability.
- Tự cài hoặc tích hợp upstream repository.
- Sử dụng production database.
- Sử dụng browser/desktop session thật ngoài phạm vi.
- Làm mất Design System hiện tại.

Giữ workspace isolation cho đến khi prototype được phê duyệt.

---

## 52. SOURCE ARCHITECTURE

Sử dụng stack phù hợp với repository hiện tại.

Ưu tiên tận dụng:

- Next.js App Router.
- React.
- TypeScript.
- React Query.
- Existing schema/validation.
- Existing compatible UI primitives.
- CSS Custom Properties.
- Shared Design System.
- Existing graph/editor libraries.

Đối chiếu actual dependencies trước khi thêm thư viện.

Phân biệt:

- Application Shell.
- Feature modules.
- Domain components.
- Common components.
- Data adapters.
- API clients.
- Domain models.
- UI state.
- Server state.
- Fixtures.
- Design documentation.

Không tạo thêm CSS universe.

Không duplicate authoritative server state vào Zustand chỉ để thuận tiện.

UI preferences, panel state, selection và draft state có thể có owner riêng phù hợp.

Business state phải dựa trên nguồn authoritative.

---

# PART VIII — PRODUCTION FRONTEND MIGRATION

## 53. MIGRATION STRATEGY

Chỉ bắt đầu production integration sau khi:

- Full Application Prototype được Product Owner duyệt.
- Design Foundation được chốt.
- Product Blueprint tương ứng được duyệt.
- Backend readiness được xác định.
- API contracts đủ rõ cho nhóm capability cần kết nối.

Ưu tiên:

Approved Prototype → Real Data Adapters → Existing Business Logic → Production Frontend.

Không lấy giao diện cũ rồi viết lại CSS để cố tái tạo Prototype.

Không copy toàn bộ prototype một cách mù quáng rồi xóa nghiệp vụ cũ.

Sử dụng Prototype làm presentation reference và implementation base, sau đó bảo toàn hoặc chuyển đúng các integration seams có giá trị.

---

## 54. EXISTING FRONTEND BUSINESS LOGIC PRESERVATION

Khi migration, xác định những phần cần giữ hoặc chuyển:

- API clients.
- Proxy helpers.
- Query keys.
- Polling.
- Request cancellation.
- Validators.
- Error handling.
- Domain types.
- Task controls.
- Permission presentation.
- Revision.
- Idempotency.
- Render requests.
- Publication flows.
- Research operations.
- Library/resource relationships.
- Editor operations.
- Integration settings.

Không lấy mock store làm nguồn authoritative.

Không tự thay đổi contract để phù hợp với UI.

Nếu có hai BFF/proxy helpers hoặc provider implementations cạnh tranh, chỉ chuẩn hóa sau khi đối chiếu source và contract.

Không tự quyết định BFF versus rewrite nếu chưa có quyết định kỹ thuật chung.

---

## 55. SCREEN-TO-API INTEGRATION MATRIX

Mỗi production screen cần mapping:

- Screen.
- UI action.
- Capability ID.
- API method/path.
- Request schema.
- Response schema.
- Required context.
- Permission.
- Revision.
- Idempotency.
- Error semantics.
- Loading behavior.
- State mapping.
- Verification evidence.
- Current integration status.

Ví dụ:

Task Center:

- Task list → actual tasks list API.
- Detail → actual task detail API.
- Events → actual events API.
- Stop → existing request-stop API.
- Resume → existing resume API.

Studio:

- Project detail → actual project endpoint.
- Timeline operation → actual operation contract.
- Render → actual render endpoint.
- Artifact → authoritative render/resource lookup.

Publishing:

- Prepare → existing preparation contract.
- Approve → bound approval contract.
- Dry-run → allowed execution.
- Reconcile → verified read-only operation.

Không dùng API examples làm source contract nếu OpenCode đã cập nhật.

Đọc OpenAPI và actual schemas ở candidate Backend đã được nghiệm thu.

---

## 56. LEGACY FRONTEND RETIREMENT

Sau khi phần replacement tương ứng đã đạt:

- Visual acceptance.
- Functional acceptance.
- Contract verification.
- Regression.
- Routing compatibility.

Mới xem xét loại bỏ:

- Old shells.
- Obsolete presentation components.
- Duplicate layout.
- Duplicate design tokens.
- Unused prototype routes.
- Production mock services.
- Dead CSS.
- Unused assets/dependencies.

Không xóa những source chứa nghiệp vụ chưa được chuyển.

Không duy trì hai hệ thống Frontend hoàn chỉnh cạnh tranh lâu dài.

Design Hub và application cùng dùng chung Design System được giữ như một implementation có mục đích, không phải legacy duplicate.

---

# PART IX — ACCEPTANCE & HANDOFF

## 57. VISUAL ACCEPTANCE

Prototype đạt yêu cầu khi:

- Giữ đúng ngôn ngữ thiết kế Miro hiện tại.
- Sidebar đẹp, rõ ràng và có khả năng mở rộng.
- Có Expanded, Compact và Hidden Mode.
- Có expandable groups và expandable parent menus.
- Dashboard có bản sắc.
- AI Workspace có chất lượng làm việc thực tế.
- Research không còn dạng JSON viewer thô.
- Data Management dễ sử dụng.
- Video Editor có bố cục chuyên nghiệp.
- Workflow Canvas có khả năng thao tác rõ ràng.
- Live Workspace phù hợp monitoring.
- Module identity nhất quán.
- Technical Workspace không mất bản sắc Miro.
- Không dùng generic SaaS template.
- Không lạm dụng illustration và texture trong vùng kỹ thuật.

---

## 58. FUNCTIONAL PROTOTYPE ACCEPTANCE

- Mọi menu được phê duyệt điều hướng đúng.
- Back/forward phù hợp.
- Deep link vào screen detail phù hợp.
- Sidebar preference hoạt động.
- Nested navigation hoạt động.
- Các tabs hoạt động.
- Các modal mở/đóng đúng.
- Các filters và search demo hoạt động.
- Các form demo có validation.
- Các user journeys duy trì context.
- Demo entities có relationships nhất quán.
- Loading, empty, error, partial, blocked và unknown có thể kiểm tra.
- Không có CTA vô nghĩa chỉ để trang trông đẹp.
- Các action chưa hỗ trợ được ghi rõ.
- Không có external side effect thật.

Không coi prototype interaction pass là production E2E pass.

---

## 59. ENGINEERING ACCEPTANCE

- Một Design System source dùng chung.
- Một application navigation source phù hợp.
- Shared components không trùng lặp vô lý.
- Fixtures được cách ly.
- Prototype build và chạy được.
- Typecheck và lint phù hợp.
- Không ảnh hưởng Backend.
- Không ghi production data.
- Không thay đổi trust boundary.
- Có source mapping cho những chức năng cũ.
- Có screen-to-capability mapping.
- Có integration plan.
- Có route retirement plan.
- Không tự tuyên bố Approved.

---

## 60. REQUIRED DELIVERABLES

Sau khi nhận lệnh triển khai chính thức, Antigravity cần bàn giao:

1. Updated Application Shell.
2. Expandable Sidebar.
3. Global Header.
4. Global Command Palette.
5. Global Drawers.
6. Complete Route Map.
7. Full Application Prototype.
8. Shared Design System updates.
9. Common Components updates.
10. Miro Domain Components.
11. Reference Screens.
12. Consistent Prototype Fixtures.
13. Cross-domain User Journeys.
14. Screen-to-Capability Matrix.
15. Existing Frontend Preservation Map.
16. Screen-to-API Integration Plan.
17. Browser verification.
18. Responsive verification.
19. Build/typecheck/lint results.
20. Known limitations.
21. Production migration plan.
22. Legacy retirement plan.
23. Git snapshot và source handoff.

Tái sử dụng các tài liệu và nguồn chuẩn đã có.

Không tạo 23 hệ thống quản lý hoặc 23 file mới chỉ vì danh sách deliverables.

---

# PART X — REQUEST FOR INDEPENDENT REVIEW

## 61. QUESTIONS FOR CHATGPT B

Đây là bản đề xuất của ChatGPT A.

Chưa giao Antigravity triển khai.

Hãy phản biện độc lập dựa trên toàn bộ hiểu biết về dự án Miro, các báo cáo Frontend/Backend, Research Consolidation và Design System hiện có.

### A. Product Architecture

1. Cấu trúc 15 nhóm năng lực đã được chuyển hóa đầy đủ thành trải nghiệm sản phẩm chưa?
2. Có capability nào bị bỏ sót không?
3. Có capability nào đang bị chia thành nhiều module không cần thiết không?
4. Có domain nào cần tách rõ hơn không?
5. Library, Projects, Knowledge, Evidence và Artifacts đã có ownership rõ chưa?

### B. Information Architecture

6. Sidebar năm nhóm đã hợp lý chưa?
7. Có quá nhiều top-level navigation items không?
8. Menu nào nên là dedicated workspace?
9. Menu nào nên là child menu hoặc tab?
10. Menu nào nên chỉ xuất hiện trong contextual actions?
11. Có thể gộp Approval, Activity và Task Monitoring về presentation phù hợp hơn không?
12. Browser Workspace và Browser Live đã được phân biệt đúng chưa?
13. Desktop Workspace và Desktop Live đã được phân biệt đúng chưa?
14. Media Intelligence và Creative Studio đã có ranh giới rõ chưa?
15. Integrations, Capabilities, Runtime và Settings có chồng chéo không?

### C. Screen Specifications

16. Các screen groups đã bao phủ hết chức năng FE hiện có chưa?
17. Có operation Backend quan trọng nào chưa có UI phù hợp không?
18. AI Workspace đã đủ khả năng phục vụ natural delegation chưa?
19. Workflow Studio đã đủ chi tiết để xây dựng prototype chưa?
20. Video Editor đã mô tả đủ những phần nghiệp vụ cần thiết chưa?
21. Research Workspace có đủ phục vụ nghiên cứu, content discovery và creative intelligence không?
22. Project Context được tổ chức hợp lý chưa?
23. Knowledge và Skills đã phân biệt được raw history, evidence, experience và validated capability chưa?

### D. User Experience

24. Có user journey quan trọng nào bị thiếu không?
25. Global drawers có gây trùng lặp với dedicated pages không?
26. Sidebar có cần thêm khả năng tùy chỉnh hoặc nhóm yêu thích không?
27. Focus Mode có đáp ứng technical workspaces không?
28. Mobile nên hỗ trợ thao tác nào và giới hạn thao tác nào?
29. Trải nghiệm manual và AI-driven có cân bằng không?

### E. Design Engineering

30. Có phần nào chưa tận dụng đúng Design System hiện tại không?
31. Có phần nào tạo nguy cơ phát sinh component duplication không?
32. Art Direction có thể duy trì trên tất cả workspace không?
33. Các state design có đầy đủ và chính xác không?

### F. Backend Integration

34. Có điểm nào đang giả định capability chưa tồn tại là đã tồn tại không?
35. Những screen nào cần phân biệt Prototype-only với Production-ready?
36. Những nghiệp vụ nào cần chờ OpenCode hoàn thiện Backend?
37. Những mục nào cần chờ Technical Research?
38. Screen-to-API mapping cần bổ sung những nguyên tắc gì?

### G. Final Recommendation

39. Đề xuất Information Architecture hoàn chỉnh sau phản biện.
40. Đề xuất danh sách screen cuối cùng sau hợp nhất.
41. Xác định những screen cần đặc tả sâu hơn.
42. Xác định các gap thực sự cần giải quyết trước khi giao Antigravity.
43. Phân biệt những việc có thể thiết kế ngay và những việc cần chờ Product Blueprint.

Không chỉ đồng ý với bản đề xuất.

Không tự viết một bộ Design System mới.

Không giới hạn Miro vào những chức năng Backend hiện tại.

Không biến toàn bộ capability nghiên cứu thành production-ready claims.

Hãy tập trung phản biện về cấu trúc sản phẩm, khả năng sử dụng, mức độ bao phủ nghiệp vụ và tính chính xác của UI Specification.

Kết quả cần đủ để hai ChatGPT thống nhất một Master Application UI Specification thực sự đầy đủ, sau đó mới gửi Antigravity triển khai.

---

END OF PROPOSED MASTER SPECIFICATION — v0.1

# **4. Tôi đã tổ chức toàn bộ giao diện thành 22 nhóm màn hình**

Điều này không có nghĩa Miro chỉ có 22 trang. Mỗi nhóm chứa các trang con, modal, inspector, tabs, detail views và nhiều interaction khác nhau.

# **Miro Application.**

Proposed application coverage

A

Dashboard

B

AI Workspace

C

Projects

D

Task Center

E

Live Workspace

F

Workflow Studio

G

Scheduling

H

Approvals

I

Browser

J

Desktop

K

Research

L

Media Intelligence

M

Creative Studio

N

Library

O

Publishing

P

Knowledge

Q

Skills

R

Activity

S

Capabilities

T

Integrations

U

Runtime

V

Settings

22 nhóm trải nghiệm ứng viên. Sau phản biện có thể gộp hoặc phân tổ lại mà không loại bỏ năng lực sản phẩm.

Tôi đặc biệt muốn giữ các nhóm mà Frontend cũ chưa khai thác đầy đủ như Desktop Automation, Media Intelligence, Skills, Capability Management và Project Context.

Báo cáo nghiên cứu trước đó đã xác định cả 15 nhóm bài toán và 13 tổ hợp năng lực ứng viên. Vì vậy, việc xây dựng giao diện mới chỉ dựa vào những route FE hiện có sẽ không đủ để phục vụ mục tiêu dài hạn của Miro.&#x20;

MIRO-Research-Consolidation-v1.md



## **5. Minh họa bố cục những workspace quan trọng nhất**

Tôi không muốn mọi trang đều có bố cục giống trang Design Hub hiện tại. Antigravity cần sử dụng ngôn ngữ thiết kế đó theo nhiều cách khác nhau.

## **01 — Dashboard**

Expressive: nhiều module cards có illustration, bố cục phong phú, công việc và dự án được đưa lên ngay trang tổng quan.

## **02 — AI Workspace**

Focused: Sidebar thu gọn, lịch sử hội thoại, composer và execution inspector. Không cần header trang quá lớn.

## **03 — Workflow Studio**

Focused: node library, canvas, toolbar và inspector. Có thể ẩn Sidebar chính để tăng diện tích thao tác.

## **04 — Media Studio Editor**

Focused: media bins, video preview, inspector và timeline thực sự dành cho chỉnh sửa. Không biến Editor thành các card dashboard.

Những wireframe này chỉ minh họa bố cục. Antigravity sẽ sử dụng component và illustration thật từ Design System đã xây dựng để đạt chất lượng thị giác cao hơn.

# **6. Những điều tôi muốn ChatGPT B phản biện kỹ nhất**

Thực ra phần khó nhất bây giờ không còn là màu sắc hay font chữ nữa, mà là tổ chức toàn bộ năng lực Miro sao cho người dùng không cảm thấy đang sử dụng hàng chục phần mềm nhỏ ghép lại với nhau.

| Vấn đề                              | Câu hỏi cần chốt                                                                     |
| ----------------------------------- | ------------------------------------------------------------------------------------ |
| AI Workspace và Tasks               | Giao việc và quản lý thực thi được liên kết thế nào?                                 |
| Live Workspace và Browser/Desktop   | Một bên theo dõi công việc, một bên quản lý công cụ; có cần gộp điểm truy cập không? |
| Research và Media Intelligence      | Tìm nguồn và hiểu media nên phối hợp thế nào?                                        |
| Projects và Studio Projects         | Phân biệt dự án tổng thể với dự án chỉnh sửa video                                   |
| Knowledge và Skills                 | Tri thức, kinh nghiệm và năng lực có thể tái sử dụng                                 |
| Library và Artifacts                | Một nguồn tài nguyên chuẩn, nhiều cách truy cập                                      |
| Workflows và Scheduler              | Xây quy trình khác với lên lịch thực thi                                             |
| Capabilities, Integrations, Runtime | Năng lực, kết nối và trạng thái vận hành không phải cùng một thứ                     |
| Sidebar                             | Đủ chức năng nhưng không quá dài và khó sử dụng                                      |

Tôi chưa trực tiếp đọc repository Miro trên HEAD mới nhất, và cũng chưa nhận được kết quả cuối cùng từ hai Claude. Vì vậy, 22 nhóm màn hình, tên menu, route mới và một số trải nghiệm tương lai trong tài liệu vẫn là **đề xuất kiến trúc**, chưa phải danh sách đã chốt hoặc xác nhận Backend hỗ trợ.

Tuy nhiên, tôi đã chủ động bao quát cả những năng lực hiện có lẫn định hướng dài hạn để chúng ta không mắc sai lầm chỉ thiết kế lại những trang đang tồn tại.

**Bạn cứ gửi toàn bộ bản Master Specification v0.1 này cho ChatGPT B trước. Chưa gửi Antigravity triển khai.**

Sau vòng phản biện, chúng ta sẽ chốt Information Architecture, hoàn thiện Screen Specifications và bổ sung những capability có giá trị từ nghiên cứu Claude. Khi đó Antigravity mới có một bản đặc tả đủ căn cứ để dựng toàn bộ ứng dụng Miro, thay vì chỉ xây dựng những trang đẹp nhưng không phản ánh đúng sản phẩm.