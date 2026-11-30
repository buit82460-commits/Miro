# WS29 — Unexplored Sweep (read-only)

Source: `C:\Miro\repos\deer-flow` @ `5f513a64`. Date: 2026-11-30.
Method: `git ls-files` (4829 files) MINUS union of `02-SOURCE-INVENTORY/evidence-files.json`
(698 keys, timestamped 10:40 — STALE vs WS reports up to 12:31) PLUS every
`backend|frontend|skills|scripts|tests|contracts|examples|docker|deploy|docs/...py|ts|tsx|yaml|yml|json|md`
path string referenced in any `18-SUBAGENT-WORKSTREAMS/WS*.md` (199 unique refs, 58 of them new).
Corrected touched ≈ 756 → unexplored ≈ **4104** (vs machine-audit claim 4131; delta = 27 late WS mentions).

## 1. Unexplored breakdown (corrected)

| Bucket | Count | Verdict |
| --- | --- | --- |
| source-PROD (`.py/.ts/.tsx`, no test/fixture/bench/example path) | 1324 | ❌ CONTAINS CAPABILITY — see §2 (this is the miss that matters) |
| source-test-fixture-bench-example (tests, `__tests__`, e2e, `.test/.spec`, fixtures, mocks, stories, `docs/experiments`, `examples/`, `benchmark/`) | 1943 | ✅ no prod capability: test suites, e2e specs, eval/benchmark harnesses (`backend/scripts/benchmark/*` ≈ 55 files), example extensions |
| docs-md (`.md`) | 298 | ✅ docs only (guides, runbooks, language READMEs, `docs/experiments` notes) |
| config (yaml/yml/json/toml/ini/cfg + `*example*` + env) | 238 | ✅ config/data only: `config.example.yaml`, compose files, Helm values, `contracts/*.json`, locale JSON, `package.json`/`uv.lock` manifests |
| other | 301 | ✅ non-capability: lockfiles, `.gitignore`, public assets/fonts/images, `Dockerfile`, nginx conf, snapshots, `.pyc`-adjacent artifacts |

So: the "helm/skills/eval/scripts already DOC_ONLY" framing is correct for those
buckets, **but the remaining set is NOT only docs/config/fixtures — 1324 production
source files were never body-read by any WS.**

## 2. Source misses that matter (sample-read, body summarized)

These were all UNEXPLORED per corrected set; headers/bodies read this sweep:

| # | File | Capability (from body read) | Verdict |
| --- | --- | --- | --- |
| 1 | `backend/packages/harness/deerflow/agents/middlewares/todo_middleware.py` | Extends LangChain `TodoListMiddleware`: re-injects todo reminder on context truncation, blocks premature loop exit while todos incomplete (`wrap_model_call` + jump-to-model), defers to `model_length_termination` | ❌ MISS — real agent-loop control logic, never WS-read |
| 2 | `backend/packages/harness/deerflow/extensions/manager.py` | Operator install/upgrade/remove tx over `pyproject.toml`+`uv.lock`+`plugins:` block+snapshot under `.deer-flow/extension-manager.lock`; secret-filename/URL validation, snapshot ignores | ❌ MISS — extension supply-chain surface |
| 3 | `backend/packages/extension-api/deerflow_extension_api/plugins.py` | Public contract: `ActionContext/BackendAction/ToolContext/ModelTool` — host-stamped principal, per-namespace idempotency, `interaction` session gating | ❌ MISS — the plugin contract itself unexamined |
| 4 | `backend/packages/harness/deerflow/runtime/runs/store/base.py` | `RunStore` ABC + `EditReplayVisibility`, `LeaseRenewal`, `StatusFinalization`, `RunIdempotencyConflict`, ISO-timestamp normalization; future SQL repo seam | ❌ MISS — run-ownership persistence seam |
| 5 | `backend/packages/harness/deerflow/approvals/policy.py` | `resolve_mode` (mode ∈ allowed_modes), `effective_outcome` (bare model `allow` insufficient without risk+authorization evidence), canonical-JSON digest | ❌ MISS — HITL policy kernel, contradicts "auth covered" claims |
| 6 | `backend/packages/harness/deerflow/authz/enforcement.py` | `filter_tools_by_authorization`: fail-closed tool subset pre-deferred-assembly, order-preserving | ❌ MISS — Phase-1B enforcement helper never quoted in WS09 |
| 7 | `backend/packages/harness/deerflow/models/patched_openai.py` | `PatchedChatOpenAI`: re-injects Gemini `thought_signature` into payload (fixes HTTP 400 via OpenAI-compatible gateways) | ❌ MISS — provider wire fix with prod impact |
| 8 | `backend/packages/harness/deerflow/config/app_config.py` | Central `AppConfig`: YAML+env loading, `$NAME` one-shot substitution, reload-signature, startup-only registry, managed-model merge, secret-file bootstrap | ❌ MISS — only `reload_boundary`/`shared_reset_marker` slices were WS-read, never the loader itself |
| 9 | `frontend/src/core/extensions/contracts.ts` | FE plugin contract types: `SurfaceSlot="page"`, `SurfaceContext` (`callBackend`, `requestBackend`, `openConversation`), settings record | ❌ MISS — FE side of plugin contract unexamined (WS06 mapped components, not `core/`) |
| 10 | `backend/packages/harness/deerflow/persistence/migrations/env.py` (+`versions/`, 64 files) | Alembic env owning app tables only, explicitly excluding LangGraph checkpointer tables from autogenerate | ⚠️ PARTIAL-MISS — schema-migration capability; versions/* are mechanical DDL deltas, env.py header is the only semantic file |

## 3. Unexplored PROD-source map (not body-read, grouped — all still MISS)

- `backend/packages/harness/deerflow/agents/middlewares/` ≈ 50 files: `clarification`, `loop_detection`, `read_before_write`, `receipt_verification`, `tool_promotion_audit`, `safety_termination_detectors`, `view_image`, `token_budget`, `tool_output_budget/synopsis`, `delegation_ledger`, `dynamic_context`, `harness_guard`, `deferred_tool_filter`, `dangling_tool_call`, `configured_extensions`, `skill_*` (activation/context/usage), `subagent_limit`, `terminal_response`, `title`, `token_usage`, `tool_*` (args/metadata/declarations/error_handling/progress/receipt/transform/result_sanitization), `audit_context`, `sandbox_audit`, `run_input`, `llm_error_handling`, `model_content_compatibility`, `model_length_*`, `safety_finish_reason`, `system_message_coalescing`, `thread_data`, `message_utils`, `model_response`, `input_sanitization`, `_bounded_dict`.
- `backend/packages/harness/deerflow/config/` ≈ 59 files: one `*_config.py` per subsystem (auth, agents, models, sandbox, guardrails, memory, skills, scheduler, tracing, voice, title, suggestions, token usage/budget, tool output/progress/search/artifact, checkpointer, database, deployment, channel, knowledge, loop detection, PII, safety, run events/ownership, stream bridge, subagents, verification, MCP agent auth, ACP, agents API, blob/dedupe storage, extensions, file signature, paths, plugin settings, prompt overlay, project, read-before-write, runtime paths, skill evolution/scan, shared reset marker, input polish, HITL approval, harness guard). Pattern: Pydantic model + loader; individually low-risk, collectively the entire operator surface — sampling (app_config) done, rest unconfirmed but same pattern.
- `backend/packages/extension-api/` remaining ≈ 14 files: `agent_runs, assembly, auth, compaction, host_capabilities, model_invocation, provenance, release, run_evidence, search, settings, skill_mutations, state, contracts, completed_run_evidence, __init__`.
- `backend/packages/harness/deerflow/extensions/` remaining ≈ 12 files: `gateway, host_access, injection, isolation, ordering, policy, registry, run_evidence, completed_run_evidence, documentation, model_invocation, plugin_tools`.
- `backend/packages/harness/deerflow/runtime/` remaining ≈ 40 files: `events/{catalog,evidence,message_identity,message_seq,producer,terminal,store/{base,db,jsonl,memory}}`, `runs/{input_control,inputs,naming,schemas,store/{memory},stream_cleanup}`, `store/{_sqlite_utils,async_provider,provider}`, `stream_bridge/{base,memory,redis}`, `checkpoint_cache/{base,memory,provider,redis}`, `checkpointer/{cached_saver,provider,seed,thread_spans}`, `assembly_evidence, cancellation, context_keys, converters, keyed_lock, run_origin, serialization`.
- `agents/memory/backends+signals+prescreen` ≈ 25 files: deermem `core/*` (llm, markdown_format/storage, message_processing, paths, prompt, queue, relevance, retrieval, storage, updater), honcho/mem0/noop/openviking managers+configs, `prescreen/{openai_decisions,typesafe}`, `signals/{coordinator,openai_decisions,typesafe}`.
- `models/` remaining ≈ 12 files: `patched_{deepseek,mimo,minimax,stepfun}`, `vllm_provider, mindie_provider, openai_response, assistant_payload_replay, reasoning_capture, request_admission, response_errors`.
- `tools/` remaining ≈ 16 files: builtins `background_tasks, batch_task, inspect_run_status, present_file, review_skill_package, setup_agent, task, update_agent, view_image`, plus `scheduled_tasks, skill_manage_tool, sync, tool_provenance, mcp_metadata, resource_placeholder`.
- `skills/` remaining ≈ 24 files: `container_registry, describe, diagnostics, export, installer, parser, permissions, validation, security_scanner, mutations/{assets,codec,enrollment,guard,history,publication,recovery,repository,scan_budget,scanner,topology,validation,workers}`, `review/{analyzer,cli,digest,eval_schema,models,readers,renderer,resource_graph}`, `skillscan/*`, `storage/*`.
- `utils/` ≈ 20, `sandbox/` ≈ 11, `subagents/` ≈ 15, `approvals/` 5, `authz/` 9, `capabilities/` 3, `guardrails/` 5, `knowledge/` 4, `tui/` 4, `tracing/` 3, `workspace_changes/` 5, `mcp/` 9, `storage/` 3, `typesafe/` 3, root (`env, logging_config, trace_context, knowledge_scope, mcp_scope, uploads`, `projects/tools`, `scheduler/stop_rule`, `integrations/lark_broker`, `openai_decisions/`, `reflection/`).
- `persistence/migrations/versions/` 64 + small `persistence/*` modules (agents, login_throttle, managed_subagents, user, mcp_agent_grants, feedback, channel_*, thread_meta) + `community/*` providers (aio_sandbox 15, ragflow, e2b, lightrag, boxd/boxlite, searxng, tenki) — provider adapters + DDL deltas; mechanical but unconfirmed.
- `backend/app/gateway/` remaining 61: `auth/*` (jwt, password, providers, oidc_state, session_cookie_state, credential_file, repositories), `github/*` (7: app_auth, identity, prompts, registry, run_policy, triggers), `routers/*` (5), checkpoint_*/run_*/scheduled_task_*/search_corpus/secret_masking/skill_export/tool_approvals/trace_middleware + `channels/*` (6) + `mcp_tasks/__init__`, `scheduler/notification_text`, `subagent_batches/identity`.
- `frontend/src/core/` 196 + `components/` 287 + `app/` 37 + `content/` 22 + `hooks/` + `lib/ime.ts`: entire FE logic layer except what WS06/WS16 sampled (types, hooks, stores, routes, i18n, artifacts, uploads, threads/messages, models, skills, tasks, scheduled-tasks, extensions surfaces). No body-read evidence in any WS.
- Misc PROD: `tests/skills/` 24 (skill behavior suites — arguably capability-adjacent), `skills/public/*` 18, `scripts/wizard/` 7 + `scripts/*.py` 4, `.agent/skills/` 1, `frontend/*.config.ts` 5, `backend/debug.py`.

## 4. Confirmed non-capability (docs/config/fixtures)

- docs-md 298: guide/runbook/README-i18n/API/CONFIGURATION/THREAD_LIFECYCLE/RUN_EVENT_STREAM/MIGRATION notes — prose, no executable capability.
- config 238: example manifests, compose/Helm/docker, `contracts/*.json` schemas, locale JSON, dependency manifests/locks.
- other 301: Dockerfiles, nginx conf, public fonts/images, git/ci metadata, lock artifacts.
- source-test-fixture-bench-example 1943: `backend/tests/*` (1275), `frontend/tests/*` (508), `tests/skills/*` minus the 24 above already counted as PROD-adjacent, `backend/scripts/benchmark/*`, `docs/experiments/*`, `examples/*` — harness-only, no shipped capability.

## 5. Coverage verdict

- ❌ **NOT covered**: 1324 production source files across harness middlewares/config/extensions/runtime/models/tools/skills/utils, `backend/app/gateway` remainder, `persistence/community` remainder, and nearly all of `frontend/src/core`+`components` have zero body-read evidence in `evidence-files.json` AND in every WS01–WS26 report.
- ✅ **Covered/confirmed non-capability**: docs-md (298) + config (238) + other (301) + test/fixture/bench/example sources (1943) = 2780 files carry no shipped capability beyond their stated role.
- Root cause of the 4131 number: `evidence-files.json` froze at 10:40 while WS21–WS26 (up to 12:31) added coverage only as prose mentions without updating the JSON — but reconciling those mentions closes only 58 files, leaving the gap real.
- Recommendation: the inventory JSON must be regenerated from WS01–WS26 mentions before any "100% mapped" claim; and a WS30-style pass is needed for at minimum the 10 files in §2 plus the middleware chain, `AppConfig` loader set, extension contract pair, and `frontend/src/core/extensions/*`.
