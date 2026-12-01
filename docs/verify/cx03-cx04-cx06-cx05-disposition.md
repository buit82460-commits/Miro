# MIRO — CX-03 / CX-04 / CX-06 / CX-05 Disposition (2026-12-01, candidate `39adfde` + fix)

## CX-03 — Account Verify Trust Boundary: CONFIRMED (đúng 1 phần, đã fix)

- Codex đúng: `router.py:42-44` (`/verify`) và `52-54` (`/reconnect`) gọi
  `service.verify_account/reconnect_account` trực tiếp với caller-provided
  `VerifyEvidence` → caller tự khai có thể đổi status lên `connected`.
- Codex đúng: `verify_via_browser()` (service.py:235) không được route tương ứng gọi.
- Codex đúng: `/mock/verify-tab` đăng ký trong router mà không có gate.
- Tinh chỉnh so với Codex: service giữ nguyên cho legitimate in-process callers
  (`verify_via_browser`, tests); enforce đặt tại **HTTP route boundary** (đúng nơi
  untrusted caller tiếp xúc) — không xây subsystem mới.

Fix (candidate này):

- `router.py`: `/verify` + `/reconnect` → **403 VERIFY_UNTRUSTED_CHANNEL**
  fail-closed với mọi caller evidence. Verify thật duy nhất qua
  `verify_via_browser()` (Browser Gateway: lease + verify actor trước/sau + read).
- `/mock/verify-tab` → test-only, yêu cầu `MIRO_ALLOW_MOCK_VERIFY=1`,
  production trả **403 MOCK_VERIFY_DISABLED**.
- `models.py`: `VerifyEvidence.verified_channel: bool = False` (provenance flag;
  `verify_via_browser` tự xây evidence nội bộ, route mặc định untrusted).
- Phát hiện thêm khi fix: `reconnect_account` thiếu cùng check → đã chặn cùng lúc.
- Semantics bảo toàn: `verify_via_browser` (đúng account/tab/lease) vẫn
  `connected`; mismatch vẫn `ACCOUNT_MISMATCH`; revoked vẫn bị từ chối.
- Tests: `test_cx03_cx04_cx06_trust.py` (positive + negative) + 4 tests
  `test_connections.py` cập nhật theo contract mới (route 403 + service mismatch).

## CX-04 — Revoke Lease Invalidation: CONFIRMED (thiếu wiring, đã fix)

- Codex đúng: `bind_revoke_to_leases()` tồn tại nhưng **không nơi nào trong
  production gọi** (`set_revoke_hook` chỉ được tests gọi). Revoke đổi status
  nhưng không invalidate lease → worker cũ giữ quyền đến hết TTL.
- Không xây lại lease manager. Fix tối thiểu tại composition root
  (`main.py::_init_threads_state`): bind best-effort với store thật của
  `threads_browser` khi có; `app.state.revoke_lease_bound` ghi nhận trạng thái;
  revoke status vẫn có hiệu lực ngay cả khi chưa có store (fail-closed về lease
  khi store xuất hiện).
- Tests: `test_cx04_revoke_invalidates_lease_and_rejects_validate` —
  verify → acquire lease → revoke → `validate` raise `LeaseLost`, status revoked.

## CX-06 — Single Instance: CONFIRMED (order bug, đã fix tối thiểu)

- Cơ chế `ownership.py` + `MIRO_BE_SINGLE_INSTANCE=1` đã đúng (DispatchLock,
  stale tự release, default OFF ghi rõ F-RVW-10 OPEN).
- Lỗi order thật: lifespan gọi `media_sweep` (side effect) **trước**
  `enforce_single_instance()` → BE thứ hai vẫn quét/sửa workspaces trước khi
  bị từ chối. Fix: move ownership check lên **dòng đầu lifespan**, trước mọi
  side effect. Không đổi kiến trúc import-time (ngoài phạm vi targeted);
  không chặn isolated instances hợp lệ (default OFF giữ nguyên).
- Tests: `test_cx06_single_instance_second_boot_denied` — acquire 1 → instance 2
  `DISPATCH_LOCK_BUSY` → release → acquire lại được.

## CX-05 — Manifest & Candidate Consistency: CONFIRMED (đã fix)

- Đúng: manifest chuẩn cho `39adfde` nằm ở handoff `f9f9ee8` (trên `be-closeout`)
  nhưng **chưa có trong committed unified tree** (`HEAD:docs/verify/
  integration-manifest.md` vẫn ghi `ea5d563`).
- Fix: copy đúng 4 files BE-owned (`integration-manifest.md`,
  `project-state.md`, `preservation-finalization.md`, `unified-handoff-39adfde.md`
  mới) từ `f9f9ee8` vào unified tree, commit trên nhánh integrate — không đổi
  SHA đã accept, provenance ghi rõ trong commit message.
- Không tự thay accepted SHA bằng doc-only successor: successor SHA mới sẽ là
  merge/fix commit chứa toàn bộ source + docs, bàn giao exact SHA sau verify.

## Regression & isolation

- Guard P0 `tests/conftest.py` + `test_p0_isolation_guard_no_production_var`.
- Full suite đang chạy isolated (conftest ép TEMP) — kết quả ghi vào manifest
  sau khi xong. Targeted: connections 25/25 (mới + cũ đã cập nhật).
