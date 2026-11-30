# DEEP-DIVE: Scheduler pure part — DF-CAP-0012 (schedules.py + finalization.py)

- Baseline: `C:\Miro\repos\deer-flow @ 5f513a64` (verified `git rev-parse`). Miro: `C:\Miro @ ui/port-prototype-v2`.
- Phạm vi: chỉ đọc body trực tiếp 2 files + imports/callers/tests lân cận. KHÔNG sửa code, KHÔNG tích hợp, KHÔNG quyết định reuse.
- Kết luận crossmap gốc (giữ nguyên): REUSE-CANDIDATE phạm vi hẹp cho pure part; `ScheduledTaskService` (app) là REFERENCE-ONLY.

## 1. File 1 — `backend/packages/harness/deerflow/scheduler/schedules.py` (160 dòng thực tế)

### 1.1 Full public API surface (toàn bộ signatures)

```python
MAX_INTERVAL_SECONDS: int = 30 * 24 * 60 * 60   # định nghĩa nhưng KHÔNG dùng trong file
UNSCHEDULABLE_ERROR_PREFIX: str = "schedule can no longer be computed: "

def should_advance_schedule_cursor(schedule_type: str, *, trigger: str) -> bool
def validate_timezone(timezone_name: str) -> str
def normalize_cron_expression(expr: str) -> str
def canonical_once_run_at(value: object) -> object
def parse_interval_seconds(schedule_spec: dict[str, object]) -> int
def next_run_at(schedule_type: str, schedule_spec: dict[str, object], timezone_name: str, *, now: datetime) -> datetime | None
def stored_next_run_at(schedule_type: str, schedule_spec: dict[str, object], timezone_name: str, *, now: datetime) -> tuple[datetime | None, str | None]
def pauses_unschedulable(schedule_type: str, status: str | None, schedule_error: str | None) -> bool
# private: _is_fixed_time_cron(cron_expr: str) -> bool, _is_ambiguous_datetime(dt: datetime) -> bool
```

Ngữ nghĩa từng hàm (đọc từ body):
- `should_advance_schedule_cursor`: `trigger != "manual" or schedule_type == "once"` — manual trial recurring giữ cursor.
- `validate_timezone`: `ZoneInfo(name)`, mọi lỗi (`ZoneInfoNotFoundError/OSError/ValueError`, gồm cả `IsADirectoryError` khi truyền tên thư mục tzdata như `"Europe"`) → `ValueError("Unknown timezone: ...")`. Trả lại chính name.
- `normalize_cron_expression`: split whitespace, bắt đúng 5 fields, ngược lại `ValueError`. Không validate nội dung cron (croniter làm ở `next_run_at`).
- `canonical_once_run_at`: serialize instant có tz về UTC, wall-time naive giữ nguyên; input hỏng (report admission báo lỗi) → trả nguyên để đọc được row cũ.
- `parse_interval_seconds`: `every_seconds` phải là `int` (loại `bool`) ≥ 1, ngược lại `ValueError`. Không enforce `MAX_INTERVAL_SECONDS` ở đây.
- `next_run_at`: `once` → naive `run_at` = wall-clock trong task timezone rồi về UTC, quá hạn → `None`; `cron` → `croniter` trên local time + skip lần 2 (`fold=1`) khi DST fall-back ambiguous **chỉ** cho fixed-time (`_is_fixed_time_cron`: minute+hour không chứa `* / - ,`), wildcard giữ nguyên mỗi giờ; `interval` → `now + every_seconds`. Luôn trả aware UTC. `schedule_type` lạ → `ValueError`.
- `stored_next_run_at`: wrapper không-bao-giờ-raise cho poll loop: bắt `(ValueError, OverflowError, AttributeError)` → `(None, f"{PREFIX}{exc}")`. Docstring nói rõ lý do: zone bị gỡ, croniter mới reject, `schedule_spec` bị edit thành null/list/string.
- `pauses_unschedulable`: `schedule_error is not None and schedule_type != "once" and status in {"enabled","running"}`.

### 1.2 Dependencies — KHÔNG kéo langgraph/app/gateway

Imports toàn file (dòng 1–7): `datetime` (`UTC, datetime, timedelta`), `zoneinfo` (`ZoneInfo, ZoneNotFoundError`), `croniter` (third-party duy nhất). Không `sqlalchemy`, không `deerflow.*` khác, không `app.*`.
- Constructor/global-state/config: **không có**. Mọi input (`schedule_type/spec/timezone/now`) là tham số. Không đọc env, không đọc config, không singleton.
- WS24 chain (`deerflow.config → extensions.loader → persistence.engine → sqlalchemy[asyncio] + greenlet`) **không chạm** tới file này — import `deerflow.scheduler.schedules` không kích hoạt chain đó (chain bắt đầu từ `deerflow.config/__init__ → app_config.py:72`).

### 1.3 Threading / event-loop: thuần sync, an toàn trên loop

Không thread, không lock, không `asyncio`, không I/O. Tất cả hàm sync tính toán. Gọi trực tiếp trên event loop không vi phạm blocking-I/O gate (không có file/subprocess/SDK call).

### 1.4 Error model

Raise `ValueError`: timezone unknown, cron ≠ 5 fields, `once` thiếu `run_at`, interval không hợp lệ, `schedule_type` unsupported. `stored_next_run_at` là biên duy nhất fail-soft cho poll loop; mọi caller khác tự chịu `ValueError`.

### 1.5 Test coverage hiện có

`backend/tests/test_scheduled_task_schedules.py`: validate timezone, normalize cron, once naive/aware→UTC + quá hạn→None, cron theo timezone, **DST fall-back 3 múi** (Berlin/New_York/Sydney) + spring-forward không skip ngày. Toàn bộ ở mức STATIC (WS18: suite chưa từng chạy PASS — thiếu `backend/.venv`, live cần key). Không có runtime evidence.

## 2. File 2 — `backend/packages/harness/deerflow/persistence/scheduled_task_runs/finalization.py` (286 dòng)

### 2.1 Full public API surface

```python
RUN_EVENT_BY_STATUS: dict[str, str] = {"success": "run_completed", "failed": "run_failed", "unmet": "run_unmet"}
LIFECYCLE_EVENTS: tuple[str, ...] = ("task_stopped", "task_paused", "task_finished")
LIFECYCLE_REASONS: dict[str, tuple[str, ...]] = {"task_stopped": ("agent_stop",), "task_paused": ("consecutive_unmet",), "task_finished": ("max_runs", "end_at", "once_done", "once_failed")}
NOTIFICATION_EVENTS: tuple[str, ...] = (*RUN_EVENT_BY_STATUS.values(), "task_paused", "task_stopped", "task_finished")
AGENT_STOP_LAST_ERROR_PREFIX = "stopped by the agent in run "
AUTO_PAUSE_LAST_ERROR = "paused after 3 unmet scheduled goal runs"
CHECK_FAILURE_CODES = ("evaluator_failed", "no_durable_end_of_turn", "thread_changed_after_evaluation", "thread_changed_before_continuation")
_STREAK_NEUTRAL_CODES = ("external_wait", "blocked:external_wait") + CHECK_FAILURE_CODES  # private
_ONCE_OUTCOME_STATUSES = frozenset(RUN_EVENT_BY_STATUS)  # private
FinalizationObserver = Callable[..., Awaitable[None]]

def utc(value: datetime) -> datetime
def is_host_pause_marker(last_error: str | None) -> bool
async def automatic_runs_used(session: AsyncSession, task_id: str) -> int
async def end_condition_reached(session: AsyncSession, task: ScheduledTaskRow, *, now: datetime) -> bool
async def finalize_occurrence(session, task: ScheduledTaskRow | None, occurrence: ScheduledTaskRunRow, *, status: str, error: str | None, finished_at: datetime, run_id: str | None, goal_verdict: dict[str, Any] | None = None, observer: FinalizationObserver | None = None) -> bool
async def finish_task_at_end_condition(session, task, *, occurrence: ScheduledTaskRunRow | None, now: datetime, observer: FinalizationObserver | None) -> None
def lifecycle_reason(task, event: str, *, now: datetime, occurrence: ScheduledTaskRunRow | None = None) -> str
def lifecycle_anchor(task, occurrence: ScheduledTaskRunRow | None, *, now: datetime) -> str
# private: _unmet_streak(session, task, occurrence) -> bool, _end_at_utc(task) -> datetime | None
```

Ngữ nghĩa cốt lõi `finalize_occurrence` (dòng 112–203, khớp crossmap §7):
1. First-terminal-wins: occurrence đã terminal → `return False`.
2. `status` không terminal → `raise ValueError`.
3. `goal_verdict` copy qua `json.loads(json.dumps(...))` (đóng băng evidence, chống mutation sau ghi).
4. `success` + có `goal_objective` mà verdict không `satisfied is True` → hạ thành `unmet`, error = `stand_down_reason or "no_verdict"`.
5. `task is None` (row mồ côi) → chỉ terminalize occurrence, `return True`.
6. `account_launch` (projection) → `can_project` gate (unsequenced chỉ khi `last_occurrence_seq == 0`, sequenced phải khớp) → fail gate thì dừng sau khi đã đóng occurrence.
7. Có `run_id` mới: cập nhật `last_run_at/id/thread_id`; `should_advance_schedule_cursor` quyết advance cursor qua `stored_next_run_at`; recurring `running` → `enabled`; trial trên task paused-by-host giữ nguyên pause marker (`is_host_pause_marker`).
8. Thứ tự ưu tiên: `once` → `ONCE_TASK_STATUS_BY_RUN_STATUS` (+`task_finished` chỉ cho outcome statuses, `cancelled/skipped` silent); `end_condition_reached(max_runs/end_at)` → `completed`; agent-stop (`stop_requested_run_id == run_id`) → `paused + task_stopped`; unmet-streak 3 (loại `external_wait`/check-failure, loại run trước `unmet_streak_after_seq`, query limit 3) → `paused + task_paused`; `pause_unschedulable` cuối.
9. `observer(session, task, occurrence, events=...)` **trong cùng transaction** — caller (app service) phải giữ parent lock trước.

### 2.2 Dependencies — kéo SQLAlchemy + models, KHÔNG kéo langgraph/app/gateway/config

Imports trực tiếp: `sqlalchemy` (`and_, func, or_, select`, `AsyncSession`), `ScheduledTaskRunRow` (model), `projection` (`account_launch, can_project, once_run_still_scheduled, pause_unschedulable`), `scheduler.schedules` (`should_advance_schedule_cursor, stored_next_run_at`), `utils.time.coerce_iso`. `ScheduledTaskRow` chỉ `TYPE_CHECKING`; vocab (`TERMINAL_RUN_STATUSES, LIVE_TASK_STATUSES, ONCE_TASK_STATUS_BY_RUN_STATUS`) import lười **trong thân hàm** từ `scheduled_tasks.model` để tránh cycle (comment trong code).
- Chain gián tiếp: `model.py → deerflow.persistence.base → sqlalchemy.orm DeclarativeBase`. Cần `sqlalchemy[asyncio] + greenlet` đã cài (WS24-SMOKE-02 fail 2 lần vì thiếu chính 2 gói này). Không import `app.*`, không Gateway auth, không LangGraph, không đọc config — nhưng `import deerflow.config` ở nơi khác sẽ kéo `extensions.loader → persistence.engine → sqlalchemy`, nên test standalone file này không được đi qua `deerflow.config`.
- Người gọi trong DeerFlow: `persistence/scheduled_tasks/sql.py:14`, `persistence/scheduled_task_runs/sql.py:16` (repo layer); `app/scheduler/service.py` gắn observer (`_install_finalization_observers`, `_on_finalization`: chat events + IM notice) — phần app này nằm NGOÀI fence pure part.
- `projection.py` (70 dòng, đọc trực tiếp): chỉ phụ thuộc `schedules.pauses_unschedulable` + `flag_modified`; `account_launch` đếm `launch_accounted` một lần cùng transaction (legacy NULL suy từ `last_run_id`).
- `utils/time.coerce_iso` (`utils/time.py:58`): stdlib-only (`re, datetime`), đọc legacy unix-float → ISO; không deps thêm.

### 2.3 Threading / event-loop model

File này không tạo thread/loop/lock. Hai hàm `async` chạy **trong transaction của caller** dưới parent-then-occurrence row lock (persistence AGENTS: lock order, `BEGIN IMMEDIATE` trên SQLite, so expiry bằng DB clock sau lock). Vòng poll + `asyncio.Task/Event/lock` nằm ở `app/scheduler/service.py` + `notification_delivery.py`, không thuộc 2 files. Hàm sync còn lại (`utc, lifecycle_reason/anchor, is_host_pause_marker, _end_at_utc`) thuần tính toán.

### 2.4 Error model

- `finalize_occurrence`: `False` = đã terminal (idempotent); `ValueError` = status đầu vào không terminal; không raise cho DB-transient (để caller/repo xử lý).
- `finish_task_at_end_condition`: không emit nếu đã qua `finalize_occurrence` cho cùng transition (chống double-emit `task_finished`).
- `lifecycle_reason`: `task_stopped→agent_stop`, `task_paused→consecutive_unmet`, once-finish từ run outcome → `once_done/once_failed`, idle finish → `end_at` (nếu end_at đã qua tại `now`) else `max_runs`; `_end_at_utc` unreadable → coi như None → `max_runs`.
- `lifecycle_anchor` (replay-safe): có occurrence → `occurrence.id`; idle + lý do end_at → `end:<iso>`; còn lại → `seq:<last_occurrence_seq>`.
- Vocab sự kiện/reason/error-string bị **pin bởi contract** `contracts/scheduled_goal_notes_contract.json` (`lifecycle_events/lifecycle_reasons/notification_events/check_failure_codes/host_run_errors`) — đổi string phải đổi frontend cùng PR.

### 2.5 Test coverage hiện có (static, chưa runtime PASS)

45 files `test_*schedul*` + `test_run_worker_finalization_cancellation.py`. Trực tiếp chạm finalization: `test_scheduled_goal_notes_contract.py` (pin vocab contract), `test_scheduled_task_events.py`, `test_scheduler_agent_repository.py`; cộng `_scheduled_rows.py` helper, `test_scheduled_task_schedules.py` (cron math), queue/dispatch/race/recovery/postgres suites cho service layer. WS18: **không suite nào PASS** (thiếu venv + live key); WS10 hotspots còn mở: single-active race (unique index + lease-fence + attempt_count), multi-instance clock skew (cần Postgres), SQLite `FOR UPDATE SKIP LOCKED` không serialize reader.

## 3. Fence chính xác: import độc lập được không + cần gì để chạy standalone trong Miro

### 3.1 `schedules.py` — import độc lập ĐƯỢC (fact)

- Điều kiện cần và đủ: Python ≥ 3.11 (`datetime.UTC`, `zoneinfo`), gói `croniter`, tzdata hệ thống có zone cần dùng (VD `Asia/Ho_Chi_Minh`). Không cần sqlalchemy/greenlet/config/LangGraph/Gateway.
- Không global state, không constructor, không biến môi trường → copy nguyên file hoặc import theo package đều tương đương hành vi (file không relative-import gì).
- Lưu ý kỹ thuật: `MAX_INTERVAL_SECONDS` (30 ngày) hiện không được enforce — caller Miro phải tự chặn nếu cần cap; `stored_next_run_at` bắt `AttributeError` nên `schedule_spec=None`/sai kiểu trả `(None, reason)` thay vì nổ.

### 3.2 `finalization.py` — import độc lập ĐƯỢC với điều kiện (fact)

- Bắt buộc: `sqlalchemy[asyncio]` (+`greenlet` trên CPython), `aiosqlite` nếu chạy SQLite; các module cùng package: `scheduled_task_runs/model.py`, `scheduled_task_runs/projection.py`, `scheduler/schedules.py`, `utils/time.py`, `scheduled_tasks/model.py` (vocab). Tuyệt đối không import qua `deerflow.config` (kích hoạt WS24 chain `config→extensions.loader→persistence.engine`).
- Ràng buộc schema: `ScheduledTaskRunRow` + `ScheduledTaskRow` (unique index `uq_scheduled_task_run_active` 1-active/task, `occurrence_seq`, `launch_accounted`, `goal_verdict` JSON, lease columns) và vocab `TERMINAL/LIVE/ONCE_TASK_STATUS_BY_RUN_STATUS`. Muốn chạy trên store Miro (SQLite `TaskStore` append-only) phải hoặc (a) dựng 2 bảng SQLAlchemy này bên cạnh, hoặc (b) port logic sang row-dict của Miro — cả hai đều là việc viết code mới, ngoài phạm vi deep-dive này.
- Observer là seam duy nhất ra ngoài: signature `async (session, task, occurrence, *, events) -> None`, chạy trong transaction dưới parent lock. Miro muốn notice (chat/IM) thì implement observer riêng; `lifecycle_reason/anchor` cho sẵn dedupe key.
- Poller/lease/multi-instance/clock-DB, `ScheduledTaskService`, channels notify: nằm ngoài 2 files, không đi kèm — standalone chỉ có math + finalize, không có "scheduler chạy".

### 3.3 Đối chiếu phía Miro (fact, không đề xuất)

`apps/backend/src/miro/scheduling/schedule.py` (173 dòng, pure, stdlib-only): `build_day_plan` (carryover ưu tiên giữ `task_id` + cap + slot giờ đều trong window + `reconcile_queue`), `due_slots` (chỉ `pending`, late-boot không burst), `record_submit_unknown` (UNKNOWN giữ slot + append reconcile), `consecutive_unknowns/should_auto_pause` (ngưỡng 2), `boot_action` (rebuild/respect), `select_due_intents` (PAUSED outrank), `mark_slot_verified`. TZ hard-code `+07` fallback (`_tz` trả +7 cho mọi name lạ). Không cron math, không occurrence ledger — phần giao nhau kỹ thuật với 2 files DF nằm ở: next-fire computation (DF có, Miro thiếu) và finalize/first-terminal + unmet-streak auto-pause (DF có, Miro có bản đơn giản hơn bằng `should_auto_pause` trên UNKNOWN).

## 4. Nguồn đã đọc (file + dòng, commit 5f513a64)

- `backend/packages/harness/deerflow/scheduler/schedules.py:1-160` (toàn bộ).
- `backend/packages/harness/deerflow/persistence/scheduled_task_runs/finalization.py:1-286` (toàn bộ).
- `…/scheduled_task_runs/projection.py:1-70`, `…/scheduled_task_runs/model.py:1-57`, `scheduler/__init__.py`, `stop_rule.py`, `runtime.py`, `host_notes.py`, `utils/time.py:1-20+58`, `scheduled_tasks/model.py:65-105`, `scheduled_tasks/sql.py:1-30`, `app/scheduler/service.py:1-60` (wiring/observers), `app/scheduler/` listing + poll-loop grep.
- `backend/tests/test_scheduled_task_schedules.py:1-120`, đếm 45 `test_*schedul*`, grep `finalize_occurrence|finish_task_at_end_condition|lifecycle_reason|lifecycle_anchor` trong tests.
- `repos/_research/deer-flow/18-SUBAGENT-WORKSTREAMS/WS10-scheduler-mcp-tasks.md` (§1–§5), `WS24-runtime-round2.md` (config→loader→engine chain, SMOKE-02), crossmap `20-MIRO-CROSSMAP/MIRO-DEERFLOW-CROSSMAP.md` (dòng 7, 23, 36–40).
- `C:\Miro\apps\backend\src\miro\scheduling\schedule.py:1-173`.
