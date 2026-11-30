# FINAL AUDIT VERDICT — Adversarial Round (2026-11-30, snapshot 5f513a64)

## 1. Đội trước thực sự đã nghiên cứu được gì

- Inventory máy khớp tuyệt đối: tracked 4829, capabilities IDs liên tục, revision verified.
- 89 capabilities ban đầu: differential cho thấy 36/36 TB-xxx của Team B mù map được (20 MATCH, 15 PARTIAL, 1 MISSING) — không hallucination, không domain lớn bị bỏ sót toàn phần.
- 11 TEST_VERIFIED có log thật (WS24–WS26); runtime trung thực, không bịa PASS.
- Atlas sâu hơn Team B ở 8/16 domain; Team B sâu hơn ở 2/16 (model matrix, boundary/env).

## 2. Đội trước đã bỏ sót gì (đã fix bằng 6 caps mới 0090–0095)

1. Checkpoint surgery (`checkpoint_patches.py` monkey-patch) — MISSING hoàn toàn.
2. Trace context + log redaction — chưa cap riêng.
3. Helm/provisioner (27–30 files) — chưa inventory.
4. Eval/benchmark suites — chưa cap.
5. Operator record/replay scripts — chưa cap (+ mutation warning).
6. Class-path activation / RCE-by-config (`sandbox.use` không allowlist) — security gap.

9 Atlas gaps khác (task_tool_caller, activation_decisions, goal-replies, selection NLU, skill cancel-no-verdict, env inventory, Redis fallback, channel dedupe, scope-vs-authz) ghi vào limitations cap cha — chưa đủ body tách cap con.

## 3. Kết luận sai / vượt quá evidence (đã sửa)

- "24 skills" → 23 thực tế (106 files) — doc drift.
- "9 sandbox providers" → 8 (7 community + local).
- "11 adapters" → 9 files.
- "54.647 symbols" gây hiểu lầm — thực chất 65.9% TEST, prod backend ~13k defs. Đã ghi breakdown.
- "226 entry points" mislabel — 226 rows nhưng thiếu taxonomy (297 route decorators, 68 tool files, 12 workers, ~46 main-guards chưa quét).
- "11 TEST_VERIFIED" là partial hẹp — đã ghi rõ phạm vi từng cap.
- 2 dup (wizard/providers.py → CAP-0065/0068; .env.example → CAP-0065/0074) — đã đánh dấu dedup, gỡ misclassified.
- 4131/4829 files (85.5%) chưa từng có WS evidence — nay giải trình trung thực qua coverage đa chiều.

## 4. Subsystem chưa đủ sâu (ghi nhận, chưa fix — cần body work)

Memory scope-vs-authz, Redis fallback matrix, channel dedupe matrix, tool 6-nguồn priority, plugin-vs-MCP boundary, reflection/resolve_class hub, goal/journal body, `sandbox/tools.py` ~169.5KB/3863L (đính chính WS28 — không phải `tools/tools.py`).

## 5. Coverage trước → sau audit

| Chiều | Trước | Sau |
|---|---|---|
| File accounting | 100% (claimed) | 100% (machine-verified 4829/4829) |
| Symbol ngữ nghĩa | 54.647 (gây hiểu lầm) | 61.342 AST độc lập; prod ~13k (65.9% TEST) |
| WS evidence | ~698 files (implied full) | 698/4829 = 14.5% có evidence; 85.5% giải trình vùng |
| Entry points | 226 (mislabel) | 226 rows + thiếu taxonomy đã liệt kê |
| Capabilities | 89 (75 STATIC + 11 TEST + 2 DOC + 1 BLOCKED) | **95 (78 STATIC + 11 TEST + 5 DOC + 1 BLOCKED)** |
| Independent verification | 1 lớp nhẹ (WS08 + 17-REVIEW) | + Team B mù + machine audit + differential + red team 31 findings |
| Runtime | 11 TEST_VERIFIED partial | giữ nguyên, đã ghi rõ phạm vi hẹp |

## 6. Vấn đề chưa giải quyết (trung thực)

- ADV-070 RCE-by-config: mới ghi recommendation allowlist, chưa áp dụng (cần code-owner).
- ADV-071 MCP-stdio bypass test: chưa chạy (cần env mới).
- mcp pin `mcp>=1.13,<2`: chưa áp dụng vào pyproject (research-only).
- 8 subsystem sâu (mục 4) + Redis/channel matrices + reflection/goal/journal body.
- Scheduler race BLOCKED + live/integration + Postgres container + 85.5% files chưa WS evidence.
- 4 UNKNOWN của Team B cần owner (cadence, collision, fuzz, hot-path perf).

## 7. Verdict

**Atlas đạt độ tin cậy CAO cho mục đích đối chiếu Miro↔DeerFlow, KHÔNG đạt chắc chắn tuyệt đối.**

- Không còn domain lớn bỏ sót toàn phần; không hallucination (36/36 Team B map được).
- Mọi con số gây hiểu lầm đã sửa + phương pháp đếm công khai.
- Mọi claim TEST_VERIFIED đều partial hẹp có log; không claim RUNTIME/E2E full (ADV-060).
- Red team 31 findings: HIGH đã ghi nhận + corrections docs; MEDIUM đã fix docs hoặc ghi backlog ưu tiên; LOW reconcile.
- Convergence: vòng này phát hiện 6 MISSING + nhiều mislabel — vòng audit TIẾP THEO vẫn có thể phát hiện thêm ở 8 subsystem sâu (mục 4). Không tuyên bố hết sai sót.

**DO NOT TRUST THIS REPORT BLINDLY. VERIFY BY SOURCE EVIDENCE.**
