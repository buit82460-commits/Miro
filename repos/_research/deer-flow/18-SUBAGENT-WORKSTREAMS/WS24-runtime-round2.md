# WS24 — Runtime Verifier Round 2 (DEERFLOW MASTER SYSTEM ATLAS)

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (khớp WS18, `git rev-parse HEAD` đã verify trong phiên)
- Venv độc lập: `C:\Miro\repos\_research\deer-flow\_env\venv-df` — Python 3.12.6, pip 26.3
- Phạm vi: KHÔNG sửa code DeerFlow/Miro, KHÔNG chạm env Miro, không credential thật/paid provider, không network ngoài (chỉ PyPI cho pip install deps nhẹ công khai)
- Ngày verify: 2026-11-30 (UTC). Round 1 = WS18 (BLOCKED toàn bộ runtime). Round 2 này gỡ BLOCKED một phần bằng venv riêng + deps tối thiểu.
- Logs: `C:\Miro\repos\_research\deer-flow\14-RUNTIME-EVIDENCE\logs\WS24-*`

## 1. Dependency tối thiểu (đọc từ manifests)

| Package | File | Deps khai báo | Kết luận round 2 |
|---|---|---|---|
| `deerflow-extension-api` 0.2.13 | `backend/packages/extension-api/pyproject.toml` | `dependencies = []` (zero-dep, import-light by design) | ✅ cài `--no-deps` là đủ |
| `deerflow-harness` 2.3.0-dev | `backend/packages/harness/pyproject.toml` | ~45 deps nặng (langchain, langgraph, e2b, k8s, markitdown, torch-không-trực-tiếp…) + pin `deerflow-extension-api==0.2.13` | ⚠️ chỉ cài `--no-deps`; deps nặng SKIP (ghi rõ §4) |
| `deerflow.config` loader chain | `deerflow/config/__init__.py` → `app_config.py` | `yaml` (pyyaml), `dotenv`, `pydantic` + chain nội bộ `deerflow.extensions.loader` → `deerflow.persistence.engine` → `sqlalchemy[asyncio]` → `greenlet` | ✅ cài thêm: pydantic, pyyaml, python-dotenv, sqlalchemy, aiosqlite, alembic, greenlet, cryptography, jsonschema, httpx, croniter, tzdata, fastapi, starlette, pytest, pytest-asyncio |

SKIP (dep nặng, ghi rõ — không cài): `torch`/GPU (không có trong dependency tree trực tiếp; không cần), `langchain` + `langgraph*` (kéo pydantic-ai/model SDKs, ~GB), `e2b-code-interpreter`, `kubernetes`, `markitdown[all]`, `duckdb`, provider SDKs (`tavily`, `exa-py`, `firecrawl-py`, `ddgs`…), `monocle_apptrace`, `playwright`, `redis`, `textual`.

## 2. Cài đặt vào venv (có log thật)

| Bước | Command | Kết quả | Log |
|---|---|---|---|
| EXT-01 | `pip install --no-deps <extension-api>` | ✅ `deerflow_extension_api-0.2.13` built + installed (wheel `sha256 32a4dd…`) | `WS24-install-extension-api.log` |
| LIGHT-01 | `pip install pydantic pyyaml python-dotenv pytest pytest-asyncio` | ✅ 15 packages | `WS24-install-light-deps.log` |
| HARN-01 | `pip install --no-deps <harness>` | ✅ `deerflow_harness-2.3.0.dev0` built + installed (wheel 3.1 MB) | `WS24-install-harness-nodeps.log` |
| SQL-01 | `pip install sqlalchemy aiosqlite alembic` | ✅ (sau đó phát hiện thiếu `greenlet` cho asyncio module) | `WS24-install-sqlalchemy.log` |
| BATCH-02 | `pip install greenlet cryptography jsonschema httpx croniter tzdata` | ✅ (exit code pip = 1 chỉ do dependency-resolver warnings về deps nặng chưa cài — dự kiến, không phải lỗi) | `WS24-install-batch2.log` |
| FASTAPI-01 | `pip install fastapi starlette` | ✅ `fastapi-0.165.0 / starlette-1.10.0` (để collect thêm test extension-api) | console (không lưu file riêng — ghi nhận tại đây) |

## 3. Import smoke tests

| Test ID | Module | Command | Exit | Kết quả | Log |
|---|---|---|---|---|---|
| WS24-SMOKE-01 | `deerflow_extension_api` (`__init__` + full namespace) | `python -c "import deerflow_extension_api as m; …"` | 0 | ✅ PASS — import OK, `__init__` expose `API_VERSION`, `AgentRuns`, `CompactionEvent`, … (20 symbols đầu in ra console) | `WS24-SMOKE-01-extension-api.log` |
| WS24-SMOKE-02 | `deerflow.config` | `python -c "import deerflow.config"` | 1 → 1 → 0 | ⚠️ FAIL lần 1: `ModuleNotFoundError: sqlalchemy` (chain `config → extensions.loader → persistence.engine`); ❌ FAIL lần 2: `ImportError: greenlet` (sqlalchemy asyncio extra); ✅ PASS lần 3 sau BATCH-02 | `WS24-SMOKE-02-config.log`, `WS24-SMOKE-02b-config-retry.log`, console lần 3 |
| WS24-SMOKE-03 | `deerflow.config.get_app_config` | `python -c "…get_app_config is not None"` | 0 | ✅ PASS — `SMOKE-OK True` (loader callable sẵn sàng) | console |

Nguyên nhân sâu của SMOKE-02 lần 1/2: `deerflow/config/__init__.py` → `app_config.py:72` import `deerflow.extensions.loader` (ExtensionSpec cho plugins config) → `persistence._env_filters` → `persistence.engine` (sqlalchemy async). Đây là coupling config→persistence đã biết, không phải lỗi code — resolve bằng deps nhẹ là đủ, không cần langchain.

## 4. Unit tests offline (pytest, `--noconftest`)

Lý do `--noconftest`: `backend/tests/conftest.py` import `deerflow.runtime.checkpoint_mode` → `deerflow.agents.features` → `langchain.agents.middleware` (dep nặng, đã SKIP có chủ ý). Các file test được chọn **không cần conftest fixtures** (pure stdlib/pydantic/yaml), nên `--noconftest` là chạy production path của chính module được test, không phải mock.

| Test ID | Files | N tests | Exit | Kết quả | Log |
|---|---|---|---|---|---|
| WS24-T01 | `test_harness_boundary` + `test_extension_api_{surface,state,contracts}` | 60 | 0 | ✅ 60 PASSED | `WS24-T01-offline-core.log` (lưu qua Tee-Object; lần chạy redirect đầu báo exit=1 giả do warning text trên pipeline — chạy lại trực tiếp exit 0, xem WS24-T02) |
| WS24-T02 | T01 + `test_extension_registry` + `test_{tracing_config,numeric_config_guards,loop_detection_config}` | 197 | 0 | ✅ **197 PASSED** in 18.33s | `WS24-T02-offline-197pass.log` (redirect stdout+stderr, exit=0 xác nhận) |
| WS24-T03 (BLOCKED/SKIP ghi nhận) | `test_extension_agent_runs` (cần `app.gateway.auth` → `jwt`), `test_typesafe_config` / `test_extension_{execution_fence,placement_guarantees,ordering}` (cần `langchain`) | — | — | ⛔ BLOCKED — cần `pyjwt`+gateway chain / `langchain` (deps nặng, SKIP theo chỉ thị) | console collection errors (ghi nhận tại đây, không lưu file riêng) |

Markers `live`/`integration`: không cần `-m` filter riêng vì các file đã chọn đều là offline thuần (không mang marker live/integration; `test_extension_agent_runs` bị loại ở collection do thiếu dep chứ không phải do marker).

## 5. Cập nhật capabilities.jsonl

Từ 86 `STATIC_TRACED` + 3 `DOC_ONLY`/`BLOCKED`, nâng **4 capabilities lên `TEST_VERIFIED`** (partial — chỉ phạm vi tests đã chạy, có log thật WS24-T02):

| Capability | Tests phủ (PASS, log WS24-T02) | Status mới |
|---|---|---|
| DF-CAP-0019 Extension install/load/compose | `test_extension_registry` (16) + api surface/state/contracts (59) — registry build/rollback/attribution + contract surface | `TEST_VERIFIED` (partial: registry + api surface; loader/manager/gateway-mount vẫn STATIC) |
| DF-CAP-0028 Config resolution + version gate | `test_tracing_config` + `test_numeric_config_guards` + `test_loop_detection_config` (121 cùng T02) — config loaders/guards chạy thật qua pydantic | `TEST_VERIFIED` (partial: tracing/numeric/loop-detection guards; full v68 body vẫn STATIC) |
| DF-CAP-0036 Tracing + reflection loader | `test_tracing_config` — `get_tracing_config`/env mapping PASS | `TEST_VERIFIED` (partial: config layer; OTEL wiring vẫn STATIC) |
| DF-CAP-0039 Contracts as tests | `test_harness_boundary` — harness∌app import boundary PASS trên snapshot thật | `TEST_VERIFIED` (partial: 1/8+ contract suites; run_event_stream/thread_goal/… vẫn STATIC) |

Không nâng: DF-CAP-0001..0018, 0020..0027, 0029..0035, 0037..0038, 0040..0080+ (cần langchain/langgraph/gateway runtime — vẫn BLOCKED, giữ `STATIC_TRACED` trung thực). Không bịa PASS.

## 6. Kết luận + đề xuất round 3

1. **Gỡ BLOCKED một phần:** extension-api (zero-dep) IMPORT_VERIFIED tương đương; `deerflow.config` import + 197 unit tests PASS có log thật.
2. **Ranh giới mới (trung thực):** mọi test cần `langchain`/`langgraph`/`app.*` gateway vẫn BLOCKED — cần `uv sync` trong worktree riêng + network lớn (đề xuất WS18 §5 giữ nguyên).
3. ** coupling phát hiện thêm:** `deerflow.config` → `deerflow.extensions.loader` → `deerflow.persistence.engine` (config import kéo sqlalchemy async + greenlet). Ghi nhận cho WS21/open-questions nếu cần.
4. Round 3 (cần phê duyệt): cài `langchain>=1.3` + `langgraph` vào venv riêng → chạy lại conftest đầy đủ → mở rộng sang `test_config_version`, `test_app_config_*`, `test_extension_loader/registry` còn lại; live/integration vẫn cấm.
