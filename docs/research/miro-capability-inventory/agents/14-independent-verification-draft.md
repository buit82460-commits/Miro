# 14 — Independent Verification (Phản biện 12 báo cáo domain)

- Baseline: branch `ui/port-prototype-v2`, HEAD `85bc426780c66887c518fdb241b19b0545dd73a4` — **đã xác minh bằng `git rev-parse HEAD` trong phiên này (khớp).**
- Phương pháp: đọc Executive Summary / Capability Inventory / Test-Runtime Evidence / Coverage của cả 12 báo cáo, so chéo lẫn nhau, và spot-check source trực tiếp cho các tuyên bố rủi ro cao. Không sửa code sản phẩm. Chỉ ghi file này.

## 1. Verdict tổng thể

- **12 báo cáo trung thực về mức độ đọc và phân biệt IMPLEMENTED / EXPOSED / INTEGRATED / TESTED / RUNTIME VERIFIED.** Không phát hiện báo cáo nào ngụy tạo runtime verification live (01, 02, 03, 06 đều ghi rõ "chưa runtime verified"; 04 ghi `pytest 15 passed` có file test tương ứng tồn tại — xem §3).
- **01 phát hiện sai sự thật đáng kể (08 §30 — eye TikTok), 01 mâu thuẫn liên báo cáo cần hòa giải (Library BE: store có vs router không), còn lại chủ yếu là trùng lặp bao phủ và khoảng trống đọc đã tự khai báo.**
- Mức độ tin cậy sau phản biện: **CORE/Browser/Tasks/Security/Desktop/Workflow/Integrations/Frontend: Cao; Research/Data: Cao ngoại trừ 01 điểm sai; Content/Media: Trung bình-Cao (nhiều module, ít dòng trích dẫn chi tiết ở phần đọc).**
- Không có nhầm lẫn "repos/ideas/docs = đã tích hợp" ở cấp độ kết luận: 04, 05, 08, 10 đều gắn nhãn REFERENCE-ONLY / tham khảo rõ ràng. Không có nhầm lẫn plan-vs-implementation nghiêm trọng, trừ nhãn FE scenario (§3, dòng F-02).

## 2. Bảng phát hiện (báo cáo bị phản biện + tuyên bố gốc + vấn đề + bằng chứng của tôi + mức độ)

| # | Báo cáo | Tuyên bố gốc | Vấn đề | Bằng chứng spot-check của tôi | Mức độ |
|---|---------|--------------|--------|-------------------------------|--------|
| V-01 | 08 §30 | "Mắt đọc duy nhất trong Miro: `eye/` chỉ có `threads.py`, `freelance.py` — **không có eye collector TikTok trong Miro**" | **Sai sự thật.** TikTok collectors tồn tại trong `eye/__init__.py`. Điều đúng chỉ là file `miro/eye/tiktok_collector.py` (nhãn FE) không tồn tại. | `apps/backend/src/miro/eye/__init__.py:47` `tiktok_comment_records`, `:88` `tiktok_video_record`, `:115` `tiktok_feed_video_record`, `:153` `tiktok_profile_record`, `:176` `tiktok_search_record`, `:276` `tiktok_actor_record`, `:465-468` `EYE_COVERAGE["tiktok"]` (grep 26 match). Báo cáo 03 §2.9 liệt kê đúng các collector này — 08 mâu thuẫn với 03. | **MAJOR** |
| V-02 | 10 vs 12 | 10: `LibraryStore` SQLite + service đầy đủ (D3–D6 "✅ Có"). 12 §13: "chưa có library production (verified 404)", `/api/library` fail-closed | **Mâu thuẫn liên báo cáo chưa hòa giải**: store/service tồn tại nhưng không expose. Cả hai đều đúng một nửa — thiếu kết luận thống nhất "IMPLEMENTED nhưng NOT EXPOSED". | Spot-check `main.py:150-161`: 11 `include_router` (health/tasks/renders/publisher/threads/platforms/studio/projects/desktop/schedule/research/connections) — **không có library router, không có agent router, không có `/browser` router**. Khớp 03 (không `/browser` route) và 12 (library 404). 10 không hề tuyên bố có router nên không sai, nhưng người đọc dễ hiểu "Có" = dùng được. | **MAJOR** (hòa giải, không phải lỗi bịa) |
| V-03 | 12 §15 + 08 §R-12 | 12: media-intel frames/audio thật "chưa có endpoint để FE gọi"; 08: R-12 AgentReach "đấu dây vào research chưa xác minh" | Hai điểm "chưa rõ wiring" này là **khai báo trung thực**, tôi xác nhận đúng. | Grep `AgentReach\|agent_reach\|exa\|jina` trong `apps/backend/src/miro/research/` = **0 match** — AgentReach không được research router/service gọi (chỉ `NullProvider`/`MediaIntelProvider` tại `main.py:143-146` theo 01/02/08). FE media probe chỉ chạm `/studio/project|media` metadata đúng như 12 mô tả. | MINOR (ghi nhận đã xác minh, không lỗi) |
| V-04 | 02 §A1–A4 + 01 §CORE-09 | "`miro/agent/` chết lâm sàng, không wire production; `use_ai` là cờ chết" | **Xác minh đúng.** Không phát hiện wiring ngược. | Grep `CapabilityRouter\|default_registry` trong `src/miro` chỉ trúng `agent/registry.py`, `agent/__init__.py`, `agent/router.py` (không có caller production; test nằm ngoài `src/` nên không phủ nhận kết luận). Grep `use_ai` trong `src/miro` chỉ trúng `tasks/models.py:62` (khai báo) + `studio/handlers.py:316,335,356` (signature + `if use_ai: raise PipelineError` + echo trong instruction). `include_router` không có agent router. | MINOR (xác nhận, tăng độ tin cậy cho 01+02) |
| V-05 | 03 §2.7/2.12 | "screenshot trong browser = 0 hit; cookie/storage = 0 hit có nghĩa" | **Xác minh đúng hướng** (không có screenshot browser). | Grep `screenshot` toàn `src/miro`: **1 match duy nhất** `desktop/backend.py:33` trong `ALLOWED_COMMANDS` (desktop allowlist, không phải browser capture) — khớp tuyên bố 03 §2.7 và 04 §2 (screenshot allowlisted-chưa-caller). | MINOR (xác nhận) |
| V-06 | 03 §2.14 | Trích `threads_page.py:63-66` `ManagedThreadsPage.submit()` raise "chưa đấu dây" | **Evidence path không tồn tại** — file `miro/threads/page.py` không có. Có thể ý là `miro/browser/threads_page.py` hoặc module khác; cần sửa trích dẫn. | Glob + grep path `miro/threads/page.py` = không tồn tại. (Không bác bỏ kết luận "Threads worker read-only/reconcile" vì 07/09/11 cùng mô tả, nhưng trích dẫn source của 03 tại điểm này vô hiệu.) | **MAJOR** (trích dẫn sai, kết luận có thể vẫn đúng) |
| V-07 | 01 §11 + toàn bộ | Liệt kê tests "tồn tại (chưa chạy — PASS/FAIL không xác minh)" | **Trung thực, không lỗi.** 04 là báo cáo duy nhất dám ghi `pytest 15 passed` kèm ngày. | Glob `apps/backend/tests/test_*.py`: tồn tại `test_desktop_m3/d1d2/watcher`, `test_agent`, `test_no_direct_browser/media`, `test_slice02*`, `test_multimodal_agent`, `test_media_intel_*`, `test_publisher_threads`, `test_registry_persist`… khớp danh mục 01/02/04/09. Tôi **không chạy lại pytest** nên kết quả "15 passed" của 04 ở trạng thái tin-có-điều-kiện. | MINOR |
| V-08 | 04 §9 | Chip UI `miro/desktop/window_lease.py` — file không tồn tại | **Xác minh đúng.** Lỗi thuộc về UI, không phải lỗi của báo cáo 04. | Glob `miro/desktop/*`: chỉ 6 file `act/backend/dispatch/gate/watcher/__init__` — không có `window_lease.py`. | MINOR (xác nhận phát hiện của 04) |
| V-09 | 09 §2.9–2.10 | Dubbing pipeline "engine thật, tone-mẫu fallback khi thiếu engine ngoài" | Cách diễn đạt "fallback tone sine" dễ bị đọc thành capability TTS hoàn chỉnh; 09 có ghi "không nhận là giọng thật" nên **chấp nhận được**, nhưng báo cáo downstream (12 §12) đã hạ đúng thành "render queue local / probe". Không lỗi, chỉ lưu ý khi tổng hợp. | Không spot-check sâu pipeline (ngoài phạm vi); ghi nhận 09 tự khai BLOCKED cho generation/VLM (gate DENY) và điều kiện Demucs/NLLB/SenseVoice thiếu-thì-lỗi-rõ. | MINOR |
| V-10 | 05 §2.x + 12 §7 | Workflow Studio "mock/scenario 100%, không backend" | **Nhất quán giữa 05 và 12, xác minh đúng hướng.** Không ai tuyên bố workflow engine chạy thật. | `main.py` không có workflow router; `miro/workflows/` theo 01/05 chỉ chứa notepad pilot. 12 ghi "F_MISSING tương đương" và "BE chưa có engine" — khớp. | MINOR (xác nhận) |
| F-01 | 07 §4–5 | Bảng ma trận publish: Threads/FB/TikTok/IG/YouTube ✅, Shopee BLOCKED, freelance UNSUPPORTED | Mức SUPPORTED ở đây = **code adapter + guard tồn tại**, không phải "đã đăng live thành công" — 07 có ghi "chưa bấm Post thật" (§15) nên chấp nhận được. Người tổng hợp KHÔNG được nâng thành "production-posting verified". | Đối chiếu 03 §2.13–2.14 (WRITE mặc định disabled, Threads submit raise/chưa đấu dây) và 11 (gate fail-closed): năng lực post bị khóa bởi gate — đúng bản chất "code có, đường mở bị chặn". | MAJOR (nguy cơ hiểu lầm khislide hóa; không phải lỗi bịa) |
| F-02 | 08 toàn báo cáo; 12 §10–11 | FE gán adapterName `miro/research/synthesizer.py`, `miro/eye/tiktok_collector.py`, `miro/research/url_reader.py` | 08 đã flag đúng đây là "scenario text, file không tồn tại". 12 cũng phân loại hybrid/mock rõ. **Không lỗi ở tầng báo cáo**, nhưng là bẫy nhãn FE lớn nhất cho người đọc sau. | Xác nhận 1/3: `eye/__init__.py` chứa TikTok collectors (V-01) nên nhãn `tiktok_collector.py` là sai tên file nhưng đúng năng lực; `synthesizer.py`/`url_reader.py` không được kiểm tra độc lập trong phiên này — giữ nguyên cảnh báo của 08. | MAJOR (rủi ro kế thừa nhãn FE) |

Không phát hiện tuyên bố "RUNTIME VERIFIED live" gian dối nào: 01/02/03/06 tuyên bố IMPLEMENTED/EXPOSED/INTEGRATED và ghi rõ TESTED-chưa-chạy / RUNTIME-chưa; 04 gắn kết quả pytest cụ thể có điều kiện (V-07); 09 viện dẫn `docs/verify/*` làm evidence gián tiếp — chấp nhận nhưng khi tổng hợp phải hạ thành "verify docs, chưa re-run".

## 3. Capability bị đếm trùng (cross-report overlap)

| Năng lực | Các báo cáo cùng đếm | Khuyến nghị canonical owner |
|----------|----------------------|-----------------------------|
| Task lifecycle (submit/idempotent/stop 2-pha/restart/resume/events) | 01 CORE-02/03/05, 02 §A17, 06 toàn bộ, 11 §5/6/10 | **06** là canonical; 01 giữ wiring, 02/11 chỉ giữ phần gate của mình |
| Browser Gateway + eye + lease + bridge | 01 §8, 02 §A6–A7, 03 toàn bộ, 06 §4, 11 §1–3/9/12 | **03** canonical; các báo cáo khác trích dẫn, không đếm lại |
| `miro/agent/` registry/planner/executor (unwired) | 01 CORE-09, 02 §A1–A4 | **02** canonical; 01 giữ 1 dòng "mồ côi" |
| Research 6 ops + Null/MediaIntel provider | 01 CORE-10, 02 §A13, 08 toàn bộ, 10 §D11 | **08** canonical; 10 chỉ giữ "stateless, không persist" |
| Media-intel adapter (analyze/OCR/stems/classify/gates) | 02 §A14, 07 §11, 08 §R-06/08, 09 §2.12, 10 §D9–D10, 11 §4/9 | **09** canonical; 11 chỉ giữ cost-gate, 08 chỉ giữ wiring research |
| Day-plan scheduling + schedule router | 01 CORE-08, 05 §2.4/2.9, 06 §9, 07 §12, 09 §2.15 | **06 §9** canonical (thuộc tasks-jobs); 05/09 ghi "thuộc publisher, không phải workflow engine" |
| Threads publish pipeline + journal + reconcile | 05 §2.11–2.14, 06 §10, 07 §4, 09 §2.14–2.15, 11 §6–7, 12 §6 | **07** (adapter/guard) + **11** (gate/audit) chia đôi; 12 giữ góc FE dry-run |
| Approval/permission revision-gate (RAM-only) | 01 CORE-06, 02 §A18, 06 §8, 11 §2/4 | **11** canonical; mọi nơi khác ghi "RAM-only, mất khi restart" |
| Desktop epoch/gate/pilot | 01 §8, 04 toàn bộ, 11 §10/12 | **04** canonical |
| Connections/accounts/verify | 01 CORE-07, 07 §9, 12 §15 | **07** canonical |
| Studio pipeline/render/translate/TTS | 02 §A12, 07 §11, 09 §2.4–2.11, 12 §12 | **09** canonical; 12 giữ "FE chưa wire POST studio" |
| Workflow Studio FE mock | 05 toàn bộ, 12 §7 | **05** canonical (BE) + 12 (FE route) — không gộp thành capability chạy |
| FE hybrid thật/mock per-route | Mỗi báo cáo có cột FE riêng + 12 tổng | **12** canonical cho mọi tuyên bố FE; các báo cáo domain không tự kết luận FE wiring |

## 4. Chức năng bị bỏ sót (lỗ hổng bao phủ chéo)

1. **Library BE có store nhưng không router** (V-02): không báo cáo nào trả lời dứt khoát "LibraryService có được khởi tạo trong `main.py` không / ai gọi `link_usage/history_for` ngoài threads flow". Cần 1 spot-check `main.py:168-199` + `threads/flow.py:120-169` trước khi đóng inventory.
2. **`awaiting_review` status**: 06 ghi "không có writer" — không báo cáo nào kiểm tra FE `/approvals` hay threads flow có gián tiếp tạo status này không. Treo.
3. **`worker-stopped` BFF route** (12 §3: tồn tại nhưng TasksPage không surface) — không báo cáo BE nào xác nhận route BE tương ứng còn sống hay đã bỏ.
4. **`POST /connections/mock/verify-tab`** (12 §15: bị cấm ở production UI) — 07/11 không đề cập endpoint này còn tồn tại ở BE không (rủi ro test-backdoor).
5. **YouTube token file ngoài repo** (`C:\dubtool\…youtube-accounts.json`, 07 §3/13): không báo cáo nào trả lời Miro độc lập (không mount dubtool) thì resolve_channel fail ra sao — 12 ghi "FE degraded card" nhưng thiếu evidence BE.
6. **TikTok discover "chạy trên JARVIS backend"** (07 §3): không ai xác minh Miro có endpoint discover nội bộ hay phụ thuộc JARVIS runtime — liên quan trực tiếp V-01 (eye TikTok có, nhưng discover service nào?).
7. **`research/history`/`to-project` FE surface** (12 §10: "ít được surface"), **`publish/receipts`, `batches` API** (12 §6: BE có, FE chưa surface): các báo cáo BE không liệt kê 3 endpoint này có tồn tại không.
8. **Capability-map rows (GPT-Researcher/Docling/Firecrawl/Pandas/Mem0/Graphiti/Zoekt)** — 10 đã đối chiếu "chưa implement" đúng, nhưng không báo cáo nào grep xác nhận zero-hit trong `apps/` (mới chỉ grep phạm vi hẹp từng agent).
9. **`windows/miro.py` launcher + `workers/` + `services/youtube`** (01 §12 tự khai chưa đọc): toàn bộ discovery thiếu mảnh "ai boot BE/FE/worker, còn runtime phụ nào sống".

## 5. Đánh giá độ bao phủ trung thực (vùng nào chưa đọc mà đã kết luận)

- **01**: Trung thực — khai rõ chưa đọc `tasks/service.py:1076+`, `research/media_provider+multimodal`, `desktop/*` (trừ gate), workers/services, FE. Kết luận CORE ở mức IMPLEMENTED/EXPOSED có trích dòng — chấp nhận.
- **02**: Tốt — grep toàn backend cho caller/provider/subagent, đọc cả FE AI surfaces; phân loại NOT IMPLEMENTED/NOT INTEGRATED rõ. Điểm trừ nhỏ: khẳng định đảo ("không caller production") dựa trên grep mà không liệt kê lệnh grep đầy đủ để tái kiểm.
- **03**: Tốt — 24 capability có/không với source từng dòng; cột RUNTIME VERIFIED toàn "KHÔNG" trung thực. Điểm trừ: trích dẫn sai 1 path (V-06) và vài "PARTIAL (cần kiểm tra riêng)" chưa đóng.
- **04**: Tốt nhất về test evidence (pytest 15 passed + file cụ thể). Ranh giới IMPLEMENTED/ALLOWLISTED-CHƯA-CALLER/REFERENCE-ONLY là mẫu cho các báo cáo khác.
- **05**: Tốt — vạch rõ FE workflow là demo local (trích cả comment code `[demo]`/toast), repos/workflow là reference-only có bằng chứng không-import.
- **06**: Tốt — state machine + retry/stop/recover có dòng chính xác; tự khai chưa đọc sâu studio-pipeline/browser-internals/publisher-phase-B.
- **07**: Khá — đọc 15 adapter + registry/store/publisher/connections; tự khai chưa đọc `eye/*` chi tiết, media_intel, browser runtime đầy đủ, tests. Ma trận SUPPORTED cần chú thích "code-ready, gate-blocked" (F-01).
- **08**: Khá nhưng **dính 01 lỗi MAJOR (V-01)** — bác bỏ eye TikTok trong khi code có. Các mục REF/MODEL gắn nhãn đúng. Coverage report trung thực về wiring chưa rõ (R-12).
- **09**: Trung bình-Khách — 15 mục đúng hướng, BLOCKED/DENY ghi rõ; nhưng trích dẫn dòng thưa (nhiều mục chỉ 1–3 ref) và phụ thuộc `docs/verify/*` thay vì test rerun. Dubtool-port table tốt.
- **10**: Tốt — phân biệt code vs capability-map quy hoạch; tự khai phạm vi chưa đọc. Mâu thuẫn Library với 12 là thiếu hòa giải, không phải thiếu đọc.
- **11**: Tốt — gate nào cũng trỏ code; Coverage Report liệt kê cả "chưa đọc" (`harness-allowlist`, runtime internals, adapters, tests gateway). Không xung đột docs-vs-code ở điểm đã đọc.
- **12**: Trung thực nhất về giới hạn — phân biệt production/mock theo wiring `/api/*`, liệt kê cả "mới lướt" từng route. Đây là báo cáo duy nhất bao phủ Knowledge/Skills/System routes mà không BE nào nhận (đúng: mock 100%).

## 6. Khuyến nghị trước khi đóng inventory tổng

1. Sửa 08 §30: eye TikTok **có** trong `eye/__init__.py` (liệt kê 6 collector + dòng), chỉ file `tiktok_collector.py` là không tồn tại.
2. Sửa 03 §2.14: thay path `threads_page.py` bằng module đúng hoặc bỏ trích dẫn.
3. Hòa giải Library: 10 + 12 thống nhất một dòng — "LibraryStore/Service IMPLEMENTED, **không có router BE** (11 router hiện tại không gồm library), FE `/library` mock + trace thật qua threads-history/studio".
4. Mọi bảng tổng hợp: hạ ma trận SUPPORTED của 07 thành "code-ready (gate-blocked)"; không dùng UI labels FE làm evidence (F-02); giữ nguyên tắc "verify docs ≠ re-run" cho 04/09.
5. Lấp 3 gap rẻ nhất: (a) grep zero-hit capability-map rows trong `apps/`; (b) xác nhận `mock/verify-tab` + `worker-stopped` còn sống không; (c) đọc `main.py:168-199` + `threads/flow.py:120-169` để đóng Library wiring.
