# BE-C Handoff — journal/eye dedupe (AMBER-1, working tree, CHƯA integrate)

- Owner: BE-C. Trạng thái: patch nằm ở working tree, **không commit, không integrate** (chờ Reviewer duyệt như BE-B-001).
- Không browser thật, không live publish, không profile thật, không production WRITE (giữ fail-closed).
- Test DB cách ly: `MIRO_BE_DB_DIR=%TEMP%\miro-be-c2\var`. Không đụng `C:\Miro\var`. Không đụng `docs/ba-ben/`.

## 1. Characterization (behavior khóa TRƯỚC dedupe)

`apps/backend/tests/test_be_c_characterization.py` — 16 tests, **15 passed** trước patch (1 test ghi trạng thái diverged, sau patch đổi thành single-home, vẫn 16 passed).

| Khía cạnh | publisher.py (Publisher) | adapters/core.py (PlatformWorker) | Kết luận |
|---|---|---|---|
| Journal file | `{base}/publication-threads.json` + `{attempts}/{intent_id}.json` | `{base}/{spec.publication}` + `{attempts}/{job_id}.json` | Cùng layout 2-file, khác tên file theo platform — ủy thác OK qua tham số `publication` |
| Transaction boundary | `claim_attempt` O_CREAT\|O_EXCL **TRƯỚC** `post_once` (test `test_publish_claims_before_post_once`) | `claim_attempt` **TRƯỚC** `submit_once` (test `test_worker_claims_before_submit_once`) | Parity timing — ủy thác an toàn |
| Claim timing | journal claim trước post | journal claim trước submit | Giống nhau |
| Fingerprint | journal ghi `text_sha256` (không raw text) | journal ghi `text[:200]` **raw** | **DRIFT giữ nguyên** (ghi chú, không đổi semantics trong patch này) |
| Tag strict-vs-lax | `TAG_RE #dub\d{6}(?!\d)`; `Intent.tag=""` khi không đủ 6 số | `unique_tag` lax (`#dub001` cho shortcode ngắn); `text_for` threads == `caption_for` (test parity) | Publisher strict, core lax ở caption — ủy thác guard/merge không chạm caption nên an toàn |
| UNKNOWN handling | journal giữ `submit` → caller ghi `unknown`; retry → `UNRECONCILED_ATTEMPT`, không replay | `submit_once` lỗi → `UNKNOWN` + `STOP_AFTER_AMBIGUOUS`; batch sau guard chặn | Parity (2 negative tests `test_unknown_never_replay_*`) |
| Recovery | `reconcile` read-only, chỉ promote khi `verify_receipt` exact | `reconcile` stub `{url:"", verified:False}` — giữ submitted, không replay | Không đổi |
| Eye home (trước patch) | `publisher.collect_post_records` là home thật | `live.py:413`, `threads_page.py:33` gọi thẳng publisher | Diverged — patch này gom về `miro/eye/threads.py` |
| eye `match_eye_records` | same-record exact (post_id trong known_ids trước, rồi tag exact; KHÔNG text fallback) | `threads.run_reconcile` gọi `match_eye_records` nhưng **truyền sai vị trí** (`want_tag=""`, shortcode vào `want_text` — param không dùng) → chỉ match post_id | Ghi chú drift, không đổi semantics patch này |

Negative invariants (fail-closed, có test):
- UNKNOWN-never-replay: publisher + worker (2 tests).
- wrong-actor-denied: actor mismatch → FAILED_BEFORE_POST, 0 post.
- stale-lease-denied: `LeaseBusy` khi acquire trùng, `LeaseLost` khi token/fence sai; lease thật vẫn validate.
- TaskService lifecycle (đọc trực tiếp, không đổi code): stop 2 pha (request → acknowledge/watchdog), restart fail-closed (`OWNERSHIP_UNKNOWN` khi chủ cũ sống, `REMOTE_RESULT_UNKNOWN` khi pending_mutation, auto-RECOVER chỉ khi job sạch + còn budget + có snapshot), resume chặn `CHECKPOINT_STALE`/`OWNERSHIP_UNKNOWN`. Scheduler `due_slots` chỉ lấy `pending`, UNKNOWN giữ slot + vào cap; `select_due_intents` paused-outrank, defer NOT_DUE/NO_SLOT/SLOT_*.

## 2. Patch AMBER-1 (working tree, chưa integrate)

Mới:
- `apps/backend/src/miro/eye/threads.py` — HOME DUY NHẤT của `collect_post_records` + helpers (`_norm_tag_exact`, `TAG_RE`, `extract_eye_tag`, `_strip_post_id`, `_author_of_href`). Chuyển verbatim từ publisher, giữ docstring/fix B1–B8.

Sửa (ủy thác, KHÔNG đổi semantics):
- `publishing/publisher.py`:
  - `guard_duplicate(..., publication=None)` — thêm tham số tên file; `_merge_publication` → wrapper gọi `merge_publication(..., publication=None)`.
  - Eye block (`_norm_tag_exact`, `TAG_RE`, `collect_post_records`, …) → shim re-export từ `miro.eye.threads` (compat cho test/caller cũ).
- `adapters/core.py` — `guard_duplicate`/`merge_publication` ủy thác về publisher (truyền `spec.publication`).
- `eye/__init__.py::threads_profile_record`, `adapters/live.py`, `browser/threads_page.py` — import từ `miro.eye.threads`.
- `tests/test_be_c_characterization.py` — test eye đổi từ diverged → single-home.

Không đổi: journal fingerprint drift (core raw text), `threads.run_reconcile` sai vị trí arg, caption lax/strict, TaskService/scheduler/permission (chỉ đọc + test, không sửa).

## 3. Test commands + kết quả

Trong `C:\Miro\apps\backend`, `MIRO_BE_DB_DIR=%TEMP%\miro-be-c2\var`:

```
python -m pytest tests/test_be_c_characterization.py tests/test_eye_collect_p0.py tests/test_eye_wiring.py tests/test_eye_coverage.py tests/test_publisher_threads.py tests/test_adapters_all.py tests/test_adapters_full.py tests/test_adapters_live.py tests/test_publisher_realdata.py tests/test_threads_flow.py tests/test_threads_publish_http.py tests/test_tasks.py tests/test_tasks_t5.py tests/test_tasks_m3.py tests/test_tasks_p0_t1t2.py tests/test_no_direct_browser.py tests/test_no_direct_media.py -q
```

Kết quả: **131 passed, 3 skipped** (skips: legacy dubtool oracle khi `C:\dubtool` không mount — giữ nguyên như trước).

## 4. Rollback

- `git checkout -- apps/backend/src/miro/publishing/publisher.py apps/backend/src/miro/adapters/core.py apps/backend/src/miro/adapters/live.py apps/backend/src/miro/browser/threads_page.py apps/backend/src/miro/eye/__init__.py`
- `del apps/backend/src/miro/eye/threads.py apps/backend/tests/test_be_c_characterization.py`
- Verify: chạy lại lệnh §3 (trừ file characterization đã xóa) phải về baseline cũ.

## 5. Authority / điều kiện integrate

- Patch AMBER-1: cần Reviewer duyệt trước khi integrate (như BE-B-001). Không tự commit/push.
- Working tree hiện có thay đổi của nhiều session (BE-A/D/E…); BE-C chỉ sở hữu 7 file §2 — Reviewer integrate đúng 7 file này, không lẫn phần khác.
- Drift cố ý giữ lại (fingerprint raw-text ở core, `run_reconcile` sai arg, caption lax) là follow-up, không chặn patch này vì ủy thác không chạm các path đó.
