# MIRO BE Phase 01B — Independent Review Report (Reviewer session)

- Review owner: Independent Principal Backend Reviewer (session riêng của user).
- Baseline: `5767dc5` (audit consolidation + đính chính; snapshot audit đã push `3cbb937`).
- Candidates đã apply (đã commit, chưa push): `1b0805f` (BE-A-001), `62bc0cf` (BE-D-01/02/03), `94e21ff` (BE-E-01/02/03) + ledger `783d916`, `1707707`, `41f69ee`.
- Handoff chưa apply: BE-B-001 AMBER-1 (`docs/verify/be-b-handoff.md`).
- Phạm vi review: 3 patch GREEN + handoff BE-B-001. BE-C (journal/eye) chưa bàn giao → NOT VERIFIED.
- Môi trường verify: `MIRO_BE_DB_DIR=%TEMP%\miro-be-review\var` (cách ly). `C:\Miro\var\tasks.db` (245,760 bytes) không đổi trong quá trình review; DB cách ly sinh `tasks.db` 32,768 bytes riêng. Không browser thật, không live publish, không ghi production.
- Quy tắc quyền: GREEN = review độc lập rồi integrate; AMBER-1 = review trước integrate (report này); AMBER-2/RED = cần user, reviewer không duyệt thay.

---

# RE-REVIEW — Wave 02 Continuation (candidates 85579f0, 788c4f6, cb4760b, b3eb9a2 + ledger ae9d70c)

- Review owner: Independent Principal Backend Reviewer (session riêng của user). Ngày: 2026-11-28.
- Baseline giữ nguyên `5767dc5`. Candidates mới đã commit, chưa push: BE-A-002 (`85579f0`), BE-B-001 (`788c4f6`), BE-C-001 (`cb4760b`), BE-D2/BE-E2 (`b3eb9a2`) + ledger `ae9d70c`.
- Working tree còn bẩn: `M AGENTS.md`, `M docs/README.md`, FE `apps/web/*` (layout/providers/AppShell/drawers/navigation-config/scenario), `DESIGN_SYSTEM.md`, `docs/foundation/*`, `docs/trao_doi_chatgpt/`, `prototype/`, `repos/*` — thuộc phiên khác (Frontend/Antigravity/Reviewer). Reviewer BE không đụng, không verdict, không commit/push.
- Môi trường verify: `MIRO_BE_DB_DIR=%TEMP%\miro-be-review2\var` (cách ly). Production `C:\Miro\var\tasks.db` 245,760 bytes / `threads-publications.db` 36,864 bytes / `renders.db` 12,288 bytes — mtime `tasks.db` và `threads-publications.db` 15:00:10 (sau engineering, trước review); reviewer chạy test không ghi production (chỉ đọc size/mtime sau chạy). Không browser thật, không live publish.
- Tổng reviewer chạy lại lượt này: **35 + 89 + 54 = 178 passed, 4 skipped** (exit code 1 toàn do `PytestRemovedIn10Warning` CallSpec2, không phải fail).

## R1. F-RVW-01 → CLOSED (BE-A-002 85579f0, GREEN)

- `app.py:9-23` giờ `from .main import app, _resolve_tasks_db_path`, `create_app(db_path=None)` → `TaskStore(db_path or _resolve_tasks_db_path())` — honour `MIRO_BE_DB_DIR`, backward-compatible, đúng correction yêu cầu.
- Cộng thêm đúng hướng: lifespan close `threads_services` (gồm LibraryStore qua `.store.close()` fallback — vá slice `[1:]` bỏ sót LibraryStore cũ) + flush `threads_audit`; `StudioHandlers.root` honour `MIRO_STUDIO_ROOT`; `_native_repo()` honour `MIRO_REA_VIDEO_REPO`; `_DUBTOOL_ROOT` honour `MIRO_DUBTOOL_ROOT`; quét 32 hardcode có bảng (docstring provenance + default tương thích ngược giữ lại có lý do).
- Verify reviewer: nằm trong 178 passed (contracts+tasks+characterization 35; threads/eye/adapters 89; research/connections/schedule/agent/media 54). Production DB không đổi.
- **Verdict: PASS. F-RVW-01 CLOSED.**

## R2. F-RVW-02 → CLOSED với điều kiện giữ (BE-D2 b3eb9a2, GREEN)

- Evidence đối chiếu đầy đủ: BE `msg-<hex>`, `rnd_`-prefix, `web-*-<rev>`, models đã enforce cùng pattern, FE `req-<Date.now()>`, 83 publication IDs + 61 tasks + 2 renders production đều alnum+dash, UUID dash OK, retry tái dùng id gốc đã validate. Không consumer hợp lệ nào vỡ.
- Correction đã ghi cho Antigravity (handoff §C3/C9 + giữ FE sinh `req-<timestamp>`/UUID, input lạ 422-sớm là đúng). Không nới pattern, không migrate — fail-closed giữ nguyên.
- **Verdict: CONDITIONAL PASS (điều kiện = Antigravity giữ như handoff). F-RVW-02 CLOSED ở phía BE.**

## R3. F-RVW-03 → CLOSED (BE-E2 b3eb9a2, GREEN)

- Document-only: `x-permission-errors` vào 5 contracts (`tasks/threads/studio/publisher/render.json`) + fix stale C10 trong `tasks.json`; registry test parametrize +2 files +1 probe 409/`APPROVAL_NOT_FOUND`; revoke-no-approval → 409 giữ legacy status, code đọc được qua `error.code`.
- Không đổi status, không breaking. Trung thực thừa nhận C4–C6/C11–C13 chưa từng được định nghĩa ở bất kỳ tài liệu nào (grep `docs/verify` 0 hit) — xử lý đúng: contract-hóa 9 EP mới (research 6 + schedule 3), còn lại ghi handoff cho Antigravity/BE tiếp theo.
- Verify reviewer: `test_bee_01b_contracts` nằm trong 35 passed.
- **Verdict: PASS. F-RVW-03 CLOSED.**

## R4. F-RVW-04 → ĐÁP ỨNG ĐỦ ở mức CODE + REHEARSAL (BE-B-001 788c4f6, AMBER-1)

- Đọc diff trực tiếp, khớp từng điều kiện PART D report cũ:
  1. `registry.py`: `_open_db()` chung (`timeout=5.0` + WAL + `busy_timeout=5000`), canonical `threads-renders.db`/`threads-publications.db`, `MIGRATE_ENV_FLAG=MIRO_BE_MIGRATE_STORES`, `maybe_migrate_legacy_stores()` INSERT OR IGNORE không DELETE legacy, chỉ chạy khi flag `=1`; `close()` cả 2 store; `TaskStore` cũng WAL/timeout.
  2. `routers/renders.py:15` + `routers/publisher.py:32` bỏ module-global → `_get_store()` lazy canonical fallback + `set_store()` inject; `main.py::_init_threads_state` gọi `_migrate(var)` (no-op khi thiếu flag, `threads_migration` ghi state) rồi inject vào 2 routers; lifespan close thêm threads stores.
  3. `_persist` connections/platforms: nuốt OSError → `_note_persist_failure()` log warning + `persist_failures()` metric, giữ backward-compat không raise.
  4. Rehearsal evidence trên giấy đầy đủ: production sha256 trước/sau khớp (renders `8a04c02c…`, threads-renders `df874c6f…`, pubs `cbb9c7e5…`, threads-pubs `2f04b822…`); default startup skipped không đụng legacy; explicit flag migrate renders 2 + pubs 1 (canonical pubs 241 = 240 cũ + 1 legacy gộp, PK không đụng); record field-by-field true; replay/new/conflict-409/pub replay đúng; concurrent đa-connection 0 errors (9 InterfaceError cùng-connection là dự kiến sqlite, không phải regression WAL); restart đọc lại OK + WAL persist; rollback mở legacy trực tiếp + history 291 queued; disk-full warning + metric +1 không raise; corrupt JSON no-crash; HTTP inject `rr._store is threads_services[1]` True.
  5. Day-plan single-writer HOLD có lý do (cần lock liên tiến trình, vượt phạm vi) — chấp nhận, không chặn.
- Chưa chạy lại rehearsal script (đọc log trên giấy + verify code path). Apply production paths vẫn = AMBER-2, cần user duyệt riêng (PART L(1) report cũ giữ nguyên).
- **Verdict: APPROVE WITH CONDITIONS (code + rehearsal đạt; apply production chờ user AMBER-2). F-RVW-04 ĐÁP ỨNG ĐỦ ở mức engineering.**

## R5. BE-C-001 (cb4760b, AMBER-1) — APPROVE WITH CONDITIONS

- Đọc diff trực tiếp:
  - `eye/threads.py` (mới, 138 dòng): HOME DUY NHẤT `collect_post_records` + helpers (`_norm_tag_exact`, `TAG_RE`, `extract_eye_tag`, `_strip_post_id`, `_author_of_href`) — chuyển verbatim từ publisher giữ fix B1–B8.
  - `publisher.py`: `guard_duplicate(..., publication=None)` + `merge_publication(..., publication=None)` (None = `publication-threads.json` cũ); `_merge_publication` → wrapper; eye block → shim re-export từ `miro.eye.threads` (compat test/caller cũ).
  - `adapters/core.py`: guard/merge ủy thác về publisher truyền `spec.publication` — đúng hướng dedupe duplicate journal (P0(3)).
  - `eye/__init__.py`, `live.py:412`, `threads_page.py:33` import từ `miro.eye.threads` — luồng mắt gom về 1 home, `publisher.collect_post_records` không còn là home thật (P1(6) đóng ở mức home).
- Characterization 16 tests khóa behavior trước dedupe (journal layout 2-file khác tên theo platform → ủy thác qua tham số OK; claim TRƯỚC post/submit parity; UNKNOWN-never-replay 2 tests; wrong-actor/stale-lease/task-lifecycle/scheduler invariants) — reviewer chạy lại **16/16 trong 35 passed**, 131-test suite của engineering khớp hướng (reviewer chạy subset tương đương 89+54, không chạy full 131).
- Drift giữ nguyên có ghi rõ (không đổi semantics patch này): core journal `text[:200]` raw vs publisher `text_sha256`; `threads.run_reconcile` truyền sai vị trí arg (`want_tag=""`, shortcode vào `want_text` không dùng); caption lax/strict.
- Điểm còn mở reviewer ghi nhận (không chặn integrate, là follow-up):
  - `match_eye_records` vẫn nằm ở `publisher.py:496` (không chuyển sang `eye/threads.py` cùng home mới) — `adapters/threads.py:75` vẫn import từ publisher. Home mắt chưa trọn vẹn 100% (collect đã về, match còn ở publisher).
  - Drift fingerprint + `run_reconcile` sai arg + caption lax là tech-debt thật, cần patch riêng (không thể giữ mãi vì journal chứa raw text ở core là privacy smell).
- Không mở WRITE, không đổi TaskService/scheduler/permission, không browser thật.
- **Verdict: APPROVE (AMBER-1 được duyệt integrate 7 file BE-C; drift + match-housing là follow-up, không chặn). BE-C không còn NOT VERIFIED.**

## R6. STT / yt-dlp / VLM (phase Owner decision, không verdict kỹ thuật)

- `be-d2-stt-proposal.md` + H1/H4/H2 đã có file đề xuất; engineering không tải model/không egress/không VLM trong wave này — đúng policy chi phí. Reviewer không duyệt thay user. Giữ nguyên PART L(2–4) report cũ: user duyệt từng mục hay giữ BLOCKED/DENIED.

## Verdict tổng lượt continuation

| Patch | Verdict mới |
|---|---|
| BE-A-002 (85579f0) | **PASS** — F-RVW-01 CLOSED |
| BE-B-001 (788c4f6) | **APPROVE WITH CONDITIONS** — F-RVW-04 đáp ứng đủ ở code+rehearsal; apply production chờ user AMBER-2 |
| BE-C-001 (cb4760b) | **APPROVE** — F-RVW-04 tương tự (AMBER-1 integrate); follow-up: `match_eye_records` housing + 3 drift |
| BE-D2/BE-E2 (b3eb9a2) | **PASS** (BE-E2) / **CONDITIONAL PASS** (BE-D2, điều kiện Antigravity) — F-RVW-02/03 CLOSED phía BE |
| Phase 01B | **ACCEPT WITH EXPLICIT NON-CRITICAL LIMITATIONS** — toàn bộ findings Reviewer lượt 1 đã đóng/đáp ứng; BE-C đã có candidate (hết NOT VERIFIED); còn lại: apply BE-B-001 production (AMBER-2, chờ user), STT/egress/VLM (chờ user), day-plan lock + match housing + drift (backlog kỹ thuật), full suite >300s (chưa reproduce). |

## Follow-up mới (mở từ lượt này)

- F-RVW-05 (LOW, OPEN): `match_eye_records` còn ở `publisher.py`, chưa về `miro.eye.threads` cùng `collect_post_records`. Owner: BE-C wave sau.
- F-RVW-06 (MEDIUM, OPEN): drift journal fingerprint raw-text (core) + `run_reconcile` sai arg + caption lax/strict — cần patch riêng, không giữ mãi. Owner: BE-C + Product Owner (quyết semantics fingerprint).
- Không thêm finding cho working-tree bẩn của phiên khác (ngoài phạm vi, đã ghi nhận không đụng).

---

# ROUND 3 — Capability Completion & Activation Deep Review (HEAD ae9d70c, ngày 2026-11-28)

- 5 Review Subagent song song: REVIEW-A (day-plan lock/concurrency) + REVIEW-B (BE-B-001 sâu) + REVIEW-C (F-RVW-05/06) + REVIEW-D (STT/yt-dlp/media) + REVIEW-E (Library/Studio/Research/Agent/handoff). Đã nhận B, C, D. A + E đang chạy — sẽ bổ sung khi xong.
- Reviewer tự kiểm chứng độc lập: tổng suite **501 tests / 71 files** (`pytest --collect-only`); full suite chạy nền 1 lần với `MIRO_BE_DB_DIR=%TEMP%\miro-be-review3\var` (chưa có kết quả tại lúc ghi — không claim PASS).
- Test-count minh bạch các lượt reviewer chạy: lượt 1 (17 + 61 + 19 = 97, overlap `test_bee_01b_contracts` chạy 2 lần → unique ≈ 86); lượt 2 (35 + 89 + 54 = 178, overlap contracts/tasks giữa các lệnh → unique ≈ 150); skipped 3–4 toàn là legacy-dubtool-oracle khi `C:\dubtool` không mount + 2 skipped Slice04 cũ. Không suy diễn full-suite PASS từ subset.

## R7. BE-B-001 sâu (REVIEW-B, CONDITIONAL — khớp R4, bổ sung F1–F8)

- Runtime conflict `create()` → 409 đúng; **migration INSERT OR IGNORE nuốt conflict cùng-PK-khác-nội-dung lặng lẽ** (F1), `out` đếm `len(rows)` đọc chứ không đếm thực insert — receipt yếu.
- **Hiệu chỉnh từ reviewer:** `registry.py:164-247` đã có `detect_legacy_conflicts()` (so field-by-field renders 6 trường / pubs 5 trường) và `maybe_migrate:260-263` chặn migrate khi conflicts ≠ rỗng (trừ `MIRO_BE_MIGRATE_FORCE=1`) — REVIEW-B đọc bản chưa thấy hàm này. F1 giảm mức: còn đúng khi operator dùng FORCE, hoặc conflict phát sinh giữa lúc detect và insert (không lock).
- Không DELETE legacy (đúng); `resolve()` cùng-file được guard; src mở read-write không `mode=ro` (F7 nhẹ).
- WAL đủ 3 store + `busy_timeout=5000`; `close()` không checkpoint显式 (SQLite passive-checkpoint, chấp nhận); concurrent cùng-connection InterfaceError là bản chất sqlite3 (đồng ý handoff).
- Rollback revert-code + xóa-unified về cơ bản đủ (grep không còn cache path cũ); `skipped=True` sạch không nửa vời.
- Mở mới: F3 migrate-exception nuốt không log (`main.py:186-187` → cần 1 dòng `logger.exception` trước AMBER-2); F4 counter `persist_failures()` không reset → test pollution (reset() không reset counter, cả connections + platforms); F5 `_persist` chỉ catch OSError (TypeError từ json.dumps lọt → 500); F6 double-migrate race (2 process flag=1, winner bất định khi conflict); F2 `create()` check-then-insert không atomic (2 request cùng lúc → IntegrityError 500 thay vì 409).
- **Verdict giữ: APPROVE WITH CONDITIONS.** Điều kiện AMBER-2 bổ sung: (1) backup byte-level + sha256 cả 4 file; (2) single migrator, không bật flag khi BE cũ còn ghi legacy; (3) verify nội dung (row-count + field-by-field), không tin `out` count; (4) log exception migrate; (5) runbook ghi rõ single-migrator + xử lý conflicts (detect trước, FORCE chỉ khi đã review từng conflict). F2/F4/F5 backlog wave sau.

## R8. F-RVW-05 (REVIEW-C) — collector housing ĐẠT 100%, match ở lại publisher theo thiết kế

- `eye/threads.py` là home thật duy nhất của `collect_post_records` + 6 helpers; publisher chỉ shim re-export (`is`-identical, có test khóa `:285`); 3/3 caller (`eye/__init__.py:315`, `live.py:412`, `threads_page.py:33`) trỏ home mới.
- `match_eye_records` (`publisher.py:496-543`) + `verify_receipt` ở lại publisher — phân tầng mắt (collect) / não (match) đúng luật REA-MẮT, không phải vi phạm; handoff cần 1 dòng ghi rõ để không bị đọc nhầm. `adapters/threads.py:75` import match từ publisher (2 home mắt→não, đúng thiết kế).
- F-RVW-05 giữ LOW/OPEN (handoff 1 dòng + cân nhắc housing match ở wave sau).

## R9. F-RVW-06a run_reconcile — NẶNG HƠN HANDOFF MÔ TẢ (dead-code, luôn UNKNOWN)

- `adapters/threads.py:76` gọi `match_eye_records(readback, account, "", shortcode, [])`: `want_tag=""`, shortcode rơi vào `want_text` (param cố ý không dùng) → fallback loop `pid in []` luôn False + tag falsy → **luôn `return None` → luôn UNKNOWN**. Không bao giờ VERIFIED dù readback đúng. Không test nào khóa behavior này (sửa không vỡ test).
- Sửa arg đúng vẫn thiếu lớp `verify_receipt` (publisher single/batch path đều gọi, `run_reconcile` return VERIFIED trực tiếp) → scenario post_id-đúng/tag-sai sẽ pass oan nếu known_ids chứa post_id lạ (thiết kế legacy post_id-ưu-tiên, nhưng thiếu lớp check thứ hai).
- **Finding mới F-RVW-07 (HIGH, OPEN): `run_reconcile` là dead-code xác minh — mọi monitor dựa vào nó đều mù (fail-closed, không post nhầm nhưng mù).** Correction: ký lại signature `(shortcode, account, readback, *, want_tag="", known_ids=None)`, gọi match đúng args + bắt buộc verify-tương-đương trước VERIFIED; test mới (tag đúng → VERIFIED; tag rỗng + known rỗng → UNKNOWN; post_id-đúng/tag-sai → quyết pass/reject rõ + docstring). Owner: BE-C.

## R10. F-RVW-06b/c + invariant yếu nhất (REVIEW-C)

- Core journal `text[:200]` raw (privacy + không verify được) vs publisher `text_sha256` (test khóa `"text" not in journal`); không nơi nào đọc journal core để verify (đó chính là lỗ hổng — invariant fingerprint chỉ tồn tại ở publisher path). **F-RVW-06 giữ MEDIUM, nâng thành HIGH cho phần raw-text (privacy): F-RVW-08.**
- Caption lax/strict: không gây FINGERPRINT_CONFLICT oan (mã lỗi không tồn tại trong codebase) mà gây **miss âm thầm → UNKNOWN** (shortcode ngắn → `Intent.tag=""` → mất nhánh tag-match, chỉ còn cứu bằng known_ids).
- **Điểm yếu nhất toàn review: `publisher.py:792` (+`:801,:811,:818,:839`) Phase A `run_batch` dùng `atomic_save` ghi đè journal, không `claim_attempt` O_EXCL, không guard lại trong loop — batch crash-retry có thể ghi đè journal UNKNOWN/AWAITING thành submit mới, phá chính invariant claim mà single path vừa khóa bằng test. F-RVW-09 (HIGH, OPEN).** Correction: Phase A khởi tạo bằng `claim_attempt`; `FileExistsError` → skip `UNRECONCILED_ATTEMPT`, không ghi đè; test pre-tạo journal UNKNOWN → run_batch giữ nguyên + skip.
- Matrix invariants: UNKNOWN-never-replay giữ cả 2 path (mạnh); journal-before-submit single parity OK; verify-actor/approval/group-reconcile ở core path yếu hơn (ủy thác page / không approval / trust-page stub) — drift theo thiết kế worker generic, ghi nhận.
- **Verdict BE-C-001 điều chỉnh: APPROVE → CONDITIONAL APPROVE** (integrate được; F-RVW-07/08/09 là follow-up bắt buộc wave sau, không để drift mãi).

## R11. Media/STT/yt-dlp (REVIEW-D) — readiness trung thực, checklist PO giữ nguyên

- Ready: probe/shots/keyframes (ffmpeg), transcript-track nhúng, audio numpy, ephemeral cleanup, `evaluate_capabilities` (code).
- Conditional (dùng ngay với uncertainty): `analyze_native` (--no-vlm, fail-closed khi thiếu venv), classify heuristic (mọi output `uncertain` + giữ probs, 3 label mù pixel không đoán), OCR pixel (fail rõ khi không chữ), stems/HPSS native.
- Blocked: STT/diarization (`speech_native_status` chỉ `import sherpa_onnx`, không pin model/version/checksum; `MIRO_STT_MODEL_DIR` chỉ có trong proposal, chưa code nào đọc; diarization phase-1 local chưa có code) — giữ BLOCKED.
- yt-dlp: research provider enforce code (200MB/30p/360p + timeout + temp-ephemeral cleanup mọi path), **không whitelist domain (SSRF/egress tùy URL)**, và trần này **chỉ có ở research provider** — 3 adapter (`flow/threads/instagram`) + `studio/media|pipeline` là đường tải thứ 2/3 không trần/không pre-check. **Giữ BLOCKED production tới khi whitelist + SSRF guard + quyết định áp trần chung hay khóa các đường kia.**
- Generation gate mỏng hơn tuyên bố: `require_generation_approval` chỉ check `approved is True` (không bind task-id/journal); `remake_plan_native`/`review_flow_status`/`moments_native` không gọi gate (an toàn hôm nay nhờ hard-code --no-vlm/--no-render, nhưng không có lớp chặn kiến trúc). DENY mặc định đúng cho hiện trạng; mở lần đầu cần bổ sung bind + journal trước.
- `test_no_direct_media` lỗ hổng nhỏ: ALLOW cả file `media_provider.py` (chứa subprocess yt-dlp — sửa file thêm ffmpeg phân tích không bị bắt); regex không bắt `importlib`/`__import__`/`import yt_dlp` (underscore). Không phải bypass hôm nay, ghi nhận siết wave sau.
- Không HOLD oan: transcript-track, OCR-có-chữ, classify-heuristic cho Agent dùng ngay với nhãn uncertainty (MEDIA-1 trong checklist PO).

## Verdict tổng Round 3 (cập nhật)

| Patch / mục | Verdict |
|---|---|
| BE-A-002 | PASS (giữ) |
| BE-B-001 | APPROVE WITH CONDITIONS (giữ, điều kiện AMBER-2 bổ sung single-migrator + log exception + verify nội dung) |
| BE-C-001 | **CONDITIONAL APPROVE** (điều chỉnh từ APPROVE: F-RVW-07 dead-code reconcile + F-RVW-08 raw-text journal + F-RVW-09 Phase A overwrite là follow-up bắt buộc) |
| BE-D2/BE-E2 | PASS / CONDITIONAL PASS (giữ) |
| STT/diarization | BLOCKED (giữ; checklist STT-1/2/3 cho PO) |
| yt-dlp egress | BLOCKED production (giữ; cần whitelist + SSRF guard + xử lý 4 đường tải ngoài provider) |
| VLM/generation | DENY mặc định (giữ; mở cần gate bind task-id + journal) |
| REVIEW-A (day-plan lock) + REVIEW-E (Library/Studio/Research/Agent/handoff) | PENDING — bổ sung khi subagent xong |
| Phase 01B | **ACCEPT WITH EXPLICIT NON-CRITICAL LIMITATIONS (giữ)** — không tuyên bố Backend Ready: còn AMBER-2, STT/egress/VLM, F-RVW-05/07/08/09, day-plan lock, full-suite reproduce. |

## PART A — Executive Verdict

| Patch / Handoff | Verdict | Ghi chú |
|---|---|---|
| BE-A-001 (`1b0805f`) DB isolation | **PASS** | tasks.db + lease.db tôn trọng `MIRO_BE_DB_DIR`, backward-compatible, lifespan close. Còn sót 1 entry point (F-RVW-01, LOW). |
| BE-D-01/02/03 (`62bc0cf`) docstring + label + request_id pattern | **CONDITIONAL PASS** | Doc-only đúng; request_id 422-sớm là fail-closed có chủ ý. Điều kiện: xác nhận FE chỉ gửi `^[A-Za-z0-9_-]{1,80}$` (F-RVW-02). Media live claim giữ ở mức đã chạy (probe/shots/keyframes), phần còn lại là code-path/HOLD — không quảng cáo quá. |
| BE-E-01/02/03 (`94e21ff`) envelope + remote_id + events pagination + contracts | **CONDITIONAL PASS** | Additive đúng, 61 passed cách ly. Điều kiện: `_err` vẫn trả 409 cho mọi PermissionError phi-TASK_NOT_FOUND (giữ legacy, F-RVW-03); channel enum C3 + base-url C9 vẫn mở cho Antigravity. |
| BE-B-001 AMBER-1 (unify Render/PublicationStore + WAL) | **APPROVE WITH CONDITIONS — chưa apply, chưa verify runtime** | Handoff rehearsal PASS trên giấy + logic đúng (INSERT OR IGNORE, WAL, inject thay module-global). Chỉ được apply khi đủ điều kiện §PART D (backup + sha256, migrate 1 lần, keep fallback, verify rollback). Động vào `C:\Miro\var` thật = chạm AMBER-2 → cần user xác nhận riêng. |
| BE-C (journal/eye dedupe) | **NOT VERIFIED** | Chưa bàn giao. P0(3) duplicate journal + P1(6) eye ngoài `miro/eye/` vẫn mở. |

**Overall:** 3 patch GREEN đạt (2 conditional với điều kiện nhẹ, không che safety/data blocker). BE-B-001 được duyệt phương án, chưa được duyệt apply. Phase 01B **CHƯA THỂ ACCEPT** — còn BE-C + apply/verify BE-B-001 + các P0 mở (WRITE-disabled document, zero-auth, SPLIT chưa unify runtime).

## PART B — Patch Register

| Patch ID | Owner | Risk | Changed Files | Verification (reviewer chạy lại) | Findings | Verdict |
|---|---|---|---|---|---|---|
| BE-A-001 | BE-A | GREEN | `main.py`, `tasks/service.py` (+ledger/handoff docs) | `test_bee_01b_contracts + test_tasks` 17 passed, DB cách ly tách khỏi production | F-RVW-01 (LOW, sót `app.py:22`) | PASS |
| BE-D-01/02/03 | BE-D | GREEN | `agent/router.py`, `publishing/publisher.py`, `research/service.py`, `routers/studio.py` (+be-d-handoff) | `test_agent + test_research_media_provider + media_intel_p0/p1 + no_direct_media` 19 passed; schema `bad id!!` → 422, `ok-123_abc` accept (theo handoff) | F-RVW-02 (MEDIUM, request_id contract) | CONDITIONAL PASS |
| BE-E-01/02/03 | BE-E | GREEN | `http_errors.py` (mới), `main.py`, `tasks/router.py`, `routers/publisher.py`, `research/router.py`, `test_bee_01b_contracts.py`, `contracts/{threads,tasks,studio}.json` | `contracts+tasks+publisher_threads+threads_flow+realdata+publish_http+research+connections+slice04_runtime_ui` **61 passed, 3 skipped** | F-RVW-03 (LOW, 409 cho permission), C3/C9 mở | CONDITIONAL PASS |
| BE-B-001 | BE-B | AMBER-1 | Chưa đổi code (handoff doc) | Đọc handoff + rehearsal log trên giấy; chưa chạy lại rehearsal | F-RVW-04 (điều kiện apply), các P1 liên quan mở | APPROVE WITH CONDITIONS (plan only) |

## PART C — Cleanup Review

- Không có file/module/dependency nào bị xóa trong 3 patch GREEN. Toàn bộ là additive + doc-only + validation siết.
- `git status`: working tree còn bẩn `M AGENTS.md, M docs/README.md` + untracked `DESIGN_SYSTEM.md`, `docs/foundation/DESIGN_SYSTEM.md`, `docs/trao_doi_chatgpt/`, `prototype/`, `repos/*`, `apps/web/*` — ngoài phạm vi BE Phase 01B, reviewer không đụng, không verdict; yêu cầu BE không commit nhầm `docs/ba-ben/`, `repos/`, `prototype/` vào production.
- Không phát hiện xóa research assets / user data / accepted slice assets.

## PART D — Architecture & Ownership Review (trọng tâm BE-B-001)

Handoff BE-B nhận diện đúng post truth phân kỳ 2 chiều (renders truth ở router singleton 2 rows vs threads 0 rows; publications truth ở threads 225 rows vs router 0 rows) và đề xuất unify về `threads-*.db` + migrate legacy 2 rows bằng INSERT OR IGNORE — đúng hướng (owner nghiệp vụ = threads flow, kỹ thuật = 1 nơi init trong `main.py` inject vào routers).

Điều kiện bắt buộc trước khi apply (F-RVW-04):
1. Backup `C:\Miro\var\{renders,threads-renders,publications,threads-publications}.db` + ghi sha256 vào journal trước migrate.
2. Migration chỉ INSERT OR IGNORE, không DELETE legacy; rollback = revert code + xóa file unified nếu sinh ra; verify rollback `GET /renders/{id}` cũ 200 + history còn queue.
3. `registry.py` + `storage/db.py:36` thêm `timeout=5.0` + `PRAGMA journal_mode=WAL; busy_timeout=5000` (mẫu đúng đã có ở `browser/lease_store.py:43-59`).
4. Bỏ `_store = RenderStore()/PublicationStore()` module-level (`routers/renders.py:15`, `routers/publisher.py:32` — reviewer grep xác nhận vẫn tồn tại ở HEAD), nhận store inject, giữ fallback lazy-init canonical cho test cũ.
5. Không đổi schema, journal, worker, FE contract trong patch này.
6. Áp dụng trên production paths = chạm AMBER-2 → cần user xác nhận riêng sau khi reviewer verify rehearsal live trên bản sao.

Các P1 liên quan ghi nhận đúng, ngoài patch này: `_persist` nuốt OSError (`connections/store.py:27-32`, `platforms/store.py:42-49`), PermissionStore RAM volatility, day-plan dual-writer (boot + ensure/patch) không lock. Không chặn BE-B-001 nhưng phải vào backlog.

## PART E — Capability Review (15 nhóm, phạm vi patch)

| Capability | Verdict trong phạm vi patch | Ghi chú |
|---|---|---|
| Standalone runtime / tasks lifecycle | PASS (BE-A-001 + regression tasks 14) | DB isolation đúng; lifespan close đúng (`storage/db.py:110`). |
| Browser/Gateway/REA-mắt | Không đổi, giữ nguyên | WRITE-disabled vẫn fail-closed (audit P0(1) vẫn mở ở mức document). |
| Media Intelligence | CONDITIONAL (BE-D handoff trung thực) | probe/shots/keyframes đã chạy live; STT MODEL_MISSING, generation DENIED, full decompose/yt-dlp/Demucs/TTS là HOLD (H1–H5) — không fake success. |
| Studio (31 EP) | CONDITIONAL PASS | Mount đủ; request_id 422-sớm đúng chỗ (handler `_REQUEST_ID_RE` đã enforce). |
| Publishing/Threads | PASS (regression threads_flow/realdata/publish_http trong 61 passed) | remote_id=None additive, không đổi idempotency `(publication_id, attempt_id)`. |
| Research (6 EP) | PASS | NullProvider honest-empty + label đúng; `MediaIntelProvider` là đường frames thật duy nhất (chưa verify live — HOLD H4). |
| Agent (6 tool + router) | PASS ở mức label | `keyword-prototype` đúng, không quảng cáo planner. web.search/read stub honest-empty. |
| Schedule/Connections/Platforms/Desktop/Library | Không đổi trong 3 patch | Day-plan split + permission volatility vẫn mở (P1). |
| Contracts/API (88 EP) | CONDITIONAL PASS | C1 đóng (giữ 404, không EP giả), C2/C7/C8/C10 đóng additive, C3/C9 + C4–C6/C11–C13 mở cho Antigravity — đúng phân công. |

## PART F — Security & Safety

- Không mở thêm quyền, không production migration, không live WRITE, không remote access, không đụng trust boundary. Fail-closed giữ nguyên: media thiếu file → `MEDIA_UNVERIFIED`/`FAILED_BEFORE_POST`; WRITE production → `AUTH_REQUIRED`; unknown task/publication → 404 envelope.
- Zero-auth inbound (P0 vận hành) vẫn tồn tại — đã được handoff BE-E §5 khai báo trung thực (chỉ localhost). Mọi expose LAN/internet phải thêm authN trước (không thuộc patch này).
- Runtime isolation trong review: mọi pytest chạy với `MIRO_BE_DB_DIR=%TEMP%\miro-be-review\var`; production DB không đổi (xác nhận size/mtime sau chạy).

## PART G — Test & Runtime Verification (reviewer chạy)

| Lệnh (trong `C:\Miro\apps\backend`, `MIRO_BE_DB_DIR=%TEMP%\miro-be-review\var`) | Kết quả |
|---|---|
| `pytest test_bee_01b_contracts.py test_tasks.py` | 17 passed |
| `pytest test_bee_01b_contracts test_tasks test_publisher_threads test_threads_flow test_publisher_realdata test_threads_publish_http test_research test_connections test_slice04_runtime_ui` | **61 passed, 3 skipped** |
| `pytest test_agent test_research_media_provider test_media_intel_p0 test_media_intel_p1 test_no_direct_media` | 19 passed |
| Full suite `pytest tests -q` | **Không chạy** (audit ghi >300s/timeout; reviewer chỉ claim subset trên, không suy diễn full PASS). |

## PART H — API & Antigravity Handoff

- Đọc `error.code`/`error.message` mới; `detail` legacy giữ byte-identical (trừ run-message fail giữ `{ok:false, error:STRING, task_id}`). Permission denied phi-TASK_NOT_FOUND vẫn 409 (legacy, F-RVW-03) — FE mới nên đọc code, không suy luận từ status.
- `remote_id` luôn có mặt (None cho tới khi reconcile có content thật). Events `?limit=&after=` additive (default full list).
- Contracts mới `contracts/{threads,tasks,studio}.json` từ source thật + registry test đọc live routes (không snapshot chết) — đủ căn cứ cho Antigravity, với blockers mở đã liệt kê (WRITE-disabled, SPLIT, zero-auth, C3 enum, C9 base-url).

## PART J — Findings Register

- F-RVW-01 (LOW, OPEN): `miro/app.py:22` `create_app` vẫn hardcode `C:\Miro\var\tasks.db` khi `db_path=None` — fix BE-A-001 chưa bao hết. Correction: honour `MIRO_BE_DB_DIR` ở đây giống `main.py`. Owner: BE-A.
- F-RVW-02 (MEDIUM, OPEN): `routers/studio.py` siết `request_id` 17 schema sang `^[A-Za-z0-9_-]{1,80}$` — request_id legacy chứa ký tự khác (space, unicode, dot) giờ 422 ở HTTP boundary thay vì 409 muộn ở handler. Correction: BE-D/FE đối chiếu log/probe request_id FE đang gửi; nếu có dạng cũ thì hoặc nới pattern hoặc migrate FE trước khi coi là non-breaking. Owner: BE-D + FE.
- F-RVW-03 (LOW, OPEN): `_err` + conflict handler trả 409 cho mọi `PermissionError` (VD `APPROVAL_REQUIRED`) — giữ legacy, không regression, nhưng FE mới cần đọc `error.code` thay vì status. Correction: document trong contract (đã có 1 phần), không đổi status trong patch này. Owner: BE-E.
- F-RVW-04 (AMBER-1 conditions, OPEN): điều kiện apply BE-B-001 tại PART D. Owner: BE-B; approval apply production paths cần user (AMBER-2).

## PART K — Missing Work (trong phạm vi 01B, chưa xong)

1. BE-C journal/eye dedupe (P0(3) + P1(6)): chưa bàn giao → blocker lớn nhất còn lại.
2. Apply + verify runtime BE-B-001 (cần user duyệt AMBER-2 cho production paths).
3. Wire/document chính thức WRITE-disabled (P0(1)); bind loopback + authN policy (P0(4)).
4. `_persist` log thay vì `pass`, SQLite WAL/timeout + test song song, PermissionStore persist/document volatility, day-plan single-writer.
5. Full suite >300s chưa reproduce local (BE-E S5/S6) — mọi claim "449 pass" vẫn là dẫn docs.

## PART L — Product Owner Decisions (cần user)

1. Duyệt/không duyệt apply BE-B-001 lên production paths (`C:\Miro\var` thật) — AMBER-2.
2. STT model ~500MB+ (H1), network egress yt-dlp policy (H4), VLM/generation approval flow (H2): tải/mở hay giữ BLOCKED/DENIED.
3. `request_id` pattern (F-RVW-02): chấp nhận 422-sớm cho id lạ (fail-closed) hay yêu cầu tương thích rộng hơn.

## PART M — Backlog còn lại

- Ready: F-RVW-01 (app.py env), F-RVW-03 (document 409-permission trong contract).
- Approval required: PART L(1–3).
- Deferred: full E2E media (decompose/STT/Demucs/TTS), CI tách nhóm <5 phút, tách `media_intel` 1200 dòng + `tasks/routing` khỏi god-service.

## PART N — Final Acceptance Recommendation

**REJECT PENDING CORRECTIONS — ở cấp PHASE (không phải cấp patch).**

- 3 patch GREEN: 1 PASS + 2 CONDITIONAL PASS với điều kiện nhẹ, được phép integrate sau khi ghi nhận F-RVW-01/02/03.
- BE-B-001: phương án được duyệt (AMBER-1), chưa được phép apply lên production (chờ user AMBER-2 + verify rollback).
- Phase 01B chưa accept: còn BE-C chưa bàn giao + SPLIT chưa unify runtime + WRITE-disabled/zero-auth chưa đóng ở mức production.

---

# FULL BATCH REVIEW — Wave 03 (baseline 5767dc5 -> candidate cc61bba, 2026-11-28)

- Candidate co dinh: `cc61bba`. Wave 03 = `5abee84` + `73af5ed` + `3ea5f12`. Diff toan batch: 54 files, +3267/-288. Khong review moving target.
- Working tree ban (FE Antigravity + phien khac) — khong sua/reset/stash/commit, khong verdict FE. REV-C xac nhan HEAD drift cc61bba->9da511b la frontend-only, backend diff empty → verify tai cc61bba van hieu luc.
- 5 Review Subagent: REV-A + REV-B + REV-C + REV-D nhan day du; REV-E chi tra interim — reviewer dung interim da verify + tu kiem chung phan con lai (bind, characterization diff, studio count).
- Moi truong: MIRO_BE_DB_DIR=TEMP cach ly. Production DB chi doc size/mtime. Khong browser that, khong live publish, khong tai model, khong egress moi, khong VLM.

## FB-1. Patch Register (11 commits)

| Commit | Noi dung | Verdict |
|---|---|---|
| `1b0805f` BE-A-001 | tasks.db + lease.db honour env, lifespan close | PASS |
| `62bc0cf` BE-D-01/02/03 | docstring, label, request_id 18 schema | CONDITIONAL PASS (F-RVW-02) |
| `94e21ff` BE-E-01/02/03 | envelope, remote_id, events pagination, contracts | CONDITIONAL PASS (F-RVW-03/C3/C9) |
| `85579f0` BE-A-002 | F-RVW-01 app.py env, lifespan, MIRO_STUDIO_ROOT/REA_VIDEO/DUBTOOL env | PASS |
| `788c4f6` BE-B-001 | unify stores canonical + WAL + explicit-flag migrate | APPROVE WITH CONDITIONS (AMBER-2 cho user) |
| `cb4760b` BE-C-001 | journal dedupe + eye home + 16 tests | CONDITIONAL APPROVE -> xem FB-2 |
| `b3eb9a2` BE-D2/BE-E2 | 422-som + STT proposal + handoff + contracts | PASS / CONDITIONAL PASS |
| `5abee84` Wave 03 | BE-C2 match relocation + journal merge + reconcile fix; studio 34 routes + persist; research/agent wiring; readiness; conflict detect | Xem FB-2–FB-7 |
| `73af5ed` | test-only: 6 expectation sua theo API that | OK (khong noi long — REV-C xac nhan tung cai) |
| `3ea5f12` | dispatch_window importlib (shadowing) | Root cause dung (REV-A + REV-C cung ket luan) |
| `cc61bba` | Ledger docs-only | — |

- Regression Wave 03 len patch cu: `5abee84` khong cham main.py/app.py; cham registry.py nhung tuong thich (read-only detect + gate, default skipped giu nguyen). Khong regression.

## FB-2. Findings Verification

| Finding | Status | Evidence |
|---|---|---|
| F-RVW-01 app.py env | CLOSED | app.py:24 honour env; 15 hardcode con lai toan environ.get default |
| F-RVW-02 request_id | CLOSED phia BE | handler _REQUEST_ID_RE defense-in-depth giu |
| F-RVW-03 envelope | CLOSED phia BE | x-permission-errors + research/schedule contracts; C3/C9 quyet o BFF kha thi |
| F-RVW-04 migrate | DAP UNG DU code+rehearsal | Xem FB-3 |
| F-RVW-05 match housing | CLOSED | home that eye/threads.py:143; publisher shim is-identical co test khoa; callers import tu eye |
| F-RVW-06a journal sha256 | CLOSED | core.py:9-10 du hashlib+json (import co tu 5abee84); claim chi sha256; merge giu fingerprint; test PASS |
| F-RVW-06b run_reconcile arg | CLOSED | threads.py:73-82 shortcode -> known_ids; test 3 case PASS |
| F-RVW-06c caption lax/strict | CLOSED document + parity lock | miss-ro (UNKNOWN + never-replay), khong miss-am-tham, khong conflict-oan; test 5 edge cases PASS |
| F-RVW-07 dead-code reconcile | CLOSED | fix arg + test khoa; group-reconcile read-only |
| F-RVW-08 raw-text journal | CLOSED | single + core + Phase A deu sha256-only |
| F-RVW-09 Phase A overwrite | CLOSED | stopped-flag defer; claim co sha256; awaiting save co sha256; verified giu ack_* |

- Invariants (REV-C verify lai): UNKNOWN-never-replay giu; journal-before-submit single + Phase A giu; verify-actor truoc moi post; approval-bound; group-reconcile read-only; fingerprint chain; duplicate prevention 2 lop. Verdict: SAFE TO PROCEED (offline-verified).

## FB-3. Data Migration — CONDITIONAL

- `detect_legacy_conflicts` (registry.py:164-247) goi trong maybe_migrate:260-263; conflicts + khong FORCE → skip + reason. FORCE chi bypass gate, van INSERT OR IGNORE (REV-B verify TEMP).
- Cau hoi §5 — tra loi ro: no-migration startup KHONG mat byte (file legacy giu nguyen) nhung NGUOI DUNG MAT TRUY CAP: canonical rong → GET renders/pubs legacy 404 (REV-B verify TEMP: migrate {renders:2, pubs:1} phuc hoi). Threads history (241 pubs canonical) khong anh huong. Day la access loss — runbook phai ghi buoc migrate bat buoc hoac bo sung fallback-read (hien chua co).
- Idempotent du lieu nhung `out` count van phong len(rows) + khong log conflict ignore — AMBER-2 phai verify row-count + field-by-field.
- Rollback an toan voi dieu kien backup byte-level + sha256 truoc migrate.
- Con mo: create() race; merge_publication race; _persist JSON khong atomic; backup-WAL chua runbook dung; migrate exception nuot o main.py:186-187.
- Dieu kien AMBER-2 (PO duyet): backup+sha256 4 file; single-migrator; verify noi dung tay; log exception; runbook single-migrator + xu ly conflicts.

## FB-4. Capability Coverage (15 nhom + Library)

| # | Nhom | Readiness | Verdict |
|---|---|---|---|
| 1 | Standalone Runtime | Ready | PASS (REV-A CONDITIONAL GREEN; bea3 3 + slice04 6 PASS) |
| 2 | Browser Connection | Ready | Giu |
| 3 | Autonomous Browser | Conditional | Giu |
| 4 | Desktop Automation | Ready | PASS (importlib dung; launcher bind 127.0.0.1 verify, khong 0.0.0.0) |
| 5 | Media Intelligence | Ready P0 / Blocked STT-VLM dung policy | Giu; Wave 03 khong cham media_intel |
| 6 | Media Studio 34 routes | Ready code / Conditional contract | Code PASS (spot-check 5 ops khop); contract thieu 3 routes moi |
| 7 | Publishing | Ready offline | SAFE TO PROCEED (live publish van cam) |
| 8 | Internet Research 6 EP | Conditional | PASS code-path; title-tab split sai minor |
| 9 | Content & Marketing | Ready | Giu |
| 10 | Scheduler & Workflow | CHUA DAT multi-process | F-RVW-10 giu: khong lock lien tien trinh |
| 11 | Agent 6 tool | Conditional prototype | PASS label; editor.cut thieu test rieng; honesty-note FE chua consume |
| 12 | Project Context | NOT PRESENT | Xac nhan, khong claim sai |
| 13 | Quality & Security | Conditional | Bind 127.0.0.1 verify; expose LAN can authN |
| 14 | Knowledge/Library | Ready via threads; NOT ACTIVATED standalone | MISSING M1: chua router /library, chua contract/HTTP test (~0.5–1 ngay) |
| 15 | Live & Remote Workspace | Ready single-instance | Giu |

- Bo sot du dieu kien (ordered): M1 Library router (AMBER contract-first); studio 3-route contract (GREEN BE-E); fetch_metadata tab-safe 1 dong; FE honesty-note; editor.cut test.

## FB-5. Contract + Antigravity Handoff

- Live router 34 studio routes (grep 34 decorator) vs contracts/studio.json 31 ops — thieu 3: preview/frame, timeline/open, pipeline/unblock. BE-E follow-up chua lam o HEAD (handoff H6 khai bao, khong phai sot len).
- be-antigravity-handoff.md §9 + §10 la uncommitted working-tree (git show cc61bba = ledger-only; last commit cham file = b3eb9a2): NGOAI candidate — pham vi chua nghiem thu. Yeu cau Engineering ban giao snapshot tai lieu rieng; khong dung uncommitted doc lam evidence.
- Registry test khop 31 cu (dung) — can update khi contract len 34. C3/C9 chot o BFF kha thi.

## FB-6. Scheduler & Concurrency

- Sequential tests PASS khong dung lam evidence concurrent safety; single-process dung; multi-process locking KHONG CO.
- Ma tran race: 2x ensure last-writer-wins; boot x ensure phan ky; touch x PATCH lost-update; 2 worker cung batch double-post; 2x merge mat entry; _emit racers; dedupe TOCTOU; restart budget bypass (off-by-one RECOVER_BUDGET=3 chan o >=2); 2 launcher. Reconcile concurrent idempotent.
- F-RVW-10 (HIGH, OPEN) giu: multi-process CHUA DAT. Single-instance OK; multi-instance phai lock truoc.
- Reviewer-run phat hien 1 test FAIL: test_schedule_wiring.py::test_day_plan_status_pause_blocks_run_batch — select_due_intents tra NO_SLOT thay vi PAUSED sau PATCH paused (42 passed, 1 failed). Ghi F-RVW-11. Khong che giau.

## FB-7. Security

- Policy giu: WRITE disabled; VLM DENIED; khong live publish; khong mo trust boundary.
- Zero-auth localhost-only: bind that windows/miro.py:283-284 (--host 127.0.0.1:8770); khong 0.0.0.0/uvicorn.run trong miro/ (grep 0 hit). Expose LAN/internet phai them authN.
- Generation gate mong hon tuyen bo: DENY mac dinh dung; mo lan dau can bind + journal.

## FB-8. Independent Test Execution (TEMP cach ly)

| Lenh | Ket qua |
|---|---|
| test_bee_01b_contracts + test_be_c3_followup | 29 passed (contracts 14 + c3 15; ledger ghi 18 la overstated) |
| test_be_c3_followup + test_bea3_standalone + test_library | 24 passed (15+3+6) |
| + test_schedule_wiring | 42 passed, 1 FAILED (NO_SLOT vs PAUSED → F-RVW-11) |
| Full suite (nen, TEMP full) | INCONCLUSIVE (stream dung ~41%, chua exit code — khong claim) |
| Total collect-only | 501 tests / 71 files |
| Skipped | 3–4 dubtool-oracle + slice04 cu |
| Overlap | contracts x2, c3 x3 — khong cong don. Unique reviewer-run ~43 cases + 1 fail |

## FB-9. Final Correction Batch

MUST FIX BEFORE PHASE ACCEPTANCE:
- F-RVW-11 (MEDIUM, MOI, OPEN): test_day_plan_status_pause_blocks_run_batch FAIL. Actual NO_SLOT, expected PAUSED. Impact: pause khong chan batch dung semantics. Correction: sua thu tu check paused-truoc-slot hoac rebind memory sau PATCH + test lai. Required: test FAIL phai PASS + case paused→ensure→run_batch skip. Owner: BE-A/scheduler. Acceptance: 43/43 PASS, 0 fail.
- AMBER-2 migration gate (PO duyet): backup+sha256; single-migrator; verify tay; log exception; runbook backup-WAL + buoc migrate bat buoc.

SAFE FOLLOW-UP: studio contracts 31→34 + registry test (BE-E); fetch_metadata tab-safe + editor.cut test + FE honesty-note (BE-D/E/FE); _persist atomic + save_plan fsync + counter reset + create() atomic + out count thuc + per-conflict log (BE-B); ledger 18→15 (docs); desktop export shadowing (tech-debt).

OWNER APPROVAL (PO, khong duyet thay): migration; STT-1/2/3; YT-1/2 (whitelist + SSRF + 4 duong tai); GEN-1 (bind + journal); single-vs-multi-instance (F-RVW-10).

RESEARCH REQUIRED: diarization phase-1 vs phase-2; Project Context cold-start (NOT PRESENT).

PRODUCT ARCHITECTURE: Library router activation M1 (AMBER contract-first); day-plan single-writer vs lock.

## FB-10. Final Phase Verdict

- Cleaner: match ve 1 home + shim is-identical; journal unify sha256; reconcile dung args; caption parity 5 edge; timeline/canvas persist; /livez//readyz additive; importlib fix dung; 6 test-expectation sua theo API that.
- Stronger: UNKNOWN-never-replay + journal-before-submit + verify-actor + approval-bound + fingerprint chain co test khoa; WAL 3 stores; conflict gate; backup/rollback ro; localhost-bind verify.
- More Capable: studio 31→34 routes; research MediaIntelProvider live; agent honest-note; readiness gaps API.
- API readiness: 7 contracts committed (studio thieu 3 routes); envelope/remote_id/pagination du cho Antigravity; C3/C9 chot o BFF kha thi. §9/§10 chua commit — consumer dung contracts committed.
- Migration readiness: code + rehearsal dat; no-migrate = access loss; AMBER-2 cho PO voi 5 dieu kien.
- Remaining blockers: F-RVW-11 (test FAIL); AMBER-2 (PO); STT/egress/VLM (PO); F-RVW-10 multi-process; §9/§10 snapshot (Engineering); studio contract 3 routes (BE-E); full-suite inconclusive.
- FINAL VERDICT: PHASE 01B — CONDITIONAL ACCEPT. Dieu kien: fix F-RVW-11 + PO quyet AMBER-2/STT/YT/GEN/instance + BE-E bo sung 3 studio contracts + Engineering ban giao §9/§10 snapshot. KHONG tuyen bo Backend Ready. Van cam: production WRITE ngoai runbook, live publish, VLM/paid, multi-instance khi chua lock, expose LAN khi chua authN.
- Test integrity: reviewer-run 43 unique (42 passed + 1 failed); c3 = 15 tests (khong phai 18); full suite inconclusive — khong cong luot trung, khong dung so engineering, khong suy dien full PASS.

---

# MASTER REVIEW — Phase 01B Comprehensive Re-audit (snapshots cc61bba + d456728, 2026-11-28)

- Review owner: Independent Principal Backend Reviewer (Main Reviewer). READ-ONLY: khong sua code, khong commit/push, khong ghi production, khong live publish/browser-WRITE, khong VLM/paid/model-download/egress moi. Moi truong verify: MIRO_BE_DB_DIR + MIRO_STUDIO_ROOT duoi %TEMP% cach ly.
- Snapshot A co dinh: `cc61bba` (Wave 03 ledger). Snapshot B co dinh: `d456728` (be-closeout). Ancestry verify: `merge-base --is-ancestor cc61bba d456728` exit=0; `5767dc5 -> cc61bba` exit=0. Khong review moving HEAD.
- Three-layer diff: baseline->A = 54 files +3267/-288; A->B = 10 files (8 docs + contracts/studio.json + test_studio_edit_full.py), **zero runtime-file change**; baseline->B = hop nhat. Uncommitted working-tree = FE/docs phien khac — khong dung lam evidence, khong cham.
- Hien tai HEAD da vuot qua d456728 (FE close-out commits); backend tai HEAD == cc61bba (REV-F verify diff empty, tru 1 test file lech 7 dong so voi d456728). Moi verdict code duoi day ap dung dong nhat cho ca A va B tru khi ghi ro.

## A. Executive Verdict

Backend thuc co nang luc offline don-tien-trinh tot (publishing safety, tasks, browser gateway fail-closed, research orchestration honest-empty, studio 34 routes live, contracts 66/93 EP + registry test). Nhung van con: (1) no-migration access loss (P1) chua co guard; (2) day-plan concurrency thua nhan silent update-loss (P1, can fix MW); (3) Library chi service-level, chua HTTP (MISSING M1 xac nhan, activation S-effort); (4) F-RVW-11 code dung nhung test fragile theo thu tu chay (test-only fix); (5) yt-dlp/STT/diarization/VLM van BLOCKED dung policy cho den khi PO duyet; (6) handoff §10 counts stale (88->93 EP). **FINAL: CONDITIONAL ACCEPT** — khong tuyen bo Backend Ready; xem dieu kien o R.

## B. Review Scope & Snapshots

Baseline `5767dc5`; A `cc61bba` (11 commits: 1b0805f, 62bc0cf, 94e21ff, 85579f0, 788c4f6, cb4760b, b3eb9a2, 5abee84, 73af5ed, 3ea5f12 + ledger); B `d456728` (5395f0b handoff §9/§10/§11 committed, 67279e7 studio 31->34, 34c007a 06c-verdict + RCA, d456728 readiness/STT/yt-dlp/matrix/B5). §9/§10/§11 tai B da COMMITTED (het trang thai uncommitted o FB-5).

## C. Review Agent Assignments

| Agent | Scope | Status |
|---|---|---|
| REV-A | Runtime/config/security/standalone | COMPLETE — APPROVE (9 passed) |
| REV-B | DB/persistence/Library/migration | COMPLETE — CONDITIONAL (9 passed + probes) |
| REV-C1 | Publishing/journal/reconcile/safety | COMPLETE — SAFE TO PROCEED offline (30 passed) |
| REV-C2 | Tasks/Browser/Desktop/ownership | COMPLETE — CONDITIONAL PASS (203 tests) |
| REV-C3 | Scheduler/day-plan/concurrency | COMPLETE — F-RVW-11 fixture-correct; F-RVW-10 RCA reproduced + silent-loss disputed |
| REV-D1 | Media/STT/diarization/acquisition | PARTIAL — 19 passed, matrix/diarization/enforcement-table chua xong (Main Reviewer bu phan con lai tu evidence truc tiep) |
| REV-D2 | Studio 34 ops | NO FINAL (interim: 47 passed, code unchanged A->B, contract 34/34) — Main Reviewer tu verify per-op chinh |
| REV-D3 | Research/Agent/Context | NO FINAL (interim: 7 passed) — Main Reviewer tu verify |
| REV-E | Contracts/handoff/integration | COMPLETE — handoff committed, substantially accurate, stale counts |
| REV-F | Regression/test integrity | INTERIM — inventory 519/73, full run chua hoan tat trong session (Main Reviewer chay full suite doc lap: ket qua o N) |

Khong bia verdict subagent chua tra (D1-partial/D2/D3/F-interim ghi ro trang thai).

## D. Full Patch Register

11 commits Wave 03 (FB-1 giu nguyen verdict) + 4 commits closeout: 5395f0b docs handoff (OK, committed); 67279e7 studio contract 31->34 + route-existence test (LEGITIMATE extension, REV-F); 34c007a 06c-verdict + RCA (DOCUMENT-ONLY chap nhan hep + RCA reproduced, wording availability can sua); d456728 5 docs readiness (runbook dat, apply chua). Khong regression tu A->B (zero runtime change).

## E. Historical Findings Register

| ID | Cu | Nay | Evidence |
|---|---|---|---|
| F-RVW-01 hardcoded path | CLOSED | VERIFIED CLOSED (REV-A, app.py:24 + full env grep 0 hardcode ngoai environ.get) |
| F-RVW-02 request_id | CLOSED phia BE | GIU (conditional, Antigravity giu FE format) |
| F-RVW-03 permission semantics | CLOSED | GIU (x-permission-errors 7 contracts, document-only) |
| F-RVW-04 migration | CONDITIONAL | GIU — code+rehearsal PASS, apply AMBER-2 (5 dieu kien) |
| F-RVW-05 REA-MAT ownership | CLOSED | VERIFIED CLOSED (shim is-identical True, callers ve eye) |
| F-RVW-06a journal sha256 | CLOSED | VERIFIED CLOSED (zero raw text, merge giu fingerprint) |
| F-RVW-06b reconcile args | CLOSED | VERIFIED CLOSED (shortcode->known_ids + call sites) |
| F-RVW-06c caption | DOCUMENT-ONLY | ACCEPT hep (REV-C1 verify tung site + negative controls; _norm_compare dead-code de lai) |
| F-RVW-07/08/09 | CLOSED | VERIFIED CLOSED (residual: Phase-A cross-process claim hardening minor) |
| F-RVW-10 concurrency | OPEN | REPRODUCED (16 threads -> WinError 32 + **silent update-loss** — bac bo claim "availability-only") |
| F-RVW-11 PAUSED/NO_SLOT | OPEN (fail) | **CODE DUNG, TEST FRAGILE**: standalone 5 passed (ca A va B); full-suite combined fail voi AttributeError day_plan (khac mode NO_SLOT cu) — shared module-global client + app.state, khong phai defect paused-precedence (code check paused truoc, schedule.py:143-148) |
| F1 INSERT-OR-IGNORE | OPEN | DOWNGRADED (conflict gate + default block that; residual FORCE/TOCTOU) |
| F2 create race 500 | OPEN | GIU |
| F2b out-count len(rows) | OPEN | RECONFIRMED (re-migrate re-report full counts) |
| F3 migrate swallow | OPEN | GIU (main.py:186-187 van bare except) |
| F4 counter reset | OPEN | GIU | F5 _persist OSError-only | OPEN | GIU | F6 double-migrator | OPEN | GIU | F7 src ro | OPEN LOW | F8 same-file guard | CLOSED | GIU |
| M1 Library | MISSING | XAC NHAN MISSING o HTTP layer (service-only dat); matrix "COMPLETED" UNSUPPORTED |
| 73af5ed loosenings | (moi) | 3/6 edits lam yeu test that (concurrency hammer, notepad e2e, chrome probe) — can khoi phuc |
| C4-C6/C11-C13 | — | XAC NHAN UNDEFINED moi noi (khong bia dinh nghia; de nghi retire labels) |
| Handoff counts | — | STALE (88 EP/studio-31 vs actual 93/34) |
| Publisher/render contracts | — | STALE text (channel enum, mojibake UTF-8) + thieu contracts 27 EP |

## F. New Findings Register

F-NEW-01 publisher touch_* khong truyen var_dir (fallback env, lech memory/file duoi isolation); F-NEW-02 memory-vs-file split-brain (GET memory-first, PATCH file khac); F-NEW-03 save_plan thieu fsync; F-C2-1 tasks dedupe/request_id TOCTOU; F-C2-5 lease _check KeyError; F-C2-6 DispatchLock no-op ngoai Windows; F-C2-4 stale worker_owner; F-A-01 MIRO_STT_MODEL thieu (hardcode "small"); F-A-02/03 zero-auth residual + crash-loss bound (document). Chi tiet + severity o Correction Batch.

## G. Missing Work Register (du dieu kien, Engineering chua lam)

Library HTTP activation (S effort); out-count that + per-conflict log + migrate log (XS); persist counter reset + OSError mo rong (XS); create/merge atomic (M); day-plan lock+tmp+retry+fsync (M); var_dir plumbing (S); DispatchLock POSIX (S); lease .get (XS); test loosenings khoi phuc (S); studio ignored-fields + unblock-key tests (S); handoff counts + 3 EP rows (XS); contracts moi/stale-text (S); MIRO_STT_MODEL env (XS).

## H. Capability Matrix (15 + Library)

| # | Nhom | Maturity |
|---|---|---|
| 01 Standalone/Runtime | MATURE (lifespan/migrate-guard/launcher/9 tests) |
| 02 Browser Connection | MATURE (lease fail-closed + negatives) |
| 03 Autonomous Browser | MATURE (gateway REA-MAT, write fail-closed) |
| 04 Desktop | CONDITIONAL (logic dat tren Windows; F6 POSIX; human-takeover policy thieu) |
| 05 Media Intel | CONDITIONAL (native OK; STT MODEL_MISSING BLOCKED; VLM DENIED dung) |
| 06 Studio 34 routes | CONDITIONAL (code live + 19 passed tu verify; render burn/overlays HONORED o /render/final qua _step_render; /render thuong ignore da document; 3 routes moi co handler that + idempotent; thieu functional tests sau cho preview/frame, unblock-key) |
| 07 Publishing | READY offline (toan invariants + 30 tests; live cam) |
| 08 Research | CONDITIONAL (6 EP live; NullProvider honest-empty default; MediaIntelProvider opt-in main.py:143-146; provider wiring con lai du dieu kien) |
| 09 Content/Marketing | PARTIAL (duong research-to-project + handoff ton tai; generation cam) |
| 10 Scheduler/Workflow | NOT YET multi-process (logic dung 16/16; persistence thua silent-loss; single-instance OK) |
| 11 Agent Intelligence | PARTIAL keyword-prototype (6 tools, 0 HTTP, executor stub co label; khong phai general agent) |
| 12 Project Context | General NOT PRESENT (xac nhan); Projects-compat 5 EP tren StudioHandlers CONDITIONAL |
| 13 Quality/Security | PARTIAL-PLUS (localhost-only verify; zero-auth residual accepted; INSTALLED guard thieu) |
| 14 Knowledge/Learning | FOUNDATIONS (evidence/journal/history co; experience-memory chua) |
| 15 Live/Remote | READY single-instance (health/livez/readyz + events pagination) |
| X Library | SERVICE-MATURE, API-MISSING (6 service tests; 0 router/contract/OpenAPI; trace_post render_ids=[] stub) |

## I. Cleaner / Stronger / More Capable (vs 5767dc5)

- Cleaner: eye ve 1 home + shim identical; journal sha256-only; reconcile dung args; 0 file xoa user-data; importlib fix dung root-cause; 34-route contract khop code.
- Stronger: UNKNOWN-never-replay + journal-before-submit + actor/approval gates co test khoa; WAL 3 stores; conflict gate default-block; localhost-bind verify; crash-loss bound da dinh luong (audit tail <=1 batch).
- More Capable: studio +3 routes that (frame/open/unblock); research MediaIntelProvider opt-in; readiness/livez API; events pagination; platforms/projects/desktop/schedule/research contracts moi. Documentation/route-count khong tinh la capability — chi nhung dong tren co execution path.
- Regression moi: F-RVW-10 silent-loss (tien-ton tai, nay reproduce); test loosenings 73af5ed (can revert); khong regression tu A->B.

## J. Database & Migration

No-migration = bytes safe + access lost (404 canonical) — VERIFIED TEMP ca OFF/ON/repeat/fresh/dup-same/dup-diff/FORCE. 225->241 la growth theo thoi gian, khong data loss (hash khop). Receipt yeu (len(rows)); backup = file-copy + checkpoint (chap nhan voi dieu kien stop/truncate truoc); rollback = revert + xoa unified (legacy khong bi xoa). Rollback/repeat/restart-after verified o muc code + probe co ban. AMBER-2 giu 5 dieu kien.

## K. Runtime & Security

Isolated boot OK; migrate fail-closed; health additive; launcher single-BE/port fail-fast/restart-budget OK; binding 127.0.0.1:8770 verify, khong 0.0.0.0/CORS wildcard; shutdown clean full + crash bound audit-tail; zero-auth loopback la accepted boundary + residual documented (F-A-02); STT knob hardcode (F-A-01); generation/VLM deny dung.

## L. API & Contract Coverage

97 routes = 93 EP + 4 docs; OpenAPI 90 paths; 7 contracts cover 66/93 EP + registry test 14/14 PASS. Thieu: platforms 6, projects 5, desktop 3, connections 10, health (co chu y). agent router empty + unmounted (dung). Khong contract-without-route / route-without-code / fake-success. Stale: publisher channel enum, mojibake, handoff counts.

## M. Antigravity Integration Readiness

A(green): tasks 14, threads dry-run, studio reads, research 6, pubs dry-run, platforms/connections CRUD, runtime probes. B(conditional): studio mutations (BFF sanitize request_id), schedules (single-writer), desktop pilot (fail-closed), media-heavy local-only. C(contract-only): projects-compat. D(internal-only): library service, agent tools. E(blocked): prod-post (P0 WRITE-disabled), download/egress (H4), STT/diarization (model), VLM/generation/paid (policy). F(no-BE): Library HTTP, general Project Context. H(FE-owned): C3 enum, C9 base-url (van lech be-proxy vs be.ts), 200-fail branching, dry-run badges.

## N. Regression & Test Integrity

- Inventory tai B: **519 tests / 73 files**, collect sach (khong import error; exit-1 la harness quirk CallSpec2).
- Main Reviewer full-suite doc lap (working-tree backend == cc61bba, MIRO_BE_DB_DIR + MIRO_STUDIO_ROOT TEMP): **514 passed, 2 failed, 3 skipped / 519, 1624s**. 2 failed = test_schedule_wiring order-dependent (standalone 5/5 PASS; combined AttributeError day_plan do shared app.state — khac mode NO_SLOT cu). 3 skipped = dubtool-oracle/slice04 cu co ly do.
- Unique-case dedupe: khong cong don luot trung; c3 file = 15 tests (ledger "18" = 15+3 bea3 grouping).
- Test quality: 73af5ed co 3 loosenings that (concurrency/pilot/reconnect) can khoi phuc; 67279e7 legitimate; route-existence != functional (3 EP moi + render-ignore + unblock-key can tests).
- Cross-domain: unit tests khong chung minh workflow — ghi ro, khong claim.

## O. Research & Product Gaps (ngoai scope Phase 01B)

General Workflow Engine, Experience Memory, General Project Context, diarization, live acquisition, VLM/generation — ghi nhan BLOCKED/RESEARCH, khong yeu cau xay moi de PASS.

## P. Owner Decisions

Xem Correction Batch Group D (8 quyet dinh: migration apply, STT model, diarization deps, yt-dlp egress, VLM/generation, multi-instance arch, permission persistence/retention, remote auth) + dieu kien tien-quyet cho tung cai.

## Q. Consolidated Final Correction Batch

Xem `docs/verify/be-phase01b-final-correction-batch.md` (23 items MC-01..MC-23, group A/B/C/D theo owner).

## R. Final Verdict

- (1)Runtime isolation PASS. (2)Standalone PASS. (3)Architecture CONDITIONAL PASS (single-instance assumption chua enforce). (4)Cleanup PASS. (5)Persistence CONDITIONAL PASS (F2-F6 open). (6)Migration implementation PASS. (7)Migration readiness CONDITIONAL (AMBER-2). (8)Library activation FAIL (MISSING M1, eligible). (9)Task lifecycle PASS (single-writer). (10)Browser PASS. (11)Desktop CONDITIONAL. (12)Publishing safety PASS offline. (13)Scheduler correctness PASS. (14)Concurrency FAIL multi-process / PASS single-process. (15)Media Intel CONDITIONAL. (16)STT BLOCKED. (17)Diarization NOT VERIFIED/BLOCKED. (18)Studio CONDITIONAL PASS. (19)Research CONDITIONAL. (20)Agent Intelligence PARTIAL (khong phai general agent). (21)Project Context NOT PRESENT (general) / CONDITIONAL (compat). (22)Knowledge foundations PARTIAL. (23)API contracts CONDITIONAL (66/93). (24)Antigravity readiness CONDITIONAL (A/B/E/F/H nhu M). (25)Regression verification CONDITIONAL (514/519 + 2 order-dep + loosenings). (26)Security CONDITIONAL PASS (accepted boundary + residuals). (27)Preservation PASS. (28)Completion CONDITIONAL. (29)Phase 01B **CONDITIONAL ACCEPT**. (30)Overall Backend readiness **NOT READY** (can Group A + Owner D).
- Dieu kien accept: (i) Group A MUST FIX xong + full suite xanh het order-dep; (ii) PO quyet Group D (it nhat migration + instance-arch); (iii) BE-E sua stale counts/contracts; (iv) khong mo WRITE/egress/VLM ngoai runbook. Tuyen bo ro: patch != workstream != phase != integration != full readiness.

## S. Final Questions for Product Owner (tra loi thang)

1. Engineering da xong het pham vi? CHUA — 23 items con lai (7 MUST FIX + 9 COMPLETE&ACTIVATE + 7 follow-up/quyet dinh).
2. Muc nao chi la tai lieu/RCA/proposal? 06c verdict, day-plan RCA, migration readiness, STT facts, yt-dlp policy, B5 aliases, capability matrix — dung o muc doc, chua phai capability.
3. Historical findings dong that? 01/02(BE)/03/04(code)/05/06a/06b/07/08/09 dong; 06c accept hep; 10 mo (nang nghia); 11 code-dung/test-fragile; F1 downgrade; F2-F7 mo (tru F8).
4. Can reopen? F-RVW-10 (silent-loss, khong chi availability); F2b (receipt sai).
5. Findings moi? F-NEW-01/02/03 + 8 findings C2/A + 73af5ed loosenings + stale counts/contracts.
6. Missing work Engineering chua lam? G(7 muc) + MC-09 Library + MC-18 guards + MC-19 STT prerequisites.
7. Library co API dung duoc? KHONG — service-only; activation S-effort san spec.
8. Studio 34 routes co phai ops hoat dong? CO — 34 handlers that + idempotent + persist; render burn/overlays honored o /render/final; thieu functional tests 3 EP moi.
9. Research/Agent lam duoc gi? Research 6 EP + honest-empty + MediaIntel opt-in; Agent keyword-prototype 6 tools/0 HTTP — khong phai general agent.
10. Project Context muc nao? General NOT PRESENT; compat 5 EP tren Studio.
11. Scheduler con loi? Logic dung; persistence thua concurrent (WinError + silent-loss); don-tien-trinh OK.
12. Chua-migrate anh huong? Nguoi dung mat truy cap legacy renders/pubs (bytes con); threads history 241 khong anh huong.
13. STT/diarization thieu gi? Model (500MB-1GB, chua pin version/URL/checksum) + RAM 2-4GB + approval; diarization chua co implementation/scope.
14. yt-dlp enforce chua? Research co caps; studio/adapters chua — can shared-guards truoc moi approval.
15. Antigravity noi duoc gi? Muc M (A noi ngay; B conditional; E blocked; F/H cho BFF/FE).
16. Engineering sua gi luot cuoi? Group A (7) + B (9).
17. PO quyet gi? Group D (8).
18. Full regression dat? 514/519 + 2 order-dep + 3 skip co ly do; loosenings can revert — CONDITIONAL.
19. Chot baseline? CONDITIONAL ACCEPT voi dieu kien R; chua Backend Ready.
20. Cleaner/Stronger/More Capable o dau? Muc I (home/shim/sha256/34-routes/provider/pagination/contracts — co execution path).
