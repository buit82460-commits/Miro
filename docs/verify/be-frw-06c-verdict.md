# F-RVW-06c — Caption Validation Lax/Strict (DOCUMENT-ONLY, không sửa code)

> Verdict: divergence lax-input vs strict-match là có thật nhưng **fail-open có
> chủ ý**, không gây false-positive. Tests hiện tại đã pin đúng semantics.
> Không thay đổi production code; invariants bảo toàn.

## Evidence (mọi điểm validation)

| Site | Hành vi | Flow |
|---|---|---|
| `adapters/core.py:110` `_norm` / `publishing/publisher.py:124-125` | `CRLF→LF + strip`, không fold case/space | submit caption build |
| `core.py:113-115` + `publisher.py:132-135` `unique_tag` | tail-6 digits, zero-pad (`#dub001`) — LAX alphabet | submit tag gen |
| `core.py:118-183` `text_for` / `publisher.py:138-170` `caption_for` | tự build caption (drop title trùng, append `#tags`, self-heal tag, empty/`>max` → `ValueError`); KHÔNG so với post | submit path |
| `publisher.py:128-129` `_norm_compare` | collapse space, case-sensitive — **dead code, zero call site** | none |
| `publisher.py:400-414` `Intent.from_item` | STRICT gate `#dub\d{6}(?!\d)` (lower); short/7-digit → `tag=""` → eye "miss openly (UNKNOWN)" | submit→reconcile bridge |
| `eye/threads.py:32-50` | `_norm_tag_exact` (strip/collapse/lower) + `TAG_RE` strict 6-digit | match path |
| `eye/threads.py:143-189` `match_eye_records` | S1 author filter → same-record `post_id ∈ known_ids` → same-record `tag==tag`; **S5 `want_text` CỐ Ý KHÔNG DÙNG** | reconcile/group match |
| `publisher.py:497-536` `verify_receipt` | owner (ci) + `url` required + `post_id∈url` chỉ khi tag-exact/known-id; **zero text compare** | submit single + Phase B |
| `adapters/threads.py:73-87` `run_reconcile` | `want_tag=""`, `want_text=""`, `known_ids=[shortcode]` — post_id+owner only (F-RVW-06b) | standalone reconcile |
| Journal writes (`publisher.py:584,617,652,746,799`; `core.py:259,292-294`) | chỉ `text_sha256`, KHÔNG raw text (F-RVW-06a merged) | all paths |

## Vì sao DOCUMENT-ONLY

1. Lax input chỉ tồn tại ở generation; `text_for`/`caption_for` self-heal tag nên
   caption cuối thường đủ strict 6-digit. Case dư (user text sẵn `#dub001`/
   `#dub1234567` suppress `needs` → `tag=""`) fail OPEN thành UNKNOWN (không bao
   giờ verify, không replay) — không false match vì match đòi owner + same-record
   post_id/tag exact.
2. `want_text` dead là S5 có chủ ý (không fallback text cả hai path) — không có
   cặp "strict chỗ này / lax chỗ kia" để diverge; text không được so ở match side.
   Không false-positive (post sai), không leak privacy; false-negative duy nhất là
   UNKNOWN mở.
3. Tests pin: fingerprint-is-sha256 + no-raw-text + tag strict boundary + caption
   parity (`test_be_c_characterization.py`); match home/shim, owner+tag,
   run_reconcile post_id/UNKNOWN/wrong-actor, journal sha256-only
   (`test_be_c3_followup.py`).

## Optional (non-behavioral, chưa làm — dành cho Final Batch nếu Reviewer yêu cầu)

- Xóa dead `_norm_compare` (`publisher.py:128-129`) hoặc assert nó uncalled.
- Thêm 1 characterization test: user tag short/7-digit sẵn → `intent.tag == ""`
  → `match_eye_records(..., tag="")` → None (open UNKNOWN).
