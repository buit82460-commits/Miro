# 05 — MIRO AI Tools and Capabilities

- Baseline `ui/port-prototype-v2` @ `85bc4267`. Nguồn chính: báo cáo 02 (đọc `agent/*`, `integrations/*`, `tasks/service`, FE AI surfaces).

## 1. Kết luận headline

Miro là **pipeline + deterministic dispatcher + revision gate, không phải agent tự chủ**. Có 2 "bộ não" song song nhưng chỉ 1 đấu production: (a) `miro/agent/` gọn-có-test nhưng **mồ côi**; (b) `TaskService.route_message/run_task_message` là **orchestrator thật nhưng là router cứng + pipeline cố định**, không phải LLM planner. **Không có LLM trong vòng điều phối** (`LlmProvider`/`VisionProvider` tồn tại nhưng không caller production nào truyền prompt user vào).

## 2. Deterministic dispatcher (cái chạy thật)

- `TaskService.route_message` (`tasks/service.py:307-372`): keyword VI → `browser_actor_check / browser_search / browser_video / unsupported`. `POST /tasks/run-message` (`tasks/router.py:161-309`) là entry production.
- Executors fail-closed: `run_browser_actor_check/search/video_check` qua `gateway.read_*_via_bridge` + lease check; `run_research_video_check` (`service.py:690-757`) qua `MediaIntelProvider` trong thread; autonomous O→D→A→V (`service.py:771-998`, BUG-11 guard loại tab Miro UI).
- "Decide" = rule chọn tab (TikTok trước, tránh tab Miro UI), không phải model decision.

## 3. Agent mồ côi (IMPLEMENTED + TESTED mock, NOT INTEGRATED/EXPOSED)

- `agent/registry.py:46-97` (6 ToolSpec) → `agent/router.py:32-70` (regex `_RULES`) → `agent/planner.py:35-73` (template 1–2 step) → `agent/executor.py:49-103` (approval-gated trên EditorMock).
- Grep final xác minh: `CapabilityRouter|default_registry` chỉ trúng trong `agent/*` (không caller production); 12 routers `main.py:150-161` không có agent router.
- AI thấy 6 tool nhưng runtime chỉ dùng được 2 editor mock + 4 stub honest-empty (`web.search/read` → `{"items":[],"note":"no provider configured"}` trong khi `AgentReachAdapter` thật tồn tại — gap G2).

## 4. `use_ai` là cờ chết (xác minh final)

- `tasks/models.py:62` `use_ai: bool = False` — không đọc ở đâu trong `service.py`.
- `studio/handlers.py:335` `if use_ai: raise PipelineError("LLM chua cau hinh…")` — chủ động ném lỗi.
- FE `MODEL_OPTIONS` (`AiWorkspacePage.tsx:63-68`) là 4 nhãn tĩnh; `resolveAutoStrategyId` chỉ là heuristic availability.

## 5. Cái backend có nhưng agent không thấy (gap)

Studio ~25 ops, AgentReach search/read, ReaderRouter, BrowserUseAdapter, ResearchProvider 6 hàm, LLM/Vision, Gateway navigate/lease, connections/scheduling/publishing — không ToolSpec nào wrap (02-G1–G8). Multimodal (`research/multimodal.py`) có test mock M1–M13 nhưng chưa wire production.

## 6. Không tồn tại (B0)

Conversation/memory/session store, embedding/vector, model selection/routing/fallback, subagent/multi-agent/delegation, planning graph/DAG runtime (chi tiết 02-§9–§10, ma trận 02-§5).

## 7. Đối chiếu A1–A6 với implementation mới nhất (reconciliation: B0 = B1 = B2)

Xác minh phiên này (`difflib` B0↔B1, 2026-11-30): `agent/registry.py` (97 dòng), `executor.py` (103), `planner.py` (72), `router.py` (70) — **diff 0 dòng** (SHA256 khác chỉ do line-ending). Bảng 4 trạng thái:

| Tool | Implemented | Callable | Integrated | Autonomously selected |
|---|---|---|---|---|
| A1 `editor.set_voice` (`registry.py:49-56`, mutating) | ✅ | ✅ (`executor.py:91` EditorMock/Remote) | ❌ mồ côi | ❌ template planner |
| A2 `editor.cut` (`:57-64`, mutating) | ✅ | ✅ | ❌ | ❌ |
| A3 `editor.preview` (`:65-72`) | ✅ | ✅ (`_run_readonly :77-89`) | ❌ | ❌ |
| A4 `web.search` (`:73-80`) | ✅ | ⚠️ stub `{"items":[],"note":"no provider configured"}` (AgentReach thật tồn tại — G2) | ❌ | ❌ |
| A5 `web.read` (`:81-88`) | ✅ | ⚠️ stub như A4 | ❌ | ❌ |
| A6 `report.synthesize` (`:89-96`) | ✅ | ✅ (không LLM) | ❌ | ❌ |

Kết luận headline giữ nguyên: production = deterministic dispatcher, không LLM trong vòng điều phối.
