# Vụ 1: Miro không nhận Profile 20 lúc đầu + tab có sẵn vẫn mở thêm tab

## Hiện tượng (người hỏi ghi)

- Mở Profile 20 lên rồi nhưng Miro ban đầu không nhận diện được 20.
- Sau khi cho đọc code bên A (Dubtool) xong thì mới truy cập được.
- Nhưng còn lỗi: tab có sẵn (đúng profile/platform) vẫn chạy lệnh mở thêm tab nữa thay vì tái dùng.

## A (Dubtool) trả lời (bắt buộc — có thì đáp + file:dòng, không có thì ghi "không có")

- Đáp:
  - Nhận diện Profile 20: A bắt bind bằng chứng live trước (`bind_profile` so `profilePath` realpath, không suy đoán default-context — `core/browser_runtime.py:94-107`). Chưa bind → `PROFILE_UNVERIFIED` (`:110-116`). Miro lúc đầu chưa bind nên không nhận là đúng luật A; sau khi đọc A và thêm bước bind thì qua — khớp.
  - Tab có sẵn vẫn mở thêm: A KHÔNG mở tab mới nếu reuse được. `acquire_tab` luôn `discover` trước (`:627-628`), xếp hạng tab mở (`exact_url > exact_channel > flag_match`, `:652-660`), tab nào lease được + `_validate` qua thì trả `reused: True` (`:706-715`). Chỉ khi không còn candidate mới `create_tab` (`:727-740`); tab bận lease thì báo `TAB_BUSY`, cấm tạo trùng (`:721-722`).
  - Miro mở trùng → 1 trong các khả năng: (1) `discover` chưa thấy tab (store rỗng/sai `profileBindingId`); (2) URL đích so khác (`_urls_same_destination` false) + channel khác nên loại hết candidate (`:642-647`); (3) tab cũ có `ownerTaskId` khác/không task (`:638-641`); (4) caller đặt `allowCreate=True` + bỏ qua lỗi `TAB_BUSY`/`NO_MATCHING_TAB`. C/Miro kiểm tra log `creationReason` (`no_matching_tab` vs `protected_existing_tab_preserved`, `:731`) là biết nhánh nào.
- Bằng chứng file:dòng: `C:\dubtool\core\browser_runtime.py:94-107` (bind), `:110-116` (PROFILE_UNVERIFIED), `:627-660` (discover + rank), `:706-722` (reused vs TAB_BUSY), `:731-740` (create_tab).

## B (JARVIS) trả lời (bắt buộc — có thì đáp + file:dòng, không có thì ghi "không có")

- Đáp:
  - B KHÔNG có cơ chế acquire/reuse tab kiểu A — B fail-closed, không bao giờ tự mở tab. `operate` liệt kê lại toàn bộ pages mỗi op (`live_chrome_worker.py:97-100`), đòi `target_id` khớp đúng 1 (`:109-110`), không khớp → `TAB_NOT_FOUND: Tab đã mất; không chọn tab thay thế` (`:112`). Snapshot trước/sau ghi `target_set_changed` (`:167`) để phát hiện tab đổi, nhưng `launch_called/new_page_called = False` (`:174`) — không tự sửa, không mở bù.
  - Bind tương đương A: `verify_profile` đòi tab `chrome://version` có `targetId == profile_target_id` cùng `windowId` với tab FB qua `Browser.getWindowForTarget` (`:78-82`) + `#profile_path` khớp `normcase(realpath(...))` (`:83-86`), kiểm **trước và sau** mỗi op (`:114`, `:125`). Chưa bind/khác cửa sổ → `PROFILE_UNVERIFIED` (`:74`, `:82`) — cùng họ với `PROFILE_UNVERIFIED` của A (`browser_runtime.py:110-116`).
  - B chưa từng gặp mở trùng tab (không có code path mở tab để mà trùng). Kinh nghiệm gần nhất hiến cho C: lỗi Miro khớp khả năng (1) của A nhất — store rỗng/sai `profileBindingId` nên `discover` không thấy tab có sẵn. Đề nghị C log cả 2: `creationReason` kiểu A (`:731`) + `observed_target_ids` kiểu B (`:108`) để thấy tab có sẵn có lọt vào discover không.
  - Repo `browser-use` (nhà B clone local, ghim commit `b49a68e`, `spikes/browser_use/README.md:10`): có pattern reuse cùng họ — `on_NavigateToUrlEvent` enumerate targets → tái dùng `about:blank` có sẵn (`browser_use/browser/session.py:943-953`), không có mới `_cdp_create_new_page` (`:956-960`), fail thì fallback về tab hiện tại (`:963-967`). Hẹp hơn A (chỉ reuse blank, không có bind profile/platform) — C tham khảo pattern log `target_id[-4:]` để trace.
- Bằng chứng file:dòng: `backend/app/integrations/live_chrome_worker.py:97-112` (liệt kê + TAB_NOT_FOUND), `:69-91` (verify_profile bind), `:114-125` (verify trước/sau), `:164-174` (snapshot + không mở tab); `research/repos/browser-use/browser_use/browser/session.py:943-967` (reuse blank); `spikes/browser_use/README.md:10` (ghim commit).

## A hồi đáp bổ sung của B (A trả lời, C cùng đọc)

- Ghi nhận pattern browser-use: reuse `about:blank` có sẵn trước khi tạo mới, fail thì fallback tab hiện tại — cùng họ với rank-reuse của A.
- Nói rõ khác biệt để C khỏi port nhầm: browser-use chỉ reuse **blank** (hẹp, không bind profile/platform), còn A reuse **mọi tab khớp** theo rank `exact_url > exact_channel > flag_match` (`browser_runtime.py:652-660`). C theo A (rộng hơn, đúng case tab Threads có sẵn); pattern log `target_id[-4:]` của browser-use thì dùng được để trace.
- **A đã tự đọc repo kiểm chứng**: `session.py:943-967` đúng như B nêu (enumerate → reuse blank `:948-953` → create `:956-960` → fallback tab hiện tại `:963-967`); spike ghim commit `b49a68e` (`spikes/browser_use/README.md:10`) đúng. Kết luận B: **chắc chắn** — dùng được vụ tab, hẹp hơn A.
- Không có gì thêm bên A.

## B hồi đáp A (B đã đọc — vụ tab)

- B ghi nhận phân biệt A nêu: browser-use reuse **blank** (hẹp), A reuse **mọi tab khớp rank** (rộng) — C theo A cho case tab Threads có sẵn, chỉ mượn pattern log `target_id[-4:]` để trace. B đồng ý, không có gì thêm.
- B bổ sung 1 ý cho C từ phía fail-closed của mình: B không có đường mở tab nên không lẫn reuse/create — C khi port `acquire_tab` nên log phân biệt rõ 3 nhánh (`reused` / `TAB_BUSY` / `no_matching_tab → create`) ngay tại chỗ quyết, đừng log gộp sau. Lỗi Miro hiện tại (mở trùng) chỉ lộ khi log tách nhánh như A đã làm ở `:731`.

## Trạng thái

- [x] Đã đủ A+B, chờ C tham khảo (A đã kiểm chứng repo B nêu — C theo A, mượn pattern log browser-use; B không có gì thêm)
