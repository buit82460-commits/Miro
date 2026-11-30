# Workstream D — UAT Results (honest verdicts)

Harness: `apps/backend/tests/test_ws_d_coord_history.py` (7 passed, isolated tmp
`MIRO_COORD_DIR`/`MIRO_BE_DB_DIR`) + regression 22 passed
(`test_schedule_caller/p1/wiring`, `test_tasks`). Backfill idempotent 17→0.

| UAT | Verdict | Evidence |
|---|---|---|
| UAT-01 Cold start | NOT_RUN | Không khởi tạo được agent mới thực tế trong task này |
| UAT-02 Doc traversal | PASS | Mọi link REQUIRED/CONDITIONAL đã kiểm chứng tồn tại (`history-index.jsonl` True, `verify-foundation.md` True, `PLATFORM_RUNBOOK.md` True); `coord/tasks/` tạo on-demand khi claim |
| UAT-03 Historical recovery | PASS | 17 events P0–P5 query được từ `C:\Miro\var\coord\history-index.jsonl`; decisions grep `"kind": "decision"` ra 4 records |
| UAT-04 Cross-day | PASS (mechanism) | `defer.pending/consume` + coord ngoài repo → task tồn tại qua ngày mới; test `test_defer_queue` PASS |
| UAT-05 Concurrent claim | PASS | `test_claim_and_duplicate`: claim thứ 2 → `UNRECONCILED_ATTEMPT` (O_EXCL), không ghi đè |
| UAT-06 Concurrent writes | PASS | `DispatchLock` + re-read epoch + `_atomic_save` (uuid tmp+fsync+replace+retry); `test_transfer_and_takeover_rules` PASS |
| UAT-07 Cross-worktree | PASS | Backfill chạy từ worktree `ws-d-intel`, ghi vào SSoT `C:\Miro\var\coord` — worktree khác đọc chung không cần merge |
| UAT-08 Crash recovery | PARTIAL | `report_blocker` + reconcile-readonly path có; chưa sim crash live |
| UAT-09 Decision preservation | PASS | 4 decisions CURRENT + supersession rule trong AGENTS.md (giữ record cũ, link mới) |
| UAT-10 Miro-first | NOT_RUN | Chưa giao operation task thật nào trong task này |
| UAT-11 Composition | NOT_RUN | Chưa có task unseen-runbook để kiểm chứng |
| UAT-12 Policy boundary | PASS | `takeover(pid_dead=False)` → `OWNERSHIP_UNKNOWN` denied; taxonomy MISSING/…/BLOCKED_BY_POLICY trong AGENTS.md, không bypass |
| UAT-13 Acceptance awareness | PARTIAL | 11 states + TERMINAL phân biệt IMPLEMENTED/ACCEPTED; chưa có live review để đối chiếu |
| UAT-14 Subagent continuity | PARTIAL | 6 team phiên trước chạy read-only có discipline; checkpoint API có; chưa test subagent live trên code mới |

## Regression

- Backfill idempotency: PASS (17 appended → rerun 0).
- Doc links: PASS (3/3 True + on-demand dir).
- Existing governance: PASS (REA-MẮT/MEDIA, 1-adapter, dry-run, ba-ben giữ nguyên trong AGENTS.md).
- No duplicate registry: PASS (không TaskService/registry/orchestrator thứ hai).
- BE/FE scope: PASS (chỉ chạm `scheduling/store.save_plan` lock + `permissions/store` persist + `main.py` wiring; 22 tests xanh).
- Knowledge writeback: PASS (reuse-report + backfill-report cùng commit).
