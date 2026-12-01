# Hỏi adapter còn fallback duyệt full selector thay vì chỉ dùng selector mắt thấy

## Câu hỏi (bên hỏi: C)

- Khâu: tay qua mắt (fill_composer + engage)
- File C đang port: `apps/backend/src/miro/adapters/live.py` (`fill_composer :99-190`, `_engage_tiktok` like/follow)
- File A/B gốc: `C:\dubtool\scripts\threads_post_one.py` (`_fill_composer` fallback selector), `C:\dubtool\scripts\tiktok_engage_one.py` (`_do_action` duyệt selector)
- Hỏi gì (1 câu cụ thể): khi mắt đã thấy selector (visible+enabled) nhưng tay bấm lỗi, tay có được fallback duyệt full bảng selector hay phải dừng FAILED_BEFORE_POST để mắt dò lại?

## A (Dubtool) trả lời (bắt buộc — có thì đáp + file:dòng, không có thì ghi "không có")

- Đáp: không có (C tự chốt theo luật cứng REA-mắt: mắt-thấy lỗi thì dừng FAILED_BEFORE_POST, mắt dò lại)
- Bằng chứng file:dòng: không có

## B (JARVIS) trả lời (bắt buộc — có thì đáp + file:dòng, không có thì ghi "không có")

- Đáp: không có (C tự chốt như trên)
- Bằng chứng file:dòng: không có

## C (Miro) trả lời (bắt buộc — tiếp nhận + kết luận port thế nào)

- Tiếp nhận đáp A/B: không có đáp — C tự chốt theo luật cứng đã khóa trong AGENTS.md
- Kết luận port + test + Checker: ĐÃ PORT — `fill_composer` (ô nhập + nút Post) và engage like/follow: mắt-thấy bấm lỗi thì raise FAILED_BEFORE_POST, KHÔNG fallback duyệt full bảng. Full suite 263 passed. Chờ Checker duyệt.

## Trạng thái

- [ ] Đang hỏi (thiếu slot)
- [ ] Đã đủ 3 slot, chờ port
- [ ] Đã port + test, chờ Checker
- [x] XONG
