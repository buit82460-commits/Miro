# WS08 — Independent Explorer: phát hiện ngoài / lọt khe 7 WS

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (main, 2026-11-30, "fix(runtime): fence delayed memory stream cleanup by generation (#8784)")
- Nguyên tắc: SOURCE FIRST, read-only đối với DeerFlow/Miro, không sửa code, không tích hợp. Mọi kết luận có file + symbol + lines + commit snapshot trên.
- 7 WS đối chiếu: WS01 agent-runtime · WS02 gateway-channels · WS03 extension-mcp-skills · WS04 browser-sandbox · WS05 memory-context-data · WS06 frontend · WS07 infra-tests.

## F1. TUI — một client độc lập hoàn chỉnh, không thuộc runtime cũng không thuộc frontend web
- `backend/packages/harness/deerflow/tui/` (12 file + `widgets/`): `cli.py:29 LaunchPlan`, `cli.py:242 main()`, `app.py:110 DeerFlowTUI`, `app.py:922 run_tui()`, `view_state.py:135 ViewState` + reducer, `runtime.py` translate, `persistence.py:56 ThreadMetaWriter`, `command_registry.py`, `input_history.py`, `session.py`, `theme.py`.
- Có `AGENTS.md` riêng: console script + headless `--print/--json` trên `DeerFlowClient`, "shell over the embedded client", logic thuần ở `view_state.reduce`/`runtime.translate`, daemon-thread run workers, `threads_meta` write best-effort cho Web UI.
- Entry: `tui/__main__.py:5`, `cli.py:412 if __name__ == "__main__"`.
- Thiết kế gốc: `docs/superpowers/specs/2026-06-13-deerflow-tui.md`, user guide `docs/TUI.md`, spec plan `docs/superpowers/plans/` không có TUI follow-up → nguy cơ coi là "xong".
- Lỗ hổng 7 WS: WS01 bao runtime nhưng TUI là interaction surface riêng (thread-switch rejection ×2, run-identity reservation, Textual pilot tests); WS06 là web, không bao Textual. **Không WS nào nêu TUI.**

## F2. AuthN/AuthZ/RBAC + approvals HITL — một lớp policy riêng, gateway/auth không ai nhận
- Harness: `authz/` 14 file — `provider.py:86 AuthorizationProvider` (protocol), `rbac.py:78 RbacAuthorizationProvider`, `adapter.py:27 GuardrailAuthorizationAdapter`, `plugin_authz.py`, `sandbox_authz.py:175 authorize_sandbox_execution`, `skill_filter.py`, `tool_filter.py`, `activation_decisions.py`; `approvals/` 7 file — `policy.py:resolve_mode/effective_outcome` ("bare model 'allow' never substitutes for risk evidence"), `middleware.py`, `reviewer.py`, `runtime.py`, `store.py`; `guardrails/` (`middleware.py:25 GuardrailMiddleware`, `typesafe.py` 23KB, `openai_decisions.py`) + `typesafe/` (client/connection/validation, AGENTS.md riêng) + `openai_decisions/` (client + `__init__.py` nêu 3 consumer slots).
- Gateway: `app/gateway/auth/` 18 file — `oidc.py` (20KB), `pat.py` (15KB), `login_throttle.py`, `session_cookie.py`, `user_provisioning.py`, `local_provider.py`, `reset_admin.py`, `repositories/`; router `routers/auth.py` 51KB.
- RFC/design: `docs/plans/2026-07-10-pluggable-authorization-rfc.md` (42KB) + implementation-notes (98KB) + phase1a plans — lịch sử thiết kế lớn.
- Lỗ hổng: WS01 có thể nuốt guardrails-middleware, nhưng **authN (OIDC/PAT/throttle/cookie/provisioning) + RBAC provider + HITL approvals store/reviewer** là deployment-security surface, không thuộc runtime-loop cũng không thuộc channels. Không WS nào nêu auth.

## F3. Scheduler + notifications — hệ thống background job độc lập
- `backend/app/scheduler/service.py` (70KB) + `notification_delivery.py` (27KB) + `notification_text.py` (21KB) + `guide/failure-isolation.md`; harness `deerflow/scheduler/` (`runtime.py`, `schedules.py`, `stop_rule.py`, `host_notes.py`); router `routers/scheduled_tasks.py` (23KB); contracts `contracts/scheduled_task_errors_contract.json`, `scheduled_goal_notes_contract.json`; plan `docs/superpowers/plans/2026-07-01-scheduled-tasks-mvp.md` + design.
- Lỗ hổng: không khớp WS01 (run đơn lẻ) cũng không khớp WS02 (IM inbound) — đây là **time-triggered runs + delivery fan-out**, có failure-isolation riêng.

## F4. GitHub App — channel hai chiều có dispatcher + identity + trigger riêng
- `app/gateway/github/`: `dispatcher.py` (docstring: thay dispatcher one-shot cũ bằng Channel + bus, handler rẻ để không vỡ timeout 10s GitHub), `triggers.py`, `identity.py:extract_target/resolve_thread_id`, `registry.py`, `prompts.py`, `run_policy.py`, `app_auth.py` (10KB); `app/channels/github.py` (4.6KB); router `routers/github_webhooks.py` (18KB); channel doc `backend/docs/GITHUB_AGENTS.md` (23KB).
- Lỗ hổng: WS02 nêu "channels" chung (Telegram/Discord/Slack/… 9 file lớn: `feishu.py` 121KB, `manager.py` 217KB…) nhưng GitHub App có auth-app + registry + trigger-filter riêng — dễ bị gộp chung và bỏ sót run-policy/bot-filter/noise-drop.

## F5. MCP tasks plane — execution service 74KB ngoài MCP tool-routing
- `app/mcp_tasks/service.py` (74KB) + `errors.py`; routers `mcp.py` (77KB), `mcp_tasks.py`, `mcp_agent_auth.py`, `mcp_user_oauth.py`, `personal_mcp.py`; persistence `mcp_agent_grants/`, `mcp_oauth_tokens/`, `mcp_tasks/`; plan `docs/plans/2026-08-19-mcp-artifact-handle-registry.md`.
- Lỗ hổng: WS03 bao "MCP" ở mức tool/skill, nhưng đây là **task execution + OAuth grant + per-agent auth plane**, khác với routing middleware (`middlewares/mcp_routing_middleware.py`).

## F6. Projects/documents/trash/workspace-changes/uploads — domain "workspace content" độc lập
- Harness `projects/` 7 file (`documents.py` 31KB, `context.py`, `summaries.py`, `memory.py`, `tools.py`, `trash.py`); `workspace_changes/` (`scanner.py`, `recorder.py`, `diff.py`); `uploads/` (`manager.py` 38KB + AGENTS.md riêng: atomic no-replace link, companion ownership, staging cleanup); routers `projects.py`, `project_documents.py` (24KB), `project_thread_files.py`, `trash.py`, `uploads.py` (21KB); docs `backend/docs/FILE_UPLOAD.md`, `blob-storage.md`; design `docs/superpowers/specs/2026-09-12-projects-mvp-phase2-design.md` (84KB) + plan.
- Lỗ hổng: WS05 bao memory/context nhưng projects là **document/workspace management domain** (trash, companions, scans, thread-files) — không phải memory backend.

## F7. Capabilities catalog + plugin marketplace contract
- `capabilities/` (`catalog.py`, `builtin.json` 21KB validated manifests, `business.py`, `runtime.py`); `extension-api/` 19 file (`contracts.py` 12KB, `agent_runs.py`, `assembly.py`, `plugins.py`, `provenance.py`, `release.py`…); router `capabilities.py` + `features.py`; frontend `src/core/capabilities/`, `src/core/extensions/`; doc `docs/capability-center.md`.
- Lỗ hổng: WS03 bao extension mechanism, nhưng **catalog/business/marketplace (manifest validation, auth_methods, contributions, icons)** là product surface riêng.

## F8. Lark/Feishu ecosystem + cli-auth overlay — integration ít ai để ý
- Harness `integrations/`: `lark_cli.py` **158KB**, `lark_broker.py` (24KB); `docker/lark-cli-broker/` + `docker/lark-cli-init/` (Dockerfile/entrypoint/README mỗi bên); compose `docker-compose.cli-auth.yaml` (bind-mount `~/.claude`, `~/.codex`, SECURITY cảnh báo).
- Lỗ hổng: WS02 liệt kê channels IM nhưng Lark-CLI/broker là **integration chạy CLI trong container + credential-mount security boundary** — giao với infra/secret, không phải message handler thường.

## F9. Models adapter zoo + reasoning contract — lớp provider riêng
- `models/`: `claude_provider.py:54 ClaudeChatModel`, `openai_codex_provider.py:163 CodexChatModel`, `mindie_provider.py:314 MindIEChatModel`, `vllm_provider.py:212 VllmChatModel`, `patched_deepseek/mimo/minimax/stepfun/openai`, `reasoning.py:105 resolve_reasoning_contract`, `selection.py:52 resolve_model_control`, `request_admission.py`, `credential_loader.py`; routers `models.py`, `managed_models.py` (13KB); wizard `scripts/wizard/providers.py` (33KB).
- Lỗ hổng: WS01 bao agent loop nhưng **multi-provider patching + reasoning contract + model control/selection + admission** là lớp tương thích model, thường bị coi là "config".

## F10. Tracing/observability 3-backend + reflection dynamic loader
- `tracing/` (`factory.py`, `monocle.py`, `metadata.py`, AGENTS.md: LangSmith+Langfuse+Monocle OTEL, callback gắn ở graph root, Monocle global provider, embedded/TUI không instrument mặc định); plan `docs/plans/2026-04-01-langfuse-tracing.md`; `reflection/resolvers.py:resolve_variable` — dynamic class-path loader dùng cho provider/extension/middleware (điểm mở rộng ngầm, kèm `MODULE_TO_PACKAGE_HINTS`).
- Lỗ hổng: WS07 bao tests nhưng **observability wiring + dynamic loading contract** không thuộc test taxonomy; là cross-cutting, dễ không ai owned.

## F11. Operator tooling: scripts/, wizard, doctor, support-bundle, migrations, benchmark/eval
- `scripts/`: `wizard/` (providers/ui/writer), `doctor.py`, `support_bundle.py`, `setup_wizard.py`, `configure.py`, `check*.sh/py` (~15 file), `detect_blocking_io_static.py`, `dev_multi_instance.py`, `sandbox_memory_profile.py`, `load_memory_sample.py`, `export_claude_code_oauth.py`, `sync_extension_documentation.py`, `review_changed_public_skills.py`; `backend/scripts/`: `migrate_*.py` (agents_to_db, memory_markdown, user_isolation), `record_gateway.py`/`run_replay_gateway.py` (replay E2E, doc `backend/docs/REPLAY_E2E.md`), `eval_memory_prescreen.py` (55KB), `eval_typesafe_risk_gate.py`, `benchmark/` (sandbox/context_snapshot/checkpoint), `e2e_safety_termination_demo.py`.
- Lỗ hổng: WS07 bao test suites nhưng **migrations/replay/eval/benchmark/doctor/support-bundle/wizard** là operational tooling + data-migration surface, không phải unit/integration tests.

## F12. Deploy surfaces: Helm chart đầy đủ + compose variants + provisioner + sandbox-network-proxy
- `deploy/helm/deer-flow/` (Chart + values.schema + ~25 templates: gateway/frontend/nginx/postgres/redis/provisioner/pvc/secrets/ingress); `docker/`: `provisioner/`, `sandbox-network-proxy/`, `nginx/`, compose `dev/dood/openviking/cli-auth`; scripts `check_chart_*.sh`; `backend/docs/APPLE_CONTAINER.md`, `AUTH_TEST_DOCKER_GAP.md`.
- Lỗ hổng: WS07 "infra-tests" có thể chỉ bao CI/test; **Helm values schema + provisioner RBAC + network-proxy + compose overlays** là deployment contract riêng, ít được atlas hóa.

## F13. Frontend standalone surfaces ngoài chat core
- `frontend/src/app/`: `(auth)`, `api`, `artifacts`, `blog`, `github-stars`, `mock`, `share`, `showcase`, `workspace`, `[lang]`; `src/components/landing`, `docs`, `shares`, `workspace`; `src/core/`: `blog`, `shares`, `sidecar`, `voice-input`, `input-polish`, `suggestions`, `scheduled-tasks`, `subagent-batches`, `background-tasks`, `static-mode.ts`; contracts `contracts/ui_locales.v1.json`; docs `frontend/DESIGN.md`, `performance-budgets.json`, `playwright.*.config.ts` (4 file).
- Lỗ hổng: WS06 bao frontend chat nhưng **blog/showcase/share/landing/mock + i18n locales + perf budgets + 4 playwright configs** là content/marketing/test-matrix surface riêng.

## F14. Skills content pipeline: 24 public skills + security scanning + mutations
- `skills/public/`: 24 skills gồm media-generation (music/podcast/video/image/ppt/newsletter), `claude-to-deerflow`, `vercel-deploy`, `github-deep-research`, `skill-creator/reviewer`; harness `skills/`: `security_scanner.py`, `security_static_scanner.py`, `skillscan/`, `mutations/`, `review/`, `installer.py`, `export.py`, `permissions.py`, `slash.py`; contracts `slash_skill_contract.json`, `skill_review/`; `scripts/review_changed_public_skills.py`, `skill_review_waivers.py`; doc `docs/skill-evolution-host.md`, `skill-usage-ui.md`.
- Lỗ hổng: WS03 bao skill mechanism, nhưng **nội dung 24 skills + security-scan pipeline + mutation/evolution + review waivers** là content-governance surface.

## F15. Cross-cutting còn lại: persistence/migrations, task-continuity, capability docs
- `persistence/` ~30 stores + `migrations/versions/` (thread_goal, thread_origin, batch_result_artifact, login_throttle…); `agents/task_continuity/`, `agents/middlewares/` (~50 middlewares: read-before-write, PII, loop-detection, receipt-verification, tool-promotion-audit…); docs `task-continuity.md`, `TASK_CONTINUITY` experiment, `capability-center.md`, `CODE_CHANGE_SUMMARY_BY_FILE.md`, `ARCHITECTURE.md` (cả `backend/docs/` và root `docs/`), `.agent/skills/` (maintainer-orchestrator, blocking-io-guard, engineer-system-change, smoke-test), `deer-flow.code-workspace`, `contracts/thread_goal_contract.json`, `thread_origin_contract.json`, `run_event_stream_contract.json`, `subagent_status_contract.json`.

## Ma trận lỗ hổng bao phủ (7 WS × phát hiện)

| Phát hiện | WS gần nhất | Nguy cơ lọt khe |
|---|---|---|
| F1 TUI | WS01/WS06 | Cao — không WS nào nêu terminal client |
| F2 authN/RBAC/approvals | WS01 | Cao — auth gateway + RBAC + HITL store |
| F3 scheduler/notifications | WS02 | Cao — time-triggered, không phải IM |
| F4 GitHub App | WS02 | Trung — dễ gộp vào channels chung |
| F5 MCP tasks plane | WS03 | Trung-cao — execution/auth plane ≠ tool routing |
| F6 projects/documents/uploads | WS05 | Cao — content domain ≠ memory |
| F7 capabilities catalog/marketplace | WS03 | Trung — contract/product ≠ mechanism |
| F8 Lark CLI/broker | WS02/WS07 | Cao — container-cred boundary lạ |
| F9 models zoo/reasoning | WS01 | Trung — dễ coi là config |
| F10 tracing/reflection | WS07 | Trung — cross-cutting, không ai owned |
| F11 operator tooling/migrations/eval | WS07 | Cao — không phải test suites |
| F12 Helm/provisioner/proxy | WS07 | Trung-cao — deploy contract ≠ CI |
| F13 frontend blog/share/i18n/perf | WS06 | Trung — ngoài chat core |
| F14 skills content + scan/mutation | WS03 | Trung — governance ≠ loader |
| F15 persistence-versions/middlewares-long-tail | WS01/WS05 | Thấp-trung — đã rải nhưng thiếu owner tổng |

## Đề xuất workstream bổ sung (WS09–WS12)

- **WS09 interaction-surfaces**: TUI (`tui/`, `__main__`, headless modes, Textual tests) + frontend standalone (blog/showcase/share/landing/mock, i18n, perf budgets, playwright matrix) + voice-input/input-polish/suggestions. Lý do: mọi surface người dùng không phải chat-core đều vô chủ.
- **WS10 trust-policy-plane**: `authz/` + `approvals/` + `guardrails/` + `typesafe/` + `openai_decisions/` + `gateway/auth/` + GitHub App auth + Lark cred-mount boundary. Lý do: security/policy/eval là một plane xuyên suốt, tách khỏi runtime-loop và channels.
- **WS11 background-work-plane**: scheduler + notifications + MCP tasks service + subagent_batches continuation + persistence migrations + task-continuity. Lý do: time/async-triggered work có failure-isolation, delivery, versioning riêng.
- **WS12 content-workspace-domain**: projects/documents/trash/workspace-changes/uploads + capabilities catalog/marketplace + 24 public skills content + scan/mutation/review + contracts/*.json. Lý do: content-governance ≠ mechanism; models-zoo + tracing/reflection + operator-tooling + Helm/provisioner nên gắn owner phụ: models→WS01, tracing/reflection→WS07, migrations/eval/wizard→WS07-mở-rộng hoặc WS11, Helm/provisioner/proxy→WS mới hoặc WS07-mở-rộng.
