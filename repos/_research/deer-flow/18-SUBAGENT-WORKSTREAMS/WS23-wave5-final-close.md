# WS23 — Wave cuối (final): vét nốt 6 PARTIAL + 1 UNKNOWN của WS22 @ 5f513a64

- Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (không đổi revision, không sửa code, không side-effect). Chỉ đọc source + grep.
- Phương pháp: với mỗi mục tồn đọng WS22 §9/10/11 + §15(Q21, Q22, Q24, chart-js), đọc trực tiếp file/lines, ghi verdict cuối + evidence mới.
- Quy ước: **ANSWERED** = đủ evidence; **PARTIAL** = còn thiếu (ghi rõ); **BLOCKED** = cần runtime; **UNKNOWN** không còn mục nào sau wave này.

## 1. Knowledge buckets consumer (WS22-§9) → ANSWERED

- Ba slot trong registry, ba cơ chế đặt tên khác nhau — không có mapping bucket-name → provider hard-code trong `knowledge/`:
  - `extensions/registry.py:59-61` — `knowledge_providers: tuple[(source, (name, provider))]`, `workspace_search_providers: tuple[(source, provider)]`, `documentation: tuple[(source, dict)]`.
  - Generic knowledge bucket: tên do operator đặt trong tool config (`model_extra.provider`), resolve qua `_registered_provider` match tên trong `loaded.knowledge_providers` (`knowledge/providers.py:130-140`); provider phải qua `validate_provider` (`providers.py:48-67`, KnowledgeCapabilities + async method check). Không có tên bucket nào được định nghĩa sẵn trong harness.
  - `workspace_search` bucket: extension đóng góp qua `registry.workspace_search(provider)` (`registry.py:154-159`) — **single-provider, reject nếu đã có** (`if self._workspace_search_providers: return False`); ví dụ đóng gói `examples/deerflow-extension-workspace-search/deerflow_workspace_search/__init__.py:8`; phía tiêu thụ duy nhất `app/gateway/routers/search.py:78` (`app.state.extensions.workspace_search_providers`, dùng `providers[0][1]` ở `:113`). Tên "bucket" ở đây chính là tên extension/entry-point (`use: deerflow_workspace_search:install`, `config.example.yaml:3960-3961`), không phải hằng số trong harness.
  - `documentation` slot: `app/gateway/routers/plugins.py:98,122` — projection tài liệu plugin theo namespace, không phải retrieval bucket.
- Kết luận: câu hỏi "ai định nghĩa tên bucket" đã có đáp án — operator (tool config `provider`) + extension (workspace-search single slot) + plugin namespace (documentation). Không còn gì mở.

## 2. threads_meta reconcile (WS22-§10) → ANSWERED

- Không tồn tại reconcile/repair job: grep `reconcile|repair|orphan` toàn `persistence/thread_meta/` chỉ 2 hit — `base.py:153` (`update_owner` là trusted internal repair/migration path, no-op nếu không cần) và `sql.py:53` (migration có thể tạo orphan row có chủ ý).
- Chiều thắng khi lệch (phần WS22 còn thiếu): checkpoint là source of truth cho nội dung, threads_meta row chỉ là index/ownership —
  - Mọi checkpoint mutation đi qua `reserve_checkpoint_write` / `reserve_thread_operation` (fence một-writer-một-thread, xem `app/gateway/AGENTS.md` "One writer per thread"); không có đường nào ghi checkpoint mà bỏ qua fence nên lệch writer-vs-row không xảy ra ở runtime.
  - Read path nội dung = checkpoint accessor (`services.py:2252` `abuild_checkpoint_state_accessor`, `services.py:2273` build seed từ checkpoint messages); meta store chỉ dùng cho owner check / display (`threads.py` search, `_unread_thread_ids`).
  - Orphan row duy nhất có chủ ý từ migration (`sql.py:53`), không phải từ runtime drift.
- Kết luận: không có repair job vì kiến trúc không cần — fence + single-writer loại trừ lệch; checkpoint thắng cho nội dung, meta thắng cho ownership/display. Không còn gì mở.

## 3. Memory timer/extraction + migrate scripts user-scope (WS22-§11) → ANSWERED

- Body hai script đã đọc toàn văn, user-scope rõ:
  - `backend/scripts/migrate_memory_markdown.py:1-137` — migrate lazy→proactive từng user độc lập: `discover_user_ids` quét `STORAGE_PATH/users/` (`:27-32`), `migrate_users` chạy `storage.migrate(user_id, agent_name=__default__)` per-user (`:48-76`), CLI `--all-users | --user-id` (`:79-93`), idempotent (`--dry-run` + status current/planned/migrated/failed, `:115-133`).
  - `backend/scripts/migrate_user_isolation.py:1-434` — owner map từ bảng `threads_meta` của Gateway DB (`_build_owner_map_from_db`, `:306-338`, `SELECT thread_id, user_id FROM threads_meta`); thread dirs move theo owner (`migrate_thread_dirs`, `:30-81`, thiếu owner → `default` + warning `:410-414`); `memory.json`/`USER.md`/agents/skills legacy claim về `--user-id` (default `default`, `:227-295`); conflict → `migration-conflicts/` (`:62-67,122-128,204-210`), idempotent (re-run là no-op, `:14`).
- Kết hợp WS22-§11 đã rõ (queue immediate/queued, `shutdown_flush`, Timer-thread flush, `resolve_runtime_user_id` scoped import): toàn bộ import path đều user-scoped, không còn gì mở.

## 4. Task-history reachability sau branch (WS22-Q21) → ANSWERED

- Branch giữ history qua hai lớp, đã đọc caller đầy đủ:
  - Checkpoint layer: branch copy checkpoint (`cached_saver.py:299-300` `copy_thread` pass-through inner; branch route persist snapshot mới — `threads.py:1395-1398`).
  - Feed layer (phần WS22 còn thiếu): thread feed đọc run-event store, branch mới không có run_events → seed từ đúng snapshot đã branch: `threads.py:1400-1424` — `build_branch_history_seed_events(_checkpoint_messages(snapshot), thread_id=new, run_id_prefix=f"branch-seed-{new}", parent_thread_id=...)` (`:1408-1414`), ghi qua `write_history_seed(..., seed_kind="branch", thread=branch_record)` (`:1418`); best-effort (`history_seed_mode` seeded/skipped_empty/failed, `:1419-1424`).
  - Định dạng seed: `runtime/journal.py:260-276` — serialize message chuẩn feed, stamp `branch_seed + branch_parent_thread_id`; **một synthetic run_id mỗi turn** (`:181-200` — một id chung cho cả seed từng xóa sạch history khi regenerate turn cuối, #4458).
  - Chiều ngược (checkpoint→feed cho legacy): `services.py:2221-2280` `ensure_checkpoint_history_seeded` — reserve + reread dưới admission, skip nếu đã có message, stamp `checkpoint_history_seed` (`journal.py:279-296`).
- Kết luận: branch/fork giữ history ở cả hai lớp; feed branch mới = seed từ snapshot branch. Không còn gì mở.

## 5. PII import/history-seed (WS22-Q22) → ANSWERED (đáp án: seed ghi verbatim, không redact)

- Seed path không đi qua redact: `_build_history_seed_events` serialize `message.model_dump()` trực tiếp (`journal.py:220-257`), `restore_original_human_message` khôi phục text gốc (`:233`); `services.py:2273-2280` và `threads.py:1409-1418` không gọi redact.
- Site redact duy nhất: `coordinator_agent.py:97` — `redact_message_content(message.content, app_config.pii_redaction)` cho HumanMessage trước planner model call, gated `pii_redaction.enabled` (`middlewares/pii_redaction_middleware.py:270-274`).
- Migrate scripts move `memory.json`/`USER.md` verbatim, không transform PII (`migrate_user_isolation.py:227-295`, `migrate_memory_markdown.py:48-76`).
- Kết luận: history-seed (checkpoint + branch) persist nội dung checkpoint nguyên văn vào run_events; PII redaction chỉ áp dụng ở model-bound path (coordinator planner + lead middleware), không áp dụng cho seed/migrate/import. Đây là đáp án, không phải thiếu sót cần vét thêm (mọi site đọc/ghi seed đã bao phủ).

## 6. Skill-reviewer chart generate.js exec (WS22-chart-js) → ANSWERED

- Skill script chạy như sandbox subprocess: `sandbox/env_policy.py:3` ("Skill scripts run as sandbox subprocesses"); `tools.py:1887` lexer nhận diện `node|nodejs -e/--eval` cho exemption path-validation (inline program), chứng tỏ `node` là runtime được dự kiến trong sandbox.
- Không tồn tại allowlist/deny riêng cho `node`: `env_policy.py:24-96` chỉ scrub secret-looking env (`*KEY*/*SECRET*/*TOKEN*/*PASS*...` + exact names), `build_sandbox_env` (`:108-120`) kế thừa env đã scrub + layer injected secrets; skill khai báo `compatibility: nodejs >=18.0.0` (`chart-visualization/SKILL.md:4-6`) — node khả dụng là thuộc tính môi trường, không phải gate của harness.
- Kết luận: exec `node ./scripts/generate.js` đi qua sandbox command path thông thường (authz `sandbox:execute` + env scrub), không có allowlist cấm/hở riêng. Không còn gì mở.

## 7. Paid-skill scripts guard (WS22-Q24) → ANSWERED (đáp án: không có quota/key-holder trong harness)

- Key đọc trực tiếp từ process env trong script, không qua holder: `skills/public/video-generation/scripts/generate.py:409-414` (`MINIMAX_API_KEY` raise ValueError nếu thiếu), `music-generation/scripts/generate.py:36-38`, `podcast-generation/scripts/generate.py:175-176,285-286`, `image-generation/scripts/generate.py:384-386`; SKILL.md liệt kê key yêu cầu (`music-generation/SKILL.md:62-65`, `video-generation/SKILL.md:178-206`, `podcast-generation/SKILL.md:181-210`, `image-generation/SKILL.md:201-243`).
- Không tồn tại quota/rate-limit/key-holder trong source đã đọc: grep `quota|rate.?limit|api.?key|MINIMAX|paid` trong `skills/public` chỉ ra env reads + retry/backoff nội bộ script (`podcast generate.py:79-106` workers, `:205-218` retry codes) + doc `rate-limit` ở GitHub skill (không liên quan spend). Guard duy nhất ở harness: `build_sandbox_env` scrub secret thừa kế theo mặc định, skill khai báo `required-secrets` thì inject qua `context.secrets` (injection wins, `env_policy.py:108-120`); fail mode = script raise/exit non-zero, message "… is not set".
- Kết luận: spend guard = operator quản env key + sandbox env scrub; không có quota/spend-cap trong tree. Đây là đáp án cuối (UNKNOWN → ANSWERED, với limitation ghi rõ: spend thực tế thuộc provider billing ngoài repo).

## 8. Race nóng scheduler/MCP/batch (WS22-§13) → BLOCKED (giữ nguyên, trung thực)

- Không thêm evidence runtime mới; static đã tái xác nhận ở WS22-§13 đứng nguyên (batch in-Gateway, goal fencing `write_thread_goal expected_checkpoint_id`, prune/purge synchronous). Kết luận race (single-active, double-emit, multi-instance clock, control-lease livelock, outbox phình, batch lease mất) cần runtime — giữ BLOCKED, chờ env + phê duyệt như WS18. Không bịa.

## Tổng hợp wave cuối

- Từ 6 PARTIAL WS22 (§9, §10, §11, Q21, Q22, chart-js): **6/6 ANSWERED** (§1–§6 trên).
- Từ 1 UNKNOWN WS22 (Q24 paid-skill guard): **ANSWERED** (§7).
- Từ 1 BLOCKED (race runtime): **giữ nguyên BLOCKED** (§8).
- Tồn đọng sau WS23: **0 PARTIAL, 0 UNKNOWN**; chỉ còn **1 BLOCKED runtime** (cần env + phê duyệt, ngoài phạm vi read-only).
- Không sửa code DeerFlow/Miro; không đổi revision (`5f513a64ace8da64278fc3f6592024cfce7f960e`).
