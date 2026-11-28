# BE-B-001 Production Migration Readiness — Final Report (READINESS, chưa apply)

> Trạng thái: code + rehearsal ĐẠT, production paths CHƯA apply (AMBER-2, chờ user).
> Snapshot production bên dưới là read-only (`mode=ro`, `Get-FileHash`) — rehearsal
> chạy hoàn toàn trên `%TEMP%`, không ghi `C:\Miro\var`.

## 1. Actual source / destination paths (production, `C:\Miro\var`)

| Vai trò | Path | sha256 (đo 2026-11-28) | size | rows (ro) |
|---|---|---|---|---|
| Legacy renders (nguồn) | `C:\Miro\var\renders.db` | `8A04C02C…9903` | 12288 | 2 |
| Canonical renders (đích) | `C:\Miro\var\threads-renders.db` | `DF874D6F…5DA754` | 12288 | 0 |
| Legacy pubs (nguồn) | `C:\Miro\var\publications.db` | `CBB9C7E5…DC3D3A76` | 12288 | 1 |
| Canonical pubs (đích) | `C:\Miro\var\threads-publications.db` | `2F04B822…15DD641` | 36864 | 241 |

Khớp byte với rehearsal baseline (`be-b2-handoff.md` §2) → production không đổi
từ lúc rehearsal đến nay. WAL sidecar hiện tại: `threads-*.db-shm` 32768 /
`-wal` 0 (checkpoint sạch, không có txn treo).

## 2. Migration mechanics (code đã commit `788c4f6` + `5abee84`)

- Canonical hằng: `storage/registry.py:22-25` (`CANONICAL_RENDER_DB`,
  `CANONICAL_PUB_DB`, `LEGACY_RENDER_DB`, `LEGACY_PUB_DB`).
- Gate: `MIGRATE_ENV_FLAG = MIRO_BE_MIGRATE_STORES` (`:28`) — default startup
  KHÔNG đụng legacy (`maybe_migrate` → `skipped: True` khi thiếu flag).
- Copy: `INSERT OR IGNORE` (PK giữ nguyên, không DELETE legacy, không overwrite
  canonical). Record preservation đã verify field-by-field (`probe-r1`).
- WAL: `_open_db()` chung `timeout=5.0` + `PRAGMA journal_mode=WAL;
  busy_timeout=5000` (`registry.py:34-35`); `TaskStore` tương tự (`db.py`).
- Pre-migration conflict report: `detect_legacy_conflicts()` (`registry.py:164+`,
  thêm ở Wave 03) — read-only, liệt kê `{table, id, legacy_row, canonical_row,
  differing_fields}` trước khi migrate.
- Inject 1 nơi: `main.py::_init_threads_state` → `set_store()` vào 2 routers;
  lifespan close threads stores.

## 3. Consistent backup plan (thực hiện TRƯỚC apply, khi user duyệt)

1. Dừng BE process (đảm bảo không writer nào giữ WAL) — hoặc checkpoint:
   `PRAGMA wal_checkpoint(TRUNCATE)` trên cả 4 file.
2. Copy 4 file `.db` (+ `-shm`/`-wal` nếu còn) sang thư mục backup có timestamp
   ngoài `C:\Miro\var` (ví dụ `C:\Miro\backups\be-b-001-<ts>\`).
3. `Get-FileHash -Algorithm SHA256` từng file, ghi journal backup
   (path + hash + size + rowcount) — đối chiếu lại sau migrate + rollback.
4. Chỉ apply khi backup journal đầy đủ 4/4 file.

## 4. Writer coordination + startup/migrate/restart/integrity/rollback

- **Writers**: single BE process (routers renders/publisher qua `set_store()`);
  không multi-process writer. Migration chạy 1 lần trong `_init_threads_state`
  khi `MIRO_BE_MIGRATE_STORES=1` — các request đầu boot chờ init xong (startup
  gate sẵn có).
- **Startup (không flag)**: `maybe_migrate → skipped`; legacy sha trước/sau bằng
  nhau (đã verify rehearsal) → an toàn làm bước 0 để xác nhận gate.
- **Migration (có flag)**: dự kiến `{"renders": 2, "publications": 1}`;
  canonical renders 0→2, pubs 241→242 (240 cũ + 1 legacy gộp, INSERT OR IGNORE).
  Chạy `detect_legacy_conflicts()` trước; conflict khác content → giữ canonical,
  báo cáo (không overwrite).
- **Restart**: close + reopen đọc lại render/pub mới + legacy; `journal_mode`
  vẫn `wal` (rehearsal PASS).
- **Integrity**: sau migrate — rowcount (`renders 2 / pubs 242`), field-by-field
  2 legacy renders + 1 legacy pub, `PRAGMA integrity_check`, replay probe
  (`create(probe-r1)` → `replayed True`), conflict probe (cùng request_id khác
  content → 409).
- **Rollback**: revert code (routers dùng lại file cũ) + xóa file unified nếu sinh
  ra; verify `GET /renders/{id}` legacy 200-tương đương + history còn queue;
  legacy files không bị xóa/sửa nên rollback = chuyển đọc về. Backup journal §3
  là ground truth đối chiếu.

## 5. Điều kiện apply (AMBER-2 — user duyệt)

- [ ] Duyệt backup plan §3 (backup dir + hash journal).
- [ ] Duyệt cửa sổ downtime (dừng BE process).
- [ ] Duyệt chạy với `MIRO_BE_MIGRATE_STORES=1` 1 lần + integrity checklist §4.
- [ ] Giữ flag OFF ở mọi startup sau đó (steady-state không migrate lại).
