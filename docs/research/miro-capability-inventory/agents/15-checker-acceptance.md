# 15 — Checker Acceptance: Final Documentation Acceptance (MIRO Master Capability Inventory)

- Vai trò: INDEPENDENT CHECKER — chỉ review tài liệu, KHÔNG sửa source, không re-run runtime.
- Phạm vi: `MIRO-MASTER-CAPABILITY-INVENTORY.md` (mới), `00-README`, `01`–`14`, `capabilities.json`, `agents/` (12+2).
- Baselines: B0 `C:\Miro` @ `85bc4267` (`ui/port-prototype-v2`) · B1 `C:\Miro-accept87` @ `87b9bc9` · B2 `C:\Miro-final` @ `c535ea9` · B3 `C:\Miro-slice05` @ `ac59ea3`.
- Phương pháp: đọc Master + 00 + 02 toàn văn; grep toàn bộ inventory; kiểm JSON bằng script (166 items, uniqueness, prefix census);
  spot-check read-only trên cả 4 baseline (decorator count, file length, agent diff, B3 router regex, B3 main library_router);
  kiểm tra links nội bộ bằng script. KHÔNG chạy server/Browser/Bridge/LLM.

## VERDICT: CONDITIONAL ACCEPT

Chất lượng bộ tài liệu tốt: đếm khớp 3 nơi, evidence reconciliation xác minh đúng qua đọc trực tiếp,
không có tuyên bố ACCEPTED/RUNTIME gian dối, D-01/U01–U16/Workflow-02 phản ánh đúng reconciliation.
Điều kiện ACCEPT đầy đủ (không blocking, nhưng bắt buộc sửa trước khi coi là final — toàn là sửa docs):

- C1 (MAJOR, doc-namespace): tiền tố `F-01…F-13` bị dùng 2 nghĩa — `02-§J` (frontend F-01…F-15) vs `MASTER §7`
  (13 tổ hợp tương lai F-01…F-13). Trong `capabilities.json` chỉ tồn tại F-01…F-15 nghĩa frontend.
  Cách sửa: đổi 13 tổ hợp tương lai sang tiền tố riêng (đề xuất `FC-01…FC-13` hoặc `X-01…X-13`) ở
  `MIRO-MASTER-CAPABILITY-INVENTORY.md` §5-cuối/§7 và mọi nơi trích dẫn (`02-§K/L` đã đúng vì không dùng F- cho future combos).
- C2 (MINOR): items trong `capabilities.json` không có field `baseline` riêng lẻ (chỉ phân biệt được qua prefix ID).
  Cách sửa: thêm `"baseline": "B0"|"B1"|"B2"|"B3"` cho từng item (33 items mới bắt buộc; 133 cũ = `"B0"`).
- C3 (MINOR): `evidence` của 33 items mới trong JSON chỉ có `file` + `symbol`, thiếu line reference
  (trong khi nguyên tắc ở `00-README` đòi path + symbol + dòng; Master/02 đã có đủ `:53,64,…`).
  Cách sửa: bổ sung `"line"` (VD B1-LIB-01 `:53`, B2-LIB-15 `:163`, B3-CONV-04 `:51`…).
- C4 (MINOR): ký hiệu U không nhất quán — `08` dùng `U1…U16`, Master §5/§6 trích `U01…U16`.
  Cách sửa: thống nhất một kiểu toàn bộ (giữ `U01…U16`).
- C5 (MINOR): `agents/13-cross-domain-draft.md` chứa link `(AGENTS.md)` không resolve trong thư mục inventory.
  Cách sửa: sửa thành path tương đối tới `C:\Miro\AGENTS.md` hoặc ghi rõ là file ngoài phạm vi.

## Kết quả 10 điểm kiểm tra

| # | Điểm | Kết quả |
|---|---|---|
| 1 | 166 IDs duy nhất, giữ 133 cũ | ĐẠT — JSON: 166 items, 166 unique, 0 dup; 133 cũ đủ 10 prefix (B18/P16/G15/F15/M14/CORE12/D11/R11/T11/AI10); 33 mới đúng 7+8+18 |
| 2 | 33 IDs mới có giải thích + dedup | ĐẠT — Master §1/§3–§5 + 02-§K/§L: B1-LIB-01…07 (7 GET) / B2-LIB-08…14 (7 mutation) + B2-LIB-15 (`GET /safety`, op đọc chỉ có ở B2) / B3-CONV-01…09 + B3-SET-01…05 + B3-LLM-01…04; phán xử "8+7 đúng, 7+8 sai" có căn cứ |
| 3 | Master ↔ 02 ↔ JSON khớp | ĐẠT — 133+33=166 ở cả 3 nơi; `count`/`count_note`/`baselines` trong JSON đúng 4 baseline |
| 4 | Evidence đúng baseline/file/symbol/line | ĐẠT (có 1 lưu ý ghi ở Ghi chú) — B1: 7×`@router.get` exact, file 112 dòng; B2: 15 decorators exact (8 GET + 6 POST + 1 DELETE), file 233 dòng; agent A1–A6 diff **0 dòng** B0↔B1 (hash SHA256 khác chỉ do line-ending — Master giải thích đúng); B3: 9 conv endpoints (2 list/create + 7 regex-match) + 5 settings, `main.py` B3 không có `library_router` |
| 5 | Không đánh đồng impl/exposure/integration/runtime/acceptance | ĐẠT — 8 chiều chuẩn hóa, mức trần IMPLEMENTED/EXPOSED/INTEGRATED/TESTED, RUNTIME/E2E = KHÔNG, ACCEPTED = 0 |
| 6 | Không tính mock/prototype/research-candidate/branch-chưa-merge thành production-ready | ĐẠT — Workflow 02 absent mọi baseline; research candidates = U01–U16 không đếm; B3 gắn nhãn CHƯA integrated; FE mock giữ nguyên |
| 7 | Library / A1–A6 / Conversation P0/P1 / D-01 / Workflow đúng reconciliation | ĐẠT — D-01 = RUNTIME DEFECT REPORTED, ghi rõ "chưa independently reproduce" (`11-§D` + Master §9); A1–A6 4-trạng thái; Conversation B3-only |
| 8 | Giữ U01–U16, Cross-Domain Matrix, Gaps, source-level details | ĐẠT — 08 đủ U1…U16 (chỉ lệch ký hiệu, xem C4); 07/11/13-14 giữ nguyên chi tiết |
| 9 | Internal links + tra cứu Master→chi tiết | ĐẠT NGOẠI TRỪ C5 — quét 30 md files, chỉ 1 link hỏng `(AGENTS.md)` trong file draft 13 |
| 10 | Pending-update markers | ĐẠT — FE Functional Verification pending (03/10/Master §9), B3-CONV FE-use pending, JSON `frontendExposure: pending verification` cho 33 items mới |

## Ghi chú checker

- Lần đếm line bằng PowerShell cho 86/178 dòng là lỗi của công cụ gọi (encoding), không phải lỗi tài liệu —
  đọc lại bằng Python xác nhận đúng 112/233 dòng như tài liệu ghi. Không ghi finding cho tài liệu ở điểm này.
- File tạm của checker (`agents/tmp-check.py`, `agents/tmp-check2.py`) đã xóa, không để lại trong inventory.
- Không commit, không push (theo yêu cầu task).
