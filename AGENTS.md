# Quy ước làm việc trong Miro

## Quyền thực thi theo task

- Bắt buộc xác định quyền từ yêu cầu hiện tại và các xác nhận còn hiệu lực của cùng task.
- Nếu người dùng nói "cho phép làm full quy trình từ A -> Z không cần hỏi", "tự làm toàn bộ",
  hoặc câu tương đương rõ nghĩa: thực hiện liên tục khảo sát → sửa → kiểm thử → cập nhật
  tài liệu → bàn giao trong phạm vi task; không hỏi lại các bước đã được cho phép.
- Nếu không có ủy quyền tương đương: được đọc và khảo sát để chuẩn bị phương án cụ thể,
  nhưng bắt buộc hỏi và chờ xác nhận trước khi sửa file, chạy lệnh thực thi/kiểm thử,
  cài đặt, khởi động/dừng dịch vụ hoặc thao tác bên ngoài. Sau xác nhận, làm đúng phạm
  vi đã duyệt; không hỏi lại từng lệnh thuộc phạm vi đó. Lệnh chỉ đọc phục vụ khảo sát
  không cần hỏi. Yêu cầu chỉ giải thích/đọc/review được trả lời trực tiếp.
- Quyền A–Z chỉ áp dụng cùng task, không là quyền vĩnh viễn cho task mới; không tự
  replay publication UNKNOWN. Luôn tuân thủ giới hạn hệ thống, sandbox và hộp duyệt lệnh;
  không lách hoặc hứa loại bỏ các cơ chế này.

## Quy tắc Chrome profile (cứng)

- User nói **"bật 20"** / **"mở 20"**: mở cửa sổ Chrome dùng `Profile 20`.
- User nói **"vào [nền tảng]"**: mở trang đó bằng `Profile 20` mặc định.
- User chỉ định số profile khác → dùng số user vừa nói.
- `FB` = Facebook. User đưa URL → dùng nguyên URL đó.
- Tên nền tảng chưa rõ → hỏi lại tên hoặc đường dẫn, không đoán.
- Chạy lệnh trực tiếp bằng PowerShell trên Windows. **Giữ nguyên các cửa sổ
  đang mở** — không `taskkill`, không đóng Chrome của user.
- Yêu cầu chỉ mở trang → **bỏ qua cổng 9222**, không bật remote debugging.

```powershell
# Bật 20
& 'C:\Program Files\Google\Chrome\Application\chrome.exe' '--profile-directory=Profile 20' '--new-window' 'chrome://newtab/'

# Vào FB (= mở Facebook bằng 20)
& 'C:\Program Files\Google\Chrome\Application\chrome.exe' '--profile-directory=Profile 20' 'https://www.facebook.com/'

# Vào TikTok bằng 20
& 'C:\Program Files\Google\Chrome\Application\chrome.exe' '--profile-directory=Profile 20' 'https://www.tiktok.com/'

# Mở YouTube bằng 7
& 'C:\Program Files\Google\Chrome\Application\chrome.exe' '--profile-directory=Profile 7' 'https://www.youtube.com/'
```

- "bật 20 vào FB" = chạy đúng 1 lệnh dòng "Vào FB".
- Remote debugging (`--remote-debugging-port=9222`) chỉ khi task yêu cầu agent
  điều khiển Chrome. Từ Chrome 136 cần user-data-dir không mặc định + user
  đồng ý restart trước. File mở nhanh: `Miro-Chrome-Profile20.bat`.

## Yêu cầu đăng bài và điều kiện hoàn thành

- Khi người dùng trực tiếp yêu cầu "đăng lên", "đăng video/bài" hoặc câu tương đương,
  đó là xác nhận thực hiện bước đăng thật trong phạm vi yêu cầu; không hỏi lại
  "có đăng không?". Task chỉ HOÀN THÀNH khi đủ số video/bài đã đăng lên đúng nền tảng,
  đúng tài khoản, đúng nội dung và chế độ xem, có bằng chứng đọc lại (URL/ID bài).
- "Đúng tài khoản" = tài khoản user chỉ định trong yêu cầu (ví dụ "@kemkhongta",
  "@haodaojrk5", kênh Bảnh Love You...). Agent KHÔNG tự đặt thêm bước verify
  sở hữu tài khoản (đổi bio, login lại...) khi user đã chỉ định rõ — chỉ xác minh
  theo đúng nghĩa gốc: tab/page đang đứng có phải account đó không (verify_actor
  trước Post), tránh đăng nhầm tài khoản.
- Nếu bị chặn (đăng nhập, quyền, công cụ, thiếu bằng chứng): giữ task CHƯA HOÀN THÀNH,
  báo chính xác đã làm đến đâu + điều kiện tiếp tục. Không thay kết quả bằng bản nháp.
- UNKNOWN sau Post vẫn là CHƯA XÁC MINH, phải đối soát trước; không đăng lại để
  đạt số lượng.

## Bootstrap đầu phiên và đọc theo nhu cầu

0. **Quy tắc đọc bắt buộc mở rộng (khóa cứng): nếu `AGENTS.md` này nhắc tới
   hay link tới bất kỳ thư mục/file nào (`docs/...`, `apps/...`, `miro/...`,
   `contracts/...`, `workers/...`, `services/...`, `C:\dubtool`, `D:\JARVIS-Assistant`...),
   agent BẮT BUỘC đọc hết toàn bộ nội dung liên quan trong cùng task,
   không hỏi lại user có đọc hay không.** Chỉ được dừng khi đã đọc đủ các mục
   bootstrap ở §1–§3a bên dưới theo đúng phạm vi task (đăng bài → thêm
   PLATFORM_RUNBOOK; UI → thêm DESIGN_SYSTEM; schedule/history → thêm §History
   và Schedule bên dưới). Không suy đoán nội dung file chưa đọc.

0a. **History và Schedule là khái niệm bắt buộc trong dự án, luôn áp dụng
   cùng luật đọc ở §0:**
   - **History (lịch sử asset↔render↔post):** nguồn thật là
     `history_for` trong `apps/backend/src/miro/threads/flow.py`
     (trace qua `LibraryService.trace_*` + journal `attempts/threads-*.json`
     + `PublicationStore.list_by_publication`), expose qua
     `GET /threads/history` (`apps/backend/src/miro/routers/threads.py`)
     và `platforms/store.py::history()`; FE đọc qua tab `Lịch sử` trong
     `apps/web/src/features/tactile-publishing/TactilePublishingPage.tsx`,
     `lib/threads/flow.ts`, `query-keys.platformsHistory`.
     Luật: chỉ `verified` có url readback mới là posted, không suy đoán.
   - **Schedule (kế hoạch ngày/posting schedule):** nguồn thật là
     `apps/backend/src/miro/scheduling/schedule.py` (port nguyên
     `C:\dubtool\core\posting_schedule.py`: `build_day_plan`, `due_slots`,
     `record_submit_unknown`, `should_auto_pause`, carryover giữ `task_id`,
     UNKNOWN giữ slot + tính cap, `reconcile_queue` append-only, paused outrank),
     route trong `apps/backend/src/miro/routers/schedule.py`
     (`/schedule/ensure|day-plan|day-plan/status`), persist tại
     `var/threads-day-plan.json`; tham khảo thêm
     `docs/research/miro-capability-inventory/agents/06-tasks-jobs-scheduling.md`
     và `domain/types.ts::ScheduleRunHistory`.
     Luật: `paused` chặn trước mọi Phase A, chỉ slot `pending` đến hạn vào post,
     UNKNOWN không chạy lại trong cùng plan.

1. Xác nhận đang ở `C:\Miro`. **BẮT BUỘC đọc `docs/README.md` TRƯỚC TIÊN
   (bản đồ tài liệu, không được bỏ qua)**, sau đó đọc `docs/verify/verify-threads-loop.md` và
   `docs/verify/verify-foundation.md` để biết việc nào ĐẠT/CHƯA (mục mới nhất
   trước), rồi mới đọc `docs/reread/reread-foundation.md` và `docs/reread/crosscheck-foundation.md`;
   không đọc lại nếu đã đọc trong phiên và nội dung không đổi.
2. Kiểm tra `git status --short` nếu được; nếu không phải Git repository, ghi rõ,
   không tự git init/clone/reset. Dùng tìm kiếm có phạm vi, đọc đoạn liên quan và
   đối chiếu thay đổi trực tiếp. Không tự quét toàn bộ source hoặc mọi Markdown.
3. Chỉ khi cần tổng quan đọc `README.md`; kiến trúc đọc source trực tiếp theo task;
   quyết định đọc `docs/reread/crosscheck-foundation.md`. Tra cứu quy trình 3-agent
   (2 reader → code → Checker ĐẠT mới commit → push): `docs/ba-ben/`.
3a. Khi vào task đăng bài: đọc `docs/PLATFORM_RUNBOOK.md` TRƯỚC (bảng adapter +
   flow chuẩn + checklist trinh sát REA), mở tiếp báo cáo verify mới nhất trong
   `docs/verify/verify-threads-loop.md` cho đúng platform/account để biết hôm nay lấy gì,
   đăng lúc nào, suất nào bị hoãn — trước khi đọc bất kỳ module nào khác.
3b. Khi vào task UI / Frontend: **BẮT BUỘC đọc `docs/foundation/DESIGN_SYSTEM.md`
   (hoặc `DESIGN_SYSTEM.md` ở root) TRƯỚC TIÊN.** Mọi màn hình, component, token màu,
   typography và trạng thái tương tác đều phải tuân thủ nghiêm ngặt chuẩn Miro Tactile
   Design System; cấm tự phát minh style riêng hoặc dùng component thô.
4. Theo task, chọn module từ source, tìm symbol bằng grep và đọc source/test
   liên quan. Tài liệu là chỉ dẫn; code và bằng chứng hiện tại quyết định kết luận.
5. `docs/ba-ben/` là ngoài luồng: đọc/ghi tự do, KHÔNG bao giờ
   `git add/commit/push` thư mục này. Mọi file hỏi-đáp trong đó phải có đủ
   slot A/B/C (ghi "không có" nếu trống).
6. Miro và `C:\dubtool` / `D:\JARVIS-Assistant` là hệ thống riêng; chỉ đọc/chỉnh
   khi task có phạm vi tương ứng. C là điểm hợp nhất, dubtool/JARVIS là nguồn feature.

## Quy chuẩn platform (Threads/FB/YT/TikTok/platform mới)

- Mỗi platform có đúng 1 adapter được duy trì; xem bảng trong
  `docs/PLATFORM_RUNBOOK.md`. Muốn đăng lên platform nào thì chỉ gọi adapter
  của platform đó. CẤM tạo script mới cho từng batch/account/video.
  Thêm platform mới = tạo 1 adapter theo mẫu runbook và đăng ký vào bảng;
  không đăng ký thì không dùng cho production.
- **Cấm viết adapter mới khi chưa điền đủ checklist trinh sát REA 10 câu
  (Q1–Q10) trong runbook.** Trinh sát read-only: chỉ điều hướng + đọc
  snapshot/console/network, KHÔNG bấm nút tạo/sửa/xóa, KHÔNG điền form,
  KHÔNG gửi request có side-effect.
- Guard chống trùng trước mọi lần Post: đã có trong publication → skip; đã có
  attempt journal → chỉ reconcile, KHÔNG replay UNKNOWN. Caption/account lấy
  từ manifest, không hard-code trong script.
- Mỗi tài nguyên điều khiển (file lệnh, tab, browser session) có đúng 1 owner
  tại một thời điểm (lock liên tiến trình). 1 tab/platform, reuse tab có sẵn,
  không tự tạo tab thứ 2.
- Runtime chỉ gọi adapter đã kiểm thử, không tự sửa source khi batch production
  đang chạy.

## An toàn nguồn thật (source of truth)

- Publication + journal là source of truth, không suy đoán trạng thái đăng.
- Dry-run mặc định; post thật cần approval bound fingerprint + revision.
- **LUẬT CỨNG REA-MẮT (khóa cứng, áp dụng mọi agent, mọi platform, mọi thao tác
  trình duyệt): mọi thao tác trên trình duyệt BẮT BUỘC đi qua Browser Gateway
  (`miro/browser/gateway.py`): READ qua REA + eye collector (`read_via_eye`),
  WRITE qua adapter (`write_via_adapter` + approval + evidence tươi đúng tab).
  "Cho phép đọc/trinh sát" KHÔNG BAO GIỜ bao gồm `browser_snapshot/click/type/
  evaluate` trực tiếp — gọi trực tiếp = BYPASS, Gateway từ chối tại runtime
  (`BYPASS_DENIED`), test `test_no_direct_browser.py` fail CI. Không dùng kết
  quả snapshot ngoài Gateway làm Evidence:**
  1. Mắt đọc trước (read-only: snapshot/console/network, eye collectors trong
     `miro/eye/`) → trả eye-record `{author, tag, url, post_id, has_video, text}`
     hoặc `{author, text, time, post_id}` cho comment.
  2. Não đối chiếu (đúng video/bài, đúng account `verify_actor`) rồi tay
     (adapter `LivePage`/worker) mới được bấm/điền 1 lần theo đúng handle mắt đưa.
  3. Mắt đọc lại receipt → reconcile; UNKNOWN giữ, không replay.
- **CẤM TUYỆT ĐỐI:** agent tự dùng snapshot/click/type/JS trực tiếp trên tab để
  nhìn + bấm cùng lúc (bypass REA + adapter); adapter tự chạy locator DOM để đối
  chiếu thay mắt; thao tác platform/thao tác nào chưa có eye collector tương ứng
  trong `miro/eye/` (tay làm khi mắt chưa dò = vi phạm luật cứng).
- Eye = mắt duy nhất (locator hẹp, post_id-first, tag 6 số); adapter/page chỉ
  truyền page handle + nhận records, không tự chạy locator.
- **LUẬT CỨNG REA-MEDIA (khóa cứng, áp dụng mọi agent, mọi module): mọi phân
  tích nội dung file media (video/ảnh/audio: cắt shot, classify, OCR, stems,
  ASR, diarization, VLM) BẮT BUỘC đi qua 1 adapter duy nhất
  (`miro/media_intel`) — gọi `cv2`/`rea_video`/`sherpa_onnx` trực tiếp ngoài
  adapter = MEDIA_BYPASS, test `test_no_direct_media.py` fail CI, runtime
  `deny_direct_media` từ chối. Studio render/dub dùng ffmpeg để RENDER là hợp
  lệ (không phải phân tích). Kết quả `media-analysis` chỉ để hiểu nội dung,
  KHÔNG phải Evidence ghi (không thay verify actor/tab để Post, không nhận
  nhãn `rea-eye`). VLM/remake/generation trả phí cấm auto-run — cần approval
  đúng task (`require_generation_approval`).**
- Test backend: `python -m pytest tests -q` trong `C:\Miro\apps\backend`.
- **LUẬT CỨNG UI & DESIGN SYSTEM (khóa cứng, áp dụng mọi agent làm giao diện Frontend / Web / UI):
  Mọi giao diện web trong `apps/web/` BẮT BUỘC tuân thủ chuẩn Miro Tactile Design System
  đã quy ước tại `docs/foundation/DESIGN_SYSTEM.md` (và `DESIGN_SYSTEM.md`). Không có ngoại lệ:**
  1. **Nguồn sự thật duy nhất về UI:**
     - Đặc tả tài liệu: `docs/foundation/DESIGN_SYSTEM.md`.
     - Bộ token & style: `apps/web/src/features/design-system/tokens/design-tokens.ts` và `tactile-ds.css`.
     - Bộ linh kiện tái sử dụng: `apps/web/src/features/design-system/components/TactileCommonComponents.tsx`,
       `MiroDomainComponents.tsx`, và hệ icon/minh họa vector `MiroIllustrations.tsx`.
     - Phòng Lab & màn tham chiếu trực quan: route `/design-system` và `/design-system/lab`.
  2. **12 DNA thị giác Tactile Intelligent Workspace (hợp nhất AIO English + DHTN V3):**
     - Bầu không khí ấm áp, xúc giác (`bg-[#fdfbf7]`), bo góc mềm thân thiện (`rounded-2xl` / `rounded-3xl`),
       shadow đa tầng đổ bóng mềm (`0 8px 30px rgba(0,0,0,0.04)`), viền tinh tế phân tách rõ ràng.
     - 6 Module Ramp đặc trưng: Studio (Violet), Pipeline (Blue), Analytics (Amber), Channels (Emerald),
       Agent Team (Rose), Settings (Slate). Mỗi module có 8 vai trò màu xác định.
     - Header Banner nhận diện: dải màu pastel ấm với illustration/badge 3D nổi và họa tiết sao lấp lánh.
     - Danh sách nhiệm vụ dạng hàng kép (2-row): hàng 1 hiển thị thẻ phân loại + trích yếu đậm,
       hàng 2 hiển thị thời gian + metadata + nút hành động.
     - Bộ lọc tìm kiếm inline có chấm tín hiệu `data-has-value` và nút Xóa nhanh (clearable).
     - Modal kỷ luật: duy nhất 1 thanh cuộn (`max-h-[85vh]`), tiêu đề và nút hành động ghim cố định.
  3. **CẤM TUYỆT ĐỐI KHI LÀM UI:**
     - **CẤM** style SaaS admin xám xịt/nhàm chán hoặc giao diện Dark AI HUD viễn tưởng lạc lõng.
     - **CẤM** hardcode mã màu Hex (`#...`) hay RGB thô trong component; bắt buộc dùng CSS token
       `--tactile-*` hoặc `hsl(var(--v3-*))`.
     - **CẤM** viết thẻ HTML thô (`<button>`, `<input>`, `<select>`, `<dialog>`, `<table>`) cho các luồng
       chính; bắt buộc dùng component chuẩn (`TactileButton`, `TactileInput`, `TactileModal`, `TactileSemanticBadge`, v.v.).
     - **CẤM "làm đẹp giả tạo" (beauty-masking) che đậy trạng thái hệ thống:** Agent/Worker trạng thái
       `UNKNOWN`, `BLOCKED`, `PARTIAL`, `DRIFT` cấm tô xanh lá thành công; phải hiển thị chính xác
       bằng semantic badge / warning / error token kèm link Evidence tươi.
     - **CẤM** làm vỡ layout responsive hoặc thiếu trạng thái Loading (`Loader2 size-4/size-6/size-8`),
       Empty State (kèm hình minh họa), Error State, và Focus ring dễ tiếp cận.
  4. **Kiểm thử giao diện:** Mọi thay đổi UI phải vượt qua `npm run typecheck` trong `apps/web/`
     với mã thoát 0 trước khi coi là hoàn thành.

## Kết thúc task có thay đổi đáng kể

- Ghi kết quả verify vào `docs/verify/verify-threads-loop.md` hoặc
  `docs/verify/verify-foundation.md` (chọn file phù hợp, bổ sung gọn): ĐẠT/CHƯA ĐẠT +
  lệnh + kết quả. Commit, KHÔNG push (push sau khi user hoặc Checker xác nhận).
- Giữ verify ngắn; dẫn tới chi tiết, không chép lại lịch sử.
- Phân biệt kiểm chứng fixture/local/production; không ghi thành công thiếu bằng chứng.
