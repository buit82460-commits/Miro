# Subagent 10 — Data, Memory, Knowledge, Library & Artifacts

- Repo root: `C:\Miro`, Branch: `ui/port-prototype-v2`, HEAD: `85bc426780c668c87c518fdb241b19b0545dd73a4`
- Ngày: 2026-11-30. Chỉ đọc source trực tiếp, không sửa code.
- Quy hoạch tham khảo: `docs/capability/capability-map.md` (KHÔNG coi là code). Tham khảo ideas: `Tổng hợp ideas/Miro.txt`, `Tổng hợp ideas/MIRO-Research-Consolidation-v1.md` (chỉ đối chiếu, không lấy làm evidence code).

## 1. Database (SQLite là DB duy nhất tìm thấy)

**Hiện trạng code:**
- `apps/backend/src/miro/storage/db.py:1-113` — `TaskStore`: SQLite + WAL + `busy_timeout=5000`, schema `schema_version / tasks / events`. API: `upsert_task`, `get_by_id`, `get_by_request_id`, `append_event`, `find_active_by_dedupe`, `events`, `recent(limit≤100)`, `close`.
- `apps/backend/src/miro/storage/registry.py:51-155` — `RenderStore` (PK `request_id`, `render_id=rnd_<request_id>`, idempotent replay; 409 khi cùng id khác nội dung) và `PublicationStore` (khóa kép `(publication_id, attempt_id)`, idempotent replay).
- `apps/backend/src/miro/library/store.py:9-42` — `LibraryStore` SQLite: bảng `assets / collections / asset_renders / render_posts`.
- `apps/backend/src/miro/studio/store.py:67-169` — `IdempotentStore`: in-RAM + persist JSON `idempotency.json` (atomic write tmp+fsync+replace, `storage/store.py:50-64`), không phải SQL.
- Không tìm thấy Postgres/MySQL/Mongo/Redis/vector-DB trong `apps/backend/src/miro/**` (grep `postgres|mongodb|redis|qdrant|chroma|faiss|pgvector` không trúng trong các store đã đọc; backend dùng file SQLite dưới `C:\Miro\var` qua `MIRO_BE_DB_DIR`, `storage/registry.py:15-18`).
- `MIRO_BE_DB_DIR` mặc định `C:\Miro\var` (`storage/registry.py:16`, `main.py` wiring `var/threads-library.db`, `threads-renders.db`, `threads-publications.db` — xem `main.py:188-199`).

**Không có:** migration framework (chỉ `schema_version` + `executescript` thô, `storage/db.py:42-47`); connection pool; multi-tenant schema.

## 2. Data models (Pydantic + dataclass)

- Tasks: `apps/backend/src/miro/tasks/models.py:22-141` — `TaskStatus` (queued/running/stop_requested/stopped/completed/awaiting_review/needs_attention), `TaskVideo` (exactly-one `source|project_id`, validator `:50-54`), `TaskSubmitRequest` (request_id pattern, message, videos 1–20, tags≤30), `TaskCheckpoint/TaskEvent/TaskItem/WorkerOwner/TaskRecord` (fingerprint, pending_mutation, worker_owner{pid,created_at}, retry_count, snapshot_signature ở service).
- Render/Publication: `apps/backend/src/miro/models.py:6-21` — `RenderRequest/RenderResponse/ConflictDetail` mirror `contracts/render.json`.
- Library: `apps/backend/src/miro/library/models.py:8-41` — dataclass `Asset/Collection/RenderRef/PostRef` (asset: id, sha256, path, name, kind, size, tags, collections, archived, missing).
- Research: `apps/backend/src/miro/research/models.py:20-72` — `SourcedResult(kind, summary, items, sources[], fetched_at, evidence: metadata_only|frames_analyzed)`; `SearchRequest(limit 1–50)`; `Read/Channel/Video/Compare/ToProjectRequest`.
- Permissions: `apps/backend/src/miro/permissions/store.py:21-29` — `Approval(scope, revision, approved_by, approved_at, revoked)`.

## 3. Persistent storage (workspace data + journal)

- Task journal là source of truth: `tasks/service.py:109-124` `_emit` ghi `events(task_id, sequence, timestamp, type, data)` với dedupe sequence (recover cùng DB không vỡ idempotency); `run()` persist mọi chuyển trạng thái (`tasks/service.py:230-274`).
- Write-ahead: `pending_mutation` set trước mutation, xóa sau xong (`tasks/service.py:188-224`); restart job bẩn (còn pending) không auto-recover (`tasks/service.py:1059-1067`).
- Render/publication persistent qua restart (comment `:1-5` registry: thay dict RAM để restart không mất + E2E replay idempotent).
- Studio `idempotency.json` snapshot {results, fingerprints, revisions, contaminated, active, worker_owner, recoveries} (`studio/store.py:86-92`), load lại khi boot (`:94-111`), `recover_jobs` budget 3 (`:140-165`).

## 4. Workspace data (project/work-dir trên đĩa)

- Studio project: `apps/backend/src/miro/studio/pipeline.py:906-952` — `_project_path = cache_dir/<video_id>/project.json`; `load_project/save_project` (atomic write); `video_id` validate `[A-Za-z0-9_-]{1,160}` + path-traversal guard (`_work_dir:915-921`).
- Work-dir: `_work_dir = cache_dir/<video_id>` chứa `segments.json`, `timeline.json`, `canvas.json`, `edit_plan.json`, markers `done_path(work, step)` (`pipeline.py:106-108`, `routers/projects.py:160-166`), `stt.wav`, `render.done`.
- Studio root mặc định `C:/Miro/var/studio` (`studio/handlers.py:46-56`), override `MIRO_STUDIO_ROOT` + `MIRO_BE_DB_DIR` để cách ly 2 BE.
- Media-intel workspace: `media_intel/__init__.py:231-310` — `workspace_root = <tmp>/mi-work`; `new_job_workspace` tạo `mi-<job_id>/manifest.json{job_id,pid,created_at,status,tool,provider}`; quota `MI_WORK_MAX_DIRS=20 / MAX_BYTES=2GB` (`:238-239`), vượt → `QUOTA_EXCEEDED` từ chối job mới; `sweep_stale_workspaces` dọn job chết/timeout (`:332-369`).

## 5. Conversation storage

- **Không có conversation store riêng.** Hội thoại user↔agent không lưu vào DB nào trong phạm vi này. Cái gần nhất:
  - Task `message` lưu trong `record["request"]` (`tasks/service.py:171`) + event `task_routed{route}` (`:385`); task events là lịch sử duy nhất truy được (`storage/db.py:93-99`).
  - Chat web (nếu có) thuộc agent khác; trong `miro/` không có bảng threads/messages/sessions.
- Kết luận: memory hội thoại đa lượt = KHOẢNG TRỐNG (chỉ còn task record + events).

## 6. Memory (ngắn hạn / dài hạn cho agent)

- Ngắn hạn trong job: `record` dict (status, checkpoints per step, retry_count, evidence, error) + `worker_owner{pid,created_at}` để restart kiểm tra liveness fail-closed (`tasks/service.py:42-66`, `models.py:113-123`).
- Dài hạn duy nhất là correction memory phía Miro: `media_intel/__init__.py:958-994` — `record_correction` append `corrections.jsonl{file_sha256,label,recorded_at,tool}` dưới workspace_root (KHÔNG ghi `~/.rea-video`); `apply_correction_native` chạy `rea-video correct` thật.
- **Không có** Mem0/Graphiti/Khoj-style memory, embedding store, preference learning trong code (chỉ xuất hiện ở capability-map §8 rows 35–37 dạng quy hoạch repo đề xuất, chưa implement).

## 7. Knowledge base

- **Không có KB nội bộ trong code.** Không bảng documents/chunks/embeddings, không API ingest/query KB.
- Tri thức duy nhất dạng code: `research/service.py:1-17` port patterns JARVIS/page_extract/social_video; `research/providers.py`, `research/multimodal.py`, `research/media_provider.py` (chưa đọc sâu — thuộc agent Research, ghi nhận để tránh trùng).
- Research API là stateless: `research/router.py:26-48` — `/research/{search,read,channel,video,compare}` trả `SourcedResult` kèm `sources[]+fetched_at+evidence`, không persist (`service.py:46-109`); `/research/to-project` handoff sang task (`router.py:51-71`).
- Capability-map §7 (rows 31–34: GPT-Researcher/Docling/Firecrawl/Pandas) và §8 (rows 35–38) là quy hoạch, cột "Trạng thái Miro" để trống — đối chiếu: CHƯA CÓ code tương ứng.

## 8. Document processing

- Subtitle track: `media_intel/__init__.py:1152-1181` `extract_subtitle_track` rút stream subtitle → `.srt` (không có → `[]`); OCR chữ cháy qua `ocr_native` đọc `packaging.text_cues + per-shot overlay` từ breakdown rea-video (`:601-634`), thiếu engine → `ANALYSIS_FAILED` (không fallback).
- STT/diarization: `speech_native_status` — BLOCKED khi thiếu `sherpa_onnx`/SenseVoice (~500MB+, cần approval tải) (`:691-706`); transcript gắn `TaskVideo.transcript ≤50000` chars (`tasks/models.py:47`).
- **Không có** Docling/PDF/DOCX/OCR tổng quát trong phạm vi data (Docling chỉ ở capability-map row 32, chưa implement).

## 9. File management (nhập / dedupe / relink / xóa an toàn)

- `library/service.py:57-78` `import_asset`: `FileNotFoundError` nếu thiếu file; `sha256_file` chunk 1MB (`:13-29`); dedupe theo sha → merge tags + clear `missing`, trả `duplicate:true`; id `asset-<sha16>`.
- Kind suy từ suffix (`:43-54`): video/audio/image/subtitle/file.
- Relink: `mark_missing` quét path (`:113-120`); `relink` verify hash khớp mới đổi path (`:122-129`); `relink_scan` match theo filename + `fs_root` giới hạn thư mục (`:131-154`).
- Xóa an toàn: `delete_safety_report` liệt kê projects/renders/posts dùng asset (`:163-169`); `delete` chặn khi `blocked` trừ `force=true` (`:171-180`); `store.delete_asset` xóa asset + links `asset_renders` (`store.py:86-89`).

## 10. Library (tổ chức + truy vết tái sử dụng) — TRỌNG TÂM

- Schema quan hệ (`library/store.py:9-42`): `assets(sha256 UNIQUE, tags_json, collections_json, archived, missing)`, `collections(id, name, asset_ids_json)`, `asset_renders(asset_id, render_id, project_id, at)`, `render_posts(render_id, publication_id, platform, url)`.
- Nghiệp vụ (`library/service.py`): tag/untag (`:81-92`), collection create/add (`:94-110`), `link_usage/link_publication` (`:183-189`), truy 2 chiều `trace_asset/trace_render/trace_post` (`:192-211`). Lưu ý `trace_post` quét full assets (O(n), không có index ngược publication→asset).
- Wiring production: `main.py:168-199` — `LibraryService(LibraryStore(var/threads-library.db))` trong `threads_services`; `threads/flow.py:120-169` `prepare_publish` (import→link_usage) và `history_for` (trace asset↔render↔post).
- API: `routers/threads.py:106-117` `POST /threads/prepare` (409 khi conflict), `POST /threads/publish` (201, dry-run worker + approval), `POST /threads/reconcile`; đọc asset qua `history_for`. Router library riêng (nếu có) thuộc agent Web — web route `apps/web/src/app/library/page.tsx:1-13` → `features/library/LibraryPage` + `collections/[collectionId]`, `assets/[assetId]` (chưa đọc component, ghi nhận).
- Auto-tag: `service.py:220-263` `auto_tag_from_analysis` gắn `mi:<label>`, `mi:<label>:uncertain`, `mi:has-audio`, `mi:tempo-<bpm>`, `mi:has-subtitles`, `mi:rea-video`, `mi:analyzed` — không xóa tag tay.

## 11. Artifacts (render output + phân tích)

- Render artifact: `RenderStore.spec_json + status + content_hash` (`registry.py:54-65`); Studio output キャッシュ trong `project.json{output, steps_done, overlays}` + file vật lý (`pipeline.py:932-952`, `handlers.py:387`).
- Media-intel artifacts: `analyze()` ghi `analysis.json + VIDEO.md` (`media_intel:1145-1149`); `analyze_native` trả `breakdown.json + VIDEO.md` paths (`:464-475`); `survey_native/moments_native/stems_native` ghi `survey_dir/moments_dir/stems/*.wav` (`:545-688`); keyframes `shot_<idx>_<first|mid>.jpg` (`:154-176`).
- Evidence phân cấp (`_native_evidence_detail:372-411`): `multimodal/visual/audio_analyzed > frames_extracted > metadata_only > partial`; trust boundary `check_media_evidence` — provenance phải `media-analysis`, không bao giờ `rea-eye` (`:1069-1084`).

## 12. Asset storage (vật lý ở đâu)

- Miro KHÔNG copy asset vào kho nội bộ: `Asset.path` trỏ file gốc ngoài (`library/models.py`, `store.py:11-13`); file gốc nằm đâu do caller quyết (Studio cache `var/studio`, threads asset_path do client truyền).
- Renders/publications/tasks/library DB đều dưới `MIRO_BE_DB_DIR` (mặc định `C:\Miro\var`); media work tách ra `%TEMP%/mi-work` (ephemeral, sweep được) — phân biệt rõ persistent (var) vs scratch (tmp).
- Mất file gốc → `missing=1`, relink thủ công/bán tự động; không có backup/replica trong code.

## 13. Search / indexing / retrieval / metadata

- Library retrieval hiện tại: `list_assets(include_archived)` full-scan + `get_by_id/get_by_sha` (`store.py:74-83`); index duy nhất `idx_assets_sha` (`:22`). **Không có** full-text search, tìm theo tag/collection/name, phân trang, filter — truy vấn nâng cao = KHOẢNG TRỐNG (web `LibraryPage.tsx` có thể lọc client-side, chưa verify).
- Metadata: asset {kind,size,tags,collections,archived,missing}; render {content_hash,spec_json,status}; media probe {format,duration,streams,sha256} (`media_intel:85-108`); research `SourcedResult` luôn kèm `sources+fetched_at+evidence`.
- Zoekt (capability-map row 27) chỉ quy hoạch, chưa có code search.

## 14. Import / export / versioning / isolation / lifecycle

- Import: `import_asset` (library), `research to-project` (URL→task), Studio `download` (yt-dlp → work_dir, `pipeline.py:153-179`). Export: chưa thấy API export manifest/zip trong `miro/` (KHOẢNG TRỐNG).
- Versioning: tasks `fingerprint` (REQUEST_ID_CONFLICT khi cùng id khác nội dung, `tasks/service.py:149-163`) + `snapshot_signature` phát hiện CHECKPOINT_STALE; Studio `revisions` + `expected_revision` (409, `store.py:207-225`, `routers/projects.py:103-122`); renders `expected_revision+content_hash` (409, `registry.py:77-81`).
- Isolation: single-slot per project (`acquire_slot/release_slot`, `SLOT_BUSY`, `studio/store.py:232-256`); contamination lock (`mark_contaminated`, `RESOURCE_CLEANUP_UNCLEAN :258-272`); `find_active_by_dedupe` chống render song song cùng (project,revision,preview) (`storage/db.py:77-91`); per-job workspace + manifest pid ownership (`media_intel:261-289`); profile binding cho tab (thuộc agent Browser, chỉ ghi nhận).
- Lifecycle: task QUEUED→RUNNING→COMPLETED/STOPPED/NEEDS_ATTENTION (`tasks/service.py:230-274`, stop 2 pha + watchdog `request_stop/acknowledge_worker_stopped/wait_stop :1001-1050`, restart recover job sạch + budget 3 `:1052-...`); asset archived/missing (không xóa vật lý); workspace sweep định kỳ.

## 15. API đọc/ghi + authorization contract (phạm vi data)

| API | Đọc/Ghi | Auth/Approval | Evidence |
|---|---|---|---|
| `POST /threads/prepare` | ghi RenderStore + import asset | không auth user trong router; conflict → 409 | `routers/threads.py:106-117`, `threads/flow.py:120-134` |
| `POST /threads/publish` | ghi PublicationStore + worker dry-run | `approval` dict optional → `ApprovalError` 403 khi thiếu/sai; `allow_post=false` mặc định dry-run | `routers/threads.py:131-184` |
| `POST /threads/reconcile` | đọc eye + đối soát, không replay UNKNOWN | verify_actor đúng account (thuộc agent Threads) | `routers/threads.py:186+`, `threads/flow.py:138-169` |
| `GET /projects/{id}`, `POST .../operations`, `PUT .../subtitles`, `POST .../renders`, `POST .../approve` | đọc project.json + ghi segments/revision | revision check 409 (`expected_revision`), approve yêu cầu đã render final | `routers/projects.py:98-179` |
| `POST /research/*` | read-only provider, không persist | không auth (NullProvider khi thiếu provider) | `research/router.py:26-48`, `research/service.py:29-40` |
| Task mutation `apply` step | ghi remote | `PermissionStore.check(task,item,scope=edit,revision)` — APPROVAL_REQUIRED/SCOPE_DENIED/STALE_REVISION | `tasks/service.py:193-203`, `permissions/store.py:47-58` |
| VLM/remake/generation media | chặn mặc định | `require_generation_approval` — DENY khi thiếu approval đúng task | `media_intel:1087-1096`, `generation_gate_status:737-746` |

Nhận xét: không có authN/authZ theo user/session trong các module data đã đọc; bảo vệ dựa trên request_id fingerprint, revision binding, approval theo task, và Gateway/Bridge key (thuộc agent khác). `PermissionStore` in-RAM (mất khi restart BE) — approval không persistent.

---

## Capability Inventory (Data & Memory)

| # | Capability | Trạng thái | Evidence |
|---|---|---|---|
| D1 | SQLite task journal + events | ✅ Có | `storage/db.py:8-113` |
| D2 | Render/Publication idempotent stores | ✅ Có | `storage/registry.py:51-155` |
| D3 | Library asset/collection SQLite + dedupe sha256 | ✅ Có | `library/store.py`, `library/service.py:57-78` |
| D4 | Asset↔render↔post trace 2 chiều | ✅ Có (trace_post O(n)) | `library/service.py:192-211` |
| D5 | Tag/collection/relink/xóa an toàn | ✅ Có | `library/service.py:81-180` |
| D6 | Auto-tag `mi:*` từ media_intel | ✅ Có | `library/service.py:220-263` |
| D7 | Studio project.json + work-dir + revision | ✅ Có | `studio/pipeline.py:906-952`, `studio/store.py` |
| D8 | Idempotency fingerprint + single-slot + contamination lock | ✅ Có | `studio/store.py:176-272` |
| D9 | Media workspaces + quota + sweep + manifest ownership | ✅ Có | `media_intel:231-369` |
| D10 | Correction memory (jsonl) | ✅ Có (tối thiểu) | `media_intel:958-994` |
| D11 | Research stateless + sourced results + to-project handoff | ✅ Có | `research/router.py`, `research/service.py` |
| D12 | Conversation store | ❌ Không có | (không tìm thấy bảng/API hội thoại) |
| D13 | Long-term agent memory / KB / embeddings / vector search | ❌ Không có | capability-map §7–§8 chỉ quy hoạch |
| D14 | Library full-text/tag search, phân trang, export manifest | ❌ Không có | `store.py:82-83` full-scan |
| D15 | Document intelligence tổng quát (PDF/DOCX/Docling) | ❌ Không có | chỉ subtitle/OCR/STT media |

## Coverage Report

- Đã đọc trực tiếp: `storage/db.py`, `storage/registry.py` (full), `library/{store,models,service}.py` (full), `models.py`, `routers/projects.py` (full), `research/{models,service,router}.py`, `media_intel/__init__.py` (~1200 dòng đầu), `studio/store.py` (full), `studio/pipeline.py` (đoạn project/work-dir), `tasks/{service (1-1075),models}.py`, `permissions/store.py` (đoạn đầu), `routers/threads.py` (đoạn prepare/publish), `main.py` (grep wiring), `threads/flow.py` (grep), `web/app/library/page.tsx`, `docs/capability/capability-map.md` (§1–§7).
- Chưa đọc sâu (ghi nhận, thuộc agent khác hoặc ngoài phạm vi): `research/providers.py|multimodal.py|media_provider.py`, `studio/pipeline.py` toàn file, `studio/handlers.py`, `web/features/library/LibraryPage.tsx`, `Tổng hợp ideas/*` (chỉ listing), `library/__init__.py` (re-export).
- Không sửa code; chỉ ghi file báo cáo này.
- Miro lưu giữ/truy xuất kết quả việc trước qua: **task journal SQLite** (tasks+events, fingerprint+dedupe), **Render/Publication stores** (replay idempotent), **Library asset↔render↔post trace**, **Studio project.json + idempotency.json**, **media `analysis.json/VIDEO.md/breakdown.json` + `corrections.jsonl`**. Điểm yếu: hội thoại, KB dài hạn, search library và export còn trống.
