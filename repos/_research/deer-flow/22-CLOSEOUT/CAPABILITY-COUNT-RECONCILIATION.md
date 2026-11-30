# CAPABILITY COUNT RECONCILIATION — Track A1

Script: đếm trực tiếp `05-CAPABILITIES/capabilities.jsonl` (key thật là `capability_id` + `evidence_status`, không phải `id`/`status`).

## 1. Count (khớp tuyên bố 173)

- Tổng dòng: **173**, unique `capability_id`: **173**, duplicate: **0**.
- Dãy số DF-CAP-0001…0173 **tuần tự, không thiếu số nào**.
- `source_revision` toàn bộ 173 = `5f513a64...` ✔ đúng snapshot closeout.
- Mọi cap đều có `domain` + `subsystem` (0 missing).

## 2. TEST_VERIFIED là subset của STATIC_TRACED hay nhóm riêng?

**Nhóm riêng (trạng thái duy nhất trên mỗi ID).** Phân bố hiện tại — mỗi ID đúng một trạng thái:

| evidence_status | Số lượng | IDs |
|---|---|---|
| STATIC_TRACED | 153 | (toàn bộ trừ dưới đây) |
| TEST_VERIFIED (partial) | 15 | 0003, 0004, 0009, 0012, 0017, 0019, 0020, 0028, 0032, 0036, 0039, 0043, 0049, 0057, 0106 |
| DOC_ONLY | 4 | 0050 (tests inventory), 0092 (Helm), 0093 (eval/benchmark), 0094 (operator-scripts) |
| BLOCKED | 1 | 0075 (runtime verifier) |

- Chuẩn nâng cấp thực tế trong Atlas: STATIC_TRACED → TEST_VERIFIED khi có suite PASS, kèm phạm vi partial trong `runtime_requirements` (ví dụ 0003 chỉ ordering-contract, body ~40 middlewares vẫn STATIC; 0017 chỉ inbound-dedupe, 10 adapters vẫn STATIC). **"Subset" chỉ đúng ở nghĩa behavior-coverage (phần được test ⊂ phần được trace), không đúng ở nghĩa trạng thái.**
- Khuyến nghị giữ nguyên 4-valued taxonomy; nếu Closeout muốn thể hiện quan hệ subset, thêm field `static_basis: true` cho 15 caps thay vì đổi trạng thái.

## 3. Cross-domain IDs kiểm tra (không duplicate, không xung đột)

| ID | domain / subsystem | Trạng thái kiểm tra |
|---|---|---|
| 0047 artifacts-pipe | memory-context | 1 ID duy nhất, impl 3 symbols, không trùng 0163 (FE artifact-edit là đầu frontend, 0047 là middleware capture phía backend) — phân biệt BE/FE rõ, giữ nguyên |
| 0048 conversation-read | memory-context | duy nhất, không trùng 0027 (uploads/artifacts pipeline) — 0048 là read-path, 0027 là write-pipeline |
| 0021 mcp-tasks | background | duy nhất; WS02 Q2 (phân công mcp_agent_auth/mcp_user_oauth/mcp_tasks) đã ANSWERED qua WS21–23 — không double-count với 0020 (tool plane) |
| 0141 scan-budget | ecosystem | duy nhất ở mức cap; **nhưng child-level thiếu** (chỉ claim 3/13 files `skills/mutations/`, xem Granularity Audit §2) |
| 0083 memory-backends | agent-runtime | duy nhất; 5 backends (deermem/honcho/mem0/noop/openviking) tồn tại thật trên disk; quan hệ với 0110 (memory-internals claim mem0/honcho/openviking/noop + deermem core files) là **cha–con hợp lệ** (0083 = manager contract, 0110 = internals) — không duplicate |
| 0157–0165 (9 caps FE) | frontend | 9 IDs riêng biệt, mỗi cap 1 impl-symbol trỏ đúng `core/*` dir; là split-children của 0121, không trùng nhau, không trùng 0121 (0121 giữ vai trò index) |

- Overlap exact-string duy nhất toàn Atlas (2 chỗ, đều có chủ ý): `reflection/resolvers.py` chia sẻ 0036↔0091; `scripts/migrate_user_isolation.py` chia sẻ 0037↔0094. Không phải duplicate.
- Subsystem collision (3 chỗ, đều hợp lệ): `lead-assembly` (0001+0002: assembly vs factory), `tests` (0050 DOC_ONLY inventory vs 0075 BLOCKED verifier), `wizard-catalog` (0068 mô tả 27-entry WS15 vs 0172 split-child của 0123 — **nội dung trùng lặp thực sự, xem §4**).

## 4. Vấn đề duy nhất phát hiện: 0068 vs 0172 trùng nội dung

- DF-CAP-0068 (`wizard providers 27 entries`, WS15) và DF-CAP-0172 (`setup-wizard provider catalog: 27 LLM + 13 search + 10 fetch`, split-child của 0123) cùng trỏ `scripts/wizard/providers.py`, cùng subsystem `ops/wizard-catalog`.
- 0172 rộng hơn (bao catalog search/fetch + output config.yaml). **Khuyến nghị**: giữ 0172 làm owner, hạ 0068 thành pointer/supplement (không xóa ID để giữ dãy tuần tự; không gộp file).
- Tương tự nhẹ: 0037 vs 0123 vs 0094 (operator-scripts ba tầng: WS08-gộp / WS30G-catalog / DOC_ONLY-inventory) — đã có cross-ref trong description, chấp nhận được, chỉ cần ghi rõ quan hệ cha–con trong Master Index.

## 5. Taxonomy Domain/Subsystem/Capability/Feature/Operation/Mechanism

- 16 domains, 170 cặp (domain, subsystem) — gần như 1 cap/1 subsystem, có hệ thống.
- 5 cấp thể hiện trong schema hiện tại: Domain (`domain`) → Subsystem (`subsystem`) → Capability (`capability_id`+`name`) → Feature (`features[]` liệt kê WSxx-ID hoặc behavior) → Operation (`operations[]` function signatures) → Mechanism (`implementation_symbols[]` file:line). **Nhất quán toàn Atlas**, không phát hiện cap nào sai tầng (aggregate caps 0106–0123 làm index subsystem + split-children 0124–0173 own body — mô hình cha–con đã được WS31-WS32 Merge Report xác lập).
- Không cần refactor taxonomy. Việc còn lại duy nhất là child-level inventory cho các cap gom (sang `CAPABILITY-GRANULARITY-AUDIT.md`).
