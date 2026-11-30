# 03 — Browser Automation & Web Execution (MIRO Full Product Capability Discovery)

- Branch: `ui/port-prototype-v2`, HEAD: `85bc42678066887c518fdb241b19b0545dd73a4`
- Phạm vi: `apps/backend/src/miro/browser/` (gateway.py, runtime.py, session_manager.py, lease_store.py, bridge_transport.py, observation.py, live_chrome.py, threads_page.py, errors.py), `apps/backend/src/miro/eye/` (__init__.py, threads.py, freelance.py), `apps/backend/src/miro/adapters/live.py` (+ interaction_fix.py, tiktok.py, facebook.py, instagram.py, shopee.py, chatgpt.py, flow.py, youtube_api.py), `apps/backend/src/miro/integrations/browser_use.py`, `apps/backend/src/miro/threads/worker.py`, `apps/backend/src/miro/research/multimodal.py`, `apps/backend/src/miro/tasks/service.py` + `bridge_config.py`, `apps/web/src/app/browser/` (page.tsx, [profileId]/page.tsx), `apps/web/src/features/browser/BrowserPage.tsx`, `apps/web/src/app/tasks-live/`, `apps/web/src/lib/scenario/kans377-scenario.ts` (takeover mock)
- Ngày khảo sát: 2026-11-30. Chỉ đọc source trực tiếp, không sửa code.

## 1. Tổng quan

Miro **có browser runtime thật ở backend** (`miro/browser/`), nhưng là runtime **fail-closed, read-first, single-owner** — không phải automation framework tổng quát kiểu Selenium/Puppeteer/Selenium-IDE mở. Mọi thao tác trình duyệt **BẮT BUỘC đi qua Browser Gateway** (`gateway.py`):

1. **READ** chỉ qua eye collector (`miro/eye/`) → Evidence `provenance="rea-eye"`, TTL 300s, bind instance/tab/actor/URL.
2. **WRITE** chỉ qua adapter (`adapters/live.py::LivePage`, `threads_page.py::ManagedThreadsPage`) sau `check_write_gate` (trusted task resolver + auth binding + approval khớp task_id/scope/revision/fingerprint + actor verify kép + lease còn hiệu lực).
3. Đường trực tiếp (playwright snapshot/click/evaluate ngoài eye/adapter, CDP tự connect, arbitrary JS) = **BYPASS, Gateway từ chối tại runtime** (`deny_direct_browser`, test `test_no_direct_browser.py`).

Hai transport thật:
- **CDP local** (`runtime.py::ManagedChromeSession` + `session_manager.py` + `live_chrome.py`): `connect_over_cdp` tới Chrome có sẵn (Profile 20), không launch, không new tab, không auto-reconnect.
- **Extension Bridge** (`bridge_transport.py`, base `http://127.0.0.1:18767`): 7 read specs (`title/meta/text-limited/actor-login/video-identity/feed-video/search-videos`) + 1 `navigate` — TikTok-only allowlist, credential separation (backend key tạo request, extension thực thi).

Kết luận 1 dòng: **Browser automation = runtime thật nhưng bị khóa chặt (1 tab/platform, reuse-only, read-first, account-bound WRITE, UNKNOWN không replay); thao tác làm được = read/observe + navigate có gate + form/composer fill + upload file + submit 1-click có ack + TikTok engage; screenshot/download/scrape tự do/human-takeover backend đều KHÔNG tồn tại.**

## 2. Danh sách khả năng (15 mục)

### 2.1 Browser session / CDP connection (IMPLEMENTED + TESTED, local-only)

- Source Evidence:
  - `runtime.py:202-213` — `BrowserRuntime.open(connect, endpoint, database)`: đúng 1 kết nối CDP tới Chrome có sẵn; mất kết nối → `WAITING_CONFIRMATION`, không tự reconnect loop.
  - `runtime.py:495-554` — `ManagedChromeSession`: 1 đường truy cập Chrome duy nhất cả batch; `CONNECT_ONCE` (test assert đúng 1 `connect_over_cdp`); `close()` = disconnect CDP, KHÔNG tắt Chrome.
  - `session_manager.py:206-235` — `ensure_session()`: inspect CONNECTED (port-file + `/json/version` + profile dir) rồi mới `connect(endpoint)`; TOCTOU-safe (truyền endpoint đã verify).
  - `live_chrome.py:33-57` — `connect_over_cdp()`: Playwright optional; thiếu → `PLAYWRIGHT_MISSING`; Chrome chưa bật remote-debugging → `CDP_UNAVAILABLE`, không tự mở browser thay thế.
- Đánh giá: session thật, nhưng **không launch browser, không headless farm, không multi-instance** — chỉ gắn vào Chrome user đang mở.

### 2.2 Profile management / binding (IMPLEMENTED — verify bằng chứng thật)

- Source Evidence:
  - `runtime.py:245-279` — `bind_profile(user_data_dir, profile_directory)`: verify qua `chrome://version` + `eye.profile_path_record` (`#profile_path`); regex `Default|Profile \d{1,5}`; sai → `ProfileUnverified`, không suy đoán từ default context.
  - `session_manager.py:51-87` — `check_process()` (tasklist + wmic cmdline, read-only, không taskkill), `check_profile_dir()`, `inspect_session()` (port-file → port mở → `/json/version` → profile dir → process).
  - `runtime.py:341-363` — `acquire_tab` đòi đúng 1 verified profile bound đúng instance; legacy/khác instance → `PROFILE_UNVERIFIED`.
- Đánh giá: profile = **verify-only, mặc định Profile 20**; không tạo/copy/switch profile, không isolated context per task.

### 2.3 Tab management — open/close/list (REUSE-ONLY, cấm tạo tab mới)

- Source Evidence:
  - `runtime.py:339-429` — `acquire_tab()`: rank reuse (exact_url, channel, flag, lastUsedAt); tab khớp đang leased → `TabBusy` (không tạo tab trùng); hết candidate → `TAB_REQUIRED_OPEN_FIRST` ("mở sẵn 1 tab... connector không tự tạo (new_page) hay navigate tab mới").
  - `live_chrome.py:119-170` — `register_live_tab()`: luật 1-tab/platform — platform đã có tab open thì reuse đúng tab đó, kể cả khi URL yêu cầu khác; chưa có → `TAB_REQUIRED_OPEN_FIRST`.
  - `session_manager.py:238-256` — `list_registered_tabs()` (chỉ đọc store, không chạm browser) + `reuse_or_open_tab()` (thiếu → không tự tạo).
- Đánh giá: **open/new tab = ABSENT (bị cấm bởi thiết kế)**; close tab cũng không có API (chỉ `release` lease + `close` session = disconnect CDP). List = store records, không phải CDP targets live.

### 2.4 Managed tabs + single-owner lease (IMPLEMENTED + TESTED)

- Source Evidence:
  - `lease_store.py:34-107` — SQLite store: 1 resource đúng 1 owner (`BEGIN IMMEDIATE` + PRIMARY KEY), fence tăng mỗi acquire, token_hash xác thực, TTL 1–1800s (default 180).
  - `runtime.py:155-183` — `AcquiredTab`: `renew()` (hết → `WorkerStopped`, không replay), `read()`, `navigate()`, `release()`.
  - `runtime.py:419-426` — `saw_busy` → `TabBusy`; `saw_protected` → `TabProtected`; `gateway.py:274-313` — `write_via_adapter` kiểm lease lại sau click (hết quyền giữa lúc bấm → receipt bỏ, giữ UNKNOWN).
- Đánh giá: lease là **cơ chế thật, có test** (`test_browser_single_owner.py`, `test_browser_gateway.py`, `test_browser_m1.py`); 1 tab 1 owner tại 1 thời điểm, hết quyền worker dừng.

### 2.5 Page / DOM interaction — click / type / fill (CHỈ qua LivePage adapter, eye-first)

- Source Evidence:
  - `adapters/live.py:100-237` — `fill_composer()`: mở composer (`COMPOSER_OPEN`) → điền text (`box.fill` / `press_sequentially`) → `set_input_files` → tìm nút submit; **ưu tiên selector mắt đã xác nhận** (`composer_state`), sai thì `FAILED_BEFORE_POST` thay vì duyệt full bảng.
  - `adapters/live.py:240-323` — `click_once_and_wait_ack()`: **1 click duy nhất** + ack 3 đường (toast/mạng/composer-closed); không ack → `LiveChromeError`, UNKNOWN, never replay.
  - `adapters/live.py:338-390` — `_pre_submit` per-platform: TikTok (goto studio upload + set_input_files + fill caption), Facebook (video input + Next x2), Instagram (new-post + video input).
  - `adapters/interaction_fix.py:17-51` — bảng fix click/post per-platform (evaluate JS click, browser_click-icon, enter-dispatch, js-click-then-verify-gone).
  - `adapters/live.py:548-731` — `_engage_tiktok()`: view (mouse.wheel) / like / repost / comment (fill + Post + eye verify lại) / follow — mắt đọc nút trước (`engage_records`), chỉ bấm selector mắt xác nhận visible+enabled.
- Đánh giá: click/type **tồn tại nhưng bị giới hạn**: chỉ composer/submit/engage flows đã port selector; **không có click/type tự do** (arbitrary selector/action bị cấm — xem 2.14). `BrowserUseAdapter.automate()` (`integrations/browser_use.py:96-117`) nhận `actions: list[str]` nhưng driver ngoài, không wire vào Gateway (xem 2.15).

### 2.6 Navigation / goto (IMPLEMENTED, có gate + guard)

- Source Evidence:
  - `runtime.py:461-491` — `navigate_tab()`: verify actor trước + inspect upload/dirty/flagWatch (`TabProtected`) + eye `tab_state` trước navigate + `goto(domcontentloaded, 45s)` + verify actor sau + origin check.
  - `gateway.py:618-657` + `bridge_transport.py:235-294` — `navigate_via_bridge()`: điểm vào duy nhất qua Bridge; URL chỉ trong allowlist TikTok (`NAVIGATE_URL_PREFIXES`); sau navigate verify observation khớp target (`NAVIGATE_MISMATCH` nếu lệch; search so `q` thay vì URL tuyệt đối).
  - `gateway.py:154-158` — `check_write_gate`: tab navigate đi nơi khác sau khi mắt đọc → `TAB_ORIGIN_CHANGED`, mắt đọc lại.
- Đánh giá: navigate thật (cả CDP lẫn Bridge), nhưng **origin-gated + protected-tab guard + post-navigate verify**; không có back/forward/reload API riêng.

### 2.7 Screenshot / viewport capture (ABSENT ở browser runtime)

- Source Evidence: grep `screenshot` trong `miro/browser/` = 0 hit; trong `miro/adapters/` = 0 hit; trong `miro/eye/` = 0 hit. Hit duy nhất là `miro/desktop/backend.py:33-34` (`READ_CMDS` có `"screenshot"`) — thuộc **desktop control, không phải browser runtime**.
  - Eye thay thế bằng `tab_state` (`eye/__init__.py:591-613`: url + title + text preview 2000 chars, không pixel).
- Đánh giá: **screenshot = ABSENT**. Không chụp màn hình tab, không viewport bytes, không visual diff.

### 2.8 Scraping / content extraction (READ-ONLY, schema cố định)

- Source Evidence:
  - `runtime.py:431-459` — `read_tab(max_chars 1–20000)`: verify actor trước + sau, eye `tab_state`, lease check kép, `TAB_CHANGED_DURING_READ` nếu tab đổi giữa lúc đọc.
  - `live_chrome.py:173-216` — `read_url_once()`: open → bind → register → acquire → read → release → disconnect; CLI chỉ in text (`--max-chars`).
  - `bridge_transport.py:24-39` — read specs `title/meta/text-limited` (+ TikTok identity specs); `clean_observation()` cắt 2000 chars, từ chối field lạ (`BAD_RESULT`).
  - `observation.py:20-116` — `ALLOWED_READ_OPS = text/title/url/attr-safe/count`; locator hẹp (`role/testid/css/text`, cấm `evaluate/javascript:/<script/fetch/...`).
- Đánh giá: scrape = **text/title/url có giới hạn**, không CSS-selector scrape tự do, không table/structured extraction generic, không crawl/pagination.

### 2.9 Observation / eye collectors (IMPLEMENTED — mắt duy nhất)

- Source Evidence:
  - `eye/__init__.py:456-493` — `EYE_COVERAGE`: threads / facebook / tiktok (7 collectors) / instagram / youtube (API read-back) / shopee / chatgpt / flow / desktop.
  - Collectors thật: `tiktok_video_record`, `tiktok_feed_video_record` (anchor `/video/` đầu tiên trong feed), `tiktok_search_record` (per-record scope DOM riêng, không gộp innerText), `tiktok_profile_record`, `tiktok_actor_record` + `evaluate_actor_signals` (3 tín hiệu cùng DOM mới CLAIMED), `tiktok_comment_records`, `threads::collect_post_records` (2-pattern locator, dedup post_id, tag `#dub6số`, has_video trong article), `facebook_reel_record`, `instagram_reel_record`, `shopee_product_record`, `chatgpt_conversation_record`, `flow_video_record`, `composer_state` (ô nhập + nút submit + file input), `ack_state` (toast Posted/đã đăng/published), `upload_state` (activeUpload/dirtyForm), `tab_state`, `profile_path_record`, desktop `desktop_window_record`/`desktop_doc_record`.
  - `gateway.py:198-271` — `read_via_eye()`: acquire → verify actor → eye_fn → race-check (lease/tab-navigate/actor đổi giữa lúc đọc → bỏ evidence) → Evidence rea-eye.
- Đánh giá: observation là **phần hoàn thiện nhất** của browser stack; mọi READ sản xuất đều qua đây. Bridge variants: `read_actor_via_bridge` (tối đa ACTOR_CLAIMED, VERIFIED cần kênh độc lập — BLOCKED), `read_video_via_bridge`, `read_feed_video_via_bridge`, `read_search_via_bridge`, `read_current_url_via_bridge`.

### 2.10 Form filling — composer/upload/product fields (IMPLEMENTED per-platform, không generic)

- Source Evidence:
  - `adapters/live.py:42-74` — selector tables `TEXT_BOX` / `POST_BUTTON` cho 7 key (threads/facebook/tiktok/instagram/shopee/chatgpt/flow); facebook/instagram/tiktok `COMPOSER_OPEN` và `POST_BUTTON` rỗng → flows đặc thù qua `_pre_submit` thay vì composer chung.
  - `adapters/live.py:522-541` — `_submit_shopee`: fill tên/giá/kho/mô tả + `click_once_and_wait_ack`.
  - `eye/__init__.py:533-566` — `composer_state()`: import selector từ `adapters.live` (mắt đọc, tay dùng lại đúng selector).
- Đánh giá: form fill **chỉ cho các form đã port** (post composer, Shopee product, ChatGPT prompt, Flow describe); không có fill form web tổng quát, không select/dropdown/checkbox/date-picker API, không multi-step wizard.

### 2.11 Upload / download / file handling (UPLOAD thật, DOWNLOAD browser = ABSENT)

- Source Evidence (upload — thật):
  - `adapters/live.py:178-182, 351-352, 365-366, 385-389` — `set_input_files(path)` cho TikTok/Facebook/Instagram/Threads (`media_path`/`local_path` từ req item).
  - `eye/__init__.py:412-453` — `upload_state()`: mắt phát hiện `input[type=file]` có files / `__miroUploadActive` / `onbeforeunload`; runtime guard `TabProtected` cấm navigate/submit khi upload đang chạy (`runtime.py:288-298, 467-471`).
- Source Evidence (download — vắng):
  - `adapters/flow.py:6` có `download_one via yt-dlp/playwright fetch` — thuộc **video acquisition cho Flow, không phải browser download API** (không qua Gateway, không gắn tab/lease).
  - Không có `download` event handler, save-as, hay `expect_download` nào trong `miro/browser/` hay `adapters/live.py`.
- Đánh giá: **upload file vào composer = IMPLEMENTED** (Playwright `set_input_files`); **download từ web qua browser = ABSENT**.

### 2.12 Session persistence / auth context reuse (REUSE Chrome profile thật, không session store riêng)

- Source Evidence:
  - Không có cookie jar, storage state export/import, hay session file nào trong `miro/browser/` (grep `cookie|storage_state|localStorage` trong browser/ = 0 hit có nghĩa; `threads_actor` ghi rõ "Không đọc cookie/storage, không click" — `live_chrome.py:60-67`).
  - Persistence duy nhất = **Chrome Profile 20 thật của user** (login giữ trong profile của Chrome, agent reuse qua `bind_profile` mỗi session) + `LeaseStore` SQLite (`var/*.sqlite`) lưu tab records/leases (không lưu credential).
  - `tasks/bridge_config.py:1-70` — Bridge credentials (`MIRO_BRIDGE_*` env + `.miro-runtime/bridge-trusted.json`), session/token/backend-key separation.
- Đánh giá: **không có auth-context manager** (không login automation, không refresh token, không multi-account switch — sai account = `WORKER_STOPPED: ACCOUNT_MISMATCH`).

### 2.13 Authorization — trusted context + approval gate (IMPLEMENTED, fail-closed tuyệt đối)

- Source Evidence:
  - `gateway.py:57-195` — `check_write_gate()`: resolver `write_task_context` do trusted task service cài (không resolver → WRITE disabled mặc định); auth phải khớp trusted state từng trường (task_id/scope/revision/fingerprint); approval khớp auth (task/scope/revision/fingerprint); destination/account khớp; actor verify kép (evidence actor == actor live == expectedAccount); lease còn hiệu lực.
  - `threads/worker.py:86-160` — `ThreadsWorker.run_batch`: dry-run mặc định (`allow_post=False` → reconcile-only); post cần `allow_post=True` + `check_approval` per-intent; `DUPLICATE_TAGS` dừng cả batch.
  - `research/multimodal.py:1-46` — media-analysis KHÔNG BAO GIỜ là Evidence ghi (Gateway từ chối `EVIDENCE_INVALID` nếu provenance là media-analysis).
- Đánh giá: authorization là **phần cứng nhất** của stack (không env bypass, không `actor=""`, không system lane); giá phải trả là WRITE production hiện **mặc định disabled** (chưa wire resolver — `gateway.py:67-69`).

### 2.14 Action policies — cho phép/cấm gì (ENFORCED tại runtime + test)

- Source Evidence:
  - Cho phép: read/observe (eye), navigate có gate, composer fill + 1-click submit + ack, TikTok engage (view/like/repost/comment/follow), upload file vào composer, Bridge read/navigate TikTok.
  - Cấm (fail-closed): tạo tab mới (`TAB_REQUIRED_OPEN_FIRST`), navigate tab protected (`TabProtected`), arbitrary evaluate/DOM query (`deny_direct_browser` → `BYPASS_DENIED`; `observation.py:34-71` deny `LOCATOR_EVALUATE_DENIED`/`READ_SPEC_DENIED`), WRITE không approval/auth/actor (`WRITE_DENIED`/`AUTH_REQUIRED`/…), replay sau UNKNOWN (`write_via_adapter:311-313` → `UNCONFIRMED_NO_REPLAY`; LivePage ack-fail → raise, không retry), reconnect loop (`BROWSER_DISCONNECTED`, không replay).
  - `threads_page.py:63-66` — `ManagedThreadsPage.submit()` raise thẳng ("chưa đấu dây") — worker Threads production hiện **read-only/reconcile** cho đến khi có adapter submit thật.
- Đánh giá: policy **thực thi bằng code + test**, không chỉ tài liệu. Hệ quả: nhiều WRITE path ở trạng thái "đấu dây nhưng khóa" (Threads submit, YouTube API read-back hint).

### 2.15 Agent/Frontend → Runtime wiring + human takeover (WIRED một phần; takeover = FE mock)

- Source Evidence (wired thật):
  - `research/multimodal.py:144-153` — agent thật gọi `gateway.read_via_eye()` (Agent → Gateway → eye → URL cross-check → media acquisition → rea-video → research summary).
  - `tasks/service.py:473-493, 915` — task service gọi Bridge read/navigate qua Gateway (authorization + backend key), lease validate, STOP giữa chừng → hủy request (`cancel_read`).
  - `main.py:211` — `app.state.threads_browser = None` ("gắn ManagedChromeSession/browser thật khi chạy live") → **chưa wire mặc định**.
  - Không có browser router riêng trong `main.py:150-161` (health/tasks/renders/publisher/threads/platforms/studio/projects/desktop/schedule/research/connections — **không `/browser` route**).
  - `integrations/browser_use.py:44-117` — `BrowserUseAdapter` (tabs/bind/read/automate) với driver inject, **không import Gateway**, không gọi `read_via_eye`/`write_via_adapter` — là adapter research/browser-use độc lập, chưa đấu vào luồng Gateway.
- Source Evidence (takeover — FE scenario only):
  - `BrowserPage.tsx:76-122` — ghi rõ READ-ONLY: nút quét chỉ toast giải thích, "chưa có phiên gateway BE thật (127.0.0.1:18767) — chưa xác minh, không tạo receipt"; `runManualEyeTool` chỉ setTimeout + toast.
  - `BrowserPage.tsx:56-57, 188-197`, `LiveWorkspacePage.tsx:29-30, 310-316` — `requestHumanTakeover` / `acknowledgeAndReturnToAgent` từ `useMiroScenario()` (`kans377-scenario.ts:2686-2699`) — **state machine frontend** (`taskMachine.ts:70-77`: ai_controlled → takeover_requested → transferring_control), không có backend endpoint chuyển lease/quyền tab cho người.
  - `tasks-live/page.tsx:35-75` — tasks-live gửi message qua `useRunMessage` (route job + evidence flag), TAB_UNKNOWN → NEEDS_ATTENTION, không bấm gửi lặp — là task route, không phải browser takeover.
- Đánh giá: agent→runtime **đấu dây ở research/task service, chưa có public browser API**; browser UI là **prototype giám sát/quan sát**; human takeover là **ownership banner FE** (pause agent + banner bàn giao), không có cơ chế backend chuyển giao tab/lease.

## 3. Capability Inventory (field đầy đủ)

| # | Capability | Status | Source Evidence | Exposed (API/UI) | Integrated (caller thật) | Tested | Runtime Verified |
|---|-----------|--------|-----------------|------------------|--------------------------|--------|------------------|
| 1 | CDP session open/close (1 connect/batch, không launch) | IMPLEMENTED | `runtime.py:202-213` `open()`, `:225-228` `disconnect()`, `:495-554` `ManagedChromeSession`; `live_chrome.py:33-57` | KHÔNG (không router `/browser`; `main.py:211` `threads_browser=None`) | PARTIAL (`multimodal.py`, `tasks/service.py` qua Bridge; `live_chrome.read_url_once` CLI) | CÓ (`test_browser_gateway.py`, `test_browser_m1.py`, `test_browser_single_owner.py`) | KHÔNG (không bằng chứng live run trong repo) |
| 2 | Profile verify (chrome://version + #profile_path, Profile 20) | IMPLEMENTED | `runtime.py:245-279`; `eye/__init__.py:616-623`; `session_manager.py:51-175` | KHÔNG (BE internal) | CÓ (`read_url_once`, `ensure_session`) | CÓ (gateway/m1 tests) | KHÔNG |
| 3 | Tab acquire reuse-only (rank + TabBusy, cấm new tab) | IMPLEMENTED | `runtime.py:339-429`; `live_chrome.py:119-170`; `session_manager.py:246-256` | KHÔNG | CÓ (mọi `read_via_eye`/`write_via_adapter`) | CÓ | KHÔNG |
| 4 | Single-owner lease (SQLite fence/token/TTL, renew/release) | IMPLEMENTED | `lease_store.py:34-107`; `runtime.py:155-183` | KHÔNG | CÓ (Gateway + worker renew `ttl=300`) | CÓ (`test_browser_single_owner.py`) | KHÔNG |
| 5 | READ via eye → Evidence rea-eye (TTL 300s, race-check) | IMPLEMENTED | `gateway.py:198-271`; `eye/__init__.py` collectors; `observation.py` | PARTIAL (tasks-live evidence flag `co/khong`; không API read trực tiếp) | CÓ (`multimodal.py:153`, `tasks/service.py`) | CÓ | KHÔNG |
| 6 | Bridge transport (7 read specs + navigate, TikTok allowlist) | IMPLEMENTED | `bridge_transport.py:24-358`; `gateway.py:324-657` | KHÔNG (loopback `:18767`, BE-internal) | CÓ (`tasks/service.py:473-493, 915`) | PARTIAL (cần kiểm tra test bridge riêng) | KHÔNG |
| 7 | Navigate có gate (origin + protected-tab + post-verify) | IMPLEMENTED | `runtime.py:461-491`; `gateway.py:618-657`; `bridge_transport.py:235-294` | KHÔNG | CÓ (task Act-skip, `_engage_tiktok` goto, TikTok `_pre_submit` goto studio) | CÓ (một phần gateway tests) | KHÔNG |
| 8 | Click/type/fill composer + 1-click submit + ack 3 đường | IMPLEMENTED | `adapters/live.py:100-323` (`fill_composer`, `click_once_and_wait_ack`) | KHÔNG | PARTIAL (LivePage đấu dây; `threads_page.submit` raise "chưa đấu dây" → Threads worker read-only) | PARTIAL (live tests cần Chrome thật — kiểm tra riêng) | KHÔNG |
| 9 | Upload file vào composer (`set_input_files`) + upload guard | IMPLEMENTED | `adapters/live.py:178-182, 351-366, 385-389`; `eye/__init__.py:412-453`; `runtime.py:288-298` | KHÔNG | CÓ (TikTok/FB/IG/Threads paths) | PARTIAL | KHÔNG |
| 10 | TikTok engage (view/like/repost/comment/follow, eye-verify) | IMPLEMENTED | `adapters/live.py:548-753`; `eye/__init__.py:496-528` (`engage_records`) | KHÔNG | PARTIAL (`engage()` chỉ TikTok; platform khác `UNSUPPORTED_ENGAGE_*`) | PARTIAL | KHÔNG |
| 11 | Form fill tổng quát (generic web form) | ABSENT | Không symbol nào; `TEXT_BOX`/`POST_BUTTON` chỉ 7 key composer đã port; facebook/instagram/tiktok composer tables rỗng (`live.py:27-74`) | — | — | — | — |
| 12 | Screenshot / viewport capture (browser) | ABSENT | grep `screenshot` trong `browser/`+`adapters/`+`eye/` = 0 hit; chỉ `desktop/backend.py:33-34` (desktop, không phải browser) | — | — | — | — |
| 13 | Download từ web qua browser | ABSENT | Không download handler trong `browser/`/`live.py`; `flow.download_one` là yt-dlp acquisition, không qua Gateway/tab | — | — | — | — |
| 14 | Auth/session persistence (login automation, multi-account) | ABSENT | `live_chrome.py:60-67` "Không đọc cookie/storage"; sai account → `WORKER_STOPPED: ACCOUNT_MISMATCH` (`runtime.py:301-333`); persistence = Chrome Profile 20 của user | — | — | — | — |
| 15 | New tab / tab close API | ABSENT (cấm bởi thiết kế) | `TAB_REQUIRED_OPEN_FIRST` (`runtime.py:425-429`, `live_chrome.py:167-170`); close = session disconnect, không per-tab close | — | — | — | — |
| 16 | WRITE gate (trusted resolver + auth + approval + actor kép + lease) | IMPLEMENTED (mặc định disabled production) | `gateway.py:57-195`; `gateway.py:274-313` | KHÔNG | PARTIAL (chưa wire `write_task_context` production — `gateway.py:67-69`) | CÓ (8+ case deny trong `test_browser_gateway.py:144-365`) | KHÔNG |
| 17 | Account-bound WRITE (verify actor trước/sau, mismatch dừng worker) | IMPLEMENTED | `runtime.py:301-337`; `gateway.py:164-195`; `threads/worker.py:131-149` | KHÔNG | CÓ | CÓ | KHÔNG |
| 18 | UNKNOWN-giữ-không-replay + group reconcile | IMPLEMENTED | `gateway.py:311-313`; `live.py:317-323`; `threads/worker.py:161-217` (dừng submit sau ack mơ hồ đầu tiên + Phase B 1 pass) | PARTIAL (tasks-live hiển thị UNKNOWN/reconcile) | CÓ (ThreadsWorker) | CÓ | KHÔNG |
| 19 | Human takeover (backend chuyển giao tab/lease) | ABSENT (FE mock only) | `BrowserPage.tsx:76-122` READ-ONLY; `taskMachine.ts:70-77` + `kans377-scenario.ts:2686-2699` state machine FE; không endpoint BE nào chuyển lease | PROTOTYPE UI (banner + nút bàn giao) | KHÔNG | FE unit (`taskMachine.test.ts`) — không phải BE | KHÔNG |
| 20 | Browser UI giám sát (profiles/tabs/eye-scan demo) | PROTOTYPE | `app/browser/page.tsx:1-13`, `[profileId]/page.tsx:1-17`, `BrowserPage.tsx:1-150+` (FourDimStateBar, ownership banner, eye-scan toast) | CÓ (routes `/browser`, `/browser/[profileId]`) | KHÔNG (scenario mock, chưa fetch BE) | KHÔNG tìm thấy test FE browser | KHÔNG |
| 21 | Agent → browser entry (multimodal read, task Bridge act) | INTEGRATED (read/navigate) | `research/multimodal.py:144-153`; `tasks/service.py:473-493, 915`; `tasks/bridge_config.py:1-70` | QUA task/research API (không API browser trực tiếp) | CÓ | PARTIAL | KHÔNG |
| 22 | `BrowserUseAdapter` automate (actions list, browser-use) | IMPLEMENTED (độc lập, chưa qua Gateway) | `integrations/browser_use.py:44-117`; `__init__.py:19` (nguồn research/repos/browser-use) | KHÔNG (adapter nội bộ, driver inject) | KHÔNG (không caller nào trong `apps/` gọi `.automate()` qua Gateway) | KHÔNG tìm thấy test | KHÔNG |
| 23 | Scraping cấu trúc (table/pagination/crawl) | ABSENT | Chỉ `tab_state` text 2000 chars + read specs cố định; không crawler/pager | — | — | — | — |
| 24 | YouTube upload qua browser | DELEGATED (API, không DOM) | `live.py:484-492` → `youtube_api.upload_video`; eye = API read-back (`eye/__init__.py:357-360`) | QUA adapter youtube | PARTIAL | PARTIAL | KHÔNG |

Trạng thái dùng trong bảng: IMPLEMENTED = code thật tồn tại; PROTOTYPE = UI/mock; ABSENT = không có; PARTIAL = một phần. EXPOSED = có API route/UI gọi được; INTEGRATED = có caller production thật; TESTED = có test trong repo; RUNTIME VERIFIED = có bằng chứng chạy live (không mục nào đạt — không log/artifact live run nào trong repo).

## 4. Thao tác làm được — kết luận chính xác

**Làm được (code thật, qua Gateway):**
1. Gắn Chrome có sẵn qua CDP (1 connect/batch) + verify Profile 20 bằng `chrome://version`.
2. Tái dùng tab duy nhất/platform (rank exact_url/channel/flag); lease single-owner có fence/TTL.
3. Đọc tab → Evidence rea-eye (url/title/text ≤20000 chars) với verify actor kép + race-check.
4. Đọc qua Extension Bridge: title/meta/text + actor-login (tối đa CLAIMED) + video-identity/feed-video/search-videos + current-url.
5. Navigate qua CDP (`navigate_tab`) và qua Bridge (TikTok allowlist, verify sau navigate).
6. Điền composer + attach file upload + bấm submit 1 lần + ack (toast/network/composer-closed); UNKNOWN thì giữ, không replay.
7. TikTok engage: view/like/repost/comment (eye verify lại sau Post)/follow — nút nào mắt thấy mới bấm.
8. Shopee product fill (tên/giá/kho/mô tả) + ChatGPT prompt send + Flow generate + YouTube upload qua API.
9. Guard: TabProtected (upload/form-dirty/flag-watch cấm navigate), TAB_ORIGIN_CHANGED, ACCOUNT_MISMATCH dừng worker.
10. Authorization: trusted-resolver + auth/approval binding + actor kép + lease — fail-closed toàn tuyến.

**Không làm được (ABSENT hoặc bị cấm):**
1. Mở tab mới / đóng tab / tạo browser context / multi-instance.
2. Click/type/evaluate tự do với selector tùy ý (BYPASS_DENIED).
3. Screenshot, download qua browser, scrape cấu trúc/crawl.
4. Login automation, cookie/storage quản lý, chuyển account (sai account = dừng worker).
5. Human takeover backend (chỉ banner FE), public `/browser` API (không tồn tại), `BrowserUseAdapter.automate` qua Gateway (chưa đấu dây).
6. WRITE production mặc định disabled (chưa wire `write_task_context`); Threads `submit` production raise "chưa đấu dây" — worker chạy read-only/reconcile.

## 5. Coverage Report (trung thực)

- Đã đọc trực tiếp (source evidence đầy đủ): `browser/` 9/9 file (`gateway.py` toàn bộ 657 dòng, `runtime.py` 554 dòng, `session_manager.py` 256 dòng, `bridge_transport.py` 358 dòng, `observation.py` 143 dòng, `live_chrome.py` 261 dòng, `threads_page.py` 89 dòng, `errors.py`, `lease_store.py` phần lease), `eye/__init__.py` toàn bộ 646 dòng + `eye/threads.py` 189 dòng, `adapters/live.py` toàn bộ 761 dòng + `interaction_fix.py`, `integrations/browser_use.py` 117 dòng, `threads/worker.py` 250+ dòng, `research/multimodal.py` (đầu), `tasks/service.py` + `bridge_config.py` (vùng bridge), `BrowserPage.tsx` (đầu + takeover wiring), `app/browser/*`, `tasks-live/page.tsx` (đầu).
- Chưa đọc sâu (ghi rõ, không tuyên bố): `eye/freelance.py` (ngoài phạm vi browser chính), `desktop/act.py` + `backend.py` (chỉ grep đối chiếu screenshot/click desktop), `adapters/tiktok.py`/`facebook.py`/`instagram.py`/`shopee.py`/`chatgpt.py`/`flow.py` (chỉ docstring/flow liên quan), `tasks/router.py` full (chỉ vùng bridge), toàn bộ `tests/test_browser_*.py` chi tiết từng assert (đã grep wiring), FE `LiveWorkspacePage` full.
- Không runtime verify: không khởi động Chrome/Bridge/BE, không chạy test, không live-read — mọi "IMPLEMENTED" nghĩa là code tồn tại trong source, không phải đã chạy đạt.
- Mâu thuẫn/giới hạn ghi nhận: (a) `main.py:211` `threads_browser=None` — runtime chưa gắn mặc định; (b) không `/browser` router — browser không có public API; (c) `write_task_context` chưa wire — WRITE production disabled; (d) `threads_page.submit` raise — Threads worker hiện read-only; (e) Bridge TikTok-only — các platform khác chỉ CDP local; (f) `BrowserUseAdapter` đứng ngoài Gateway — 2 đường automation song song chưa hợp nhất.
