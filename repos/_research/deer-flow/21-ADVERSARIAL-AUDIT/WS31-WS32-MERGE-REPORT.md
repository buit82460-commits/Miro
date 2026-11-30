# WS31–WS32 MERGE REPORT (2026-11-30, snapshot 5f513a64, docs-only)

## 1. WS31 deep-dive (WS31A–D, khoan từng hàm 18 caps tổng hợp 0106–0123)

- Raw: 14 (WS31A) + 6 (WS31B) + 16 (WS31C) + 17 (WS31D) = 53 đề xuất tách.
- Tách thật: 50 caps mới DF-CAP-0124…0173.
- Supplement (không tách, bổ sung features vào cap cha): 3
  - WS31B-001 TypeSafe shared transport → DF-CAP-0057 (vốn đã TEST_VERIFIED).
  - WS31C-CH-Dedupe inbound dedupe matrix → DF-CAP-0017 (vốn đã TEST_VERIFIED).
  - WS31B-003 ACP launcher body → DF-CAP-0042 (DOC_ONLY → STATIC_TRACED).
- Dedup: 50 IDs mới không trùng 123 cũ (assert trong script split); sequential 0001…0173.

## 2. WS32 runtime round 6 (venv-df, pip install public packages được phép)

| Suite | Kết quả | Verdict |
|---|---|---|
| T01a pptx (2 files từng collection-error) | 26 passed | ĐÓNG (venv nay có python-pptx 1.0.2 + pandas/duckdb/openpyxl/xlrd) |
| T01b skills full (25 files) | 807 passed, 4 failed, 17 skipped (+164 passed vs WS27) | 4 failed trùng 100% WS27, đều symlink |
| T01c symlink-confirm | 4/4 WinError 1314 tại pathlib.symlink_to trong %TEMP% | UNSOLVABLE-ON-WINDOWS (thiếu Developer Mode/SeCreateSymbolicLinkPrivilege) |
| T02 frontend sample | 7 cases liệt kê, 0 failures (rstest; node_modules nay tồn tại) | BLOCKED đóng một phần; full 385 files vẫn mở |
| T03 redis-validation | 50 passed, exit 0 | redis BLOCKED ĐÓNG |
| T06 redis-stream | 27 passed, 8 deselected, exit 0 | 8 deselected = live-Redis marker filter theo thiết kế |

- capabilities.jsonl: DF-CAP-0106 STATIC → TEST_VERIFIED (partial: run-events stores offline). Còn lại giữ nguyên.
- 0042/0057/0017 supplements đã áp trong script split (không phải runtime).

## 3. Counts cuối (validate bằng script, unique)

- Total 173 (DF-CAP-0001…0173), unique 173.
- 153 STATIC_TRACED (trong đó 15 TEST_VERIFIED partial) + 4 DOC_ONLY + 1 BLOCKED.
- 15 TEST: 0003/0004/0009/0012/0017/0019/0020/0028/0032/0036/0039/0043/0049/0057/0106 — đếm: 15 (0106 mới từ WS32).

## 4. Tồn đọng cuối cùng (trung thực)

1. Symlink 4 tests: UNSOLVABLE-ON-WINDOWS (cần Developer Mode hoặc Linux CI).
2. Frontend full 385 files: cần pnpm install + chạy rstest toàn bộ (network).
3. Live-Redis 8 deselected: cần TEST_REDIS_URI/live service.
4. Scheduler race BLOCKED (DF-CAP-0075) + live/integration markers: cần live env + credential.
5. Body sâu từng file trong 50 caps mới: mới ở mức file-hàm từ WS31A–D, chưa khoan sâu hơn khi cần.
6. evidence-files.json STALE (đóng băng 10:40) — cần regenerate từ WS01…WS32 mentions.
