# WS27 — Runtime Verifier Round 5 (DEERFLOW MASTER SYSTEM ATLAS)

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (khop WS24/WS25/WS26)
- Venv rieng: `C:\Miro\repos\_research\deer-flow\_env\venv-df` — Python 3.12.6, pytest 9.2.0
- Pham vi: KHONG sua code DeerFlow/Miro (research-only), KHONG cham env Miro, khong credential that/paid provider, khong network ngoai. KHONG cai them package (npm/pip) — ghi BLOCKED + ly do.
- Ngay verify: 2026-11-30 (UTC). Round 5 = (1) root skill tests 27 files (`tests/` o repo root), (2) frontend unit tests kha thi offline, (3) backend test files thuoc 8 subsystem sau chua tung chay.
- Logs: `C:\Miro\repos\_research\deer-flow\14-RUNTIME-EVIDENCE\logs\WS27-*`

## 1. Doi chieu rounds truoc (de chon dung suite chua chay)

- Grep tat ca `test_[a-z0-9_]+` trong WS24/WS25/WS26 → 37 symbols duy nhat, tat ca thuoc: harness-boundary, extension loader/registry/api, tracing/numeric/loop-detection config, agent-runs followup, migration suites, capability/credential/skills-loader registries, tui-command-registry, typesafe.
- Khong co file nao thuoc 8 subsystem sau chay o rounds 2–4: memory scope, redis fallback, channel dedupe, tool priority, plugin-vs-MCP, reflection hub, goal/journal, tools.py. → Round 5 chon file dai dien chua-tung-chay cho moi subsystem.
- Root skill tests (`tests/skills/`, 25 file `test_*.py` + `skill_loader.py` + `fixtures/`) chua chay o bat ky round nao. Frontend unit tests (`frontend/tests/unit`, 385 files) chua chay.

## 2. Ket qua suites (pytest, venv-df, `-m "not live and not integration"`)

| Test ID | Files | N tests | Exit | Ket qua | Log |
|---|---|---|---|---|---|
| WS27-T01 | `tests/skills` (23/25 files; loai 2 file thieu `pptx`) | 665 | 1 | **643 passed, 4 failed, 18 skipped** — 4 failed deu `test_skill_packager_cli.py` symlink tests, `OSError: [WinError 1314] A required privilege is not held` (Windows symlink privilege, loi ENV, khong phai product) | `WS27-T01-skills.log` |
| WS27-T02 | frontend unit tests | — | — | **BLOCKED** — `frontend/node_modules` KHONG ton tai; 385 test files (`rstest`, `*.test.*`/`*.dom.test.*`) kha thi nhung can `npm/pnpm install` (network) → KHONG cai theo luat offline | (khong log chay; ghi nhan tai day) |
| WS27-T03 | batch A: `test_memory_scope_gate` + `test_redis_history_record_validation` + `test_inbound_dedupe` + `test_multi_pod_inbound_dedupe` + `test_mcp_routing` + `test_plugin_tools` + `test_reflection_resolvers` | 207 | 1 | **199 passed, 3 failed, 5 skipped** — 3 failed deu `test_warning_handler_failure_preserves_redis_error_fallback[read/write/purge]`, `ModuleNotFoundError: No module named 'redis'` (thieu dep trong venv, khong phai bug product) | `WS27-T03-subsystems-a.log` |
| WS27-T04 | batch B: `test_thread_goal_contract` + `test_run_journal` + `test_middleware_declared_tools` | 211 | 0 | **211 PASSED** | `WS27-T04-subsystems-b.log` |
| WS27-T05 | batch C: `test_channel_inbound_idempotency` + `test_tool_deduplication` | 33 | 0 | **33 PASSED** | `WS27-T05-subsystems-c.log` |
| WS27-T06 | `test_redis_stream_cleanup_gap` | — | — | **BLOCKED (collection)** — `ImportError: stream_bridge.type is set to 'redis' but the redis package is not installed` (import-time, ke ca khi `-m` filter; can `uv sync --extra redis`/network) | (error trong lan chay batch A dau, da tach rieng) |

Collect-only cross-check: `tests/skills` collect **659 tests + 2 collection errors** (`test_ppt_exif_orientation.py`, `test_ppt_transparency.py`, deu `No module named 'pptx'`).

### Mapping 8 subsystem → file dai dien (da chay, chua tung chay truoc day)

| Subsystem | File dai dien | Test ID | Trang thai |
|---|---|---|---|
| memory scope | `test_memory_scope_gate.py` | WS27-T03 | PASS (trong 199 passed) |
| redis fallback | `test_redis_history_record_validation.py` | WS27-T03 | PARTIAL — core PASS, 3 failed thieu `redis` |
| redis fallback (stream) | `test_redis_stream_cleanup_gap.py` | WS27-T06 | BLOCKED — collection ImportError thieu `redis` |
| channel dedupe | `test_inbound_dedupe.py` + `test_multi_pod_inbound_dedupe.py` + `test_channel_inbound_idempotency.py` | WS27-T03/T05 | PASS |
| tool priority | `test_mcp_routing.py` (priority routing: `priority=100/90/50`, `tag_mcp_routing`) | WS27-T03 | PASS |
| plugin-vs-MCP | `test_plugin_tools.py` | WS27-T03 | PASS |
| reflection hub | `test_reflection_resolvers.py` | WS27-T03 | PASS |
| goal/journal | `test_thread_goal_contract.py` + `test_run_journal.py` | WS27-T04 | PASS (exit 0) |
| tools.py (`deerflow/tools/tools.py` assembly) | `test_middleware_declared_tools.py` (`get_available_tools`/`_select_tool_configs` consumers) | WS27-T04 | PASS (exit 0) |

Ghi chu tool-priority: khong ton tai file `test_*priorit*` rieng trong `backend/tests`; priority duoc cover boi `test_mcp_routing.py` (route uu tien theo priority/keywords). Khong tao file moi (ngoai pham vi verifier).

## 3. Nguyen nhan failures (env, khong phai product)

1. **WS27-T01 4 failed**: `pathlib.symlink_to` → `WinError 1314` — Windows can Developer Mode/SeCreateSymbolicLinkPrivilege de tao symlink trong `%TEMP%`. Test packager tao symlink (`sample.txt` → `*.skill`, manifest link, output file link) → tat ca deu hong o `os.symlink`. Khong lien quan logic packager.
2. **WS27-T03 3 failed**: `from redis.exceptions import RedisError` trong test body — package `redis` khong co trong venv-df (venv chi co extra sqlite/memory). Product code path fallback dung `redis` nhu optional dep.
3. **WS27-T06 collection error**: `deerflow/runtime/stream_bridge/redis.py:24` raise ImportError tai import-time khi `stream_bridge.type: redis` — dung nhu thiet ke (fail-fast), khong phai bug.
4. **Skill collect 2 errors**: `pptx` (python-pptx) khong co trong venv-df du `tests/skills/requirements.txt` khai bao (`python-pptx==1.0.2`, `duckdb`, `pandas`, `openpyxl`, `xlrd` cung vang mat; chi co `Pillow`/`requests`/`PyYAML`/`pytest`). Khong pip install (luat offline/khong doi env).

## 4. Cap nhat capabilities.jsonl (chi voi log PASS that)

Tu `TEST_VERIFIED` truoc day (WS25/WS26: 11) len **14 `TEST_VERIFIED`** (partial — ghi ro pham vi trong `runtime_requirements`):

| Capability | Tests PASS (logs WS27) | Status moi |
|---|---|---|
| DF-CAP-0004 Tool assembly per capability server | `test_middleware_declared_tools` (trong T04 211 PASS, exit 0) | `STATIC_TRACED` → `TEST_VERIFIED` (partial: declared-tools/middleware assembly; full `get_available_tools` body van STATIC) |
| DF-CAP-0017 IM channels inbound/outbound | `test_inbound_dedupe` + `test_multi_pod_inbound_dedupe` (T03) + `test_channel_inbound_idempotency` (T05 33 PASS) | `STATIC_TRACED` → `TEST_VERIFIED` (partial: inbound dedupe/idempotency; 10 provider adapters van STATIC) |
| DF-CAP-0043 Goal + synthesis + evaluator workers | `test_thread_goal_contract` (trong T04 211 PASS, exit 0) | `STATIC_TRACED` → `TEST_VERIFIED` (partial: thread goal contract; evaluator/synthesis workers van STATIC) |
| DF-CAP-0009 Run admission + worker + streaming + checkpoint | `test_run_journal` (trong T04 211 PASS, exit 0) — bo sung evidence | giu `TEST_VERIFIED`, cap nhat `runtime_requirements` (journal slice) |
| DF-CAP-0020 MCP tool plane | `test_mcp_routing` priority routing (trong T03 199 passed) — bo sung evidence | giu `TEST_VERIFIED`, cap nhat `runtime_requirements` (routing/priority slice) |

Khong nang: DF-CAP-0010 (memory scope gate PASS 1 file nhung manager/backends rong hon van STATIC — giu trung thuc), DF-CAP-0022 (skill suite 643 passed nhung 4 failed env + 2 file BLOCKED — chua du dieu kien nang; evidence ghi tai day), redis-fallback (3 failed + 1 BLOCKED — giu STATIC), frontend (BLOCKED — khong doi).

## 5. De xuat round 6 (can phe duyet)

1. Cai `redis` extra vao venv rieng (`uv sync --extra redis` hoac pip, can network 1 lan) → rerun WS27-T03 3 failed + WS27-T06 collection.
2. Cai `tests/skills/requirements.txt` (duckdb/pandas/openpyxl/xlrd/python-pptx) vao venv rieng → chay full 25 skill files + rerun 4 symlink tests tren may co Developer Mode.
3. Frontend: `pnpm install` + `rstest run tests/unit` (can network; 385 files) — ngoai pham vi offline.
4. Dump `run.delivery` receipt cho 2 followup artifact failures WS25-T19 (de lai tu WS26) — thuoc code-owner, khong phai round verify.
