# BE-C: Day-plan concurrency — evidence (fix applied 2026-11-28)

## 1. Root cause (verified by repro, khong phai doan)

`apps/backend/src/miro/scheduling/store.py` (truoc fix):
- `save_plan`: **1 ten tmp co dinh cho moi writer**
  (`threads-day-plan.json.tmp`) + `tmp.replace(path)` tran, khong lock,
  khong retry. Tat ca thread cung `write_text` len cung file `.tmp` →
  handle va nhau; `Path.replace` tren Windows (MoveFileEx/delete+rename)
  fail `ERROR_SHARING_VIOLATION` khi bat ky handle nao con mo.
  POSIX im lang thanh cong → **loi Windows-only**.
- `ensure_day_plan`: cua so race mo rong — `load → build → save` hoan toan
  unlocked → N POST concurrent con race read-modify-write (last-writer-wins
  lang le ngay ca khi khong exception).

Doi chieu: `desktop/gate.py:_save` da lam dung (`tempfile.mkstemp` tmp duy
nhat moi writer + `os.replace` + unlink-on-failure); day-plan store khong
dung cai nao.

**Repro truoc fix** (16 thread `ensure_day_plan`, barrier, isolated TEMP):
`ERRORS: 8` — toan `PermissionError(13)` / WinError 32.

## 2. Fix (store.py only — publisher.py / routers/schedule.py KHONG sua)

1. **Tmp duy nhat moi writer**: `tempfile.mkstemp(dir=parent,
   prefix="{name}.{pid}.{threadid}.", suffix=".{uuid8}.tmp")` + fdopen-write
   (khong con 2 writer chung 1 path) + unlink-on-failure trong
   `except BaseException` (nhu `gate._save`).
2. **Module-level `threading.Lock` (`_STORE_LOCK`)** quanh load/build/save
   trong `ensure_day_plan` va mutate+save trong `touch_unknown` /
   `touch_verified` — serialize writers in-process (writers that).
3. **Retry `os.replace` khi `PermissionError` ONLY**: ~5 lan, exp backoff
   bat dau 0.05s; het retry moi propagate (fail-closed nhu cu, chi sau
   contention that). Cac exception khac propagate ngay.
4. **Cross-process: KHONG boc DispatchLock.** Ly do: `DispatchLock` hien tai
   chi lock that tren `nt` (nhanh POSIX la no-op → khong bao ve gi ngoai
   Windows) va block toi 60s (`DISPATCH_LOCK_BUSY`) — boc vao day se bien
   500 hiem thanh treo 60s. De san `store.lock_path()` (1 cho duy nhat cho
   file `threads-day-plan.lock`) de khi F-RVW-10 duoc bat thi boc bang
   DispatchLock san co — KHONG phat minh lock primitive moi.
5. Them `store.set_status()` (locked load/mutate/save) cho PATCH
   `/schedule/day-plan/status` — router hien tai lam load→doi status→save
   khong giu lock nhung nam NGOAI scope BE-C (cam sua router) → **de xuat
   Main** doi router goi ham nay (xem muc 6).

Giu nguyen: atomic replace (khong torn), LWW deterministic, fail-closed,
boot read-only (`main.py:204-210` chi `load_plan`, khong can ownership
check luc startup — xem muc 4).

## 3. Repro numbers truoc/sau (cung kich ban 16-thread + barrier, Windows)

| Kich ban | Truoc fix | Sau fix |
|---|---|---|
| 16-thread `ensure_day_plan` concurrent | **8/16 `PermissionError`** (WinError 32) | **0/16 exception**, file parse duoc (LWW hop le) |
| 16-thread `touch_unknown` shared plan | (khong chay truoc fix — cung tmp co dinh) | **0/16 exception**, du 16/16 id trong `reconcile_queue` + file |

## 4. Single-instance vs multi-instance

- Kien truc hien tai: **single BE process** (boot `main.py:164-215` init
  state in-process; `Publisher.day_plan` la object trong memory). Boot chi
  doc (`load_plan`, best-effort try/except) → khong co diem nao can
  ownership check luc startup; khong them check gia (de xuat "acquire lock
  at startup with clear error" se gay fail-boot gia khi restart chong len
  nhau ngan — khong lam).
- Multi-instance cung var: NGOAI PHAM VI (scope cam architect multi-instance,
  cam kill instance). 2 BE cung var van co the chen file-level (chi co
  retry PermissionError do chan, khong co mutual exclusion that).

## 5. State transitions (verify)

- paused→ensure→run_batch skip: acceptance `test_paused_file_outranks_stale_memory_run_batch`
  (ce89be0) **pass trong batch sau fix** (batch 31 passed).
- concurrent pause/dispatch: PATCH path van di qua router (chua lock) —
  de xuat `set_status()` o muc 6; hien tai retry + tmp-rieng da het 500.
- duplicate claims: khong doi (claim O_EXCL trong publisher, ngoai scope).
- restart recovery: `test_reconcile_queue_roundtrip_cancel_recovery` pass
  (queue song restart, verified ra queue).

## 6. De xuat cho Main (ngoai scope BE-C, khong tu sua)

```python
# routers/schedule.py — PATCH /schedule/day-plan/status: thay
plan = _load(); ...; plan["status"] = ...; _save(plan)
# bang
from miro.scheduling.store import set_status as _set_status
plan = _set_status(body.status, ...)  # locked load/mutate/save
```

## 7. Test runs (isolated TEMP, `MIRO_BE_DB_DIR=<temp>\var`)

- `tests/test_schedule_wiring.py` alone: **6 passed** (truoc va sau fix —
  F-RVW-11 khong phai false fix; candidate ce89be0 dung that).
- Bleed batch (`test_be_c3_followup` + `test_bea3_standalone` +
  `test_library` + `test_schedule_wiring`): truoc fix **30 passed**,
  sau fix **31 passed** (+1 test characterization moi).
- Day-plan subset (`-k "day_plan or reconcile_queue or patch_status"`):
  **4 passed**.

## 8. Risk rating + what remains

- Risk con lai: **LOW (availability)** trong single-process; 500 concurrent
  da het o muc repro.
- **F-RVW-10 multi-process van OPEN (honest)**: lock la in-process only;
  2 BE process cung var khong co mutual exclusion that (chi retry). Can
  `DispatchLock` that (ca POSIX fcntl — hien la no-op ngoai `nt`) + boc o
  `store` + router chuyen sang `set_status()` moi dong duoc muc nay.
- POSIX fcntl branch cua DispatchLock out of scope (flag theo scope).
