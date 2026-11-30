# WS32 — Runtime Verifier Round 6 (DEERFLOW MASTER SYSTEM ATLAS)

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (khớp WS24/WS25/WS26/WS27)
- Venv riêng: `C:\Miro\repos\_research\deer-flow\_env\venv-df` — Python 3.12, pytest 9.2.0, pytest-asyncio 1.5.0
- Phạm vi: KHÔNG sửa code DeerFlow/Miro (research-only), KHÔNG chạm env Miro, không credential thật/paid provider, không network ngoài cho test run. Chỉ ghi docs, KHÔNG cài thêm.
- Ngày verify: 2026-11-30 (UTC). Round 6 = rerun 4 đề xuất còn mở của WS27-§5(1)(2)(3): (a) full `tests/skills` sau khi có `tests/skills/requirements.txt` deps (pptx path), (b) symlink failures confirm, (c) frontend unit sample qua rstest, (d) redis suites sau khi có package `redis`.
- Logs: `C:\Miro\repos\_research\deer-flow\14-RUNTIME-EVIDENCE\logs\WS32-*` (6 files, dạng summary-excerpt + head/tail, không phải full pytest stdout — số liệu trích nguyên văn).
- Env thay đổi so với WS27 (ghi nhận, không phải do round này cài): venv-df hiện có `redis 8.2.0`, `python-pptx 1.0.2`, `pandas 3.1.1`, `duckdb 2.0.1`, `openpyxl 3.1.5`, `xlrd 2.0.2` (`pip list` 2026-11-30); `frontend/node_modules` hiện TỒN TẠI (WS27 ghi KHÔNG tồn tại).

## 1. Kết quả suites (đọc từ logs có sẵn, không chạy lại)

| Test ID | Suite / lệnh (suy từ log) | Kết quả trong log | Exit | Log |
|---|---|---|---|---|
| WS32-T01a | pptx skill tests (`test_ppt_exif_orientation.py` + `test_ppt_transparency.py` — 2 file từng collection-error ở WS27) | **26 passed** in 6.87s | 0 | `WS32-T01a-pptx.log` (16 dòng: pytest-asyncio deprecation warning + `26 passed`) |
| WS32-T01b | full `tests/skills` | **807 passed, 4 failed, 17 skipped**, 30 warnings in 173.15s (Pandas4Warning `ExcelFile.parse deprecated` tại `skills/public/data-analysis/scripts/analyze.py:334`) | 1 | `WS32-T01b-skills-full.log` (9 dòng: warning + summary) |
| WS32-T01c | symlink-confirm (trích stderr 4 failures T01b) | 4 failures đều `OSError: [WinError 1314] A required privilege is not held by the client` tại `pathlib.py:1386` (`symlink_to`) — fixtures tạo symlink trong `%TEMP%\\pytest-of-Admin\\pytest-869` | n/a (excerpt) | `WS32-T01c-symlink-confirm.log` (18 dòng) |
| WS32-T02 | frontend unit sample (`frontend/tests/unit/dev-origins.test.ts` + `version.test.ts`, runner **rstest** — `frontend/package.json: "test": "rstest"`, `@rstest/core ^0.10.6`) | **7 cases liệt kê, 0 failures, 0 skipped** (4 `parseAllowedDevOrigins`/`getAllowedDevOrigins` + 3 `APP_VERSION`) | 0 (theo "No test failures reported") | `WS32-T02-frontend-sample.log` (11 dòng excerpt, không có dòng tổng `N passed`) |
| WS32-T03 | `backend/tests/test_redis_history_record_validation.py` (malformed cache-write → rebuild từ authoritative checkpoints; `RedisTransport` fake, serialization + graph reads thật) | **50 passed** in 54.59s | 0 | `WS32-T03-redis-validation.log` (head+tail trùng summary) |
| WS32-T06 | `backend/tests/test_redis_stream_cleanup_gap.py` (subscriber không idle sau retained-data delete; import từ `test_stream_bridge`: `REDIS_TEST_URL`, `_FakeRedis`, `requires_redis`) | **27 passed, 8 deselected** in 168.79s | 0 | `WS32-T06-redis-stream.log` (head+tail trùng summary) |

Chi tiết 4 failed T01b (trùng 100% với WS27-T01, không phải regression mới):

1. `test_skill_packager_cli.py::test_init_rejects_existing_directory_link`
2. `test_skill_packager_cli.py::test_package_includes_regular_files_and_skips_symbolic_links`
3. `test_skill_packager_cli.py::test_package_requires_regular_manifest`
4. `test_skill_packager_cli.py::test_package_rejects_output_file_link`

Chi tiết 7 cases T02 (nguyên văn log):

- `dev-origins.test.ts :: parseAllowedDevOrigins > strips the port from a bracketed IPv6 host without mangling the address`
- `dev-origins.test.ts :: parseAllowedDevOrigins > leaves a bare IPv6 literal intact`
- `dev-origins.test.ts :: getAllowedDevOrigins > reads DEER_FLOW_DEV_ALLOWED_ORIGINS`
- `dev-origins.test.ts :: getAllowedDevOrigins > defaults to an empty list, keeping localhost-only the default`
- `version.test.ts :: APP_VERSION uses NEXT_PUBLIC_APP_VERSION when set (nightly build-arg)`
- `version.test.ts :: APP_VERSION falls back to package.json version when env is unset (local dev)`
- `version.test.ts :: APP_VERSION treats an empty NEXT_PUBLIC_APP_VERSION as unset (release Docker build)`

## 2. Đối chiếu WS27 — đề xuất nào đã đóng

| Đề xuất WS27-§5 | Trạng thái round 6 | Kết luận |
|---|---|---|
| (1a) Rerun WS27-T03 3 failed sau khi có `redis` | **ĐÓNG** — WS27-T03 3 failed là `ModuleNotFoundError: No module named 'redis'` trong test body; venv nay có `redis 8.2.0`; WS32-T03 **50 passed exit 0** (`test_redis_history_record_validation.py`) | redis-validation PASS |
| (1b) Rerun WS27-T06 collection-blocked sau khi có `redis` | **ĐÓNG** — WS27-T06 `ImportError: stream_bridge.type is set to 'redis' but the redis package is not installed`; WS32-T06 **27 passed, 8 deselected, exit 0** (`test_redis_stream_cleanup_gap.py`) | redis-stream PASS (8 deselected = marker filter, không phải fail) |
| (2a) Chạy full 25 skill files sau khi có `tests/skills/requirements.txt` deps | **ĐÓNG MỘT PHẦN** — venv nay có đủ `python-pptx/pandas/duckdb/openpyxl/xlrd`; WS32-T01a **26 passed** (2 file pptx từng collection-error); WS32-T01b full suite **807 passed** (tăng từ 643 WS27) | pptx collection errors ĐÓNG; full-suite còn 4 failed env |
| (2b) Rerun 4 symlink tests trên máy có Developer Mode | **CHƯA ĐÓNG — UNSOLVABLE-ON-WINDOWS (xác nhận lại)** — T01c cho thấy cùng `WinError 1314` tại `pathlib.symlink_to` trong `%TEMP%`; máy verify không có SeCreateSymbolicLinkPrivilege/Developer Mode; 4 tests yêu cầu tạo symlink thật nên không thể pass trên Windows non-elevated dù code đúng | symlink giữ BLOCKED-env |
| (3) Frontend `pnpm install` + `rstest run tests/unit` | **ĐÓNG MỘT PHẦN (sample)** — `node_modules` nay tồn tại, rstest chạy được; WS32-T02 sample 2 files / 7 cases pass. Full 385 files chưa có log → vẫn BLOCKED ở scope full | frontend sample PASS, full-suite vẫn mở |
| (4) Dump `run.delivery` receipt cho 2 followup artifact failures WS25-T19 | Không thuộc round này (code-owner) — vẫn mở | — |

So sánh số liệu skills WS27→WS32: `643 passed / 4 failed / 18 skipped` (23/25 files, loại 2 file thiếu `pptx`) → `807 passed / 4 failed / 17 skipped` (full 25 files, gồm T01a 26 passed). Delta +164 passed ≈ 26 pptx + ~138 tests từ các file còn lại được collect sau khi đủ deps. 4 failed giữ nguyên danh tính.

## 3. Root-cause (env, không phải product — không đổi so với WS27)

1. **4 failed symlink**: `pathlib.symlink_to` → `WinError 1314` — Windows yêu cầu Developer Mode/SeCreateSymbolicLinkPrivilege để tạo symlink trong `%TEMP%`. Tests packager tạo symlink (`sample.txt` → skill dir, manifest link, output file link) → hỏng ở `os.symlink`, không liên quan logic packager. Kết luận: UNSOLVABLE-ON-WINDOWS trên máy verify hiện tại (T01c tái xác nhận, pytest-869 temp dirs).
2. **8 deselected T06**: marker filter (`requires_redis`/live markers — file import `REDIS_TEST_URL`, `_FakeRedis`, `requires_redis` từ `test_stream_bridge`), tức các path cần live-Redis URL bị deselect theo thiết kế; 27 cases còn lại (fake transport) pass.
3. **T02 excerpt**: log chỉ 11 dòng dạng markdown report (listed cases + Skipped/Failures), không có tổng `N passed` hay duration — ghi nhận trung thực ở mức "7 cases liệt kê, 0 failures/skips trong excerpt", không suy ra tổng suite.
4. **Warning duy nhất**: `Pandas4Warning: ExcelFile.parse is deprecated. Use pd.read_excel` (`analyze.py:334`) — tech-debt warning, không fail.

## 4. Cập nhật capabilities.jsonl (chỉ với log PASS thật)

Working tree đã chứa sẵn 2 entries Round6 (uncommitted, khớp logs) — đã đối chiếu từng chữ với logs, giữ nguyên, không ghi đè:

| Capability | Thay đổi | Căn cứ log PASS thật |
|---|---|---|
| DF-CAP-0106 Run-event catalog + stores + stream bridge + checkpoint cache | `STATIC_TRACED` → `TEST_VERIFIED` (partial) + `runtime_requirements`: "Round6 WS32 PARTIAL: test_redis_stream_cleanup_gap 27 passed/8 deselected + test_redis_history_record_validation 50 passed, venv-df + redis 8.2.0. Multi-worker live-Redis paths still need live env." | WS32-T06 + WS32-T03, cả hai exit 0 |
| DF-CAP-0022 Skills discovery/catalog/evolution | Giữ `STATIC_TRACED`, `runtime_requirements`: "Round6 WS32 PARTIAL: tests/skills 807 passed + 17 skipped, 4 failed env-only (WinError 1314 symlink); pptx 2 files 26 passed. Full-suite PASS blocked on symlink privilege only." | WS32-T01b + T01a (không nâng vì còn 4 failed, dù là env-only — giữ chuẩn "full-suite PASS mới nâng") |

Không nâng: frontend (T02 chỉ sample 2 files/7 cases, không đủ scope — không có capability nào đổi; `frontend/tests/unit` còn 383 files chưa có log), symlink packager tests (fail, dù env-only).

## 5. BLOCKED còn lại + đề xuất tiếp (round 7, cần phê duyệt)

1. **Symlink 4 tests — UNSOLVABLE-ON-WINDOWS (khẳng định cuối)**: cần máy có Developer Mode hoặc process elevated (SeCreateSymbolicLinkPrivilege), hoặc chạy trên Linux CI. Không có cách fix bằng code (test yêu cầu symlink thật). Đề xuất: ghi nhận permanent-env-limitation, hoặc upstream chạy suite này trên Linux.
2. **Frontend full 385 files**: `node_modules` đã có → đề xuất round 7 chạy `rstest run tests/unit` full (không cần install thêm nếu deps đủ; nếu thiếu thì vẫn cần network 1 lần). T02 chứng minh runner hoạt động.
3. **Redis live paths (8 deselected T06 + multi-worker)**: cần live Redis URL (`REDIS_TEST_URL`) — thuộc live-env, ngoài phạm vi offline verifier.
4. **WS25-T19 2 followup artifact `run.delivery` receipts**: vẫn thuộc code-owner, không phải verifier.
5. **Lưu ý log hygiene**: logs WS32 là summary-excerpt (≤18 dòng/file), không phải full pytest stdout — round sau nên giữ full stdout để cho phép audit dòng lệnh/flags chính xác (hiện tại flags `-m`, testpaths phải suy từ context WS27).
