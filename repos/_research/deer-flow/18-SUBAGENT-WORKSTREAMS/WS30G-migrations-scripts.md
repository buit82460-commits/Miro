# WS30G — migrations / scripts / skills (read-only map)

Source: `C:\Miro\repos\deer-flow` @ `5f513a64`. Chỉ đọc, không sửa code.
Phạm vi: `backend/packages/harness/deerflow/persistence/migrations/versions/` (67 files .py thực tế, task ghi 64),
`scripts/` (wizard 7 files + scripts/*.py: check/configure/doctor/dotenv_exports/pnpm/setup_wizard/support_bundle…),
`backend/scripts/` (migrate_* + record/replay/fencing), `backend/debug.py`, `.agent/skills/` (4 skills),
`tests/skills/` (24 test files + skill_loader.py + fixtures).

## 1. Migrations — pattern chung

- Pattern mechanical chiếm đa số: `safe_add_column` / `safe_drop_column` (helpers idempotent),
  nullable + no server default, `batch_op.create_index`, guard after_create kép (revision + metadata).
- Chuỗi chain bằng `down_revision` (numeric prefix chỉ là tên). Có 3 cặp trùng prefix:
  `0019_projects` / `0019_thread_incarnations`, `0023_run_change_seq` / `0023_user_preferences`,
  `0049_run_inputs` / `0049_run_producer_fencing` → thứ tự thật do `down_revision` quyết định,
  `0025_repair_run_change_seq` sinh ra để sửa lỗi insertion 0023 (#5516).
- File phi-DDL (có logic dữ liệu / trigger / PG-catalog read): 0004, 0007, 0013, 0015, 0018, 0029, 0034, 0043, 0049_fencing, 0050, 0058.

## 2. Bảng migrations (file → cơ chế + capability + verdict)

| File | Cơ chế (DDL/logic) | Capability WS30G | Verdict |
|---|---|---|---|
| 0001_baseline.py | stamp target; create 9 tables baseline (channel_connections, oauth_states, feedback, run_events, runs, threads_meta, users, conversations…) | WS30G-001 baseline stamp | ĐẠT — mechanical |
| 0002_runs_token_usage.py | safe_add_column runs.token_usage_by_model | WS30G-002 token usage | ĐẠT — mechanical |
| 0003_scheduled_tasks.py | create scheduled_tasks + scheduled_task_runs + idx | WS30G-003 schedule core | ĐẠT — mechanical |
| 0004_run_ownership.py | add owner_worker_id, lease_expires_at + **UPDATE dedupe owner** (bind.execute) | WS30G-004 ownership lease | **PHI-DDL** — backfill UPDATE đúng 1 lần, ĐẠT có điều kiện |
| 0005_run_stop_reason.py | add stop_reason | WS30G-005 stop reason | ĐẠT |
| 0006_agents.py | create agents table | WS30G-006 agents store | ĐẠT |
| 0007_scheduled_run_active_index.py | unique active occurrence + **UPDATE dedupe status** | WS30G-007 one-active-occurrence | **PHI-DDL** — dedupe trước unique index, ĐẠT |
| 0008_thread_operation_kind.py | add operation_kind | WS30G-008 op kind | ĐẠT |
| 0009_webhook_dedupe.py | create webhook_dedupe (#4120 cross-pod) | WS30G-009 webhook dedupe | ĐẠT |
| 0010_run_cancel_request.py | create run_cancel_request (cross-worker cancel) | WS30G-010 cancel request | ĐẠT |
| 0011_mcp_tasks.py | create mcp_tasks durable | WS30G-011 mcp tasks | ĐẠT |
| 0012_mcp_task_results.py | bounded result fields | WS30G-012 mcp results | ĐẠT |
| 0013_mcp_task_notifications.py | notif columns + **UPDATE backfill event_version=1 cho terminal pending rows** | WS30G-013 mcp notif reliable | **PHI-DDL** — UPDATE có điều kiện hẹp, ĐẠT |
| 0014_managed_subagents.py | create managed_subagents (deployment-level) | WS30G-014 managed subagents | ĐẠT |
| 0015_scheduled_task_enqueue.py | enqueue state + **3× UPDATE downgrade-safe (queued→interrupted, skip↔enqueue)** | WS30G-015 enqueue/downgrade | **PHI-DDL** — state rewrite, ĐẠT, lưu ý upgrade+downgrade |
| 0016_subagent_batches.py | create native subagent batches | WS30G-016 batches | ĐẠT |
| 0017_personal_access_tokens.py | create PAT | WS30G-017 PAT | ĐẠT |
| 0018_oauth_identity_pg_partial.py | PG partial predicate; **SELECT indpred từ pg_index** (read-only introspection) | WS30G-018 pg partial idx | **PHI-DDL (read-only)** — ĐẠT |
| 0019_projects.py | create projects | WS30G-019 projects | ĐẠT |
| 0019_thread_incarnations.py | add nullable incarnation cols | WS30G-020 incarnations | ĐẠT |
| 0020_threads_meta_project_id.py | add project_id FK | WS30G-021 thread→project | ĐẠT |
| 0021_batch_acceptance.py | acceptance criteria + verdicts | WS30G-022 batch accept | ĐẠT |
| 0022_scheduled_occurrence_seq.py | occurrence order + idempotent launch accounting | WS30G-023 occurrence seq | ĐẠT |
| 0023_run_change_seq.py | changed-run discovery clock | WS30G-024 change seq | ĐẠT (bị 0025 repair) |
| 0023_user_preferences.py | create user_preferences (key-based, browser-safe) | WS30G-025 user prefs | ĐẠT |
| 0024_project_documents.py | create project_documents shelf (P2 Slice B) | WS30G-026 proj docs | ĐẠT |
| 0025_repair_run_change_seq.py | repair schema skipped by 0023 insertion (#5516) | WS30G-027 repair clock | ĐẠT — mechanical repair |
| 0026_mcp_task_lease_tokens.py | per-claim lease tokens (fence) | WS30G-028 mcp lease fence | ĐẠT |
| 0027_notification_deliveries.py | outbox (#4254) | WS30G-029 notif outbox | ĐẠT |
| 0028_parked_attempts.py | parked_attempts counter (temp server_default, dropped) | WS30G-030 parking cap | ĐẠT |
| 0029_scheduler_agent_tasks.py | conversation schedules + **UPDATE unmet→failed** | WS30G-031 scheduler tasks | **PHI-DDL** — status rewrite, ĐẠT |
| 0030_notification_claim_tokens.py | claim fencing tokens | WS30G-032 claim fence | ĐẠT |
| 0031_scheduled_streak_boundary.py | unmet-streak boundary + stop condition | WS30G-033 streak stop | ĐẠT |
| 0032_activity_and_task_events.py | origin_kind (never backfilled — legacy NULL), read state, lifecycle events | WS30G-034 activity events | ĐẠT (no-backfill có chủ ý) |
| 0033_batch_result_artifact.py | nullable evidence snapshots | WS30G-035 batch evidence | ĐẠT |
| 0034_run_event_seq_watermark.py | watermark table + **INSERT…SELECT MAX(seq) GROUP BY thread_id** | WS30G-036 seq watermark | **PHI-DDL** — aggregate seed, ĐẠT |
| 0035_login_throttle.py | shared failed-login counter (cross-replica lockout) | WS30G-037 login throttle | ĐẠT |
| 0036_run_idempotency_request.py | private idempotency identities | WS30G-038 idempotency | ĐẠT |
| 0037_project_document_summaries.py | nullable LLM summary, no backfill | WS30G-039 doc summary | ĐẠT |
| 0038_channel_thread_bindings.py | IM chat→thread bindings (multi-replica routing) | WS30G-040 bindings | ĐẠT |
| 0039_user_disabled.py | users.disabled flag | WS30G-041 disable account | ĐẠT |
| 0040_scheduled_group_notice.py | Feishu group notice connection | WS30G-042 group notice | ĐẠT |
| 0041_im_notice_preferences.py | IM prefs incl. synthetic owners | WS30G-043 IM prefs | ĐẠT |
| 0042_channel_leases.py | per-provider transport leader lease | WS30G-044 channel lease | ĐẠT |
| 0043_runtime_im_notices.py | generalize source cols + **UPDATE COALESCE backfill + DELETE orphan deliveries** | WS30G-045 runtime notices | **PHI-DDL** — backfill + delete orphans, ĐẠT có điều kiện (destructive DELETE có WHERE hẹp) |
| 0044_channel_runtime_configs.py | shared encrypted runtime config | WS30G-046 runtime config | ĐẠT |
| 0045_completed_run_evidence.py | evidence seal + bounded snapshot refs | WS30G-047 evidence seal | ĐẠT |
| 0046_skill_mutations.py | skill mutation journal | WS30G-048 skill journal | ĐẠT |
| 0047_mcp_oauth_tokens.py | shared encrypted MCP OAuth tokens | WS30G-049 mcp oauth | ĐẠT |
| 0048_extension_execution_leases.py | generic extension fences | WS30G-050 ext leases | ĐẠT |
| 0049_run_inputs.py | bounded interactive input on run row | WS30G-051 run inputs | ĐẠT |
| 0049_run_producer_fencing.py | producer identity + **DROP TRIGGER/FUNCTION PG** (no historical backfill) | WS30G-052 producer fence | **PHI-DDL** — PG trigger DDL, ĐẠT |
| 0050_history_seed_authority.py | host history-seed authorization on producer guard | WS30G-053 seed authority | **PHI-DDL** — guard alter, ĐẠT |
| 0051_merge_run_inputs_fencing.py | join input + fencing histories | WS30G-054 merge histories | ĐẠT |
| 0052_batch_continuation.py | batch deps + follow-up | WS30G-055 batch cont | ĐẠT |
| 0053_tool_approvals.py | approval decisions + thread grants (HITL) | WS30G-056 approvals | ĐẠT |
| 0054_project_memory.py | bounded project memory pool | WS30G-057 proj memory | ĐẠT |
| 0055_thread_shares.py | immutable shares + artifact bytes | WS30G-058 shares | ĐẠT |
| 0056_coordination_task_state.py | coordination tasks + ordered input | WS30G-059 coord tasks | ĐẠT |
| 0057_coordination_workers.py | bind tasks→threads/runs | WS30G-060 coord workers | ĐẠT |
| 0058_mcp_browser_oauth.py | single-use browser authz + **DELETE scope='delegated' fence** | WS30G-061 browser oauth | **PHI-DDL** — targeted DELETE, ĐẠT |
| 0059_coordination_grants.py | revocable Task-scoped authority | WS30G-062 coord grants | ĐẠT |
| 0060_coordination_run_settings.py | optional run settings | WS30G-063 run settings | ĐẠT |
| 0061_coordination_coordinator.py | Coordinator mode + decisions | WS30G-064 coordinator | ĐẠT |
| 0062_mcp_agent_grants.py | runtime grants for credential bindings | WS30G-065 agent grants | ĐẠT |
| 0063_scheduled_task_subagents.py | per-task subagent opt-in | WS30G-066 task subagents | ĐẠT |
| 0064_coordination_channel_origin.py | channel origin binding (head hiện tại) | WS30G-067 channel origin | ĐẠT |

Kết luận migrations: ~57/67 pure mechanical DDL; 10 files phi-DDL đều là backfill/dedupe/seed/guard có điều kiện hẹp, không phát hiện data-loss ngoài ý (trừ 0043 DELETE orphans có WHERE `task_id IS NULL OR task_run_id IS NULL` — hợp lệ theo docstring).

## 3. scripts/ wizard (7 files)

| File | Cơ chế | Capability | Verdict |
|---|---|---|---|
| scripts/setup_wizard.py | orchestrator 5 steps, non-interactive guard, reconfigure prompt, ghi config.yaml + .env + frontend/.env | WS30G-101 wizard flow | ĐẠT |
| scripts/wizard/providers.py | dataclass LLMProvider/WebProvider/SearchProvider; 27 LLM + 13 search + 10 fetch presets; thinking-contract overrides (Z.AI reasoning, Anthropic omit, per-model vision) | WS30G-102 provider catalog | ĐẠT — data-driven, không side-effect |
| scripts/wizard/ui.py | ANSI menu, arrow-key raw-mode (termios/tty), number fallback, ask_* primitives | WS30G-103 TUI | ĐẠT |
| scripts/wizard/writer.py | build_minimal_config + merge .env in-place (giữ comment/format), channel_connections enable map | WS30G-104 config writer | ĐẠT |
| scripts/wizard/steps/llm.py | chọn provider→model→key→base_url→thinking support | WS30G-105 step LLM | ĐẠT |
| scripts/wizard/steps/search.py | chọn search + fetch, reuse key khi trùng env_var | WS30G-106 step search | ĐẠT |
| scripts/wizard/steps/execution.py | Local vs Container sandbox; bash chỉ khi container; write tools default on | WS30G-107 step exec | ĐẠT |
| scripts/wizard/steps/channels.py | multi-choice 7 IM providers (telegram/slack/discord/feishu/dingtalk/wechat/wecom) | WS30G-108 step channels | ĐẠT |

Các scripts/*.py còn lại (đọc header/AGENTS): check.py/check.sh (repo checks), check_agent_guidance.py, check_extension.py, check_label_declarations.py, ci_changed_scopes.py, configure.py (non-interactive config), detect_*.py + scan_changed_blocking_io.py (static approx), detect_uv_extras.py, dev_multi_instance(.py/.sh), docker.sh, doctor.py (không echo credentials, resolve đúng config path), dotenv_exports.py, export_claude_code_oauth.py, load_memory_sample.py, nginx*.sh, pnpm.py (launcher theo os.name), review_changed_public_skills.py, sandbox-memory-profile/mode, setup-sandbox.sh, skill_review_waivers.py (waiver từ base revision, blocker không waiver), support_bundle.py (no secrets, `{DEER_FLOW_HOME}` mask), sync_*.py, tool-error-degradation-detection.sh, verify_versions.sh, wait-for-port.sh → WS30G-109 operator toolchain, ĐẠT (không audit sâu ngoài phạm vi).

## 4. backend/scripts/ (operator record/replay/fencing + migrate)

| File | Cơ chế | Capability | Verdict |
|---|---|---|---|
| record_gateway.py | hermetic gateway + LangChain callback capture (input_hash, output) → JSONL; dùng bởi Playwright record config | WS30G-201 record-through-browser | ĐẠT |
| run_replay_gateway.py | hermetic replay gateway (ReplayChatModel + fixture), seed router test-only khi `DEERFLOW_ENABLE_TEST_SEED=1` | WS30G-202 replay e2e | ĐẠT |
| run_producer_fencing.py | offline kích hoạt PG producer fencing; yêu cầu `--all-gateways-stopped`; lỗi không lộ credentials | WS30G-203 fencing cutover | ĐẠT |
| migrate_agents_to_db.py | file→db one-shot, idempotent skip, non-destructive | WS30G-204 agents import | ĐẠT |
| migrate_memory_markdown.py | JSON facts → Markdown, lazy-read đã có, CLI preview/audit multi-user | WS30G-205 memory md | ĐẠT |
| migrate_user_isolation.py | legacy dirs → per-user layout, owners từ threads_meta, idempotent | WS30G-206 user isolation | ĐẠT |
| manual_task_continuity_check.py / subagent_history_inventory.py / build_fixture_from_jsonl.py / e2e_safety_termination_demo.py / eval_*.py / _autogen_revision.py | kiểm tra thủ công, inventory, fixture build, eval/risk-gate (không thuộc luồng migrate chính) | WS30G-207 aux | ĐẠT (ngoài trọng tâm) |

## 5. backend/debug.py

REPL tương tác lead_agent (`debug-thread-001`, plan mode, kimi-k2.5 default), log ra `debug.log`, resolve artifact virtual→physical. → WS30G-301 debug REPL, ĐẠT, dev-only.

## 6. .agent/skills/ (4 skills)

| Skill | Cơ chế | Capability | Verdict |
|---|---|---|---|
| blocking-io-guard | SOP 6 bước: scan changed/full-repo → route GUARD/FIX+ANCHOR/NO-ACTION/RULE → anchor trong tests/blocking_io/ → teeth check RED→GREEN | WS30G-401 bio guard | ĐẠT |
| deerflow-maintainer-orchestrator | comment-plane GitHub issue/PR triage, posting gate high-confidence ≥P2, no-question policy | WS30G-402 maintainer bot | ĐẠT |
| engineer-system-change | 6 decision gates (ground problem → consumers → smallest change → consequences → slice → proof), verdicts STOP/REDUCE/REVISE/PROCEED/NEEDS_EVIDENCE | WS30G-403 change gates | ĐẠT |
| smoke-test | SOP 6 phases local/docker, health + frontend route check, template report bắt buộc | WS30G-404 smoke | ĐẠT |

## 7. tests/skills/ (24 files + loader + fixtures)

- `skill_loader.py`: load `generate.py` theo path. → WS30G-501 loader, ĐẠT.
- data-analysis cluster (7): cache_lifecycle (DuckDB real), dependency_setup (no installer), export_paths, input_identity, json_export (no silent dup-col drop), legacy_xls (BIFF, no GDAL), markdown_export → WS30G-502..508, ĐẠT (behavior suites đúng nghĩa).
- chart_visualization, find_skills_install (offline host-checkout), github_deep_research (no network), github_research_issues (PRs excluded), image_generation + image_output_preservation (decode-fail không xóa artifact), music_generation, podcast_cli + podcast_generation, ppt_exif_orientation + ppt_transparency, skill_creator_benchmark + eval_output + frontmatter, skill_packager_cli, video_generation + video_generation_cli + video_generation_reference_mime → WS30G-509..524, ĐẠT.

## Verdict tổng

- Migrations: ĐẠT — mechanical DDL là chủ đạo; 10 files phi-DDL đã liệt kê, logic đều là backfill/dedupe/fence có phạm vi hẹp, phù hợp docstring + AGENTS.md (idempotent helpers, nullable no-default, dedupe-trước-unique).
- Wizard (7) + scripts còn lại + record/replay/fencing + debug.py + 4 skills + 24 skill suites: ĐẠT — không phát hiện bypass/anti-pattern trong phạm vi đọc.
