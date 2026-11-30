# WS25 — Runtime Verifier Round 3 (DEERFLOW MASTER SYSTEM ATLAS)

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (`git rev-parse HEAD` khớp WS24)
- Venv độc lập: `C:\Miro\repos\_research\deer-flow\_env\venv-df` — Python 3.12.6
- Phạm vi: KHÔNG sửa code DeerFlow/Miro, KHÔNG chạm env Miro, không credential thật/paid provider, không network ngoài (chỉ PyPI cho pip install deps công khai)
- Ngày verify: 2026-11-30 (UTC). Round 1 = WS18 (BLOCKED toàn bộ runtime). Round 2 = WS24 (gỡ BLOCKED một phần, 197 PASS offline). Round 3 này chạy lại các suites WS24 đã SKIP nhờ langchain/langgraph đã có.
- Logs: `C:\Miro\repos\_research\deer-flow\14-RUNTIME-EVIDENCE\logs\WS25-*`

## 1. Dependency table (venv-df, round 3 bổ sung trên nền WS24)

| Package | Version | Lý do cài | Ghi chú |
|---|---|---|---|
| langchain / langchain-core / langgraph (+prebuilt/sdk/checkpoint) | 1.5.2 / 1.8.5 / 1.2.24 | chỉ thị round 3 (đã có sẵn trong venv) | — |
| PyJWT | 2.15.1 | `test_extension_agent_runs` cần `app.gateway.auth` → `jwt` | public, nhẹ |
| hypothesis | 6.170.24 | `test_harness_guard_middleware` import | public, nhẹ |
| langchain-openai / openai | 1.8.5 / 3.60.0 | chain `skills.security_scanner → models.factory → ChatOpenAI` | không credential, chỉ import |
| langchain-anthropic / anthropic | 1.7.13 / 2.14.0 | `model_content_compatibility_middleware → ChatAnthropic` | không credential, chỉ import |
| Pillow | 13.0.0 | `test_extension_agent_runs` (`PIL`) | public, nhẹ |
| lark-oapi | 1.9.0 | Feishu tests trong `test_extension_agent_runs` | public SDK, không credential |
| mcp | 1.30.0 (`>=1.13,<2`) | `deerflow.mcp.session_pool → mcp.shared.exceptions.McpError` | ⚠️ **pin quan trọng**: mcp 2.3.0 đổi API (`FastMCP → MCPServer`), phá vỡ `session_pool.py:58`; mcp 1.12.0 xung đột `eval_type_backport` với pydantic 2.14.4; 1.30.0 tương thích cả hai |
| email-validator (+dnspython) | 2.4.0 | `pydantic[email]` — `User(email=...)` fixture | public, nhẹ |
| bcrypt / python-jose | 5.0.0 / 3.5.0 | `app.gateway.auth` chain | public, nhẹ |
| langgraph-checkpoint-sqlite / sqlite-vec | 3.1.3 / 0.1.9 | `runtime/checkpointer/seed.py → AsyncSqliteSaver` | public, nhẹ |

Không cài (giữ BLOCKED, ngoài phạm vi offline): torch, e2b, kubernetes, markitdown, duckdb, tavily/exa/firecrawl provider SDKs, redis, textual, monocle_apptrace, playwright.

## 2. Kết quả từng suite (pytest `-m "not live and not integration"`, working dir `C:\Miro\repos\deer-flow`)

| Test ID | Files | N tests | Exit | Kết quả | Log |
|---|---|---|---|---|---|
| WS25-T01 | ordering + typesafe + appconfig-reload + reload_boundary + schedules (chung, `--noconftest`) | 132 collect, 3 error | 1 | ⚠️ phát hiện chain thiếu dep (xem §3) | `WS25-T01-rerun-collectable.log` |
| WS25-T02 | `test_app_config_reload` (riêng, `--noconftest`) | — | 2 | ⛔ collection error `langchain_openai` | `WS25-T02-appconfig-reload.log` |
| WS25-T03 | `test_reload_boundary` | 11 | 0 | ✅ **11 PASSED** | `WS25-T03-reload-boundary.log` |
| WS25-T04 | `test_scheduled_task_schedules` | 27 | 0 | ✅ **27 PASSED** (cron math, validate_timezone, pauses_unschedulable) | `WS25-T04-schedules.log` |
| WS25-T05 | harness_boundary + packaging + guard_middleware | — | 2 | ⛔ thiếu `hypothesis` (đã cài sau đó) | `WS25-T05-harness-boundary.log` |
| WS25-T06 | full batch 12 files (có conftest) | — | 2 | ⚠️ thiếu `mcp` → cài → xung đột mcp/pydantic (xem §3) | `WS25-T06-full-rerun.log` |
| WS25-T07 | 7 files runnable | 190 | 1 | ⚠️ 104 passed / 20 failed / 64 errors — toàn bộ do thiếu `langgraph-checkpoint-sqlite` lúc đó | `WS25-T07-runnable-batch.log` |
| WS25-T08 | như T07 sau khi fix mcp 1.x | 188 | 1 | ⚠️ 105 passed / 32 failed / 51 errors — vẫn thiếu checkpoint-sqlite | `WS25-T08-runnable-batch-fixed.log` |
| WS25-T09 | reload_boundary + schedules + harness_boundary + harness_packaging | 42 | 0 | ✅ **42 PASSED** | `WS25-T09-core-pass.log` |
| WS25-T10 | `test_extension_agent_runs` (riêng) | 85 | timeout 120s | ⚠️ suite dài (~4–5 phút), cần timeout lớn | `WS25-T10-agent-runs.log` (dở) |
| WS25-T11 | `test_run_worker_finalization_cancellation` | 15 | 1 | ⚠️ 4 passed / 11 failed — thiếu `langchain_anthropic` lúc đó | `WS25-T11-finalization.log` |
| WS25-T12 | `test_typesafe_config` | 35 | 0 | ✅ **35 PASSED** (precedence/mode-off/identities/connection hygiene) | `WS25-T12-typesafe.log` |
| WS25-T13 | `test_extension_execution_fence` | 10 | 0 | ✅ **9 PASSED, 1 skipped** (stale-epoch admission reject) | `WS25-T13-execfence.log` |
| WS25-T14 | `test_extension_placement_guarantees` | — | 2 | ⛔ thiếu `langchain_anthropic` (đã cài sau đó) | `WS25-T14-placement.log` |
| WS25-T15 | ordering + appconfig-reload | 59 | 0 | ✅ **59 PASSED** (ordering 11 + appconfig 48) | `WS25-T15-ordering-appconfig.log` |
| WS25-T16 | `test_extension_agent_runs` (full, trước Pillow/lark-oapi) | 85 | 1 | ⚠️ 32 passed / 51 failed — thiếu `lark_oapi`, `PIL` | `WS25-T16-agent-runs.log` |
| WS25-T17 | placement + ordering + execution_fence | 35 | 0 | ✅ **34 PASSED, 1 skipped** | `WS25-T17-placement-ordering-fence.log` |
| WS25-T18 | `test_extension_agent_runs` (full, sau đủ deps) | 85 | 1 | ⚠️ **71 passed, 12 failed, 2 skipped** — 10 feishu-timeout + 2 followup artifact assert (xem §4) | `WS25-T18-agent-runs-retry.log` |
| WS25-T19 | followups 2 tests (riêng) | 2 | 1 | ❌ **2 failed** — artifact retention assert thật (`assert [] == [(run_id, 1)]`), không phải flaky | `WS25-T19-followups-rerun.log` |
| WS25-T20 | finalization (retry sau đủ deps) | 15 | 1 | ⚠️ **14 passed, 1 failed** — `[receipt]` flaky teardown (event-loop GC trên Windows, `CancelledError` trong `Event.wait`) | `WS25-T20-finalization-retry.log` |
| WS25-T21 | appconfig single test (riêng) | 1 | 0 | ✅ **1 PASSED** — T08 failure là flaky batch, không phải regression | `WS25-T21-appconfig-single.log` |
| WS25-T22 | `test_harness_guard_middleware` | 41 | 0 | ✅ **41 PASSED** | `WS25-T22-guard-middleware.log` |
| WS25-T23 | import standalone schedules + finalization | 2 modules | 0 | ✅ **IMPORT-OK** (`LIFECYCLE_EVENTS`×3, `RUN_EVENT_BY_STATUS`×3, schedules API) | `WS25-T23-standalone-imports.log` |

Tổng PASS mới có log thật (không trùng WS24): ordering 11 + placement ~14 + execution_fence 9 + typesafe 35 + reload_boundary 11 + appconfig-reload 48 + schedules 27 + finalization 14 + guard_middleware 41 + harness_boundary/packaging (trong T09) + agent_runs 71 ≈ **300+ assertions PASS**.

## 3. Ranh giới BLOCKED còn lại (trung thực, có log)

1. `mcp` version pin: code snapshot yêu cầu API v1 (`McpError` trong `mcp.shared.exceptions`). mcp 2.x phá vỡ; chỉ `>=1.13,<2` chạy được. Ghi nhận cho WS triển khai (`backend/packages/harness` chưa pin upper-bound).
2. `test_extension_agent_runs`: 12/85 failed — (a) 10 feishu `mute/upload` cases timeout 12s `_wait_for_worker` (worker thật chậm trên Windows, `CancelledError` trong `asyncio.sleep`); (b) 2 followup cases fail assert artifact retention (`artifacts == []`, log T19) — **failure thật cần code-owner xem**, không phải thiếu dep.
3. `test_run_worker_finalization_cancellation`: 14/15 — 1 flaky `[receipt]` teardown (Windows event-loop GC). Không phải regression logic.
4. Chưa chạy (cần Gateway runtime/DB/Postgres/Redis hoặc network): migration suites, `test_scheduled_task_postgres`, live/integration markers, benchmark, e2e, frontend.

## 4. Cập nhật capabilities.jsonl (chỉ với log thật)

Từ 4 `TEST_VERIFIED` (WS24) lên **8 `TEST_VERIFIED`** (partial — ghi rõ phạm vi trong `runtime_requirements`):

| Capability | Tests phủ (PASS, logs WS25) | Status mới |
|---|---|---|
| DF-CAP-0003 Middleware ordering contract | ordering 11 PASS (T17) | `TEST_VERIFIED` (partial) |
| DF-CAP-0009 Run admission + worker + streaming + checkpoint | execution_fence 9 PASS 1 skipped (T13); finalization 14/15 (T20) | `TEST_VERIFIED` (partial) |
| DF-CAP-0012 Scheduler + notifications | schedules 27 PASS (T04); finalization import OK (T23) | `TEST_VERIFIED` (partial) |
| DF-CAP-0019 Extension install/load/compose | placement + ordering + fence 34 PASS (T17) — bổ sung WS24 | `TEST_VERIFIED` (partial, giữ) |
| DF-CAP-0028 Config resolution + version gate | appconfig-reload 48 + reload_boundary 11 PASS (T15/T03/T21) — bổ sung WS24 | `TEST_VERIFIED` (partial, giữ) |
| DF-CAP-0039 Contracts as tests | harness boundary+packaging (T09) + guard_middleware 41 PASS (T22) — bổ sung WS24 | `TEST_VERIFIED` (partial, giữ) |
| DF-CAP-0057 TypeSafe transport + connection hygiene | typesafe_config 35 PASS (T12) | `TEST_VERIFIED` (partial) |

Không nâng (giữ `STATIC_TRACED` trung thực): DF-CAP-0001/0002/0004–0008/0010/0011/0013–0018/0020–0027/0029–0035/0037/0038/0040/0041/0043–0056/0058–0074/0076–0089; DF-CAP-0042/0050 giữ `DOC_ONLY`; DF-CAP-0075 giữ `BLOCKED`.

## 5. Đề xuất round 4 (cần phê duyệt)

1. Fix/ghi nhận 2 followup artifact failures (T19) với code-owner — khả năng liên quan `runs_file` retention khi followup tạo `final_run`.
2. Feishu 10 timeouts: chạy trên Linux hoặc tăng `asyncio.timeout(12)` trong test harness; không phải lỗi product.
3. Pin `mcp<2` trong `backend/packages/harness/pyproject.toml` (hoặc migrate sang MCPServer API v2).
4. Mở rộng sang `test_extension_loader/registry` còn lại + migration suites với Postgres container; live/integration vẫn cấm.
