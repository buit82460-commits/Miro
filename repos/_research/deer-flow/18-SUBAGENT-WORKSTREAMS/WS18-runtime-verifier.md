# WS18 — Runtime Verifier (DEERFLOW MASTER SYSTEM ATLAS)

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e`
  (`fix(runtime): fence delayed memory stream cleanup by generation (#8784)`, 2026-11-30 +0800)
- Phạm vi: read-only. Không sửa code DeerFlow/Miro, không chạm env Python canonical của Miro,
  không cài đặt vào Miro, không credential thật, không paid provider, không network ngoài,
  không browser profile thật, không đăng bài.
- Ngày verify: 2026-11-30 (UTC). Verifier chạy trên Windows PowerShell, system Python (không phải uv env canonical).
- Logs: `C:\Miro\repos\_research\deer-flow\14-RUNTIME-EVIDENCE\logs\WS18-*.log`

## 1. Static verification

| Check | Kết quả | Evidence |
|---|---|---|
| Python version | ✅ PASS — `Python 3.12.6` đáp ứng `requires-python = ">=3.12"` | `WS18-T00-versions.log` |
| Node version | ✅ PASS — `v24.13.0` đáp ứng `engines.node >= 22` | `WS18-T00-versions.log` |
| pnpm version | ✅ PASS — `11.19.0` đáp ứng `engines.pnpm >= 10.26.2` | `WS18-T00-versions.log` |
| `backend/pyproject.toml` | ✅ PASS — tồn tại, version `2.3.0-dev`, deps đầy đủ (fastapi, uvicorn, langgraph-sdk, …) | đọc trực tiếp |
| `backend/packages/harness/pyproject.toml` | ✅ PASS — tồn tại (4894 bytes) | dir listing |
| `backend/packages/extension-api/pyproject.toml` | ✅ PASS — tồn tại (469 bytes) | dir listing |
| `backend/uv.lock` | ✅ PASS — tồn tại (968494 bytes) | dir listing |
| `frontend/pnpm-lock.yaml` | ✅ PASS — tồn tại (434843 bytes) | dir listing |
| `frontend/package.json` | ✅ PASS — version `2.3.0-dev`, scripts `check/test/test:e2e` đầy đủ | đọc trực tiếp |
| `backend/.venv` (canonical env) | ⚠️ ABSENT — không có venv trong repo | `Test-Path → False` |
| `frontend/node_modules` | ⚠️ ABSENT — chưa install | `Test-Path → False` |
| Version fields đồng nhất | ✅ PASS (static) — `2.3.0-dev` ở cả `backend/pyproject.toml` và `frontend/package.json` | đọc trực tiếp |

Ghi chú: brief WS18 nêu "backend 1269 files / root 33 skill tests / 107 e2e".
Số liệu đo thực tế tại snapshot (trung thực, brief đã lỗi thời):
`backend/tests/*.py` = **1285 files** (không tính subdirs; recursive = 1436),
root `tests/` = **27 files**, `frontend/tests/unit` = **385 test files**,
`frontend/tests/e2e` = **107 spec files** (trùng brief), `frontend/tests/e2e` dir = 110 entries.

## 2. Import smoke tests (python -I cô lập, KHÔNG cài vào Miro)

Môi trường: system Python `C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe`
(độc lập với Miro canonical env — đúng luật an toàn). System site-packages có
`fastapi 0.136.3 / pydantic 2.13.4 / pytest 9.2.0 / pytest-asyncio 1.5.0 / starlette 1.2.1 / uvicorn 0.49.0`
nhưng **KHÔNG có** `langgraph`, `deerflow-harness`, `deerflow-extension-api`.

| Test ID | Module | Command | Exit | Kết quả | Logs |
|---|---|---|---|---|---|
| WS18-SMOKE-01 | `deerflow_extension_api` (`__init__`) | `python -I backend\packages\extension-api\deerflow_extension_api\__init__.py` | ≠0 | ❌ FAIL (dự kiến — chạy file package như script nên relative import `deerflow_extension_api.agent_runs` lỗi; không phải lỗi code) | console (chưa lưu file vì lệnh một dòng) |
| WS18-SMOKE-02 | `deerflow_extension_api` syntax | `python -m compileall -q backend\packages\extension-api\deerflow_extension_api` | 0 | ✅ PASS (mức syntax-bytecode, không phải runtime import) | `WS18-T00-extension-api-compile.log` (rỗng = không lỗi) |
| WS18-SMOKE-03 | `deerflow.*` harness / `app.*` gateway | `python -c "import fastapi, langgraph, pytest"` | ≠0 | ⛔ BLOCKED — `ModuleNotFoundError: No module named 'langgraph'`; `deerflow-harness` chưa install trong env độc lập nào | console |

Kết luận smoke: **không dựng được env riêng đầy đủ** (uv sync cần network + thời gian lớn,
vượt phạm vi read-only của task) → ghi BLOCKED theo đúng chỉ thị, KHÔNG cài vào Miro.

## 3. Liệt kê test suites + phân loại chạy được / BLOCKED

### 3a. Backend `backend/tests/` — 1285 files (top-level), 1436 recursive

Phân loại bằng `Select-String` trên `backend/tests/*.py`:

| Marker / nhóm | Số lượng (files chứa marker) | Phân loại |
|---|---|---|
| `@pytest.mark.live` | 5 | ⛔ BLOCKED — cần `DEER_FLOW_RUN_LIVE_TESTS=1` + API key thật + network ngoài (cấm theo luật WS18) |
| `pytest.mark.integration` | 21 | ⛔ BLOCKED — cần service ngoài (Redis/Postgres/…) |
| `pytest.mark.benchmark` | 15 | SKIP mặc định — excluded khỏi core shards, job benchmark CI riêng |
| `pytest.mark.bundled_extension` | 20 | SKIP mặc định — excluded khỏi core shards, job bundled-extension CI riêng |
| posix-gated (`os.name != 'posix'` / `sys_platform`) | 46 | SKIP trên Windows (vd `test_batch_owner_restart.py` SIGKILL) |
| Còn lại (~1200 files, offline unit: harness boundary, config, routers, channels mock, …) | — | ✅ CHẠY ĐƯỢC *nếu* có canonical uv env (`make test`); ⛔ BLOCKED trong phiên này vì thiếu env |

Lệnh canonical (không chạy trong phiên này): `cd backend && make test && make test-blocking-io`.

### 3b. Root `tests/` — 27 files (skill tests public)

✅ CHẠY ĐƯỢC nếu có backend env (pytest root orchestration scripts). ⛔ BLOCKED trong phiên này (thiếu env).

### 3c. Frontend unit — 385 files (`frontend/tests/unit`, `.test.ts/.test.tsx`, Node + happy-dom qua rstest)

✅ CHẠY ĐƯỢC nếu có `node_modules` (`pnpm test` / `pnpm rstest run <pattern>`).
⛔ BLOCKED trong phiên này (`frontend/node_modules` absent, không `pnpm install` để giữ read-only).

### 3d. Frontend e2e — 107 spec files (`frontend/tests/e2e`), Playwright Chromium, mock backend qua `page.route()`

✅ CHẠY ĐƯỢC nếu có `node_modules` + Playwright browsers (`pnpm test:e2e`).
⛔ BLOCKED trong phiên này (thiếu `node_modules`; e2e thật cũng cần browser — cấm browser profile thật).

## 4. Test runs thực tế (tối đa khả thi, system python — KHÔNG phải canonical env)

| Test ID | Command | Exit | Kết quả | Logs | Ghi chú trung thực |
|---|---|---|---|---|---|
| WS18-T01 | `python -m pytest backend/tests/test_harness_boundary.py -q -p no:cacheprovider` | 1 | ❌ ERROR (env, không phải code) — `ERROR at setup of test_harness_does_not_import_app`, fixture `_isolate_trace_context` vấp `pytest_asyncio` plugin mismatch (`pytest 9.2.0` system vs asyncio config của repo) | `WS18-T01-harness-boundary.log` | System python không phải uv-locked env; lỗi thuộc về môi trường, không kết luận code FAIL |
| WS18-T02 | `python -m pytest backend/tests/test_gateway_request_path.py --collect-only -q -p no:cacheprovider` | ≠0 | ❌ COLLECT ERROR — `ImportError: from app.gateway.auth_middleware import AuthMiddleware` (thiếu `deerflow-harness` + deps đầy đủ trong system python) | `WS18-T02-gateway-request-path-collect.log` | Cần `uv run` trong `backend/`; không chạy được ở đây |

Không có test nào đạt PASS runtime thật trong phiên này. Mọi PASS duy nhất là:
`WS18-SMOKE-02 compileall` (mức syntax) và các check version/manifest tĩnh mục 1.
Không bịa PASS — đúng luật WS18 ("mock test không tính runtime thật").

## 5. Kết luận verifier

1. **Static: ĐẠT.** Toolchain (Python 3.12.6 / Node 24 / pnpm 11) thỏa manifests;
   `pyproject` × 3, `uv.lock`, `pnpm-lock.yaml`, scripts test đầy đủ; version `2.3.0-dev` đồng nhất backend/frontend.
2. **Env: BLOCKED.** Không tồn tại `backend/.venv` hay `frontend/node_modules`;
   system python thiếu `langgraph`/`deerflow-*`; không dựng env riêng (cần network sync lớn)
   và tuyệt đối không cài vào Miro → mọi suite runtime là BLOCKED trong phiên này.
3. **Suites đã phân loại đầy đủ:** backend 1285 files (5 live / 21 integration / 15 benchmark / 20 bundled_extension / 46 posix-gated / còn lại offline-chạy-được-khi-có-env);
   root 27 skill-test files; frontend unit 385; e2e 107 specs (mock backend, Playwright).
4. **2 test chạy thử đều ERROR do môi trường**, đã lưu log; không suy luận thành lỗi code.
5. **Đề xuất cho lần verify tiếp theo (cần phê duyệt + network):**
   `cd backend && uv sync` (hoặc `make install`) trong worktree/sandbox riêng → `make test`,
   `make test-blocking-io`; `cd frontend && pnpm install && pnpm test`; e2e `pnpm test:e2e`.
   Live tests (`make test-live`, `DEER_FLOW_RUN_LIVE_TESTS=1`) vẫn cấm nếu thiếu credential thật.
