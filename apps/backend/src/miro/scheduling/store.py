"""Day-plan store: persist plan ngay xuong var + boot wiring (scheduler caller).

- Plan la file JSON (var/threads-day-plan.json): song restart BE.
- boot: was_clean_shutdown + policy.status -> boot_action (rebuild/respect).
- ensure_day_plan: rebuild khi can, giu nguyen khi respect, persist sau moi
  mutate (record_submit_unknown/mark_slot_verified o day de 1 noi persist).

Concurrency contract (BE-C, single BE process):
- Mọi writer trong process này serialize qua module-level _STORE_LOCK
  (threading.Lock): dong cua so read-modify-write giua load/build/save
  (ensure_day_plan) va mutate+save (touch_*). Khong torn/corrupt: os.replace
  la atomic; last-writer-wins van dung (deterministic, khong exception).
- Moi writer dung tmp file RIENG (pid.thread.uuid, nhu desktop/gate._save),
  unlink-on-failure; retry os.replace khi PermissionError (Windows
  ERROR_SHARING_VIOLATION khi handle .tmp chua dong) ~5 lan, exp backoff
  0.05s; het retry moi propagate (fail-closed nhu cu).
- Boot (main.py) chi doc (read-only) nen khong can ownership check luc
  startup. Cross-process (2 BE cung var): NGOAI PHAM VI — DispatchLock hien
  tai chi lock that tren nt (POSIX la no-op) va block toi 60s
  (DISPATCH_LOCK_BUSY) nen khong boc vao day (se bien 500 thanh treo);
  F-RVW-10 multi-process van OPEN, xem docs/verify/be-c-concurrency-evidence.md.
"""
from __future__ import annotations

import json
import os
import tempfile
import threading
import time
import uuid
from pathlib import Path

from miro.scheduling import schedule as _sched

_STORE_LOCK = threading.Lock()

_REPLACE_ATTEMPTS = 5
_REPLACE_BACKOFF_S = 0.05


def plan_path(var_dir: str | Path | None = None) -> Path:
    var = Path(var_dir or os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    return var / "threads-day-plan.json"


def lock_path(var_dir: str | Path | None = None) -> Path:
    """Duong dan lock file cross-process (tuong lai, hien chua dung).

    Giu 1 cho duy nhat de khi F-RVW-10 duoc bat: boc critical section
    bang DispatchLock hien co (miro.desktop.dispatch) tren file nay —
    KHONG phat minh lock primitive moi.
    """
    var = Path(var_dir or os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    return var / "threads-day-plan.lock"


def load_plan(var_dir: str | Path | None = None) -> dict | None:
    try:
        raw = plan_path(var_dir).read_text(encoding="utf-8-sig")
    except OSError:
        return None
    try:
        data = json.loads(raw)
    except ValueError:
        return None
    return data if isinstance(data, dict) else None


def _atomic_replace(tmp_name: str, path: Path) -> None:
    """os.replace voi retry PermissionError-only (Windows sharing violation).

    Fail-closed: het retry thi propagate nhu cu, caller thay exception that
    thay vi silent loss.
    """
    delay = _REPLACE_BACKOFF_S
    for attempt in range(_REPLACE_ATTEMPTS):
        try:
            os.replace(tmp_name, path)
            return
        except PermissionError:
            if attempt + 1 >= _REPLACE_ATTEMPTS:
                raise
            time.sleep(delay)
            delay *= 2


def save_plan(plan: dict, var_dir: str | Path | None = None) -> dict:
    path = plan_path(var_dir)
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(plan, ensure_ascii=False, indent=2)
    fd, tmp_name = tempfile.mkstemp(
        dir=str(path.parent),
        prefix=f"{path.name}.{os.getpid()}.{threading.get_ident()}.",
        suffix=f".{uuid.uuid4().hex[:8]}.tmp",
    )
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="") as f:
            f.write(payload)
        _atomic_replace(tmp_name, path)
    except BaseException:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise
    return plan


def ensure_day_plan(policy: dict, new_items: list[dict], *,
                     var_dir: str | Path | None = None,
                     date_str: str | None = None,
                     was_clean_shutdown: bool = True,
                     carryover: list[dict] | None = None) -> tuple[dict, str]:
    """Tra (plan, action). rebuild -> build moi + persist; respect -> giu cu
    (neu khong co cu thi build moi). Serialize in-process: khong 2 thread
    nao chen giua load/build/save."""
    from datetime import datetime as _dt, timedelta as _td, timezone as _tz
    today = date_str or _dt.now(_tz(_td(hours=7))).date().isoformat()
    action = _sched.boot_action(was_clean_shutdown,
                                str((policy or {}).get("status", "active")))
    with _STORE_LOCK:
        current = load_plan(var_dir)
        if action == "respect" and isinstance(current, dict) \
                and current.get("date") == today:
            return current, action
        plan = _sched.build_day_plan(today, policy or {}, carryover or [],
                                     new_items or [])
        save_plan(plan, var_dir)
        return plan, action


def touch_unknown(plan: dict, task_id: str,
                  var_dir: str | Path | None = None) -> dict:
    with _STORE_LOCK:
        _sched.record_submit_unknown(plan, task_id)
        save_plan(plan, var_dir)
        return plan


def touch_verified(plan: dict, task_id: str,
                   var_dir: str | Path | None = None) -> dict:
    with _STORE_LOCK:
        _sched.mark_slot_verified(plan, task_id)
        save_plan(plan, var_dir)
        return plan


def set_status(status: str,
               var_dir: str | Path | None = None) -> dict | None:
    """Locked load/mutate/save cho PATCH /schedule/day-plan/status.

    Router hien tai (routers/schedule.py) lam load -> doi status -> save ma
    khong giu lock (scope BE-C cam sua router): de xuat router goi ham nay
    thay vi _load/_save roi rac (xem evidence doc). Tra plan moi, None neu
    chua co plan.
    """
    with _STORE_LOCK:
        plan = load_plan(var_dir)
        if not isinstance(plan, dict):
            return None
        plan["status"] = status
        save_plan(plan, var_dir)
        return plan
