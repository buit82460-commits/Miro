# 00-FINAL-HANDOFF-REPORT — DEERFLOW MASTER SYSTEM ATLAS (bàn giao cuối, WS23)

Báo cáo bàn giao cuối Atlas theo Master Prompt §20 (25 mục). Mọi số liệu lấy từ inventory thật (`02-SOURCE-INVENTORY/`), workstream reports (`18-SUBAGENT-WORKSTREAMS/`) và capabilities (`05-CAPABILITIES/capabilities.jsonl`).

## 1. Repo path

- Source: `C:\Miro\repos\deer-flow` (read-only; WS23 không sửa code, không side-effect).
- Nghiên cứu: `C:\Miro\repos\_research\deer-flow\`.

## 2. Revision

- `5f513a64ace8da64278fc3f6592024cfce7f960e` (main, 2026-11-30, `fix(runtime): fence delayed memory stream cleanup by generation (#8784)`).
- `git status` sạch tại thời điểm WS12; không đổi revision suốt WS13–WS23.

## 3. Statistics (số liệu inventory thật)

| Chỉ số | Giá trị | Phương pháp đếm |
|---|---|---|
| File tracked (`git ls-files`) = DISCOVERED | 4829 | `git ls-files \| wc -l` (WS12) |
| File code quét AST/regex (2554 py + 644 ts/tsx) = INDEXED | 3198 | parser WS12 → `files.jsonl` (dòng/file) |
| File còn lại (docs/config/yaml/tests fixtures/public...) | 1631 = 4829 − 3198 | trừ trực tiếp, không cộng trùng |
| Symbols trích được | 54647 | `symbols.jsonl` (dòng/symbol): class 3596, function 21504, async_function 7256, method 12259, async_method 3560, constant 3854, exported-function 1254, exported-const 314, exported-type/interface (phần còn lại) |
| Entry points | 226 | `entry-points.jsonl`: nextjs-page 23, nextjs-route 16, nextjs-layout 11, ts-default-export 62, python-main-guard 48, python-main-module 7, factory/main 59 |
| Capabilities hợp nhất | 173 (DF-CAP-0001…0173) | `capabilities.jsonl` (dòng/cap, ID duy nhất toàn cục) |
| File READ (≥1 WS trích dẫn) | ~698 (wave 1) + sâu thêm wave 2/3 trong cùng file | resolve path tương đối, đếm file duy nhất |
| Symbols ANALYZED | ~13804 (25,3%) | symbols nằm trong file READ (ước lượng trên, không đếm thủ công từng symbol) |
| IMPORT/CALL/TEST/RUNTIME/E2E PASS | 15 TEST_VERIFIED partial (round 2–6 WS24→WS25→WS26→WS27→WS32), còn lại STATIC | xem §18 |

## 4. Domains (10 + DX)

D1 Agent Runtime · D2 Gateway & Channels · D3 Extension/MCP/Skills · D4 Browser/Sandbox · D5 Memory/Context/Data · D6 Frontend · D7 Infra/Tests/Contracts · D8 Auth/HITL/Security · D9 Scheduler/Background · D10 Projects/Uploads/TUI/Ops · DX lọt khe WS08 (F1–F15, đã phân về D7/D8/D9/D10). Chi tiết: `00-MASTER-INDEX.md` §2, `00-EXECUTIVE-OVERVIEW.md` §3.

## 5. Subsystems

Lead assembly · middleware chain (~40 + 58 inventory WS20) · delegation (task/batch) · runs/worker/stream · checkpoint · 46 routers · SSE/stream/wait · MessageBus · 10 IM adapters · GitHub App · extension-api 0.2.13 · loader/registry/compose · MCP tool plane + durable tasks · skills discovery/catalog/evolution · Playwright nội bộ · delegated fetch · sandbox interface+9 providers · artifacts FS · ThreadState · durable-context · compaction · DeerMem/mem0/honcho · knowledge contract · persistence SQL (~30 stores, migrations ≤0064) · App Router · `useStream` · REST map 35 luồng · manifests · config v68 · scripts · contracts · CI · Helm/compose/nginx · credentials key · MCP OAuth · guardrails/TypeSafe · HITL · TUI-auth · scheduler ledger · batch continuation · notifications · projects/shelf/trash · uploads pipeline · blob store · TUI 16 files · Lark CLI/broker · history-seed · workspace-search slot.

## 6. Capabilities (173)

`05-CAPABILITIES/capabilities.jsonl` — DF-CAP-0001…0173, ID duy nhất toàn cục (ID WS riêng không dùng tra cứu chéo). Phân bố: 50 wave 1 (WS01–WS11) · +25 wave 2 (WS13–WS18: DF-CAP-0051…0075, child deepening + 1 verifier BLOCKED) · +12 wave 3 (WS19–WS20: DF-CAP-0076…0087) · +2 wave cuối WS23 (DF-CAP-0088 workspace-search slot, DF-CAP-0089 history-seed) · +6 adversarial (DF-CAP-0090…0095) · +10 WS29 sweep (DF-CAP-0096…0105) · +18 WS30 aggregate (DF-CAP-0106…0123) · **+50 WS31 split (DF-CAP-0124…0173, split child of 0106…0123)**. Mức sau round 6 (WS32): 153 STATIC_TRACED + **15 TEST_VERIFIED (partial)** + 4 DOC_ONLY (0050 + 0092/0093/0094; 0042 đã STATIC via WS31B-003) + 1 BLOCKED-suite (0075). Dedup: gộp trùng WS (ví dụ batch WS01-007=WS10, MCP WS01-022=WS03) thành 1 dòng toàn cục, giữ mọi evidence, ghi nguồn WS.

## 7. Features / operations

Mỗi capability liệt kê `features[]` + `operations[]` (tool ops, route ops, repo ops). Ví dụ wave cuối: DF-CAP-0088 (single-provider first-wins slot, FTS tables `extension_workspace_search_*`, cursor pagination) · DF-CAP-0089 (per-turn synthetic run_ids, `branch_seed`/`checkpoint_history_seed` stamps, verbatim seed, `reserve_history_seed` admission). Không liệt kê lại toàn bộ 89 ở đây — tra cứu trong `capabilities.jsonl`.

## 8. Symbols (54647)

`02-SOURCE-INVENTORY/symbols.jsonl`, schema `qualified_name, type, file, start_line, end_line?, signature?, package, exported?`. Package heuristic: `deerflow.*` / `app.*` / `frontend:<path>` / `(other)`; `domain_guess` theo prefix path (19 backend domains + frontend routes/core/components + tests/docs/deploy).

## 9. Entry points (226)

`02-SOURCE-INVENTORY/entry-points.jsonl`: Next.js page/route/layout, ts-default-export, python-main-guard/module, factory/main (`make_lead_agent`, `assemble_lead_agent`, `create_app`, `create_deerflow_agent`...). WS23 không thêm entry point mới (chỉ đóng verdict + 2 caps deepening).

## 10. Dynamic registrations

Extension loader/registry (`registry.workspace_search`, `knowledge_provider`, plugin compose) · MCP tool plane registration · skill discovery/catalog/evolution + mutation journal 0046 · Lark broker shim · notification fan-out · subagent batch submitter · scheduler occurrence launch. Operator-controlled (`plugins:` trong `config.yaml`, startup-only; API không ghi).

## 11. Undocumented notables (đã vét hết ở WS23 — không còn)

WS23 đã đóng 7/7 mục tồn đọng cuối: (1) buckets mapping — 3 slots registry, tên do operator/extension, không hằng số hard-code; (2) threads_meta chiều thắng — checkpoint thắng nội dung, meta thắng ownership, fence loại trừ lệch, không repair job vì không cần; (3) migrate scripts user-scope — per-user buckets, owner map từ `threads_meta`, conflicts dir, idempotent; (4) branch-history — branch seed từ snapshot + per-turn run_id (#4458); (5) PII-seed — seed verbatim by design, redact chỉ model-bound; (6) chart-js exec — sandbox subprocess, không allowlist riêng; (7) Q24 paid guard — không quota trong tree, key từ env, guard = env scrub + required-secrets. Chi tiết: `WS23-wave5-final-close.md` §1–§7.

## 12. Unintegrated (không còn UNKNOWN/PARTIAL)

0 PARTIAL, 0 UNKNOWN sau WS23. Mọi câu hỏi WS01–WS11 + WS21 28 mục + WS17 §8 đã có verdict cuối (ANSWERED hoặc BLOCKED-trung-thực).

## 13. Standalone-capable

Publishable `deerflow-harness` (`deerflow.*`, không import `app.*` — `test_harness_boundary` enforce) · `deerflow-extension-api` 0.2.13 · embedded `DeerFlowClient` (không xóa thread data dir) · skill export snapshot (không activate/execute) · record/replay gateway harness. Harness boundary + publishable packages là bằng chứng standalone.

## 14. File coverage

DISCOVERED 4829 → INDEXED 3198 → READ ~698 (+ sâu wave 2/3) → xem `15-COVERAGE/COVERAGE-REPORT.md` §2–§4 + `evidence-files.json`. Mạnh (≥50%): gateway/routers, channels, interaction/tui, workspace/*, background/*, sandbox core, mcp, contracts. Còn mở cho wave tiếp theo (không thuộc tồn đọng verdict): sandbox `sandbox/tools.py` ~169.5KB/3863L body tool (đính chính WS28 — không phải `tools/tools.py`), frontend body từng component, tracing/reflection body, Helm body sâu.

## 15. Symbol coverage

~13804/54647 (25,3%) ANALYZED trong file READ; TRACED định tính trong từng WS (WS13 8 flows, WS16 8 flows props→hook→client→API). Phương pháp: ước lượng trên (symbols trong file READ), không đếm thủ công từng symbol — ghi rõ để Checker không hiểu lầm là đếm chính xác.

## 16. Entrypoint coverage

226 entry points đã inventory; các factory/main chính (`make_lead_agent`, `assemble_lead_agent`, `create_app`, Gateway lifespan, scheduler launch, Lark broker) đã trace trong WS01/WS02/WS10/WS19. Không claim E2E wiring chưa chạy.

## 17. Test coverage

WS18 phân loại: backend 1285 top-level (1436 recursive) — live 5 / integration 21 / benchmark 15 / bundled 20 / posix-gated 46 / còn lại offline-khi-có-env; root 27; FE unit 385; e2e 107 specs (mock backend, Playwright). `tests` 161/1436 (11%) được trích dẫn. Chưa đối chiếu test↔source theo file (đề xuất W3-P0, cần phê duyệt + network).

## 18. Runtime results

**15 TEST_VERIFIED (partial) sau round 6** — WS24 round 2 (197 PASS offline, gỡ BLOCKED một phần) → WS25 round 3 (8 TEST_VERIFIED) → **WS26 round 4** (chi tiết `18-SUBAGENT-WORKSTREAMS/WS26-runtime-round4.md`, logs `14-RUNTIME-EVIDENCE/logs/WS26-*`) → **WS27 round 5** (chi tiết `WS27-runtime-round5.md`, logs `WS27-*`) → **WS28 8/8 subsystem ANSWERED** → **WS29 sweep** (chi tiết `WS29-unexplored-sweep.md`) → **WS30 merge** (chi tiết `21-ADVERSARIAL-AUDIT/WS30-MERGE-REPORT.md`) → **WS31 deep-dive** (chi tiết `WS31A…WS31D-*-deep.md`) → **WS32 round 6** (chi tiết `18-SUBAGENT-WORKSTREAMS/WS32-runtime-round6.md`, logs `14-RUNTIME-EVIDENCE/logs/WS32-*`):

- WS26-T01 loader/registry batch 1: 340 PASS / 1 fail (fail duy nhất = thiếu `langchain-mcp-adapters` trong venv, T03 xác minh không phải bug product) · WS26-T02 batch 2: 165 PASS / 1 skipped · WS26-T03 `test_capability_registry` rerun: 8 PASS (real stdio MCP tool, `langchain-mcp-adapters==0.3.2`) · WS26-T04 30 migration/offline suites: 352 PASS / 58 skipped (PG-dialect tự skip, `TEST_POSTGRES_URI` không set). Marker `-m "not live and not integration"` toàn round.
- TEST_VERIFIED 8 → 11: DF-CAP-0019 giữ+cập nhật (T01+T02) · DF-CAP-0020 STATIC→TEST_VERIFIED (discovery+invoke, T03) · DF-CAP-0032 STATIC→TEST_VERIFIED (credential discovery/fallback, T02) · DF-CAP-0049 STATIC→TEST_VERIFIED (offline migrations, T04). Mọi phạm vi partial ghi trong từng `runtime_requirements`.
- 2 root-cause đã đóng (static trace, không sửa code): fixture bug 2 followup artifact failures (`test_extension_agent_runs.py:1303-1312` gọi tay `on_tool_end` với `run_id=uuid4()` sai journal → receipt rỗng) · feishu 10/10 timeout T18 là test-env (timeout harness 12s quá chặt cho Windows). Recommendation chưa áp dụng: mcp pin `mcp>=1.13,<2` (`backend/packages/harness/pyproject.toml`).
- Gốc WS18 (trung thực): static + `compileall` PASS (WS18-T00); WS18-T01 ERROR (pytest_asyncio mismatch), T02 COLLECT ERROR (thiếu `langflow`/`deerflow-*`) — lỗi môi trường, không suy thành lỗi code. Env gốc thiếu: `backend/.venv`, `frontend/node_modules`; system python 3.12.6 có fastapi/pydantic/pytest nhưng thiếu harness deps; không dựng env riêng (uv sync cần network, vượt read-only), tuyệt đối không cài vào Miro.
- **WS27→WS32 bổ sung**: WS27-T01 root skill 643 PASS/4 failed/18 skipped → WS32-T01b full `tests/skills` **807 passed / 4 failed / 17 skipped** (2 file pptx từng collection-error → T01a **26 passed**; 4 failed còn lại = `WinError 1314` symlink, **UNSOLVABLE-ON-WINDOWS**, không phải product) · WS27-T02 frontend BLOCKED → WS32-T02 sample 2 files/**7 cases 0 failures** (rstest; `node_modules` nay tồn tại; full 385 files vẫn mở) · WS27-T03 batch A 199/3/5 (3 failed thiếu `redis`) → WS32-T03 **50 PASS** · WS27-T06 redis BLOCKED → WS32-T06 **27 passed / 8 deselected** (8 = live-Redis marker filter theo thiết kế) → **redis BLOCKED ĐÓNG**. TEST_VERIFIED 14→**15** (DF-CAP-0106 STATIC→TEST_VERIFIED partial: T03+T06, multi-worker live-Redis vẫn mở; DF-CAP-0022 giữ STATIC — 807 PASS nhưng 4 failed env-only nên chưa đủ chuẩn full-suite).

## 19. Limitations

- Mức evidence cao nhất khi chưa chạy: STATIC_TRACED / CALL_VERIFIED; cấm claim TEST/RUNTIME/E2E.
- File READ = "được trích dẫn", không đồng nghĩa đọc toàn bộ body — Checker dùng `evidence-files.json` + đọc lại khi khoan sâu.
- Symbol ANALYZED là ước lượng trên; domain_guess là heuristic prefix, không phải chân lý kiến trúc.
- Live suites cần key/network (`DEER_FLOW_RUN_LIVE_TESTS=1`) — cấm auto-run.
- Search `workspace_search` toàn repo match noise `.test_durations` + node_modules-style (đã loại trừ khi verdict).

## 20. Unknowns (0)

Không còn UNKNOWN sau WS23. Mục cuối (Q24 paid-skill guard) đã ANSWERED: không quota/key-holder trong tree; key đọc từ env trong script; guard = `build_sandbox_env` scrub + `required-secrets` injection; spend thực tế thuộc provider billing ngoài repo (ghi trong DF-CAP-0089 limitations tương ứng + WS23 §7).

## 21. Blockers (1, giữ nguyên)

Race nóng scheduler/MCP/batch (WS10 6 hotspots: single-active, double-emit, multi-instance clock, control-lease livelock, outbox phình, batch lease mất) — cần runtime, chờ env + phê duyệt như WS18. Không bịa PASS. Static liên quan đứng nguyên (batch in-Gateway, goal fencing `expected_checkpoint_id`, prune/purge synchronous).

## 22. Review findings (Checker/master)

1. Dedup capabilities khi thêm mới (ID toàn cục tiếp tục, child deepening ghi parent).
2. Mọi tuyên bố cần evidence file+symbol+lines+revision; verdict PARTIAL/UNKNOWN phải ghi rõ file + runtime cần.
3. `docs/ba-ben/` ngoài luồng: đọc/ghi tự do, không `git add/commit/push`; mỗi file hỏi-đáp đủ slot A/B/C.
4. Commit Atlas, KHÔNG push khi chưa có Checker xác nhận; push thư mục `docs/ba-ben/` bị cấm.
5. Runtime verify (W3-P0) cần phê duyệt + network + worktree/sandbox riêng: `uv sync → make test + make test-blocking-io`; `pnpm install → pnpm test + pnpm test:e2e`; live vẫn cấm khi thiếu key thật.

## 23. Doc list (deliverables)

- `00-MASTER-INDEX.md` (bản đồ tra cứu) · `00-EXECUTIVE-OVERVIEW.md` (tổng quan) · `00-RESEARCH-STATE.md` (trạng thái, §4–§6 + phases P0–P3) · `00-FINAL-HANDOFF-REPORT.md` (file này).
- `05-CAPABILITIES/capabilities.jsonl` (173 dòng DF-CAP-0001…0173).
- `15-COVERAGE/COVERAGE-REPORT.md` (§1 inventory, §2 file coverage, §3 domain, §4 gaps + §4b/4c/4d/4e/4f/4g/4h reconciliation, §5 đề xuất).
- `02-SOURCE-INVENTORY/` (symbols/files/entry-points.jsonl + evidence-files.json + coverage-by-domain.json) + `directory-tree.txt` + `git-revision.txt` + `tracked-files.txt`.
- `14-RUNTIME-EVIDENCE/logs/` (WS18-T00/T01/T02).
- `18-SUBAGENT-WORKSTREAMS/` (39 file: WS01–WS11, WS13–WS23, WS24–WS27 + WS28/WS29/WS30A–G/WS31A–D/WS32; không có WS12 — WS12 là inventory, không phải WS đọc source).

## 24. Master index path

`C:\Miro\repos\_research\deer-flow\00-MASTER-INDEX.md` — điểm vào tra cứu: domain/subsystem → WS → capability → symbol/entrypoint → file.

## 25. Final state

- **ATLAS ĐẠT, wave WS31/WS32 đóng + runtime round 6:** 39 WS files (+ WS18/WS24–WS27/WS32 runtime-verifier) · 173 capabilities (15 TEST_VERIFIED partial, còn lại STATIC_TRACED/DOC_ONLY/BLOCKED) · 54647 symbols / 4829 files / 226 entrypoints inventory · 0 PARTIAL · 0 UNKNOWN · 1 BLOCKED (race runtime, cần env + phê duyệt) + tồn đọng round 6 (symlink UNSOLVABLE-ON-WINDOWS; frontend full 385 files; redis live paths; 2 followup receipt code-owner; mcp pin).
- Không sửa code DeerFlow/Miro; không đổi revision (`5f513a64`); chỉ ghi docs (WS31A–D + WS32 + STATE/COVERAGE/INDEX cập nhật + MERGE-REPORT + file này).
- Việc tiếp theo thuộc Checker/master (không tự thực hiện): W3-P0 runtime verify (phê duyệt + network) · frontend full `rstest run tests/unit` (node_modules đã có) · symlink suite chạy trên Linux CI/Developer-Mode · redis live paths cần `REDIS_TEST_URL` · vét sâu `tools.py`/tracing/Helm body (khoảng trống §14) · đối chiếu test↔source theo file.
