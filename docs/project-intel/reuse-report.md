# Workstream D — Project Intelligence: Reuse & Implementation Report

## Dubtool đã có gì → reuse/adapt/new

| Dubtool asset | Vai trò | Quyết định | Miro tương ứng |
|---|---|---|---|
| `shared/desktop_dispatch.py` (DispatchLock + epoch) | lock liên tiến trình + epoch gate | REUSE semantics, port sang `miro/coord/store.py` | `apps/backend/src/miro/coord/store.py` |
| `shared/desktop_gate.py` | epoch check | REUSE semantics | `coord/store.mutate` re-read epoch trong lock |
| `shared/execution_policy.atomic_save` (uuid tmp+fsync+replace+retry) | ghi nguyên tử | REUSE nguyên văn | `_atomic_save` trong `coord/store.py` |
| `shared/json_io` (chịu BOM) | đọc JSON | REUSE pattern | `_load` utf-8-sig |
| `history/index.md` + HANDOFF + CURRENT_STATE | bootstrap đọc trước | ADAPT: Markdown → JSONL index + API | `coord/history-index.jsonl` + `GET /history` |
| `core/posting_schedule.py` | day-plan callers | ADAPT: thêm lock + defer bền | `scheduling/lock.py` + `defer.py` |
| Task lifecycle (PROPOSED…ACCEPTED) | states | REUSE nguyên văn 11 states | `coord/record.py STATES` |
| Permission RAM-only (G16) | approval | FIX: persist SQLite | `permissions/store.py db_path` |

## Storage model & Source of Truth

- SSoT = `C:\Miro\var\coord` (ngoài mọi repo/worktree; `MIRO_COORD_DIR` override khi test).
- `coord/tasks/<id>.json` 1 file/task, claim O_EXCL; `coord/locks/coord.lock` dispatch lock;
  `coord/blockers/` records; `coord/history-index.jsonl` append-only.
- History = projection READ-ONLY (không table mới v1): TaskStore.events + coord index.
- Schedule fix tại chỗ: `save_plan` bọc lock; `defer.py` JSONL append-only + tombstone consume.
- Không TaskService/registry/orchestrator thứ hai. Không Memory Engine, MCP, RAG mới.

## Known limitations

- Cross-worktree visibility = cùng đọc `C:\Miro\var\coord`; agent ở máy khác cần share path.
- History API cần BE chạy + `_task_store` wiring đã có trong `main.py`.
- UAT cần agent thật (UAT-01/10/11/14) ghi NOT_RUN/BLOCKED trung thực — xem verify entry.
