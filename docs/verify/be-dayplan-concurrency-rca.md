# Day-plan Concurrency on Windows — RCA (Item 7, verified by repro)

> Kết luận: KHÔNG phải "ngoài phạm vi". Root cause đã reproduce, risk MEDIUM
> (availability, không phải integrity). Fix đề xuất cụ thể bên dưới, chưa apply
> (chờ Final Correction Batch sau findings của Reviewer).

## 1. Root cause (reproduced: 16 threads → 13× PermissionError WinError 32)

`save_plan` (`scheduling/store.py:34-41`): **1 tên tmp cố định cho mọi writer**
(`threads-day-plan.json.tmp`) + `tmp.replace(path)` trần, không lock, không retry.
- Mọi thread cùng `write_text` lên cùng 1 file `.tmp` → handle va nhau;
- `Path.replace` trên Windows (MoveFileEx/delete+rename) fail `ERROR_SHARING_VIOLATION`
  khi bất kỳ handle nào còn mở — POSIX im lặng thành công nên đây là lỗi
  **Windows-only**.
- `ensure_day_plan` (`store.py:44-62`) mở rộng cửa sổ race: `load → build → save`
  hoàn toàn unlocked → N POST concurrent còn race read-modify-write
  (last-writer-wins, mất slot lặng lẽ ngay cả khi không exception).

Đối chiếu: `desktop/gate.py:30-42` (`_save`) đã làm đúng — `tempfile.mkstemp`
(tmp duy nhất mỗi writer) + `os.replace` + unlink-on-failure;
`desktop/dispatch.py:26-72` (`DispatchLock`) có msvcrt byte-range lock dùng cho
`dispatch`/`dispatch_window`/`transfer_job`. Day-plan store không dùng cái nào —
là JSON writer duy nhất với tmp-name cố định trỏ vào 1 shared file (journal
publisher cũng `.miro-tmp` cố định nhưng mỗi file per-intent nên không va nhau).

## 2. Actual risk: MEDIUM (availability, không phải integrity)

Writers thật (single BE process; boot `main.py:204-210` read-only):
`POST /schedule/ensure` → `save_plan` (`routers/schedule.py:36-53`);
`PATCH /schedule/day-plan/status` (`:71-95`); `touch_unknown`/`touch_verified`
(`publishing/publisher.py:662-663,855-856,874-875`, lỗi trong run_batch đã nuốt
tại `:664,857,876`, nhưng API endpoints thì không).
- **Không torn/corrupt**: `os.replace` atomic; `load_plan` (`store.py:22-31`)
  trả `None` khi `OSError`/`ValueError` thay vì raise. Worst-case file là
  last-writer-wins (rebuild lặng lẽ nuốt 1 slot-state change concurrent).
- **Hại thật là 500 khi write concurrent** (`PermissionError` thoát ra từ
  ensure/patch_status). 1 operator đơn hiếm gặp; boot script + UI + retry
  scheduler chồng nhau thì khả năng cao.
- Không contention cross-process hôm nay → `DispatchLock` là future-proof.

## 3. Fix đề xuất (chưa apply — dành cho Final Correction Batch)

1. Tmp duy nhất mỗi writer: `f"{name}.{pid}.{threadid}.{uuid8}.tmp"`, unlink
   trong `finally` khi fail (như `gate._save`).
2. `threading.Lock` module-level quanh `load/build/save` trong `ensure_day_plan`
   và mutate+save ở `touch_*` (serialize in-process threads — writers thật).
3. Retry `os.replace` khi `PermissionError`: ~5 lần, backoff 0.05s exp; hết retry
   mới propagate (fail-closed như hiện nay nhưng chỉ sau contention thật).
4. Optional cross-process: bọc bằng `DispatchLock` sẵn có
   (`var/threads-day-plan.lock`) — KHÔNG phát minh lock mới, KHÔNG portalocker/new
   deps, KHÔNG single-writer-with-error (gãy path pause-during-post).

Test sketch (thay test sequential `test_be_c3_followup.py:129-136`):
16-thread `ensure_day_plan(was_clean_shutdown=False)` → zero exception + plan
parse được; N-thread `touch_unknown` task khác nhau → đủ N id trong
`reconcile_queue` cuối (bắt LWW loss).
