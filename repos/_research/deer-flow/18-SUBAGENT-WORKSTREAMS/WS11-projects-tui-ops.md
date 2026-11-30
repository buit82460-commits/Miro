# WS11 — Projects / Uploads-Artifacts-Blob / TUI / Operator Tooling-Migrations
(Bổ sung Domain Exploration Agent — vùng nguy cơ WS08)

- Snapshot cứng: `C:\Miro\repos\deer-flow @ 5f513a64ace8da64278fc3f6592024cfce7f960e` (main)
  - `git rev-parse HEAD` → `5f513a64ace8da64278fc3f6592024cfce7f960e`
  - `git log -1` → `fix(runtime): fence delayed memory stream cleanup by generation (#8784) 2026-11-30`
  - `git status --short` → sạch (working tree clean tại thời điểm khảo sát)
- Nguyên tắc: SOURCE FIRST; không sửa code DeerFlow/Miro; không tích hợp; mọi kết luận có file+symbol+lines+commit.
- Commit mới nhất chạm vùng này: `7239fb5a4 fix(gateway): preserve project documents during trash reconciliation (#8801)` (projects/trash); `5f964ba2f fix(projects): keep shelf index entries line-atomic (#8521)`; `a50663c2f fix(uploads): reject colons in normalize_filename like the skill installer (#8351)`; `ec2c881c6 fix(tui): handle closed pipes when flushing short --print answers (#8388)`.

---

## 1. Projects domain (CRUD + documents shelf + memory + trash + context)

### 1.1 Gateway routers (projects surface)
- `backend/app/gateway/routers/projects.py:1-294` @5f513a64
  - `router = APIRouter(prefix="/api/projects")` — L27-22 (`router` line 22).
  - Models: `ProjectResponse` L27-34, `ProjectCreateRequest` L37-40, `ProjectPatchRequest` L43-47, `ProjectListResponse` L50-51, `ProjectMemoryFactResponse` L54-58, `ProjectMemoryResponse` L61-64, `ProjectMemoryPatch` L67-68, `ProjectMemoryPromotion` L71-72, `ProjectsConfigResponse` L121-125, `ProjectThreadResponse` L128-148 (redact secrets via `redact_metadata_secrets` L147).
  - Memory endpoints L92-118: `GET/PATCH /{id}/memory`, `DELETE /{id}/memory/{fact_id}`, `POST /{id}/memory/{fact_id}/promote` — qua `_memory_call()` L80-89 (`run_drained_write` cho write, `asyncio.to_thread` cho read).
  - Quy tắc: `_validate_instructions_length` L180-190 (422 theo UTF-8 bytes, không truncate); `_not_found()` L163-165 fail-closed (foreign ≡ missing → 404); config route `/config` đặt trước `/{project_id}` L208-220 để không bị nuốt.
  - Threads: `GET /{id}/threads` L270-294 — check project tồn tại, chỉ `archived=False`, `require_permission("projects","read")+("threads","read")`.
- `backend/app/gateway/routers/project_documents.py:1-60+` @5f513a64
  - Docstring L1-10: shelf API Phase-2 Slice B, prefix `/api/projects/{project_id}/documents`, fail-closed 404, memory-backend → 503 `"Projects"`.
  - Imports L24-46: dùng chung `ThreadUploadIngestionService`, `add_staged_document/stage_document_bytes/stage_document_copy_for_attach`, `enqueue_summary`.
  - `ProjectDocumentResponse` L54-60+: chỉ active row, giấu `user_id/stored_relpath/trash fields`.
- `backend/app/gateway/routers/project_thread_files.py:1-50+` @5f513a64
  - `GET /api/projects/{project_id}/thread-files` — read-only aggregation uploads+outputs của member threads, không storage riêng, `groups[].truncated` OR vào envelope (L1-13).
  - Dùng `list_files_in_dir`, `output_artifact_url/upload_artifact_url`, `run_file_io` (L26-29).

### 1.2 Harness projects services
- `backend/packages/harness/deerflow/projects/documents.py:1-80` @5f513a64
  - `shelf_relpath(project_id, sha256, document_id)` L72-74: namespace content-addressed `{project}/documents/{sha256[:2]}/{sha256}/{doc_id}`.
  - `validate_shelf_filename()` L57-69: reject path separator, `normalize_filename`, 255 UTF-8 bytes.
  - `ShelfUploadTooLargeError` L53-54 → 413; `original_file_path()` L77-79.
- `backend/packages/harness/deerflow/projects/trash.py:1-60` @5f513a64
  - Restore = re-point DB (`stored_relpath` projects-root-relative, không move file); purge unlink original + `derived/converted.md` trong row-locked transaction; sweep lazy + startup, `.staging`/stray >24h, detect-not-delete (§15.17) — L1-18.
  - `_ORPHAN_GUARD = 24h` L47; `_unlink_document_file()` clear read-only bit (Windows) L57-60.
- `backend/packages/harness/deerflow/projects/memory.py:1-60` @5f513a64
  - `MAX_FACTS=30` L25, `MAX_BYTES=2048` L26; `render_memory()` whole-facts-only + escape tags L34-42; `_eligible()` scope=project/durability=durable/authority=descriptive + confidence 0.7–1 + content ≤300 chars L45-59.
- `backend/packages/harness/deerflow/projects/context.py:1-50` @5f513a64
  - `resolve_project_context()` L50 pins `{project_id,name,instructions,shelf}` dưới server-owned `PROJECT_CONTEXT_KEY`; render `<project>`+`<documents>` chỉ ride model request, không persist vào `state["messages"]`/checkpoint (L1-12).
  - `_RESOLVABLE_PROJECT_STATUSES={"active","archived"}` L32; marker `deerflow_project_context` L40 + ID prefix L44 + provenance kind `dynamic_context_project` L47.
- `backend/packages/harness/deerflow/projects/summaries.py`, `tools.py` (enqueue_summary, project tools) — router documents gọi `enqueue_summary`; chi tiết signal đã có trong grep `get_project_memory_repository`, `MAX_FACTS`.
- Config: `backend/packages/harness/deerflow/config/projects_config.py` (`ProjectsConfig`: `instructions_max_bytes`, `trash_retention_days`) — router đọc qua `get_app_config().projects` (`_projects_config()` L168-177).

### 1.3 Persistence projects
- `backend/packages/harness/deerflow/persistence/projects/sql.py:1-60` @5f513a64
  - `ProjectRepository` L59+ / `ProjectDocumentRepository`; ownership qua `resolve_user_id(..., AUTO)`, foreign ≡ missing (L1-14).
  - `delete` = membership-clearing (RFC v2 §5.1) + shelf-trash statement (§8.1) trong cùng transaction+row lock; không filesystem work (bytes immutable, hash-qualified) (L6-13).
  - `_begin_immediate_if_sqlite()` L39-42 (BEGIN IMMEDIATE vì SQLite không row lock).
  - Errors: `ProjectInstructionsConflictError` L45-46, `ProjectNotAssignableError` L49-56.
- `backend/packages/harness/deerflow/persistence/projects/model.py` — `ProjectRow`, `ProjectDocumentRow` (tham chiếu từ sql.py L28, memory.py L21).
- Migrations projects:
  - `.../migrations/versions/0019_projects.py:21-37` — tạo `projects(id,user_id,name,instructions,presentation,status,created_at,updated_at)` + `ix_projects_user_id/status`.
  - `0020_threads_meta_project_id.py:23-27` — `threads_meta.project_id nullable + index`.
  - `0024_project_documents.py:23-45` — tạo `project_documents(...project_id,sha256,trashed_at,trash_origin...)` + 4 index.
  - `0037_project_document_summaries.py:27` — `safe_add_column(project_documents, summary Text nullable)`.
  - `0054_project_memory.py:14` — `safe_add_column(projects, memory JSON nullable)`.
  - Chain `0024→0025_repair_run_change_seq`, `0037→0038_channel_thread_bindings`, `0054→0055_thread_shares` (down_revision trong các file tương ứng).

---

## 2. Uploads / Artifacts / Blob

### 2.1 Uploads pipeline
- `backend/app/gateway/routers/uploads.py:1-531` @5f513a64
  - Prefix `/api/threads/{thread_id}/uploads` (L47); limits `max_files=10/max_file_size=50MB/max_total_size=100MB` (L69-72); `UploadResponse.success` = "ít nhất 1 file stored" (L480-488, gate #7122/#7160).
  - Staging atomic: `_prepare_upload_destination()` L221-238 (mkstemp `.upload-*.part`); `_link_staged_no_overwrite()` L241-288 (`os.link` là no-overwrite guard, phân loại sau failure); `_commit_upload_temp_no_overwrite()` L291-309; `_pure_destination()` L198-218 (lstat reject non-regular, traversal check).
  - Sandbox perms: `_make_file_sandbox_writable()` L123-133 / `readable` L136-146 qua `apply_upload_sandbox_permits` (O_NOFOLLOW+fchmod); `_sync_upload_to_sandbox()` L352-354.
  - `POST ""` L394-491: thin adapter qua `ThreadUploadIngestionService`; reserved-name check `is_reserved_upload_filename` L424-428; `UnsafeFilenameError/UnsafeUploadDestinationError` → skipped_files (L453-464); limits 413 (L417).
  - `GET /limits` L494-502, `GET /list` L505-514 (`run_file_io`), `DELETE /{filename}` L517-531 (PathTraversalError→400, missing→404).
- `backend/app/gateway/upload_ingestion.py:1-60` @5f513a64
  - `ThreadUploadIngestionService` — owns staging→claim→size→conversion→perms→sandbox sync; 2 callers (uploads endpoint + shelf attach); collaborators resolve qua `routers.uploads` module object để test patch bind một pipeline (L1-27).
- `backend/packages/harness/deerflow/uploads/manager.py:1-100` @5f513a64
  - Pure logic, no FastAPI (L1-5); `UPLOAD_STAGING_PREFIX=".upload-"`, `SUFFIX=".part"`, `UPLOAD_STAGING_MIN_AGE=24h` (L37-41); `_COMPOUND_SUFFIXES` tar.* (L51-65); `get_uploads_dir/ensure_uploads_dir` (L84-94) qua `get_paths().sandbox_uploads_dir(thread,user)`; `normalize_filename()` L97+ (colon reject — xem commit a50663c2f).
  - `companions.py`: `register_companion/unregister_companion` (ingestion L45 import); `uploads/AGENTS.md` quy tắc publication/companion/listing (atomic no-replace link, capture source một lần, ownership = recorded identity, listing best-effort snapshot, FS qua `run_file_io`).
- Middleware/tools: `agents/middlewares/uploads_middleware.py`, `tools/builtins/list_uploaded_files_tool.py` (agent liệt kê uploads); `utils/file_conversion.py` (`CONVERTIBLE_EXTENSIONS`, `convert_file_to_markdown`), `uploads.auto_convert_documents` default False (uploads.py L379-391).

### 2.2 Artifacts
- `backend/app/gateway/routers/artifacts.py:1-80` @5f513a64
  - Prefix `/api`; `reserve_artifact_write()` L63-72 serialize edit vs run qua `RunManager.reserve_thread_operation(kind=artifact_write)`; `_normalize_editable_artifact_path()` L75-80 (outputs-only, double-check `normalize_outputs_virtual_path` + `resolve_outputs_confined_path`).
  - Caps: `MAX_SKILL_ARCHIVE_MEMBER_BYTES=16MB` L43, `MAX_EDITABLE_ARTIFACT_BYTES=2MB` L45, `MAX_VIEWED_IMAGE_BLOB_BYTES=20MB` L46; `_ARTIFACT_COPY_BEFORE_STREAM = os.name=="nt"` L48.
  - `ArtifactUpdateRequest(content, expected_sha256 hex64)` L52-54.
- Liên quan: `gateway/artifact_archive.py` (`ArtifactArchiveError/Result` L32-40), `gateway/extension_artifacts.py`, `tools/artifact_registry.py`, `tools/artifact_handoff.py`, `sandbox/artifact_snapshot.py`, `agents/middlewares/artifact_capture_middleware.py + artifact_resolution_middleware.py`, routers `thread_runs.py:383 ArtifactArchiveManifestResponse`.

### 2.3 Blob store (content-addressed, disabled by default)
- `backend/packages/harness/deerflow/config/blob_storage_config.py:1-80` @5f513a64 — chỉ host-shared fields `enabled/backend/backend_config` (L21); `enabled=False` default (L27-30); backend = registered name hoặc import path, fail-fast (L31-43); `backend_config` verbatim cho backend (L44-54); singleton refresh qua `get_app_config()` reload (L61-79).
- `backend/packages/harness/deerflow/storage/manager.py:1-60` @5f513a64 — factory scan `storage/backends/<name>/` qua `STORE_CLASS`; `get_blob_store_if_enabled()` (producers, None = no-op) vs `get_blob_store()` (require, raise `BlobNotConfiguredError`); fail-fast backend unresolvable (L1-20, L51-60).
- `storage/contract.py` (`BlobStore/BlobNotConfiguredError/BlobStoreError`), `storage/backends/local_fs/` (`local_fs_store.py`), `storage/AGENTS.md` rules (digest verify on read, atomic publish + concurrent writer, kind validation, sidecar metadata-only, no GC ở module này).
- Tham chiếu migration: `0046_skill_mutations.py:76-77,112-113` cột `before/after/package/candidate_blob LargeBinary` (skill blobs, không phải blob-store refs).

---

## 3. TUI (terminal workbench — shell over embedded client)

Vị trí: `backend/packages/harness/deerflow/tui/` (16 files: `__init__/__main__/AGENTS.md/app.py/cli.py/command_registry.py/input_history.py/message_format.py/persistence.py/render.py/runtime.py/session.py/theme.py/view_state.py/widgets/{__init__,composer}.py`) @5f513a64. Guide: `tui/AGENTS.md` (logic ở pure layers `view_state.reduce` + `runtime.translate`; `cli.py` lazy import client; worker = daemon Thread, không Textual worker).

- `tui/app.py:1-934` — `DeerFlowTUI(App)`:
  - `_Run` dataclass L48-62 (cancelled/finished/started/stopped, `worker_running()`).
  - BINDINGS L190-204 (Ctrl+C interrupt/quit, Up/Down history-vs-palette, Tab/Esc/Enter palette, PgUp/PgDn).
  - `__init__(session, plan)` L206-231; `compose()` header/scroll/status/palette/composer L235-246.
  - Builtins `_handle_builtin()` L469-520: quit/new/clear/model/threads-switch/resume/goal/skills/mcp/memory/usage/config/tools/uploads/artifacts/details; `/uploads` → `client.list_uploads(thread)` L677-690; `/artifacts` = inline notice L515-516.
  - Run lifecycle: `_send_to_agent()` L694-724 (busy/quit-pending/interrupted-run cùng thread guard, uuid thread mới); `_start_run_thread()` daemon Thread L726-730; `_stream_worker()` L732-745; `_stream_run()` L747-774 (writer.ensure_created best-effort, title chỉ persist khi finished+not-cancelled L773-774); `_on_stream_action()` identity+thread check L776-784; `_on_action()` coalesce render L786-799.
  - Overlays: model picker L524-541, thread switcher L543-566, `/resume` L568-582, `/goal` status/clear/from-chat(not-supported)/set L593-636.
- `tui/runtime.py:1-120` — `translate(event)` L41-54 (messages-tuple→AssistantDelta/ToolStarted/ToolResult, end→RunEnded+usage, values.title→ThreadTitle; custom không render); `stream_actions()` L99-114 bracket RunStarted…RunEnded, model error → AssistantError row.
- `tui/session.py:1-103` — `Session(client, writer, _loop)`; `resolve_thread/resolve_ref` (id trước, title sau, fallback literal + `validate_thread_id`) L27-64; `recent_threads` L66-67; `open_session(persistence=True)` L84-103 (checkpointer + `build_persistence()`; headless `persistence=False`).
- `tui/persistence.py:1-60` — `ThreadMetaWriter` (threads_meta row cho local default user để Web UI thấy TUI threads); `_LoopThread` single-loop daemon (L28-53), bridge timeout 15s + cancel (L40-50); best-effort, memory-backend → no-op (L1-16).
- `tui/cli.py:1-120+` — `LaunchPlan(mode=tui/print/json/headless-help...)` L28-38; `build_parser()` L51-92 (`--print/--json/--tui/--tui-transparent/--cli/--continue/--resume/--recursion-limit`); `plan_launch()` pure (L119+); lazy Textual import.
- `tui/command_registry.py` (4699 bytes) — `BUILTIN_COMMANDS` 18 lệnh (help/new/clear/threads/switch/resume/goal/model/skills/tools/mcp/memory/uploads/artifacts/details/usage/config/quit); `build_registry()` merge enabled skills (trừ `RESERVED_SLASH_SKILL_NAMES`); `resolve()` → builtin/skill/unknown/message; `format_command_help()` khỏi drift.
- `tui/view_state.py` (13633 bytes) — `initial_state/reduce` + actions (`UserSubmitted/AssistantDelta/AssistantError/ToolStarted/ToolResult/RunStarted/RunEnded/ThreadTitle/SystemMessage/ClearRows`); `tui/render.py`, `message_format.py`, `theme.py` (SYMBOLS spinner), `input_history.py`, `widgets/composer.py` (multiline, slash-args giữ whitespace).
- User doc: `docs/TUI.md` (theo tui/AGENTS.md).

---

## 4. Scripts / operator tooling / migrations (vùng WS08)

### 4.1 Root `scripts/` (orchestration, CI, deploy, doctor)
`scripts/AGENTS.md` + file list @5f513a64: `wizard/` (setup wizard: `wizard.py/ui/steps/{search,llm,execution,channels}/providers/writer`), `pnpm.py`, `doctor.py` (46795B), `deploy.sh` (26350B), `docker.sh`, `dev_multi_instance.{py,sh}`, `check*.{py,sh}` (`check.py/check.sh/check_extension.py/check_agent_guidance.py/check_label_declarations.py/check_config_version.sh/check_chart_{sandbox_service,sandbox_storage,skill_upload_size}.sh/check-data-not-in-use.sh`), `config-upgrade.sh`, `configure.py`, `bump_version.sh`/`verify_versions.sh` (version 4 nơi đồng bộ), `ci_changed_scopes.py`, `sync_labels.py`, `sync_extension_documentation.py`, `support_bundle.py`, `setup-sandbox.sh`, `sandbox-mode.sh`, `serve.sh`, `start-daemon.sh`, `wait-for-port.sh`, `test-config-version.sh`, `tool-error-degradation-detection.sh`, `scan_changed_blocking_io.py`, `detect_{uv_extras,thread_boundaries,blocking_io_static}.py`, `review_changed_public_skills.py`, `skill_review_waivers.py`, `setup_wizard.py`, `run-with-git-bash.cmd`, `load_memory_sample.py`, `export_claude_code_oauth.py`, `dotenv_exports.py`, `nginx*.sh`, `dev_multi_instance.*`, `cleanup-containers.sh`, `detect_uv_extras.py`.

### 4.2 `backend/scripts/` (migrate + demo + eval)
- `migrate_user_isolation.py` (17217B), `migrate_memory_markdown.py` (5653B), `migrate_agents_to_db.py` (5444B) — user-isolation/memory/agents migrations offline.
- `run_producer_fencing.py`, `run_replay_gateway.py`, `record_gateway.py`, `subagent_history_inventory.py`, `manual_task_continuity_check.py`, `e2e_safety_termination_demo.py`, `eval_memory_prescreen.py` (55671B), `eval_typesafe_risk_gate.py` + `typesafe_risk_gate_cases.json`, `build_fixture_from_jsonl.py`, `_autogen_revision.py`, `benchmark/`.

### 4.3 Alembic migrations (chain head ≈ 0064)
`backend/packages/harness/deerflow/persistence/migrations/versions/` — `env.py`, `_helpers.py` (safe_add/drop_column idempotent), `_env_filters.py`; guide `migrations/AGENTS.md` (bootstrap `create_all`+stamp head cho DB trống, advisory lock PG, downgrade refused khi forward policy, revision mới nullable-no-default + test cả upgrade/downgrade, `make migrate-rev MSG=`).
- Vùng WS11: `0019_projects`, `0020_threads_meta_project_id`, `0024_project_documents`, `0037_project_document_summaries`, `0054_project_memory` (chi tiết §1.3); lân cận uploads/artifacts: `0012_mcp_task_results.result_artifact JSON`, `0033_batch_result_artifact` (subagent_batch_items.result_artifact), `0046_skill_mutations` blob columns, `0055_thread_shares` (+share_artifacts), `0056_coordination_task_state.project_id`, `0057_coordination_workers.coord_artifacts`.
- Persistence guide (`persistence/AGENTS.md`): JSON qua `dumps_json_safe`, `BEGIN IMMEDIATE` SQLite, `FOR UPDATE SKIP LOCKED` không serialize SQLite readers, claim/commit patterns, engines cùng `search_path`.

---

## 5. Điểm nguy cơ WS08 (Projects/Uploads/TUI/Ops) — ghi nhận, không sửa

1. **Upload staging race đã được fence bằng `os.link` nguyên tử** (`routers/uploads.py:241-288` + `uploads/AGENTS.md`): pre-link multi-link check từng gây 500 giả trên concurrent same-name → nay classify sau failure (winner link→unlink `nlink==2` không còn misclassified). WS08 cần re-verify bằng `tests/test_uploads_*.py` + blocking-IO suite khi chạm.
2. **`.part` orphan sweep vs multi-replica**: lone young `.part` được giữ (uploads/AGENTS.md); `UPLOAD_STAGING_MIN_AGE=24h` + shelf `.staging` guard 24h (`trash.py:45-47`, `manager.py:41`) — operator dọn tay file <24h có thể giết in-flight copy.
3. **Shelf file-before-row + dedup first-writer-wins** (`projects/documents.py:1-20`): crash giữa rename và insert để lại namespace mồ côi (chỉ sweep phát hiện, không xóa — `trash.py:12-15`). Re-upload sau trash vào fresh namespace (§6.2) — disk tăng đơn điệu nếu không purge.
4. **Trash purge trong row-locked transaction** (`trash.py:3-15`): unlink error (trừ FileNotFound/read-only-retry) rollback row deletion → trashed row retryable; retention sweep lazy + startup, không daemon (§15.9).
5. **Project delete = row transitions, không filesystem** (`persistence/projects/sql.py:6-13`): bytes shelf immutable/hash-qualified nên an toàn, nhưng disk chỉ giảm khi purge trash hết hạn.
6. **TUI title/interrupt race** (`tui/app.py:694-784`): interrupted worker vẫn stream tới event kế tiếp rồi checkpoint; guard chặn send mới trên cùng thread + `/new|/resume` cho tới khi worker return; title chỉ persist khi `finished and not cancelled` (L773) — tránh truncated guess của title middleware. Quit hai lần = bỏ checkpoint dở (L832-845).
7. **TUI persistence best-effort** (`tui/persistence.py:1-16,56-60`): memory-backend → no-op (TUI threads vô hình Web UI); bridge timeout 15s cancel DB work; engine bound loop tạo ra nó — sai loop = lỗi teardown.
8. **Blob store disabled-by-default + fail-fast backend** (`blob_storage_config.py:27-43`, `storage/manager.py:11-20`): producer chưa migrate là no-op; đổi `root`/`backend` không plan sẽ strand refs; GC không ở module này — liveness từ checkpoint rows (storage/AGENTS.md).
9. **Migration chain ordering bằng `down_revision`, không bằng số prefix** (migrations/AGENTS.md): chèn revision giữa chain đã ship = never-run ở DB đã stamp qua điểm đó; rolling upgrade/rollback cần cột mới nullable-no-default + backfill riêng.
10. **Operator scripts drift**: `plugins/middlewares` chỉ ở `config.yaml` (không API-write), secret mounts, single-file bind-mount staleness, `$NAME` resolve-once (config/AGENTS.md) — WS08 chạm deploy/multi-instance cần đọc `docker/AGENTS.md`, `scripts/AGENTS.md`, `docs/CONFIGURATION.md`.

---

## 6. File index (đường dẫn + symbol chính + dòng, tất cả @5f513a64)

| Vùng | File | Symbol / đoạn |
|---|---|---|
| Projects API | `backend/app/gateway/routers/projects.py` | router L22; models L27-148; `_memory_call` L80-89; endpoints L92-294; `_projects_config` L168-177; `_validate_instructions_length` L180-190 |
| Shelf API | `backend/app/gateway/routers/project_documents.py` | router L51; `ProjectDocumentResponse` L54-60; imports ingestion/documents/summaries L24-46 |
| Thread-files view | `backend/app/gateway/routers/project_thread_files.py` | router L34; `ThreadFileEntry` L37-44; `ThreadFileGroup` L47+ |
| Uploads API | `backend/app/gateway/routers/uploads.py` | router L47; limits L69-72; staging L198-345; `POST` L394-491; limits/list/delete L494-531 |
| Ingestion | `backend/app/gateway/upload_ingestion.py` | `ThreadUploadIngestionService` L1-60+ |
| Artifacts API | `backend/app/gateway/routers/artifacts.py` | router L39; caps L43-48; `ArtifactUpdateRequest` L52-54; `reserve_artifact_write` L63-72 |
| Archive | `backend/app/gateway/artifact_archive.py` | `ArtifactArchiveError` L32; `ArtifactArchiveResult` L40 |
| Projects svc | `backend/packages/harness/deerflow/projects/documents.py` | `validate_shelf_filename` L57-69; `shelf_relpath` L72-74; `original_file_path` L77-79 |
| Trash svc | `backend/packages/harness/deerflow/projects/trash.py` | `_ORPHAN_GUARD` L47; `_unlink_document_file` L57-60 |
| Memory svc | `backend/packages/harness/deerflow/projects/memory.py` | `MAX_FACTS` L25; `render_memory` L34-42; `_eligible` L45-59 |
| Context | `backend/packages/harness/deerflow/projects/context.py` | `resolve_project_context` L50; marker/prefix/provenance L40-47 |
| Summaries | `backend/packages/harness/deerflow/projects/summaries.py` | `enqueue_summary` (được router documents gọi) |
| Projects persist | `backend/packages/harness/deerflow/persistence/projects/sql.py` | `ProjectRepository` L59; `_begin_immediate_if_sqlite` L39-42; errors L45-56 |
| Projects model | `backend/packages/harness/deerflow/persistence/projects/model.py` | `ProjectRow`, `ProjectDocumentRow` |
| Uploads mgr | `backend/packages/harness/deerflow/uploads/manager.py` | staging consts L37-41; compound suffix L51-65; `get/ensure_uploads_dir` L84-94; `normalize_filename` L97+ |
| Companions | `backend/packages/harness/deerflow/uploads/companions.py` | `register_companion/unregister_companion` |
| Blob config | `backend/packages/harness/deerflow/config/blob_storage_config.py` | `BlobStorageConfig` L24-54; `get_blob_storage_config` L61-79 |
| Blob factory | `backend/packages/harness/deerflow/storage/manager.py` | `get_blob_store_if_enabled/get_blob_store` L11-20; `_import_backend_module` L51-56 |
| Blob contract | `backend/packages/harness/deerflow/storage/contract.py` | `BlobStore/BlobNotConfiguredError/BlobStoreError` |
| Blob backend | `backend/packages/harness/deerflow/storage/backends/local_fs/local_fs_store.py` | `STORE_CLASS` backend `local_fs` |
| TUI app | `backend/packages/harness/deerflow/tui/app.py` | `_Run` L48-62; BINDINGS L190-204; `_handle_builtin` L469-520; run lifecycle L694-799 |
| TUI runtime | `backend/packages/harness/deerflow/tui/runtime.py` | `translate` L41-54; `stream_actions` L99-114 |
| TUI session | `backend/packages/harness/deerflow/tui/session.py` | `Session` L21-67; `open_session` L84-103 |
| TUI persist | `backend/packages/harness/deerflow/tui/persistence.py` | `_LoopThread` L28-53; `ThreadMetaWriter` L56-60+ |
| TUI cli | `backend/packages/harness/deerflow/tui/cli.py` | `LaunchPlan` L28-38; `build_parser` L51-92; `plan_launch` L119+ |
| TUI registry | `backend/packages/harness/deerflow/tui/command_registry.py` | `BUILTIN_COMMANDS` 18 lệnh; `build_registry/resolve/format_command_help` |
| TUI state | `backend/packages/harness/deerflow/tui/view_state.py` | `initial_state/reduce` + action types |
| Migrations | `.../persistence/migrations/versions/0019_projects.py`, `0020_*`, `0024_*`, `0037_*`, `0054_*` | upgrade/downgrade như §1.3 |
| Backend scripts | `backend/scripts/migrate_{user_isolation,agents_to_db,memory_markdown}.py`, `run_{producer_fencing,replay_gateway}.py`, `record_gateway.py`, `subagent_history_inventory.py` | operator/migration tooling |
| Root scripts | `scripts/{doctor.py,deploy.sh,docker.sh,check*.py,config-upgrade.sh,...}`, `scripts/wizard/` | operator/CI tooling |
| Docs | `backend/docs/blob-storage.md`, `docs/TUI.md`, `docs/FILE_UPLOAD.md`, `docs/CONFIGURATION.md` | tham chiếu operator |

---

## 7. Lệnh verify (không chạy — chỉ ghi nhận, theo AGENTS.md từng vùng)

```bash
cd backend && python -m pytest tests -q -k "project or upload or artifact or blob or tui or migration"  # TUI/persistence/uploads/migrations suites
cd backend && make test-blocking-io     # bắt buộc sau mọi thay đổi file/config/network read (routers/AGENTS.md, uploads/AGENTS.md, storage/AGENTS.md)
cd backend && make test                 # offline suite (backend/AGENTS.md)
cd backend && python -m pytest tests/test_blob_store.py -q   # blob backend mới
```

---

*Hết WS11. Không sửa code; không side-effect ngoài: chỉ đọc + ghi duy nhất file này.*
