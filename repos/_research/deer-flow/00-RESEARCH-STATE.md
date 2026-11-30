# DEERFLOW RESEARCH STATE

- Revision: `5f513a64ace8da64278fc3f6592024cfce7f960e` (main, 2026-11-30, `fix(runtime): fence delayed memory stream cleanup by generation (#8784)`).
- Thư mục: `C:\Miro\repos\_research\deer-flow\`. Chỉ ghi docs, không sửa code DeerFlow/Miro, không đổi revision.

## 1. Objective

Tổng hợp **DEERFLOW MASTER SYSTEM ATLAS** từ 11 workstream có sẵn (WS01–WS11 — lưu ý báo cáo WS12 cũ viết khi WS09 chưa tồn tại; hiện WS09 đã có, đủ 11 file) + source inventory (54.647 rows / 4829 files / 226 app-shell entries — ngữ nghĩa hiệu chỉnh ADV-081/091) thành 5 deliverables tra cứu thống nhất.

## 2. Phases

| Phase | Nội dung | Trạng thái |
|---|---|---|
| P0 inventory | WS12 quét AST/regex → `02-SOURCE-INVENTORY/` (symbols/files/entry-points.jsonl, evidence-files.json, coverage-by-domain.json) | ĐẠT |
| P1 workstreams | 11 WS đọc source theo domain (WS01–WS11) | ĐẠT (11/11 file) |
| P1b wave 2 | 6 WS khoan sâu + verify (WS13 sandbox-aio, WS14 trust-plane, WS15 community-providers, WS16 frontend-components, WS17 skills-persistence-config, WS18 runtime-verifier) | ĐẠT (6/6 file; runtime BLOCKED trung thực) |
| P2c wave 3 | 3 WS vét đuôi (WS19 github-ext-lark, WS20 tools-config-tail, WS21 open-questions-close) | ĐẠT (3/3 file; WS21: 14 answered / 15 partial / 8 unknown; +12 caps DF-CAP-0076…0087) |
| P2d wave 4 | WS22 vét tiếp 15 partial WS21 trực tiếp từ source | ĐẠT (1 file; 11 ANSWERED / 3 PARTIAL thu hẹp / 1 BLOCKED giữ nguyên; UNKNOWN cũ: 4 ANSWERED / 2 PARTIAL / 1 còn lại) |
| P2e wave cuối | WS23 vét nốt 6 PARTIAL + 1 UNKNOWN WS22 trực tiếp từ source | ĐẠT (1 file; 7/7 ANSWERED; BLOCKED runtime giữ nguyên; +2 caps DF-CAP-0088/0089) |
| P2f WS30 merge | WS30A–G 1324-file body-read plan vào Atlas: dedup toàn bộ WS30 IDs vs 105 DF-CAPs cũ + cross-WS, append aggregate caps mới | ĐẠT (7 file; ~720 unique WS30 IDs → 18 aggregate caps DF-CAP-0106…0123; 6 COVERED WS30D + WS30A proposals + WS30E-104 tooling dropped; chi tiết `21-ADVERSARIAL-AUDIT/WS30-MERGE-REPORT.md`) |
| P2g WS31 deep-dive | WS31A/B/C/D khoan body 18 aggregate caps 0106…0123 (file-hàm: class/function/signature/logic/error-path): 53 đề xuất → **50 tách mới DF-CAP-0124…0173 STATIC_TRACED** + 3 supplement (WS31B-001→DF-CAP-0057, WS31C-CH-Dedupe→DF-CAP-0017, WS31B-003→DF-CAP-0042 DOC_ONLY→STATIC_TRACED); chi tiết `21-ADVERSARIAL-AUDIT/WS31-WS32-MERGE-REPORT.md` | ĐẠT (4 file WS31A–D) |
| P2 atlas | 00-MASTER-INDEX + 00-EXECUTIVE-OVERVIEW + 00-RESEARCH-STATE + capabilities.jsonl + COVERAGE-REPORT + 00-FINAL-HANDOFF-REPORT | ĐẠT (wave 1: 50 caps; wave 2: +25 = 75; wave 3: +12 = 87; wave cuối: +2 = 89)
| P4 adversarial | Team B blind map + Red Team findings + machine reconciliation + corrections docs-only | **DONE (2026-11-30, research-only, khong sua code, khong commit)** — 36 TB (1 MISSING that) + 31 ADV + machine AST reconcile; corrections: +6 caps DF-CAP-0090...0095, claims da sua, RESOLUTIONS trong `21-ADVERSARIAL-AUDIT/RESEARCH-CORRECTIONS.md` | |
| P3 verify runtime | chạy tests/E2E, đối chiếu test↔source, khoan body vùng UNKNOWN | TIẾN TRIỂN — WS24 round 2 (197 PASS offline, gỡ BLOCKED một phần) → WS25 round 3 (8 TEST_VERIFIED) → **WS26 round 4 (11 TEST_VERIFIED**, chi tiết `18-SUBAGENT-WORKSTREAMS/WS26-runtime-round4.md`; tóm tắt §9) → **WS27 round 5 (14 TEST_VERIFIED**, chi tiết `18-SUBAGENT-WORKSTREAMS/WS27-runtime-round5.md`; tóm tắt §10) + **WS28 8/8 subsystem ANSWERED** + **WS29 sweep (1324-file PROD gap + 10 caps DF-CAP-0096…0105)** + **WS32 round 6 (15 TEST_VERIFIED**: 0106 redis T03 50 + T06 27 PASS → redis ĐÓNG; pptx 26 PASS; skills full 807 PASS/4 fail symlink UNSOLVABLE-ON-WINDOWS; frontend sample 7 cases 0 failures, node_modules nay tồn tại; 8 deselected là live-Redis filter; chi tiết `WS32-runtime-round6.md`; tóm tắt §12) |

## 3. Workstreams status

| WS | Phạm vi | Evidence cao nhất | Ghi chú |
|---|---|---|---|
| WS01 agent-runtime | lead assembly, middleware, delegation, models, runs, scheduler | STATIC_TRACED (12 file lõi + liệt kê cây) | middlewares body/providers/batch body chưa sâu |
| WS02 gateway-channels | 46 routers, SSE/stream, auth, 10 providers, GitHub webhook | IMPL+REG+TEST (đọc code+guide; TEST tồn tại, chưa chạy) | provider body, mcp routers, stream-bridge impl thuộc WS khác |
| WS03 extension-mcp-skills | extension-api, loader/registry, MCP runtime, skills runtime | VERIFIED (đọc trực tiếp) / INFERRED (mutations/review/scan) | examples/docs/tests suites chưa khảo sát |
| WS04 browser-sandbox | Playwright nội bộ, delegated fetch, sandbox interface + 8 providers (7 community: 5 `*_sandbox` dirs + boxlite + tenki, + local via `get_sandbox_provider` — F-AUD-04) | A (đọc trực tiếp) / B (grep/glob) | `sandbox/tools.py` (~169.5KB/3863 dòng, đính chính WS28 — không phải `tools/tools.py`) + aio provider mới 1 phần |
| WS05 memory-context-data | state map, durable-context, compaction, DeerMem, knowledge, persistence | STATIC_TRACED + file index | persistence/config sâu, TUI song song |
| WS06 frontend-mapping | routes, chat stream, 35 REST maps, mock/static | BACKEND_CONNECTED + STATICALLY_TRACED | components/routes body chưa đọc |
| WS07 infra-tests-contracts | manifests, config, suites, contracts, CI, Helm | STATIC (tồn tại, CHƯA CHẠY) | toàn bộ TEST/BLOCKED ghi rõ |
| WS08 independent-explorer | F1–F15 lọt khe 7 WS đầu | STATIC (nêu tên + file) | đã phân về WS09/WS10/WS11/D7 |
| WS09 auth-hitl-security | credentials, MCP OAuth 2 documented flows (+ grant/user-scoped/personal mechanisms), guardrails/HITL, TUI-auth | IMPLEMENTED / PARTIAL-DOC (TUI) | ToolApprovalMiddleware internals, oauth deployment chi tiết |
| WS10 scheduler-mcp-tasks | scheduler ledger, MCP leases, subagent batches | STATIC_TRACED (đọc sâu service + persistence) | 6 điểm nóng race cần kiểm chứng runtime |
| WS11 projects-tui-ops | projects/uploads/blob/TUI/scripts/migrations | STATIC_TRACED (đọc routers + services) | shelf dedup orphans, staging race, migration ordering |
| WS13 sandbox-aio-deep (wave 2) | sandbox interface/local/AIO lifecycle+exec+backend/lease/middleware/prewarm + 6 providers còn lại | STATIC_TRACED (body §1–§3; §4 CƠ BẢN ĐẠT) | provider L1008+/L1076+/local_backend L614+ chưa vét từng dòng |
| WS14 trust-plane-deep (wave 2) | typesafe/openai-decisions/guardrails 5 files/approvals middleware+policy+reviewer/PII/oauth deploy | STATIC_TRACED (body) | khớp 2 đầu với WS09 wiring; subagent bridge + store body chưa sâu |
| WS15 community-providers (wave 2) | provider_credentials + models adapters/factory/selection + managed catalog 14 presets + ~36 dirs matrix + wizard 27 + env template | STATIC_TRACED (matrix + body factory/selection/credentials) | body từng provider chưa deep-read; gap ZAI template/YDC note |
| WS16 frontend-components-deep (wave 2) | 253 tsx + 27 api + 26 hooks phân loại + 8 flows props→hook→client→API | STATIC_TRACED (phân loại + trace) | body từng component chưa deep-read |
| WS17 skills-persistence-config (wave 2) | 23 packages body + wiring/cache/mutation 0046 + checkpointer + config v68 + env map | STATIC_TRACED (body) | config sau L2316 chưa đọc; mutation writer service chưa xác định |
| WS18 runtime-verifier (wave 2) | static PASS + suite phân loại + logs WS18-T00/T01/T02 | BLOCKED (trung thực: 0 PASS runtime) | thiếu backend/.venv + node_modules; system python thiếu langgraph/deerflow-* |

## 4. Coverage summary

- DISCOVERED 4829 → INDEXED 3198 → READ ~698 (4131 files/85,5% chưa WS evidence — machine §5) → ANALYZED ~13.804 symbols (25,3%) → TRACED định tính trong từng WS → IMPORT/CALL/TEST/RUNTIME/E2E = 0 PASS runtime thật (WS18: static + compileall PASS; mọi suite runtime BLOCKED thiếu env).
- Symbols: 54.647 là **rows inventory** (65,9% TEST + constants/TS-exports) — PROD backend defs ≈ 12,8–14,2k (ADV-091). Entry points 226 là **app-shell entries**, API/tool/worker surface chưa taxonomy (ADV-081).
- Mạnh (≥50% READ): gateway/routers, channels, scheduler, mcp-tasks, subagent-batches, sandbox core, workspace/projects/uploads, interaction/tui, contracts.
- Trống wave 1 — wave 2 đã phủ phần lớn (DF-CAP-0051…0074 STATIC_TRACED): `sandbox/aio` (WS13 ĐẠT), trust plane sâu (WS14 ĐẠT), community-providers + models matrix (WS15 ĐẠT), frontend phân loại + flows (WS16 ĐẠT), skills-content + persistence/config lõi (WS17 ĐẠT). CÒN LẠI: github-app, extension còn lại, lark/tracing/deploy body, sandbox/tools.py body (169.5KB/3863L — WS28 đã bung cấu trúc; không phải `tools/tools.py` 18.5KB/386L), config sau L2316.
- Chi tiết reconciliation + đề xuất WS tiếp: `15-COVERAGE/COVERAGE-REPORT.md` §2–§5.

## 5. Outstanding questions (gộp từ 11 WS, chưa trả lời)

> **Cập nhật sau wave 3+4 (WS19–WS22, 2026-11-30)**: WS21 đã verdict toàn bộ 28 mục §5 + câu hỏi WS: **14 ANSWERED / 15 PARTIAL / 8 UNKNOWN** (chi tiết `18-SUBAGENT-WORKSTREAMS/WS21-open-questions-close.md` §57–61). WS22 vét tiếp 15 PARTIAL trực tiếp từ source → **11 ANSWERED / 3 PARTIAL thu hẹp / 1 BLOCKED giữ nguyên** (chi tiết `WS22-wave4-partial-close.md`). Tồn đọng cuối sau WS23: 0 PARTIAL, 0 UNKNOWN, 1 BLOCKED (race runtime cần env). Danh sách gốc dưới đây giữ nguyên để truy vết lịch sử; trạng thái mới xem WS21 §57–61, WS22 và WS23-wave5-final-close.md.

1. `langgraph.json`/manifest deploy trỏ `make_lead_agent` ở đâu (WS01 Q1)?
2. `_build_runtime_middlewares` base chain chính xác từng middleware (WS01 Q2)?
3. Base `get_available_tools` phân nhánh assembly ra sao (WS01 Q3)?
4. Batch worker chạy trong Gateway hay process riêng mặc định (WS01 Q4)?
5. Checkpoint backends + retention mặc định (WS01 Q5)?
6. `channels.py` vs `channel_connections.py` phân chia gì (WS02 Q1)?
7. `mcp_agent_auth/mcp_user_oauth/mcp_tasks` thuộc luồng nào — phân công tránh double-count (WS02 Q2)?
8. StreamBridge buffer size + `supports_cross_process` (WS02 Q3 — thuộc WS runtime)?
9. `console.py`/`coordination.py` có phải remote-execution surface (WS02 Q4)?
10. Middleware `middlewares:` hot-reload vs `plugins:` startup-only — ai enforce? → Registry `config/reload_boundary.py::STARTUP_ONLY_FIELDS` (đảo ngược F-AUD-03: module tồn tại thật; WS22 §6 đã đọc đúng toàn bộ dict)
11. `get_agent_build_extensions` wiring + `record_runtime_diagnostics` surface (WS03 Q2)?
12. `mcp_tasks.enabled` sống ở config nào, submitter khởi tạo ở đâu (WS03 Q3)?
13. Skill prompt-layer invalidation khi nào (WS03 Q4)? Personal MCP + browser OAuth grant đầy đủ (WS03 Q5)?
14. `knowledge/workspace-search/documentation` buckets consumer ở đâu (WS03 Q6)?
15. Dual-membership threads_meta vs checkpoint reconcile khi lệch (WS05 Q1)?
16. Goal from-chat race expected_checkpoint_id đủ cho mọi writer (WS05 Q2)?
17. Memory user isolation qua timer/extraction/import (WS05 Q3)? Blob GC liveness sweeps (WS05 Q4)?
18. DeltaChannel walk depth + cache invalidation (WS05 Q5)? Task-history reachability sau branch (WS05 Q6)?
19. PII coverage import/history-seed paths (WS05 Q7)?
20. 6 điểm nóng race scheduler/MCP/batch của WS10 (single-active, double-emit, multi-instance clock, control-lease livelock, outbox phình, batch lease mất giữa acceptance).
21. Skill scripts gọi API trả phí (MiniMax/image/video/ppt) — ai giữ key, quota/guard ở đâu (WS17 Q1)?
22. `skill_mutation_*` 5 bảng có writer service nào ngoài migration (WS17 Q2 — thuộc WS09/WS10)?
23. `deferred_discovery` bật: `describe_skill` tool có authz giống durable render filter không (WS17 Q3)?
24. `CachedHistorySaver` run-scoped delete chỉ dựa LRU/TTL — thread delete purge có race với concurrent read (WS17 Q4)?
25. `snapshot_frequency`/channel mode mismatch giữa processes — fail-loud hay silent divergence (WS17 Q5)?
26. Cross-replica skills cache reset marker: clock skew giữa replicas ảnh hưởng lease/signature (WS17 Q6)?
27. `ZAI_API_KEY` có trong wizard nhưng mờ trong `.env.example` — xác minh bổ sung nếu đúng thiếu (WS15 gap 1)?
28. `YDC_API_KEY` (youcom) vắng placeholder set là đúng (keyless) — doctor/wizard cần ghi rõ để không báo thiếu oan (WS15 gap 2)?

## 6. Blockers

- Không được chạy test/runtime trong pha read-only → toàn bộ TEST/RUNTIME/E2E = 0, BLOCKED mặc định.
- Live suites cần API key/network (`DEER_FLOW_RUN_LIVE_TESTS=1`) — cấm auto-run.
- Postgres-gated/Helm/Docker suites cần tool/service ngoài — skip, không fail.
- WS12 cũ ghi "WS09 không tồn tại" — đã lỗi thời: WS09 hiện đã có (ghi 10:43 cùng ngày); Atlas này dùng đủ 11 WS.
- WS18 blockers cụ thể (2026-11-30, logs `14-RUNTIME-EVIDENCE/logs/WS18-*`): không tồn tại `backend/.venv` hay `frontend/node_modules`; system python (3.12.6, độc lập Miro env) có fastapi/pydantic/pytest nhưng KHÔNG có `langgraph`/`deerflow-harness`/`deerflow-extension-api`; `WS18-T01` ERROR do pytest_asyncio plugin mismatch, `WS18-T02` COLLECT ERROR do thiếu harness deps — cả hai là lỗi môi trường, không suy thành lỗi code; không dựng env riêng (uv sync cần network + thời gian, vượt read-only), tuyệt đối không cài vào Miro.

## 7. Next actions (cho Checker/master, không tự thực hiện)

- ~~P0: lập **WS09-bổ-sung** (không phải WS09 đã có — đặt tên mới, ví dụ WS13) nhận `sandbox/aio` + trust plane sâu + community providers — đều là runtime-trust boundary.~~ → **ĐẠT wave 2 (WS13+WS14+WS15).**
- W3-P0 (runtime verify, cần phê duyệt + network): chạy suites đã phân loại WS18 trong worktree/sandbox riêng; đối chiếu test↔source theo file.
- W3-P1: WS19-github-app, WS20-extension-contract còn lại, WS21-lark-tracing-deploy (khoảng trống chưa WS nào chạm).
- P1: WS04-mở-rộng (`sandbox/{tools,middleware,lease,artifact_snapshot}` + aio); WS03-mở-rộng (extension còn lại + contract + skills scan/mutation).
- P2: WS06-mở-rộng (components/workspace body + route handlers); WS05-mở-rộng (`persistence/*` + `config/*`); WS07 đối chiếu test↔source theo file.
- P3: operator tooling (scripts còn ~76 file), Helm chart, Lark CLI/broker, tracing/reflection — gộp WS07-mở-rộng hoặc WS mới.
- Phương pháp: file READ = "được trích dẫn", chưa chắc đọc hết body — Checker dùng `evidence-files.json` + đọc lại từng file khi khoan sâu.

## 8. Deliverables (vị trí)

- `00-MASTER-INDEX.md`, `00-EXECUTIVE-OVERVIEW.md`, `00-RESEARCH-STATE.md` (file này), `00-FINAL-HANDOFF-REPORT.md` (bàn giao cuối WS23, 25 mục; §6/§17/§18/§25 đã cập nhật round 4 WS26).
- `05-CAPABILITIES/capabilities.jsonl` — **173 capabilities** hợp nhất, dedup chéo 18+4 WS + adversarial + WS29 sweep + WS30 merge + **WS31 tách (50 mới DF-CAP-0124…0173)** (DF-CAP-0001…0173: 105 cũ + 18 aggregate WS30 DF-CAP-0106…0123 + 50 tách WS31 DF-CAP-0124…0173 STATIC_TRACED; 0042 DOC_ONLY→STATIC_TRACED qua supplement WS31B-003); **15 TEST_VERIFIED-partial ⊂ STATIC_TRACED** (ADV-080) sau round 6 WS32 (xem §9–§10 + §12 breakdown; WS30/WS31 caps đều STATIC_TRACED, chưa runtime — trừ 0106 mới nâng WS32).
- `15-COVERAGE/COVERAGE-REPORT.md` — reconciliation + gaps + đề xuất (đã cập nhật round 4: §4d + §5 W3-P0).
- Nguồn: `18-SUBAGENT-WORKSTREAMS/WS01…WS11.md + WS13…WS32.md` (39 file: 35 đọc source + WS18/WS24/WS25/WS26/WS27/WS32 runtime-verifier), `02-SOURCE-INVENTORY/`.

## 9. Runtime round 4 — WS26 (2026-11-30, snapshot 5f513a64, research-only, không sửa code)

Chi tiết: `18-SUBAGENT-WORKSTREAMS/WS26-runtime-round4.md`; logs `14-RUNTIME-EVIDENCE/logs/WS26-*`.

- **Suites**: WS26-T01 loader/registry batch 1 — 340 PASS / 1 fail (fail duy nhất = thiếu `langchain-mcp-adapters` trong venv, không phải bug product; đã xác minh T03) · WS26-T02 loader/registry batch 2 — 165 PASS / 1 skipped · WS26-T03 `test_capability_registry` rerun sau `pip install langchain-mcp-adapters==0.3.2` — 8 PASS (real stdio MCP tool) · WS26-T04 30 migration/offline suites — 352 PASS / 58 skipped (PG-dialect tự skip vì `TEST_POSTGRES_URI` không set). Marker `not live and not integration` toàn bộ round.
- **TEST_VERIFIED 8 → 11** (partial, phạm vi ghi trong từng `runtime_requirements`): DF-CAP-0019 giữ+cập nhật (loader/registry/artifact/github/managed-subagent/tui-command T01 340 + T02 165) · DF-CAP-0020 STATIC_TRACED → TEST_VERIFIED (discovery+invoke, real stdio MCP tool, T03) · DF-CAP-0032 STATIC_TRACED → TEST_VERIFIED (credential_loader discovery/fallback, trong T02) · DF-CAP-0049 STATIC_TRACED → TEST_VERIFIED (offline migrations 352 PASS, T04). 7 TEST_VERIFIED cũ (0003/0009/0012/0028/0036/0039/0057) giữ nguyên WS25.
- **2 root-cause đã đóng (static trace, không sửa code)**: (i) 2 followup artifact failures `assert [] == [(run_id, 1)]` — bug ở TEST FIXTURE (`test_extension_agent_runs.py:1303-1312` gọi tay `on_tool_end` với `run_id=uuid4()` sai journal của worker run → `run.delivery` receipt của run thật rỗng → `coordination_artifacts` trả `[]`), product `settle`/`_artifact_refs` làm đúng hợp đồng; đề nghị code-owner dump receipt 2 runs để xác nhận + sửa fixture đi qua tool-callback thật. (ii) feishu 10/10 timeout T18 — TEST-ENV (timeout harness 12s quá chặt cho Windows event-loop + worker thật); đề nghị env var timeout (default 12s → 60s win32) hoặc chạy suite này trên Linux CI. Không claim product PASS cho 2 nhóm này.
- **Recommendation mcp-pin (chưa áp dụng — research-only)**: thêm `"mcp>=1.13,<2"` vào `backend/packages/harness/pyproject.toml` dependencies (`session_pool.py:57-59` import API v1.x; mcp 1.12.0 xung đột `eval_type_backport` với pydantic 2.14.4, mcp 2.x phá API; `backend/uv.lock` đang resolve `mcp 1.30.0`).
- **Tồn đọng còn lại**: dump `run.delivery` receipt 2 followup tests → sửa fixture (code-owner) · tăng `_wait_for_worker` timeout Windows · áp mcp pin (WS triển khai) · migration suites cần Postgres container (`TEST_POSTGRES_URI`) · live/integration markers vẫn cấm (`DEER_FLOW_RUN_LIVE_TESTS=1` cần credential thật).

## 10. Runtime round 5 + subsystems + sweep — WS27/WS28/WS29 (2026-11-30, snapshot 5f513a64, research-only, không sửa code)

- **WS27 round 5** (`18-SUBAGENT-WORKSTREAMS/WS27-runtime-round5.md`; logs `14-RUNTIME-EVIDENCE/logs/WS27-*`): root skill tests `tests/skills` 23/25 files — 643 passed / 4 failed / 18 skipped (4 failed = `test_skill_packager_cli` symlink `WinError 1314`, lỗi ENV Windows, không phải product; 2 files BLOCKED thiếu `pptx`) · **frontend unit tests BLOCKED** (`frontend/node_modules` không tồn tại, cần `pnpm install` + network) · batch A (memory-scope-gate/redis-history/dedupe/mcp-routing/plugin/reflection) 199 passed / 3 failed / 5 skipped (3 failed = thiếu `redis` trong venv) · batch B (goal-contract/run-journal/declared-tools) 211 PASS · batch C (channel-idempotency/tool-dedup) 33 PASS · `test_redis_stream_cleanup_gap` BLOCKED (collection ImportError thiếu `redis`). Marker `not live and not integration`.
- **TEST_VERIFIED 11 → 14** (partial, phạm vi trong `runtime_requirements`): DF-CAP-0004 STATIC→TEST_VERIFIED (declared-tools scope, T04) · DF-CAP-0017 STATIC→TEST_VERIFIED (inbound dedupe/idempotency, T03+T05) · DF-CAP-0043 STATIC→TEST_VERIFIED (thread goal contract, T04) · DF-CAP-0009/0020 giữ TEST_VERIFIED + bổ sung evidence (journal slice / MCP priority-routing slice). Không nâng: DF-CAP-0010 (memory backends còn STATIC), DF-CAP-0022 (skill suite 4 failed env + 2 files BLOCKED — chưa đủ), redis-fallback (3 failed + 1 BLOCKED — giữ STATIC), frontend (BLOCKED).
- **WS28 8 subsystems** (`WS28-eight-subsystems-deep.md`): **8/8 ANSWERED** (memory scope-vs-authz · Redis fallback matrix · channel dedupe matrix · tool 6-nguồn priority · plugin-vs-MCP boundary · reflection/resolve_class hub · goal/journal body · sandbox/tools.py cấu trúc). **Đính chính**: file "173KB" thực chất = `sandbox/tools.py` ~169.5KB/3863L/135 defs, KHÔNG phải `tools/tools.py` (18.5KB/386L); mọi chỗ Atlas nhắc sai đã sửa theo đính chính này (xem `21-ADVERSARIAL-AUDIT/ROUND5-6-CORRECTIONS.md`).
- **WS29 unexplored sweep** (`WS29-unexplored-sweep.md`): `git ls-files` 4829 MINUS union evidence-files (698 keys, STALE 10:40) + WS mentions → ~4104 unexplored; trong đó **1324 PROD source files chưa body-read** (middlewares/config/extensions/runtime/memory/models/tools/skills + gateway remainder + gần hết `frontend/src/core`+components) — gap thật, machine-audit 4131 chỉ sai số 27 files mentions muộn. **Đã đọc mẫu 10 files → +10 caps DF-CAP-0096…0105** (todo_middleware, extensions/manager, extension-api/plugins, runs/store/base, approvals/policy, authz/enforcement, patched_openai, app_config, FE contracts.ts, migrations/env.py). 2780 files xác nhận non-capability (docs/config/fixtures/tests).
- **Tồn đọng sau rounds 5-6**: 1324-file body-read plan (ưu tiên middleware chain, AppConfig loader set, extension contract pair, `frontend/src/core/extensions/*`) · frontend cần `pnpm install` + network (385 tests) · redis extra (`uv sync --extra redis` hoặc pip + network) để rerun WS27-T03 3 failed + WS27-T06 collection · skill reqs (duckdb/pandas/openpyxl/xlrd/python-pptx) + Developer-Mode Windows để full 25 skill files · 2 followup receipt + feishu timeout + mcp pin (từ WS26, chưa làm).

## 11. WS30 merge — 1324-file body-read plan vào Atlas (2026-11-30, snapshot 5f513a64, research-only, docs-only, không commit)

- **Nguồn**: `18-SUBAGENT-WORKSTREAMS/WS30A…WS30G.md` (7 file, thực hiện đúng body-read plan WS29 đã hứa: middlewares/config, runtime/extensions, memory/models/tools/skills, gateway/persistence/misc, frontend-core, frontend-components/app, migrations/scripts).
- **Phương pháp dedup**: toàn bộ WS30 IDs đối chiếu vs 105 DF-CAPs cũ (DF-CAP-0001…0105) + dedup cross-WS (tôn trọng 6 verdict COVERED của WS30D + parent-owned paths) → chỉ append cơ chế thật mới. WS30A (8 proposals tương lai) + WS30E-104 (playwright/rstest tooling) + WS30D rows DOC_ONLY/AGENTS → dropped, không append. Raw IDs ~720 unique → gộp nhóm subsystem thành **18 aggregate caps** (mỗi subsystem 1 DF-CAP, features liệt kê exhaustive, không mất cơ chế).
- **Kết quả**: +18 caps **DF-CAP-0106…0123** STATIC_TRACED (0106 runs-events · 0107 runtime-primitives · 0108 extension-host · 0109 extension-api-rest · 0110 memory-internals · 0111 models-helpers · 0112 tools-remainder · 0113 skills-internals · 0114 gateway-auth-body · 0115 gateway-routers-rest · 0116 channels-rest · 0117 scheduler-misc-rest · 0118 persistence-rest · 0119 community-adapters-rest · 0120 platform-remainder · 0121 fe-core-rest · 0122 fe-components-rest · 0123 migrations-scripts-rest). File `capabilities.jsonl` = **123 dòng tuần tự DF-CAP-0001…0123** (đã dedup trùng DF-CAP-0106, validate JSON parse OK).
- **Chi tiết**: `21-ADVERSARIAL-AUDIT/WS30-MERGE-REPORT.md` (dedup rules, append/merge/drop counts, backlog).

## 12. WS31 deep-dive + WS32 runtime round 6 (2026-11-30, snapshot 5f513a64, research-only, docs-only, không commit)

- **WS31 nguồn**: `18-SUBAGENT-WORKSTREAMS/WS31A/B/C/D-*-deep.md` (4 file, khoan body toàn bộ files thuộc 18 aggregate caps 0106…0123 ở mức class/function/signature/logic/error-path/config-flag).
- **WS31 dedup/merge**: 53 đề xuất tách → **50 caps tách mới DF-CAP-0124…0173 STATIC_TRACED** (14 WS31A từ 0106–0109 · 4 WS31B từ 0110–0113 · 15 WS31C từ 0114–0120 · 17 WS31D từ 0121–0123) + **3 supplement** (WS31B-001 TypeSafe transport → bổ sung DF-CAP-0057 · WS31C-CH-Dedupe inbound dedupe → bổ sung DF-CAP-0017 · WS31B-003 ACP launcher body → DF-CAP-0042 **DOC_ONLY→STATIC_TRACED**). Không xóa/collapse aggregate caps cha (0106…0123 giữ làm index subsystem; caps con own body chi tiết). Không append: WS31A small-tight files (catalog/evidence/identity/seq, enums, providers, converters…) + WS31B BYPASS/media-scope hợp lệ + WS31D backend-owned paths (101–108, 201–207, 301, 401–404, 501–524 đã có owner).
- **WS31 kết quả**: `capabilities.jsonl` = **173 dòng tuần tự DF-CAP-0001…0173** (validate JSON parse OK, sequential check OK). Sau WS31: **153 STATIC_TRACED (trong đó 15 TEST_VERIFIED partial)** + 4 DOC_ONLY (0050 tests inventory + 0092 Helm + 0093 eval/benchmark + 0094 operator-scripts) + 1 BLOCKED (0075 verifier; 0042 đã ra khỏi DOC_ONLY).
- **WS32 nguồn**: `18-SUBAGENT-WORKSTREAMS/WS32-runtime-round6.md`; logs `14-RUNTIME-EVIDENCE/logs/WS32-*` (6 files summary-excerpt; venv-df nay có redis 8.2.0 + python-pptx/pandas/duckdb/openpyxl/xlrd; `frontend/node_modules` nay TỒN TẠI).
- **WS32 kết quả**: T01a pptx 2 files **26 PASS** (collection-error WS27 ĐÓNG) · T01b full `tests/skills` **807 passed / 4 failed / 17 skipped** (delta +164 vs WS27; 4 failed = cùng `WinError 1314` symlink packager, **UNSOLVABLE-ON-WINDOWS** — giữ BLOCKED-env, không phải product) · T01c symlink-confirm (cùng 1314 tại `pathlib.symlink_to`, `%TEMP%\pytest-*/pytest-869`) · T02 frontend sample 2 files/**7 cases 0 failures** (rstest `@rstest/core ^0.10.6`; sample PARTIAL — full 385 files vẫn mở) · T03 redis-validation **50 PASS** (T03 WS27 3 failed thiếu `redis` ĐÓNG) · T06 redis-stream **27 passed / 8 deselected** (T06 collection-BLOCKED ĐÓNG; 8 deselected = live-Redis marker filter theo thiết kế).
- **WS32 cập nhật caps**: DF-CAP-0106 STATIC_TRACED→**TEST_VERIFIED** (partial: T06 27 + T03 50, multi-worker live-Redis vẫn mở) → **TEST_VERIFIED 14→15** · DF-CAP-0022 giữ STATIC_TRACED (807 PASS nhưng vẫn 4 failed env-only — đúng chuẩn "full-suite PASS mới nâng") · frontend không nâng (sample scope). **Redis BLOCKED ĐÓNG** (T03+T06 exit 0).
- **Chi tiết**: `21-ADVERSARIAL-AUDIT/WS31-WS32-MERGE-REPORT.md` (dedup rules, tách/supplement/drop counts, tồn đọng cuối cùng).
