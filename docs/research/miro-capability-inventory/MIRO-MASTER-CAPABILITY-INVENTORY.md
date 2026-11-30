# MIRO Master Capability Inventory (tài liệu chính thức cấp sản phẩm)

- **Phạm vi:** reconciliation toàn bộ `docs/research/miro-capability-inventory/` hiện tại (00–14 + `capabilities.json` + `agents/`).
- **Quy tắc của phiên này:** chỉ ghi docs, KHÔNG sửa source, không triển khai tính năng, không đổi kiến trúc.
- **Baseline snapshot (exact, đã xác minh trực tiếp trong phiên):**

| Ký hiệu | Repo | Ref | HEAD (exact) | Routers BE | Ghi chú |
|---|---|---|---|---|---|
| B0 | `C:\Miro` | branch `ui/port-prototype-v2` | `85bc426780c66887c518fdb241b19b0545dd73a4` (inventory baseline; object tồn tại — `git rev-parse` xác minh) | **12** `include_router` (`main.py:150-161`, không library/agent/browser/workflow router) | Baseline gốc của toàn bộ discovery 00–14 |
| B0' | `C:\Miro` | branch `ui/port-prototype-v2` | `82364af81410f2cc4dc0ddde4e2143600ed5a568` (working tree hiện tại, có file FE sửa chưa commit) | 12 (không đổi BE) | Chỉ FE/user-facing thay đổi, BE giữ nguyên B0 |
| B1 | `C:\Miro-accept87` | detached | `87b9bc9af52dad75191491cf2b98842d0c9d4d2c` | **13** (`main.py:172-184`, thêm `library_router`) | Library M1 read-only: **7 GET, 0 mutation** |
| B2 | `C:\Miro-final` | detached | `c535ea90101273125446364a9dd747ed460a3fd3` | **13** (`main.py:151-163`, thêm `library_router`) | Library M1 full: **15 ops = 8 GET + 7 mutation** (6 POST + 1 DELETE) |
| B3 | `C:\Miro-slice05` | branch `slice05/p0-p1` | `ac59ea3a1ee9f810ebe79a1431ee5309e48683af` (log: `10d0e84` P0+P1 foundation, `765ee5c` P1 FE, `ac59ea3` GAP-fix AI Provider) | **14** (`main.py:100-101` + `109-120`: 2 conversations/settings routers + 12 routers cũ, **không** library router) | Conversations/ + llm/ — nhánh riêng, **CHƯA integrated vào canonical BE** |

- **Tổng capability (sau reconciliation): 133 cũ (giữ nguyên, không renumber) + 33 mới = 166 IDs.** 133 cũ giữ nguyên trạng thái B0. 33 mới chỉ tồn tại trên baseline ghi rõ (B1/B2/B3), không gộp ngược vào B0.
- **Mức trần tuyên bố:** không có ACCEPTED nào trong toàn bộ inventory. Mức tối đa: IMPLEMENTED / EXPOSED / INTEGRATED / TESTED (mock). RUNTIME VERIFIED và E2E live: KHÔNG (ngoại lệ duy nhất: desktop M3/D1D2/watcher **15 passed** có chạy thật, tin-có-điều-kiện vì phiên này không re-run).

## 1. Giải quyết mâu thuẫn đếm Library (đọc code trực tiếp, phiên này)

Mâu thuẫn cũ: "7+8 vs 8+7". Kết quả đọc trực tiếp:

- **B1 `apps/backend/src/miro/routers/library.py` (112 dòng, docstring `:1-22`): 7 decorators `@router.get`, 0 mutation.** Liệt kê exact:
  1. `GET /assets` (`:53`) — `list_assets`, `limit` clamp 1–200, `include_archived=False`
  2. `GET /assets/{asset_id}` (`:64`) — `get_asset`, 404 khi thiếu
  3. `GET /assets/{asset_id}/trace` (`:74`) — `trace_asset`, KeyError → 404
  4. `GET /collections` (`:85`) — `list_collections`, đọc trực tiếp `store._db`
  5. `GET /collections/{collection_id}` (`:95`) — `get_collection`, 404 khi thiếu
  6. `GET /trace/render/{render_id}` (`:105`) — `trace_render`
  7. `GET /trace/post/{publication_id}` (`:110`) — `trace_post`
  - Mutations **cố ý KHÔNG expose** (docstring `:13-18` liệt kê 10 tên: `import_asset / tag / untag / create_collection / add_to_collection / archive / delete / relink / link_usage / link_publication`, lý do: zero authZ — `x-mutations-disabled` trong `contracts/library.json`).
  - Path hygiene: `_public_asset` (`:42-50`) chỉ trả basename, `pop("path")`.
  - Wiring: `main.py:184` `app.include_router(library_router.router)` — router thứ 13.
  - Runtime evidence B1: `docs/verify/be-e-antigravity-runtime.md:49` (routers mount ở root + library), `:69` ("Library: 7 GET read-only; mutations NOT activated").
- **B2 `apps/backend/src/miro/routers/library.py` (233 dòng, docstring `:1-9`): 15 ops = 8 GET + 7 mutation (6 POST + 1 DELETE).** Liệt kê exact:
  - GET (8): `GET /assets` (`:97`, thêm filter `tag/collection/q` + `limit` 1–1000), `GET /assets/{asset_id}` (`:113`), `GET /assets/{asset_id}/safety` (`:163`, `delete_safety_report` — read-only), `GET /assets/{asset_id}/trace` (`:184`), `GET /trace/render/{render_id}` (`:193`), `GET /trace/post/{publication_id}` (`:198`, thêm cờ `render_ids_stub=True`), `GET /collections` (`:211`), `GET /collections/{col_id}` (`:218`).
  - Mutation (7): `POST /import` (`:122`, 201, `_scoped` fs_root + 404/422), `POST /assets/{id}/tag` (`:136`), `POST /assets/{id}/untag` (`:145`), `POST /assets/{id}/archive` (`:155`), `DELETE /assets/{id}` (`:172`, `force` flag, 409 khi conflict), `POST /collections` (`:206`, 201), `POST /collections/{col_id}/assets` (`:228`).
  - Khác B1: service resolve qua `_service()` (`:39-51`, test hook `_service_override` + fallback `LibraryService(LibraryStore(...), fs_root)`), `ImportRequest/TagsRequest/CollectionRequest/CollectionAddRequest` (`:78-94`), `_scoped` chặn URL/escape (`:54-75`).
  - **Phán xử mâu thuẫn: đáp án đúng là 8 GET + 7 mutation. Cách đếm "7+8" là SAI** (bỏ sót `GET /safety` ở phía GET hoặc đếm thừa 1 mutation).
- **Ghi ID mới (dedup, không renumber 133 cũ):** `B1-LIB-01…07` (7 GET, baseline B1); `B2-LIB-08…14` (7 mutation, additive B2); `B2-LIB-15` (`GET /safety`, op đọc mới chỉ có ở B2). Tổng Library cross-baseline: **15 unique ops**.

## 2. Mười sáu nhóm năng lực (canonical owner + baseline)

| # | Nhóm | Owner báo cáo | IDs | Baseline khả dụng | Tóm tắt trạng thái 8 chiều |
|---|---|---|---|---|---|
| G1 | Core runtime & task engine | 01/06 | CORE-01…12 (02-§A) | B0 (mọi baseline kế thừa) | IMPL ✅ / EXPO ✅ / INT ✅ / READY ✅ / RUNTIME ❌ / Agent-use n/a / FE-use ✅ / ACC ❌ |
| G2 | Browser automation | 03 | B-01…18 (02-§B) | B0 | IMPL ✅ / EXPO ❌ (BE-internal, không `/browser` router) / INT ✅ (qua task-service) / READY ✅ (gate-blocked là thiết kế) / RUNTIME ❌ / Agent-use partial / FE-use mock / ACC ❌ |
| G3 | Desktop Notepad pilot | 04 | D-01…11 (02-§C) | B0 | IMPL ✅ / EXPO ✅ / INT ✅ / READY ✅ / TESTED ✅ (15 passed, tin-có-điều-kiện) / RUNTIME ❌ live / FE-use mock / ACC ❌ |
| G4 | Agent/AI tools (A1–A6 + dispatcher) | 02 | AI-01…10 (02-§D), chi tiết §4 dưới | B0=B1=B2 (registry/executor/planner/router **diff 0 dòng** B0↔B1, xác minh `difflib` phiên này; hash SHA256 khác chỉ do line-ending) | `agent/` loop: IMPL ✅ / EXPO ❌ / INT ❌ (mồ côi) / TESTED ✅ mock / RUNTIME ❌ / Agent-use ❌ / FE-use nhãn tĩnh / ACC ❌. Dispatcher production: INT ✅ nhưng không LLM |
| G5 | Research (6 ops + providers) | 08 | R-01…11 (02-§E) | B0 | 5/6 ops INT ✅; search stub trung thực `[]`; multimodal E2E chưa wire |
| G6 | Studio dub pipeline | 09 | M-01…14 (02-§F) | B0 | Pipeline 8 steps + 34 routers INT ✅ (cần ffmpeg/lib ngoài); generation render DENY đúng ý đồ |
| G7 | Media-intel adapter | 09 | (trong M-04…11) | B0 | Hoàn thiện nhất; test p0–c6; frames/audio cần tool ngoài |
| G8 | Platforms/publish pipeline | 07 | P-01…16 (02-§G) | B0 | Code-ready, gate-blocked; Shopee BLOCKED; freelance UNSUPPORTED; webhook/MCP/plugin KHÔNG tồn tại |
| G9 | Connections/accounts | 07 | (trong CORE-07, P-15/16) | B0 | Verify kép + revoke→lease INT ✅ |
| G10 | Data & memory | 10 | T-01…11 (02-§H) | B0 | Journal/artifacts/library-store ✅; conversation/KB/embeddings/FTS **absent** (B0) |
| G11 | Security/governance | 11 | G-01…15 (02-§I) | B0 | Enforced bằng code + test CI; RAM-only + no-authN là giới hạn đã biết |
| G12 | Frontend UX hybrid | 12 | F-01…15 (02-§J) | B0 (B0' có sửa FE chưa commit — chỉ FE, BE giữ nguyên) | BE-first panels ✅ / workflow-knowledge-skills-library-registry-browser-tools mock |
| G13 | **Library M1 (mới)** | reconciliation này | B1-LIB-01…07, B2-LIB-08…15 | **B1/B2 only, absent B0** | B1: EXPO ✅ read-only / INT ✅ / RUNTIME: boot-count 104 route entries (B1 verify doc) / FE-use pending / ACC ❌. B2: +7 mutations EXPO ✅ (local-path-only, fs_root-scoped) / ACC ❌ |
| G14 | **Conversation P0/P1 (mới)** | reconciliation này | B3-CONV-01…09, B3-SET-01…05, B3-LLM-01…04 | **B3 only, CHƯA integrated vào canonical BE** | IMPL ✅ (nhánh slice05) / EXPO ✅ (trên B3: 2 routers, 14 endpoints) / INT ❌ canonical / RUNTIME: B3 BE 8780/FE 3110隔离 `var-slice05` (theo commit `765ee5c`) / ACC ❌ |
| G15 | **Workflow 02 + research candidates (mới)** | 05 + reconciliation | designed/researched, không production-ready — xem §5 | mọi baseline: BE engine **absent** | IMPL ❌ (BE) / FE prototype mock / INT ❌ |
| G16 | Observability & ops | 06/11 | events/journal/BFF-fail-closed | B0 | BE ✅ / audit-stream FE scenario cứng / RUNTIME ❌ |

## 3. Library M1 chi tiết (baseline-gated)

Xem §1 (recount exact). Ánh xạ ID:

- B1-LIB-01 `GET /assets` (list, basename-sanitized) · B1-LIB-02 `GET /assets/{id}` · B1-LIB-03 `GET /assets/{id}/trace` · B1-LIB-04 `GET /collections` · B1-LIB-05 `GET /collections/{id}` · B1-LIB-06 `GET /trace/render/{id}` · B1-LIB-07 `GET /trace/post/{id}`.
- B2-LIB-08 `POST /import` (local-path-only, fs_root-scoped, 201/404/422) · B2-LIB-09 `POST tag` · B2-LIB-10 `POST untag` · B2-LIB-11 `POST archive` · B2-LIB-12 `DELETE /assets/{id}` (`force`, 409) · B2-LIB-13 `POST /collections` (201) · B2-LIB-14 `POST /collections/{id}/assets` · B2-LIB-15 `GET /assets/{id}/safety` (read-only report, chỉ B2).
- 8 chiều Library: Implementation ✅ (B1 112 dòng / B2 233 dòng) / Exposure ✅ B1-read-only / B2-full-15-ops / Integration ✅ (mount root, service state) / Readiness ✅ (B1 zero-write-guard đúng thiết kế; B2 scoped-write) / Runtime: B1 boot-count evidence, phiên này không re-run / Agent usability ❌ (không ToolSpec) / FE usability: pending verification (chờ bàn giao) / Acceptance ❌.

## 4. Agent tools A1–A6 đối chiếu implementation mới nhất (4 trạng thái)

`agent/registry.py:46-97` (B0 = B1 = B2 theo diff phiên này), `router.py:32-70`, `planner.py:35-73`, `executor.py:49-103`:

| Tool (A1–A6) | Implemented | Callable (runtime) | Integrated (production) | Autonomously selected |
|---|---|---|---|---|
| A1 `editor.set_voice` (mutating) | ✅ ToolSpec `registry.py:49-56` | ✅ qua `Executor._run_mutating` trên EditorMock/EditorRemote (`executor.py:91`) | ❌ loop mồ côi, không caller production | ❌ (template `planner.py`, không model decision) |
| A2 `editor.cut` (mutating) | ✅ `:57-64` | ✅ như trên | ❌ | ❌ |
| A3 `editor.preview` (read-only) | ✅ `:65-72` | ✅ `_run_readonly` (`:77-89`) | ❌ | ❌ |
| A4 `web.search` | ✅ `:73-80` | ⚠️ stub honest-empty `{"items":[],"note":"no provider configured"}` trong khi `AgentReachAdapter` thật tồn tại (gap G2) | ❌ | ❌ |
| A5 `web.read` | ✅ `:81-88` | ⚠️ stub như A4 | ❌ | ❌ |
| A6 `report.synthesize` | ✅ `:89-96` | ✅ tổng hợp collected (không LLM) | ❌ | ❌ |

Kết luận giữ nguyên 05: production chạy bằng **deterministic dispatcher** (`tasks/service.py:307-372`, `run-message`), không LLM trong vòng điều phối; `use_ai` cờ chết (B0 grep: `tasks/models.py:62` + `studio/handlers.py:316,335,356`).

## 5. Conversation P0/P1 từ B3 (nhãn rõ: nhánh riêng, CHƯA integrated)

Đọc trực tiếp `apps/backend/src/miro/conversations/` + `miro/llm/` trên B3 (`ac59ea3`):

- `conversations/router.py`: `router` prefix `/conversations` (`:13`) — 9 endpoints: `POST ""` create (`:29`), `GET ""` list (`:38`), `GET /{conv_id}` history (`:43`), `POST /{conv_id}/messages` (`:51`), `GET /{conv_id}/turns/{turn_id}/stream` SSE (`:121`), `GET /{conv_id}/turns/{turn_id}` (`:140`), `POST /{conv_id}/follow-up` (`:148`), `POST /{conv_id}/turns/{turn_id}/stop` (`:158`), `POST /{conv_id}/stop-all` (`:166`); `settings_router` prefix `/settings` (`:14`) — 5 endpoints: `GET /ai-provider` (`:178`), `GET /ai-provider/presets` (`:183`), `PUT /ai-provider` (`:188`), `POST /ai-provider/test` (`:208`), `GET /ai-provider/capabilities` (`:213`). Loop: `_schedule_loop`/`_run_loop_async` (`:91-103`).
- `conversations/manager.py + provider.py + store.py + __init__.py`, `main.py:92-101` (ConversationManager + `conversations.db`, mount 2 routers).
- `llm/types.py` (`LLMMessage :14`, `LLMDecision :21`, `LLMUsage :38`, `LLMResponse :45`, `LLMProvider :58` + `chat/probe`), `llm/fake.py` (`FakeProvider :10`), `llm/real.py` (`RealAdapter :25`), `llm/budget.py` (`Budget :13`, `BudgetTracker :29`, `BudgetExceeded :21`).
- **B3 main.py KHÔNG mount library router** (chỉ `_library` state `:124-143`, không `include_router` library) — B3 ≠ B1/B2 về Library.
- IDs: B3-CONV-01…09 (9 conversation endpoints) · B3-SET-01…05 (AI provider settings) · B3-LLM-01 (provider abstraction) · B3-LLM-02 (FakeProvider) · B3-LLM-03 (RealAdapter) · B3-LLM-04 (BudgetTracker).
- 8 chiều Conversation: IMPL ✅ (B3) / EXPO ✅ (B3-only) / INT ❌ (canonical) / READY partial (persist restart + key DPAPI/env theo `ac59ea3`) / RUNTIME: B3 isolation evidence (commit log), phiên này không re-run / Agent-use ❌ / FE-use: P1 F1–F6 Chat wiring (`765ee5c`), pending verification / ACC ❌.

## 6. Workflow 02 + research candidates (designed/researched, KHÔNG production-ready)

- Workflow execution engine BE: **absent mọi baseline** (06-§1–15 giữ nguyên: không DAG executor/cron daemon/run store/expression evaluator). FE `WorkflowsPage` + scenario `kans377-scenario.ts` là prototype mock (toast `[demo]`). **Workflow 02: không tồn tại** (grep 0 hit, giữ nguyên kết luận 06).
- Research candidates = các tổ hợp chưa wire (U01–U16 giữ nguyên, không rút gọn — xem 08). Nhóm riêng, không tính vào "có".

## 7. Mười ba tổ hợp tương lai (FC-01…13 — designed/researched, KHÔNG production-ready)

| # | Tổ hợp | Từ | Cần để production-ready |
|---|---|---|---|
| FC-01 | Agent loop + AgentReach search/read thật | U01+U02, G2 | ToolSpec `web.*` gọi adapter + approval read-only |
| FC-02 | Agent loop + ~25 Studio ops | U01+U03, G3 | Đăng ký ToolSpec + reuse idempotency/approval |
| FC-03 | Agent loop + LLM/Vision providers | U01+U04, G4 | `llm.*` ToolSpec + policy key (có thể học B3-LLM-04 budget) |
| FC-04 | LivePage + ThreadsPage hợp nhất + resolver approval | U05, G5 | Wire `write_task_context` + verify kép |
| FC-05 | BrowserUseAdapter qua Gateway | U06, G6 | Driver qua `read/write_via_adapter` hoặc đánh dấu độc lập |
| FC-06 | Workflow nodes → publisher invocation | U07, G7 | Invocation layer + run store + CRUD; wire `threads/publish\|reconcile` trước |
| FC-07 | Research search backend thật | U08, G8 | Gắn AgentReach/exa vào `/research/search` |
| FC-08 | Library FTS/tag-search/phân trang/export | U09, G19 | Index + router mở rộng + API export (có thể hợp nhất B2-LIB-*) |
| FC-09 | Multimodal → video-check production | U13, G15 | Caller production + FE surface sau review |
| FC-10 | Conversation B3 → canonical + task loop | B3-CONV/LLM, UC-15 | Merge B3 vào canonical + memory policy + acceptance |
| FC-11 | Receipts/batches + to-project + worker-stopped FE surface | U14/U15/U16 | Batch view + nút surface + surface Tasks/Live |
| FC-12 | Persist approval + authN/RBAC + tamper-evident audit | 11-§C, S-names | Thiết kế auth + store + ký audit |
| FC-13 | Webhook/notify/MCP | UC-17, S2 | Thêm router + contract ngoài |

## 8. Use cases (giữ UC-01…18 của 09, bổ sung trạng thái baseline)

- UC-01…12, UC-18: giữ nguyên (verified/partial theo 09; baseline B0).
- UC-13 (agent tự chủ): **chưa tích hợp** — không đổi trên B1/B2 (diff 0).
- UC-14 (workflow DAG): **chưa thể** — mọi baseline.
- UC-15 (chatbot nhớ hội thoại + KB): **chưa thể ở canonical; P0/P1 có trên B3 (B3-CONV-*) nhưng CHƯA integrated** → partial-nhánh-riêng.
- UC-16/UC-17: **chưa thể** (đúng ý đồ / absent).
- Mới: UC-19 Library read-only API (B1-LIB-*, verified-code) · UC-20 Library full CRUD scoped (B2-LIB-*, verified-code) · UC-21 Conversation + AI provider chat có budget (B3, nhánh-riêng, pending verification).

## 9. Hiện trạng / giới hạn theo 8 chiều (chuẩn hóa)

Chiều: **Implementation / Exposure / Integration / Readiness / Runtime / Agent usability / FE usability / Acceptance.**
Áp cho từng capability quan trọng (bảng chi tiết ở 10; ma trận cặp ở 07 giữ nguyên). Nguyên tắc: **không gán ACCEPTED thiếu căn cứ; không tuyên bố 100%** — thay bằng "166 IDs đã liệt kê (133 B0 + 33 baseline-gated) + coverage note ở 14".
Điểm reconciliation mới:
- D-01 to-project: **RUNTIME DEFECT REPORTED** — Runtime Reviewer đã tái hiện HTTP 500 `no event loop` trên B1 (`87b9bc9`); **phiên này chưa independently reproduce** (không chạy server), KHÔNG ghi đè kết quả snapshot cũ. Chi tiết ở 11 (§D) + 13.
- FE Functional Verification: **pending update (chờ bàn giao), không chặn** — B0' có thay đổi FE chưa commit; 03/10/FE-use giữ trạng thái cũ cho tới khi có bàn giao verification mới.

## 10. Evidence index (exact snapshot từng claim reconciliation)

- B0: `C:\Miro`, `ui/port-prototype-v2`, `85bc4267…` (object xác minh `git rev-parse`), `main.py:150-161` 12 routers; working tree hiện `82364af` + FE files modified (chỉ FE).
- B1: `C:\Miro-accept87` detached `87b9bc9…`, `main.py:172-184` 13 routers, `routers/library.py` 112 dòng / 7 GET (`:53,64,74,85,95,105,110`), `agent/{registry,executor,planner,router}.py` diff 0 vs B0, `docs/verify/be-e-antigravity-runtime.md:49,69`.
- B2: `C:\Miro-final` detached `c535ea9…`, `main.py:151-163` 13 routers, `routers/library.py` 233 dòng / 15 ops (`:97,113,122,136,145,155,163,172,184,193,198,206,211,218,228`).
- B3: `C:\Miro-slice05` `slice05/p0-p1` `ac59ea3…` (lịch sử `10d0e84 → 765ee5c → ac59ea3`), `conversations/router.py:13-14,29-167,178-213`, `llm/{types,fake,real,budget}.py`, `main.py:92-101,109-120` (không library router).
