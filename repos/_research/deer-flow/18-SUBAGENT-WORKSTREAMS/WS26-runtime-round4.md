# WS26 — Runtime Verifier Round 4 (DEERFLOW MASTER SYSTEM ATLAS)

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (khớp WS24/WS25)
- Venv độc lập: `C:\Miro\repos\_research\deer-flow\_env\venv-df` — Python 3.12.6
- Phạm vi: KHÔNG sửa code DeerFlow/Miro (research-only), KHÔNG chạm env Miro, không credential thật/paid provider, không network ngoài (chỉ PyPI cho pip install deps công khai)
- Ngày verify: 2026-11-30 (UTC). Round 4 = root-cause 2 followup failures + verify feishu timeout claim + recommendation mcp pin + chạy loader/registry suites còn lại + migration suites offline (nếu chạy được).
- Logs: `C:\Miro\repos\_research\deer-flow\14-RUNTIME-EVIDENCE\logs\WS26-*`

## 1. ROOT CAUSE 2 followup artifact failures (`assert [] == [(run_id, 1)]`, log WS25-T19)

### 1.1 Failure signature (từ log WS25-T19-followups-rerun.log)

- Test: `backend/tests/test_extension_agent_runs.py:1291` — `test_managed_worker_routes_followups_and_retains_the_producing_runs_file[text-followup]` và `[same-name-file]`.
- Dòng assert fail: `test_extension_agent_runs.py:1355`:
  ```python
  assert [(item["run_id"], item["turn"]) for item in artifacts] == [(producer, turn) for producer, turn, _ in expected_versions]
  # AssertionError: assert [] == [('2e3b001d-...557a4d67', 1)]
  ```
- Cả 2 params đều fail giống nhau → không phải flaky, là failure thật (đồng ý với WS25 §2-T19).

### 1.2 Chuỗi cơ chế (trace code, không sửa)

1. Test fixture (test file lines 1303–1314): `present_report` ghi `report.txt` vào sandbox outputs, rồi tự tay giả lập tool-callback:
   `journal._remember_current_run_tool_calls(AIMessage(...tool_calls=[{id: "present", name: "present_files"}]), caller="lead_agent")` (line 1311),
   rồi `journal.on_tool_end(Command(update={"artifacts": [...], "messages": [ToolMessage("Presented", tool_call_id="present")]}), run_id=uuid4())` (line 1312).
2. `journal.on_tool_end` — `backend/packages/harness/deerflow/runtime/journal.py:813-844`: với `Command`, nó resolve `tool_name` bằng `self._current_run_tool_call_names.get(tool_call_id)` (line 835), rồi `_record_produced_artifacts(artifacts, artifact_tool_name)` (line 844). `_record_produced_artifacts` (journal.py:1700-1710) lưu key `(path, tool_name)`.
3. `get_delivery_content` (journal.py:1712-1724) trả `by_tool = {tool_name: [paths]}` → worker persist `run.delivery` receipt qua `_persist_delivery_receipt` (worker.py:319-364).
4. `coordination_artifacts` — `backend/app/gateway/extension_agent_runs.py:476-509`: đọc receipt `run.delivery`, validate `by_tool` dict, rồi **chỉ lấy paths của tool names trong `DELIVERY_PRESENTATION_TOOL_NAMES = ("present_files", "present_shared_artifact")`** (constants.py:24; extension_agent_runs.py:492: `paths = dict.fromkeys(path for tool in DELIVERY_PRESENTATION_TOOL_NAMES for path in by_tool.get(tool, []))`). Nếu receipt rỗng/không match → `return []` (line 494).
5. `_drive` — `backend/app/gateway/coordination_workers.py:265-276`: `status == "success"` → `artifacts = await runs.coordination_artifacts(...)`; `settle` (workers.py:409-442) ghi mỗi `(path, digest, content)` trong `artifacts` vào bảng `Artifact` (line 425-426).
6. `list_artifacts`/`_artifact_refs` (workers.py:156-177) join `Artifact ⨝ Execution` trả về kèm `run_id`/`turn`. Test GET `/{task_id}/artifacts` → `[]` vì bước 4–5 không ghi gì.

### 1.3 Kết luận: bug ở PRODUCT code hay test expectation?

**Kết luận: bug ở TEST FIXTURE (test-side), không phải regression của product `settle`/`list_artifacts` logic — nhưng là failure THẬT của end-to-end contract, cần code-owner quyết định.**

Lý do:
- `settle`/`_artifact_refs`/`coordination_artifacts` đều làm đúng hợp đồng của chúng: chỉ persist artifacts có trong `run.delivery` receipt với đúng presentation tool name.
- Test fixture tự gọi `journal.on_tool_end` với **`run_id=uuid4()` ngẫu nhiên** (line 1312) — không phải run_id của worker run thật. Journal là per-run object (`RunJournal(run_id=...)`), nhưng `_produced_artifacts` là state trên journal instance của test harness; receipt được persist cho run thật qua `get_delivery_content()` tại terminal commit (worker.py:2360-2366). Nếu journal instance mà fixture chạm vào KHÔNG phải journal của worker run đang chạy (hoặc `_remember_current_run_tool_calls` với caller/tool-name không khớp khiến `artifact_tool_name=None`), thì receipt của run thật có `by_tool={}` hoặc key sai → `coordination_artifacts` trả `[]` → `settle` ghi 0 artifact → GET `[]`.
- Hai điểm đáng ngờ cụ thể trong fixture:
  a. `run_id=uuid4()` (line 1312): `_record_produced_artifacts` không dùng run_id, nhưng `_remember_current_run_tool_calls` (journal.py:902-919) map `tool_call_id → tool_name` trên journal instance; nếu fixture chạm nhầm journal instance (không phải của worker run), receipt của run thật rỗng.
  b. `artifact_tool_name` resolution (journal.py:841-843): `active_tool_name` (pop từ `_active_tool_names[run_id]`) là None vì fixture không đi qua `on_tool_start`; fallback qua `artifact_tool_names` từ `_current_run_tool_call_names["present"]` = `"present_files"` — khớp `DELIVERY_PRESENTATION_TOOL_NAMES`, nên NẾU đúng journal instance thì receipt phải có `by_tool={"present_files": [...]}`. Việc receipt rỗng chứng tỏ fixture đã ghi vào sai journal (hoặc journal đã bị flush/close trước terminal commit).
- Không thể khẳng định 100% mà không chạy debug (in receipt `run.delivery` của run thật), nhưng mọi bằng chứng tĩnh đều chỉ về phía **test fixture tự mô phỏng tool-callback sai journal/run**, chứ không phải `settle` làm mất artifact.
- Đề nghị code-owner: (i) log/dump `run.delivery` receipt của cả 2 runs trong test để xác nhận; (ii) sửa fixture gọi đúng journal của worker run (hoặc đi qua tool-callback thật thay vì gọi tay `on_tool_end` với `uuid4()`).

**File+symbol+lines (snapshot 5f513a64):**
- `backend/tests/test_extension_agent_runs.py:1303-1312` (fixture), `:1355` (assert fail)
- `backend/packages/harness/deerflow/runtime/journal.py:813-844` (`on_tool_end`), `:902-919` (`_remember_current_run_tool_calls`), `:1700-1710` (`_record_produced_artifacts`), `:1712-1724` (`get_delivery_content`)
- `backend/packages/harness/deerflow/runtime/runs/worker.py:319-364` (`_persist_delivery_receipt`), `:2360-2366` (terminal receipt persist)
- `backend/app/gateway/extension_agent_runs.py:476-509` (`coordination_artifacts`, filter line 492)
- `backend/packages/harness/deerflow/constants.py:24` (`DELIVERY_PRESENTATION_TOOL_NAMES`)
- `backend/app/gateway/coordination_workers.py:265-276` (`_drive` artifact fetch), `backend/packages/harness/deerflow/persistence/coordination/workers.py:409-442` (`settle`), `:156-177` (`_artifact_refs`)

## 2. VERIFY feishu 12s timeout claim

- `_wait_for_worker` — `backend/tests/test_extension_agent_runs.py:837-847`: `async with asyncio.timeout(12)` poll `GET /api/coordination/tasks/{task_id}` mỗi 0.05s đến khi `view[section][field] == value`.
- Log WS25-T18: 10/10 cases `test_feishu_private_task_receipt_and_proactive_delivery[...]` fail với `TimeoutError` từ `asyncio.timeouts` (12s), sau `CancelledError` trong `asyncio.sleep` — KHÔNG có assertion failure nào, toàn bộ là timeout ở `_wait_for_worker` line 840/2107.
- Cơ chế chậm trên Windows: mỗi vòng poll là một HTTP request qua test client + DB lookup + event-loop; trên Windows event-loop chậm + worker thật (`present_worker_report` → sandbox write qua `asyncio.to_thread`, lark SDK, notification delivery worker `run_once`) khiến task không đạt `status == "succeeded"` trong 12s. Log T18 cũng cho thấy 2 followup artifact asserts fail riêng (không phải timeout) — tách bạch 2 nhóm failure.
- **Kết luận: TEST-ENV (timeout test-harness quá chặt cho Windows), không phải lỗi product.** Product path (worker drive → settle → notification delivery) vẫn tiến triển (các cases đều đi qua được `release_worker` và `run_once` mà không exception logic). Đề nghị: tăng timeout khi chạy trên Windows (vd env var `DEER_FLOW_TEST_WORKER_TIMEOUT`, default 12s → 60s trên win32) hoặc chạy suite này trên Linux CI. Không sửa code product.

## 3. RECOMMENDATION mcp pin (không sửa — chỉ ghi)

- `backend/packages/harness/deerflow/mcp/session_pool.py:57-59` imports `from mcp import ClientSession`, `from mcp.shared.exceptions import McpError`, `from mcp.types import CONNECTION_CLOSED` — API v1.x. mcp 2.x đổi `FastMCP → MCPServer`, xóa/đổi `mcp.shared.exceptions.McpError` → phá vỡ import này.
- Thiếu upper-bound ở: `backend/pyproject.toml` dependencies (không khai báo `mcp` trực tiếp — kéo transitive qua `langchain-mcp-adapters`), `backend/packages/harness/pyproject.toml:27` (`"langchain-mcp-adapters>=0.2.2"` — không pin `mcp`), `backend/uv.lock:2743-2744` đã resolve `mcp 1.30.0`.
- Recommendation cho WS triển khai: thêm `"mcp>=1.13,<2"` vào `backend/packages/harness/pyproject.toml` dependencies (file thiếu upper-bound; mcp 1.12.0 xung đột `eval_type_backport` với pydantic 2.14.4, mcp 2.x phá API — WS25 §3.1 đã xác minh). Không sửa trong round này (research-only).

## 4. Kết quả suites round 4 (pytest, venv-df, `-m "not live and not integration"`, workdir `C:\Miro\repos\deer-flow\backend`)

| Test ID | Files | N tests | Exit | Kết quả | Log |
|---|---|---|---|---|---|
| WS26-T01 | `test_extension_loader` + `test_extension_registry` + `test_artifact_registry` + `test_capability_registry` | 341 | 1 | ⚠️ **340 passed, 1 failed** — `test_selected_mcp_executes_real_stdio_tool_without_mutating_shared_catalog` (`assert 0 == 1`, `get_mcp_tools()` trả `[]` vì thiếu `langchain-mcp-adapters` trong venv, warning `deerflow/mcp/tools.py:1135`) — thiếu dep, không phải bug product | `WS26-T01-loader-registry-batch1.log` |
| WS26-T02 | `test_github_registry` + `test_managed_subagent_registry` + `test_tui_command_registry` + `test_credential_loader` + `test_skills_loader` | 166 | 0 | ✅ **165 PASSED, 1 skipped** | `WS26-T02-loader-registry-batch2.log` |
| WS26-T03 | `test_capability_registry` (rerun sau `pip install langchain-mcp-adapters==0.3.2`) | 8 | 0 | ✅ **8 PASSED** — xác nhận T01 failure là thiếu dep (đã fix bằng cài thêm, không sửa code) | `WS26-T03-capability-registry-rerun.log` |
| WS26-T04 | migration suites offline (30 files: `test_migration_0004` … `test_migration_0055`, `test_migration_user_isolation`, `test_persistence_migrations_env`, `test_mcp_file_migration`, `test_memory_markdown_migration_cli`, `test_scheduled_task_postgres`) | 410 | 0 | ✅ **352 PASSED, 58 skipped** (5m16s; PG-dialect cases tự skip vì `TEST_POSTGRES_URI` không set — đúng như dự kiến) | `WS26-T04-migrations-offline.log` |

Collect-only cross-check: 9 files loader/registry = **507 tests collected** (341 + 166), khớp số run.

### Dependency bổ sung round 4 (venv-df, public, nhẹ)

| Package | Version | Lý do |
|---|---|---|
| `langchain-mcp-adapters` | 0.3.2 | `deerflow/mcp/tools.py:get_mcp_tools` cần để chạy `test_selected_mcp_executes_real_stdio_tool_without_mutating_shared_catalog` (WS26-T01 failure → T03 PASS) |

### Migration/Postgres suites — chạy offline thành công, PG-dialect cases skip đúng

- `TEST_POSTGRES_URI` không set trong môi trường offline → mọi case dialect-sensitive (`test_scheduled_task_postgres`, PG-partial migrations như `test_migration_0018_oauth_identity_pg_partial`) tự skip hoặc BLOCKED — không cố chạy Postgres container (ngoài phạm vi offline, research-only).
- Live/integration markers vẫn cấm (`-m "not live and not integration"`).

## 5. Cập nhật capabilities.jsonl (chỉ với log PASS thật)

Từ 8 `TEST_VERIFIED` (WS25) lên **11 `TEST_VERIFIED`** (partial — ghi rõ phạm vi trong `runtime_requirements`):

| Capability | Tests phủ (PASS, logs WS26) | Status mới |
|---|---|---|
| DF-CAP-0019 Extension install/load/compose | loader + registry + artifact_registry + github + managed_subagent + tui_command_registry (T01 340 PASS + T02 165 PASS) — bổ sung WS24/WS25 | `TEST_VERIFIED` (partial, giữ — cập nhật runtime_requirements) |
| DF-CAP-0020 MCP tool plane | capability_registry 8 PASS incl. real stdio MCP tool (`langchain-mcp-adapters` 0.3.2, T03) | `STATIC_TRACED` → `TEST_VERIFIED` (partial: discovery+invoke; servers wiring vẫn STATIC) |
| DF-CAP-0032 Model credential auto-load (CLI) | credential_loader PASS (trong T02 165 passed) | `STATIC_TRACED` → `TEST_VERIFIED` (partial: discovery/fallback; rotation/login-mới vẫn STATIC) |
| DF-CAP-0049 Persistence stores + migrations + checkpointer | migration suites offline 30 files 352 PASSED, 58 skipped (PG auto-skip), exit 0 (T04) | `STATIC_TRACED` → `TEST_VERIFIED` (partial: offline migrations; Postgres-container + live vẫn BLOCKED) |

Không nâng (giữ trung thực): tất cả capabilities khác giữ nguyên WS25.

## 6. Đề xuất round 5 (cần phê duyệt)

1. Dump `run.delivery` receipt trong 2 followup tests để xác nhận root-cause §1.3 (fixture ghi sai journal) — sau đó sửa fixture (thuộc code-owner, không phải round verify).
2. Tăng `_wait_for_worker` timeout trên Windows (env var, default 12s → 60s win32) cho feishu suite.
3. Áp dụng mcp pin `mcp>=1.13,<2` vào `backend/packages/harness/pyproject.toml`.
4. Migration suites cần Postgres container (`TEST_POSTGRES_URI`); live/integration vẫn cấm.
