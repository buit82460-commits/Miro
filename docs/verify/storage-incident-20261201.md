# MIRO — P0 Production Storage Incident: Disposition (2026-12-01)

> Không restore backup cũ đè production khi chưa có PO duyệt. Không xóa WAL/SHM.
> Không đụng processes đang chạy (PID pytest + uvicorn 8770 — thuộc Codex/session khác).

## 1. Phát hiện

Codex chạy pytest trước khi xác minh `MIRO_BE_DB_DIR`. Root cause đã xác minh:

- `apps/backend/tests/conftest.py` (trước fix) chỉ có 4 dòng `sys.path` — **không set
  `MIRO_BE_DB_DIR`**, không isolation guard.
- `miro/main.py:154` + `connections/store.py:108` + `storage/registry.py`: **import-time
  mở production `C:/Miro/var`** khi env unset (backward-compatible default).
- `conn_store.reset()` / `put()` → `_persist()` → `_atomic_write_json` ghi thẳng
  production file. Test `test_connections*.py`, `test_registry_persist.py`,
  `test_publisher_threads.py` (http-pub-*) đều ghi production.

Bằng chứng tiến trình lạ (read-only, không kill — thuộc session khác):

- PID 23336: `python -m pytest tests -q -p no:cacheprovider` (không rõ workdir/env).
- PID 29064 + listener 8770: `uvicorn miro.main:app --host 127.0.0.1 --port 8770`
  (production BE, ngoài phạm vi task này).

## 2. Trạng thái dữ liệu (bảo toàn read-only → `miro-incident-20261201/var-copy/`, 17 files)

| Tài sản | Backup 20261130 | Hiện tại | Kết luận |
|---|---|---|---|
| `connections-accounts.json` | `{tiktok:kemkhongta (revoked)}` (328 bytes) | `{}` (2 bytes, 09:30:27) | **MẤT business data** — `reset()` trong test đã persist `{}` đè production |
| `tasks.db` (95 tasks / 497 events) | identical | identical | **NGUYÊN VẸN**, integrity=ok |
| `publications.db` (1) / `renders.db` (2) / `conversations.db` (0) / `threads-library.db` (0) / `threads-day-plan.json` | identical | identical | **NGUYÊN VẸN** |
| `threads-publications.db` | KHÔNG tồn tại lúc backup | 245 rows `http-pub-*` (test data) | **Test pollution** — file mới do test tạo trong production var |
| `threads-renders.db` | KHÔNG tồn tại lúc backup | 0 rows | **Test pollution** (file mới, rỗng) |
| `studio/store/idempotency.json` (6763 bytes, 09:30:27) | chưa backup | cần đối chiếu thêm | **CHƯA KẾT LUẬN** — xem §3 |
| `*.db-shm` (09:30:27) | — | WAL-checkpoint artefacts của processes đang chạy | Không xóa, không động |

Integrity trên bản copy: **ok tất cả 8 DB**.

## 3. `idempotency.json` — cần đối chiếu (chưa kết luận mất)

File 6763 bytes, mtime 09:30:27 (cùng đợt test). Chưa có backup trước đó để so.
Nội dung hiện tại là `{"results": {"sded-cp1": ...}}` — cần Codex/session sở hữu
xác nhận `sded-cp1` là entry legitimate hay test pollution trước khi quyết định.
**Không restore, không xóa.**

## 4. Fix đã áp dụng (candidate này)

- `tests/conftest.py`: auto-ép `MIRO_BE_DB_DIR` + `MIRO_STUDIO_ROOT` +
  `MIRO_THREADS_*` sang TEMP khi chưa set; **refuse cứng** nếu resolved path
  vẫn nằm trong `C:/Miro/var`. Chạy trước mọi `import miro.*`.
- Full suite đang chạy isolated để chứng minh không còn ghi production.

## 5. Recovery recommendation (chờ PO duyệt — KHÔNG tự thực hiện)

1. PO/session sở hữu xác nhận `idempotency.json` + 245 `http-pub-*` rows có phải
   legitimate không. Nếu là pollution → xóa 2 file test-created
   (`threads-publications.db`, `threads-renders.db`) khi không còn process giữ.
2. `connections-accounts.json`: khôi phục entry `tiktok:kemkhongta (revoked)`
   từ backup 20261130 — là legitimate business state (status revoked, không secret).
   Đây là minimal restore duy nhất đề xuất (1 entry, đã biết nguồn, không secret).
3. Bật `MIRO_BE_SINGLE_INSTANCE=1` cho production launcher sau khi dọn processes lạ.
4. Quy trình: mọi pytest tương lai bắt buộc qua conftest guard (đã có);
   Codex/reviewer chạy suite phải xác minh env trước.

## 6. Remaining (ngoài phạm vi tự quyết)

- 2 processes lạ (PID 23336/29064) thuộc session khác — không kill/không đụng.
- Quyết định restore `connections-accounts.json` thuộc PO.
- `idempotency.json` đối chiếu thuộc session sở hữu.
