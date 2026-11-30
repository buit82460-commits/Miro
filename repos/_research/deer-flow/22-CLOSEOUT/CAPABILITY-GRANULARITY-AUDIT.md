# CAPABILITY GRANULARITY AUDIT — Track A3 (deep decomposition)

Nguyên tắc: **không tăng ID**; child-level = sub-capability tree / implementation inventory dưới ID hiện có. Kiểm tra bằng: đếm file thật trên disk tại snapshot 5f513a64 vs số lượng WS deep-dive nêu tên trong `18-SUBAGENT-WORKSTREAMS/`.

## 1. Kết quả: cap nào đã có child-level inventory, cap nào chưa

| Cap (claim) | Disk thật | Atlas đã nêu tên | Đánh giá |
|---|---|---|---|
| 0084 — 58 middlewares | 57 `.py` (+AGENTS.md + 2 docs) = claim 58 kể cả docs — **số đúng** | WS30A nêu tên 56/57 file `.py`; thiếu duy nhất `tool_output_budget_middleware.py` | **ĐẠT 98%** — bổ sung 1 file vào features/WS30A là xong, không cần tách ID |
| 0083 — 5 memory backends | 5 dirs (deermem/honcho/mem0/noop/openviking) tồn tại | WS31B nêu cả 5 tên | **ĐẠT** ở mức dir; body từng backend chưa deep-read (ghi rõ trong limitation) — chấp nhận STATIC |
| 0069 — 253 TSX | `components/**/*.tsx` = 253 ✔ (toàn repo là 1432) | WS16 phân loại + flows, không liệt kê từng file | **CHƯA child-level** — nhưng đúng bản chất: 253 components không thể 1 cap own body; 16 caps FE 0157–0171 + 0122 đã là decomposition thực sự. Khuyến nghị: lập `components-inventory.md` liệt kê 253 file → map vào 0122/0157–0171, không tách ID |
| 0115 — ~50 routers | 46 `routers/*.py` (+routers dir = 47 cùng AGENTS.md) | WS30D nêu tên 46/46 file ✔ | **ĐẠT** — số "~50" trong prompt Closeout tính cả AGENTS.md; không gap |
| 0116 — ~38 channels | 36 `channels/*.py` (+`__init__`+AGENTS = 38 ✔) | WS31C nêu 29/35 module files; thiếu 6: `buzz_nostr`, `buzz_run_policy`, `buzz_seen_events`, `feishu_card_interaction`, `feishu_run_policy`, `wechat_qr_login` | **THIẾU 6 files** — bổ sung vào 0116 features hoặc WS31C addendum |
| 0045 — ~36 providers | 33 dirs `community/*` (+4 file root = 37 entries) | WS30C mới nêu 2/33 tên trong file WS30C (matrix đầy đủ nằm ở WS15, không phải WS30C) | **ĐẠT có điều kiện** — matrix 33 dirs đã có ở WS15 §matrix; cần cross-ref WS15→0045 trong cap description (hiện tại 0045 chỉ liệt kê 2 fetch tools). Kiểm tra body từng provider chưa làm — ghi rõ limitation, không tách ID |
| 0012 — scheduler | service + schedules + finalization + notify/outbox | WS25/WS26/WS31 + 0150 (outbox child) | **ĐẠT** — decomposition mẫu mực (0012 + 0150 child) |
| 0108/0109 — extension host/api | 22 files `extensions/*.py`; WS30B nêu 17/22, thiếu 5 (`anchors`, `browser_assets`, `loader`, `model_schema_worker`, `notify`) | features liệt kê 11 + 17 WS30B-IDs ở mức mechanism | **THIẾU 5 files** — bổ sung vào 0108 inventory |
| 0121 — FE core | `core/*` 40 dirs; WS30E nêu threads/messages/models nhưng **thiếu `scheduled-tasks`** trong text (code vẫn claim) | 17 caps con 0155–0171 own body | **ĐẠT** ở mức decomposition; vá text WS30E (1 từ) |
| 0122 — FE workspace+routes | 19 dirs workspace + routes; 16 caps con | WS30F cover | **ĐẠT** — như 0121, cần `components-inventory.md` chung |
| 50 caps mới 0124–0173 | mỗi cap 1–7 impl-symbols trỏ file:line cụ thể | WS31A–D body ở mức class/function/signature | **ĐẠT** — đây chính là child-level của 0106–0123; không cần bung tiếp |

## 2. Nơi phải bung tiếp (dưới ID hiện có, không tăng ID)

1. **DF-CAP-0116**: bổ sung 6 channel files còn thiếu (buzz_nostr, buzz_run_policy, buzz_seen_events, feishu_card_interaction, feishu_run_policy, wechat_qr_login).
2. **DF-CAP-0108**: bổ sung 5 extension-host files (anchors, browser_assets, loader, model_schema_worker, notify).
3. **DF-CAP-0084**: bổ sung `tool_output_budget_middleware.py` (1 file).
4. **DF-CAP-0141**: mở rộng từ 3 → 13 files `skills/mutations/` (codec/enrollment/history/publication/recovery/repository/topology/workers còn lại…) — gap lớn nhất phía backend.
5. **`components-inventory.md` mới** (thuộc 0122): liệt kê 253 `components/**/*.tsx` → map vào 0122/0157–0171.
6. **`migrations-inventory` bổ sung** (thuộc 0123): 61 version-files chưa link từng file; cap claim range `0001...0064` nhưng thực tế 67 files — đối chiếu số.
7. **DF-CAP-0045**: cross-ref matrix WS15 (33 dirs) vào description; hiện tại description chỉ nêu 2 fetch tools gây hiểu nhầm coverage.

## 3. Không cần bung (đã đủ)

0083, 0012+0150, 0109, 0121, 50 caps 0124–0173, 0115, 0069 ở mức phân loại (sau khi có inventory §2.5).

## 4. Hiệu đính số liệu prompt Closeout (§3 yêu cầu)

- "0084 58 middlewares": đúng (57 `.py` + docs; WS30A nêu 56/57).
- "0083 5 backends": đúng 5 dirs.
- "0069 253 TSX": đúng `components/**/*.tsx` (không phải toàn repo 1432).
- "0115 ~50 routers": thực tế 46 `.py` (+AGENTS = 47); "~50" là làm tròn, chấp nhận.
- "0116 ~38 channels": thực tế 36 `.py` (+2 = 38); đúng khi kể cả hai.
- "0045 ~36 providers": thực tế 33 dirs + 4 files; "~36" làm tròn, chấp nhận.

## 5. Ghi chú về 139 patterns không resolve (không phải gap thật)

Chủ yếu là: basename-notes (`fixtures`, `scripts`, `blog`), log paths ngoài repo (`14-RUNTIME-EVIDENCE/...`, thuộc Atlas không phải DeerFlow), Next.js route segments (`(auth)/*`), parentheses-fragments do tách chuỗi bằng `+` (`model)`, `local/)`, `sandbox_info.py)`), và thiếu tiền tố `backend/` hoặc `scripts/` (`wizard/providers.py`, `tools/tools.py`, `channels/leadership.py` — file tồn tại thật). Khuyến nghị vệ sinh `implementation_symbols` trong wave docs-only tiếp theo (chuẩn hóa thành repo-relative paths), không ảnh hưởng kết luận coverage.
