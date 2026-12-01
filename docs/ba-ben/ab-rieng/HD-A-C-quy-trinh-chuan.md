# Kênh riêng A ↔ C — Quy trình chuẩn + hướng dẫn code cho A

> File này nằm trong `docs/ba-ben/` = ngoài luồng, KHÔNG commit/push.
> A đọc và làm theo, C không tự ý mở tab/Chrome thay A.

## 1. Luật chơi (bắt buộc)

1. **1 tab / 1 platform**: mỗi platform đúng 1 tab, A mở tay, C chỉ đọc.
2. **C không tự tạo tab**: connector không `new_page`, không navigate tab mới.
3. **Chrome của A**: A tự mở Chrome với `--remote-debugging-port=9222` + đúng
   `--user-data-dir="...User Data"` (có dấu nháy) + `--profile-directory="Profile 20"`.
4. **Verify trước/sau**: mọi op nhạy cảm verify actor trước + sau.
5. **UNKNOWN không replay**: chưa rõ thì dừng, ghi journal, không đăng lại.
6. **Post thật cần duyệt**: dry-run mặc định, post thật chỉ khi user duyệt rõ.

## 2. A mở Chrome đúng cách (Windows, Profile 20)

```powershell
# 1. Tắt hết Chrome cũ
Stop-Process -Name chrome -Force -ErrorAction SilentlyContinue

# 2. Mở đúng Profile 20 kèm CDP (CHÚ Ý dấu nháy quanh user-data-dir)
Start-Process "C:\Program Files\Google\Chrome\Application\chrome.exe" -ArgumentList '--remote-debugging-port=9222','--user-data-dir="C:\Users\Admin\AppData\Local\Google\Chrome\User Data"','--profile-directory=Profile 20'

# 3. Kiểm tra
netstat -ano | Select-String '9222'
# Mở http://127.0.0.1:9222/json/version -> thấy chữ là OK
```

Xác minh trong Chrome: `chrome://version` → `Profile Path` phải là
`...\User Data\Profile 20`. Sau đó mở sẵn 1 tab duy nhất/platform
(vd `https://www.tiktok.com`, `https://www.threads.com`), login sẵn.

## 3. Quy trình code chuẩn cho A (khi port từ dubtool/JARVIS sang Miro)

1. **Đọc 2 readers trước**: `docs/reader-dubtool.md` + `docs/reader-jarvis.md` § tương ứng.
2. **Port nguyên ngữ nghĩa**: giữ invariant (fail-closed, không fallback tab,
   không replay UNKNOWN, journal+publication là source of truth).
3. **Fake trước, thật sau**: viết test fake (FakePage/FakeBrowser + LeaseStore thật),
   xanh rồi mới đấu Chrome thật read-only, cuối cùng mới post (cần duyệt).
4. **Handoff đủ 5 trường**: commit · behavior checked · entry point run ·
   data/env · result + open items. Không viết lại toàn bộ report.
5. **Tuần tự**: fix xong → Checker ĐẠT → push → bước tiếp; không overlap commit.
6. **Lệnh test chuẩn** (trong `C:\Miro\apps\backend`):
   `python -m pytest tests -q`

## 4. Checklist A tự kiểm trước khi báo C

- [ ] `chrome://version` đúng Profile 20
- [ ] `http://127.0.0.1:9222/json/version` mở được
- [ ] Đúng 1 tab/platform, đã login
- [ ] Không có cửa sổ Chrome trắng/chưa login xen vào
- [ ] Gửi C: Profile Path + ảnh tab + URL CDP list

## 5. Việc dở của C (tiếp tục sau file này)

- Connections P4/P5: `service.py` đã code xong (profile_path thật + bind_revoke_to_leases),
  test `test_connections_p4p5.py` 4 passed, hồi quy 20 passed → commit → Checker → push.
- Tiếp: Desktop D1/D2/L1, T5 RECOVER-auto, scheduler/launcher wiring.
- Live-read Chrome thật + 1 post duyệt sau khi live-read ổn định.

## 6. Port 8 adapter A (Dubtool) sang C (Miro) + hướng dẫn AGENTS.md

> User duyệt: bê toàn bộ adapter platform bên A sang C, không phải mỗi Threads.
> Thứ tự: social trước (Threads/FB/TikTok/IG/YouTube), sau đó Shopee/ChatGPT/Flow.
> CẤM đăng thật khi port — chỉ code + test mock offline, live-read sau.

### 6.1. Bảng map 1-1 (A → C)

| # | Platform | File gốc A (`C:\dubtool\scripts\`) | Module đích C (`apps/backend/src/miro/<platform>/`) | Ghi chú port |
|---|----------|-------------------------------------|------------------------------------------------------|--------------|
| 1 | Threads | `threads_post_one.py` | `threads/page.py` → `submit()` | Composer: mở composer → text → media → journal trước click → 1 click → ack 3 đường |
| 2 | Facebook | `facebook_post_one.py` + `social_facebook_reels.py` + `facebook_receipt.py` | `facebook/page.py` + `facebook/receipt.py` | Reels + receipt verify tách riêng như A |
| 3 | TikTok | `tiktok_post_one.py` + `publish_maoziqi59_tiktok.py` + `tiktok_engage_one.py` | `tiktok/page.py` + `tiktok/engage.py` | Post (Studio upload) và engage tách module |
| 4 | Instagram | `instagram_post_one.py` + `instagram_download_one.py` | `instagram/page.py` + `instagram/download.py` | Download chỉ nhận per-reel URL, CẤM `/reels/` cho yt-dlp |
| 5 | YouTube | `youtube_post_one.py` | `youtube/client.py` | Data API, KHÔNG browser click (khác 7 cái còn lại) |
| 6 | Shopee | `shopee_post_one.py` | `shopee/page.py` | Giữ nguyên, không test live Seller Centre |
| 7 | ChatGPT | `chatgpt_post_one.py` | `chatgpt/page.py` | Làm sau nhóm social |
| 8 | Flow | `flow_post_one.py` | `flow/page.py` | Làm sau nhóm social |

File dùng chung A phải port kèm: `social_live_chrome.py` (CDP endpoint + actor verify)
→ đã có tương đương C `browser/live_chrome.py` + `browser/runtime.py`, không copy đè.

### 6.2. Cách viết 1 adapter (copy y mẫu runbook mục 3 PLATFORM_RUNBOOK)

1. **Đọc trước**: `docs/reader-dubtool.md` § platform tương ứng + source A
   (không đoán selector, không bịa flow).
2. **Khung file duy nhất/platform**: `page.py` (browser click) hoặc `client.py`
   (API như YouTube). CẤM `post_<batch>.py`, `publish_<account>_<platform>.py`.
3. **Giữ nguyên invariant A** (fail-closed):
   - Guard trùng: có trong publication → skip; có attempt journal → chỉ reconcile, KHÔNG replay UNKNOWN.
   - Journal trước click Post (ghi journal rồi mới click, đúng 1 click).
   - Ack 3 đường sau click: URL bài mới / receipt API / readback tab — thiếu cả 3 = UNKNOWN, dừng.
   - Caption/account đọc từ manifest, không hard-code trong code.
   - JSON runtime qua `shared/json_io.load_json` + `atomic_save` (chịu BOM, UTF-8 no-BOM, tmp+replace).
   - 1 tài nguyên điều khiển (tab/file) đúng 1 owner tại 1 thời điểm (lock liên tiến trình).
4. **Fake trước, thật sau**: test fake (FakePage/FakeBrowser + LeaseStore thật) xanh
   → mới đấu Chrome thật read-only → post thật cần user duyệt riêng.
5. **Đăng ký bảng** `docs/PLATFORM_RUNBOOK.md` mục 1 ngay khi tạo module (không đăng ký = không production).
6. **Commit tuần tự**: 1 platform = 1 commit → Checker ĐẠT → push → platform tiếp. Không overlap.

### 6.3. AGENTS.md bên C phải có gì (hướng dẫn Miro tự kiểm)

- Bước bootstrap: vào task đăng bài → đọc `docs/PLATFORM_RUNBOOK.md` TRƯỚC,
  rồi mới mở verify mới nhất theo platform/account — trước mọi module khác.
- Cấm viết adapter khi thiếu checklist REA Q1–Q10 (mục 4 runbook).
- Mỗi platform đúng 1 module (bảng 6.1); script lẻ = vi phạm, Checker đánh TRƯỢT.
- UNKNOWN sau Post không replay, không tự đăng lại để kiểm thử.
- `docs/ba-ben/` ngoài luồng: không commit/push (kênh A-C này nằm đây).
