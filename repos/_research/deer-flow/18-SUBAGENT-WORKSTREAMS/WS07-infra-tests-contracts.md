# WS07 — Infrastructure, Config, Tests, Contracts, Deploy (DeerFlow)

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (main), `git status --short` sạch.
- Nguyên tắc: SOURCE FIRST, không sửa code, không pull/checkout. Không test nào được chạy trong WS này (xem §8).

## 1. Dependency manifests

| File | Nội dung chính | Commit evidence |
|---|---|---|
| `backend/pyproject.toml:1-43` | name `deer-flow`, version `2.3.0-dev`, requires-python `>=3.12`; deps trực tiếp: `deerflow-harness` + `deerflow-extension-api` (workspace), fastapi, httpx, websockets `>=16.0,<17`, uvicorn, lark/slack/telegram/dingtalk/wecom SDKs, bcrypt/pyjwt/email-validator, e2b-code-interpreter | `backend/pyproject.toml:1-43` |
| `backend/pyproject.toml:45-53` | optional-deps: postgres, redis, discord, buzz, monocle, ollama, browser, memory-zh | `backend/pyproject.toml:45-53` |
| `backend/pyproject.toml:55-84` | dependency-groups: `extensions=[]` (managed), `dev=[anthropic, blockbuster, hypothesis, jsonschema, prompt-toolkit, pytest, pytest-asyncio, pytest-split, quickjs (non-win), ruff, monocle_apptrace, redis, textual]` | `backend/pyproject.toml:60-84` |
| `backend/pyproject.toml:96-120` | `[tool.uv]`: index pypi.org, default-groups dev+extensions, override `websockets==16.0` (giải thích langgraph-sdk pin `<16`), workspace members harness+extension-api | `backend/pyproject.toml:96-120` |
| `backend/packages/harness/pyproject.toml:1-65` | name `deerflow-harness` `2.3.0-dev`; pin cứng `deerflow-extension-api==0.2.13` (extension-system version contract, comment tại `:12-16`); langgraph `>=1.2.9,<1.3`, langgraph-checkpoint `>=4.3.0,<5.0`, sqlalchemy/asyncio, alembic, cryptography, e2b, tzdata | `backend/packages/harness/pyproject.toml:1-65` |
| `backend/packages/harness/pyproject.toml:70-112` | extras: tui, groundroute (rỗng), ollama, postgres (asyncpg, checkpoint-postgres `>=3.1.3,<3.2`, psycopg), redis, pymupdf, boxlite, tenki, opensandbox, boxd, monocle, browser (playwright), memory-zh (jieba) | `backend/packages/harness/pyproject.toml:70-112` |
| `backend/packages/extension-api/pyproject.toml:1-15` | name `deerflow-extension-api` `0.2.13`, dependencies rỗng (import-light, stdlib-based) | `backend/packages/extension-api/pyproject.toml:1-15` |
| `frontend/package.json:1-23` | name `deerflow-frontend` `2.3.0-dev`, next `^16.4.5`, scripts: build/check/dev/lint/test(rstest)/test:e2e(playwright)/typecheck | `frontend/package.json:1-23` |
| `frontend/package.json:133-138` | engines node `>=22`, pnpm `>=10.26.2`, packageManager `pnpm@10.26.2` | `frontend/package.json:133-138` |
| `backend/uv.lock` | lockfile duy nhất (repo root không có `uv.lock`; frontend không có `pnpm-lock.yaml` trong tree — xác nhận bằng glob, chỉ match `backend/uv.lock`) | glob `**/uv.lock` → 1 file |
| Version contract | 4 nguồn phải đồng nhất: `Chart.yaml` version+appVersion, `backend/pyproject.toml`, `harness/pyproject.toml`, `frontend/package.json` (+ uv.lock qua `uv lock --check`); hiện tại đều `2.3.0-dev`; script `scripts/verify_versions.sh:1-60`, tag CI gate; `scripts/bump_version.sh` để bump; quy ước tại `AGENTS.md` ("Keep the version fields identical") | `scripts/verify_versions.sh:1-60`, `deploy/helm/deer-flow/Chart.yaml:1-15`, `AGENTS.md` |

## 2. Configuration inventory

| File | Vai trò |
|---|---|
| `config.example.yaml` (1145+ dòng, `config_version: 68` tại `:23`) | Template duy nhất cho `config.yaml` (gitignored, Gateway có thể ghi). Sections: logging+trace, extensions middlewares (comment), models (hàng chục provider mẫu, reasoning contract), knowledge_base (off), tool_groups (web/file:read/file:write/bash/browser/knowledge), tools (web_search default ddg; knowledge_search RAGFlow/LightRAG/Jsonify đều comment), sandbox, database, v.v. Env var `$VAR` cho mọi secret. |
| `.env.example` (`:1-182`) | Chỉ chứa placeholder, không secret thật. Đáng chú ý: `SERPER_BASE_URL`, `EXA_BASE_URL` (untrusted-provider cảnh báo), `BIND_HOST` default loopback, `AUTH_TRUSTED_PROXIES`, `DEER_FLOW_INTERNAL_AUTH_TOKEN`, `DEER_FLOW_CREDENTIALS_KEY` (Fernet, rotate bằng comma-list), `PROVISIONER_API_KEY`, SSR wiring `DEER_FLOW_INTERNAL_GATEWAY_BASE_URL`, CLI-auth token paths. |
| `extensions_config.example.json` | Template cho `extensions_config.json` (API-writable, Gateway ghi runtime; `plugins:` list ở `config.yaml` để tách operator-controlled code). |
| Env override contract | `DEER_FLOW_PROJECT_ROOT`, `DEER_FLOW_CONFIG_PATH`, `DEER_FLOW_HOME` (default `.deer-flow`), `DEER_FLOW_DATE_TIMEZONE`, `DEER_FLOW_COMPOSE_ENV_FILE` (single dotenv selection, `scripts/` AGENTS.md). |
| `docs/` | DOC_ONLY — đối chiếu, không phải source of truth runtime. |

Security/infra boundaries (không test, chỉ ghi nhận từ source):
- Loopback-first: nginx publish `${BIND_HOST:-127.0.0.1}:${PORT:-2026}` (`docker/docker-compose.yaml:66-67`); local-trusted model (agent chạy lệnh) — `0.0.0.0` chỉ sau front-door riêng.
- `config.yaml` mount `:ro` trong compose, `extensions_config.json` writable (Gateway edit runtime) — `docker/docker-compose.yaml:153-158`.
- Extensions = operator-controlled code, load từ `plugins:` trong config, restart Gateway sau thay đổi (`AGENTS.md`).
- `DEER_FLOW_CREDENTIALS_KEY` Fernet; mất key = mất stored credentials (`.env.example:145-151`).
- Gateway multi-worker (`GATEWAY_WORKERS>1`) chỉ với Postgres + run_events db + heartbeat + Redis bridge; IM channels/browser worker-local (`docker/docker-compose.yaml:127-141`).
- Shutdown budget ~71s, `stop_grace_period: 90s`, `exec` để SIGTERM tới uvicorn (`:141-152`); `_gateway_shutdown_budget.py` pin phép tính.
- REA-MẮT / REA-MEDIA / UI-DS là luật cứng Miro-side, không thuộc DeerFlow source.

## 3. Build / deploy / CI

Build & run (root `Makefile:1-246`, backend `backend/Makefile:1-93`):
- `make config` → `make install` (`uv sync --locked` + `pnpm install` + pre-commit) → `make dev` (localhost:2026, logs `logs/gateway.log|frontend.log`).
- Backend: `make dev`/`make gateway` (uvicorn reload có exclude `DEER_FLOW_HOME`+sandbox), `make test` = 6 shards duration-balanced qua `.test_durations` + pytest-split, `make test-blocking-io`, `make test-bundled-extensions`, `make test-benchmark`, `make test-live` (opt-in `DEER_FLOW_RUN_LIVE_TESTS=1`), `make lint/format`, `make migrate-rev`.
- Root Docker: `make up/down` (prod `docker-compose.yaml`), `make docker-start/stop` (dev `docker-compose-dev.yaml`), overlays `dood`/`cli-auth`/`openviking`, `make dev-multi` (2 Gateway + Postgres + Redis).
- Dockerfiles (glob 7 file): `backend/Dockerfile` 3-stage (builder/dev/runtime; redis extra luôn cài trong image; `:56-74`); `frontend/Dockerfile`; `docker/provisioner`, `sandbox-network-proxy`, `lark-cli-init`, `lark-cli-broker`.
- Helm: `deploy/helm/deer-flow/` (Chart `2.3.0-dev`, `values.yaml`, `values.schema.json`, templates gateway/frontend/nginx/redis/postgres/provisioner/PVC/RBAC/ingress/configmaps). replicas>1 cần Postgres+db events+heartbeat+Redis + `DEER_FLOW_MULTI_INSTANCE=true` (`values.yaml:33-60`).
- nginx: `docker/nginx/nginx.conf` + `nginx.local.conf` + Helm `configmap-nginx`; quy tắc cứng: browser-stream WS location trước threads location; port publish kèm bind address (`docker/AGENTS.md`).
- Scripts: 49 entries `scripts/`; shell qua `RUN_SHELL_SCRIPT`, pnpm host qua `scripts/pnpm.py`, dotenv parse-not-source, `deploy.sh`/`docker.sh`/`serve.sh` contracts (`scripts/AGENTS.md`).
- pre-commit (`.pre-commit-config.yaml:1-39`): ruff lint+format, `uv lock --check`, eslint, prettier.

CI (`.github/workflows/`, 21 files): `backend-unit-tests`, `backend-blocking-io-tests`, `backend-benchmark-tests`, `bundled-extension-tests`, `extension-package-check`, `frontend-unit-tests`, `e2e-tests`, `replay-e2e`, `lint-check`, `skill-review-ci`, `verify-versions` (+ `chart.yaml`, `container.yaml` release gates), `sandbox-image-smoke`, `sandbox-network-proxy-image`, `lark-cli-images`, `jev-plugin-package`, `label-sync`, `nightly`, `triage`, `backend-windows-live-policy`.

## 4. Test inventory (tồn tại — CHƯA CHẠY)

| Suite | Quy mô & lệnh | Ghi chú chạy được / BLOCKED |
|---|---|---|
| Backend offline core | **1269** `test_*.py` trong `backend/tests/` (đếm `Get-ChildItem … Measure`). `cd backend && make test` (6 shards, marker `not live and not bundled_extension and not benchmark`, ignore `blocking_io/`) | CHƯA CHẠY trong WS này (nguyên tắc: chỉ chạy khi an toàn/độc lập; chưa xác minh môi trường uv/pytest trên máy này). Offline by design — không cần network/key theo `backend/tests/AGENTS.md`. |
| blocking_io | ~120 files `backend/tests/blocking_io/` (`make test-blocking-io`, detector fail mọi blocking call trên event loop; `@allow_blocking_io` opt-out) | CHƯA CHẠY. |
| bundled_extension | marker `bundled_extension`, `make test-bundled-extensions`; giữ sync qua `test_bundled_extension_ci.py` | CHƯA CHẠY. |
| benchmark | marker `benchmark` (`test_bench_*`), `make test-benchmark` | CHƯA CHẠY. |
| live | marker `live`, `DEER_FLOW_RUN_LIVE_TESTS=1`, cần API key/network thật | BLOCKED mặc định (opt-in; cấm chạy trong WS read-only). Ví dụ: `test_boxd_sandbox_live.py`, `test_qq_channel_live.py`, `test_deepseek_search_live.py`, `test_create_deerflow_agent_live.py`. |
| postgres-gated | skip khi thiếu `TEST_POSTGRES_URI` (`support.postgres`) | BLOCKED khi không có Postgres (skip, không fail). |
| Helm/Compose/real-docker | skip khi thiếu binary (`helm`, `docker`) | BLOCKED/skip trên máy không có tool. |
| Root skill tests | 33 files `tests/skills/` (video/ppt/podcast/music/image/data-analysis/github-research/chart/skill-creator/packager) + `requirements.txt`, fixtures xls | CHƯA CHẠY. |
| Frontend unit | `frontend/tests/unit/` (8 dirs + 2 files), `pnpm test` (rstest; `*.test.*` Node, `*.dom.test.*` happy-dom) | CHƯA CHẠY. |
| Frontend e2e | **107** `*.spec.ts` trong `frontend/tests/e2e/` (+ `e2e-auth/`, `e2e-real-backend/`, `e2e-record/`), mock backend qua `page.route()`, `pnpm test:e2e` (Chromium) | CHƯA CHẠY (cần browser + build). |
| Contract-as-test | `test_compose_contracts.py`, `test_helm_contracts.py`, `test_run_event_stream_contract.py`, `test_slash_skill_contract.py`, `test_scheduled_*_contract.py`, `test_thread_goal_contract.py`, `test_knowledge_contract*.py`, `test_api_route_setup_wizard.py`, `test_openapi_operation_ids.py`, `test_label_declarations.py`, `test_agent_guidance_check.py`, `test_verify_versions_lockfile.py`, `test_bump_version_lockfile_sync.py`, `test_config_version.py`, `test_harness_boundary.py`, `test_no_direct_*` (Miro-side, không thuộc DeerFlow) | CHƯA CHẠY; là các test "khóa" infra/contracts. |

## 5. Contracts (`contracts/`, 8 JSON + `skill_review/`)

- `run_event_stream_contract.json` (v1, JSON-schema draft 2020-12): freeze event names, consumer rule ignore-unknown, additive-vs-breaking lists, legacy alias `ai_message → llm.ai.response` (read-only).
- `thread_goal_contract.json`, `thread_origin_contract.json`, `subagent_status_contract.json`, `slash_skill_contract.json`, `scheduled_task_errors_contract.json`, `scheduled_goal_notes_contract.json`, `knowledge_sources.v1.json`, `ui_locales.v1.json`, `skill_review/`.
- Mỗi contract có test tương ứng trong `backend/tests/test_*_contract.py` (mục 4). Extension contract công khai = package `deerflow-extension-api` (pin `==0.2.13`).

## 6. Component Research Contract (phần quan trọng)

Áp dụng cho: **config resolution + version gate + test sharding**:
- `backend/packages/harness/deerflow/config/` (loader, resolved-path, schema v68) — đọc `config/AGENTS.md` trước khi chạm.
- `scripts/config-upgrade.sh` + `test-config-version.sh` + `scripts/check_config_version.sh` — upgrade path duy nhất.
- `scripts/verify_versions.sh` + `scripts/bump_version.sh` + `.github/workflows/verify-versions.yml` — version gate release.
- `backend/Makefile: test-shard` + `.test_durations` + `pytest-split` — duration-aware sharding; refresh baseline sau thay đổi test set.
- `backend/tests/conftest.py` (sys.modules stub, autouse fixtures, markers) + `tests/support/` (postgres, symlinks, shell, compose).
- Evidence tươi cho Post/verify: `git log -1`, `git status --short`, file+lines trong bảng trên, commit `5f513a6`.

## 7. Kết luận cho System Atlas

Infra DeerFlow là **offline-first, version-pinned, contract-locked**: uv lock + version-quad + JSON contracts + marker-based sharding. Mọi thay đổi infra phải giữ 4 version source đồng nhất, refresh `.test_durations`, và không phá vỡ contract tests. Không phát hiện secret thật trong `.env.example`; runtime data (`backend/.deer-flow`, `logs/`) gitignored.
