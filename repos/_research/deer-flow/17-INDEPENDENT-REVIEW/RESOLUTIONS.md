# RESOLUTIONS — 8 findings của Independent Reviewer (F-AUD-01…08)

- Snapshot: `C:\Miro\repos\deer-flow @ 5f513a64` (verify `git rev-parse HEAD` khớp, tree clean).
- Nguyên tắc: chỉ sửa docs Atlas trong `C:\Miro\repos\_research\deer-flow\`; KHÔNG sửa code DeerFlow/Miro (kể cả `entry-points.jsonl` — là inventory data, fix bằng ghi chú dedup trong reports).
- Ngày sửa: 2026-11-30.

## F-AUD-03 — MAJOR — `STARTUP_ONLY_FIELDS` / `reload_boundary` "không tồn tại" → ĐẢO NGƯỢC

- **Reviewer claim**: grep `STARTUP_ONLY*` / `reload_boundary` trên `backend/**/*.py` zero hits → symbol không tồn tại dưới tên đó.
- **Verify tại @5f513a64**: module **TỒN TẠI** — `backend/packages/harness/deerflow/config/reload_boundary.py` (174 dòng):
  - `STARTUP_ONLY_PREFIX = "startup-only:"` (:36), `STARTUP_ONLY_FIELDS: dict[str, str]` 24 entries (:45–128, gồm `plugins` @:46),
  - `is_startup_only_field` (:136), `iter_startup_only_field_paths` (:131), `format_field_description` (:146),
  - `config/AGENTS.md` xác nhận: "`reload_boundary.py::STARTUP_ONLY_FIELDS` is the list",
  - tests: `test_reload_boundary.py` + `test_extension_config.py:87-91` (`plugins` in STARTUP_ONLY_FIELDS) + 3 test files khác.
  - Nguyên nhân reviewer miss: pattern grep sai scope (module nằm sâu trong `packages/harness/deerflow/config/`, không phải `backend/*.py` nông).
- **Fix docs**:
  - `18-SUBAGENT-WORKSTREAMS/WS03-extension-mcp-skills.md` Q1 → ghi ĐÃ TRẢ LỜI (registry 24 entries, `middlewares:` không có entry → không startup-only, hiệu lực qua `get_app_config()` per-request).
  - `18-SUBAGENT-WORKSTREAMS/WS22-wave4-partial-close.md` §6 → thêm dòng đảo ngược F-AUD-03 + pin 24 entries @5f513a64.
  - `00-RESEARCH-STATE.md` Q10 → cập nhật đáp án (không còn là câu hỏi mở).
- **DF-CAP-0022/0071**: đã kiểm tra description — không nhắc STARTUP_ONLY, không cần sửa.

## F-AUD-01 — MINOR — stale 75 trong 00-EXECUTIVE-OVERVIEW

- **Verify**: `capabilities.jsonl` = 89 dòng, IDs `DF-CAP-0001…0089` contiguous (50 wave 1 + 24 child-deepening WS13–WS17 + 1 BLOCKED WS18 + 12 wave 3 WS19–WS21 + 2 wave cuối WS22–WS23).
- **Fix**: `00-EXECUTIVE-OVERVIEW.md:46` 75→89 (ghi rõ breakdown); crossmap §Ghi chú cập nhật tương ứng.

## F-AUD-02 — MINOR — entry-points 226 rows vs 175 keys

- **Verify**: `02-SOURCE-INVENTORY/entry-points.jsonl` = 226 rows / 175 unique `entry_point` keys / 146 files; dupes điển hình `(root).main` ×44, `(root).__main__` ×6, `create_app` ×3 — cùng tên function ở nhiều file (schema key gồm `entry_point,file,type` nên join đúng phải theo cặp `(file, entry_point)`).
- **Fix** (không sửa file jsonl — là inventory data): `00-EXECUTIVE-OVERVIEW.md:44` + `15-COVERAGE/COVERAGE-REPORT.md:16` → ghi "226 rows / 175 unique keys / 146 files" + ghi chú dedup.

## F-AUD-04 — MINOR — 8-providers convention

- **Verify**: 7 community dirs (`aio_sandbox`, `boxd_sandbox`, `e2b_sandbox`, `opensandbox`, `vefaas_sandbox` = 5 `*_sandbox` + `boxlite` + `tenki`) + 1 local (`LocalSandboxProvider(sandbox_provider.py:18)`, `local_sandbox_provider.py:36`) = **8** iff local tính vào; mỗi community provider có class `*Provider(SandboxProvider)` riêng; wiring qua `get_sandbox_provider()`/`get_initialized_sandbox_provider` (`sandbox_provider.py:258-264`), không có central `register_provider` literal.
- **Fix**: `00-EXECUTIVE-OVERVIEW.md` D4 + `00-RESEARCH-STATE.md:30` "9 providers" → "8 providers (7 community: 5 `*_sandbox` + boxlite + tenki, + local via `get_sandbox_provider`)". WS04 §L5 đã liệt kê đủ 8 bảng riêng — không sửa.

## F-AUD-05 — MINOR — "MCP OAuth 2 flows" simplification

- **Verify**: 2 flows được document sâu đúng tồn tại — Flow A browser-delegated `mcp/browser_oauth.py` (`begin_connection` L138, `McpOAuthTokenStore` trong `oauth_store.py:161`, router `mcp_user_oauth.py:70-113`) + Flow B deployment client_credentials `mcp/oauth.py:101` (`OAuthTokenManager`) + `mcp/agent_auth.py:69-116` grants; đồng thời cùng auth surface còn `user_scoped_auth.py`, `personal_access.py`, `personal_network.py`.
- **Fix**: `00-EXECUTIVE-OVERVIEW.md` D8 + `00-MASTER-INDEX.md` D8 + `00-RESEARCH-STATE.md:35` + crossmap row 13 → "2 documented flows (+ grant/user-scoped/personal mechanisms)"; `WS09-auth-hitl-security.md` §2 + verdict L94 → liệt kê từng mechanism + file+lines, ghi rõ "2 flows" = 2 flows được document sâu.

## F-AUD-06 — MINOR — `schedules.py:1-160` vs 129 dòng

- **Verify**: file đúng **129 dòng**, imports pure (`datetime`/`zoneinfo`/`croniter`, không SQL/Gateway).
- **Fix**: crossmap row 7 + reusability facts + `WS10-scheduler-mcp-tasks.md:35` → `:1-129` / "129 dòng".

## F-AUD-07 — MINOR — capability evidence free-text

- **Verify**: `implementation_symbols` đúng là free-text (vd DF-CAP-0075 log bundles, DF-CAP-0030 multi-file prose với entry-points `begin_connection`/`connect`); naive path-join cho 230/305 "not in tracked" — artifact của line-suffixes, không phải file thiếu.
- **Fix**: `15-COVERAGE/COVERAGE-REPORT.md` §1 → thêm **schema note**: evidence strings là human-readable citations, canonical join là `evidence-files.json` (698 keys); số ANALYZED 25.3% dựa trên đó.

## F-AUD-08 — MINOR — shelf shard path + finalization lines

- **Verify**: (a) `projects/documents.py:72-74` → `{project_id}/documents/{sha256[:2]}/{sha256}/{document_id}` — shorthand crossmap thiếu 2-char shard dir, behavior giống nhau. (b) `finalization.py` 251 dòng; `finalize_occurrence` L112–203 đã **đọc body xác nhận**: first-terminal-wins (L127-130), SQLAlchemy `AsyncSession` + SQL repos (`ScheduledTaskRunRow`, `ScheduledTaskRow`, `end_condition_reached`), goal-verdict JSON copy (L133), observer cùng transaction (L201-203) — "deps SQL repos" trong reuse fence là đúng.
- **Fix**: crossmap row 12 + reusability facts DF-CAP-0026/0027 → full path có shard dir `{sha256[:2]}`; crossmap row 7 → ghi đã đọc body finalization, xác nhận fence.

## Files đã sửa (11)

1. `00-EXECUTIVE-OVERVIEW.md` (F-AUD-01/02/04/05)
2. `00-MASTER-INDEX.md` (F-AUD-05)
3. `00-RESEARCH-STATE.md` (F-AUD-03 Q10, F-AUD-04, F-AUD-05)
4. `15-COVERAGE/COVERAGE-REPORT.md` (F-AUD-02, F-AUD-07)
5. `20-MIRO-CROSSMAP/MIRO-DEERFLOW-CROSSMAP.md` (F-AUD-01 note, F-AUD-05 row 13, F-AUD-06 row 7+facts, F-AUD-08 row 7/12+facts)
6. `18-SUBAGENT-WORKSTREAMS/WS03-extension-mcp-skills.md` Q1 (F-AUD-03)
7. `18-SUBAGENT-WORKSTREAMS/WS22-wave4-partial-close.md` §6 (F-AUD-03)
8. `18-SUBAGENT-WORKSTREAMS/WS09-auth-hitl-security.md` §2+L94 (F-AUD-05)
9. `18-SUBAGENT-WORKSTREAMS/WS10-scheduler-mcp-tasks.md:35` (F-AUD-06)
10. `18-SUBAGENT-WORKSTREAMS/WS21-open-questions-close.md` row 10 (F-AUD-03: PARTIAL → ANSWERED, WS22 đã đọc hết dict)
11. `17-INDEPENDENT-REVIEW/RESOLUTIONS.md` (file này)
- KHÔNG sửa: `review-findings` gốc (giữ nguyên làm audit trail), `capabilities.jsonl`, `entry-points.jsonl`, mọi code DeerFlow/Miro.
- Chưa commit (theo yêu cầu).
