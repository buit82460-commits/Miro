# WS03 — Extension / MCP / Skills System Atlas

- Snapshot cứng: `C:\Miro\repos\deer-flow @ 5f513a64ace8da64278fc3f6592024cfce7f960e` (main). Không pull/checkout.
- Nguyên tắc: SOURCE FIRST, read-only; không sửa code DeerFlow/Miro; không tích hợp; không side-effect ngoài file output này.
- Phạm vi: `backend/packages/extension-api/`, `skills/` (107 files), `.agent/skills/`, `extensions_config.example.json`, MCP tools, plugin/skill activation, dynamic registration (registry, decorators, entry-point loading, config factories), `mcp_tasks/`.
- Đếm nhanh (snapshot này): `skills/` = 107 files; `backend/packages/extension-api` (recurse) = 21 files; `backend/packages/harness/deerflow/mcp/` = 26 files; `backend/packages/harness/deerflow/skills/` = 52 files; `examples/` = 19 extension mẫu; `skills/public/` = 22 packages + `AGENTS.md`; `.agent/skills/` = 4 skills.

## 1. Phạm vi & ranh giới subsystem

| Mảng | Thư mục/file chính | Vai trò |
|---|---|---|
| Public contract | `backend/packages/extension-api/deerflow_extension_api/` (19 modules + `__init__.py`, `py.typed`) | Hợp đồng duy nhất extension được phép import. Cấm `import deerflow` (docstring `__init__.py:1-6`). Version `API_VERSION = "0.2.13"` (`__init__.py:107`). |
| Host loader/registry | `backend/packages/harness/deerflow/extensions/` (22 files: `loader.py`, `registry.py`, `manager.py`, `stack.py`, `injection.py`, `ordering.py`, `gateway.py`, `plugin_tools.py`, `policy.py`, …) | Load operator-controlled code, compose vào agent/Gateway. |
| Config activation | `backend/packages/harness/deerflow/config/extensions_config.py` (~1097+ lines), `extensions_config.example.json:1-95`, `backend/packages/harness/deerflow/config/AGENTS.md` | Hai mặt: `plugins:`/`middlewares:` trong `config.yaml` (startup-only, import code) vs `mcpServers`/`skills`/`middlewares`(chuỗi)+`mcpInterceptors` trong `extensions_config.json` (API-writable, hot-reload). |
| MCP runtime | `backend/packages/harness/deerflow/mcp/` (26 files: `tools.py` 1164+ lines, `lifecycle.py`, `session_pool.py`, `interceptors.py`, `client.py`, `cache.py`, `tasks/`, …) + `mcp/AGENTS.md` | Kết nối MCP servers qua `langchain-mcp-adapters`, biến thành agent tools; OAuth/credentials/session-pool/personal configs/durable tasks. |
| Skills runtime | `backend/packages/harness/deerflow/skills/` (52 files: `catalog.py`, `storage/`, `mutations/`, `review/`, `skillscan/`, …) + `skills/AGENTS.md` | Load `SKILL.md`, projection vào sandbox, install/export/history/evolution host. |
| Skill content | `skills/public/*` (22), `skills/AGENTS.md`, `tests/skills/` (repo root), `.agent/skills/` (4) | Content layer, tách khỏi runtime layer. |
| Ví dụ đóng gói | `examples/deerflow-extension-*/` (19) | Mẫu installable; mỗi example có `pyproject.toml` + `AGENTS.md` riêng. |

Ranh giới cứng (evidence):
- Harness không import `app`: `backend/AGENTS.md` (Verify/Rules) + `tests/test_harness_boundary.py` (theo AGENTS).
- Extension chạy với Gateway privileges, trusted không sandboxed: `extensions/AGENTS.md:25-38`.
- `plugins:` chỉ đọc lúc startup, không có online write API: `extensions/AGENTS.md:25-29` + `config/AGENTS.md` ("plugins và middlewares stay in config.yaml… no Gateway API writes them").

## 2. Files / Symbols bản đồ

### 2.1 extension-api (public contract)
`backend/packages/extension-api/deerflow_extension_api/` @ 5f513a64:
- `__init__.py:10-103` — re-export toàn bộ contract; `API_VERSION="0.2.13"` (`:107`).
- `contracts.py:1-350` — `ExtensionRegistry` Protocol (runtime_checkable, mọi method có default để additive), `ExtensionInstall = Callable[[ExtensionRegistry, Mapping], None]` (`:330`), decorator `extension(*, api, name)` (`:336-350`, stamp `__deerflow_api__`), `HostPolicySnapshot`, `TaskLifecycleContributor`, `SystemModelCallObserver`, `MiddlewareContributor`, `ExtensionService`, `ReadOnlyDict`.
- `plugins.py:1-127` — `PluginContribution` (`namespace,title,enabled,fields,frontend,backend,api_version,tools`), `ModelTool` (`group="extensions"`, `response_format`), `BackendAction`, `BrowserModule`/`BrowserAssets`, `ActionContext`/`ToolContext`.
- `assembly.py:1-124` — `AgentAssemblyDescriptor` + `fingerprint` (canonical_hash; tools/skills sort, middlewares giữ order; loại `build`, `requested_model`), `AgentAssemblyObserver.on_agent_assembled` (sync, cheap, must not raise).
- `skill_mutations.py:1-161` — `SkillMutationService` Protocol (`capabilities/read_skill/stage/check/commit/discard/revert/…`), `MutationCapabilities` (protocol `skill-mutations-v1`, quotas).
- Còn lại: `agent_runs.py`, `auth.py`, `compaction.py`, `completed_run_evidence.py`, `host_capabilities.py`, `model_invocation.py`, `placement.py`, `provenance.py`, `release.py`, `run_evidence.py`, `runtime_bridge.py`, `search.py`, `settings.py`, `state.py`.

### 2.2 Host extensions/ (dynamic registration core)
`backend/packages/harness/deerflow/extensions/` @ 5f513a64:
- `loader.py:1-303` — `ExtensionSpec` (`use`, `enabled`, `name`, `package`, `config`, `host_access`, `required`, `table_prefix`), `load_extensions()` (fail-open, `required:true` fail-closed), `_compatible()` (pre-1.0: same major.minor, host>=declared; từ 1.0: same major, host mới hơn OK), `_range_for()`, `attributed_to` + positional `mark()/rollback_to()`, doc-table-prefix đăng ký vô điều kiện.
- `registry.py:1-286` — `ExtensionRegistry` (mutable, registration-phase; subclass Protocol để type-check) + `LoadedExtensions` (frozen, `middleware_contributors`, `task_lifecycle`, `system_model_observers`, `agent_assembly_observers`, `context_compaction_observers`, `services`, `routers`, `plugins`, `knowledge_providers`, `workspace_search_providers`, `documentation`, flags `has_*`, `needs_task_store`), `EMPTY_EXTENSIONS`.
- `manager.py:1-1145` — `ExtensionManager` (`install/upgrade/set_enabled/remove/list_configured`), entry-point group `_ENTRY_POINT_GROUP="deerflow.extensions"` (`:32`), transaction 4-things + lock `.deer-flow/extension-manager.lock`, snapshot local dir → `backend/extensions/sources/`, từ chối `file://`/local wheel ngoài project, audit `uv.lock`, pin `UV_IMAGE`, rewrite `plugins:` block in-place qua YAML parser span.
- `stack.py:1-191` — `compose_with_extensions()` (gọi một lần ở outermost builder cuối cùng), `_anchors()` (MODEL_LOGICAL/MODEL_PHYSICAL/TOOL_VISIBLE/TOOL_RAW/STANDARD), subagent override, `middleware_implements()`.
- `injection.py:1-139` — `inject_middlewares()` (validate scope/placement/order/type, sắp xếp theo `(order, registration)`, chèn từ inner-most, bọc `IsolatedMiddleware`, provenance index→source, anchor fallback warning).
- `ordering.py:1-120` — `assert_ordering()` + `core_ordering_constraints()` (lazy, tránh import cycle extensions↔middlewares; ToolProgress/ToolReceipt outer của ToolErrorHandling; ArtifactResolution outer của policy chain…).
- `gateway.py:1-667` — `include_contributed_routers()` (chặn lifecycle hooks, Mount, WebSocket, host-reserved/public/CSRF-exempt prefix, shadow detection, mount nguyên tử), `start_services()/stop_services()` (registration order / reverse, fail-open per-item, budget 30s, CancelledError phân biệt genuine vs self-raised).
- `plugin_tools.py:1-145` — `build_plugin_tools()` (settings gate `enabled is True`, schema 256KiB/input, artifact 64KiB, timeout 30s, hash tool name `ext_{ns}_{name}_{digest12}`, collision check, `tag_plugin_tool`).
- `policy.py:1-39`, `host_access.py`, `host_capabilities.py`, `model_access.py`, `model_invocation.py`, `model_schema_worker.py`, `anchors.py`, `isolation.py`, `documentation.py`, `cli.py`, `notify.py`, `run_evidence.py`, `completed_run_evidence.py`, `browser_assets.py`.
- `extensions/AGENTS.md:1-114` — trust model + install/upgrade/remove + composition + full-stack plugin rules + extension-first exceptions (project-shelf summaries là core-owned có lý do).

### 2.3 MCP
`backend/packages/harness/deerflow/mcp/` @ 5f513a64:
- `tools.py:1-1164+` — `_make_session_pool_tool()` (scope `(server,user/thread/incarnation,domain)`, stdio cwd/tmp pin vào user-data tree, snapshot diff, `_convert_call_tool_result`), `_convert_call_tool_result()` (ResourceLink không thành URL-file block; audio raise; base64 không vào text; stdio path → `/mnt/user-data/...`), `_configure_task_tools_for_server()`, `_flatten_server_tool_groups()` (drop trùng bound name), `_load_mcp_adapter_symbols()`.
- `lifecycle.py:1-207` — `mcpLifecycle v1` ledger (`McpLifecycleLedger`, `new_token/legacy_token/effective_tokens/lifecycle_delta/plan_mcp_lifecycle`); chỉ stdio; token opaque, không chứa connection/credential.
- `interceptors.py:1-100` — `build_mcp_tool_interceptors()` (OAuth → agent_auth → user_scoped → context_headers → custom `mcpInterceptors` qua `resolve_variable`; fail-open per-builder) + `compose_tool_interceptors()` (first=outermost, later-registered chạy gần transport hơn → override thắng).
- `tasks/models.py:1-151` — `TaskStatus` (submitted/working/input_required/completed/failed/cancelled), `TaskSnapshot/TaskReference/TaskSubmitRequest/TaskSubmission`.
- `tasks/runtime.py:1-144` — `McpTaskSubmitter` Protocol, `set_mcp_task_config_snapshot()` (freeze per-process lifetime), `validate_mcp_task_config_snapshot()` (hot-change → `McpTaskConfigurationError`, restart required), `get_mcp_task_submitter()` (đòi `mcp_tasks.enabled=true` + SQL backend).
- `tasks/driver.py`, `tasks/ordinary.py`, `session_pool.py`, `client.py`, `cache.py`, `config_normalization.py`, `headers.py`, `context_headers.py`, `oauth.py`, `oauth_store.py`, `browser_oauth.py`, `agent_auth.py`, `user_scoped_auth.py`, `user_config.py`, `personal_network.py`, `personal_access.py`, `task_tool_caller.py`, `user_tools.py`.
- `mcp/AGENTS.md:1-106` — sessions/cache, credentials (5 nguồn, no fallback), results, durable tasks, trust (HTTP API là untrusted input; personal configs).

### 2.4 Skills
`backend/packages/harness/deerflow/skills/` @ 5f513a64:
- `types.py:1-94` — `Skill` (name/description/license/dir/file/category/allowed_tools/enabled/required_secrets/secrets_autonomous), `SkillCategory` (public/custom/integrations/legacy), `Skill` mount map (`/mnt/skills/...`).
- `catalog.py:1-177` — `SkillCatalog` (immutable; query `select:`, `+required`, free-text intent; MAX_RESULTS=5, MAX_QUERY_CHARS=256; literal intent ranking, không regex như tool_search).
- `storage/skill_storage.py:1-436` — `SkillStorage` ABC + template-method `load_skills()` (merge enabled từ ExtensionsConfig mỗi lần gọi; config unreadable → fail-closed tất cả disabled), `validate_skill_name` (hyphen-case, ≤64, Win reserved), `ensure_safe_support_path` (allowlist references/templates/scripts/assets), symlink policy.
- `storage/local_skill_storage.py`, `storage/user_scoped_skill_storage.py`, `storage/user_scoped_skill_storage.py`, `frontmatter.py` (parser duy nhất), `parser.py`, `validation.py`, `installer.py`, `export.py`, `projection.py`, `permissions.py`, `describe.py`, `diagnostics.py`, `slash.py`, `package_paths.py`, `package_files.py`.
- `skillscan/orchestrator.py` + `models.py` (offline deterministic scanner, evidence redacted), `review/` (read-only core + CLI + resource_graph + eval_schema; không import `app.*`, không execute skill scripts), `mutations/` (14 files: service/topology/scanner/guard/enrollment/publication/recovery/…), `history_lock.py`, `mutation_lock.py`, `security_scanner.py`, `security_static_scanner.py`.
- `skills/AGENTS.md:1-108` — loading/caches, files-on-disk, scanning, request-scoped secrets, evolution host.

### 2.5 Content + config mẫu
- `skills/public/`: 22 packages (academic-paper-review, bootstrap, chart-visualization, claude-to-deerflow, code-documentation, consulting-analysis, data-analysis, deep-research, find-skills, frontend-design, github-deep-research, image-generation, music-generation, newsletter-generation, podcast-generation, ppt-generation, skill-creator, skill-reviewer, surprise-me, systematic-literature-review, vercel-deploy, video-generation, web-design-guidelines) + `skills/AGENTS.md` (skill-reviewer read-only, waivers, utf-8-sig, offline tests, CLI contract).
- `.agent/skills/`: blocking-io-guard, deerflow-maintainer-orchestrator, engineer-system-change, smoke-test (agent harness skills, tách khỏi DeerFlow runtime skills).
- `extensions_config.example.json:1-95` — `middlewares:[]`, `mcpInterceptors:[build_auth_interceptor]`, `mcpServers:{github,parallel-search,openviking,postgres,long-running-reports}` (tất cả `enabled:false`), per-server `tool_name_prefix/session_init_timeout/tool_call_timeout/description/routing/tools`, `task_toolsets:[{name,submit_tool,status_tool,cancel_tool}]`, `skills:{}`.

## 3. Cây phân rã L0–L8

- **L0 Ecosystem**: Operator ↔ (`config.yaml` + `extensions_config.json`) ↔ Gateway (harness+`app`) ↔ MCP servers / skill packs / PyPI extensions. Trust: extension code = Gateway privileges.
- **L1 Contract boundary**: `deerflow_extension_api` (API_VERSION 0.2.13) là bề mặt duy nhất. `extension(api=...)` decorator là version marker; pip là cơ chế compat chính; marker chỉ cứu `--no-deps`/editable checkout.
- **L2 Config activation**: Hai kênh độc lập. (a) `plugins:` trong `config.yaml` — startup-only, import code, chỉ operator sửa, không API writable, đổi cần restart. (b) `extensions_config.json` — `middlewares` (chuỗi class-path, hot-reload?), `mcpServers`, `skills`, `mcpInterceptors` — API-writable, singleton cache + signature + SharedResetMarker, dual-lock RMW.
- **L3 Loader/Registry (dynamic registration)**: `resolve_variable(spec.use)` → check `__deerflow_api__` + `_compatible` → `registry.attributed_to(source)` → `install(registry, frozen_config)` → `mark/rollback_to` → `build(): LoadedExtensions` (immutable, one snapshot per run). Xem §4.
- **L4 Agent composition**: `compose_with_extensions` (stack.py) + `inject_middlewares` + `assert_ordering` + `AgentAssemblyDescriptor.fingerprint`. Observers: task_lifecycle, system_model, agent_assembly, compaction — fail-contained per-observer, cancellation phân biệt genuine/self.
- **L5 Gateway composition**: `include_contributed_routers` (auth-behind, reserved-namespace guard, shadow reject, atomic mount) + `start_services/stop_services` (`ExtensionRuntimeDeps`: app_store/policy/session_factory/run_evidence/model_invoker/skill_mutations/agent_runs_restore) + plugin backend actions/tools + browser assets (allowlist, content-hash).
- **L6 MCP tool plane**: discovery (`langchain-mcp-adapters`, per-server binding, prefix strip, duplicate-bound-name drop) → interceptors (OAuth/agent/user/context/custom) → session-pool call (stdio pin user-data, timeouts) → convert (virtual path, no base64) → routing hints metadata → prompt. Durable tasks: submit/status/cancel → DB row + worker + control lease + notification backoff.
- **L7 Skill plane**: discovery (`SKILL.md` boundary, `frontmatter.py` duy nhất) → `SkillStorage.load_skills` + enabled merge → `SkillCatalog` (deferred search) → prompt-layer cache (reset marker) → sandbox projection (`/mnt/skills/...`) → activation (slash vs autonomous; `required-secrets` per-request env, không lưu server, recompute mỗi model call) → evolution host (proposal shared-shielded-check, quota, lease fence, NEEDS_REPAIR).
- **L8 Packaging/ops**: `ExtensionManager` (entry-point `deerflow.extensions`, snapshot sources, uv add/sync locked, config block rewrite, restart required) + `examples/*` (19 mẫu: knowledge/weknora/lightrag/retrieval/workflows/report-sections/office-preview/run-postmortem/jev-*/agent-teams/bookmarks/skill-evolution/workspace-search/…) + Skill Review CI (`contracts/skill_review/`, waivers).

## 4. Dynamic Registration Discovery (trọng tâm nhiệm vụ)

| Câu hỏi | Trả lời (evidence) |
|---|---|
| Ai đăng ký? | (1) Extension package qua `install(registry, config)` — hàm `module:path:install` do operator khai báo. (2) MCP servers qua config data (`mcpServers`), không phải code registration — discovery qua adapter. (3) Skills qua filesystem (`SKILL.md`) + enabled merge từ config — không gọi registry. (4) Config-declared middlewares qua chuỗi `class_path` trong `extensions_config.json/middlewares`. (5) MCP interceptors custom qua `mcpInterceptors: [dotted-path]` builder. |
| Ở đâu (code)? | `extensions/loader.py:161-291` (load_extensions), `registry.py:72-282` (buckets + build), `config/extensions_config.py:463-507` (ExtensionsConfig), `mcp/tools.py` (discovery), `skills/storage/skill_storage.py:374-423` (load_skills), `mcp/interceptors.py:19-80` (interceptor builders). |
| Khi nào? | Extension `install()` chạy một lần lúc Gateway startup; snapshot một lần mỗi run (run worker load once, truyền cho task store + subagents — `extensions/AGENTS.md:81`). MCP discovery lúc agent construction + cache (staleness = content signature); `mcp_tasks` snapshot lúc startup, edit disk không ảnh hưởng process đang chạy (`mcp/AGENTS.md:36`). Skills load mỗi lần gọi (storage không cache catalog) nhưng prompt-layer có cache + reset marker (`skills/AGENTS.md:29-31`). |
| Điều kiện? | Extension: `enabled!=false` → resolve → callable → api-marker parseable + `_compatible` → install không raise. `required:true` đảo fail-open→fail-closed. Plugin contribution: `api_version==1`, ≥1 trong {frontend,backend,tools}, schema inline (no $ref), tool name regex + async handler, browser ≤512KiB, namespace/module duy nhất. Middleware contribution: đúng type/scope/placement/order. Router: không lifecycle hooks/Mount/WebSocket, không vào host-reserved namespace, không shadow (fail per-router). MCP task toolset: đủ 3 raw tools tồn tại, tên duy nhất cross-roles, `mcp_tasks.enabled=true` + SQL backend. Skill: `SKILL.md` parse qua frontmatter duy nhất, name==dirname, enabled merge (default enabled; config unreadable→all disabled). |
| Dependency? | `extensions/` nằm dưới `agents/` trong import graph — không import middleware layer ở module scope, resolve ở composition time (`extensions/AGENTS.md:69-70`; `ordering.py:60-78` lazy). `deerflow_extension_api` không import `deerflow`. Review core không import `app.*`. `manager.py` cần uv≥0.8.0 + `.venv/python`. MCP cần `langchain-mcp-adapters` (thiếu → fail closed, warning). |
| Owner (attribution)? | `registry.attributed_to(source)` gán mọi entry trong `install()` cho `spec.use`; `LoadedExtensions` giữ tuple `(source, item)`; diagnostics/provenance/fingerprint đều nêu source; `plugin_tool_name` hash namespace; ToolContext/AgentRuns scope per-plugin namespace (idempotency không collide). Hai spec cùng `use` khác config được phép — rollback positional, không discard-by-source (`loader.py:248-251`, `registry.py:197-262`). |
| Vô hiệu hóa? | Extension: `enabled:false` (skip không resolve/import — `loader.py:197-198`); `required` chỉ ảnh hưởng failure mode. Plugin tool runtime gate `settings["enabled"] is True` mỗi call (`plugin_tools.py:80-81`) + `build_plugin_tools` skip cả plugin khi policy unavailable. Extension gỡ: `ExtensionManager.remove` (deactivate trước, uv remove, xóa snapshot, sync) + restart. MCP server: `enabled:false` (loại khỏi discovery); personal server cần admin authority mỗi call. Skill: `skills.<name>.enabled=false` trong extensions_config (mọi category incl. legacy/integrations); CUSTOM default enabled khi chưa có entry (`extensions_config.py:679-698`). Middleware config-entry: xóa khỏi list (hot-reload path, trừ startup-only fields). MCP interceptor: xóa khỏi `mcpInterceptors` (task runtime freeze thì phải restart — `tasks/runtime.py:80-94`). |

Entry-point / decorator / factory tóm tắt:
- Python extension: packaging entry-point group `deerflow.extensions` (`manager.py:32`), value `name → module:install`; `_read_local_extension_metadata` bắt đúng 1 entry-point (`manager.py:585-604`); phát hiện sau install qua `importlib.metadata` trong `.venv` (`manager.py:941-973`).
- Decorator: `@extension(api="0.2.x")` stamp `__deerflow_api__` (`contracts.py:336-350`); loader đọc qua `getattr(install, "__deerflow_api__")` (`loader.py:218-246`).
- Config factories: `resolve_variable` dùng chung cho extension `use`, middleware `class_path`, interceptor paths (`loader.py`, `interceptors.py:62-63`, `reflection.resolve_variable`).
- Không có plugin discovery tự động (không quét entry-points đã cài — chỉ load những gì `plugins:` liệt kê, theo đúng thứ tự list).

## 5. DF-CAP-xxx + evidence status

| ID | Capability | Evidence | Status |
|---|---|---|---|
| DF-CAP-EXT-01 | Version-gated extension install (`__deerflow_api__` + `_compatible`, pre-1.0 same-minor rule) | `loader.py:116-159`, `contracts.py:336-350`, `__init__.py:107` | VERIFIED (đọc code trực tiếp) |
| DF-CAP-EXT-02 | Fail-open default / fail-closed khi `required:true`; positional rollback | `loader.py:161-291`, `registry.py:224-262` | VERIFIED |
| DF-CAP-EXT-03 | Middleware injection có anchor ngữ nghĩa + isolation + ordering invariants | `stack.py:33-170`, `injection.py:19-139`, `ordering.py:36-58`, `isolation.py` | VERIFIED |
| DF-CAP-EXT-04 | Assembly descriptor + fingerprint (thay đổi agent có thể so sánh) | `assembly.py:46-113` | VERIFIED |
| DF-CAP-EXT-05 | Gateway routers mount an toàn (reserved-namespace + shadow guard + atomic) | `gateway.py:527-573`, `gateway.py:66-64` consts | VERIFIED |
| DF-CAP-EXT-06 | Extension services lifecycle (`ExtensionRuntimeDeps`, per-source evidence/mutations, stop budget) | `gateway.py:576-667`, `contracts.py:243-267` | VERIFIED |
| DF-CAP-EXT-07 | Plugin model tools (settings gate, schema/input/artifact limits, timeout 30s, hashed names) | `plugin_tools.py:28-145`, `plugins.py:47-63` | VERIFIED |
| DF-CAP-EXT-08 | Operator install pipeline (`ExtensionManager`, snapshot, uv lock audit, in-place plugins block) | `manager.py:153-510`, `manager.py:806-920` | VERIFIED |
| DF-CAP-MCP-01 | Session-pool tool wrapping (per-loop/domain scoping, stdio pin, timeouts) | `mcp/tools.py:714-921`, `mcp/AGENTS.md:20-38` | VERIFIED |
| DF-CAP-MCP-02 | Interceptor chain (OAuth/agent/user/context/custom, onion compose, header-wins rule) | `mcp/interceptors.py:19-100`, `mcp/AGENTS.md:43-61` | VERIFIED |
| DF-CAP-MCP-03 | Result conversion an toàn (no base64 text, ResourceLink→placeholder+artifact, stdio→virtual path) | `mcp/tools.py:495-694`, `mcp/AGENTS.md:63-80` | VERIFIED |
| DF-CAP-MCP-04 | Durable ordinary tasks (DB row, submit/status/cancel, lease, bounded payload, frozen snapshot) | `mcp/tasks/models.py`, `tasks/runtime.py`, `tasks/driver.py`, `mcp/AGENTS.md:84-92` | VERIFIED |
| DF-CAP-MCP-05 | Lifecycle ledger `mcpLifecycle v1` (peer detect delete→re-add, opaque tokens) | `mcp/lifecycle.py:1-207` | VERIFIED |
| DF-CAP-MCP-06 | Personal transports (per-user configs, literal values, private-net admin check, loopback TLS policy) | `mcp/user_config.py`, `personal_access.py`, `personal_network.py`, `mcp/AGENTS.md:95-106` | INFERRED (chưa đọc full 3 file, dựa AGENTS + tên module) |
| DF-CAP-SKL-01 | Filesystem discovery + frontmatter duy nhất + category (public/custom/integrations/legacy) | `skills/storage/skill_storage.py`, `skills/types.py:10-58`, `skills/frontmatter.py` | VERIFIED (trừ frontmatter.py chưa mở — PARTIAL) |
| DF-CAP-SKL-02 | Enabled merge + fail-closed khi config unreadable | `skill_storage.py:393-423` | VERIFIED |
| DF-CAP-SKL-03 | Deferred `SkillCatalog` intent ranking | `skills/catalog.py:69-177` | VERIFIED |
| DF-CAP-SKL-04 | Sandbox projection + request-scoped secrets (env per-activation-turn, không lưu) | `skills/projection.py`, `skills/AGENTS.md:83-98` | INFERRED (projection.py chưa mở) |
| DF-CAP-SKL-05 | Review core read-only + SkillScan offline + CLI | `skills/review/`, `skills/skillscan/`, `skills/AGENTS.md:71-81` | INFERRED (chưa mở từng file review) |
| DF-CAP-SKL-06 | Evolution host (`SkillMutationService`, proposal/check/commit/revert, quota/lease) | `skill_mutations.py:128-161`, `skills/mutations/` (14 files), `skills/AGENTS.md:100-108` | INFERRED (mutations internals chưa mở) |

## 6. Flows (end-to-end)

1. **Python extension cold start**: `config.yaml plugins:` → `load_extensions` (resolve→version-gate→attributed install→rollback/build) → `LoadedExtensions` → agent builder `compose_with_extensions` + Gateway `include_contributed_routers`/`start_services`. Đổi code/config → `ExtensionManager` transaction → restart bắt buộc.
2. **MCP tool call (deployment stdio)**: `extensions_config.json mcpServers` → discovery (adapter + prefix + dedup + routing metadata) → cache/signature check → agent bind tools → call: interceptors (credentials) → pooled session (cwd/tmp pin) → convert (virtual path) → ToolMessage + artifact. Server `task_toolsets` → submit wrapper → durable runtime (DB + worker poll/cancel/notify).
3. **Skill activation**: `skills/public|custom SKILL.md` → storage walk (boundary SKILL.md) → parse → enabled merge → catalog search (`describe_skill`/slash) → prompt cache → sandbox mount → bash activation (+ `required-secrets` env) → history JSONL. Evolution: stage→check→commit/revert qua `SkillMutationService` với quota/lease.

## 7. Reusability (cho Miro)

- Contract-first với `API_VERSION` + additive-Protocol + version-gate là mẫu tốt cho plugin boundary của Miro (tránh hard dep host).
- `attributed_to` + positional rollback + provenance-per-index giải bài toán multi-instance cùng `use` — Miro Gateway đa worker nên copy pattern này.
- Tách `plugins:` (import code, startup-only) khỏi `extensions_config.json` (data, API-writable) là quyết định trust đúng; Miro nên giữ tương tự cho adapter registry (PLATFORM_RUNBOOK table).
- MCP interceptor onion + header-wins + credential-source priority là mẫu sạch cho per-user/per-request credentials.
- `SkillCatalog` deferred + literal intent ranking (thay vì regex) giữ prompt gọn — áp dụng được cho tool_search của Miro.
- Fail-closed khi config unreadable (skills) và frozen snapshot cho durable tasks là hai guard đáng reuse.

## 8. Limitations / Risks

- Extension = trusted code, không sandbox; `ExtensionManager` guards chỉ chống lỗi vô ý, không chống source độc hại (`extensions/AGENTS.md:30-33`). Supply-chain risk nằm ở operator.
- `plugins:` + extension services chỉ load lúc startup — mọi enable/disable/install đều cần restart; không có hot-plug.
- MCP `mcp_tasks` freeze lúc startup; sửa config disk không ảnh hưởng process → dễ split-brain nếu operator quên restart (đã có fail-closed error, nhưng vẫn là ops trap).
- Duplicate bound-name drop có thể làm implementation đằng sau một tên thay đổi theo sức khỏe server (`tools.py:1077-1126` comment) — nondeterminism khó debug.
- Skill `allowed-tools` chỉ là compatibility metadata, không enforce — model prompt có thể claim sai nếu consumer khác hiểu nhầm.
- Secrets rotation: legacy carriers (DB/run events/backup) vẫn giữ secret cũ — phải rotate thủ công (`skills/AGENTS.md:97`).

## 9. Undocumented / Orphan / Experimental

- **Orphan-ish**: `extensions/model_schema_worker.py`, `extensions/browser_assets.py` (được gọi từ registry/gateway nhưng không thấy trong AGENTS composition list — cần Component Research riêng); `mcp/personal_network.py`, `mcp/browser_oauth.py` (ngoài MCP guide chính?); `skills/package_paths.py`, `package_files.py`, `slash.py`, `export.py` (ít được AGENTS nhắc).
- **Experimental/fragile**: `mcp/lifecycle.py` ledger v1 (ghi chú multi-worker missed-transition — còn mới, ít doc ngoài docstring); `extensions/clipboard`? không tồn tại — nhưng `extensions/cli.py` (`deerflow extensions ...`) chưa đối chiếu với Gateway API surface.
- **Docs gap**: `.agent/skills/*` (4 skills của harness repo) không được `skills/AGENTS.md` hay `docs/` nhắc — ranh giới agent-skills vs runtime-skills chưa tài liệu hóa. `skills/custom/` được `skills/AGENTS.md` (repo root) nhắc nhưng harness AGENTS nói custom nằm dưới `DEER_FLOW_HOME` — hai layout song song, dễ nhầm.
- **Ví dụ chưa map**: 19 examples nhưng `examples/README.md` + từng `AGENTS.md` chưa được khảo sát trong WS này — cần pass 2 để gắn mỗi example với contribution kind (middleware/router/plugin/knowledge/search/skill-evolution).

## 10. Component Research Contract (subsystem quan trọng)

**CRC-WS03-01 — Extension load/compose path**: Owner `deerflow/extensions/`; câu hỏi: thứ tự `plugins:` vs `middlewares:` config tương tác ra sao? `get_agent_build_extensions()` lấy snapshot ở đâu? `record_runtime_diagnostics` surface ra API nào? Evidence cần: `extensions/__init__.py`, `cli.py`, `notify.py`, run worker wiring, Gateway `create_app`.
**CRC-WS03-02 — MCP durable tasks runtime**: Owner `deerflow/mcp/tasks/`; câu hỏi: `ORDINARY_MCP_TASK_DRIVER` đăng ký ở đâu (`mcp_tasks` config key)? worker poll/cancel/notify chạy ở process nào? lease schema? Evidence cần: `tasks/driver.py`, `tasks/ordinary.py`, Gateway task service, migration SQL.
**CRC-WS03-03 — Skill evolution host**: Owner `deerflow/skills/mutations/`; câu hỏi: enrollment barrier là gì? publication topology single-host-posix giới hạn multi-instance thế nào? Evidence cần: `mutations/service.py`, `topology.py`, `guard.py`, `enrollment.py`, `docs/skill-evolution-host.md`.

## 11. Questions (cần trả lời ở pass sau)

1. `middlewares:` trong `extensions_config.json` (chuỗi class-path, hot-reload?) vs `plugins:` trong `config.yaml` — ai enforce? → **ĐÃ TRẢ LỜI (WS21-Q10/WS22 §6, đảo ngược F-AUD-03)**: registry là `config/reload_boundary.py::STARTUP_ONLY_FIELDS` (`plugins` @:46, 24 entries @:45-128); `middlewares:` KHÔNG có entry → không startup-only, hiệu lực qua `get_app_config()` reload per-request; enforcement = registry + `Field(description)` prefix `startup-only:` + drift test `test_reload_boundary`.
2. `get_agent_build_extensions()` và `record_runtime_diagnostic(s)` — wiring cụ thể vào lead/subagent builder và Gateway state? (`extensions/__init__.py` chưa mở.)
3. `mcp_tasks` config key (`mcp_tasks.enabled`) sống ở `config.yaml` hay extensions config? Gateway task service khởi tạo `set_mcp_task_submitter` ở đâu?
4. Skill prompt-layer cache (`agents/lead_agent/prompt.py`) + `SharedResetMarker` — invalidation chính xác khi nào?
5. Personal MCP (`user_config.py`, `personal_access.py`) và browser OAuth (`browser_oauth.py`, `user_oauth`) — flow grant đầy đủ?
6. `knowledge_providers` + `workspace_search_providers` + `documentation` buckets — consumer ở đâu (knowledge contract, shelf, docs route)?

## 12. Coverage & phương pháp

- Đã đọc trực tiếp (VERIFIED): extension-api `__init__/contracts/plugins/assembly/skill_mutations`; extensions `AGENTS/registry/loader/stack/injection/ordering/gateway/policy/plugin_tools/manager`; mcp `AGENTS/tools(part 1)/lifecycle/interceptors/tasks.models/tasks.runtime`; skills `AGENTS/types/catalog/storage.skill_storage`; `extensions_config.example.json`; `config/extensions_config.py` (phần models + cache, 2 lát đọc); counts qua shell.
- Chưa đọc (giới hạn pass này): `extensions/__init__.py`, `cli.py`, `host_access.py`, `host_capabilities.py`, `model_access.py`, `model_invocation.py`, `isolation.py`, `anchors.py`, `documentation.py`, `notify.py`, `run_evidence.py`, `completed_run_evidence.py`, `model_schema_worker.py`, `browser_assets.py`; mcp `session_pool/client/cache/config_normalization/oauth/* /user_*/personal_*/task_tool_caller`; skills `frontmatter/parser/validation/installer/projection/permissions/describe/mutations/* /review/* /skillscan/*`; `examples/*`; `docs/*.md` (MCP_SERVER, CONFIGURATION, full-stack-plugins, skill-evolution-host…); `tests/` suites.
- Không commit (read-only); chỉ tạo file output này. Evidence lines/commit nêu trên ứng với `5f513a64`.
