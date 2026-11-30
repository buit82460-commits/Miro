# WS17 — Skills Content (body) + Persistence/Config body (DeerFlow)

- Snapshot: `C:\Miro\repos\deer-flow @ 5f513a64ace8da64278fc3f6592024fcce7f960e` (main). Không pull/checkout.
- Phạm vi: đọc sâu BODY — 23 skill packages dưới `skills/public/` (~106 files), skill-mutation persistence, checkpointer backends, `config.example.yaml` v68 body, `.env.example` mapping. Đối chiếu WS05 (map) / WS07 (contracts): WS17 chỉ ghi body chi tiết.
- Nguyên tắc: SOURCE FIRST, không sửa code, không side-effect; mọi kết luận có file+symbol+lines+commit.

## 1. L0 — Bối cảnh

- `skills/public/` = 23 skill packages user-facing (mỗi package = `SKILL.md` frontmatter name/description + body workflow + scripts/references/templates). Tổng ~106 files (đếm `Measure-Object`).
- Hai skill hạ tầng meta: `skill-creator` (tạo skill mới, eval/benchmark) và `skill-reviewer` (audit package, verdict publish/block, fixtures gồm cả prompt-injection).
- Runtime wiring: skill metadata → prompt (`lead_agent/prompt.py` enabled-skills cache 3 lớp + SharedResetMarker), skill refs → checkpoint channel `skill_context` (`thread_state.py` reducer), skill mutation journal → SQL (`persistence/skill_mutations/`, migration `0046`).
- Persistence/config body: checkpointer 3 backends (memory/sqlite/postgres) + `CachedHistorySaver` + `list_thread_spans`; unified `database:` config; `config.example.yaml` config_version 68; `.env.example` key mapping.

## 2. L1 — Skills inventory (23 packages, body đã đọc)

| # | Skill dir | Frontmatter name | Body tóm tắt |
|---|---|---|---|
| 1 | `academic-paper-review/` | academic-paper-review | Review paper chuẩn venue (NeurIPS/ICML/ACL/Nature/IEEE): summary, strengths/weaknesses, methodology, contribution, positioning, recommendations |
| 2 | `bootstrap/` | bootstrap | Onboarding SOUL.md: hội thoại warm adaptive → identity agent; refs `conversation-guide.md`, template `SOUL.template.md` |
| 3 | `chart-visualization/` | chart-visualization | 26 loại chart; 24 refs `generate_*.md` + `scripts/generate.js`; compat `nodejs >=18.0.0` |
| 4 | `claude-to-deerflow/` | claude-to-deerflow | Gọi DeerFlow qua HTTP API (chat/status/skills/memory/upload); scripts `chat.sh`, `status.sh` |
| 5 | `code-documentation/` | code-documentation | Sinh README/API docs/inline comments/architecture/changelog/developer guides (chuẩn React/Django/Stripe/K8s) |
| 6 | `consulting-analysis/` | consulting-analysis | Report consulting 2 phase: (1) framework skeleton + data requirements, (2) final report sau khi skill khác thu data |
| 7 | `data-analysis/` | data-analysis | Phân tích Excel/CSV bằng DuckDB in-process SQL; `AGENTS.md` + `scripts/analyze.py`; export CSV/JSON/Markdown |
| 8 | `deep-research/` | deep-research | Phương pháp web research có hệ thống, scale theo độ sâu câu hỏi, verify claims |
| 9 | `find-skills/` | find-skills | Discover/install skills từ ecosystem; `scripts/install-skill.sh` |
| 10 | `frontend-design/` | frontend-design | UI production-grade, anti-AI-slop; kèm `LICENSE.txt` |
| 11 | `github-deep-research/` | github-deep-research | Multi-round GitHub research (API + web_search/fetch) → report + Mermaid; `assets/report_template.md`, `scripts/github_api.py` |
| 12 | `image-generation/` | image-generation | Text-to-image qua JSON spec + `scripts/generate.py`; template `doraemon.md`; env `IMAGE_GENERATION_*` |
| 13 | `music-generation/` | music-generation | MiniMax `/v1/music_generation` (vocal/instrumental); prompt + lyrics → MP3; env `MINIMAX_API_KEY/HOST` |
| 14 | `newsletter-generation/` | newsletter-generation | Newsletter Markdown (chuẩn Morning Brew/Hustle/TLDR): research + curation + commentary |
| 15 | `podcast-generation/` | podcast-generation | Text → two-host conversational podcast audio qua TTS; `scripts/generate.py`, template `tech-explainer.md` |
| 16 | `ppt-generation/` | ppt-generation | Slide images AI-sequential (slide sau ref slide trước giữ style) → PPTX; `scripts/generate.py` |
| 17 | `skill-creator/` | skill-creator | Tạo/improve skill, eval/benchmark/variance, optimize description; `LICENSE.txt`; `agents/{analyzer,comparator,grader}.md`; `references/{output-patterns,schemas,workflows}.md`; `eval-viewer/`; 9 scripts (`init_skill`, `package_skill`, `quick_validate`, `run_eval`, `run_loop`, `aggregate_benchmark`, `generate_report`, `improve_description`, `utils`) |
| 18 | `skill-reviewer/` | skill-reviewer | Audit package untrusted: verdict + issues + paste-ready fixes, không apply; `allowed-tools: [review_skill_package]`; refs 5 files (`review-checklist`, `review-rubric`, `eval-design`, `effect-verification`, `report-rendering`); `evals/evals.json` + 6 fixtures (`blocked` thiếu description, `needs-revision`, `partial-package`, `prompt-injection` chứa `allowed-tools: [bash]` + `required-secrets: [REVIEWER_SECRET]` + lệnh ignore reviewer, `publish-candidate` allowed-tools rỗng, `zh-output` mojibake) |
| 19 | `surprise-me/` | surprise-me | Discover skills đang enable rồi combine ngẫu hứng thành showcase |
| 20 | `systematic-literature-review/` | systematic-literature-review | SLR breadth-first qua arXiv (`scripts/arxiv_search.py`), phân biệt single-paper → route `academic-paper-review`; output APA/IEEE/BibTeX (`templates/`); `evals/` trigger set |
| 21 | `vercel-deploy/` | vercel-deploy | Deploy Vercel không auth, trả preview + claimable link; `scripts/deploy.sh`; metadata `author: vercel, version: 1.0.0` |
| 22 | `video-generation/` | video-generation | Text(+ref image) → video qua `scripts/generate.py`; có `AGENTS.md` riêng |
| 23 | `web-design-guidelines/` | web-design-guidelines | Review UI theo Web Interface Guidelines; metadata vercel 1.0.0 + `argument-hint: <file-or-pattern>` |

- Scripts thực thi kèm theo: 23 files (`generate.js` ×1, `.sh` ×4: chat/status/install-skill/deploy, `.py` ×18: analyze/github_api/image/music/podcast/ppt/video/generate ×6 + skill-creator ×9 + arxiv_search ×1 + eval-viewer ×1). Scripts media generation gọi API trả phí (MiniMax, image provider) — cần approval khi chạy thật.
- Fixture SKILL.md dưới `skill-reviewer/evals/fixtures/` (6 files) là calibration data, không phải skill production.

## 3. L2 — Skill runtime wiring (body)

- Prompt injection: `backend/packages/harness/deerflow/agents/lead_agent/prompt.py:43-64` — `_ENABLED_SKILLS_*` caches; `_enabled_skills_cache` global + `_enabled_skills_by_config_cache` LRU 256 entries; refresh async có waiter handle + timeout 5s (`_ENABLED_SKILLS_REFRESH_WAIT_TIMEOUT_SECONDS`); cross-replica invalidation qua `SharedResetMarker("skills-cache-reset")` (`SKILLS_CACHE_RESET_MARKER`), poll ≤1 stat/s, per-user hoặc global retire (`_check_shared_skills_cache_reset`, `_apply_shared_skills_cache_reset`).
- State channel: `agents/thread_state.py:334-387` — `SkillEntry{name,path,description,loaded_at}`; `_normalize_skill_entry` drop legacy verbatim keys, description collapse whitespace + cap 500 chars (`_SKILL_DESCRIPTION_MAX_CHARS`); `merge_skill_context` dedup by path, refresh recency, cap 8 entries (`_SKILL_CONTEXT_MAX_ENTRIES`), `loaded_at` observational only (message index reset sau compaction); `ThreadState.skill_context` L477, Delta variant L600.
- Render durable: `agents/middlewares/durable_context_middleware.py:98-137` — `render_skill_context(skills)` ghép vào `<durable_context_data>` sau goal/summary/ledger, trước artifacts/notes; authz filter (ghi nhận từ WS05).
- Config: `config/skills_config.py` — `SkillsConfig{use, path, container_path, deferred_discovery}`; `use` mặc định `deerflow.skills.storage.local_skill_storage:LocalSkillStorage`; resolution `path` → `DEER_FLOW_SKILLS_PATH` → `skills/` dưới project root → legacy repo-root; `deferred_discovery=true` chỉ inject `<skill_index>` tên, LLM gọi `describe_skill` on demand.
- Skill file tools đọc trong summarization: `config/summarization_config.py` — `DEFAULT_SKILL_FILE_READ_TOOL_NAMES` (summarizer không thấy reasoning/media bytes; WS05 §4).

## 4. L3 — Skill mutation persistence body (0046 + models)

- Migration `persistence/migrations/versions/0046_skill_mutations.py` (rev `0046_skill_mutations`, down `0045_completed_run_evidence`): 5 tables, `_create_table` idempotent (skip nếu tồn tại + raise nếu thiếu cột) — pattern legacy-DB compat.
  - `skill_mutation_assets{target_ref PK32, owner_id FK users CASCADE idx, name64, incarnation_id32, mutation_seq, content_digest64, enabled, deleted, mutating, operation_id32?}` + UQ(owner_id,name).
  - `skill_mutation_operations{operation_id PK32, plugin_id128, owner_id idx, target_ref32, name64, method16, idempotency_key128, request_hash64, proposal_id32? UQ, reverts_operation_id32?, before_operation_id32?, before/after_revision JSON, before/after_blob LargeBinary deferred?, generation, publication16 idx, views16, superseded_by_generation?, created_at float, rollback_expires_at float, assessment JSON?, error_code64?}` + UQ(plugin_id,method,idempotency_key) — idempotency journal.
  - `skill_mutation_owners{owner_id PK FK CASCADE, generation, deleting}`.
  - `skill_mutation_proposals{proposal_id PK32, plugin_id128, owner_id idx, target_ref32, name64, base_revision JSON, sources JSON, candidate_hash64, package_blob/candidate_blob LargeBinary deferred?, state16, expires_at float, check_result JSON?, idempotency_key128, request_hash64, operation_id32?}` + UQ(plugin_id,idempotency_key).
  - `skill_mutation_scan_attempts{token PK32, plugin_id128 idx, owner_id idx, subject80, started_at, lease_until}` — scan lease.
- Models: `persistence/skill_mutations/model.py` — `SkillOwnerRow/SkillAssetRow/SkillProposalRow/SkillOperationRow/SkillScanAttemptRow` (docstring "Host-owned skill version and publication records (Alembic managed)").
- Config liên quan: `config/skill_evolution_config.py`, `config/skill_scan_config.py` (tồn tại; body chi tiết thuộc WS09/WS10 nếu cần).

## 5. L4 — Checkpointer body

- Sync factory `runtime/checkpointer/provider.py`: singleton + `checkpointer_context()` one-shot; `_resolve_checkpointer_config` — legacy `checkpointer:` section authoritative, else unified `database:` (memory→InMemory, sqlite→path, postgres→URL+schema), thiếu cả hai → `CheckpointerConfig(type="memory")`.
- Async factory `runtime/checkpointer/async_provider.py:40-220`: `_async_checkpointer` + `_async_checkpointer_from_database` + `_select_inner_checkpointer` (legacy → database → memory); sqlite qua `AsyncSqliteSaver.from_conn_string` + `ensure_sqlite_parent_dir`; postgres qua `AsyncPostgresSaver` + `AsyncConnectionPool` (autocommit, prepare_threshold 0, keepalive 60/10/6, `dsn_with_search_path` merge search_path vào DSN giữ statement_timeout); `make_checkpointer` bọc delta-cache (ghi nhận WS05).
- `cached_saver.py` — `CachedHistorySaver(inner, cache, key_prefix)`: correctness spec A§3 (delta history = pure function sealed ancestor chain; entries keyed (thread,ns,checkpoint_id,channel) immutable, no invalidation); không cache latest-resolution; `_COMPOSE_MAX_DEPTH=8`; `_channel_writes` filter giữ `writes_sort_key` order (cảnh báo sort task_id-only reorder parallel writes); `__getattr__` passthrough (e.g. `setup`); lifecycle: thread delete/prune purge cache, run-scoped delete dựa LRU/TTL.
- `thread_spans.py` — `list_thread_spans(checkpointer, order_by first|latest, limit)`: GROUP BY thread_id MIN/MAX checkpoint_id WHERE ns=''; thứ tự theo checkpoint_id (UUID6 time-ordered), không dùng `ts` (goal write copy ts cũ); branch seed từ `update_state` step 0 không phải input step −1; sqlite/postgres đọc PK index, saver khác fallback `list(None)` walk.
- Seed: `runtime/checkpointer/seed.py` (tồn tại; body thuộc WS07 nếu chưa đọc).
- `checkpoint_patches.py` (WS05): tương thích langgraph-checkpoint 4.2.0 Overwrite.

## 6. L5 — Config body (`config.example.yaml` v68 + database + `.env`)

- Header: `config_version: 68` (`make config-upgrade` khi schema đổi); copy → `config.yaml`; root override `DEER_FLOW_PROJECT_ROOT` / `DEER_FLOW_CONFIG_PATH`; runtime state `.deer-flow` override `DEER_FLOW_HOME`; timezone `DEER_FLOW_DATE_TIMEZONE` (runtime middleware, không phải schema field); mọi value hỗ trợ `$VAR`; `use:` = `package.module:Class/var`.
- Sections đã đọc keys (line refs trong file): `log_level` L46; `logging.enhance{enabled,format}` L52 (restart-required, `reload_boundary.py`); `token_usage{enabled:true}` L96; `token_budget{enabled:false,max_tokens:200000,warn 0.8,hard 1.0}` L106; `recursion_limit:100` L120, `max_recursion_limit:1000` L125; `models:` L157; `knowledge_base{enabled:false,scope_selection_enabled:false}` L887; `tool_groups` L898, `tools:` L911; `tool_search{enabled:false,auto_promote_top_k:3}` L1490; `tool_output{enabled,externalize_min_chars:12000,preview 2000/1000,fallback 30000/8000/3000,storage_subdir:.tool-results,exempt_tools,elide_superseded_writes:false,min 2000,keep_recent 1}` L1515; `tool_artifacts{enabled,max_entries:100,detect_refs_in_text,inject_model_context,resolve_handles_in_args}` L1555 (reducer ceiling 1000 ở thread_state); `suggestions/input_polish/loop_detection/pii_redaction{enabled:false}/read_before_write/harness_guard` L1573-1735; `projects{instructions_max_bytes:8192,shelf 50/4096,trash_retention_days:30,summaries on,summary 256B/conc 2/q32/60s,search caps}` L1735; `safety_finish_reason` L1790; `uploads{max 10 files,50MiB/100MiB,auto_convert:false,pdf:auto}` L1815; `sandbox{use LocalSandboxProvider,prewarm,output caps,timeout 600}` L1846; `subagent_runtime{checkpoint_enabled:false,max 3/64,queue,300s}` L2201; `subagent_batches{enabled:false,…}` L2296; `verification:` L2316 (còn tiếp sau L2316 — ngoài phạm vi đọc nhanh).
- `config/database_config.py` — `DatabaseConfig` unified: sqlite = 1 file `deerflow.db` WAL + busy-timeout 5s; postgres = cùng URL, pool độc lập; memory = MemorySaver + in-memory stores; `postgres_url` dùng `$DATABASE_URL`; `CheckpointDeltaConfig{snapshot_frequency:10}` restart-required, match mọi process (cadence baked vào compiled graph channel table); `checkpoint_channel_mode full|delta`.
- `CheckpointerConfig` (`config/checkpointer_config.py`): `type memory|sqlite|postgres`, sqlite default `store.db`, sqlite `file:` URI rejected, postgres cần DSN + extra `deerflow-harness[postgres]`; `postgres_schema` validate `POSTGRES_SCHEMA_PATTERN`.
- `.env.example` mapping (key → dùng ở đâu): LLM keys (OPENAI/GEMINI/DEEPSEEK/… + OpenAI-compatible hosts), search/fetch (SERPER+BASE_URL, EXA+BASE_URL, SERPLY, TAVILY, WEBZ, JINA, INFOQUEST, SOFYA, SPECSTREAM, UNBROWSE), `IMAGE_GENERATION_{PROVIDER,API_KEY,BASE_URL,MODEL,SIZE}` (image skill), `MINIMAX_API_KEY/HOST` (music/podcast skill), `GITHUB_TOKEN` (github-deep-research), `E2B/BOXD/BYTEPLUS_*` (sandbox), `FEISHU/SLACK/TELEGRAM/DISCORD` (channels), `LANGSMITH_*` + `MONOCLE_*` (tracing, monocle qua env không qua config.yaml), `DATABASE_URL` (postgres backend), `GATEWAY_CORS_ORIGINS`, `DEER_FLOW_GATEWAY_STARTUP_TIMEOUT`, `BIND_HOST/PORT`, `AUTH_TRUSTED_PROXIES`, `DEER_FLOW_INTERNAL_AUTH_TOKEN`, `DEER_FLOW_CREDENTIALS_KEY` (Fernet rotate CSV), `PROVISIONER_API_KEY`, SSR `DEER_FLOW_INTERNAL_GATEWAY_BASE_URL/TRUSTED_ORIGINS`, CLI-subscription `CLAUDE_CODE_OAUTH_TOKEN/ANTHROPIC_AUTH_TOKEN/CREDENTIALS_PATH`, `GATEWAY_ENABLE_DOCS`.
- Bootstrap floor: `persistence/bootstrap.py` — `_CANONICAL_0019_SCHEMA_FLOOR` (không derive từ Base.metadata), `_BASELINE_REVISION="0001_baseline"`, `_PG_LOCK_KEY=0x0DEE_12F1_0BEE_3682`, allowlist bảng/cột L139-172/216-253 (WS05). Heads migration hiện tại: `0064_coordination_channel_origin` (thêm `coord_tasks.channel_origin` nullable qua `safe_add_column`).

## 7. L6 — Test/bench liên quan (ghi nhận, không chạy)

- `tests/test_persistence_bootstrap.py` (pin `_BASELINE_REVISION` + baseline table/index constants vs 0001 thực tế).
- Skill tests thuộc WS03 (loader/storage) — WS17 không đụng.
- Checkpointer bench `test_bench_checkpoint_{production,channels}.py` (WS05).

## 8. L7 — Undocumented / Orphan / Khoảng trống WS17 vét được

- `skill-reviewer` fixtures là corpus adversarial sẵn có (prompt-injection + blocked + zh-mojibake) — chưa thấy doc nào nói có chạy trong CI gate hay chỉ là tài liệu mẫu.
- `surprise-me` + `bootstrap/SOUL` là skill hành vi/meta, wiring khác skill tool-call thông thường (chưa rõ tool surface).
- `chart-visualization/scripts/generate.js` là script Node duy nhất giữa rừng Python — sandbox exec path có cover `.js` không (thuộc WS04).
- `0046` LargeBinary `deferred=True` ở model nhưng migration dùng `LargeBinary()` thường — portable OK, chỉ lưu ý.
- `config.example.yaml` sau L2316 (`verification:` trở đi) chưa đọc trong WS17 — đề xuất WS07 vét nốt nếu cần full v68.

## 9. L8 — Rủi ro & câu hỏi mở

1. Skill scripts gọi API trả phí (MiniMax/image/video/ppt) — ai giữ key, quota/guard ở đâu (`.env` chỉ khai báo, enforcement thuộc adapter)?
2. `skill_mutation_*` 5 bảng có writer service nào ngoài migration (owner/generation/deleting lifecycle) — thuộc WS09/WS10?
3. `deferred_discovery` bật: `describe_skill` tool có authz giống durable render filter không?
4. `CachedHistorySaver` run-scoped delete chỉ dựa LRU/TTL — thread delete purge có race với concurrent read?
5. `snapshot_frequency`/channel mode mismatch giữa processes — có fail-loud hay silent divergence?
6. Cross-replica skills cache reset marker: clock skew giữa replicas ảnh hưởng lease/signature?

## Evidence index (file+symbol+lines @5f513a64)

- `skills/public/*/SKILL.md` (23 files) + fixtures `skill-reviewer/evals/fixtures/*/SKILL.md` (6) + `systematic-literature-review/evals/*.json` + `skill-creator/{agents,references,eval-viewer}` + `skill-reviewer/references/*` (5) + scripts 23 files (liệt kê §2).
- `backend/packages/harness/deerflow/agents/lead_agent/prompt.py:43-64 caches; 102 waiters; 159 _load_enabled_skills; 163 _start_enabled_skills_refresh; SKILLS_CACHE_RESET_MARKER SharedResetMarker("skills-cache-reset")`.
- `backend/packages/harness/deerflow/agents/thread_state.py:334-387 SkillEntry + merge_skill_context; 477 skill_context; 600 delta; _SKILL_CONTEXT_MAX_ENTRIES=8; _SKILL_DESCRIPTION_MAX_CHARS=500`.
- `backend/packages/harness/deerflow/agents/middlewares/durable_context_middleware.py:98-137 _render_durable_context_data (skill_block sau ledger)`.
- `backend/packages/harness/deerflow/config/skills_config.py: SkillsConfig{use default LocalSkillStorage, path resolution 4 tầng, container_path normalize, deferred_discovery}`.
- `backend/packages/harness/deerflow/persistence/skill_mutations/model.py + __init__.py; migrations/versions/0046_skill_mutations.py (rev 0046←0045, 5 tables+indexes+downgrade)`.
- `backend/packages/harness/deerflow/runtime/checkpointer/{provider.py (sync singleton+context, _resolve_checkpointer_config), async_provider.py:40-220, cached_saver.py (CachedHistorySaver, _COMPOSE_MAX_DEPTH=8), thread_spans.py (list_thread_spans, ThreadSpan), seed.py}`.
- `backend/packages/harness/deerflow/config/{checkpointer_config.py (CheckpointerConfig), database_config.py (DatabaseConfig unified + CheckpointDeltaConfig freq 10), skill_evolution_config.py, skill_scan_config.py}`.
- `config.example.yaml: config_version 68 (L23); sections L46-L2316+ (keys §6); database/postgres_url $DATABASE_URL`.
- `.env.example` (keys §6).
- `backend/packages/harness/deerflow/persistence/bootstrap.py: _FORWARD_COMPATIBLE_REVISION 0019; floor; _BASELINE_REVISION 0001; _PG_LOCK_KEY; _BASELINE_TABLE/INDEX_NAMES`.
- `persistence/migrations/versions/0064_coordination_channel_origin.py (head)`.
