# 01 — MIRO Master Product Inventory (góc nhìn sản phẩm)

- Baseline: `C:\Miro`, branch `ui/port-prototype-v2`, HEAD `85bc426780c66887c518fdb241b19b0545dd73a4` (xác minh `git rev-parse HEAD`, 2026-11-30 final).
- Tổng hợp từ 12 báo cáo domain + 2 draft cross-domain/verification. Mọi tuyên bố quan trọng có source evidence.

## 1. Miro là gì (1 đoạn)

Miro là **desktop-first AI workstation chạy local trên Windows**: một **FastAPI backend duy nhất** (`miro.main:app`, `apps/backend/src/miro/main.py:67`) sở hữu toàn bộ state (SQLite dưới `C:\Miro\var` + JSON files + RAM), điều phối **browser automation có gate cứng** (Chrome Profile 20 của user qua CDP local + Extension Bridge loopback `127.0.0.1:18767`), **studio dub pipeline 8 bước** port từ `C:/dubtool`, **research → to-project → task → publish → reconcile** khép kín, và **day-plan scheduler** cho Threads — tất cả WRITE đều fail-closed qua approval revision-gated + actor verify kép + single-owner lease. Miro **không phải agent tự chủ**: orchestrator production là **deterministic dispatcher** (keyword-router + pipeline cố định), không có LLM trong vòng điều phối; package `miro/agent/` (registry/planner/executor) **mồ côi, không wire production**; `use_ai` là cờ chết. Frontend Next.js là **hybrid**: các panel BE-first (tasks/publishing/schedules/research-ops/integrations) hoạt động thật qua BFF passthrough, còn Workflow/Knowledge/Skills/Browser-eye-tools/Library-registry là **mock/scenario local 100% hoặc nghiêng-mock**.

## 2. Các hệ thống thành phần

| # | Hệ thống | Code thật ở đâu | Trạng thái |
|---|---|---|---|
| S1 | Backend monolith + lifecycle/state bootstrap | `miro/main.py:23-215`, `app.py:15-26` | IMPLEMENTED + EXPOSED (`/health /livez /readyz`) |
| S2 | Task engine (submit idempotent, write-ahead steps, stop 2 pha, restart/resume, events) | `miro/tasks/service.py`, `storage/db.py`, `tasks/router.py` | Chạy thật (caller production), TESTED mock |
| S3 | Browser Gateway + eye collectors + lease + Bridge | `miro/browser/gateway.py` (657 dòng), `miro/eye/__init__.py` (646 dòng), `browser/lease_store.py`, `bridge_transport.py` | READ/navigate thật; WRITE gate-blocked mặc định |
| S4 | Deterministic dispatcher tiếng Việt (actor/search/video) | `tasks/service.py:276-998`, `POST /tasks/run-message` | Production path thật (không LLM) |
| S5 | Research 6 ops + MediaIntel provider | `research/service.py`, `research/router.py`, `research/media_provider.py`, `main.py:143-146` | Có; search BE là stub rỗng |
| S6 | Media-intel adapter (analyze/OCR/stems/classify/moments, gates) | `miro/media_intel/__init__.py` (~1200 dòng) | Hoàn thiện nhất; generation DENY mặc định |
| S7 | Studio dub pipeline 8 steps + 34 routers | `studio/pipeline.py`, `studio/handlers.py`, `routers/studio.py` | Chạy thật (cần ffmpeg; STT/NLLB/Demucs/TTS cần lib/key ngoài) |
| S8 | Threads publish pipeline + journal + reconcile + day-plan | `publishing/publisher.py`, `threads/flow.py`, `scheduling/*`, `routers/{threads,publisher,schedule,renders}.py` | Dry-run hoạt động; post thật gate-blocked |
| S9 | Platform adapters (1 platform = 1 module) + registry/store | `adapters/*` (15 modules), `platforms/registry.py`, `routers/platforms.py` | Code-ready, gate-blocked (Shopee BLOCKED, freelance UNSUPPORTED) |
| S10 | Connections/accounts (verify kép, revoke lan tới lease) | `connections/*`, `routers` connections | Chạy thật |
| S11 | Desktop Notepad pilot (epoch gate + window lock + eye + receipt) | `desktop/*`, `routers/desktop.py`, `workflows/notepad_pilot.py` | Chạy thật (cần agent-desktop binary ngoài); test 15 passed |
| S12 | `miro/agent/` (registry/planner/router/executor) | `agent/*` | Mồ côi — IMPLEMENTED + TESTED mock, NOT INTEGRATED/EXPOSED |
| S13 | Frontend hybrid (BE-first panels + scenario mocks) | `apps/web/src/**`, BFF `app/api/**/route.ts` | BE panels hoạt động; workflow/knowledge/skills/browser-tools/library-registry mock |
| S14 | Security/governance (actor verify, revision gate, fingerprint, evidence TTL, secret-reject, audit) | `browser/gateway.py:57-195`, `permissions/store.py`, `threads/flow.py`, `media_intel` gates | Enforced bằng code + test CI |

## 3. User làm được gì (verified)

1. **Giao việc tiếng Việt → task browser thật**: `POST /tasks/run-message` route actor/search/video, finalize COMPLETED/NEEDS_ATTENTION (`tasks/service.py:374-457`). FE `/tasks-live`, `/tasks`, `/workspace` (BE panel).
2. **Điều hành task**: stop 2 pha + watchdog, restart/recover có budget, resume snapshot-guard, approve/revoke revision-gated, xem events phân trang (06, 11).
3. **Research có nguồn**: search (stub trung thực `[]`), read/channel/video/compare (code-computed, 0 LLM), handoff `to-project` → task 202 (`research/router.py:26-71`).
4. **Phân tích media thật**: ephemeral yt-dlp → analyze → xóa temp; shots/verdict/sha256; OCR/stems/classify có điều kiện lib ngoài (09-§2.12).
5. **Dub/TTS/dịch/phụ đề**: pipeline 8 steps ffmpeg; faster-whisper/NLLB/Demucs/TTS-dubtool cần cài thêm; fallback tone/VAD trung thực ghi rõ (09-§2.6–2.11).
6. **Publish Threads dry-run + reconcile + history + day-plan**: prepare→approve→publish (`allow_post:false`)→reconcile→history; ensure/pause day-plan; UNKNOWN giữ, không replay (07/09/12-§6/§8).
7. **Quản lý accounts/platforms**: CRUD + verify/pause/reconnect/revoke/default + evidence tab thật; upsert/clone/rollback registry; runtime/bridge status redacted (07/12-§15).
8. **Desktop Notepad pilot**: `POST /desktop/{init,act,transfer}` epoch-gated, receipt bất biến (04).
9. **Quan sát**: task events, journal/publication JSON, evidence inspector, readiness 4 điều kiện ở `/approvals` (11).

## 4. AI làm được gì (và không làm được)

- **AI "nhìn thấy"**: 6 ToolSpec `default_registry`, 3 browser jobs + patterns, toàn bộ StudioHandlers ops, research 6 hàm + providers, Gateway eye/write + lease, approval API, FE catalog C01–C13 (02-§5).
- **AI "chủ động dùng được runtime": gần như không.** Trong `agent/` loop chỉ có 3 editor mock + 3 stub rỗng, và loop này không chạy production. Trong production, **code — không phải model — quyết định mọi thứ** (regex chọn job, template chọn steps, rule chọn tab). Không có LLM call, model selection/routing/fallback, memory/conversation, subagent/multi-agent nào (02-§9–§10, §13).
- **Backend giàu nhưng agent nghèo**: ~25 Studio ops, AgentReach search/read thật, ReaderRouter, ResearchProvider 6 hàm, LLM/Vision providers, Gateway navigate/lease, connections/scheduling/publishing — **không có ToolSpec nào wrap, không wire vào agent loop** (02-G1–G8).

## 5. Workflow làm được gì (và không)

- **Không có workflow execution engine tổng quát ở BE**: không DAG executor, cron daemon, run store, expression evaluator, retry/pause ở tầng run (05).
- **Cái chạy thật**: Threads publish pipeline, day-plan scheduler, Notepad pilot — đều là pipeline chuyên biệt, không điều khiển bởi workflow definition (05-§3).
- **Workflow Studio FE là prototype 100% mock**: builder/ReactFlow + 12 node-group + runs mock + nút Real Execution chỉ toast `[demo]` (`WorkflowsPage.tsx:546-565`).

## 6. Browser & desktop

- **Browser = runtime thật nhưng khóa chặt**: gắn Chrome có sẵn qua CDP (không launch/headless-farm), verify Profile 20 qua `chrome://version`, reuse tab duy nhất/platform (cấm new tab), lease single-owner (fence/TTL), READ qua eye → Evidence `rea-eye` TTL 300s, navigate có origin-guard + protected-tab guard, composer fill + `set_input_files` + 1-click submit + ack 3 đường, TikTok engage (eye-verify), Shopee fill, ChatGPT/Flow prompts, YouTube upload qua API (03-§4).
- **Không làm được**: mở/đóng tab, click/type/evaluate tự do, screenshot browser, download qua browser, scrape cấu trúc/crawl, login automation/quản lý session, human-takeover backend, public `/browser` API (03-§4).
- **Desktop = Notepad pilot gate mạnh**: resolve window/doc exactly-1, gated write, receipt, epoch ownership, window-lock, D2 select-tab re-verify; allowlist CLI rộng (~30 lệnh) nhưng chỉ ~7 lệnh có caller; UI `/desktop` mock chưa fetch BE; chip `window_lease.py` ghi sai (file không tồn tại) (04).

## 7. Integrations: đọc/tìm/tạo/publish

| Platform | Đọc | Tìm | Tạo | Publish | Gate |
|---|---|---|---|---|---|
| Threads | post-dl + profile readback | profile match | post text+1 media | ✅ code-ready, gate-blocked | 500ch, media ≤100MB/300s |
| Facebook | reel-dl + candidate-diff | reels_tab diff | Reel (Next×2, Public) | ✅ code-ready | comment/draft CHƯA PORT |
| TikTok | tikwm dl + 5-kind discover | hashtag/sound/trending/related/replies | tạo + draft staging + engage 5 actions + caps | ✅ code-ready | Everyone + AI-label |
| Instagram | per-reel dl | snapshot scan | reel | ✅ code-ready | no draft/audience/edit |
| YouTube | videos.list + dl | channel list | **full CRUD API** | ✅ API (không DOM click) | quota + channel-match; token ngoài repo |
| Shopee | orders + shopee.vn research | product/search | validate/update_profile | ❌ **BLOCKED** (onboarding 1/5) | — |
| vLance/FreelancerVN/Upwork | recon read-only | freelance records | job_for normalize | ❌ **UNSUPPORTED** (thiếu Q-live) | contact-info reject |
| ChatGPT/Flow | transcript/readback | conversation/render list | CRUD conv / generate ≤600s | ✅ (browser adapters) | prompt caps |
| Search/web (AgentReach exa/jina), Reader, LLM/Vision, Captcha, BrowserUse | read-only/thin wrapper | — | — | ❌ (không publish) | key per-call, confirmed-only captcha |
| Webhook/MCP-server/plugin/OAuth-server | — | — | — | **KHÔNG TỒN TẠI** (07-§10) | automation ngoài qua REST hiện có |

## 8. Research → content → publish (chuỗi handoff thật)

`search (stub) / read / channel / video (ephemeral) → compare (code-computed) → findings 3-tier (FE) → to-project (202 → task) → studio render → publish dry-run → reconcile → history/day-plan`. Chuỗi đủ contract BE; đầu vào search còn stub, nút to-project ít surface (P15).

## 9. Lưu trữ & trace

SQLite (`tasks.db`, `threads-renders/publications.db`, library DB) + JSON (`day-plan`, `connections-accounts`, `platforms-registry`, audit JSONL) + RAM (`PermissionStore` — mất khi restart). Trace asset↔render↔post 2 chiều (`link_usage/link_publication`, `main.py:168-199`, `threads/flow.py:120-169`); media `analysis.json/VIDEO.md/breakdown.json` + `corrections.jsonl` (memory tối thiểu duy nhất). Không conversation store, KB, embedding, export manifest, FTS/tag-search library (10-D12–D15 ❌).

## 10. Kết hợp capability (ví dụ chạy được)

- VN message → route → Bridge read/navigate → eye evidence → finalize task (P2).
- Video URL → research analyze (frames) → compare → to-project → task → studio dub → publish dry-run → reconcile (P15).
- Day-plan ensure → publisher gate (`select_due_intents`) → submit/verify/unknown → touch verified/unknown (06-§9).
- Approval đúng task/scope/revision/fingerprint → WRITE 1 lần → receipt verify → group reconcile (11).

## 11. Cái gì chạy thật / gate-blocked / chưa xong / chưa khai thác (tóm tắt)

- **Chạy thật**: task engine, dispatcher VN, research ops (trừ search), media-intel analyze, studio pipeline (ffmpeg core), threads dry-run + reconcile + day-plan, connections, desktop pilot, approval/stop gates, task events/journal audit, FE BE-first panels.
- **Gate-blocked (code-ready)**: post/publish 1-click các platform, Threads submit path, generation/VLM auto-run (DENY), media attach chưa verify, WRITE khi thiếu resolver/approval.
- **Chưa xong**: workflow engine, search backend, **conversation ở canonical (P0/P1 chỉ có trên nhánh B3 slice05, chưa integrated)**, KB/memory, library router B0 + FTS/export, studio heavy-ops FE forms, media frames FE surface, multimodal wire production, webhook/notify/RBAC/persist-approval/tamper-evident audit, user login/multi-tenant.
- **Reconciliation (ghi thêm, không đổi kết luận B0):** Library M1 — B1 7 GET read-only (`87b9bc9`, `routers/library.py:53-110`), B2 15 ops = 8 GET + 7 mutation (`c535ea9`, `:97-228`); Conversation P0/P1 — B3 nhánh riêng 9 conv + 5 settings endpoints + llm/fake/real/budget (`ac59ea3`), CHƯA integrated canonical; Agent A1–A6 B0=B1=B2 (diff 0); D-01 to-project RUNTIME DEFECT REPORTED (chưa independently reproduce). Chi tiết: `MIRO-MASTER-CAPABILITY-INVENTORY.md`.
- **Chưa khai thác**: `agent/` package, AgentReach↔executor, Studio-ops↔ToolSpec, LLM/Vision↔loop, BrowserUse↔Gateway, multimodal↔video-check, desktop allowlist thừa, receipts/batches APIs FE chưa surface (chi tiết ở `08`).
