# 13 — Cross-Domain Investigation (đối chiếu chéo 12 domain)

- Baseline: branch `ui/port-prototype-v2`, HEAD `85bc426780c66887c518fdb241b19b0545dd73a4`
- Ngày: 2026-11-30. Chỉ đọc 12 báo cáo `01–12` (không đọc lại source, không sửa code sản phẩm).
- Quy ước trạng thái cặp: NỐI THẬT (evidence cả 2 phía) / ĐỨT (một phía có, phía kia không) / MOCK-FE (BE có hoặc không, FE chỉ demo) / KHÔNG TỒN TẠI (cả 2 phía đều không).

## 1. Ma trận tích hợp (cặp × trạng thái + evidence)

| # | Cặp | Trạng thái | Evidence phía A | Evidence phía B | Kết luận |
|---|---|---|---|---|---|
| P1 | AI ↔ Capability Registry | ĐỨT | 02-A2: `agent/registry.py:46-97` có 6 ToolSpec, `by_capability/names` chỉ dùng trong test | 01-CORE-09: `agent/` mồ côi, `main.py` không init, không router nào expose; 07: không adapter nào được wrap thành ToolSpec | Registry tồn tại nhưng AI loop không chạy production; capability thật (studio/research/gateway) không có ToolSpec |
| P2 | AI ↔ Browser | NỐI THẬT (một nửa) + ĐỨT (một nửa) | 02-A5/A6: `TaskService.route_message/run_browser_*` là orchestrator thật (keyword, không LLM) | 03-§2.5/2.6/2.9/2.15: Gateway read/navigate thật, agent→runtime đấu dây ở `tasks/service` + `multimodal` (`gateway.read_via_eye`) | NỐI: task-service→Gateway→eye→evidence. ĐỨT: `agent/` package và `BrowserUseAdapter.automate` đứng ngoài Gateway (03-§2.15/2.22) |
| P3 | AI ↔ Desktop | ĐỨT | 02: không có tool desktop nào trong `default_registry` | 04: desktop boundary `act()` epoch-gated thật, router `/desktop/*` thật, nhưng FE `/desktop` mock không fetch BE | Desktop chạy thật qua BE API, AI (agent loop) không biết tới nó |
| P4 | AI ↔ Research | NỐI THẬT (qua task-service, không qua agent) | 02-A13: research 6 hàm có qua router + `run_research_video_check` | 08-R2–R5/R11: 6 op research khép kín BE+FE+BFF; 08-R12: AgentReach ported nhưng wiring vào research chưa xác minh | NỐI: research router + video-check. ĐỨT: `agent/executor` web.search/read là stub rỗng trong khi AgentReach thật tồn tại (02-G2, 08-R12) |
| P5 | AI ↔ Workflow | ĐỨT (cả hai phía đều yếu) | 02: không planning graph, planner là template 1–2 step | 05: không có workflow engine BE; WorkflowsPage 100% mock, không `/api/workflows/*` (12-§7 xác nhận) | Không có gì để nối: planner mẫu + builder mock |
| P6 | Workflow ↔ Task Engine | ĐỨT | 05: workflow nodes khai báo `adapterName` tĩnh, nút Real Execution chỉ toast demo (`WorkflowsPage.tsx:546-565`) | 06: task engine thật (submit/stop/restart/approve/events) nhưng không nhận definition từ workflow | Nodes trỏ tên capability nhưng không dispatch; task engine không biết workflow DAG |
| P7 | Workflow ↔ Integrations | MOCK-FE (khai báo, không dispatch) | 05-§2.5: `adapterName` trỏ `miro/eye`, `miro/media_intel`, `miro/studio/*`, `miro/browser/gateway`… | 07: adapters thật (1 platform = 1 adapter) nhưng không có invocation layer từ workflow | Binding tĩnh 1 chiều, không caller |
| P8 | Workflow ↔ Publishing | ĐỨT (chỉ dùng chung policy chữ) | 05-§2.12/2.14: history mock 3 runs, error policy là text hiển thị | 09-§2.14/2.15: Threads publisher + day-plan + reconcile thật | Policy fail-closed (UNKNOWN không replay) thật ở publisher, chỉ là chữ ở workflow |
| P9 | Frontend ↔ API (BFF) | NỐI THẬT (BE-first) + MOCK (vùng chưa có BE) | 12: production = 6 service (`runtime`, `threads/flow`, `connections`, `platforms`, `miro.service`, `settings`) + BFF forward `be-proxy` | 01/06/09/10: BE routers thật cho tasks/research/schedule/threads/studio-probe/platforms/connections | NỐI: tasks, publishing, schedules, research ops, integrations, runtime/health. MOCK: workflows, knowledge/skills/activity-audit, library registry (`/api/library` 404), browser/desktop eye-tools |
| P10 | API ↔ Backend | NỐI THẬT | 12: BFF `app/api/**/route.ts` forward + fail-closed 503 khi BE down | 01-§7: 11 routers BE; 06: tasks router full; 09: 34 studio endpoints | BFF là passthrough trung thực, không bịa |
| P11 | Runtime ↔ Security | NỐI THẬT (gate) + MỞ MẶC ĐỊNH KHÓA (WRITE) | 01-CORE-05/06: stop 2 pha, approval revision-gated, lease/bridge wiring fail-closed | 11-§1–§4/§9/§10: `check_write_gate`, `check_evidence`, lease fence, epoch gate, secret-reject — toàn bộ enforced bằng code | Gate thật và khớp hai phía; hệ quả: WRITE production mặc định disabled khi chưa wire `write_task_context` (03-§2.13/2.16) — fail-closed đúng thiết kế, không phải bug |
| P12 | Library ↔ Artifacts | NỐI THẬT (BE) / ĐỨT (FE registry) | 10-D3–D8: `LibraryStore` SQLite + dedupe sha256 + asset↔render↔post trace + `link_usage/link_publication` wired ở `main.py:168-199` + `threads/flow.py:120-169` | 09-§2.13: asset library thật; 12-§13: `/api/library` 404, LibraryPage mock + trace thật qua `/threads/history` + studio resolvers | NỐI ở tầng service/flow; ĐỨT ở router library riêng → FE registry là luật FE-local (relink/delete guard) chưa có endpoint |
| P13 | Execution ↔ Observability | NỐI THẬT (BE) / MOCK (audit stream FE) | 06: task events append-only + poll FE 1.5–5s + `runtime/status`; 09: journal/publication + reconcile | 11-§6/§8/§14.5: `TaskStore.events` + `AuditLog` JSONL + `/tasks/{id}/events` phân trang thật; nhưng `KANS_AUDIT_EVENTS` ở `/activity` là scenario cứng | Execution quan sát được thật qua events/journal; audit UI 3 luồng là demo, chỉ BE task list là live |
| P14 | Data ↔ Memory | ĐỨT (memory hội thoại/KB không tồn tại) | 10-D1/D2/D7/D9/D10: journal SQLite, idempotency, media workspaces + `corrections.jsonl` (memory tối thiểu duy nhất) | 02-A15: không conversation store, không embedding/session, FE hội thoại là `useState` local | Miro lưu kết quả việc (task/render/publication/library/media artifacts) tốt; không lưu hội thoại, không KB, không long-term agent memory (10-D12–D15 ❌) |
| P15 | Research ↔ Content ↔ Publishing | NỐI THẬT (chuỗi handoff) | 08-R11: `POST /research/to-project` → `task_service.submit` (202); 09-§2.1/2.4/2.14: studio dub pipeline + publisher port dubtool | 12-§6/§10: PublishingPage BE-first full flow dry-run; nút to-project ít surface (12-§10) | Chuỗi search/read/video → compare → findings → to-project → task → studio render → publish → reconcile đã đủ contract BE; đầu vào search còn stub (R-01), FE surface to-project mờ |

## 2. Mâu thuẫn giữa các báo cáo + phán xử

| # | Vấn đề | Bên A nói | Bên B nói | Phán xử + vì sao |
|---|---|---|---|---|
| C1 | Eye collector TikTok trong `miro/eye/` | 03 (§2.9): có 7 collectors TikTok (`tiktok_video_record`, `tiktok_feed_video_record`, `tiktok_search_record`, `tiktok_profile_record`, `tiktok_actor_record`, `tiktok_comment_records`, `engage_records`) + `EYE_COVERAGE` | 08 (§03, §Coverage): "`miro/eye/` chỉ có `threads.py`, `freelance.py` — không có eye collector TikTok"; label FE `miro/eye/tiktok_collector.py` là file không tồn tại | **Tin 03.** 03 đọc toàn bộ `eye/__init__.py` 646 dòng + `eye/threads.py`, liệt kê symbol + dòng chính xác; 08 phạm vi research, chỉ đọc BE research/FE và glob hẹp nên bỏ sót. Hệ quả: cảnh báo "nhãn mác FE" của 08 vẫn đúng ở chỗ file `tiktok_collector.py` riêng lẻ không tồn tại (collector nằm trong `eye/__init__.py`), nhưng kết luận "không có eye TikTok" là sai. |
| C2 | Threads publish: SUPPORTED hay read-only? | 07 (§4) + 09 (§2.14): Threads publish SUPPORTED (1-click Post + ack + reconcile); publisher port `threads_post_one.py` thật | 03 (§2.14/§2.16): `threads_page.ManagedThreadsPage.submit()` raise "chưa đấu dây" → worker production read-only/reconcile | **Cả hai đúng ở hai path khác nhau.** Path LivePage (`adapters/live.py` composer + `click_once_and_wait_ack`, dùng cho Threads/FB/TikTok/IG) đã đấu dây; path `threads_page.py` (ManagedThreadsPage) chưa đấu dây nên ThreadsWorker chạy read-only. Không phải mâu thuẫn thực mà là hai driver song song chưa hợp nhất — ghi vào đứt gãy G5. |
| C3 | `agent/` là "chết lâm sàng" hay "có test nên sống"? | 01 (CORE-09): đầy đủ 6 tools + Planner + Executor nhưng không wire → chết lâm sàng | 02 (A1–A4, G1): đồng ý không wire (grep chỉ trúng tests), bổ sung đây là code mẫu có test mock, không phải agent production | **Không mâu thuẫn — 02 làm rõ 01.** Kết luận chung: IMPLEMENTED + TESTED (mock), NOT INTEGRATED, NOT EXPOSED. Quyết định thuộc về product: wire hoặc đánh dấu prototype (02-G1). |
| C4 | WRITE mặc định disabled có phải là "thiếu capability"? | 03 (§2.13/2.16, §4.6): WRITE production mặc định disabled (chưa wire `write_task_context`), Threads `submit` raise | 11 (§2/§3): gate đầy đủ, fail-closed tuyệt đối, không bypass | **Không mâu thuẫn — hai mặt của một thiết kế.** Gate tồn tại và enforced (11); resolver chưa wire nên WRITE bị chặn mặc định (03). Đây là trạng thái an toàn đúng ý đồ, không phải capability thiếu mà là chưa mở khóa. |
| C5 | Library: có hay không? | 09 (§2.13) + 10 (D3–D6): LibraryService/Store thật, wired production | 12 (§13): "chưa có library production (verified 404)" | **Phân xử theo tầng: service CÓ, router library riêng KHÔNG.** 12 verify 404 ở `/api/library` là đúng cho router riêng; 10/09 đúng ở tầng service + `threads/history` + studio resolvers. FE LibraryPage vì thế mock registry + trace thật. |
| C6 | `use_ai` / LLM trong studio | 01 (CORE-09/C-11) + 02 (A8, G3): `use_ai` là cờ chết; `editor_plan(use_ai=True)` ném `PipelineError` | 07 (§12): LLM/Vision nối qua `studio/translate_mt.py` + `pipeline.py:376` | **Không mâu thuẫn.** LLM được dùng cho MT/translate (studio pipeline), nhưng KHÔNG được dùng cho planning/synthesis agent (`editor_plan use_ai` ném lỗi, `TaskSubmitRequest.use_ai` không ai đọc). Hai luồng LLM khác nhau. |
| C7 | Human takeover | 03 (§2.15): takeover backend ABSENT, chỉ banner FE | 11 (§5) + 12 (§4): stop/resume/restart BE thật qua `BeTaskOpsPanel`; takeover/trả quyền là scenario-local | **Khớp hoàn toàn.** Human-control thật = stop 2 pha + approve/revoke (BE). Takeover nghĩa "chuyển tab/lease cho người" không tồn tại. Không mâu thuẫn. |
| C8 | Screenshot | 03 (§2.7): screenshot browser ABSENT (grep 0 hit) | 04 (§2): `screenshot` nằm trong desktop `ALLOWED_COMMANDS` | **Khớp theo domain.** Browser runtime không có screenshot; desktop CLI allowlist có `screenshot` nhưng **chưa có caller Miro** (04-§2: allowlisted-nhưng-chưa-caller). Không mâu thuẫn. |
| C9 | Multimodal `run_multimodal_task` đã wire chưa | 02 (A14, G8): có test mock E2E M1–M13, chưa wire production | 08 (R-07): BE có, FE chưa gọi; 09: media pipeline hoàn thiện nhất | **Khớp.** BE function tồn tại + test mock; caller production (`run_browser_video_check`) và FE đều chưa gọi. Trạng thái: IMPLEMENTED + TESTED (mock), NOT INTEGRATED. |

## 3. Danh sách đứt gãy (một phía có, phía kia không)

| # | Đứt gãy | Phía có | Phía thiếu | Evidence |
|---|---|---|---|---|
| G1 | `agent/` package mồ côi (6 tools + planner + executor không wire) | `miro/agent/*` + `tests/test_agent.py` | `main.py` (không init), mọi router production, FE | 01-CORE-09, 02-G1 |
| G2 | Web search/read thật (AgentReach exa/jina) vs executor stub rỗng | `integrations/agent_reach.py:110-183` | `agent/executor.py:81-85` (honest-empty), `research_provider` chỉ Null/MediaIntel (`main.py:143-146`) | 02-G2, 08-R12 |
| G3 | Studio ~25 ops không có ToolSpec nào wrap | `studio/handlers.py` + 34 routers | `agent/registry.py` (chỉ editor mock) | 02-G7 |
| G4 | LLM/Vision providers không caller trong agent loop | `integrations/llm_provider.py`, `vision_provider.py` | agent loop; `use_ai` chết | 02-G3, C6 |
| G5 | Hai driver browser song song chưa hợp nhất (LivePage đấu dây / ThreadsPage raise) | `adapters/live.py` | `threads_page.py:63-66` + `write_task_context=None` (`gateway.py:67-69`) | C2, 03-§2.16 |
| G6 | `BrowserUseAdapter.automate` đứng ngoài Gateway | `integrations/browser_use.py:44-117` | Không import Gateway, không caller qua Gateway | 03-§2.15/2.22 |
| G7 | Workflow DAG (FE) ↔ executor (BE): không dispatch, không CRUD, không store | WorkflowsPage builder + runs mock | BE (0 router, 0 store workflow) | P6, 05-§3, 12-§7 |
| G8 | Research search BE stub trong khi FE có mode search | FE `web_search` mode | `NullProvider.search()` → `[]` | 08-R-01 |
| G9 | Library router riêng không tồn tại (service có) | `LibraryService/Store` + flow wiring | Router `/library` (FE 404) | C5 |
| G10 | FE browser/desktop eye-tools là stub local | BE Gateway + eye collectors | FE `BrowserPage` (toast + setTimeout, không gọi BE) | 03-§2.15, 04-§9, 12-§9 |
| G11 | Desktop allowlist rộng hơn caller ~23 lệnh chưa dùng | `backend.py:30-39` allowlist | Không caller trong `miro/` (type/press/launch/close/screenshot…) | 04-§3/§4 |
| G12 | Chip UI ghi sai `miro/desktop/window_lease.py` (file không tồn tại) | `BrowserPage.tsx:575` | `glob miro/desktop/*` (6 file, không có file này) | 04-§9/§12.1 |
| G13 | Studio heavy-ops FE chưa wire (submit/render/timeline/translate/revoice/beat/separate/download) | BE routers studio | FE (chỉ probe project/media) | 12-§12 |
| G14 | Media frames/audio analysis FE chưa gọi được | `miro/media_intel` (REA-MEDIA) | FE Media Intelligence (chỉ probe metadata) | 12-§11, 09-§5 |
| G15 | Multimodal E2E chưa wire production, FE chưa gọi | `research/multimodal.py` | `tasks/service` + FE | C9 |
| G16 | Approval RAM-only (mất khi restart), không persist | `PermissionStore` + Threads fingerprint body | Không store persistent, không expiry/multi-approver | 01/06/11 (khớp cả 3) |
| G17 | Không user login/RBAC — ai gọi API cũng stop/approve được | Toàn bộ routers (không authN/Z) | Không session/user/role | 11-§14.1/14.3 |
| G18 | Notifications chỉ là FE poll, không webhook/push | FE poll 1.5–5s + `runtime/status` | Không webhook/MCP-server/plugin infra | 06-§12, 07-§10 |
| G19 | Library search/export: full-scan, không FTS/tag-search/phân trang/export | `store.py:82-83` | Không index, không API export | 10-D14 |
| G20 | Generation/VLM auto-run DENY (đúng ý đồ) — planning có, render không | `remake_plan_native` (intent+spec) + `require_generation_approval` | Không engine render nội bộ, không endpoint generate | 09-§2.3/2.5, 11 (cost gate) |

## 4. Domain sót (không báo cáo nào nghiên cứu sâu)

| # | Domain | Tình trạng qua 12 báo cáo | Ghi chú |
|---|---|---|---|
| S1 | AuthN/RBAC người dùng, multi-tenant, workspace isolation | Chỉ ghi nhận "không có" (01-§14, 10-§17, 11-§14) — chưa có báo cáo nào khảo sát thiết kế cần gì | Không bảng user/session/tenant; `approved_by="user"` tự khai |
| S2 | Notifications/webhooks/MCP-server/plugin system | 07-§10 xác minh KHÔNG tồn tại (grep 0 hit) — coi như đã đóng, không cần agent mới | Mọi automation ngoài phải qua REST hiện có |
| S3 | Cost/billing/quota (ngoài media workspace quota) | Chỉ có `MI_WORK_MAX_DIRS/BYTES` (10-D9) + generation cost-gate DENY — chưa ai khảo sát billing/quota per-account | Liên quan S1 |
| S4 | Backup/restore/export manifest, disaster recovery | 10-§14 ghi KHOẢNG TRỐNG export; 06-§10 ghi crash-recovery tasks; chưa ai khảo sát backup `var/*.db/*.json` | Rủi ro mất `connections-accounts.json`/day-plan khi chỉ nằm file |
| S5 | Mobile/responsive, accessibility, i18n sâu | 12 lướt `translations.ts:182`, mobile bottom-nav — chưa báo cáo nào verify responsive/a11y/focus-ring | DESIGN_SYSTEM luật cứng ([AGENTS.md](../../../AGENTS.md), ngoài phạm vi inventory) chưa được đối chiếu |
| S6 | Metrics/tracing/log-infra (ngoài task events/audit) | 11-§6/§8 có events + audit JSONL; chưa ai khảo sát latency/error-rate dashboards, log retention, tamper-evidence (11-§14.4 GAP) | Audit chưa hash-chain |
| S7 | `repos/*` tham chiếu (agent-desktop, workflow, trend-radar, rea, tiktok-api, browser-use) | 04-§10, 05-§5, 08-REF-01/02 xác minh REFERENCE-ONLY (0 import từ `apps/`) — đã đóng, không sót thực | Giữ nguyên, không port lén |
| S8 | E2E runtime verification (live Chrome/Bridge/LLM/BE boot) | Tất cả 12 báo cáo đồng thuận: IMPLEMENTED/TESTED (mock) tối đa, RUNTIME/E2E VERIFIED = không (không subagent nào được chạy server/live) | Khoảng trống phương pháp, không phải domain mới — cần 1 vòng verify runtime riêng |

## 5. Kết luận bàn giao

- Nối thật mạnh nhất: task engine ↔ browser Gateway ↔ eye (P2), research → to-project → task → studio → publisher → reconcile (P15), runtime ↔ security gates (P11), data journal/library-trace (P12/P14 một nửa).
- Đứt lớn nhất: `agent/` mồ côi (G1), workflow engine không tồn tại (G7), search stub (G8), FE browser/desktop/workflow/knowledge mock (G10 + 12), approval RAM-only + không RBAC (G16/G17).
- Mâu thuẫn thực sự duy nhất (C1: eye TikTok) đã phán xử theo hướng tin 03; các "mâu thuẫn" còn lại là hai path/tầng khác nhau, đã ghi rõ.
- Không phát hiện domain nghiệp vụ mới hoàn toàn; các sót S1–S8 là hạ tầng/xác minh, không phải capability sản phẩm chưa ai sờ tới.
