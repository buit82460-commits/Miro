# WS33 — Runtime Closeout (Track B, DEERFLOW FINAL RESEARCH CLOSEOUT)

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (khớp WS24–WS32)
- Venv độc lập: `C:\Miro\repos\_research\deer-flow\_env\venv-df` — Python 3.12.6, pytest 9.2.0
- Phạm vi: KHÔNG sửa code DeerFlow/Miro, KHÔNG chạm env Miro, không credential thật/paid, không network ngoài cho test run.
  `agent-sandbox` (public SDK) thử `pip install` nhưng network timeout → ghi BLOCKED, không cài.
- Ngày verify: 2026-11-30 (UTC). Venv `site-packages/deerflow` đã đối chiếu byte-for-byte với `backend/packages/harness/deerflow`
  (`executor.py`, `goal.py` — Compare-Object không diff) → **không version drift**; failures dưới đây là thật, không phải sai venv.
- Logs: `C:\Miro\repos\_research\deer-flow\14-RUNTIME-EVIDENCE\logs\WS33-*` (15 files, full pytest stdout, không phải excerpt).
- Frontend `node_modules` tồn tại (từ WS32). `npx tsc --noEmit` và `npx rstest run tests/unit` chạy được offline.

## 1. Kết quả suites (toàn bộ là lần chạy mới trong round này, trừ khi ghi rõ tái sử dụng)

| Test ID | Domain Track B | Lệnh (working dir `C:\Miro\repos\deer-flow`) | N | Exit | Verdict | Log |
|---|---|---|---|---|---|---|
| WS33-T01 | Agent Runtime: cancellation / subagent runtime / checkpoint persistence-state-cache / stream bridge | `pytest backend/tests/test_runtime_cancellation.py test_subagent_runtime.py test_subagent_checkpoint_persistence.py test_checkpoint_state.py test_checkpoint_cache.py test_stream_bridge.py -m "not live and not integration"` | 318 passed, 31 deselected | 0 | **PASS** | `WS33-T01-agent-runtime.log` |
| WS33-T02 | Memory/Context: manager iface+pluggable, eviction, scope gate, storage(+markdown), retrieval adapter, compaction, summarization, interruption | `pytest test_memory_manager_interface.py test_memory_manager_pluggable.py test_memory_eviction.py test_memory_scope_gate.py test_memory_storage.py test_memory_storage_markdown.py test_memory_retrieval_adapter.py test_context_compaction.py test_compact_interrupted_thread.py test_summarization_middleware.py -m ...` | 423 passed, 2 skipped | 0 | **PASS** | `WS33-T02-memory-context.log` |
| WS33-T03 | Scheduler/engine: schedules, dispatch race, service, repository, recovery fencing, poll isolation, completion consistency | 8 files `test_scheduled_task_*.py` + `test_scheduler_*.py` | 198 passed, 40 skipped | 0 | **PASS** | `WS33-T03-scheduler.log` |
| WS33-T04 | Sandbox (attempt 1: gồm aio-remote) | 6 files gồm `test_aio_sandbox_local_backend.py` + `test_sandbox_orphan_reconciliation.py` | 0 run | 2 | **BLOCKED-collection** (`No module named 'agent_sandbox'`, import-time tại `deerflow/community/aio_sandbox/aio_sandbox.py:13`) | `WS33-T04-sandbox.log` |
| WS33-T04b | Sandbox local (rerun, loại 2 files remote) | `test_local_sandbox_command_timeout.py test_local_sandbox_skill_search.py test_sandbox_tools_security.py test_sandbox_provider_lifecycle.py` | 413 passed, 11 skipped | 0 | **PASS** | `WS33-T04b-sandbox-local.log` |
| WS33-T05 | Browser: ci-runner + router + screenshot-no-overwrite | 3 files | 44 passed, 5 skipped | 0 | **PASS** | `WS33-T05-browser.log` |
| WS33-T06 | Frontend typecheck | `npx tsc --noEmit` (trong `frontend/`) | — | 0 | **PASS** | `WS33-T06-frontend-typecheck.log` (914 bytes, không error) |
| WS33-T07 | Frontend unit full (rstest) | `npx rstest run tests/unit` | **4050 cases, 0 failures** ("No test failures reported", Skipped: None) | 0 | **PASS (full, không còn là sample)** | `WS33-T07-frontend-unit-full.log` |
| WS33-T08 | Agent Runtime: lead assembly + subagent executor (order experiment) | `pytest test_agent_assembly_descriptor.py test_subagent_executor.py` | 317 passed, 4 skipped | 0 | **PASS** | `WS33-T08-executor-order.log` |
| WS33-T09 | Goal runtime đơn lẻ (root-cause) | `pytest test_goal_runtime.py` | 2 failed, 68 passed | 1 | **FAIL (product-contract, cần code-owner)** | `WS33-T09-goal-alone.log` |
| WS33-T10 | Skills full (root, tái xác minh WS32) | `pytest tests/skills` | 807 passed, 4 failed, 17 skipped | 1 | **FAIL env-only (khớp 100% WS32-T01b)** | `WS33-T10-skills-full.log` |
| WS33-T11 | Delegation/HITL: ledger, batch service+router, approval, HITL API, worker delivery | 6 files | 285 passed, **1 failed** | 1 | **PARTIAL PASS — 1 failure là test-fragility** | `WS33-T11-delegation-hitl.log` |
| WS33-T12 | Memory injection/isolation: retrieval index local, relevance retrieval, project/client injection, PII, per-user isolation | 7 files | 166 passed | 0 | **PASS** | `WS33-T12-memory-inject.log` |
| WS33-T13 | Tools/Redis: mcp routing, plugin tools, dedup, scheduled-postgres, 2 redis suites | 6 files | 188 passed, 21 skipped, 8 deselected | 0 | **PASS** | `WS33-T13-tool-redis.log` |
| WS33-T14 | Goal/journal/channels: inbound idempotency, multi-pod dedupe, goal contract, journal, declared-tools, finalization | 6 files | 252 passed, 5 skipped | 0 | **PASS** | `WS33-T14-goal-journal.log` |
| WS33-T15 | Model invocation/planning: model response, lead prompt, tool search, task-tool core | 4 files | 173 passed | 0 | **PASS** | `WS33-T15-model-planning-tools.log` |

Tổng cộng round này (không double-count WS33-T04 blocked): **~3330 backend assertions PASS + 4050 frontend cases PASS**.

Tái sử dụng có ghi nhận (không chạy lại): WS32-T02 sample (đã thay bằng T07 full), WS25-T18/T19 agent-runs (không rerun vì scope đã phủ bởi T01/T08/T11/T14).

## 2. Failures — phân loại chính xác từng cái

### 2.1 F-PROD-01 — `test_goal_runtime.py::test_write_thread_goal_keeps_goal_outcome_only_on_the_clearing_write[full|delta]` (2 failed, WS33-T09)
- **Loại: PRODUCT-CONTRACT (code-side, cần code-owner quyết định — không phải flaky/env).**
- Signature: `assert "goal" not in after_clear` fail tại `test_goal_runtime.py:771`; `after_clear` vẫn chứa `goal` cũ.
- Root-cause (trace code, không sửa): `write_thread_goal(checkpointer, tid, None, outcome=record)` (goal.py:863–935) sau khi
  `aput` checkpoint mới, `CheckpointStateAccessor.materialized()` (`aget`) đọc lại vẫn thấy `goal` cũ.
  Cơ chế đáng ngờ: `new_versions` chỉ bump cho channels trong `writes` (`{"goal": None, "goal_outcome": record}`), và
  `channel_values.pop("goal")` khi `value is None` (goal.py:904–908) — nhưng `InMemorySaver`/`CheckpointStateAccessor`
  materialization có thể replay từ ancestry/pending-writes cũ nên `goal` vẫn hiện. Impl và test mâu thuẫn về
  "clearing write có xóa `goal` khỏi materialized view không".
- Đề xuất code-owner: (a) quyết định contract đúng (clear có xóa `goal` khỏi materialized không), rồi (b) sửa impl
  hoặc sửa test cho khớp; (c) kiểm tra cả `full` và `delta` mode (cả hai fail giống nhau).

### 2.2 F-TEST-01 — `test_subagent_batches_router.py::test_gateway_mounts_subagent_batch_routes` (1 failed, WS33-T11)
- **Loại: TEST-FRAGILITY (không phải product bug).**
- Signature: `paths = {route.path for route in create_app().routes}` → `AttributeError: '_IncludedRouter' object has no attribute 'path'`
  tại `test_subagent_batches_router.py:72`.
- Test giả định mọi phần tử `app.routes` đều có `.path` (Starlette route phẳng), nhưng Gateway hiện mount qua
  `_IncludedRouter` wrapper (không có `.path`). Logic delegation/batch không liên quan — 285 tests còn lại trong batch PASS.
- Đề xuất: sửa test duyệt `route.routes` đệ quy hoặc dùng `route.path` với `getattr` fallback.

### 2.3 F-TEST-02 — 12 `test_subagent_executor.py::TestAgentConstruction` failures khi chạy kèm batch T-đầu (không tái hiện ở T08)
- **Loại: TEST-ISOLATION (fixture mock-isolation order-dependent, không phải product bug).**
- Signature: `from deerflow.agents.lead_agent.agent import _insert_hitl_approval_middleware` →
  `ModuleNotFoundError: No module named 'deerflow.agents.lead_agent'; 'deerflow.agents' is not a package`
  tại `executor.py:1321` (lazy import trong `SubagentExecutor._create_agent`).
- Root-cause: fixture `_setup_executor_classes` thay `sys.modules["deerflow.agents"]` bằng `MagicMock` (dòng 192–193),
  và chỉ preload một số leaf modules (dòng 170–184) — **không** preload `deerflow.agents.lead_agent.agent`.
  Khi batch chạy trước đó đã import `deerflow.subagents.executor` thật qua conftest-mock path khác, lazy import bên trong
  executor chạm vào `sys.modules["deerflow.agents"]` đang là MagicMock → fail. Khi chạy kèm
  `test_agent_assembly_descriptor.py` (T08), module thật đã load trước nên PASS (317 passed).
- Đề xuất: preload `deerflow.agents.lead_agent.agent` trong fixture (dòng 176–184) hoặc `del sys.modules["deerflow.agents"]`
  trước lazy import. Không sửa (ngoài phạm vi verifier).

### 2.4 F-ENV-01 — 4 `tests/skills/test_skill_packager_cli.py` symlink failures (WS33-T10, khớp 100% WS27/WS32)
- **Loại: OS/CONFIG (UNSOLVABLE-ON-WINDOWS trên máy này).** `WinError 1314` tại `pathlib.symlink_to`.
- Xác minh lại trong round này: probe `os.symlink` trong `%TEMP%` vẫn `WinError 1314`; `whoami /priv` không thấy
  `SeCreateSymbolicLinkPrivilege`; registry `AllowDevelopmentWithoutDevLicense` không tồn tại (= Developer Mode OFF).
  WSL khả dụng (`wsl --list` → `Ubuntu (Default)`), nhưng task cấm đổi host security settings nên KHÔNG dùng WSL
  để chạy lại suite (ghi BLOCKED với exact reason, đúng quy tắc).
- KHÔNG dùng `support.symlinks.symlink_or_skip` — 4 tests này không dùng helper đó (lý do chúng fail thay vì skip).

### 2.5 F-ENV-02 — 2 sandbox files collection-blocked (WS33-T04)
- **Loại: DEPENDENCY (optional remote SDK).** `agent_sandbox` không có trong venv; `pip install agent-sandbox`
  timeout (network hạn chế trong môi trường này). Import-time tại `deerflow/community/aio_sandbox/aio_sandbox.py:13`.
- Không phải product bug — local-sandbox slice (T04b) PASS 413. Cần network 1 lần hoặc chạy trên máy có SDK.

### 2.6 Không còn mở từ WS32
- Redis suites: đã PASS trong T13 (khớp WS32-T03/T06). Frontend sample-only: đã đóng bằng T07 full (4050 cases).
- WS25-T19 2 followup artifact failures: thuộc code-owner, ngoài phạm vi verifier (giữ nguyên như WS26/WS27/WS32).

## 3. Cập nhật capabilities.jsonl (chỉ với log PASS thật WS33)

Từ 15 → **18 `TEST_VERIFIED`** (partial, ghi rõ phạm vi trong `runtime_requirements`):

| Capability | Thay đổi | Căn cứ log PASS thật |
|---|---|---|
| DF-CAP-0006 Durable batch delegation | `STATIC_TRACED` → `TEST_VERIFIED` (partial) | WS33-T11 285 passed (1 failure là F-TEST-01, không thuộc delegation logic) |
| DF-CAP-0010 Memory + compaction + goal | `STATIC_TRACED` → `TEST_VERIFIED` (partial: manager/eviction/scope/storage/retrieval/compaction/PII/isolation/injection) | WS33-T02 423 passed + WS33-T12 166 passed |
| DF-CAP-0011 Knowledge retrieval contract | `STATIC_TRACED` → `TEST_VERIFIED` (partial: retrieval slice — relevance + local index + injection) | WS33-T12 166 passed |
| DF-CAP-0009 / 0012 / 0017 / 0020 / 0106 / 0043 | Giữ `TEST_VERIFIED`, append evidence WS33 | T01/T03/T13/T14 (xem matrix) |

Không nâng: DF-CAP-0022 (skills full còn 4 failed env-only — giữ chuẩn "full-suite PASS mới nâng", như WS32);
goal-evaluator contract (F-PROD-01 mở); sandbox remote (F-ENV-02); live/paid paths.

## 4. BLOCKED còn lại + điều kiện tiếp tục (không cái nào cần sửa code ngay)

1. **Symlink 4 tests — UNSOLVABLE-ON-WINDOWS**: cần Developer Mode hoặc elevated process hoặc Linux CI. WSL Ubuntu tồn tại
   nhưng chưa dùng (ngoài phạm vi ủy quyền hiện tại). Permanent-env-limitation cho máy này.
2. **Sandbox remote (`agent_sandbox`)**: cần network 1 lần (`pip install agent-sandbox`) hoặc máy có SDK.
3. **F-PROD-01 (goal clearing-write)**: cần code-owner quyết định contract.
4. **F-TEST-01/F-TEST-02**: test-side fixes, thuộc code-owner/test-owner.
5. **Live paths** (paid providers, Redis live URL, Postgres): ngoài phạm vi offline verifier theo thiết kế.
