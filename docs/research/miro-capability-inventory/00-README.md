# MIRO Full Product Capability Discovery — Final Deliverable Index

- **Baseline (cứng):** repo `C:\Miro`, branch `ui/port-prototype-v2`, HEAD `85bc426780c66887c518fdb241b19b0545dd73a4` (xác minh bằng `git rev-parse HEAD` trong phiên final, 2026-11-30).
- **Nguồn đầu vào:** 12 báo cáo domain `agents/01-core-architecture.md` … `agents/12-frontend-inventory.md` + 2 draft `agents/13-cross-domain-draft.md`, `agents/14-independent-verification-draft.md`.
- **Nguyên tắc:** chỉ source đọc trực tiếp, không sửa code sản phẩm. Mọi tuyên bố quan trọng kèm source evidence (path + symbol + dòng).

## Cách đọc bộ tài liệu

| File | Vai trò | Độc giả chính |
|---|---|---|
| `MIRO-MASTER-CAPABILITY-INVENTORY.md` | **Tài liệu reconciliation chính thức cấp sản phẩm** — 16 nhóm + Library + Conversation + Workflow 02 + 13 tổ hợp tương lai + use case + hiện trạng/giới hạn theo 8 chiều, kèm exact snapshot 4 baselines | Mọi người (đọc khi cần đối chiếu B0/B1/B2/B3) |
| `02-MIRO-CAPABILITY-CATALOG.md` | Catalog hợp nhất, dedup, đếm capability duy nhất | PM / kiến trúc sư |
| `03-MIRO-USER-FACING-FEATURES.md` | Tính năng nhìn từ phía user (BE-first vs mock) | Design / PO |
| `04-MIRO-API-INVENTORY.md` | Đối chiếu routers thực tế trong `main.py` | BE dev |
| `05-MIRO-AI-TOOLS-AND-CAPABILITIES.md` | AI tools: dispatcher thật, agent mồ côi, `use_ai` chết | AI engineer |
| `06-MIRO-WORKFLOW-CAPHABILITIES.md` → `06-MIRO-WORKFLOW-CAPABILITIES.md` | Workflow: không có execution engine ở BE | Mọi người |
| `07-MIRO-CROSS-DOMAIN-INTEGRATION-MATRIX.md` | Ma trận tích hợp cặp domain | Kiến trúc sư |
| `08-MIRO-UNDERUTILIZED-CAPABILITIES.md` | Capability có nhưng chưa khai thác | Tech lead |
| `09-MIRO-REAL-WORLD-USE-CASES.md` | Use case thực tế + phân loại verified/partial/chưa tích hợp/chưa thể | PO / QA |
| `10-MIRO-FUNCTIONAL-STATUS-MATRIX.md` | Ma trận đa chiều IMPLEMENTED/EXPOSED/INTEGRATED/TESTED/RUNTIME/E2E | QA / release |
| `11-MIRO-GAPS-AND-LIMITATIONS.md` | 20 đứt gãy + 8 domain sót + gap security | Mọi người |
| `12-MIRO-SYSTEM-ARCHITECTURE-MAP.md` | Bản đồ kiến trúc hệ thống | BE dev |
| `13-MIRO-INDEPENDENT-VERIFICATION.md` | Phản biện độc lập 12 báo cáo | Reviewer |
| `14-MIRO-SOURCE-COVERAGE.md` | Vùng đã đọc / mới khảo sát / chưa nghiên cứu | Reviewer |
| `capabilities.json` | Machine-readable catalog (id nhất quán với 02) | Tooling |

## Phương pháp đếm & rule dedup

1. **Canonical owner:** mỗi capability chỉ đếm 1 lần tại báo cáo chủ sở hữu (bảng overlap ở `13-MIRO-INDEPENDENT-VERIFICATION.md` §3): task lifecycle → 06, browser gateway/eye/lease/bridge → 03, `miro/agent/` → 02, research 6 ops → 08, media-intel → 09, day-plan → 06, publish pipeline → 07+11, approval gate → 11, desktop → 04, connections → 07, studio → 09, workflow FE mock → 05, FE per-route → 12. Các báo cáo khác chỉ trích dẫn, không đếm lại.
2. **Đơn vị đếm:** 1 capability = 1 hành vi hệ thống có thể gọi/quan sát độc lập (có entry point hoặc file+symbol riêng). UI label không có code tương ứng không được đếm.
3. **Tổng số capability duy nhất: 133 (B0, giữ nguyên) + 33 baseline-gated (15 Library B1/B2 + 18 Conversation/LLM B3) = 166 IDs** (chi tiết ở `02-MIRO-CAPABILITY-CATALOG.md` §K–§L; machine-readable ở `capabilities.json`). 13 tổ hợp tương lai FC-01…13 là designed/researched, không đếm vào "có".

## Phân biệt gate-blocked vs hoạt động thật (đọc kỹ trước khi trích dẫn)

- **Hoạt động thật** = code tồn tại + có caller production + (nếu là WRITE) gate mở được bằng approval hợp lệ trong điều kiện chạy chuẩn (Chrome Profile 20 mở, Bridge trusted, model/key ngoài nếu cần).
- **Gate-blocked (code-ready)** = code adapter + guard tồn tại nhưng WRITE mặc định bị chặn (VD: `write_task_context=None` → `WRITE_DENIED`, `MIRO_ALLOW_UNVERIFIED_ACTOR` unset, generation gate DENY mặc định, `ManagedThreadsPage.submit` raise). Đây là **trạng thái an toàn đúng thiết kế, không phải bug** — nhưng KHÔNG được gọi là "production-posting verified".
- **Ma trận SUPPORTED của báo cáo 07** phải đọc là **code-ready nhưng gate-blocked** (xem `13-MIRO-INDEPENDENT-VERIFICATION.md` V-01/F-01/F-02).
- **Không có ACCEPTED nào** trong toàn bộ discovery (không nghiệm thu). Mức tối đa đạt được: IMPLEMENTED / EXPOSED / INTEGRATED / TESTED (mock). **RUNTIME VERIFIED và E2E live: không** — không subagent nào được chạy server/Chrome/Bridge/LLM live. Ngoại lệ duy nhất có test-run thật: desktop M3/D1D2/watcher **15 passed** (báo cáo 04, tin-có-điều-kiện vì final không re-run).

## Áp dụng phát hiện verification (bắt buộc)

- (a) **Eye TikTok CÓ tồn tại** trong `miro/eye/__init__.py` (6 collectors + `EYE_COVERAGE["tiktok"]`) — tin báo cáo 03, sửa sai sót của 08. Chỉ tên file `miro/eye/tiktok_collector.py` (nhãn FE) là không tồn tại.
- (b) **Path `threads_page.py:63-66` không tồn tại** — ghi UNKNOWN, không trích. Kết luận "Threads worker read-only/reconcile" giữ nguyên qua evidence khác (07/09/11).
- (c) **Ma trận SUPPORTED của 07 = code-ready nhưng gate-blocked**, không phải đã đăng live thành công.
- (d) **Library: store có (`LibraryStore`/`LibraryService`), BE không expose router riêng** (12 `include_router` trong `main.py:150-161`, không có library router). FE `/library` mock + trace thật qua threads-history/studio.
- (e) **`miro/agent/` mồ côi, `use_ai` là cờ chết** — giữ nguyên kết luận 01+02 (grep xác minh final: `use_ai` chỉ ở `tasks/models.py:62` + `studio/handlers.py:316,335,356` nơi `True` ném `PipelineError`).
