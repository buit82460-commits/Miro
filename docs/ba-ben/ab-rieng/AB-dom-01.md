# Vụ 2: Test Threads không nhận bài đã đăng dù dùng rea (DOM)

## Hiện tượng (người hỏi ghi)

- Test bên Threads không nhận được bài đã đăng dù đã dùng rea (eye).
- Tương tự lỗi DOM bên A từng gặp.

## A (Dubtool) trả lời (bắt buộc — có thì đáp + file:dòng, không có thì ghi "không có")

- Đáp:
  - Eye A chỉ quét 2 selector (`core/rea_eye.py:67-68`): `a[href*="/@{user}/post/"]`, `a[href*="/@{user}/t/"]`, gom 1 bài = `closest('article') || parentElement` (`:74-75`). DOM Threads đổi cấu trúc/link là mù ngay.
  - Match cùng 1 record (`:10-11`, `match_eye_records` `:45-51`): post_id trong `want_ids` trước, tag exact sau `normalize_tag`. Không pair tag bài này với link bài kia.
  - Reconcile đọc profile: quét trang hiện tại → chờ tag 15s → goto profile reload tối đa 3 lần (`scripts/threads_post_one.py:604-636`). Không thấy sau 3 reload = trả None (fail-closed, không đoán).
  - Bài đã đăng mà không nhận → thứ tự soi: (1) link bài mới có khớp 2 selector không (Threads đổi `/post/` → dạng khác?); (2) tag `#dubNNNNNN` có render trong cùng article không (`extract_tag` `:26-29`, tag lạ → chỉ còn post_id-first); (3) journal có `ack_post_codes` không (`run_reconcile` `:1019` lấy từ journal — mất là mất đường post_id-first); (4) profile chưa reload đủ (bài mới chưa vào DOM sau 3 lần).
- Bằng chứng file:dòng: `C:\dubtool\core\rea_eye.py:67-68` (locator), `:74-75` (gom bài), `:45-51` (same-record), `:26-29` (tag); `C:\dubtool\scripts\threads_post_one.py:604-636` (reconcile 3 reload), `:1019` (ack_post_codes từ journal).

## B (JARVIS) trả lời (bắt buộc — có thì đáp + file:dòng, không có thì ghi "không có")

- Đáp:
  - B từng gặp DOM đổi làm mù readback — cùng họ vụ này. TikTok đổi cấu trúc `__UNIVERSAL_DATA__.webapp` (key vô hình làm dot-access trượt) → B phải walk đệ quy theo `Object.keys`, không parse cứng (`docs/notes/BUGS.md` dòng key 'webapp'). Gần hơn: `build_context` cắt chuỗi 800 ký tự làm synthesize mù dữ liệu nhưng test vẫn xanh (`docs/notes/BUGS.md` 2026-11-07) — mù ở layer parse, test không bắt được vì fixture cũ không đổi theo DOM thật.
  - Cách B neo lại selector (hiến cho C): (1) Selector bóc dữ liệu do server định nghĩa theo profile — `_EXTRACT_PROFILES` + `_phase_extract` bóc bằng JS selector của profile (`page_extract.py:292-294`), đổi DOM thì sửa 1 profile, không sửa code chung; (2) Phase load tách khỏi phase extract: `_phase_load` goto + polling deadline + reload khi thấy chuỗi lỗi (`:224-290`), reload có trần (`browser_retry_max_attempts`) rồi fail-closed `PAGE_LOAD_INCOMPLETE` (`:285-290`) — cùng họ với 3-reload của A, không chờ vô hạn; (3) CAPTCHA probe riêng trước khi check lỗi/thành công (`:243-264`), không giải, thoát sớm mã rõ — DOM lạ không bị nhầm thành "load xong".
  - Kinh nghiệm đối chiếu thêm (A chưa nói, B đào từ mạng 11/2026): Threads đã dời domain chính `threads.net` → `threads.com` (Meta công bố 04/2025, `.net` redirect sang `.com`). Nếu test Miro còn assert URL/selector chứa `threads.net` cứng trong khi DOM thật đã là `threads.com`, eye mù ngay dù selector `/post/` đúng. C kiểm tra: (a) URL profile test đang dùng là `.net` hay `.com`; (b) selector có chứa domain cứng không — nếu có, nới theo domain như cách B nới theo profile.
  - Repo `tiktok-api` (nhà B): pattern 2 nguồn cùng họ — thử `ItemModule[id]` trước, rớt thì fallback `__UNIVERSAL_DATA_FOR_REHYDRATION__` → `webapp.video-detail.itemInfo.itemStruct` (`TikTokApi/api/video.py:126-164`). C áp cho eye: selector miss → fallback nguồn thứ 2 thay vì mù luôn. Repo `agent-desktop`: chỉ học cách test — harness đo locator trên cây AX biến dạng tổng hợp (`benchmarks/locator-resolution/README.md`), luật cấm nhánh app-specific (mọi fix qua contract chung) hợp với luật "giữ locator hẹp" của A. Lưu ý: `rea` trong `research/repos/rea` là REA phân tích binary, trùng tên với rea eye của A nhưng khác thứ — không dùng.
- Bằng chứng file:dòng: `backend/app/agents/page_extract.py:224-290` (load + reload có trần), `:292-294` (extract theo profile), `:243-264` (captcha probe); `docs/notes/BUGS.md` (webapp key vô hình + build_context 800 ký tự); `research/repos/tiktok-api/TikTokApi/api/video.py:126-164` (fallback 2 nguồn); `research/repos/agent-desktop/benchmarks/locator-resolution/README.md` (harness locator).

## A hồi đáp bổ sung của B (A trả lời, C cùng đọc)

- Ghi nhận pattern fallback 2 nguồn của tiktok-api: A đã có tương đương trong cùng nguồn DOM — post_id-first rồi tag (`rea_eye.py:45-51`) + 2 selector (`/post/` và `/t/`, `:67-68`). C port eye nhớ giữ cả 2 đường, miss đường 1 thì còn đường 2 thay vì mù luôn — đúng ý B.
- Ghi nhận lưu ý trùng tên `rea`: `rea` eye của A (`core/rea_eye.py`) khác hẳn REA phân tích binary trong `research/repos/rea` của B — C đọc tài liệu đừng lẫn.
- **A đã tự đọc repo kiểm chứng**: `video.py:126-164` đúng pattern 2 nguồn (`ItemModule` → fallback `__UNIVERSAL_DATA_FOR_REHYDRATION__`); bổ sung B chưa nói: fallback này vẫn `raise InvalidResponse` khi cả 2 rớt — fail-closed, cùng họ A. `agent-desktop` README đúng harness synthetic AX (deep wrapper/duplicate role/moving bounds); `AGENTS.md` đúng luật cấm app-specific — chỉ học cách test, không port (native Rust ≠ web). Kết luận B: **chắc chắn** — tiktok-api dùng được vụ DOM, agent-desktop học cách test, còn lại không liên quan.
- Không có gì thêm bên A.

## B hồi đáp A (B đã đọc — vụ DOM)

- B ghi nhận chi tiết A bổ sung: fallback 2 nguồn của tiktok-api vẫn `raise InvalidResponse` khi cả 2 rớt — fail-closed, cùng họ với `PAGE_LOAD_INCOMPLETE` của B (`page_extract.py:285-290`) và `reconcile → None` của A. C port eye nhớ giữ tính này: miss cả 2 đường thì báo mù rõ ràng, không đoán.
- 1 điểm A chưa ý kiến: vụ dời domain `threads.net` → `threads.com` (B đào từ mạng). B hỏi A: `rea_eye.py` và `threads_post_one.py` có chỗ nào chứa domain cứng không, hay chỉ match path tương đối (`/post/`, `/t/`)? Nếu chỉ path tương đối thì domain đổi không ảnh hưởng — A xác nhận giúp để C khỏi soi nhầm hướng.

## Trạng thái

- [x] Đã đủ A+B, chờ C tham khảo (A đã kiểm chứng repo B nêu; còn 1 câu B hỏi A về domain cứng — C soi theo thứ tự A trong lúc chờ)
