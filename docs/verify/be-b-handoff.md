# BE-B Handoff — Wave 00+01: RenderStore / PublicationStore SPLIT (baseline 5767dc5)

> Phạm vi: chỉ nghiên cứu + rehearsal cách ly. KHÔNG migration production thật,
> KHÔNG commit/push, không đụng `docs/ba-ben/`. Mọi test DB trỏ
> `%TEMP%\miro-be-b\var` qua `MIRO_BE_DB_DIR`.

## 1. Trace readers/writers (evidence file:dòng @5767dc5)

### RenderStore (`apps/backend/src/miro/storage/registry.py:21-70`)

| Site | File:dòng | Path mở | Đọc | Ghi |
|---|---|---|---|---|
| Router singleton | `routers/renders.py:15` `_store = RenderStore()` | default `_db_path("renders.db")` → `C:\Miro\var\renders.db` (hay `MIRO_BE_DB_DIR`) | `get()` (`:35-40`) | `create()` (`:18-32`) idempotent `rnd_<request_id>`, 409 khi cùng request_id khác nội dung |
| Threads flow | `main.py:116` `_RenderStore(var / "threads-renders.db")` → `app.state.threads_services` | `C:\Miro\var\threads-renders.db` | `prepare` (`routers/threads.py:107-117` → `flow.prepare_publish` `flow.py:120-135`) | `renders.create()` (`flow.py:127`) |
| History read | `routers/threads.py:196-203` → `flow.history_for` (`flow.py:138-181`) | threads-DB | `trace_render/trace_post` (Library) + queue read | không |

Schema: `registry.py:24-35` — `renders(request_id PK, render_id, project_id,
expected_revision, content_hash, spec_json, status, created_at)`.
ID: `render_id = rnd_<request_id>` (`:55`); revision reference =
`expected_revision` so với project revision (409 path tại `renders.py:23-31`).

### PublicationStore (`registry.py:73-119`)

| Site | File:dòng | Path mở | Đọc | Ghi |
|---|---|---|---|---|
| Router singleton | `routers/publisher.py:29` `_store = PublicationStore()` | default `publications.db` → `C:\Miro\var\publications.db` | `list_by_publication` (`:39-44`) | `publish()` (`:32-36`) key `(publication_id, attempt_id)` |
| Threads publish | `main.py:117` + `routers/threads.py:135-141` `publications.publish(...)` | `threads-publications.db` | `history_for` queue (`flow.py:152`) | `publish()` idempotent replay |
| Worker | `routers/threads.py:142-184` (ThreadsWorker, dry-run) | — | — | journal attempts song song (`threads/social-attempts`), không qua store |

Schema: `registry.py:76-86` — `publications(publication_id, attempt_id, render_id,
channel, status, created_at; PK(publication_id, attempt_id))`.
Lifecycle: `queued` (mặc định, chưa có transition nào khác trong store hiện tại).

### Production truth @rehearsal (copy read-only từ `C:\Miro\var`)

- `renders.db`: 2 rows (`probe-r1`, `e2e-1795758025327`) — router singleton đang giữ truth.
- `threads-renders.db`: **0 rows** — threads flow chưa từng persist render thật.
- `publications.db`: **0 rows** — router publisher chưa từng persist thật.
- `threads-publications.db`: **225 rows** (`http-pub-*`, att-dry/att-noappr/att-ok…) — threads flow giữ truth.
- Post truth phân kỳ 2 chiều ngược nhau: renders truth ở singleton, publications truth ở threads → hợp nhất 2 file là bắt buộc, không được rào một chiều.

## 2. Authoritative owner (đề xuất BE-B)

- **Nghiệp vụ owner = threads flow** (`POST /threads/prepare|publish|history`):
  render chỉ có nghĩa khi link asset↔render (`flow.prepare_publish`),
  publication chỉ có nghĩa khi kèm journal + reconcile + history
  (`flow.history_for`). Router `/renders` + `/publications` là façade đọc/ghi
  tương thích contract, KHÔNG phải owner lifecycle.
- **Kỹ thuật owner sau AMBER-1 = 1 nơi init trong `main.py`**, inject vào routers
  (xóa `_store = RenderStore()/PublicationStore()` module-level). Tên file chuẩn
  đề xuất: `threads-renders.db` + `threads-publications.db` (giữ file có truth
  lớn nhất + đúng `MIRO_BE_DB_DIR`/`MIRO_THREADS_*` override đã có ở
  `main.py:109-114`), migrate 2 rows legacy `renders.db` sang (rehearsal đã chứng
  minh INSERT OR IGNORE an toàn, PK không đụng).

## 3. Patch AMBER-1 (đề xuất, CHƯA apply — chờ Reviewer + user nếu AMBER-2)

`BE-B-001-unify-render-publication-stores` (dự kiến 3 file, không đổi schema):

1. `storage/registry.py`: `sqlite3.connect(..., timeout=5.0)` +
   `PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000` sau `executescript`
   (cả `RenderStore.__init__`, `PublicationStore.__init__`, nhân rộng cho
   `storage/db.py:36` TaskStore). Evidence baseline: `registry.py:40,91` và
   `db.py:36` hiện không WAL/timeout; chỉ `browser/lease_store.py:43-59` có mẫu đúng.
2. `main.py::_init_threads_state`: sau khi tạo `_renders/_publications`,
   gán `renders_router._store = _renders`, `publisher_router._store = _pub`
   (hoặc dependency-injector thay module-global), và migrate 1 lần
   legacy→canonical nếu legacy file tồn tại và canonical rỗng/khác.
3. `routers/renders.py:15` + `routers/publisher.py:29`: bỏ init DB tại import;
   nhận store inject (fallback lazy-init canonical path để tương thích test cũ).
   Test rehearsal đã cover replay/new/409/restart.

Không đụng: schema, journal publisher, worker, FE contract.

## 4. Rehearsal cách ly (PASS, `%TEMP%\miro-be-b\var`)

Script: `C:\Users\Admin\AppData\Local\Temp\opencode\beb_rehearsal.py`
(copy production DB → `iso-*.db`, migrate → `rehearsal-unified-*.db`,
KHÔNG ghi `C:\Miro\var`).

Kết quả:

- BASELINE: legacy renders 2 rows / threads-renders 0 / legacy pubs 0 / threads-pubs 225.
- MIGRATED: unified renders 2 rows, unified pubs 225 rows.
- REPLAY `probe-r1` → `replayed True`; NEW write → `replayed False`;
  CONFLICT cùng request_id khác content → `KeyError` (409) đúng;
  PUB new → replay `True` đúng.
- RESTART (close+reopen): đọc lại render mới + publication mới + row legacy OK.
- WAL probe: `PRAGMA journal_mode=WAL` → `('wal',)`, `busy_timeout` → `(5000,)`
  trên cả 2 file rehearsal; đã revert về DELETE sau probe.

## 5. Rà soát P1 liên quan

- **SQLite WAL/busy-timeout**: `registry.py:40,91` + `db.py:36` = KHÔNG WAL,
  KHÔNG timeout (mặc định `timeout=0` → `database is locked` khi song song).
  Fix trong BE-B-001 (mục 3.1). Tham chiếu mẫu đúng: `browser/lease_store.py:43-59`.
- **`_persist` nuốt OSError**: `connections/store.py:27-32`, `platforms/store.py:42-49`
  `except OSError: pass` → mất persist âm thầm (đúng audit §4 P1(9)).
  Đề xuất: log warning + đếm metric, hoặc trả `PersistResult`; cần Reviewer chốt
  envelope log. `scheduling/store.py:34-41` dùng atomic tmp+replace (mẫu tốt, nên nhân rộng).
- **PermissionStore RAM volatility**: `permissions/store.py:31-58` thuần dict,
  `main.py:43` khởi tạo RAM mỗi boot → mọi approval mất sau restart.
  Đề xuất: persist SQLite/file HOẶC document volatility + boot warning.
  Thuộc P1(13), ngoài patch BE-B-001 — ghi nhận, không làm trong wave này.
- **Day-plan ownership split**: `main.py:123-129` boot-load `load_plan()` →
  `threads_publisher.day_plan` (memory) vs `routers/schedule.py:36-95`
  (`POST /ensure` gán `publisher.day_plan`, `GET` memory-trước-file-sau,
  `PATCH` ghi cả 2). Hai writer (boot + ensure/patch) không lock; race khi
  boot concurrent với ensure. Đề xuất: single-writer qua `scheduling/store.py`
  (`ensure_day_plan`/`touch_*` đã persist sau mutate) + router chỉ gọi store;
  cần lock liên tiến trình nếu multi-BE (liên quan P0(5) tasks.db env).

## 6. Rollback plan (cho lúc apply thật, không phải bây giờ)

1. Trước apply: backup `C:\Miro\var\{renders,threads-renders,publications,
   threads-publications}.db` + ghi sha256 vào journal.
2. Migration chỉ INSERT OR IGNORE, không DELETE legacy → rollback = revert code
   (routers dùng lại file cũ) + xóa file unified nếu sinh ra.
3. Verify rollback: `GET /renders/{id}` cũ trả 200, `GET /threads/history`
   publication cũ còn queue, restart BE đọc lại đúng.
4. UNKNOWN post truth vẫn reconcile read-only (`POST /threads/reconcile`),
   không replay (giữ nguyên luật runbook).

## 7. Authority

- AMBER-1 (unify init 1 nơi + WAL/timeout): BE-B đề xuất, **chờ Reviewer duyệt
  patch BE-B-001** rồi mới apply lên production paths.
- AMBER-2 (nếu Reviewer yêu cầu đổi schema/file layout sâu hơn): cần thêm
  **user xác nhận** trước khi động vào `C:\Miro\var` thật.
