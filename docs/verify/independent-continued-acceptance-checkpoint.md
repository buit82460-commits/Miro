# Independent Reviewer — Continued Verification Checkpoint (2026-11-30)

Pinned: BE `181ebd2` (worktree `C:/Users/Admin/AppData/Local/Temp/accept-be-181`, clean, detached).
FE `c3fd1ac` (worktree `C:/Users/Admin/AppData/Local/Temp/accept-fe-c3`, clean, detached).
Isolation: `MIRO_BE_DB_DIR=%TEMP%\miro-acc-be181\var`, `MIRO_STUDIO_ROOT=%TEMP%\miro-acc-be181\studio`.
No sửa/không commit/không push/không migration/live/egress/VLM (§7).

## 0. Full regression `181ebd2` — FULL_SUITE_PASS (2026-11-30, nguyên bản, không shard)

- Lệnh: `$env:MIRO_BE_DB_DIR="$env:TEMP\miro-acc-be181\var"; $env:MIRO_STUDIO_ROOT="$env:TEMP\miro-acc-be181\studio"; python -m pytest tests -q -p no:cacheprovider` trong `C:/Users/Admin/AppData/Local/Temp/accept-be-181/apps/backend`.
- Kết quả: **629 passed, 3 skipped, 0 failed in 1466.35s (24:26)**. Khớp reported 629+3+0. Không bỏ sót test (collect trước đó 632 = 629+3).
- Skips: 3 (dubtool-oracle khi `C:\dubtool` không mount + slice04 cũ — có lý do, không che defect).
- Warnings: 12 (SyntaxWarning `\M` main.py:142, `\d` youtube.py:1; DeprecationWarning HTTP_422) — không phải fail.
- Phân loại: **FULL_SUITE_PASS** (chạy nguyên bản 1 process, không shard, giữ nguyên revision `181ebd2` suốt lần chạy — §7A/7B).
- WP-A verdict cập nhật: **ACCEPT** ở phạm vi regression + delta (điều kiện full-suite đã gỡ). Còn lại duy nhất INT-BE-02 STILL_OPEN (latent LOW, pre-existing cả 2 revision) → chuyển BE Owner, không chặn integration.

## FE verification `c3fd1ac` — FAIL (reproduced)

- Pin: `c3fd1ac8667b3f792a325967f58d12925e702874`, clean; không có successor mới sau 17:00 (`git log --since` rỗng).
- Install cách ly: `npm ci --no-audit --no-fund` trong worktree sạch → PASS (142 packages, ~7 min). Deps: typescript 5.9.3 / next 15.5.29 / react 19.3.1. Env: node v24.13.0, win32 x64.
- Typecheck `npx tsc --noEmit` → **FAIL exit 2, ~85 lỗi**: (1) ~50 TS2307 thiếu module `@/features/design-system/{hub,components,tokens,assets}` (trên đĩa chỉ có `BeReadinessNote.tsx`); (2) ~35 TS7006 implicit-any dưới strict:true. Lỗi source-level, không phải môi trường.
- Build: bỏ qua có lý do (next build chạy typecheck sẽ fail cùng tập lỗi). Tests: không có (package.json chỉ có dev/build/start/lint/typecheck).
- WP-B verdict cập nhật: reported "typecheck PASS 3 lần" trong `fe-parity-batch-verification.md` là **không đúng với committed code** — FAIL tái lập được. Chuyển FE Owner.

- File tồn tại ở cả `bf930d2` và `181ebd2`: `apps/backend/src/miro/desktop/backend.py` (tìm thấy qua `git ls-files "*desktop*backend*"`; lần trước grep sai phạm vi nên kết luận N/A là sai — đính chính).
- Dòng 117 cả hai revision giống hệt (`git diff bf930d2 181ebd2 -- apps/backend/src/miro/desktop/` rỗng):
  `payload = json.loads(proc.stdout) if proc.stdout.strip() else {}` (`blame ^0c5eb79`, dòng 119 đã dùng `(proc.stdout or "")` — không đồng nhất).
- Bug: nếu `proc.stdout is None` → `AttributeError` crash thay vì `CLI_UNAVAILABLE` fail-closed. Với `capture_output=True, text=True` stdout thường là str, nên là latent edge (timeout/kill/signal), severity LOW.
- `181ebd2` (16 files diff) KHÔNG chạm `desktop/` → finding CHƯA được sửa ở successor.
- Disposition: **STILL_OPEN**, chuyển BE Owner, acceptance criteria: `(proc.stdout or "")` + test stdout=None → `CLI_UNAVAILABLE`/`CLI_FAILED` không crash. Reviewer không tự sửa.

## 2. WP-5 — Integrated Product Acceptance Test Matrix (chờ Integration Candidate, KHÔNG chạy PASS trước)

| Journey | Preconditions | Capabilities | User actions | Expected outcome | Persistence/recovery | Evidence | Policy boundary | Acceptance criteria |
|---|---|---|---|---|---|---|---|---|
| A Task lifecycle | BE candidate + TEMP var | TSK-RESTART-01/RESUME-02/STOP-03 | submit → run → stop → wait-stop → restart/resume → GET detail → reload | queued/running + retry_count + error code đúng; không "run mới" giả | restart sau shutdown phục hồi state | HTTP + timeline + events | localhost, no live publish | restart/resume matrix §handoff-A đúng hết |
| B Studio | BE + studio root TEMP | STU-CREATE-01..GUARD-05 | empty → POST /studio/project → timeline ops → undo/redo → preview → export plan → reload | project-* persist, revision guard 409/422, preview mp4 thật, không fake sha | reload giữ project + revision | HTTP + file mp4 + revision | MD-04 egress/VLM DENIED giữ | §handoff-D flow xanh, không fake hash |
| C Browser/Bridge | Gateway + tab lease | verify_actor, lease, read_via_eye | connect → discover → allowed action → evidence → disconnect/reconnect | ownership verified, receipt đúng tab | reconnect giữ lease đúng owner | eye-record + receipt | chỉ action được cấp quyền; không worker giả làm live | eye-first, không bypass |
| D Research/Library | BE + NullProvider誠 | 6 research ops + 7 library GET | submit research → đọc kết quả → Library list/trace → reload | metadata_only trung thực / kết quả thật khi có provider | project persist qua to-project 409-guard | HTTP 200 + envelope | STT MODEL_MISSING, VLM DENIED | không coi metadata là full research |
| E Publishing | dry-run default | prepare/approve/reconcile/publish | prepare → validate → approval bound → reconcile → receipt/status | queued dry-run, bound (publication,revision) lệch → 409, UNKNOWN chỉ reconcile | journal + publication persist | receipt + history | allow_post=false default; không prod-post khi chưa duyệt | dry-run ≠ đã đăng |
| F Scheduler | TEMP var_dir | ensure/day-plan/status | tạo/ensure → day-plan → status → reload | persist + execution readiness/history đúng | restart đọc lại đúng | HTTP + store | single-writer giữ | PATCH status + ensure xanh |
| G Standalone runtime | BE+FE pinned combo | health/platforms/tasks | start → verify components → FE supported feature → shutdown → restart → recovery | health ok, FE wiring thật, recovery đúng | state phục hồi sau restart | logs + HTTP + FE state | WRITE-disabled, localhost | startup/shutdown/recovery xanh |

## 3. Phase 01B reconciliation — hiệu đính subagent WP-4

Subagent WP-4 dùng nhầm candidate cũ `4280712` và báo 2 file slice "không tồn tại trong C:\Miro" — cả hai file CÓ trong commit `181ebd2` (`git show 181ebd2:docs/verify/be-fe-handoff-slice-abcd.md` + `be-capability-parity-slice-abcde.md` đọc được đầy đủ). Toàn bộ số liệu 556/562 + 3 failed của WP-4 thuộc về candidate cũ, KHÔNG áp dụng cho `181ebd2` (collect 632, slice tests 16 passed, full-suite đang chạy lại). Reconciliation Phase 01B cho `181ebd2` sẽ chốt sau khi full regression xong.

## 4. Đang chờ (không polling vô hạn)

- (a) Full regression `181ebd2` nguyên bản (ưu tiên FULL_SUITE_PASS; nếu timeout mới chia shard có collection manifest, giữ order-dependency tests, phân biệt SHARDED/PARTIAL).
- (b) FE reproduce: npm ci + tsc + build trong worktree sạch (ghi SHA + versions + exit codes).
- Sau (a)(b): updated BE/FE verdicts + Phase 01B gaps final + dependencies chờ BE/FE/Repository Lead. Preservation/Integration/V0 vẫn chờ bàn giao.
