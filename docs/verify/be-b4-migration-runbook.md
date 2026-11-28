# BE-B4 Migration Activation Safety — Final Runbook (KHÔNG apply production)

> Trạng thái: code + rehearsal isolated ĐẠT, production paths CHƯA apply.
> Mọi thao tác bên dưới mặc định dry-read; bước ghi duy nhất (flag
> `MIRO_BE_MIGRATE_STORES=1`) chỉ chạy khi user duyệt, 1 lần, ngoài giờ,
> sau backup đầy đủ. Không bao giờ bật flag trên prod steady-state.

Cơ sở facts: `docs/verify/be-b3-migration-readiness.md` (snapshot prod
read-only 2026-11-28: legacy renders 2 rows, canonical renders 0 rows,
legacy pubs 1 row, canonical pubs 241 rows; WAL sạch).

## 1. Tín hiệu an toàn mới (BE-B-004, code đã commit ở branch này)

- `migration_status(var_dir)` (`storage/registry.py`): read-only, trả
  `{migration_required, migrated, canonical{renders, publications},
  legacy{...}, conflicts}`.
  - Fresh install (không legacy) → `migration_required: false`.
  - Legacy có record + canonical rỗng + migration chưa từng chạy có flag
    → `migration_required: true`.
  - Đã migrate / canonical có dữ liệu → `false` + counts.
- `GET /readyz`: check `migration` additive, **non-fatal** (không chặn
  traffic, chỉ báo cáo).
- `GET /renders/{id}` + `GET /publications/{id}`: khi canonical miss VÀ
  `migration_required` → **409 `MIGRATION_REQUIRED`** (explicit, kèm
  counts) thay vì 404 gây hiểu lầm. Hit path bình thường không đổi
  (check chỉ chạy trên miss path).
- `maybe_migrate_legacy_stores` ghi marker `_LAST_MIGRATION` (kể cả
  skipped) → idempotent, re-run an toàn (`INSERT OR IGNORE`, không DELETE
  legacy, không overwrite canonical). Conflict (cùng key khác content)
  → skip + báo cáo, trừ khi `MIRO_BE_MIGRATE_FORCE=1` (chỉ dùng khi đã
  đối chiếu tay từng conflict trong `detect_legacy_conflicts()`).
- **MC-03 verify-by-content (không tin out-count):** out-count là số
  `cursor.rowcount` thực insert (re-migrate → `inserted=0`, dup-diff →
  `conflicts[1]` + giữ canonical, per-conflict log `keep-canonical`).
  Verify bằng đọc lại canonical: field-by-field `content_hash/status`
  so với hash journal (checklist §3), không dùng out-count làm bằng chứng.
- **MC-18:** migrate giữ `_MIGRATE_LOCK` (single owner, chống 2 migrator
  cùng process) + mở legacy source `mode=ro` (không ghi legacy).

## 2. Backup + sha256 (làm TRƯỚC mọi apply, khi user duyệt)

```powershell
$ts = Get-Date -Format "yyyyMMdd-HHmmss"
$bak = "C:\Miro\backups\be-b4-$ts"
New-Item -ItemType Directory -Force $bak
# 1. Dung BE process (dam bao khong writer nao giu WAL).
# 2. Copy 4 file .db (+ -shm/-wal neu con) vao $bak.
Copy-Item C:\Miro\var\renders.db, C:\Miro\var\threads-renders.db,
  C:\Miro\var\publications.db, C:\Miro\var\threads-publications.db $bak
# 3. Hash journal:
Get-ChildItem $bak | Get-FileHash -Algorithm SHA256 |
  Export-Csv "$bak\hash-journal.csv" -NoTypeInformation
# 4. Rowcount journal (mo bang sqlite3 read-only):
#    SELECT COUNT(*) FROM renders; / SELECT COUNT(*) FROM publications;
```

Chỉ apply khi journal đủ 4/4 file + rowcount khớp baseline be-b3
(renders legacy 2 / canonical 0, pubs legacy 1 / canonical 241).

## 3. Single-migrator + verify (cửa sổ downtime đã duyệt)

1. Dừng BE process.
2. `GET /readyz` trên bản build mới (isolated không flag): check
   `migration.migration_required` phải `true`, counts khớp baseline.
3. Chạy 1 lần duy nhất với flag (single-migrator, không song song):
   `$env:MIRO_BE_MIGRATE_STORES=1; <start BE>` → đọc log
   `app.state.threads_migration` ≈ `{"renders": 2, "publications": 1}`.
4. Tắt flag ở mọi startup sau đó (steady-state không migrate lại).
5. Integrity checklist:
   - rowcount: canonical renders 0→2, pubs 241→242;
   - field-by-field 2 legacy renders + 1 legacy pub (so với hash journal);
   - `PRAGMA integrity_check` cả 4 file;
   - replay probe: `create()` record cũ → `replayed True`;
   - conflict probe: cùng request_id khác content → 409;
   - `GET /readyz` sau migrate: `migration_required false`;
   - `GET /renders/{id}` legacy id cũ → 200 (không còn 409).
6. Restart: close + reopen, đọc lại render/pub mới, `journal_mode` vẫn `wal`.

## 4. Exception logging + rollback

- Mọi lỗi migrate ghi vào log `miro.storage.registry` + giữ nguyên legacy
  files (không DELETE) → rollback = revert code (routers đọc file cũ) +
  xóa file unified nếu sinh ra; verify `GET /renders/{id}` + history queue.
- Backup journal §2 là ground truth đối chiếu sau rollback.
- Conflict chưa duyệt → giữ canonical, báo cáo `detect_legacy_conflicts()`,
  không force.

## 5. Điều kiện apply (user duyệt)

- [ ] Backup plan §2 (dir + hash journal 4/4 + rowcount khớp be-b3).
- [ ] Cửa sổ downtime (dừng BE process).
- [ ] Chạy flag 1 lần + integrity checklist §3.
- [ ] Flag OFF ở mọi startup sau đó.
