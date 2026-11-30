# WS13 — Sandbox providers deep (AIO + local + remaining pool) @ 5f513a64

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a6` (read-only; không sửa code, không side-effect).
- Phạm vi WS13: `sandbox/aio` implementation body + lifecycle + config + dependency. WS12 báo `0/15` cho `sandbox/aio` nên vét từ interface → local → AIO → các provider còn lại.
- Ranh giới với WS04 (execution) / WS09 (authz): WS13 chỉ ghi implementation body, lifecycle, config, dependency. Authz decision body thuộc WS09; agent-loop/tool orchestration thuộc WS04. Ở đây chỉ ghi điểm chạm (gate call-site + chữ ký).

## 1. Interface lõi (`backend/packages/harness/deerflow/sandbox/`)

### 1.1 `sandbox/sandbox.py` (L1–316)
- `CommandOutput(str)` L45–61: `str` + `exit_code`; `__getnewargs__` giữ pickle/copy.
- `_validate_extra_env()` L18–42 + `_ENV_NAME_PATTERN` L15: POSIX rule `^[A-Za-z_][A-Za-z0-9_]*$`; local dùng `subprocess.run(env=...)`, AIO dùng structured `bash.exec env`, e2b dùng SDK `envs`.
- `Sandbox` ABC L64–316:
  - `persistent_shell_sessions: bool|None = None` L87 (tri-state, fail-closed; AIO=`True`, per-call exec providers=`False`).
  - `lark_cli_broker: bool|None = False` L101; `artifact_root: str|None` L70 (remote snapshot root; custom provider chưa khai báo root thì unsupported).
  - `supports_command_cancellation=False` L103; `cancel_command_scope()` L114–116 (legacy giữ behavior).
  - abstract: `execute_command` L123–159 (env/timeout), `read_file` L194, `download_file` L214 (max_bytes enforced lúc đọc, lỗi `EFBIG`/`OSError` duy nhất), `list_dir` L244 (missing → raise, không `[]`), `write_file` L264, `glob` L275 + `truncated`, `grep` L291 + `truncated`, `update_file` L309.
  - `execute_command_in_scope()` L161–176 default pass-through; `release_command_scope()` L178; `resolve_access_control_path()` L182 (provider map `/mnt/user-data` về home dir phải map ngược cho disabled-skill filter).

### 1.2 `sandbox/sandbox_provider.py` (L1–380)
- `SandboxProvider` ABC L18–207:
  - flags: `uses_thread_data_mounts=False` L21, `needs_upload_permission_adjustment=True` L22, `supports_agent_skill_isolation=False` L26, `supports_lazy_agent_skill_isolation=False` L28.
  - `requires_eager_agent_skill_sync()` L33 (no-op, in-memory); `get_scoped()` L131 fail-closed khi không có identity-aware lookup.
  - `acquire/acquire_async` L73–89, `get` L123, `release` L148, `reset` L156; `sync_agent_skills(+_async)` L91–120 (bind-mount = no-op, upload-based override).
  - network policy surface L163–206: `sandbox_network_mode()` (`open` default), `..._ttl` (300s), `consume/deny/decide_network_policy_events(+_async)` (default empty/False).
- Singleton registry L209–380: `_provider_lock` chỉ guard swap ref; callback/plugin (`resolve_class(config.sandbox.use)`) chạy ngoài lock; `_host_shutdown_owners` + `hold_sandbox_shutdown_ownership()` L234; `get_sandbox_provider()` L264 (race → orphan `shutdown()` tránh leak, issue #3721); `reset/shutdown/set` L303–380 (shutdown fail → giữ lại retry được).

### 1.3 `sandbox/identity.py` (L1–43)
- `derive_sandbox_scope_token(*, user_id, thread_id)` L26: `sha256(f"{user_id}:{thread_id}")[:16]`; contract bất biến (separator/encoding/digest/case/len) — đổi là breaking migration (AIO/E2B/BoxLite/Tenki/OpenSandbox dùng token tìm container/VM). `is_sandbox_scope_token()` L41 shape-check.

### 1.4 `sandbox/exceptions.py` (L1–138)
- `SandboxNotFoundError` (+sandbox_id), `SandboxRuntimeError`, `SandboxCommandError` (truncate command 100 chars), `SandboxFileError/Permission/NotFound`, `SandboxCapacityExceededError` (`CODE`, retryable + `retry_after_seconds`), `SandboxAuthorizationError` (role-deny → ToolMessage thân thiện, RFC §9).

### 1.5 `sandbox/lease.py` (L1–864) — process-local execution lease
- Phân biệt: ownership lease (cross-instance, ai được reap) vs `SandboxLeaseManager` (ai trong process còn dùng client; chỉ release khi local count = 0).
- `run_sync_lifecycle_operation()` L60: shield + drain worker sau cancel; `_drain_task_after_cancellation()` L45.
- `SandboxClientLease` L90 (`release/run_sync`); `acquire_sandbox_lease()` L111 (`owner_prefix:uuid`, `release_on_last`).
- `SandboxLeaseManager` L180: serializer per user/thread key (`AcquireSerializer`), `_bindings_by_owner/_owners_by_sandbox/_release_pending/_teardowns/_observations`; `acquire/reuse_or_acquire(+_async)`, `retain(+_async)`, `cancel(+_async)`, `release(+_async)`, `reserve_idle_teardown()` (exclude holder không giữ metadata lock qua IO).
- Registry `get/discard_sandbox_lease_manager()` L737–766 (key `id(provider)`).
- Context keys L30–42: `sandbox_lease_owner_id`, `sandbox_command_scope_id`, prewarm keys; helpers `ensure/read/cancel/release...lease_async` L780–864 (import provider lazy để run không-sandbox khỏi init provider).

### 1.6 `sandbox/acquire_serialization.py` (L29–224)
- `AcquireSerializer[KeyT]` per-key serializer (`hold/hold_async`, executor riêng); `close()`; dùng bởi lease manager + provider acquire paths.

### 1.7 `sandbox/middleware.py` (L1–722) — lifecycle trong agent loop (điểm chạm WS04)
- `SandboxMiddleware(lazy_init=True)` L72: `before_agent/abefore_agent` (authz gate eager: deny → skip eager, policy-scoped thì raise; acquire/retain + `sync_agent_skills` + rollback release khi sync fail), `abefore_model` prewarm trigger, `after_agent/aafter_agent` (fork-restored không release; prewarm-cleanup fence), `wrap/awrap_tool_call` (persist `sandbox_id` qua `Command(update)`, network-approval card khi `allowlist`).
- Network policy: `_NETWORK_POLICY_DECISIONS={deny,allow_temporary,allow_sandbox}` L45; non-interactive/subagent → auto-deny.

### 1.8 `sandbox/prewarm.py` (L1–243)
- Chỉ AIO + veFaaS (`_PREWARM_PROVIDER_SUFFIXES` L32). `should_prewarm_sandbox()` L83 (code fence/path/command/traceback regex). `SandboxPrewarm` (permit budget per provider, `acquire/claim/_cleanup/close`); `start/claim/close_sandbox_prewarm*` L211–243.

### 1.9 `sandbox/tools.py` (điểm chạm execution; body tool thuộc WS04)
- Helpers virtual→actual: skills (`_resolve_skills_path` L380, disabled-skill filter + `resolve_access_control_path`), ACP workspace (`_resolve_acp_workspace_path` L557), custom mounts (L454–500), thread mappings (L782–864), `mask_local_paths_in_output` L890, `validate_local_tool_path` L1047.
- `ensure_sandbox_initialized*` mutate `runtime.state["sandbox"]`; middleware wrap thành `Command(update)` (ghi trong middleware L542–555).

### 1.10 Shared pieces còn lại
- `sandbox/security.py`: `is_host_bash_allowed()`, `build_sandbox_env()` (dùng bởi local `execute_command`).
- `sandbox/env_policy.py`: scrub credential thừa kế + layer `sandbox.environment` + per-request secrets.
- `sandbox/download.py`: `download_limit/read_download_stream`, bound khi đọc.
- `sandbox/command_scope.py`: `COMMAND_OWNER_ENV`, `command_lock/current_command_scope`, cancel scope.
- `sandbox/path_patterns.py`, `search.py`, `read_file_contract.py`, `remote_list_dir.py`, `remote_search.py`, `artifact_snapshot.py`, `file_operation_lock.py`, `overwrite.py`: shared cho remote providers (split `split_file_lines` thay vì `splitlines`, NUL-framed listing, alias/case-collision check, atomic publish).
- `sandbox/local/list_dir.py`: local `ls` dùng chung.

## 2. Local provider (`sandbox/local/`)

### `local/local_sandbox_provider.py` (L1–604)
- `LocalSandboxProvider(SandboxProvider)` L36: `uses_thread_data_mounts=True`; `supports_agent_skill_isolation` là property L75 (True khi host-bash bị cấm; unreadable config → False fail-closed).
- ID: `local` (generic singleton, thread=None) vs `local:{user}:{thread}` L318–329; `_key_from_sandbox_id` L322.
- `acquire()` L456: generic singleton hoặc per-thread LRU (`OrderedDict`, cap `DEFAULT_MAX_CACHED_THREAD_SANDBOXES=256` L33); rebuild khi mappings đổi, giữ `_agent_written_paths`; `_evict_until_within_cap_locked` L538.
- Mounts: static (`_setup_path_mappings` L120: public skills RO + `sandbox.mounts`, reserved prefixes `/mnt/skills/*`, `/mnt/user-data`, `/mnt/acp-workspace`; host_path missing → ERROR #3244) + per-thread (`_build_thread_path_mappings` L332: `/mnt/user-data{,/workspace,/uploads,/outputs}`, `/mnt/acp-workspace`, thread skill projection root hoặc category mounts public/custom/legacy/integrations).
- `get()` L552 (cache-hit promote LRU), `release()` L575 no-op (giữ `_agent_written_paths`), `reset/shutdown()` L586–604 drop cache + `_singleton` alias.
- Env: `_load_sandbox_environment()` L100 (`sandbox.environment`, `$VAR` đã resolve, fail → `{}`).

### `local/local_sandbox.py` (L1–1100+)
- `LocalSandbox(Sandbox)`: `persistent_shell_sessions=False` L390 (fresh `subprocess.run([shell,-c])` mỗi call); `supports_command_cancellation = os.name=="posix"` L364.
- Shell detect `_get_shell()` L871 (`zsh/bash/sh`, Windows: pwsh/powershell/cmd; MSYS guard `MSYS2_ARG_CONV_EXCL` L414).
- `execute_command()` L895: validate env, resolve container→host, `DEFAULT_COMMAND_TIMEOUT_SECONDS=600` L39, `build_sandbox_env({**self.environment, **env})`, bounded pipe capture 10MiB (`_BoundedPipeCapture`), timeout → `Exit Code: 124` + background-hint; output reverse-resolve host→virtual; trả `CommandOutput`.
- Path: `_find/_resolve/_reverse_resolve` (containment `commonpath`, symlink-safe, textual-resolve cho `cache:old.txt` trước `:`), read-only mount check, `_is_user_data_path` qua mount table.
- `write_file` atomic (`publish_bytes_atomically`, check write không truncate, giữ symlink/metadata); `read_file` chỉ regular file (FIFO guard `O_NONBLOCK` + fstat); content-translation chỉ cho code path (shebang/suffix), docs/data verbatim (#7461).
- Config liên quan: `sandbox.environment`, `sandbox.mounts`, `sandbox.bash_command_timeout`, `skills.container_path`.

## 3. AIO provider (`community/aio_sandbox/`)

### 3.1 `aio_sandbox_provider.py` (L1–1007+)
- `AioSandboxProvider(WarmPoolLifecycleMixin[SandboxInfo], SandboxProvider)` L214: `supports_agent_skill_isolation=True`, `supports_lazy_agent_skill_isolation=True`.
- Config `_load_config()` L386 (`image/port/container_prefix/idle_timeout/replicas/mounts/thread_data_mounts/environment/max_shell_sessions/max_bash_sessions/required_shell_sessions/network/ownership/stream_bridge/provisioner_url/provisioner_api_key/skills_container_path`); `uses_thread_data_mounts` = override hoặc `isinstance(backend, LocalContainerBackend)` L333; backend chọn ở `_create_backend()` L349 (provisioner_url → Remote, else Local container); `network.mode != open` chỉ local Docker backend (L360).
- ID: `_deterministic_sandbox_id()` L946 = scope token; policy-scoped root-aware `sha256("agent-skills-v2...")[:16]` L963; custom-root `sha256("skills-root-v1...")[:16]` L974; collision guard `_assert_active/warm_identity_available_locked` L984–1007 (`SandboxIdentityCollisionError` L128).
- Ownership cross-instance L481–750: `_publish_ownership` (take + epoch, intent-mark trước epoch), `_claim_ownership(for_destroy)`, `_release/_refresh_ownership` (LAPSED → re-claim; LOST → drop), `_held_teardown_lease` heartbeat giữ `del:` suốt stop, `_adoptable_after_grace` (1 TTL grace chống Redis mất state), `_reconcile_orphans()` L833 (adopt warm pool / replace incompatible / skip live / defer).
- Same-process exclusion L538–600: `_local_teardown` + `_acquire_epoch` (store không exclude chính mình).
- Reaper: lease renewal thread (`_start_lease_renewal`, độc lập idle_timeout) + idle checker (`WarmPoolLifecycleMixin`).
- Shutdown: `shutdown()` admission-first, retryable; Gateway lifespan `hold_sandbox_shutdown_ownership()` → provider bỏ SIGTERM/SIGINT, giữ SIGHUP fallback (AGENTS.md).
- Lark broker: `provision_lark_cli_runtime/broker` plumbing qua `create()`; broker-capability unknown → fail-closed (AGENTS.md).

### 3.2 `aio_sandbox.py` (L1–1075+)
- `AioSandbox(Sandbox)`: `persistent_shell_sessions=True` L97, `artifact_root=/mnt/user-data` L98, `supports_command_cancellation=True` L99; `lark_cli_broker` tri-state (None default unattested → fail-closed, L121).
- Transport: `agent_sandbox` SDK `Sandbox` client + `httpx` (600s, `trust_env` qua `sandbox_http_trust_env`), headers control-plane tách khỏi command env.
- Legacy shell path: 1 implicit PTY shell + `no_change_timeout=max(600,ceil(T+5))` + `hard_timeout`; corruption (`ErrorObservation` signature) → rotate sang explicit session; missing-session 404 → recreate 1 lần; transport timeout → `Error ... outcome is unknown` không retry.
- Env path: `bash.exec` API fresh transient session per-call (secret không persist, không chia sẻ cwd/venv giữa calls); image <1.9.3 thiếu `/v1/bash/*` → fail-fast `_BASH_EXEC_UNSUPPORTED_ERROR` L44 (#3921).
- Scoped concurrency: `execute_command_in_scope()` L616 — mỗi scope 1 server-side shell session + per-scope lock; env-command giữ thêm `_bash_slots` semaphore; `release_command_scope()` fence + drain + cleanup session; cancel → `cleanup_command(scope.token)` marker-based, `requires_container_recycle` khi ambiguous/failed-cleanup.
- File ops: `read_file` qua download route (giữ CRLF; EFBIG cho oversize để `str_replace` gate không fail-open); `list_dir` deadline riêng 60s (`_LIST_DIR_TIMEOUT_SECONDS` L882), không ăn `bash_command_timeout`.
- Timeouts consts L857–882: `_DEFAULT_NO_CHANGE_TIMEOUT=600`, `_DEFAULT_HARD_TIMEOUT=600.0`, grace 5s, cleanup/session-create 5s.

### 3.3 Backends
- `backend.py` L1–300: `SandboxBackend` ABC (`create/destroy/is_alive/discover/is_absent/complete_absent_teardown/inspect_runtime/list_running`); `wait_for_sandbox_ready(+_async)` (`GET /v1/sandbox`, monotonic deadline, trust_env); `SANDBOX_LOCAL_PROVIDER_READY_TIMEOUT=60` L32.
- `local_backend.py` (`LocalContainerBackend`, ~1192L+): Docker/Apple Container lifecycle, port reservation, restricted network (internal net + sidecar egress, `network_policy_digest`, per-sandbox proxy), shell-capacity inspect, `consume/deny/decide_network_policy_events`, quarantine/replace fencing.
- `remote_backend.py` (`RemoteSandboxBackend`, L176–532): provisioner CRUD (`_provisioner_create/destroy/is_alive/discover/list`), `is_absent` qua `DescribeSandbox` (accepted-Kill/probe-fail không算 absence), `inspect_runtime`, shell/bash capacity replacement check, Lark broker conflict drop-cache.
- `sandbox_info.py`: `SandboxInfo` (sandbox_id, connection, created_at, `requires_replacement`, policy digest...).
- `ownership/` (`base/memory/redis`): `SandboxOwnershipStore` (`take/claim(for_destroy)/renew→{RENEWED,LAPSED,LOST}/release/owner/close`), `compute_lease_ttl/renewal_interval`, `generate_owner_id`, `resolve/make_..._store`; memory = single-instance, redis = multi-gateway (#4206).
- `quarantine.py` (`SandboxQuarantine`, L18–119): record dir `DEER_FLOW_HOME`, bind generation (containerID/PodUID), `mark/contains/retire(_replaced_generations)`; failed-stop/lease-expiry/restart không clear.
- `network_proxy.py`, `command_cleanup.py`, `local_backend.py` (restricted), `sandbox_info.py`: xem AGENTS.md § Commands/Restricted network.
- Deps: `agent_sandbox` SDK, `httpx/requests`, docker/apple-container runtime, provisioner HTTP (k3s), redis (optional, ownership multi-instance).

## 4. Providers còn lại (đã đọc interface + lifecycle chính; body chi tiết ngoài phạm vi sâu WS13 nhưng đủ đối chiếu)

| Provider | File chính | ID / thread-key | Lifecycle nổi bật | Config/notes |
|---|---|---|---|---|
| e2b | `community/e2b_sandbox/e2b_sandbox_provider.py` (L304+; grep ~60+ defs), `e2b_sandbox.py`, `capacity/` | `_stable_seed/_thread_key(user,thread,?)` L520; scope token identity | create→restore thread files trước register; reuse giữ live content; failed-restore → destroy + giữ capacity; 2 lock domains timeout/ownership không giữ chung; warm sweep ≠ capacity release; renewal + reconciliation threads; shutdown bounded-join + retry | API key qua `provider_credentials.resolve_api_key`; mount upload budget/deadline cooperative; skill clear+upload 1 critical section |
| boxlite | `community/boxlite/provider.py` (`BoxliteProvider`, L203–724), `box.py` | `_sandbox_id(thread,user)` L211 = scope token | private asyncio loop (`_EventLoopThread`), startup recovery chỉ lookup (không create), warm pool mixin, idle checker, `_invalidate_box`, shutdown đóng loop | SDK import lazy (optional extra); recovered adapter giữ `SimpleBox.exec` semantics |
| boxd | `community/boxd_sandbox/boxd_sandbox_provider.py` (`BoxdSandboxProvider`, L130–913), `boxd_sandbox.py` | scope token L284–292; machine name random suffix (name không addressable) | `isolated=True` mọi machine; stopped→conflict (start; file retry 1, command không retry); deadline mọi SDK call (`timeout` + `head -c` cho read stream); release copies share deadline; failed-create cleanup owned (`_close_quietly` + reaper); claims per caller + generation-scoped ID | `_UploadBudget`, `_restore_thread_files`, `_upload_shared_skills/_upload_skills`, `sync_agent_skills`, output sync về host |
| tenki | `community/tenki/provider.py` (`TenkiSandboxProvider`, L106–538), `sandbox.py` | `_sandbox_id` L114 scope token | warm pool mixin, `_invalidate_sandbox`, `_acquiring` fence, orphan terminate, `_close_quietly` + retry pending closes, shutdown-at-exit | client lazy `_get_client` L192, scope resolve L203 |
| opensandbox | `community/opensandbox/provider.py` (`OpenSandboxProvider`, L129–965), `sandbox.py` | `_sandbox_id` L285 scope token | warm pool + retiring set (`_retire`, `_warm_entries_retiring_locked`), capacity reservation (`_create_capacity`), release mirror outputs về host trước park (giữ scope serializer), sync best-effort + atomic publish + alias/case-collision check, `requires_eager_agent_skill_sync` khi remote active/acquire-inflight | validate `use_server_proxy/secure_access/resource/resource_requests` ở startup; deadline 124 chỉ khi `CommandExecError: context deadline exceeded` + không numeric exit |
| vefaas | `community/vefaas_sandbox/provider.py` (`VeFaaSSandboxProvider`, L269+), `client.py`, `README.md` | `_sandbox_id` L606 scope token; TOS mount scoped bởi token (không raw user/thread) | reuse `AioSandbox` data-plane; ownership-fenced pause/snapshot/resume (`claim for_destroy`, verify `deer_flow_provider+sandbox_id`, không pause dirty); startup image precache off-loop (daemon thread, shutdown join); renewal thread + acquire epoch; shutdown retryable trong mirror | SigV4 raw `sk.encode` (parity test `volcenginesdkcore`); creds qua `provider_credentials`; `get/get_scoped` strict in-memory; `DescribeSandbox` confirm-absence trước clear quarantine |

## 5. DF-CAP mapping (WS13 đề xuất; ĐẠT = đã đọc body+test-guide)

| DF-CAP | Status | Evidence |
|---|---|---|
| DF-CAP-SANDBOX-INTERFACE | ĐẠT | `sandbox/sandbox.py` L64–316, `sandbox_provider.py` L18–207, `identity.py` L26–42, `exceptions.py` |
| DF-CAP-SANDBOX-LOCAL | ĐẠT | `local/local_sandbox_provider.py` + `local/local_sandbox.py` + `local/list_dir.py` (§2) |
| DF-CAP-SANDBOX-AIO-LIFECYCLE | ĐẠT | `aio_sandbox_provider.py` (§3.1) + `warm_pool_lifecycle.py` + `ownership/*` + `quarantine.py` |
| DF-CAP-SANDBOX-AIO-EXEC | ĐẠT | `aio_sandbox.py` (§3.2): legacy shell vs `bash.exec` env path, scoped sessions, cancel/cleanup, timeouts |
| DF-CAP-SANDBOX-AIO-BACKEND | ĐẠT | `backend.py` + `local_backend.py` + `remote_backend.py` + `sandbox_info.py` + `network_proxy.py` |
| DF-CAP-SANDBOX-LEASE | ĐẠT | `lease.py` + `acquire_serialization.py` + `middleware.py` + `prewarm.py` (§1.5–1.8) |
| DF-CAP-SANDBOX-E2B | CƠ BẢN ĐẠT (body sâu chưa vét hết ~1600L provider) | AGENTS.md + provider grep L124–1644 + `e2b_sandbox.py`; đủ lifecycle/config, thiếu từng nhánh restore/mount chi tiết |
| DF-CAP-SANDBOX-BOXLITE/BOXD/TENKI/OPENSANDBOX/VEFAAS | CƠ BẢN ĐẠT | AGENTS.md (boxd/e2b/boxlite/opensandbox/vefaas) + provider grep + README; đủ ID/lifecycle/config/deps, thiếu vét từng dòng body |

## 6. Execution flows (rút gọn, phục vụ đối chiếu WS04)

1. Eager: `before_agent` → authz gate → `acquire(owner)` (lease manager serializer per thread-key) → provider `acquire` (deterministic ID → warm reclaim → discover/adopt → create) → `sync_agent_skills` (upload-based) → `runtime.context["sandbox_id"]` + state.
2. Lazy: `before_agent` defer → tool call → `ensure_sandbox_initialized` (authz fresh + prewarm claim) → `reuse_or_acquire_async` → `Command(update sandbox_id)` qua middleware wrap.
3. Release: `after_agent` → `lease.release_async(owner)` → last-holder → `provider.release` (AIO: park warm pool; local: no-op giữ cache; remote: park + output mirror) → provider `shutdown` ở Gateway lifespan (drain runs trước).
4. Cancel: `cancel_async(owner)` → `sandbox.cancel_command_scope/cancel(owner)` → marker cleanup (AIO) / process-group kill (local POSIX).
5. Reaper: idle checker (warm expiry/replicas cap) + ownership renewal + orphan reconcile (grace 1 TTL) chạy độc lập acquire path.

## 7. Reusability facts (cho Miro dùng lại)

- Dùng nguyên được: `derive_sandbox_scope_token` (+ contract bất biến), `AcquireSerializer`, `WarmPoolLifecycleMixin` (+ `DEFAULT_IDLE_TIMEOUT=600/REPLICAS=3/IDLE_CHECK=60`), `SandboxLeaseManager` + context-key helpers, `build_sandbox_env`, `download_limit/read_download_stream`, `slice_file_lines`, `remote_list_dir/parse_*`, `search.*` (ignore-rules/user-data label), `replace_output_path_matches`, `publish_bytes_atomically`, ownership store interface (memory/redis), quarantine record layout.
- Copy-adapt: provider skeleton (`acquire/get(+scoped)/release/reset/shutdown`, `_load_config`, `_thread_key`, `_create_*`, `_reclaim_warm_pool`, `_close_quietly` + pending-close reaper, `_sync_outputs_to_host`), AIO scoped-shell session registry + `cleanup_command` marker, `bash.exec` env-injection pattern (fresh session per secret call), network-policy event surface, prewarm permit/claim/cleanup.
- Config shape reuse: `sandbox.{use,image,port,container_prefix,idle_timeout,replicas,mounts,thread_data_mounts,environment,bash_command_timeout,network{mode,temporary_grant_ttl},ownership,provisioner_url,provisioner_api_key,prewarm,prewarm_max_concurrent}` + `skills.container_path`.

## 8. Limitations / risks ghi nhận

- Local provider không phải isolation boundary khi host-bash mở (`supports_agent_skill_isolation=False`); skill view chỉ enforce khi ManagedBash/host-bash bị cấm.
- AIO `persistent_shell_sessions=True` → bash evidence mặc định untrusted (acceptance `tests_passed` phải degrade UNVERIFIED); env-command cố ý fresh-session nên mất shell state giữa calls.
- Ownership `memory` store single-instance; multi-worker phải `sandbox.ownership.type: redis` + share `DEER_FLOW_HOME`, nếu không peer adopt + idle-destroy lẫn nhau (#4206).
- Remote `get()` cấm I/O (hot path); absence chỉ qua authoritative check (`is_absent/inspect_runtime`); accepted-delete/stopped-container/probe-fail không算 absence.
- Env keys POSIX-only (fail-fast `ValueError`); image AIO <1.9.3 thiếu `/v1/bash/*` → env-command fail-fast operator-facing.
- Windows: portable assertions không thay chạy native (shell quoting/encoding/path); `make test-blocking-io` bắt buộc (provider lookup trên event loop).

## 9. Coverage note

- Đã đọc sâu: `sandbox/{sandbox,sandbox_provider,lease,middleware,prewarm,identity,exceptions,acquire_serialization}.py`, `sandbox/__init__.py`, `warm_pool_lifecycle.py`, `local/*` (provider+sandbox toàn văn), `aio_sandbox/{aio_sandbox_provider.py (L1–1007+), aio_sandbox.py (L1–1075+), backend.py, AGENTS.md}`, ownership base/memory/redis (grep), quarantine toàn văn, tools.py (grep defs + vùng resolve/mask chính), 6 provider còn lại ở mức AGENTS.md + provider.py grep + README (đủ ID/lifecycle/config/deps).
- Chưa vét từng dòng: `aio_sandbox_provider.py` L1008+ (acquire/reclaim/destroy chi tiết), `aio_sandbox.py` L1076+ (env-exec + file ops chi tiết), `local_sandbox.py` L1101+ (Windows runner + file tools), `local_backend.py` L614+ toàn văn, `remote_backend.py` create/destroy chi tiết, e2b provider L635+ toàn văn, boxd/boxlite/tenki/opensandbox/vefaas sandbox.py body. Lý do: giới hạn 1 file output + tránh trùng WS04/WS09; các điểm này đã có AGENTS.md trap + symbol index ở §4, đủ để agent sau đọc tiếp theo symbol.
- Verify chưa chạy (read-only task, cấm side-effect): lệnh chuẩn khi cần: `cd backend && python -m pytest tests -q -k "sandbox or local_grep or env_policy or aio_sandbox or provisioner or e2b or boxd or boxlite or opensandbox or vefaas or tenki"` + `make test-blocking-io`.
