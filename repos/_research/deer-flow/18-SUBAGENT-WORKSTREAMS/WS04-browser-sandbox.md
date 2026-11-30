# WS04 — Browser Automation, Sandbox, Code Execution — DeerFlow Master System Atlas

- Snapshot: repo `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (main), verified `git rev-parse HEAD` = 5f513a6 (read-only; no pull/checkout).
- Scope: mọi browser/session/sandbox/filesystem/code-exec implementation trong backend + `extension_test_fixtures/` + `examples/` liên quan. Không sửa code, không tích hợp, không side-effect ngoài (không chạm browser profile thật).
- Evidence levels: A = đọc trực tiếp file+lines; B = grep/glob/log; C = suy luận có đánh dấu.

## L0 — Bối cảnh hệ thống (A)

- DeerFlow backend = LangGraph harness (`backend/packages/harness/deerflow/`) + Gateway FastAPI (`backend/app/gateway/`) + providers cộng đồng (`deerflow/community/*`). Sandbox là execution/filesystem boundary cho agent: virtual `/mnt/user-data/{workspace,uploads,outputs}`, `/mnt/skills`, `/mnt/acp-workspace` (sandbox/AGENTS.md L20-33; tools.py L782-846 `replace_virtual_path`).
- Hai mặt "browser" khác nhau hoàn toàn: (1) agentic browser automation nội bộ (Playwright, stateful per-thread) tại `community/browser_automation/`; (2) stateless delegated render/fetch qua Browserless/Crawl4AI/Jina… (`community/browserless/`, `crawl4ai/`, …). Không nhầm với frontend `artifactPreviews` browser contract của extension Office preview.
- Code-exec = `bash` tool qua `Sandbox.execute_command` + filesystem tools (`ls/glob/grep/read_file/write_file/str_replace`) qua cùng `Sandbox` interface (sandbox/sandbox.py L64-316; sandbox/tools.py L2931+, L3025+).

## L1 — Kiến trúc tổng thể (A/B)

```
Agent tools ── browser_navigate/snapshot/click/type/get_text/back/screenshot/close ──> BrowserSessionManager (process-local, keyed thread_id) ──> BrowserSession ── private Playwright loop + SOCKS5 egress proxy ──> Chromium (headless | CDP-attached)
Gateway REST/WS ── POST /api/threads/{id}/browser/navigate + WS /api/threads/{id}/browser/stream ──> cùng session (navigate_and_capture, acquire_session)
web_fetch / web_capture ──> BrowserlessClient (HTTP) ──> Browserless service (không qua BrowserSession)
bash/ls/glob/grep/read_file/write_file/str_replace ──> SandboxMiddleware (acquire/lease/prewarm/network approval) ──> SandboxProvider.acquire ──> Sandbox.execute_command / file ops
Providers: local (host FS) | aio (docker/apple-container/remote pod) | boxlite/boxd/e2b/tenki/opensandbox/vefaas (community) — chung Sandbox/SandboxProvider interface + shared pieces (identity, lease, env_policy, download)
Artifacts: outputs_path per-thread; browser frames ẩn `.browser-frames/`; screenshot no-overwrite publish
```

## L2 — Browser automation nội bộ (Playwright, stateful) (A)

- Entry: `backend/packages/harness/deerflow/community/browser_automation/__init__.py` L1-51 exports session + 8 tools + `navigate_and_capture/validate_browser_url/resolve_browser_egress`.
- Session: `session.py` L228-1148:
  - `_PlaywrightLoopThread` L228-260: private daemon loop; mọi Playwright op marshal qua `loop.run()` vì object affine với loop tạo ra nó (L1-12).
  - `BrowserSession` L302-945: `_ensure_page` L408-467 (reuse context sau khi page đóng giữ cookies/storage L414-423; CDP-attach reuse default context L433-456; launched browser `new_context(viewport, device_scale_factor=2)` L458-467); `_SNAPSHOT_JS` L42-77 (stamp `data-df-ref`, cap 200 element); `_CLICK_TIMEOUT_MS=8000` L130, `_POST_CLICK_LOAD_TIMEOUT_MS=3000` L133; live screencast on-demand JPEG `_LIVE_FRAME_JPEG_QUALITY=85` L134 (`_start_screencast` L779-796 ghi rõ không dùng CDP screencast liên tục vì tốn GPU).
  - `BrowserSessionManager` L947-1129: keyed `thread_id or "default"`, `_DEFAULT_MAX_SESSIONS=32` L142, `_DEFAULT_IDLE_TIMEOUT_S=1800s` L143; pin/unpin refcount cho tool + Live lease L384-406; evict idle/LRU, admission hard-bound `BrowserSessionCapacityError` L1006-1007; `get_session` enforce `ensure_browser_worker_compatibility` + `allow_unguarded_cdp` gate L981-996.
  - Multi-worker fail-closed: `_WORKER_COUNT_ENV_VARS=(GATEWAY_WORKERS, WEB_CONCURRENCY)` L154, `browser_multi_worker_error()` L174-188, vì session process-local không có thread affinity.
- Egress: `egress.py` L1-256 — `BrowserEgressProxy` SOCKS5 loopback-only CONNECT, resolve 1 lần qua `EgressResolver`, `_RESOLVER_EXECUTOR=8 workers` + semaphore L60-61, `_RESOLVE_TIMEOUT_S=15`, `_CONNECT_TIMEOUT_S=15`; DNS chạy trên bounded executor riêng tránh starve Playwright loop (AGENTS.md L7-11).
- Request guard: `session.py _install_request_guard` L511-541 — route `**/*` trên context, abort `blockedbyclient`; CDP-attach cố ý KHÔNG cài guard + warn log L442-450.
- Tools: `tools.py` L1-561 — 8 tools (`browser_navigate L312`, `snapshot L341`, `click L354`, `type L375`, `get_text L404`, `back L418`, `screenshot L514`, `close L551`); launch config canonical luôn đọc từ `browser_navigate` L126-138; SSRF `validate_browser_url`/`resolve_browser_egress` L164-198 dùng `validate_public_http_url` + `allow_private_addresses` opt-out; step screenshot JPEG q80 vào hidden `.browser-frames/` + inline `additional_kwargs["browser_view"]` + `artifacts` L219-267; `browser_screenshot` PNG no-overwrite qua hardlink `O_EXCL` + inode samestat check L456-512; `navigate_and_capture` L270-309 dùng chung pipeline cho Gateway router.
- Gateway surface: `app/gateway/routers/browser.py` L1-534 — `POST .../navigate` (owner_check + require_existing + `threads:write`, L81) + WS `/stream` L214 (cookie→user, WS-CSRF origin check L150-186, yêu cầu `THREADS_WRITE` L244, strict owner L259, seed URL sync L489-497, input coalesce move/wheel L401-440, SSRF lại cho client navigate L465-472); `browser_capability.py` L37-64 gate: tool configured + single-worker + cdp guard + playwright installed; `ensure_browser_runtime_available` fail startup L67-72; shutdown đóng sessions trong `app.py` L1059-1076.
- Config cổng: browser tools opt-in qua `browser_navigate` tool config (`headless/timeout_ms/viewport/cdp_url/allow_unguarded_cdp/allow_private_addresses`).

## L3 — Delegated browser/fetch (stateless, Browserless & siblings) (A)

- `community/browserless/tools.py` L303-455: `web_fetch` (read-only, readability extract, `deerflow_http_response` artifact) + `web_capture` (screenshot artifact, dedupe `_dedupe_output_name` qua `O_EXCL` placeholder L231-268 — khác hardlink của browser nội bộ). `_validate_backend_base_url` L117-135 yêu cầu `network_isolation_confirmed` cho self-hosted backend vì Browserless tự resolve/redirect trong network của nó. Token qua query/header, redact trong log (`browserless_client.py` L93-115). Timeout chấp nhận cả `timeout_s`/`timeout` (L72-84).
- Siblings cùng tên tool `web_fetch` (mutually exclusive theo config): `crawl4ai/tools.py L136`, `unbrowse L156`, `tavily L121`, `jina_ai L45`, `specstream L155`, `sofya L195`, `infoquest L105`, `exa L147`, `groundroute L175`, `firecrawl L135`, `fastcrw L126` (B-grep). Chọn provider = chọn implementation của cùng contract tên.
- `community/crawl4ai/` (tools + client), `community/browserless/browserless_client.py` L85-100+ (`_open_client` build httpx off-loop + cancel-safe L59-82) là mẫu blocking-I/O discipline.

## L4 — Sandbox interface + middleware + lifecycle (A)

- Interface: `sandbox/sandbox.py` L64-316 — `execute_command(command, env, timeout)` + `execute_command_in_scope` + file ops (`read_file/download_file/list_dir/write_file/glob/grep/update_file`) + tri-state `persistent_shell_sessions` (None=fail-closed, AIO True, per-call exec False, L72-87) + `lark_cli_broker` (default False, AIO None-attested L89-101) + `artifact_root` cho confined snapshot.
- Provider: `sandbox/sandbox_provider.py` L18-380 — `acquire/get/get_scoped/release`, `acquire_async` off-loop L81-90, `sync_agent_skills`, network policy hooks (`sandbox_network_mode/consume/deny/decide` L163-206), singleton có race-safe install + orphan shutdown (L264-300), `hold_sandbox_shutdown_ownership` cho Gateway drain L233-250.
- Middleware: `sandbox/middleware.py` L59-722 — lazy (default) vs eager acquire; prewarm (`start_sandbox_prewarm` trong `abefore_model` L467-473); lease owner per-execution (`ensure_sandbox_lease_owner`); authz `sandbox:execute` trước acquire (L287-299, L403-410); skill projection (`_prepare_agent_skill_projection` L98-135, subagent không rebuild); network allowlist approval card (`_network_approval_result` L673-722, non-interactive auto-deny L645-647); `wrap_tool_call/awrap_tool_call` persist `sandbox_id` qua Command update L604-650.
- Shared pieces: `lease.py` L1-60+ (execution lease vs cross-instance ownership lease; `run_sync_lifecycle_operation` drain-after-cancel); `identity.py` (`derive_sandbox_scope_token` — đổi output orphan container); `acquire_serialization.py` (`AcquireSerializer`); `env_policy.py` (`build_sandbox_env` scrub credential); `download.py` L1-39 (caller chỉ tighten limit, `read_download_stream` fail EFBIG mid-stream + close); `artifact_snapshot.py` L1-80+ (POSIX descriptor-confined snapshot qua command transport, O_NOFOLLOW, digest check); `command_scope.py`, `overwrite.py`, `prewarm.py`, `path_patterns.py`, `read_file_contract.py`, `search.py`, `remote_list_dir.py`, `remote_search.py`; `file_operation_lock.py` (same-path write serialization theo `(sandbox.id, path)`).
- Security/tools layer: `sandbox/security.py` L1-29 (`is_host_bash_allowed`, messages); `sandbox/tools.py` L1-3506+ — path families (`/mnt/user-data` full, `/mnt/skills`+`/mnt/acp-workspace` read-only, custom mounts), `validate_local_tool_path` L1047-1105, traversal rejection L1033-1044, Windows-portable guard, host→virtual masking L890-963, bash command scanner (absolute-path/`$VAR/`/`~user/`/file:///`..`/CDPATH/PWD-rebind/awk-exemption L83-124 + L1170-2082), `bash` tool L2931-3022 (local provider từ chối host bash với `LOCAL_HOST_BASH_DISABLED_MESSAGE` L2952), filesystem tools `ls/glob/grep/read_file/write_file/str_replace` L3025+ (read-only regular file, append ngoại lệ, atomic publish, line-ending preservation, truncated search flag).

## L5 — Providers (A/B)

| Provider | Files (A-glob) | Shell/exec | Ghi chú evidence |
|---|---|---|---|
| local | `sandbox/local/local_sandbox_provider.py`, `local_sandbox.py`, `list_dir.py`, `lease.py`, `identity.py` | fresh `subprocess.run([shell,-c])` mỗi call; shell discovery bash→sh→powershell/cmd fallback (`local_sandbox.py` L879-941); cmd-only fallback có `cwd` | per-thread `LocalSandbox` LRU 256 (`provider.py` L33-64); `uses_thread_data_mounts=True`; `supports_agent_skill_isolation = not is_host_bash_allowed()`; host bash bị gate ở tool layer |
| aio | `community/aio_sandbox/` 17 files (provider, sandbox, backend, local_backend, remote_backend, quarantine, network_proxy, command_cleanup, ownership/*) | persistent PTY shell (`AGENTS.md` L57-58 `persistent_shell_sessions=True`); `exec < /dev/null` cho fresh bash | container provider (docker/apple-container/remote pod qua provisioner); ownership lease redis/memory; quarantine/generation fence; restricted network + sidecar; xem `aio_sandbox/AGENTS.md` L1-107 |
| boxlite | `community/boxlite/{provider.py,box.py}` | loop-affine box handles (cùng pattern private loop như browser — `session.py` L8) | `provider.acquire` L410, `box.execute_command` L178 |
| boxd | `community/boxd_sandbox/` | `BoxdSandbox.execute_command` L287; provider L130/L372 | `WarmPoolLifecycleMixin` |
| e2b | `community/e2b_sandbox/` | `E2BSandbox.execute_command` L161, `persistent_shell_sessions=False` L61, `artifact_root` L116 | per-call exec |
| tenki | `community/tenki/` | `TenkiSandbox.execute_command` L265 | virtual prefix map dưới home dir (search root trap — sandbox/AGENTS.md L86-88) |
| opensandbox | `community/opensandbox/` | `execute_command` L277 | tương tự per-call |
| vefaas | `community/vefaas_sandbox/provider.py` | provider L269, acquire L938 | `_TrackedVeFaaSSandbox` L185 |
| crawl/fetch-only | `crawl4ai/fastcrw/firecrawl/jina_ai/...` | không phải sandbox | chỉ cung cấp `web_fetch` |

- Cross-link: mọi remote provider reuse `derive_sandbox_scope_token`, `AcquireSerializer`, `WarmPoolLifecycleMixin`, ownership store (`sandbox/AGENTS.md` L105-110). Docker/provisioner: `docker/AGENTS.md` L10 (WS route trước threads location), `docker-compose-dev.yaml` provisioner profile, `dev-entrypoint.sh` tạo `/app/backend/sandbox` + reload-exclude.

## L6 — Artifacts & filesystem outputs (A)

- Outputs per-thread qua `thread_data.outputs_path`; browser frames ẩn `.browser-frames/` (`constants.BROWSER_FRAMES_DIRNAME`) không lọt workspace-changes review; `browser_screenshot` no-overwrite (`outputs/foo.png` → `foo-1.png`…) qua `output_name_candidates`; Browserless capture dedupe tương tự nhưng bằng placeholder reservation. Office preview (`examples/deerflow-extension-office-preview/`) dùng host `artifactPreviews` browser contract — liên quan ở mức "browser render artifact", không dùng Playwright session.
- `extension_test_fixtures/browser_asset_gateway.py` (A-read L1-34): loopback-only probe, asset registry + synthetic identity — fixture cho browser asset pipeline, không phải automation.
- `examples/deerflow-extension-workflows/verify_browser.mjs` (B-glob): browser verify script cho workflow extension.
- Không có `samples/` trong repo (glob `samples/**/*` = empty) (B).

## L7 — Cross-system: browser↔agent↔sandbox↔artifacts (A/C)

- browser↔agent: tool loop navigate→snapshot[ref]→click/type→snapshot; snapshot ref thay CSS selector; live WS + agent cùng session (poll 1s sync URL/tabs `routers/browser.py` L383-399); tool push settled frame sau capture.
- browser↔sandbox: tách biệt — browser ghi thẳng outputs qua Gateway paths, không qua `Sandbox` API; sandbox `bash` không điều khiển browser; SSRF policy hai lớp (tool validate + egress proxy / backend isolation confirm).
- sandbox↔artifacts: mọi file agent thấy đều qua mount table; error masking host→virtual; snapshot/download bounded; write atomic + symlink/metadata preserve.
- agent↔sandbox: middleware lease/projection/network-approval; subagent share lead sandbox view; fork-restore không release parent warm sandbox.

## L8 — Undocumented / orphan / experimental (B/C — cần verify sâu)

1. `community/unbrowse/`, `specstream/`, `sofya/`, `tenki/` (fetch/sandbox ít tài liệu, chỉ có provider AGENTS cho tenki? — glob cho thấy `tenki/` không có AGENTS.md riêng trong danh sách limit; đánh dấu undocumented tương đối).
2. `web_fetch` nhiều implementation cùng tên — cơ chế chọn provider (config `tools:`) nằm ngoài WS04, dễ gây nhầm "orphan" nếu chỉ grep tên tool.
3. `browserless` `DEFAULT_BASE_URL=http://localhost:3032` + `network_isolation_confirmed` — self-hosted không confirm = refuse (fail-closed, có thể gây ngạc nhiên vận hành).
4. CDP-attach (`cdp_url + allow_unguarded_cdp`) = experimental/high-trust: mất SSRF guard, multi-worker vẫn refuse; tài liệu nằm rải rác trong code comment hơn là guide.
5. `lark_cli_broker` tri-state + provisioner attestation (sandbox.py L89-101) — broker sidecar pattern mới, ít cross-ref.
6. `artifact_snapshot.py` POSIX protocol — chỉ remote provider dùng; local không cần; custom provider chưa declare `artifact_root` = unsupported (có thể coi là experimental surface).
7. Không phát hiện `selenium/puppeteer` implementation — Playwright là backend duy nhất (grep B). `frontend` live panel + `docker/nginx` WS routing thuộc WS khác, chỉ chạm biên.

## Component Research Contract (cho WS khác/agent khác dùng lại)

- Input: thread_id + tool config (`browser_navigate` extras) + `Sandbox`/`SandboxProvider` interface + outputs_path.
- Output: PageSnapshot{[ref] role: name} + JPEG progress frames / PNG deliverable; CommandOutput + file artifacts.
- Guards (bắt buộc): SSRF validate + egress pinning (browser nội bộ) / backend isolation confirm (delegated); `sandbox:execute` authz; `(user_id,thread_id)` identity; owner_check cho Gateway browser; single-worker cho browser nội bộ; bounded download/screenshot/publish.
- Reuse: `validate_browser_url/resolve_browser_egress` cho mọi đường lái browser; `get_sandbox_provider/acquire_async/lease_manager` cho mọi exec; `replace_virtual_path/mask_local_paths_in_output` ở boundary; `publish_bytes_atomically/output_name_candidates` cho artifact.
- Cấm: gọi Playwright/shell trực tiếp ngoài session/sandbox adapter; dùng CDP-attach ngoài local trusted; treat `persistent_shell_sessions=True` evidence như fresh-shell.

## Tài liệu tham khảo (A — file+lines+commit)

- `backend/packages/harness/deerflow/community/browser_automation/session.py` L1-1148 (private loop, session, manager); `tools.py` L1-561; `egress.py` L1-256; `AGENTS.md` L1-24; `__init__.py` L1-51.
- `backend/app/gateway/routers/browser.py` L1-534; `app/gateway/browser_capability.py` L1-72; `app/gateway/app.py` L19/L1059-1076/L1424-1425 (mount + shutdown).
- `backend/packages/harness/deerflow/community/browserless/tools.py` L1-455; `browserless_client.py` L1-120+.
- `backend/packages/harness/deerflow/sandbox/` — `sandbox.py` L64-316, `sandbox_provider.py` L18-380, `middleware.py` L59-722, `tools.py` L2931+ (bash) L3025+ (fs), `security.py`, `download.py`, `artifact_snapshot.py`, `lease.py`, `AGENTS.md`.
- `backend/packages/harness/deerflow/community/aio_sandbox/AGENTS.md` L1-107; `backend/extension_test_fixtures/browser_asset_gateway.py` L1-34; `examples/deerflow-extension-office-preview/` (artifactPreviews contract + playwright e2e trong README L131-137); `examples/deerflow-extension-workflows/verify_browser.mjs`.
- Git: browser `4cd47819a, d50cbf8dc, 15433dda2, 47d8ff13b, 57d946b73`; sandbox `8e5a1202c, 2bbb362db, 579b12bbe, ca134bbfb, 9157cf129` (B-log).
