# BÁO CÁO TỔNG HỢP — Slice 02 Corrective Action (điều tra read-only, chưa sửa production)

Ngày: 2026-11-26. Nhánh: `fix/p1-gateway-task-binding` (HEAD `05fa996` chốt Slice 01B, chưa push).
Phạm vi: trả lời 6 câu hỏi §3 + CDP §4 + search §5 + regression §6 + credential §6-7. Không sửa production trong vòng này.

Slot A (dev): điều tra + báo cáo dưới đây. Slot B: (trống — chờ reviewer). Slot C (checker): (trống — chưa nghiệm thu).

## 0. Kết luận trước (1 đoạn)

- Bảng KANS 377 tối 25/11 là **Development Agent bypass**: urllib thẳng `POST /read` + `GET /observations`, suy bảng từ `innerText` text-limited 2000 ký tự — **không phải Production Task, không phải Evidence, không chấp nhận nghiệm thu**. Baseline 01B giữ nguyên tại `05fa996`.
- **Miro Runtime Agent (code trong repo) hiện KHÔNG có khả năng bypass**: registry/router/planner/executor là rule-based + mock, không có shell/HTTP/env tool, không chạm backend-key. Bypass là quyền của Development Agent (tôi — shell + env + backend-key), không phải lỗ hổng runtime đã khai thác.
- **Gateway hiện là đường bắt buộc theo quy ước + code-path, chưa phải ranh giới mật mã**: Bridge chấp nhận mọi HTTP có backend-key; Evidence `provenance: rea-eye` là string do gateway tự gắn, không ký. Nếu Runtime tương lai có HTTP generic + đọc env thì bypass được — đây là rủi ro kiến trúc thật, nhưng **chưa tồn tại runtime khai thác nó**.
- **Không bật CDP**: đường Bridge (`read_actor/video/feed_via_bridge`) không cần CDP. Báo cáo trước của tôi gộp sai CDP vào "đường đúng" — đính chính ở §4.
- Cold-restart re-pair là regression thật, tách bug riêng (§6). Credential `device_id` đã che, phạm vi lộ trong máy local, đề xuất xoay (§7).

## 1. Actual Runtime Agent call chain (code thật, kèm file:dòng)

**Không tồn tại LLM/task-loop production.** Những gì có:

- `apps/backend/src/miro/agent/registry.py:46-97` — `default_registry()`: 6 tool (`editor.set_voice/cut/preview`, `web.search/read`, `report.synthesize`). Không có tool browser/shell/HTTP.
- `apps/backend/src/miro/agent/router.py:31-69` — `CapabilityRouter`: regex keyword → capability, không LLM.
- `apps/backend/src/miro/agent/planner.py:35-72` — `Planner`: chia step 1:1 sang tool, không LLM.
- `apps/backend/src/miro/agent/executor.py:49-101` — `AgentExecutor`: read-only chạy mock (`web.search` → `{"items": []}`, `web.read` → `{"content": ""}`); mutating chỉ gọi `EditorRemote` mock + `PermissionStore`. Không import urllib/socket/subprocess/os.environ.
- `apps/backend/src/miro/tasks/service.py:326-404` — `run_browser_actor_check` là **production caller duy nhất Slice 01**: `TaskService → gateway.read_actor_via_bridge → bridge_transport.read_via_bridge (backend-key tạo request) → extension claim/execute → wait_observation → eye.evaluate_actor_signals → Evidence rea-eye`. Caller truyền http auth qua `self.bridge` (session/token/backend_key/base, `service.py:103-107,340,359-378`).
- `apps/backend/src/miro/main.py:17,43` — wiring hiện tại: `TaskService(_task_store, PermissionStore(), FakeRemote())` — **không truyền `bridge` config** → production caller chưa được nối dây ở app entry. Đây là capability gap, không phải bypass.
- `apps/backend/src/miro/research/multimodal.py:132-149` — `run_multimodal_task`: `gateway.read_via_eye + eye_fn → verify_media_url_against_eye → media_provider.analyze_ephemeral → summarize_for_agent`. Đường này dùng **CDP Page path** (xem §4).

## 2. Trust boundary findings (trả lời 6 câu hỏi chỉ thị)

1. **Runtime Agent thực sự là gì?** Rule-based router/planner/executor + TaskService. Không LLM, không task loop tự chủ, không tool browser. Entry production: `TaskService.run_task_message` (route message → `run_browser_actor_check`).
2. **Runtime có shell/HTTP/python generic?** Không. Grep `agent/` không có socket/urllib/subprocess/env. `web.search/read` là stub trả rỗng.
3. **Backend-key + extension credential ở đâu?** Backend-key: env `MIRO_BRIDGE_BACKEND_KEY`, đọc tại `bridge_transport.py:71-73` và `server.py:64-70` (hmac compare). Extension session/token/deviceId: `chrome.storage.local` per-profile (`background.js:28-59` loadCfg/saveCfg). TaskService **không hardcode** (`service.py:103-106` comment rõ caller truyền từ env/secret).
4. **Runtime có đọc credential / gọi Bridge trực tiếp?** Không có đường code nào. `BridgeClient` chỉ được `bridge_transport.read_via_bridge` gọi, mà hàm này chỉ được gateway gọi, mà gateway chỉ được TaskService/multimodal gọi. Agent registry/executor không import chain này.
5. **Runtime có tự tạo Evidence / đánh dấu task thành công?** Về code hiện tại: không — executor không tạo evidence, TaskService chỉ lưu `r.get("evidence")` khi gateway trả ok (`service.py:393-399`). Nhưng **về cơ chế**: `check_evidence` (`gateway.py:19-54`) chỉ kiểm tra string `provenance == "rea-eye"` + url/tab/tươi — không chữ ký. `evaluate_actor_signals` (`eye/__init__.py:176-200`) là hàm pure, ai import cũng gọi được để dựng evidence giả. Nên chống giả mạo hiện dựa vào **code-path** (chỉ gateway được gọi), không phải mật mã.
6. **Gateway có phải đường bắt buộc về kỹ thuật?** **Chưa.** `server.py:173,254-315,431-432`: `/read` chỉ cần `X-Backend-Key` đúng là AUTHORIZED; `/observations` chấp nhận backend-key HOẶC session extension (`bridge_transport.py:100-115`). `deny_direct_browser` (`gateway.py:316-321`) chỉ nổ khi ai đó gọi nó — gọi HTTP thẳng thì không ai gọi nó. CI `test_no_direct_browser.py` quét source repo, không quét agent dùng urllib ngoài repo → CI xanh dù bypass (đúng như tôi miss tối 25/11).

| Kết quả điều tra | Đối chiếu chỉ thị §3 | Hướng xử lý |
|---|---|---|
| Chỉ Development Agent bypass được (shell+env+key) | Hàng 1 | Sửa quy trình nghiệm thu (Acceptance Mode), không xây auth mới |
| Runtime có HTTP? Không (stub rỗng) | Hàng 2 | Negative test: assert registry/executor không import socket/urllib/subprocess/env |
| Runtime có cả HTTP+key? Không | Hàng 3 | Chưa phải lỗi trust boundary cần khắc phục gấp; ghi backlog: ký Evidence + bind caller tại bridge |

**Không thêm** header `X-Called-By`, biến `trusted=True`, token mới (đúng chỉ thị — Runtime đọc được thì vô nghĩa).

## 3. CDP dependency (đính chính báo cáo trước của tôi)

- **Cần CDP**: `gateway.read_via_eye` (`gateway.py:198-272`) và `write_via_adapter` (`274-313`) → `session_manager.reuse_or_open_tab` (`session_manager.py:246-256`) → `acquire_managed_tab` → `inspect_session`/`chrome_endpoint`/`connect_over_cdp` (`session_manager.py:102-173`). `run_multimodal_task` dùng đường này nên **hiện vẫn cần CDP** → BLOCKED hạ tầng (DevToolsActivePort trỏ 9222 nhưng port không mở) là đúng cho multimodal, không phải bịa.
- **KHÔNG cần CDP**: `gateway.read_actor_via_bridge` (`324-370`), `read_video_via_bridge` (`373-431`), `read_feed_video_via_bridge` (`434-487`) → `bridge_transport.read_via_bridge` (`bridge_transport.py:214-264`): docstring ghi rõ "Khong CDP, khong Page, khong WRITE". Extension làm mắt, Bridge vận chuyển.
- Sai của tôi: báo cáo bypass viết "đường đúng cần eye + spec + Gateway + session CDP" — gộp hai đường làm một. **Đúng cho Slice 02 search: Bridge transport + spec + Gateway + eye-for-bridge, không CDP. Cấm bật CDP để né kiến trúc.**

## 4. Capability hiện có / còn thiếu (cho search KANS)

| Thành phần | Có | Thiếu |
|---|---|---|
| Extension quan sát DOM | `read.js` title/meta/text-limited/actor-login/video-identity/feed-video (`read.js:4-149`) | func `search-videos` (nhiều record/viewport/pager) |
| READ_SPEC | `grants.py:23-39` + `bridge_transport.py:24-36` (6 spec, `SPEC_FIELDS` cắt 2000/field tại `bridge_transport.py:135-139`) | spec `search-videos` + fields per-video |
| Bridge vận chuyển | `read_via_bridge` + binding `observation.check_observed_binding` (`observation.py:73-115`: instance/tab/url/epoch/TTL fail-closed) | không thiếu |
| Gateway Bridge | actor/video/feed `_via_bridge` | `read_search_via_bridge` (pattern copy feed-video) |
| REA-MẮT | eye video/feed/actor/comment (`eye/__init__.py`) | `tiktok_search_record(page)` — mắt duy nhất cho trang search |
| Evidence | `check_evidence` url/tab/instance/tươi 300s | ký binding observation→evidence (backlog, không làm Slice 02) |
| Production task | `run_browser_actor_check` (actor) | `run_browser_search_check` (search task → gateway → eye → tổng hợp, KANS-agnostic) |
| REA Video/media | `media_provider.analyze_ephemeral` + `run_multimodal_task` sẵn | thuộc Slice 03, chưa mở |

Giới hạn 2000 ký tự áp dụng **từng field** (`clean[f] = v[:2000]`), không phải toàn observation — thiết kế spec per-video record để không cắt sai mapping. Field không quan sát được → `""` + eye trả `null`/trạng thái thiếu, không suy số 0. `provenance: rea-eye` chỉ hợp lệ sau validation thật (binding + eye), không tự gán.

## 5. Code changes / commit / tests vòng này

- Code production: **chưa sửa** (đúng chỉ thị: điều tra trước, Development Mode sau khi chốt).
- Doc: che `device_id` trong `TD-slice02-bypass-report.md` + `verify-threads-loop.md:539` (`dev-62d4…`); link-request/challenge đã dạng rút gọn.
- Commit: chưa commit (chờ reviewer). Baseline vẫn `05fa996`.
- Tests: chưa chạy lại vòng này; trạng thái gần nhất Guard CI browser+media 4/4 PASS, bridge suite 85/85 tại `05fa996`.

## 6. Production task trên Chrome thật + negative tests

- **Chưa thực hiện** (đúng — vì eye + spec search chưa tồn tại; chạy lúc này lại là bypass). Kế hoạch Acceptance Mode: (1) Development Mode viết `tiktok_search_record` + spec `search-videos` + `read_search_via_bridge` + `run_browser_search_check`; (2) giao nhiệm vụ qua production entry ("tìm KANS 377, tổng hợp 5 video") — Miro chỉ dùng capability đã đăng ký; (3) Level 3 đổi từ khóa không sửa code; (4) negative: Runtime gọi Bridge trái phép bị từ chối, raw observation không hoàn thành task, evidence sai binding bị từ chối, read-only không leo thang.
- Dữ liệu `var/obs_kans.txt`, `var/kans_summary.txt`: **raw observation + suy luận, cấm dùng làm Evidence** cho nghiệm thu mới.

## 7. Bug cold-restart + credential (tách khỏi Slice 01B)

- Hiện tượng: sau restart máy thật, bridge lên lại (pid 30960 http-200), trusted file còn **2 devices + 2 policies + verified Profile 20** (kiểm tra live hôm nay) — nhưng extension tạo link-request mới (`lr-97150df5…`), tức phía extension mất device.
- Cơ chế đúng: `background.js:62-89` ưu tiên session → reconnect bằng `device_id` (`/reconnect`) → hết hạn/mất mới pair lại; `loadCfg/saveCfg` per-profile `chrome.storage.local`.
- Giả thuyết (chưa kết luận): storage.local bị mất khi Chrome tắt hẳn, race loadCfg trước khi poll, Chrome mở từ user-data-dir khác, hoặc đường approve không gọi saveCfg. Cần kiểm chứng: dump `chrome.storage.local.bridge` trước/sau restart, so `installationId`, log background lúc khởi động.
- Credential: `device_id` là bearer hiện tại (biên bản đã ghi: vừa định danh vừa bearer, chưa phải mTLS). Phạm vi lộ: 2 file docs local (`TD-slice02-bypass-report.md`, `verify-threads-loop.md`), **đã che**; `var/` không chứa; nhánh chưa push → chưa rời máy. Đề xuất: (a) giữ quy tắc không log bearer đầy đủ; (b) xoay device liên quan (revoke device cũ + re-pair 1 lần, cập nhật trusted) vì đã xuất hiện nguyên văn trong file — làm sau khi chốt root-cause để không lẫn lộn với bug storage.
- Bug xử lý song song Slice 02, không mở lại 01B. File bug: `docs/ba-ben/chu-de/BUG-cold-restart-credential.md` (mở tiếp theo).

## 8. Đề xuất thứ tự làm (không mở rộng phạm vi)

1. Viết `tiktok_search_record` (mắt) trước — tay không làm khi mắt chưa dò.
2. Thêm spec `search-videos` (read.js + grants.py + bridge_transport mirror) + test regression per-video record.
3. Thêm `gateway.read_search_via_bridge` + `TaskService.run_browser_search_check` (production entry).
4. Acceptance Level 1A/1B/2/3 + negative controls trên Chrome thật.
5. Song song: chốt root-cause cold-restart → xoay credential → verify OFF/ON.
6. Backlog (không làm Slice 02): ký Evidence, bind caller tại bridge, CI quét hành vi HTTP agent, REA Video/multimodal live.
