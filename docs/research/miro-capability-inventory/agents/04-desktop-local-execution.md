# Subagent 04 — Desktop, Computer Use & Local Execution Capability Inventory

- Branch: `ui/port-prototype-v2`, HEAD: `85bc426780c66887c518fdb241b19b0545dd73a4` (xác minh `git rev-parse` đầu phiên; `git status` không chạy được do pipe `head` trên PowerShell — không ảnh hưởng kết luận vì mọi claim đều đọc source trực tiếp)
- Phạm vi đọc: `apps/backend/src/miro/desktop/` (6 file), `apps/backend/src/miro/routers/desktop.py`, `apps/backend/src/miro/eye/__init__.py` (desktop collectors), `apps/backend/src/miro/workflows/notepad_pilot.py`, `apps/web/src/app/desktop/`, `apps/web/src/features/browser/BrowserPage.tsx` (Group J), `apps/web/src/lib/scenario/kans377-scenario.ts`, `windows/miro.py`, `repos/agent-desktop/AGENTS.md` (tham khảo)
- Nguyên tắc: phân biệt **IMPLEMENTED** (code Miro gọi được) vs **ALLOWLISTED-NHƯNG-CHƯA-CALLER** (nằm trong allowlist CLI nhưng không có caller Miro) vs **REFERENCE-ONLY** (chỉ tồn tại trong `repos/agent-desktop` hoặc mock UI)

## 1. Desktop automation — implemented boundary

**IMPLEMENTED.** `apps/backend/src/miro/desktop/act.py` là boundary duy nhất: `act()` thực hiện resolve window (title substring, first match) → resolve doc (tab role match, **đúng 1 match** nếu không STOP `DOC_NOT_UNIQUE_STOP`) → `dispatch_window` → verify read-back với newline normalisation (`act.py:37-41`, `act.py:131-217`). Action hợp lệ chỉ `read`/`write`/`append` (`act.py:176-179`); `doc=None` → `DOC_REQUIRED`, thiếu text → `TEXT_REQUIRED`, action lạ → `UNKNOWN_ACTION`. Mọi denied/stale/ambiguous **không bao giờ chạy backend op**.

## 2. Computer-use observation (screenshot / snapshot / find)

**IMPLEMENTED một phần, chia 3 tầng:**
- **Eye read-only (IMPLEMENTED):** `desktop_window_record` (`eye/__init__.py:628-638`, `list_windows` read-only, chưa click) và `desktop_doc_record` (`eye/__init__.py:641-646`, `find tab` read-only). `act.py:92` gọi `desktop_doc_record` trước click theo luật REA-mắt.
- **Backend passthrough (ALLOWLISTED, có caller):** `snapshot`, `find`, `get`, `is`, `screenshot`, `clipboard-get` nằm trong `ALLOWED_COMMANDS` (`backend.py:30-39`) và gọi được qua `run_cli()`; `snapshot`/`find`/`get value|states` có wrapper (`backend.py:152-197`), `screenshot`/`clipboard-get` **chỉ allowlist, không có wrapper/caller Miro**.
- **Pixel-level grounding (REFERENCE-ONLY):** không có code Miro nào parse screenshot pixel / accessibility tree trực tiếp; toàn bộ observation đi qua agent-desktop CLI. Mắt desktop hiện tại chỉ là `list_windows` + `find tab`, không có eye collector cho text control value, button state, menu.

## 3. Mouse / keyboard input

**ALLOWLISTED-NHƯNG-CHƯA-CALLER (trừ 2).** `ALLOWED_COMMANDS` mở: `click`, `type`, `set-value`, `clear`, `focus`, `select`, `toggle`, `check`, `uncheck`, `expand`, `collapse`, `scroll`, `scroll-to`, `press`, trong đó chỉ `click` (wrapper `backend.py:216-223`, dùng trong `ensure_selected_by_ref`) và `set-value`/`write` (`backend.py:200-213`, dùng trong act write-path) là **có caller thật**. `type`, `press`, `clear`, scroll/toggle/check… **không có caller nào trong Miro** (grep toàn `miro/` chỉ thấy định nghĩa allowlist). Held-input (`key-down/up`, `mouse-down/up`) thậm chí **không có trong allowlist** — khớp tuyên bố fail-closed của `repos/agent-desktop/AGENTS.md` (4 lệnh held-input fail closed trên macOS).

## 4. Window management & app lifecycle

**ALLOWLISTED-NHƯNG-CHƯA-CALLER.** `list-windows`, `list-apps`, `list-displays`, `list-surfaces`, `launch`, `close-app`, `focus-window`, `resize-window`, `move-window`, `minimize`, `maximize`, `restore` đều trong allowlist (`backend.py:30-39`) nhưng **không có wrapper function và không có caller Miro** — `act.py` chỉ dùng `list_windows` + `find`, `notepad_pilot.CliOps` chỉ dùng `list-windows`/`snapshot`/`set-value`/`get`. `session start/end` có wrapper (`backend.py:134-150`). Không có code Miro nào launch/close/resize/move app thật.

## 5. Local file, shell / terminal, process execution, sandbox

**KHÔNG IMPLEMENTED cho desktop-task (fail-closed theo thiết kế).**
- `miro/desktop/*` không import `os.system`, `pty`, shell tool, file-write tool nào; `dispatch.py` chỉ dùng `msvcrt.locking` cho file lock.
- `subprocess` duy nhất trong boundary desktop là `backend.py:110` (`subprocess.run([BIN] + args)` — spawn agent-desktop CLI) và `backend.py:59` (`icacls` khóa quyền state dir).
- `windows/miro.py` là launcher service (spawn BE/FE/worker, `terminate_owned` dùng `taskkill` — `miro.py:180-199`) — **quản trị process của chính Miro, không phải năng lực desktop automation** cho agent task.
- **Không có sandbox module**: không namespace/jail, không policy giới hạn đường dẫn, không redaction ngoài `scrubbed_env()` xóa `API_KEY/SECRET/TOKEN/PASSWORD/COOKIE` khỏi env con (`backend.py:68-78`).
- Grep `routers/` cho `shell|terminal|process|exec|pty` trả về 0 router desktop liên quan (chỉ match `local_rules` của studio).

## 6. Permission boundaries & human control (IMPLEMENTED — điểm mạnh nhất)

1. **Epoch gate:** `gate.py:87-98` — worker chỉ được chạy khi `worker_epoch == current epoch`; `transfer_job` bump epoch (`gate.py:70-84`). Stale worker bị deny ngay cả khi text không đổi (pilot gọi gate trước dedup — `notepad_pilot.py:141-144`).
2. **Dispatch lock 2 tầng:** `dispatch_window` giữ `base/dispatch.lock` + `window-<id>.lock` theo thứ tự cố định, mặc định window-lock dir là state-dir **chung** để 2 job chung cửa sổ Notepad vẫn serialize (`dispatch.py:114-130`, D1).
3. **Double-check hold:** `hold_before_op` re-read epoch trong lock trước khi chạy op (`dispatch.py:94-101`, `137-145`).
4. **Closed allowlist:** command ngoài `ALLOWED_COMMANDS` → `COMMAND_NOT_ALLOWED`, không spawn (`backend.py:105-106`).
5. **Fail-closed CLI:** BIN mặc định `C:\nvm4w\nodejs\node_modules\agent-desktop\bin\agent-desktop-win32-x64.exe` (`backend.py:21-27`); CLI thiếu → `CLI_UNAVAILABLE` → router trả 503, không crash server (`routers/desktop.py:55-59, 84-85`).
6. **Receipt bất biến:** `receipt-<run>.json` mỗi run, `cache_stale` không ghi receipt (`dispatch.py:147-152`); denied ghi `denied-<run>.json`.
7. **D2 select-tab:** trước mọi write, `ensure_selected_by_ref` probe `get_states` tối đa 4 lần (2 lần headed fallback) + re-observe (`act.py:77-113`).
8. **State-dir ACL:** `ensure_state_dir` chạy `icacls` giới hạn user/SYSTEM/Administrators (`backend.py:54-65`).
9. **Human control ở UI: MOCK.** Badge `Human Override` / `ownership_acknowledged` trong `BrowserPage.tsx:616-641` render từ `INITIAL_DESKTOP_WINDOWS` tĩnh — không nối với gate/transfer thật.

## 7. Eye / verify discipline (IMPLEMENTED cho desktop)

`eye/__init__.py:491-492` đăng ký `desktop_window_record` + `desktop_doc_record` vào bảng eye theo platform `desktop`. Verify sau write là **read-back value** (`act.py:204-210`, `build_write_result` `act.py:116-128`) — so khớp `readback == text` (write) hoặc `before+text` (append), sai → `stage: verify, reconciled: True, replayed: False`. Watcher `watcher.py:64-89` enforce once-only (seen `event_id` sha256) + deadline (`deadline_ms` mặc định 2000, late event bị drop, không replay).

## 8. Workflows & API surface (IMPLEMENTED — Notepad pilot only)

- Router `routers/desktop.py`: `POST /desktop/init` (cấp epoch), `POST /desktop/act` (read/write/append, mặc định `app=notepad, window=Notepad, control=textfield`), `POST /desktop/transfer` (bump epoch). Lỗi ánh xạ: 503 CLI, 409 STALE_EPOCH, 422 resolve failures, 404 JOB_MISMATCH.
- `workflows/notepad_pilot.py`: `NotepadPilot` (attach → focus re-verify → gated write → once-only react) + `run_notepad_pilot()` full pipeline. `CliOps` gọi CLI trực tiếp (`list-windows --app notepad`, `snapshot`, `set-value`, `get value`).
- Test: **15 passed** (`test_desktop_m3.py`, `test_desktop_d1d2.py`, `test_desktop_watcher.py` — chạy `pytest -q` ngày 30/11/2026).

## 9. Web UI (`/desktop`, `/desktop/[resourceId]`)

**MOCK — chưa nối backend.** Cả 2 route chỉ render `<BrowserPage initialMode="desktop">` (`desktop/page.tsx:7-11`, `[resourceId]/page.tsx:8-16`). Group J (`BrowserPage.tsx:559-659+`) hiển thị bảng windows với chip `Desktop Adapter: miro/desktop/window_lease.py` — **file này KHÔNG tồn tại** trong repo (glob `miro/desktop/*` chỉ có 6 file act/backend/dispatch/gate/watcher/`__init__`). Dữ liệu từ `INITIAL_DESKTOP_WINDOWS` tĩnh (`kans377-scenario.ts:2286-2317`: CapCut `win-capcut`, Explorer `win-explorer`, Notepad `win-notepad`) qua `useMiroScenario`. Không có fetch `/desktop/*` nào từ BrowserPage.

## 10. `repos/agent-desktop` — REFERENCE-ONLY

Thư mục `repos/agent-desktop` là checkout **agent-desktop upstream** (Rust CLI + C library đọc accessibility tree, JSON envelope, ref `@s…:e…`, 60 lệnh — xem `repos/agent-desktop/AGENTS.md`). **Không có code Miro nào import/build nó**; Miro chỉ shell-out tới **binary đã cài** qua `MIRO_AGENT_DESKTOP_BIN`. Mọi tuyên bố "60 commands / macOS-Windows-Linux adapters / MCP" thuộc về upstream, **không phải năng lực Miro đã tích hợp**. Miro dùng được ≈ tập con allowlist (mục 2–4), và trong đó chỉ ~7 lệnh có caller thật.

## 11. Platform runbook & adapter rule (liên quan task đăng bài)

Không có adapter desktop nào đăng ký trong `docs/PLATFORM_RUNBOOK.md` (desktop không phải nền tảng đăng bài). Luật "1 platform = 1 adapter, cấm script mới" **không áp dụng**; nhưng luật REA-mắt (read qua eye collector, write qua adapter) **được tuân thủ** trong `act.py:89-95` (eye `desktop_doc_record` trước click).

## 12. Rủi ro / gap đáng chú ý

1. **UI ghi sai adapter path** (`miro/desktop/window_lease.py` không tồn tại) — user đọc UI tưởng đã có lease module.
2. **Khoảng cách allowlist vs caller:** 30+ lệnh allowlisted nhưng ~23 lệnh chưa có caller — bề mặt CLI rộng hơn bề mặt đã kiểm thử (dù gate + allowlist vẫn chặn misuse từ Miro).
3. **BIN mặc định trỏ `C:\nvm4w\...` từ JARVIS** — môi trường thiếu binary này thì mọi desktop act 503 (fail-closed đúng, nhưng cần tài liệu cài đặt).
4. **Không sandbox/local-file policy** — hiện tại an toàn nhờ *thiếu* năng lực (không có shell/file tool), không phải nhờ sandbox; nếu mở rộng act boundary phải thêm sandbox trước.
5. `resolve_window` lấy **first title-substring match** — 2 cửa sổ cùng tiêu đề có thể nhầm (được giảm thiểu bởi doc-exactly-1 + window-lock, nhưng vẫn là heuristic).

## 13. Capability Inventory (chuẩn: ĐÃ TÍCH HỢP / THAM KHẢO / CHƯA CÓ)

| # | Năng lực | Trạng thái | Source Evidence |
|---|----------|------------|-----------------|
| 1 | Resolve window + doc (exactly-1) | **ĐÃ TÍCH HỢP** | `desktop/act.py:43-70` |
| 2 | Read textfield + verify read-back | **ĐÃ TÍCH HỢP** | `act.py:158-174`, `116-128` |
| 3 | Write/append gated + receipt | **ĐÃ TÍCH HỢP** | `act.py:181-217`, `dispatch.py:114-152` |
| 4 | Epoch ownership gate + transfer | **ĐÃ TÍCH HỢP** | `gate.py:70-98`, `routers/desktop.py:96-105` |
| 5 | Window-level cross-job lock | **ĐÃ TÍCH HỢP** | `dispatch.py:114-130` |
| 6 | Select-tab re-verify (D2) | **ĐÃ TÍCH HỢP** | `act.py:77-113` |
| 7 | Eye read-only window/doc record | **ĐÃ TÍCH HỢP** | `eye/__init__.py:628-646` |
| 8 | Watcher once-only + deadline | **ĐÃ TÍCH HỢP** | `watcher.py:42-89` |
| 9 | Notepad pilot workflow + API | **ĐÃ TÍCH HỢP** | `workflows/notepad_pilot.py`, `routers/desktop.py` |
| 10 | CLI allowlist + scrubbed env + ACL | **ĐÃ TÍCH HỢP** | `backend.py:30-39, 54-78, 99-125` |
| 11 | Click (select-tab path) | **ĐÃ TÍCH HỢP** | `backend.py:216-223` |
| 12 | snapshot/find/get wrappers | **ĐÃ TÍCH HỢP** | `backend.py:152-197` |
| 13 | type/press/scroll/toggle/check… | **ALLOWLISTED, CHƯA CALLER** | `backend.py:30-39` (không caller trong `miro/`) |
| 14 | launch/close/resize/move/minimize… | **ALLOWLISTED, CHƯA CALLER** | như trên |
| 15 | screenshot/clipboard-get/list-apps… | **ALLOWLISTED, CHƯA CALLER** | như trên |
| 16 | Desktop UI table/epoch/badge | **MOCK (chưa nối BE)** | `kans377-scenario.ts:2286-2317`, `BrowserPage.tsx:563-659` |
| 17 | `window_lease.py` adapter | **CHƯA CÓ (UI ghi sai)** | chip `BrowserPage.tsx:575`, glob `desktop/*` không có file |
| 18 | Full agent-desktop 60 lệnh/a11y tree | **THAM KHẢO** | `repos/agent-desktop/AGENTS.md`, `CONCEPTS.md` upstream |
| 19 | Shell/terminal/pty/local-file/process API cho task | **CHƯA CÓ** | không có module/caller (mục 5) |
| 20 | Sandbox / path policy | **CHƯA CÓ** | không có module |

## 14. Coverage Report (test & bằng chứng chạy)

- `python -m pytest tests/test_desktop_m3.py tests/test_desktop_d1d2.py tests/test_desktop_watcher.py -q` → **15 passed** (30/11/2026, `C:\Miro\apps\backend`).
- Router desktop đã đăng ký app (`main.py:13,158`); BE import desktop package không lỗi (test act/pilot dùng fake ops + CLI thật qua `CliOps`).
- Chưa có test e2e Notepad thật trong repo (CliOps yêu cầu agent-desktop binary + Notepad trên Windows).

## 15. Kết luận bàn giao

Desktop Miro = **Notepad pilot có gate mạnh (epoch + window-lock + eye + verify + receipt), chạy qua agent-desktop CLI đã cài ngoài**. Observation thật chỉ ở mức list-windows/find-tab/get-value; click/set-value là 2 write duy nhất có caller. Mọi năng lực computer-use còn lại (full keyboard/mouse, window lifecycle, screenshot-driven grounding, shell/file/sandbox) hoặc **nằm trong allowlist chờ caller**, hoặc **chỉ tồn tại ở `repos/agent-desktop` tham khảo / mock UI**. Không mở rộng act boundary khi chưa có sandbox và chưa sửa chip `window_lease.py` giả.
