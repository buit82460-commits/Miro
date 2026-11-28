# BE-B2 Handoff — BE-B-001 unify Render/PublicationStore + WAL + _persist GREEN (CHƯA commit)

> Phạm vi: working tree `C:\Miro` (chưa commit, chưa push, không đụng
> `docs/ba-ben/`). KHÔNG migration production, KHÔNG ghi `C:\Miro\var` thật —
> mọi test DB trỏ `%TEMP%\miro-be-b2\var` và `var2` qua `MIRO_BE_DB_DIR`.
> Điều kiện F-RVW-04 (PART D `be-phase01b-review.md`) được đáp ứng ở mức code +
> rehearsal cách ly; apply production paths vẫn cần user duyệt AMBER-2.

## 1. Patch files (working tree, `git diff --stat` tương đương)

| File | Đổi gì |
|---|---|
| `apps/backend/src/miro/storage/registry.py` | `_open_db()` chung: `timeout=5.0` + `PRAGMA journal_mode=WAL; busy_timeout=5000`; default path đổi sang canonical `threads-renders.db` / `threads-publications.db`; hằng `CANONICAL_*/LEGACY_*`, `MIGRATE_ENV_FLAG=MIRO_BE_MIGRATE_STORES`; `maybe_migrate_legacy_stores()` INSERT OR IGNORE, không DELETE legacy, chỉ chạy khi flag `=1`; `close()` cả 2 store |
| `apps/backend/src/miro/storage/db.py` | `TaskStore.__init__`: `timeout=5.0` + `PRAGMA journal_mode=WAL; busy_timeout=5000` |
| `apps/backend/src/miro/routers/renders.py` | Bỏ module-level `_store = RenderStore()`; `_get_store()` lazy-init canonical fallback cho test cũ + `set_store()` inject |
| `apps/backend/src/miro/routers/publisher.py` | Tương tự renders (`:29` cũ → lazy + `set_store()`) |
| `apps/backend/src/miro/main.py` | `_init_threads_state`: gọi `_migrate(var)` (no-op khi thiếu flag) → `app.state.threads_migration`; inject `_renders/_publications` vào 2 routers qua `set_store()`; lifespan close thêm threads stores |
| `apps/backend/src/miro/connections/store.py` | `_persist()` nuốt OSError → `_note_persist_failure()` log warning + `persist_failures()` metric (giữ backward-compat, vẫn không raise) |
| `apps/backend/src/miro/platforms/store.py` | Tương tự connections |

Không đổi: schema, journal publisher, worker, FE contract.

## 2. Rehearsal cách ly (`%TEMP%\miro-be-b2\var`, script `...\miro-be-b2\rehearsal.py`)

Backup evidence (read-only production, khớp `Get-FileHash` sau rehearsal → production KHÔNG đổi):

| File production | sha256 (8 ký tự đầu) | size |
|---|---|---|
| `renders.db` | `8a04c02c…` | 12288 |
| `threads-renders.db` | `df874d6f…` | 12288 |
| `publications.db` | `cbb9c7e5…` | 12288 |
| `threads-publications.db` | `2f04b822…` | 36864 |

Baseline production lúc rehearsal: legacy renders **2 rows** / threads-renders **0** /
legacy pubs **1** (`publications.db`, router publisher đã từng persist 1 row) /
threads-pubs **241**.

| Check | Kết quả |
|---|---|
| Default startup (không flag) | `maybe_migrate` → `skipped: True`; sha legacy trước/sau bằng nhau → **KHÔNG đụng legacy** |
| Explicit `MIRO_BE_MIGRATE_STORES=1` | `{"renders": 2, "publications": 1}`; canonical renders **2**, pubs **241** (240 cũ + 1 legacy gộp, INSERT OR IGNORE, PK không đụng) |
| Record/ID/revision preservation | row legacy `probe-r1` so field-by-field canonical → **true** (render_id `rnd_probe-r1`, revision, hash, status giữ nguyên) |
| Replay legacy | `create(probe-r1, …)` → `replayed True` đúng |
| New write | `beb2-new-1` → `replayed False`, `rnd_beb2-new-1` |
| Conflict cùng request_id khác content | `KeyError(rnd_beb2-new-1)` → 409 đúng |
| Pub new + replay | `[False, True]` đúng; `list_by_publication` trả 1 item |
| Concurrent cùng-connection (10 thr × 20, 1 conn) | **9 `InterfaceError` (dự kiến: sqlite conn đơn không share thread)** — không phải regression WAL; probe đa-connection (mỗi thread 1 store) → **0 errors** |
| Restart (close + reopen) | đọc lại render mới + legacy + pub mới OK; `journal_mode` vẫn `wal` |
| WAL lifecycle | `threads-*.db-shm/-wal` tồn tại sau checkpoint TRUNCATE; `journal_mode=wal`, `busy_timeout=5000` cả 2 file + TaskStore |
| Rollback rehearsal | mở legacy `renders.db` trực tiếp (đường code cũ) → `GET rnd_probe-r1` 200-tương đương; history canonical còn **291 queued**; legacy files không bị xóa/sửa |
| `_persist` disk-full (write_text lên path là thư mục → OSError) | warning log + `conn_failures +1`, `plat_failures +1`, không raise |
| `_persist` corrupt JSON | `reload()` no-crash |
| HTTP qua TestClient (inject verify) | `GET /renders/rnd_beb2-new-1` 200; `GET /publications/beb2-pub-1` 200 + `remote_id None`; `POST` replay 201 `replayed True`; conflict 409 |
| Inject 1 nơi | `rr._store is threads_services[1]` **True**, `pp._store is …[2]` **True**; `threads_migration skipped True` khi thiếu flag |

## 3. Rollback evidence

- Migration không DELETE legacy: `legacy_still renders 2 / pubs 1` sau migrate.
- Rollback = revert code (routers dùng lại file cũ) + xóa file unified nếu sinh ra;
  verify `GET /renders/{id}` legacy 200-tương đương + history còn queue (bảng trên).
- Production hashes trước/sau rehearsal khớp byte (mục 2) → rehearsal không ghi production.

## 4. Test commands (đều PASS cách ly, `MIRO_BE_DB_DIR=%TEMP%\miro-be-b2\var`)

```
cd C:\Miro\apps\backend
$env:MIRO_BE_DB_DIR='C:\Users\Admin\AppData\Local\Temp\miro-be-b2\var'
python -m pytest tests\test_bee_01b_contracts.py tests\test_tasks.py tests\test_publisher_threads.py tests\test_threads_flow.py tests\test_publisher_realdata.py tests\test_threads_publish_http.py tests\test_research.py tests\test_connections.py -q
# → 58 passed, 3 skipped
python -m pytest tests\test_registry_persist.py tests\test_schedule_wiring.py tests\test_schedule_caller.py tests\test_slice04_runtime_ui.py tests\test_agent.py tests\test_research_media_provider.py tests\test_media_intel_p0.py tests\test_media_intel_p1.py tests\test_no_direct_media.py -q
# → 35 passed
```

(Exit code 1 của pytest là do `PytestRemovedIn10Warning` CallSpec2, không phải fail.)

## 5. Day-plan single-writer — HOLD (không apply)

Hiện trạng: 2 writer (boot `main.py` gán memory + `routers/schedule.py` ensure/patch
qua `scheduling/store.py` đã atomic tmp+replace). Đề xuất single-writer (mọi mutate
qua `scheduling/store.py`, boot chỉ load) **cần lock liên tiến trình** (2 BE process
concurrent ensure → last-writer-wins, `tmp.replace` không đủ trên Windows) — đó là
thay đổi runtime vượt phạm vi BE-B-001 → **HOLD**, chờ quyết định lock (msvcrt /
DB-based) ở wave sau. Evidence: `routers/schedule.py:36-95` vs `main.py` boot-load.

## 6. Authority / việc còn lại

- Code xong, test xong, **CHƯA commit** (theo nhiệm vụ).
- Apply production paths (`C:\Miro\var` thật) = AMBER-2 → cần user xác nhận riêng
  (backup + sha256 journal trước migrate thật).
