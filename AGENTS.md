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

## Kết thúc task có thay đổi đáng kể

- Ghi kết quả verify vào `docs/verify/verify-threads-loop.md` hoặc
  `docs/verify/verify-foundation.md` (chọn file phù hợp, bổ sung gọn): ĐẠT/CHƯA ĐẠT +
  lệnh + kết quả. Commit, KHÔNG push (push sau khi user hoặc Checker xác nhận).
- Giữ verify ngắn; dẫn tới chi tiết, không chép lại lịch sử.
- Phân biệt kiểm chứng fixture/local/production; không ghi thành công thiếu bằng chứng.

## Project Intelligence — History & Schedule xuyên phiên (Workstream D)

### REQUIRED — đọc khi bắt đầu mọi task có thay đổi source/state

- `C:\Miro\var\coord\history-index.jsonl` — event log xuyên phiên (claim/state/transfer/backfill);
  đọc tail 50 dòng để biết task nào đang IN_PROGRESS, ai giữ, blocker gì.
- Task hiện tại: `coord/tasks/<task-id>.json` (nếu có Task ID) — đọc `state`, `epoch`,
  `holder`, `checkpoints`, `blockers` trước khi chạm source.
- API history (BE chạy): `GET /history?date=<YYYY-MM-DD>` (day view),
  `GET /history/task/<id>` (task view: coord + task events + lifecycle).

### CONDITIONAL — đọc khi thuộc phạm vi

- Task đăng bài → `docs/PLATFORM_RUNBOOK.md` + publication/journal (SoT đăng).
- Task sửa BE → `apps/backend/src/miro/coord/`, `history/`, `scheduling/` trong source.
- Task cần biết quyết định cũ → grep `history-index.jsonl` theo `"kind": "decision"`.

### REFERENCE — tham khảo khi cần

- `scripts/ws_d_backfill.py` — nguồn backfill P0–P5 (idempotent, rerun an toàn).
- `docs/verify/verify-foundation.md` — log verify (không chép lịch sử vào đây).

### Bootstrap tối thiểu (bổ sung, không thay thế mục Bootstrap trên)

1. Đọc AGENTS.md (file này). 2. Xác định mode: DEVELOPMENT / OPERATION / VERIFICATION.
3. Đọc History Index tail + task record nếu có Task ID. 4. Kiểm tra Git baseline +
   `git worktree list` nếu sửa source. 5. Claim task qua `POST /history/claim`
   (O_EXCL — đã có người giữ → 409, đọc chứ không ghi đè). 6. Ghi checkpoint sau mỗi
   milestone/commit qua `POST /history/task/{id}/mutate` (`checkpoint` hoac `transfer_to` + `state`); ban giao ghi remaining + next action. Dinh huong + trang thai: `docs/capability/capability-map.md` + `docs/verify/project-state.md`; revision: `git rev-parse HEAD`.
   7. Duy trì continuity trong cùng task: mọi commit/thay đổi quan trọng, handoff hoặc limitation mới đều phải kèm checkpoint History (`/mutate`) + cập nhật `docs/verify/project-state.md` (accepted baseline vs development HEAD, runtime kiểm chứng, next actions) — không để source tiến lên nhưng History/Project State đứng yên. Mọi báo cáo phân biệt accepted canonical baseline với development HEAD.

### Task Mode

- DEVELOPMENT: sửa Miro (fix/refactor/feature/test). - OPERATION: dùng Miro
  (browser/research/media/studio/publish/schedule) — BẮT BUỘC qua execution route
  của Miro, không tự viết script thay thế. - VERIFICATION: kiểm thử/nghiệm thu.

### Miro-first (OPERATION)

`Discover → Capabilities → Entry point → Runtime check → Execute → Verify → Checkpoint`.
Thiếu capability → phân loại MISSING/NOT_EXPOSED/UNAVAILABLE/PERMISSION_REQUIRED/
BLOCKED_BY_POLICY/UNKNOWN; BLOCKED_BY_POLICY không được bypass. Không hợp nhất
truth: History = sự kiện/quyết định, Schedule = task state, Roadmap = định hướng,
Git = source, publication/journal = trạng thái đăng.

### Shared state

SSoT = `C:\Miro\var\coord` (ngoài mọi repo/worktree; `MIRO_COORD_DIR` override khi test).
Claim O_EXCL; mutate dưới lock + re-read epoch; im lặng ≠ chuyển quyền (takeover cần
chứng minh owner chết); crash → BLOCKED + reconcile read-only, không replay UNKNOWN.

## Git Ownership & Incremental Commit (tiêu chuẩn lâu dài)

Mỗi Agent chịu trách nhiệm bảo toàn toàn bộ thành quả thuộc nhiệm vụ của mình trước khi bàn giao.

| Đầu phiên | Trong phiên | Cuối phiên |
|---|---|---|
| Xác minh baseline | Checkpoint | Commit đúng phạm vi |
| Xác định ownership | Test | Cập nhật History |
| Kiểm tra Git status | Incremental commit | Cập nhật Schedule |
| Cách ly công việc (branch/worktree riêng) | Ghi nhận evidence | Báo cáo Git status |

- Chỉ stage file thuộc phạm vi nhiệm vụ; cấm `git add -A` / `git add .`.
- Kiểm tra staged diff trước mỗi commit; không commit thay đổi của Agent khác.
- Không reset/clean/stash shared working tree; không merge/push khi chưa được phép.
- Phân biệt dữ liệu Git (source/test/docs) với state động (DB runtime, lock,
  heartbeat, checkpoint tạm) — state động không commit máy móc.

## Canonical Development Baseline (P0 2026-12-06)

- Repository chính duy nhất: `C:/Miro`. Branch phát triển chính thức: `dev/p0-unified`.
- Development baseline: `63bb182` (hội tụ FE Phase A + BE checkpoint + Workflow M1 + capability contract + test isolation + remediation; dev, NOT ACCEPTED).
- Accepted release baseline giữ nguyên: `2fc46cf` (`batch00/convergence`). Development baseline KHÔNG đồng nghĩa ACCEPTED.
- Mọi Agent bắt đầu task từ `dev/p0-unified` đã xác minh; feature branch ngắn hạn; không tạo worktree ngoài khi chưa được cấp quyền.
- Task chưa hoàn thành nếu source chưa hội tụ + kiểm thử phù hợp. Không nhiều Agent đồng thời thay đổi Git index/branch/shared runtime.
- PRESERVE_PENDING (bảo toàn bằng Git ref, không merge): B3 `ac59ea3`, Hotfix `be17908`/`fffce6a`. Preserve refs: `preserve/be-77547c3`, `preserve/fe-d034e9b`, `preserve/workflow-m1-69a8569`, `preserve/hotfix-fffce6a`.
- PUSHED `origin/dev/p0-unified` = `e96a42e` (verify ls-remote khớp local SHA). Accepted `2fc46cf` giữ nguyên, không force-push.
