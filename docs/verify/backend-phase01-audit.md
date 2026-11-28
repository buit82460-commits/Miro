# BACKEND PHASE 01 — Audit Consolidation (commit 3cbb937, ngày 2026-11-28)

> Main Agent tổng hợp từ 6 subagent read-only (BE-A/B/C/D/E/R). Snapshot: `3cbb937` (đã push).
> Quy tắc đếm: Implemented = có execution path thật; Partially = bind mỏng/stub; chỉ đếm khi đủ source evidence.

## 1. Số liệu thực tế (đã đối chiếu chéo)

| Hạng mục | Số lượng | Căn cứ |
|---|---|---|
| Modules BE (`apps/backend/src/miro`) | 20 | adapters, agent, browser, connections, desktop, eye, integrations, library, media_intel, permissions, platforms, publishing, research, routers, scheduling, storage, studio, tasks, threads, workflows |
| Capabilities (BE-A inventory) | 45 | 36 Implemented · 3 Partially · 1 Placeholder (NullProvider search/read) · 1 Legacy (workflows/notepad_pilot, không router) · 1 Missing (workers/ không tồn tại) · 0 Broken |
| API endpoints BE đếm được | 88 (đếm trực tiếp tại HEAD) | health 1, tasks 14, renders 2, publisher 2, threads 5, platforms 6, studio 31, projects 5, desktop 3, schedule 3, research 6, connections 10, agent 0 |
| Có FE consumer | ~68/88 ≈ 77% | Orphan: desktop 3, mock-verify-tab, agent 0 EP; FE gọi BE không tồn tại: `GET /library`, `GET /history` |
| Contract coverage | 2/10 domain (20%) | Chỉ renders + publisher có `contracts/*.json`; ~60% endpoints trả `dict` thô, thiếu `response_model` |
| Runtime subsystems | 8 | TaskService, BrowserRuntime, Gateway, Session/Single-owner, Desktop, Agent (6 tool), Publishing, Scheduler |
| Providers | 8 (đếm lại, tách Account/actor ≠ YouTube) | ResearchProvider, media_intel, LLM, Vision, Reader, browser-use/automate+captcha+agent-reach, Account/actor, YouTube Data API |
| Data models/stores | 11 | tasks.db, threads-library.db, threads-renders.db+renders.db (SPLIT), threads-publications.db+publications.db (SPLIT), journals JSON, studio idempotency.json, pipeline cache, day-plan, connections, platforms, leases/epochs, mi-work ephemeral |
| Tests BE | ~449 passed / 2 skipped (docs Slice 04); replay phiên này 186 passed mẫu, full-suite timeout >300s | BE-E |
| Issues P0 / P1 / P2 | 5 / 8 / 3 (chốt; §4 liệt kê đủ 16 mục) | Tổng hợp §4 |

## 2. Ma trận Domain → Capability → Entry → Contract → Data → FE → Status

| Domain | Capability | Entry Point | Contract | Data | FE consumer | Impl | Verif |
|---|---|---|---|---|---|---|---|
| tasks | submit/run 5-step/stop 2-pha/restart | `POST /tasks`, `/tasks/{id}/{stop,wait-stop,restart,resume,approve,revoke}` | ❌ thiếu | tasks.db SSoT | ✅ RuntimeService/TasksService | Impl | Test |
| tasks-NL | run-message actor/search/video/auto-search | `POST /tasks/run-message` (body dict, không Pydantic ⚠️) | ❌ | TaskStore+events | ✅ sendChat/runMessage | Impl | Test |
| threads M2 | prepare/approve/publish/reconcile/history | 5 EP `routers/threads.py` | ❌ thiếu (quan trọng nhất) | threads-*.db + journals | ✅ flow.ts 5 hàm | Impl | Test |
| publishing | guard 2 lớp/claim atomic/group-reconcile | `POST /publications` | ⚠️ lệch (404 ma, thiếu remote_id, channel enum sai) | PublicationStore (SPLIT ⚠️) | ✅ createPublication | Impl | Test |
| renders | idempotent create | `POST /renders` | ✅ khớp | RenderStore (SPLIT ⚠️) | ✅ createRender | Impl | Test |
| studio | ~30 handlers pipeline | ~31 EP `routers/studio.py` | ❌ | idempotency.json + cache/ | ⚠️ service đủ, nhiều BFF route chưa xác minh | Impl | Test |
| platforms | registry 8 platform | 6 EP | ❌ | registry static + file store | ✅ (trừ PATCH capabilities thiếu BFF) | Impl | Source |
| schedule | day-plan/due/defer/auto-pause | 3 EP | ❌ | day-plan (ownership split) | ✅ flow.ts + ScheduleService | Impl | Test |
| connections | account lifecycle + verify kép | 10 EP | ❌ | connections store | ✅ ConnectionsService | Impl | Test |
| research | search/read/channel/video/compare | 6 EP (body chưa đọc sâu) | ❌ | NullProvider rỗng trung thực | ✅ `/api/research/*` | Impl (Null=Placeholder) | Source |
| desktop | gate+dispatch+act Notepad | 3 EP | ❌ | owners/*.json | ❌ ORPHAN | Impl | Test |
| agent | registry 6 tool + regex router | 0 EP (không decorator → dead?) | ❌ | RAM | ❌ | Partially | Source |
| browser | gateway READ/WRITE + bridge + leases | qua tasks/threads (không EP trực tiếp) | ❌ | lease.db | gián tiếp | Impl (WRITE disabled) | Test |
| media | media_intel sole adapter | qua research/studio | ❌ | mi-work ephemeral | gián tiếp | Impl | Test |

## 3. Findings đã xác nhận chéo (≥2 agents)

1. **Gateway WRITE production DISABLED** (BE-R + BE-D, re-verify: grep `write_task_context\s*=` toàn `src/` = 0 hit; `browser/runtime.py:195` khai báo `= None`, `gateway.py` chỉ `getattr(..., None)`): mọi `write_via_adapter` production → `AUTH_REQUIRED`. Fail-closed đúng nhưng mọi claim "Post production qua Gateway" là paper-only. → **P0**
2. **RenderStore/PublicationStore SPLIT** (BE-C TD-01 + BE-B): router singleton vs `main._init_threads_state` trên 2 files khác nhau → post truth phân kỳ. → **P0**
3. **Duplicate journal/guard publisher↔adapters/core** (BE-C TD-03 + BE-D + BE-R): ~150 dòng mỗi bên, đã drift (tag strict vs lax); `collect_post_records` định nghĩa tại `publishing/publisher.py:486` nhưng được `eye/__init__.py:315-316` import ngược + `browser/threads_page.py:33` và `adapters/live.py:413` gọi — luồng mắt nằm ngoài `miro/eye/`, vi phạm "mắt duy nhất". → **P0**
4. **BE không có authN/Z** (BE-B + BE-E S1): grep `Depends|APIKey|OAuth2|HTTPBearer|JWT` trong `routers/` = 0 hit (chỉ có api_key của provider ngoài LLM/vision, không phải auth inbound); an toàn hiện dựa vào localhost + approval nội bộ — chưa tài liệu nào khẳng định bind loopback. → **P0 vận hành**
5. **Hardcode `C:\Miro\var\tasks.db` + worktree clash** (BE-E S7 + Agent C map): tasks không có env override như threads; start BE thứ 2 clash DB. → **P0 vận hành**
6. **Threads eye ngoài `miro/eye/`** (BE-R + BE-D, đính chính B2/B3): `eye/` chỉ có `__init__.py` + `freelance.py` (không có file TikTok riêng — BE-A-040 ghi "TikTok collector" là sai vị trí; TikTok eye thực chất qua `live.py`/`threads_page.py` gọi ngược `collect_post_records` từ publisher). Vi phạm luật "mắt duy nhất"; `test_no_direct_browser` có thể bỏ sót. → **P1**
7. **Media gate mâu thuẫn docstring** (BE-R, đã đọc trực tiếp cả 2): docstring module `publisher.py:29-32` ghi OUT-OF-SCOPE "không bao giờ post khi có media", trong khi `_media_gate` (`:289-315`, M2 fix #3) cho pass khi file thật resolve được — docstring cũ chưa cập nhật theo code mới. → **P1** (cập nhật docstring, giữ hành vi gate)
8. **`C:\dubtool` sys.path injection** (BE-C TD-04 + BE-R): silent fallback, 2 behaviors tùy mount. → **P1**
9. **`_persist` nuốt OSError + SQLite không WAL** (BE-E S5/S6): mất dữ liệu âm thầm, race ghi chưa stress test. → **P1**
10. **Full suite >300s, không reproduce local** (BE-E): mọi claim "449 pass" là dẫn docs. → **P1**
11. **Agent router = regex 6 keyword** (BE-R + BE-C): không phải planner; research NullProvider mặc định rỗng. → P2 (gắn label đúng)
12. **Thiếu contract threads/tasks/studio** + 60% response `dict` thô + error envelope 3 dạng (C8). → P1

## 4. Risk Prioritization (consolidated)

**P0:** (1) Wire hoặc document chính thức WRITE-disabled (`write_task_context`). (2) Unify Render/PublicationStore init (1 nơi trong `main.py`, inject vào routers). (3) Dedupe journal core về `publishing/publisher.py`, adapters/core import lại. (4) Ghi rõ BE chỉ bind localhost + trust-boundary; mọi expose LAN/internet phải thêm authN trước. (5) Cô lập `tasks.db`/var theo env trước mọi start BE thứ 2.
**P1:** (6) Chuyển `collect_post_records` → `miro/eye/threads.py`. (7) Chốt semantics media (docstring vs `_media_gate`). (8) Vendor hoá hoặc xoá nhánh `C:\dubtool` import. (9) `_persist` log thay vì `pass` + test disk-full/corrupt-JSON. (10) SQLite WAL + busy-timeout + test song song. (11) Tách CI theo nhóm, baseline <5 phút. (12) Sinh `contracts/threads.json`, `tasks.json`, `studio.json` tối thiểu +统一 error envelope. (13) Persist PermissionStore hoặc document volatility + boot warning.
**P2:** (14) Gắn label `keyword-prototype` cho agent router, `NullProvider default` cho research. (15) Split `media_intel/__init__.py` (1200 dòng) + tách `tasks/routing.py` khỏi god-service. (16) `asyncio.sleep` khi async hoá, test ép TimeoutExpired, fuzz validation, `/ready` + metrics.

## 5. FE–BE Handoff (cho phiên Frontend đối chiếu)

- Đối chiếu bằng **method/path + domain + feature name**, không ép FE-ID ↔ BE-A-ID.
- BE có nhưng FE chưa khai thác: desktop 3 EP (Notepad pilot), `PATCH platforms capabilities`, nhiều studio EP (resolve/platform/cancel/submit/handoff/timeline/canvas/beat/separate/track/ladder/livePreview — service đủ, BFF route chưa xác minh), research `compare/to-project` sâu, day-plan `reconcile_queue`.
- FE gọi nhưng BE không có: `GET /library`, `GET /history` (→ 404 chắc chắn).
- **R3 đã đóng (đọc trực tiếp):** `/api/test-reset` là fixture-only, tự disable 403 khi có `NEXT_PUBLIC_API_BASE` thật (`test-reset/route.ts:9-16`) — không phải blindspot, không cần BE tương ứng. `/api/publish/receipts` đọc qua `GET /threads/history` (`receipts/route.ts:2`), tức đích BE của "history" chính là `routers/threads.py:195` — không còn EP chưa rõ.
- Mismatch đã đăng ký: C1–C13 (BE-B §5) — ưu tiên C1 (404 ma), C2 (remote_id), C3 (channel enum), C7 (run-message dict), C8 (error envelope kép), C9 (base-url không nhất quán), C10 (events không paginate).
- Backend KHÔNG mặc định capability nào cần màn hình riêng: gateway/lease/journal/scheduler là infrastructure nội bộ; user-facing là tasks-NL, threads 5 EP, studio pipeline, connections verify, platforms registry, research.

## 6. Independent Review (BE-R, tóm tắt)

Confirmed 6/6 (gateway fail-closed, publisher guard, media single-adapter, connections không secret, dispatch epoch, research honest-empty). Disputed 6 điểm paper-only — 3 điểm nặng (WRITE disabled, eye Threads sai chỗ, media mâu thuẫn) đã nâng thành P0/P1 ở §4. Không phát hiện overengineering trong đề xuất (đều là unify/dedupe/document, không new infra).

## 7. Deliverables mapping (§16 spec)

1 Audit Summary: file này §1-§6 · 2 Capability Inventory: BE-A §1 · 3 Business Logic: BE-A §2 · 4 API Inventory: BE-B §1 · 5 Contract Registry: BE-B §2 · 6 FE Consumer Mapping: BE-B §3 · 7 Architecture: BE-C §1-2 · 8 Module Deps: BE-C §2 + BE-A §3 · 9 Data Ownership: BE-C §3-4 · 10 Runtime: BE-D §1,4 · 11 Providers: BE-D §2 · 12 Integrations: BE-D §3 · 13 Status Registry: BE-E BE-E1..E18 + BE-A §2 errors · 14 Functional Baseline: BE-E table · 15 Security&Reliability: BE-E register · 16 Tech Debt: BE-C TD-01..13 · 17 Reuse: BE-D §6 + BE-C keep-list · 18 Standardization: §4 P0/P1/P2 · 19 Handoff: §5 + BE-B §5 · 20 Independent Review: BE-R + §6 · 21 Git&File Change: commit 3cbb937 pushed, file này commit tiếp (không push).
