# DEERFLOW COVERAGE CLOSEOUT — Track A

- Snapshot: `5f513a64ace8da64278fc3f6592024cfce7f960e` (main, 2026-11-30).
- Phạm vi: chỉ đọc + ghi docs trong `C:\Miro\repos\_research\deer-flow\22-CLOSEOUT\`. Không sửa code DeerFlow/Miro.
- Nguồn sự thật: `git ls-files` tại snapshot (4829 files) + `05-CAPABILITIES/capabilities.jsonl` (173 dòng) + `02-SOURCE-INVENTORY/evidence-files.json` (698 keys, STALE từ 10:40 cùng ngày — mọi key vẫn resolve trong `git ls-files`, 0 stale-path) + `02-SOURCE-INVENTORY/files.jsonl` (INDEXED universe).
- Công cụ: script tái tạo tại `C:\Users\Admin\AppData\Local\Temp\opencode\trackA_build.py` (logic: exact-path match → TRACED; glob/dir-prefix/basename/range expansion → EVIDENCE_LINKED; WS evidence-files → READ; files.jsonl → INDEXED_ONLY; test/docs/config/asset → EXCLUDED_WITH_REASON).

## 1. Kết quả đếm (bằng script, tái tạo được)

| Trạng thái | Files | Định nghĩa |
|---|---|---|
| UNDISCOVERED | 0 | `git ls-files` là universe đầy đủ; không có file ngoài universe |
| INDEXED_ONLY | 1219 | có trong `files.jsonl`, chưa có capability/impl-symbol hay WS evidence nào trỏ tới |
| READ | 205 | có trong WS `evidence-files.json`, chưa được capability nào claim |
| EVIDENCE_LINKED | 2000 | match glob/dir-prefix/basename/range trong `implementation_symbols` của ≥1 cap |
| TRACED | 227 | match exact-path trong `implementation_symbols` |
| TEST_EXECUTED | 88 | file được link bởi cap có `evidence_status=TEST_VERIFIED` |
| EXCLUDED_WITH_REASON | 1090 | test/docs/config/infra/asset — non-capability có lý do (xem §3) |
| ANALYZED | ~432 | READ+TRACED có body-read trong WS (định tính, không đếm bằng script) |
| RUNTIME_VERIFIED | 0 file đầy đủ | chỉ 15 caps TEST_VERIFIED **partial** (phạm vi trong từng `runtime_requirements`); không file nào được tuyên bố verify toàn phần |

Tổng: 1219+205+2000+227+88+1090 = 4829 ✔ khớp `git ls-files`.

## 2. Production vs test vs config vs docs/assets

| Nhóm | Files |
|---|---|
| production-candidate (code+content+contracts+scripts) | 2273 |
| test (`tests/`, `test_*`, `*.test.*`, `__tests__`) | 2017 |
| config/infra (`.github/`, `docker/`, `deploy/`, Makefile, ignore, lock…) | 123 |
| docs/assets (`.md`, `docs/`, LICENSE/CHANGELOG, media) | 414 |
| generated/lock còn sót | 2 |

Production 2273 files: EVIDENCE_LINKED+TRACED+TEST_EXECUTED ≈ 2187+227+88 (bao gồm cả test/docs được cap link, ví dụ `tests/skills/` trong DF-CAP-0123) — phần production **chưa evidence là 1219 files INDEXED_ONLY** (liệt kê đầy đủ trong `UNEXPLAINED-FILES.jsonl`, top cụm xem §4).

## 3. EXCLUDED_WITH_REASON — phân loại

- Test files (2017 minus số ít được cap link như skill suites): covered bởi DF-CAP-0050 inventory + DF-CAP-0075 verifier; không phải capability riêng.
- Docs/assets (`docs/`, `*.md`, media, `frontend/src/content/**` guides): nội dung hướng dẫn, không phải behavior.
- Config/infra (`.github/`, `docker/`, `deploy/`, root dotfiles, lockfiles): surfaces đã có owner caps (DF-CAP-0038 deploy, DF-CAP-0050 CI) ở mức inventory.
- 2780 files "xác nhận non-capability" của WS29 vẫn giữ nguyên giá trị; Track A chỉ tái phân loại bằng script thay vì đọc mẫu.

## 4. Production chưa evidence (UNEXPLAINED-FILES.jsonl, 1219 files) — cụm lớn nhất

| Cụm | Số file | Blocker / ghi chú |
|---|---|---|
| `frontend/src/components/workspace/**` (root 62 + messages 20 + settings 19 + capabilities 17 + artifacts 12 + scheduled-tasks 12…) | ~170 | FE body-read: WS16 phân loại 253 tsx nhưng không liệt kê từng file; cần component-body plan riêng (Track B/C) |
| `persistence/migrations/versions` (61) | 61 | DF-CAP-0123 claim range `0001...0064` nhưng ghi 67 files; 61 versions files chưa link từng file — bổ sung child inventory là việc nhỏ, nên làm |
| `harness/deerflow/utils` (21) | 21 | utils misc — gom 1 cap hoặc khai EXCLUDED có lý do từng file |
| `skills/mutations/*.py` (13) | 13 | **Nghiêm trọng nhất**: mutation pipeline là trust-boundary; DF-CAP-0141 chỉ claim 3/13 files (scan_budget/workers/guard) — 10 files còn lại (codec/enrollment/history/publication/recovery/repository/topology…) chưa child-level |
| `config/*config.py` (~10) | 10 | DF-CAP-0082 claim glob `*config.py` nhưng expansion chưa cover hết — kiểm tra lại pattern |
| `frontend/src/core/{artifacts,scheduled-tasks}` + `ai-elements` + `content/**` l10n | ~90 | FE core/content — như cụm workspace |
| `scripts/*` (10) + `examples/*/ui` (13+8) | ~31 | operator scripts/examples — DF-CAP-0123/0080 claim một phần |
| `benchmark/**` (deermem_eviction 14 + context_snapshot 8 + scope_isolation 8…) | ~40 | eval/bench harness — thuộc DF-CAP-0093 DOC_ONLY nhưng chưa link từng file; nên link hoặc ghi rõ DOC_ONLY bao phủ |
| diffusion còn lại | ~700 | rải rác, xem file jsonl theo thư mục |

## 5. REGENERATE index mới

- `REBUILT-EVIDENCE-INDEX.json`: `{file: {status, caps[], match, ws_evidence?, reason?}}` cho toàn bộ 4829 files — thay thế `evidence-files.json` STALE (file cũ giữ nguyên, không xóa).
- `UNEXPLAINED-FILES.jsonl`: 1219 dòng `{file, status}` (INDEXED_ONLY, đã là JSONL chuẩn một object/dòng).
- 139 `implementation_symbols` patterns không resolve (basename-notes, log paths ngoài repo, `(auth)/*`-style segments, parentheses-fragments như `model)`/`fixtures)`) — phần lớn là ký hiệu viết tay trong caps cũ, không phải gap thật; chi tiết xem `CAPABILITY-GRANULARITY-AUDIT.md` §5. Không còn giữ file `_UNRESOLVED-PATTERNS.json` trong deliverable (đã xóa sau khi đối chiếu).

## 6. Kết luận Track A

- 173 caps cover toàn bộ subsystem ở mức aggregate; **không phát hiện capability hoàn toàn vắng mặt**.
- Gap thật duy nhất ở **mức file**: 1219 production files INDEXED_ONLY, tập trung FE workspace + migrations versions + skills/mutations + benchmark/eval + utils/config.
- Không đề xuất tăng ID mới. Đề xuất duy nhất: bổ sung **child-level inventory dưới ID hiện có** cho 4 cụm (§4 + `CAPABILITY-GRANULARITY-AUDIT.md`).
