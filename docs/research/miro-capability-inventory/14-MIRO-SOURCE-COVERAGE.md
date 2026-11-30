# 14 — MIRO Source Coverage (trung thực)

## Vùng đã đọc trực tiếp (đủ evidence dòng)

- B0 baseline `85bc4267` (12 routers, không library): 01–12 như liệt kê cũ (giữ nguyên).
- Reconciliation cross-baseline (phiên này, đọc trực tiếp): B1 `87b9bc9` (`main.py:172-184` 13 routers, `routers/library.py` 112 dòng / 7 GET, `agent/*` diff 0 vs B0, `docs/verify/be-e-antigravity-runtime.md:49,69`); B2 `c535ea9` (`main.py:151-163` 13 routers, `routers/library.py` 233 dòng / 15 ops); B3 `ac59ea3` (`conversations/router.py:13-14,29-167,178-213`, `llm/{types,fake,real,budget}.py`, `main.py:92-101,109-120` không library router; lịch sử `10d0e84 → 765ee5c → ac59ea3`).

- 01: main/app/config/models/http_errors, storage/db+registry, tasks/*, permissions/store, agent/*, connections/*, scheduling/*, research service/router, health/schedule routers, desktop/gate, notepad_pilot (~28 files).
- 02: agent/*, integrations (base/llm/vision/reader/agent_reach/browser_use), tasks/*, studio/handlers, research/*, tests agent/multimodal/integrations, FE AI surfaces.
- 03: `browser/` 9/9 files, `eye/__init__` + threads, `adapters/live` + interaction_fix, browser_use, threads/worker, multimodal, FE browser/tasks-live.
- 04: `desktop/` 6 files, desktop router, eye desktop collectors, notepad_pilot, FE desktop, `windows/miro.py`, `repos/agent-desktop/AGENTS.md`; pytest 15 passed (có chạy).
- 05: `miro/workflows/`, FE WorkflowsPage + routes, `repos/workflow/`, scheduling + schedule router + threads router.
- 06: tasks/*, storage/db, scheduling/*, permissions/store, publisher run_batch gate, main wiring, FE tasks-live/schedules/hooks.
- 07: 15 adapters, registry+store, publisher 882 dòng, connections 5 files, integrations 7 files, routers, PLATFORM_RUNBOOK, lock file, FE integrations.
- 08: `research/` BE+FE+BFF; `repos/trend-opportunity-radar`, `repos/rea` (tham khảo).
- 09: media_intel ~1200 dòng, studio/*, publishing/scheduling/library/*, routers studio/publisher/renders/schedule/threads, media_provider, FE media/studio/publish.
- 10: storage/*, library/*, models, projects router, research/*, media_intel đầu, studio store/pipeline (đoạn), FE library page, capability-map.
- 11: permissions, gateway 657 dòng, lease, publisher, tasks/*, threads/flow, eye 646 dòng, desktop/gate, media_intel, main, docs/security, FE approvals/activity/tasks.
- 12: navigation, AppShell, be-proxy/services, threads/flow, page-action-matrix, hầu hết FE pages (đầu + BE đoạn), hooks, BFF routes.

## Mới khảo sát (chưa đọc sâu)

`tasks/service.py:1076+`, `multimodal.py:151+`, studio pipeline full, `desktop/{act,backend,dispatch,watcher}` (ngoài 04), workers/services, `adapters/{tiktok,facebook,…}` chi tiết, `eye/freelance.py`, tests browser chi tiết, FE detail routes (lướt).

## Chưa nghiên cứu (trung thực)

Test execution toàn repo (trừ desktop M3), runtime boot/BE live, Chrome/Bridge/LLM live, cloud/infra descriptors (không phát hiện), multi-tenant (không tồn tại), backup/DR, metrics/tracing, responsive/a11y/i18n sâu, capability-map zero-hit grep toàn `apps/`, `mock/verify-tab` + `worker-stopped` liveness, YT-token độc lập, TikTok discover nội bộ vs JARVIS.
