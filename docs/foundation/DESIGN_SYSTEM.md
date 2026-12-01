# MIRO DESIGN SYSTEM & VISUAL FOUNDATION — AGENT SPECIFICATION (`DESIGN_SYSTEM.md`)

**Phiên bản:** `v1.0-phase01` (Tactile Intelligent Workspace)  
**Trạng thái:** `PROPOSED / IMPLEMENTED IN VISUAL LAB` — Chờ Product & Design Owner phê duyệt cuối cùng  
**Đối tượng áp dụng:** Mọi Coding Agent, UI/UX Agent, Subagent khi xây dựng hoặc nâng cấp giao diện Frontend của dự án **Miro** (`apps/web`).

---

## 0. NGUỒN SỰ THẬT DUY NHẤT (SINGLE SOURCE OF TRUTH)

Mọi Agent **BẮT BUỘC** đọc tài liệu này và kiểm tra code thực tế trong `apps/web/src/features/design-system/` trước khi tạo hoặc sửa bất kỳ màn hình/component nào của Miro.

| Trách nhiệm | Đường dẫn Source Chuẩn (Single Source of Truth) | Quy tắc bắt buộc |
|---|---|---|
| **Tài liệu Quy ước cho Agent** | `docs/foundation/DESIGN_SYSTEM.md` (hoặc `DESIGN_SYSTEM.md` gốc) | Đọc trước khi code UI; không tự ý bịa style ngoài quy ước. |
| **Runtime Tokens & Ramps** | `apps/web/src/features/design-system/tokens/design-tokens.ts` | Không hard-code mã HEX lẻ tẻ trong component. Dùng biến CSS hoặc ramp roles. |
| **Tactile Surfaces & Textures CSS** | `apps/web/src/features/design-system/styles/tactile-ds.css` | Một vũ trụ CSS duy nhất cho ngôn ngữ Tactile. Không tạo file CSS cạnh tranh. |
| **Runtime Lab Context** | `apps/web/src/features/design-system/tokens/LabTokenContext.tsx` | Quản lý biến thể (`tactile` / `editorial` / `refined`), mức biểu đạt và font. |
| **Common Components** | `apps/web/src/features/design-system/components/TactileCommonComponents.tsx` | Tái sử dụng 100% `TactileButton`, `TactileModal`, `TactileInput`, `TactileSemanticBadge`... |
| **Miro Domain Components** | `apps/web/src/features/design-system/components/MiroDomainComponents.tsx` | Dùng cho Plan-Act Card, Write Approval Gate, REA-MẮT Evidence, Live Takeover. |
| **SVG Illustrations & Icons** | `apps/web/src/features/design-system/assets/MiroIllustrations.tsx` | Dùng SVG đa lớp cho Module Card & Sidebar Badge. Dùng `lucide-react` cho Action Icons. |
| **Interactive Hub & Visual Lab** | `http://localhost:3199/design-system` (`apps/web/src/app/design-system/page.tsx`) | Môi trường trực quan để kiểm tra mọi component và 4 màn hình mẫu (A/B/C/D). |

---

## 1. ĐỊNH HƯỚNG THẨM MỸ CỐT LÕI (VISUAL ART DIRECTION)

### 1.1. Ngôn ngữ thiết kế: **Tactile Intelligent Workspace**
* **Nguồn tham chiếu thị giác (Visual Language):** Chuyển hóa từ **AIO English** (bề mặt giấy ấm, khay cát xếp lớp, thẻ module đa sắc có băng dính washi, họa tiết chấm bi / giấy kẻ ô vuông, nút pill có gờ nổi vật lý, minh họa đồ vật đa lớp).
* **Nguồn tham chiếu kỹ thuật & quản trị (Engineering Rigor):** Học phương pháp chuẩn hóa của **DHTN V3** (giải phẫu component, phân biệt hình thái Badge vs Metadata Chip, bố cục trang danh sách 2 dòng, tìm kiếm nâng cao mở rộng tại chỗ `data-has-value`, modal cuộn thân cố định đầu/cuối, toast 4 loại kết quả thao tác, bảng ánh xạ Action-to-Icon).
* **NGUYÊN TẮC VÀNG:** **AIO English quyết định ngôn ngữ thị giác; DHTN V3 quyết định kỷ luật chuẩn hóa.** Tuyệt đối không pha trộn thẩm mỹ hành chính của DHTN V3 và không sao chép nội dung giáo dục tiếng Anh của AIO English sang Miro.

### 1.2. 12 Nguyên lý Visual DNA (Phải phối hợp đồng bộ)
1. **Paper-like Canvas:** Nền trang là giấy ấm (`#F1ECE0`), tuyệt đối không dùng nền trắng lạnh (`#FFFFFF` + `#F8FAFC`) hay nền đen neon.
2. **Tactile Surfaces:** Mọi thẻ chính và nút hành động đều có **viền mảnh rõ (`1.5px`) + gờ đáy vật lý (`bottom lip 2px–3px`)** tạo độ dày như thẻ giấy thật.
3. **Module Color Identity:** 6 dải màu pastel ấm, mỗi dải có đủ **8 vai trò token** đồng bộ từ Sidebar active pill → Page Header Banner → Module Card.
4. **Layered Composition:** Cấu trúc xếp lớp 3 tầng: `Page Paper (#F1ECE0)` → `Section Tray (#E4D8C1)` → `Cream/Clean Cards (#FAF5EC / #FEFDFA)`.
5. **Bold Expressive Typography:** Tiêu đề trang và tiêu đề khay dùng font weight `800 (Extrabold)`, kết thúc bằng **dấu chấm `.`** đặc trưng (ví dụ: *"Kế hoạch hôm nay."*, *"Bàn làm việc AI."*).
6. **Custom Layered Illustrations:** Minh họa đồ vật/văn phòng phẩm phẳng đa lớp, xoay nghiêng nhẹ (`-5deg` đến `14deg`), có bóng tiếp xúc dưới đáy.
7. **Scrapbook Details:** Băng dính `Washi Tape` dán ở mép trên thẻ Module (ở chế độ Expressive), vé timecode đục lỗ, ruy-băng đánh dấu sách.
8. **Soft Physical Depth:** Khi hover thẻ/nút nhấc nhẹ lên (`translateY(-1px)` đến `-1.5px` + tăng gờ đáy), khi active lún xuống (`translateY(1px)` + giảm gờ đáy). Không làm nhảy layout xung quanh.
9. **Warm Neutral Information:** Chữ chính màu mực than ấm (`#1D1C27`), chữ phụ màu nâu đá (`#4E4A40`), metadata màu nâu cát trầm (`#7C7465`).
10. **Tactile Controls:** Nút chính dạng Pill (`rounded-full`) nền trắng kem viền nâu đồng (`ds-btn-tactile`), nền mực than (`ds-btn-ink`) hoặc nền nâu đồng đặc (`ds-btn-bronze`).
11. **Purposeful Visual Rhythm:** Phân bổ mật độ hợp lý giữa thẻ chỉ số lớn, danh sách tác vụ và cột lộ trình/chi tiết.
12. **Controlled Playfulness:** Ấm áp, sáng tạo nhưng giữ sự chuẩn xác tuyệt đối cho các tác vụ kỹ thuật phức tạp.

### 1.3. Những hướng thị giác BỊ CẤM TUYỆT ĐỐI (Forbidden Visual Directions)
* ❌ **Cấm** tạo Generic SaaS Dashboard hoặc Admin Template trắng-xám thông thường rồi chỉ đổi màu thẻ.
* ❌ **Cấm** giao diện Dark Neon AI, Cyberpunk, Futuristic HUD, hoặc lạm dụng Glassmorphism / Gradient lòe loẹt.
* ❌ **Cấm** dùng Emoji (`🚀`, `📁`, `✨`) hoặc phóng to icon `lucide-react` để thay thế cho Module Illustration.
* ❌ **Cấm** dùng Three.js / WebGL / hiệu ứng 3D trang trí làm sai lệch tỉ lệ dữ liệu hoặc gây nặng trang.
* ❌ **Cấm** làm đẹp trạng thái thực thi (ví dụ: biến `PARTIAL`, `BLOCKED`, `FAILED`, `UNKNOWN` thành màu xanh hoàn tất).

---

## 2. BA MỨC ĐỘ BIỂU ĐẠT & BA BIẾN THỂ THỊ GIÁC

### 2.1. Ba Mức độ Biểu đạt (Three Levels of Visual Expression)
Cùng sử dụng một hệ thống Design Tokens và Components, nhưng điều chỉnh mật độ trang trí theo ngữ cảnh màn hình:

| Mức độ | Màn hình áp dụng | Quy tắc hiển thị |
|---|---|---|
| **1. EXPRESSIVE** | Dashboard, Welcome, Khám phá Module, Onboarding | Dùng thẻ Module minh họa SVG lớn (`215px` min-height), bật băng dính `Washi Tape`, nền chấm bi (`.ds-texture-dots`), khay giấy cát lớn. |
| **2. BALANCED** | AI Workspace, Quản lý Tác vụ, Kết quả Nghiên cứu, Kho Tài nguyên, Xuất bản, Cài đặt | Dùng `TactilePageHeader` có họa tiết ngôi sao 4 cánh chìm bên phải; giữ gờ nổi tactile trên thẻ và nút; ưu tiên diện tích cho bảng dữ liệu, bộ lọc và hội thoại. |
| **3. FOCUSED** | Workflow Canvas, Media Studio Timeline, Live Browser Takeover, Desktop Control, Logs & Trace | Tắt hoàn toàn `Washi Tape` và minh họa lớn; thu gọn thanh công cụ; sử dụng nền giấy kẻ ô vuông kỹ thuật (`.ds-texture-graph`) cho Canvas; dùng khối mực than `#1D1C27` chữ kem `#F1ECE0` cho vùng Terminal/Trace Log. |

### 2.2. Ba Biến thể Tinh chỉnh (Composed Art Variants)
Được điều khiển qua thuộc tính `data-art-variant` trên `.miro-ds-root`:
* **Variant A — `tactile` (Mặc định chuẩn AIO English):** Gờ đáy `--ds-lip-depth: 3px`, bo góc thẻ `18px`, độ đậm vân giấy `0.38–0.42`, bật `Washi Tape`.
* **Variant B — `editorial`:** Gờ đáy `2px`, bo góc `14px`, vân giấy `0.22`, nhấn mạnh độ tương phản chữ và đường kẻ phân mục.
* **Variant C — `refined`:** Gờ đáy `1.5px`, bo góc `12px`, vân giấy `0.14`, tắt `Washi Tape`, tối ưu cho làm việc kỹ thuật mật độ cao suốt nhiều giờ (vẫn giữ màu giấy ấm, không biến thành SaaS trắng lạnh).

---

## 3. HỆ THỐNG DESIGN TOKENS CHUẨN

### 3.1. Foundation Neutral & Surface Tokens (Giấy ấm & Mực than)
| Biến CSS | Giá trị mặc định | Vai trò sử dụng |
|---|---|---|
| `--ds-paper-canvas` | `#F1ECE0` | Nền trang tổng thể (Page Paper). |
| `--ds-paper-sidebar` | `#F2EDE1` | Nền khay Sidebar bên trái (bo góc `24px`, có gờ đáy). |
| `--ds-paper-inset` | `#E8DFCE` | Bề mặt lõm nhẹ (rãnh chứa Segmented Tabs, khung phụ). |
| `--ds-paper-tray` | `#E4D8C1` | Khay gom nhóm nội dung lớn (`.ds-section-tray` như *"Kế hoạch hôm nay."*). |
| `--ds-surface-cream` | `#FAF5EC` | Thẻ phụ, hàng danh sách bên trong khay, nền bảng phụ. |
| `--ds-surface-clean` | `#FEFDFA` | Thẻ chính (`.ds-tactile-card`), ô nhập liệu (`TactileInput`), bảng dữ liệu chính. |
| `--ds-ink-primary` | `#1D1C27` | Mực chính cho tiêu đề, số liệu lớn và nút `primary-ink`. |
| `--ds-ink-secondary` | `#4E4A40` | Chữ nội dung mô tả, nhãn phụ. |
| `--ds-ink-muted` | `#7C7465` | Metadata, thời gian, chú thích (`hint`). |
| `--ds-bronze-base` | `#8B713E` | Viền nhấn đặc trưng của AIO English, gờ đáy nút `tactile-pill`, thanh tiến độ. |
| `--ds-bronze-dark` | `#6E582C` | Nền nút `warm-bronze` (*"Tiếp theo"*, *"Chương 1"*), badge đếm đang active. |
| `--ds-border-hairline` | `#DED6C6` | Đường kẻ chia hàng trong bảng hoặc phân cách trong thẻ. |
| `--ds-border-standard` | `#CFC4B0` | Viền `1.5px` tiêu chuẩn của Card, Input và Modal. |

### 3.2. Module Color Identity Ramps (6 Dải màu × 8 Vai trò)
**QUY TẮC:** Không bao giờ chỉ dùng 1 mã HEX cho một module. Mỗi module trong `MODULE_COLOR_RAMPS` có đủ **8 vai trò**:
1. `subtle`: Nền cực nhạt cho vùng thông tin phụ.
2. `surface`: Nền chính của `TactileModuleCard` và `TactilePageHeader`.
3. `selected`: Nền của mục Sidebar đang được chọn (Active navigation pill).
4. `accent`: Màu nhấn viền khi thẻ đang active hoặc icon chính.
5. `border`: Màu viền `1.5px` của thẻ module và màu dải băng dính `Washi Tape`.
6. `lip`: Màu gờ đáy vật lý (`0 var(--ds-lip-depth) 0 <lip>`) dưới thẻ module và nút Sidebar active.
7. `ink`: Màu chữ phụ trên nền màu module (đảm bảo độ tương phản đọc rõ WCAG AA).
8. `motif`: Màu của họa tiết ngôi sao 4 cánh chìm bên phải Header Banner.

| Mã Module (`ModuleColorId`) | Tên dải màu | Surface | Border / Washi | Physical Lip | Ink | Ứng viên nhóm năng lực Miro (Proposed) |
|---|---|---|---|---|---|---|
| `blue` | **Powder Blue** | `#CCDFED` | `#82B1D8` | `#699BC6` | `#1B3F60` | Browser Automation · REA-MẮT · Desktop Control |
| `lavender` | **Lavender** | `#DDD2ED` | `#9E85D1` | `#8568C0` | `#2E1D52` | AI Workspace · Reasoning · Experience Memory |
| `apricot` | **Apricot** | `#F4D7C3` | `#DF9B6C` | `#C8804F` | `#5A2B0E` | Workflows · Task Orchestration · Schedules |
| `sand` | **Warm Sand** | `#E8DBBE` | `#C2AA78` | `#AA8F5A` | `#473614` | Internet Research · Evidence Corpus · Resource Library |
| `mint` | **Soft Mint** | `#CBE3D3` | `#7AB893` | `#5D9E77` | `#164228` | Capability Readiness · Runtime Health · System Governance |
| `pink` | **Dusty Pink** | `#F1D1DB` | `#D686A1` | `#BF6B88` | `#571A30` | Media Studio · Video Intelligence · Safe Publishing |

### 3.3. Semantic Tokens (Độc lập hoàn toàn với màu Module)
Dùng cho `TactileSemanticBadge` để phản ánh đúng hợp đồng trạng thái Backend của Miro:

| Tone (`SemanticBadgeTone`) | Nền (`bg`) | Chữ & Chấm (`fg`) | Viền (`border`) | Ngữ nghĩa hợp đồng Miro (Domain Contract) |
|---|---|---|---|---|
| `success` | `#E3F3E8` | `#185C37` | `#8EC9A3` | **ĐẠT / Đã xác minh:** Chỉ dùng khi có Evidence / Receipt đọc lại thật (`rea-eye`). |
| `info` | `#E4EFFA` | `#1E4E79` | `#90B8DF` | **Đang thực thi:** Tác vụ đang chạy trong lease hợp lệ. |
| `warning` | `#FCF0D8` | `#7A4B0A` | `#E2B86B` | **Cảnh báo / PARTIAL:** Đạt một phần (VD: 2/5 video có hình, 3 audio-only). |
| `error` | `#FCE6E6` | `#8A1C1C` | `#E09494` | **Thất bại / Lỗi:** `FAILED_BEFORE_POST`, `TAB_UNKNOWN`, lỗi validate. |
| `approval` | `#F7ECD5` | `#6B4D12` | `#D4B26A` | **Chờ phê duyệt:** Dừng tại cổng Write Gate chờ user duyệt fingerprint + revision. |
| `blocked` | `#F3E5E8` | `#6E2334` | `#CFA0AC` | **Bị chặn (BLOCKED):** `BYPASS_DENIED`, thiếu model STT, VLM denied theo policy. |
| `unknown` | `#EFECE6` | `#5C5549` | `#B8AFA0` | **Chưa xác minh (UNKNOWN):** Mất kết nối sau submit — chờ reconcile, cấm tự replay. |
| `neutral` | `#EAE4D7` | `#4A453B` | `#C7BDA9` | **Xếp hàng / Nháp:** `queued`, `stopped`, hoặc chế độ `dry-run`. |

---

## 4. TYPOGRAPHY & TIẾNG VIỆT

1. **Font chữ khuyến nghị (Đã nạp qua Google Fonts và kiểm thử dấu tiếng Việt):**
   * **Ứng viên số 1 (Mặc định):** `Be Vietnam Pro` — Thiết kế gốc tối ưu cho dấu thanh tiếng Việt ở cả weight `700` và `800`, độ mở chữ và nét đậm ấm cực kỳ gần với AIO English.
   * **Ứng viên kết hợp Display / Metric:** `Plus Jakarta Sans` hoặc `Lexend`.
   * **Font kỹ thuật / Mã băm / Timecode / Trace Log:** `JetBrains Mono` (`--ds-font-mono`) kèm `font-variant-numeric: tabular-nums`.
2. **Thang chữ chuẩn (Typography Scale):**
   * **Display Metric:** `38px–42px`, `font-weight: 800`, `line-height: 1.05` (dùng cho con số lớn như `78%`, `2.959 từ`, `458/460`).
   * **Page Heading (`h1`):** `23px–28px`, `font-weight: 800`, `letter-spacing: -0.025em`, **luôn có dấu chấm `.` ở cuối tiêu đề chính**.
   * **Section Tray Heading (`h2`/`h3`):** `20px–22px`, `font-weight: 800` (VD: *"Kế hoạch hôm nay."*, *"Lộ trình."*).
   * **Card Heading:** `16px–18px`, `font-weight: 800`.
   * **Body Primary:** `14px–15px`, `font-weight: 400 / 500`, `line-height: 1.55`.
   * **Control / Button / Tab Label:** `13px–13.5px`, `font-weight: 700`.
   * **Metadata / Badge / Chip:** `10.5px–12px`, `font-weight: 700 / 800`.

---

## 5. QUY CHUẨN CHẤT LIỆU, TEXTURE & MINH HỌA SVG

### 5.1. 6 Loại Texture trong Texture Registry (Dùng có kiểm soát)
1. `.ds-texture-graph` (Giấy kẻ ô vuông `20px × 20px`): Dùng cho nền khay Lộ trình, Workflow Canvas và khung Live Takeover.
2. `.ds-texture-dots` (Ma trận chấm bi `12px × 12px`): Chỉ dùng trên mặt thẻ `TactileModuleCard`.
3. `.ds-texture-grain` (Vân hạt giấy mịn): Phủ nhẹ trên nền trang `.miro-ds-root`.
4. `.ds-texture-hatch` (Vân sọc chéo `-45deg`): Dùng cho vùng Sandbox cách ly hoặc cảnh báo Blocked.
5. `.ds-washi-tape` (Băng dính giấy sọc mờ `58px × 11px`): Dán chính giữa mép trên của `TactileModuleCard` hoặc góc phải `ds-section-tray`. Tự động ẩn khi ở chế độ `Focused` hoặc `Variant C (Refined)`.
6. **Header Sparkle Motif:** Họa tiết 2 ngôi sao 4 cánh SVG chìm bên phải `TactilePageHeader` với màu `ramp.roles.motif` và `opacity: 0.45`.
* **LUẬT CỨNG:** Texture không bao giờ được đè làm mờ chữ, số liệu, ô nhập liệu hoặc log kỹ thuật.

### 5.2. Phân biệt 4 Loại Tài sản Hình ảnh (4 Asset Types)
1. **Module Illustration (`MiroModuleIllustration`):** SVG phẳng đa lớp kích thước `112×88` đến `128×96`, dùng ở phần dưới của `TactileModuleCard`.
2. **Module Icon Badge (`MiroSidebarModuleBadge`):** Khung bo vuông `28×28px` (`rounded-[8px]`) có viền màu module, dùng cho từng mục trên Sidebar và đầu dòng tác vụ.
3. **Context Illustration:** Minh họa trạng thái rỗng (Empty State) hoặc карточки hướng dẫn.
4. **Action Icon (`lucide-react`):** Icon nét đơn `16px` (`size-4`) hoặc `20px` (`size-5`) đi kèm nút bấm, ô tìm kiếm và cột Thao tác bảng.

---

## 6. QUY CHUẨN SỬ DỤNG COMPONENT & PATTERN (KỶ LUẬT DHTN V3 + THẨM MỸ AIO)

### 6.1. Buttons (`TactileButton`)
* **`variant="tactile-pill"` (Mặc định):** Nền trắng kem `#FEFDFA` + viền nâu đồng `1.5px solid #8B713E` + gờ đáy `0 2.5px 0 #8B713E`. Dùng cho các nút hành động chính/phụ mang đậm chất AIO English (như *"+ Tạo tác vụ"*, *"✦ Khởi tạo kế hoạch"*).
* **`variant="primary-ink"`:** Nền mực than `#1D1C27` chữ trắng + gờ đáy `#0B0A10`. Dùng cho CTA trọng tâm hoặc tab pill đang chọn trong Modal.
* **`variant="warm-bronze"`:** Nền nâu đồng đậm `#6E582C` chữ trắng + gờ đáy `#584621`. Dùng cho bước *"Tiếp theo"*, *"Phê duyệt thực thi"*.
* **`variant="module-tint"`:** Nền và gờ đáy ăn theo màu Module hiện tại.
* **`variant="destructive"`:** Nền đỏ phấn `#FCE6E6`, chữ đỏ đậm `#8A1C1C`, viền và gờ đáy đỏ. Chỉ dùng cho Xóa / Thu hồi quyền.
* **`variant="ghost"`:** Không viền, không gờ đáy, hover lên nền giấy cát nhạt. Dùng cho nút *"Hủy"*, *"Đóng"*.
* **Loading Spinner chuẩn:** Luôn dùng icon `Loader2` với class `animate-spin` từ `lucide-react` (cấm dùng `Loader2Icon`, `LoaderCircle` hoặc tự chế vòng xoay CSS border).

### 6.2. Phân biệt Badge Trạng thái vs Chip Metadata
* **`TactileSemanticBadge` (Trạng thái nghiệp vụ):** Hình viên thuốc tròn `rounded-full`, có viền `1px`, có chấm tròn màu phía trước chữ. Chỉ dùng cho cột Trạng thái hoặc cổng duyệt.
* **`TactileMetaChip` (Thông tin đếm / Tiến độ / Provenance):** Hình chữ nhật bo góc nhỏ `rounded-[6px]`, **không viền**, font `tabular-nums`, dùng 2 tông cố định (nền cát nhạt `#EDE3CE` khi chưa đủ/trung tính, nền nâu đồng đậm `#6E582C` chữ trắng khi nhấn/đã đủ như `19/19 shots`, `rea-eye · verified`). Không ăn theo màu semantic để tránh xung đột màu trên cùng 1 hàng bảng.

### 6.3. Bố cục Trang Danh sách 2 Dòng & Tìm kiếm Nâng cao Tại chỗ
1. **Dòng 1:** Tiêu đề trang (có dấu chấm `.`) bên trái + Ô tìm kiếm nhanh (`TactileInput` có `clearable`) bên phải.
2. **Dòng 2:** Thanh lọc trạng thái dạng **Segmented Pill kèm badge đếm** bên trái + Cụm nút hành động & nút **"Tìm kiếm nâng cao"** (icon `SlidersHorizontal`) ngoài cùng bên phải.
3. **Panel Tìm kiếm nâng cao (`Advanced Search`):**
   * Mở rộng **ngay tại chỗ (inline)** bên dưới dòng 2, **CẤM mở bằng popup/modal**.
   * Các ô lọc đang có giá trị (`data-has-value="true"`) tự động được tô nền kem ấm (`#EFE5D0`) và viền nâu đồng (`#8B713E`) để người dùng nhận biết ngay bộ lọc nào đang bật.
   * Trường lọc thời gian dùng **1 trường khoảng "Từ ngày — Đến ngày"** gồm 2 ô đặt cạnh nhau (`grid-cols-2 gap-2`), không tách thành 2 trường rời.

### 6.4. Bảng Dữ liệu (`Data Table`) & Phân trang
* Header bảng dùng nền giấy cát trung tính `bg-[#EAE1CE]` + chữ đậm `font-extrabold text-[#1D1C27]` + viền dưới `border-[#CFC4B0]`.
* Cột **STT** căn giữa, tính liên tục qua các trang theo công thức: `STT = (currentPage - 1) * pageSize + rowIndex + 1` (không nhảy lại từ 1 khi sang trang 2).
* Cột **Thao tác** nằm cuối bảng, căn phải, dùng bộ icon `lucide-react` chuẩn:
  * Xem chi tiết: `Eye` (màu nâu đồng `#6E582C`)
  * Sửa: `Pencil` (`#6E582C`)
  * Lịch sử / Đối soát: `History` (`#6E582C`)
  * Chuyển / Chia sẻ: `Share2` (`#6E582C`)
  * Tải xuống: `Download` (`#6E582C`)
  * Hủy / Từ chối: `XCircle` (màu lỗi `#8A1C1C`)
  * Xóa: `Trash2` (màu lỗi `#8A1C1C`)

### 6.5. Hộp thoại Modal / Dialog (`TactileModal`)
* Lấy cảm hứng trực tiếp từ Modal *"Tạo từ vựng"* của AIO English kết hợp quy tắc cuộn của DHTN V3 §13:
  * Khung modal bo góc `24px`, nền giấy kem `#F3EDE0`, viền `#C9BBA0`, đổ bóng `var(--ds-shadow-modal)`.
  * **Quy tắc 1 thanh cuộn bắt buộc:** Đặt `max-h-[85vh] flex flex-col` trên khung modal; Header và Footer đặt `shrink-0`; phần thân (Body) đặt `flex-1 min-h-0 overflow-y-auto`. Tuyệt đối không đặt `max-h-[80vh]` lên riêng phần body làm tổng chiều cao vượt màn hình `1366×768`.
  * Đóng bằng nút `[×]` bo vuông mềm ở góc phải Header hoặc phím `Escape`. Click ra ngoài lớp nền mờ **không tự động đóng** đối với modal nhập form để tránh mất dữ liệu của người dùng.
  * Với hộp thoại xác nhận (Confirm Dialog): Phần thân chỉ trình bày thông điệp rõ ràng (kèm ô nhập lý do nếu cần), không chèn hình tròn icon trang trí thừa bên trong body; icon đặt ở nút hành động dưới Footer.

### 6.6. Bộ tải tệp 2 Trục (`TactileDropzone`) & Phản hồi (`TactileToastCard`)
* **File Uploader:** Ghép tự do giữa trục Upload (Nút bấm `A` hoặc Vùng kéo-thả `B` có wire `onDragOver`/`onDrop` thật và reset `e.target.value`) và trục Hiển thị (Danh sách chip có badge đuôi file 4 ký tự viết hoa `C` hoặc Bảng file `D`). Mọi lỗi dung lượng/định dạng hiển thị inline ngay dưới vùng upload, cấm dùng `window.alert()`.
* **Toast Kết quả Thao tác (`TactileToastCard`):**
  * Chỉ dùng 4 loại: `success` (`CircleCheck`), `info` (`Info`), `warning` (`CircleAlert`), `error` (`CircleX`).
  * Khung thẻ giấy sáng `#FEFDFA` có vệt màu gradient nhạt (`12%`) bên trái + icon tròn + 2 dòng (Tiêu đề đậm + Chi tiết phụ) + nút đóng `[×]` duy nhất (không nhét nút hành động vào trong toast).

---

## 7. QUY TẮC KIẾN TRÚC MÃ NGUỒN & CÁCH LY DÀNH CHO AGENT

1. **Không nhân bản Component:** Khi xây dựng trang mới trong Phase 02 hoặc tích hợp vào Production, phải import trực tiếp từ `@/features/design-system/components/TactileCommonComponents` và `MiroDomainComponents` (hoặc nâng cấp `miro-ui/primitives.tsx` trỏ về cùng một implementation). Cấm tạo hai bộ `Button`, hai bộ `Modal` hay hai hệ thống token song song.
2. **Tách biệt Presentation và Nghiệp vụ:** Các component trong Design System chỉ nhận dữ liệu qua props. Không gọi trực tiếp API mutation hay nhét fixture cứng vào bên trong reusable UI primitives.
3. **Tuân thủ Luật cứng Miro (`AGENTS.md`):**
   * Giao diện hiển thị trạng thái trình duyệt phải lấy từ **Browser Gateway / REA-MẮT** (`rea-eye`), không tự giả lập trạng thái đã đăng bài khi chưa có receipt.
   * Mọi thao tác Ghi (Post bài, gọi VLM/remake tốn phí) trên UI đều phải đi qua cổng `MiroApprovalGateCard` (hiển thị rõ Actor, Profile/Tab Lease, Revision/Fingerprint).
   * Trạng thái `UNKNOWN` sau khi gửi lệnh phải hiển thị rõ yêu cầu **Đối soát (Reconcile)**, cấm làm nút "Đăng lại ngay" kích hoạt replay mù quáng.
