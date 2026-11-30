# 02 — AI Agent, Intelligence & Orchestration

- Branch: `ui/port-prototype-v2`, HEAD: `85bc426780c66887c518fdb241b19b0545dd73a4`
- Phạm vi: AI assistant, agent architecture, model providers, model selection/routing, tool calling, capability discovery, tool selection, planning, reasoning orchestration, task decomposition, multi-agent, subagent delegation, context/memory/conversation management, knowledge retrieval, lifecycle, execution control, retry/fallback/recovery.
- Nguyên tắc: chỉ đọc source trực tiếp; không sửa code sản phẩm. Mọi tuyên bố có Source Evidence (path + symbol + lines).

---

## 1. Executive Summary

- Miro **có 2 "bộ não" song song nhưng chỉ 1 bộ được đấu vào production**:
  - `apps/backend/src/miro/agent/` (CapabilityRouter + Planner + ToolRegistry + AgentExecutor) — gọn, có test (`tests/test_agent.py`), nhưng **không được import/wire ở bất kỳ router/service production nào** (grep toàn backend: chỉ `tests/` + `test_slice02_negative.py` chạm tới). Đây là **code chết/kịch bản mẫu**, không phải agent đang chạy.
  - `TaskService.route_message / run_task_message / run_browser_*` (`apps/backend/src/miro/tasks/service.py:276-998`) + `POST /tasks/run-message` (`apps/backend/src/miro/tasks/router.py:161-309`) — đây mới là **orchestrator thật**: keyword-router tiếng Việt → job browser (actor_check / search / video) → Gateway → Bridge → eye → Evidence. Nhưng nó là **router cứng + pipeline cố định**, không phải LLM planner.
- **Không có LLM trong vòng lặp điều phối.** `LlmProvider` (`integrations/llm_provider.py`) và `VisionProvider` (`integrations/vision_provider.py`) tồn tại như wrapper OpenAI-compatible, nhưng **không call-site production nào truyền prompt của user vào chúng** trong luồng agent/task/workspace. `StudioHandlers.editor_plan(..., use_ai=True)` chủ động **ném lỗi** `PipelineError("LLM chua cau hinh trong C...")` (`studio/handlers.py:335-337`). `TaskSubmitRequest.use_ai: bool = False` (`tasks/models.py:62`) không được đọc ở bất kỳ đâu trong `service.py`.
- Kết luận cho 4 câu hỏi đặc biệt (chi tiết ở §13):
  1. AI "nhìn thấy" 6 tool trong `default_registry` + toàn bộ API browser/research/studio qua code, nhưng **runtime chỉ dùng được 2 tool editor mock + 4 stub honest-empty**.
  2. AI chủ động dùng được: **gần như không** — router là regex cứng, planner là template cứng 1–2 step, không có LLM call, không model selection, không subagent.
  3. Backend có rất nhiều capability (search/read thật qua AgentReach, download/transcribe/translate/TTS/mix/render qua StudioHandlers, browser read/navigate qua Gateway, research/video qua MediaIntelProvider) nhưng **không expose cho agent package** — agent chỉ thấy EditorRemote mock.
  4. Miro là **pipeline + router cứng + approval/revision gate**, **không phải agent tự chủ**. "AI Workspace" frontend là **demo local** (state `useState`, task giả lập trong `kans377-scenario.ts`), strategy selector là heuristic FE, không phải Backend Strategy Engine.

---

## 2. Scope & Method

- Đọc trực tiếp: `agent/__init__.py`, `agent/router.py`, `agent/registry.py`, `agent/planner.py`, `agent/executor.py`; `integrations/{base,llm_provider,vision_provider,reader,agent_reach,browser_use}.py` + `integrations/__init__.py`; `tasks/{models,router,service}.py`; `main.py`, `app.py`; `studio/handlers.py` (editor_plan `use_ai`); `research/{service,providers,multimodal,router,media_provider}.py`; `tests/test_agent.py`, `tests/test_multimodal_agent.py`, `tests/test_integrations.py`; FE `features/ai-workspace/AiWorkspacePage.tsx`, `components/miro-layout/ContextualAiAssistantDrawer.tsx`, `features/system/CapabilitiesPage.tsx`, `lib/scenario/kans377-scenario.ts` (strategies, triggerQuickPromptTask), `app/workspace/page.tsx`.
- Grep toàn backend cho `use_ai|LlmProvider|VisionProvider|AgentExecutor|CapabilityRouter|default_registry|research_provider` và `memory|context|conversation|subagent|delegate|multi-agent|handoff`; glob `tests/*.py`, `research/*.py`, `ai-workspace/*`.
- Không chạy server, không sửa code. Trạng thái phân loại: IMPLEMENTED (code có) / EXPOSED (router/API phơi ra) / INTEGRATED (đấu nối production) / TESTED (có test) / RUNTIME VERIFIED (không — subagent không chạy runtime) / E2E VERIFIED (không).

---

## 3. Architecture Overview

```
User message (FE AiWorkspace / AssistantDrawer — LOCAL demo state)
  │  triggerQuickPromptTask() — chỉ setState FE, KHÔNG gọi BE
  │  (kans377-scenario.ts:3003-3099)
  ▼
BE production entry thật: POST /tasks/run-message {message, tab_id, ...}
  │  (tasks/router.py:161-309)
  ▼
TaskService.route_message() — keyword match cứng (service.py:307-372)
  ├─ browser_actor_check → run_browser_actor_check → gateway.read_actor_via_bridge
  ├─ browser_search     → run_browser_search_check / run_browser_autonomous_search
  │                        (Observe /tabs → Decide → Act navigate_via_bridge → Verify)
  └─ browser_video      → run_browser_video_check / run_research_video_check
                           (MediaIntelProvider.analyze_video trong thread)
  ▼  finalize: COMPLETED / NEEDS_ATTENTION + event log (task_routed/...)
```

Song song nhưng **rời rạc**: `miro/agent/` (router regex VI → 6 tool → planner template → executor approval-gated) **không nối vào sơ đồ trên**; `research/multimodal.py::run_multimodal_task` nối eye + media trong 1 lượt (có test mock, chưa wiring production vào tasks/service); `LlmProvider/VisionProvider` đứng riêng, không caller.

Sơ đồ lớp AI:

| Lớp | Module | Vai trò thực |
|---|---|---|
| Router (thật) | `tasks/service.py::route_message` | keyword VI → 3 job browser; không LLM |
| Router (mẫu) | `agent/router.py::CapabilityRouter` | regex VI → 6 capability; không wire production |
| Planner (mẫu) | `agent/planner.py::Planner` | template 2-step voice_change / 1-step generic; không LLM |
| Executor (mẫu) | `agent/executor.py::AgentExecutor` | approval + revision gate trên EditorRemote mock |
| Executor (thật) | `TaskService.run/_step/run_browser_*` | write-ahead steps, retry TRANSIENT, stop 2-phase, lease/evidence checks |
| Tool impl thật | `studio/handlers.py`, `research/*`, `browser/gateway.py`, `integrations/agent_reach.py` | pipeline ffmpeg/media, Gateway+eye, web search/read |
| Model I/O | `integrations/llm_provider.py`, `vision_provider.py` | wrapper OpenAI-compatible, per-call key, **không caller trong agent loop** |
| FE "AI" | `AiWorkspacePage`, `ContextualAiAssistantDrawer`, `kans377-scenario.ts` | demo local: strategy heuristic + task giả, MODEL_OPTIONS là nhãn tĩnh |

---

## 4. Capability Inventory

| # | Capability | Status | Source Evidence | Exposure (AI thấy?) | Active use (AI dùng?) | Ghi chú |
|---|---|---|---|---|---|---|
| A1 | Keyword capability routing (VI) — agent mẫu | IMPLEMENTED, TESTED, **NOT INTEGRATED** | `agent/router.py:32-70` (`_RULES`, `CapabilityRouter.route`); `tests/test_agent.py:17-21` | Có — 6 capability (`voice_change`, `timeline_cut`, `timeline_preview`, `search`, `read`, `synthesize`) qua `default_registry` | Không — không import ở `main.py`/`tasks/*`/`routers/*` | Regex `_ascii` lowercase; `unsupported → tool=none`; tool chọn = sort tên đầu tiên |
| A2 | Tool registry + schema (inputs/outputs/mutating/scope) | IMPLEMENTED, TESTED | `agent/registry.py:12-97` (`ToolSpec`, `ToolRegistry`, `default_registry` 6 tool) | Có — 6 ToolSpec | Một phần — chỉ `test_agent.py` + `test_slice02_negative.py:214-215` dùng | `mutating=True` chỉ ở `editor.set_voice`, `editor.cut`; `scope="edit"` mặc định |
| A3 | Planning (template, synthesize-cuối, ≤10 step) | IMPLEMENTED, TESTED | `agent/planner.py:35-73` (`Plan._check`, `plan_voice_change`, `plan_for_route`) | Có — `Plan`/`PlanStep` Pydantic | Không production | `plan_for_route` chỉ đặc biệt `editor.set_voice`, còn lại 1 step generic |
| A4 | Execution control (approval + revision gate, receipt) | IMPLEMENTED, TESTED | `agent/executor.py:57-103` (`run`, `_run_readonly`, `_run_mutating`, `receipts`) | Có | Không production | Read-only auto; mutating `permissions.check` trước remote; `STALE_REVISION` từ mock |
| A5 | Task message routing production (actor/search/video) | IMPLEMENTED, EXPOSED, INTEGRATED, TESTED | `tasks/service.py:276-372` (patterns + `route_message`); `tasks/router.py:161-309` (`POST /tasks/run-message`) | Có — 3 `job_type` + `NO_ROUTE_MATCH`/`TAB_UNKNOWN` fallback tạo task NEEDS_ATTENTION | **Có — đây là orchestrator thật** | Không LLM, không Planner; limit search trích số (≤12), keyword từ quote/regex |
| A6 | Autonomous Observe→Decide→Act→Verify (browser search) | IMPLEMENTED, INTEGRATED, TESTED (mock/negative) | `tasks/service.py:771-998` (`run_browser_autonomous_search`); tests `test_slice02b_navigate.py`, `test_slice02_production_caller.py` | Có (qua job `browser_search` tab_id≤0) | Có (khi Bridge có tab managed, không phải Miro UI) | BUG-11 guard: không cướp tab localhost; `ALREADY_AT_DESTINATION` skip navigate; retry collect 3 lần |
| A7 | Video research không-tab (URL trực tiếp) | IMPLEMENTED, INTEGRATED | `tasks/service.py:690-757` (`run_research_video_check`); `tasks/router.py:229-252` | Có (qua `browser_video` + `tiktok_video_url`) | Có điều kiện (`research_provider` = `MediaIntelProvider` nếu import được, else `NullProvider`) | Chạy blocking IO trong thread; `metadata_only` khi lỗi, không bịa frames |
| A8 | LLM text completion (OpenAI-compatible) | IMPLEMENTED, TESTED, **NOT INTEGRATED vào agent** | `integrations/llm_provider.py:21-86` (`LlmRequest`, `LlmProvider.complete`); `tests/test_integrations.py:66-99` | Không qua agent loop — wrapper độc lập | Không — grep không thấy caller production nào | Key per-call, không lưu/log; lỗi `LLM_AUTH_MISSING/RATE_LIMITED/HTTP_ERROR/BAD_RESPONSE/EMPTY_OUTPUT`; model = string do caller truyền, **không model selection/routing/fallback** |
| A9 | Vision frame describe + bẫy image-strip | IMPLEMENTED, TESTED, **NOT INTEGRATED vào agent** | `integrations/vision_provider.py:22-95` (`VisionRequest`, `describe_frame`); `tests/test_integrations.py:101-125` | Không qua agent loop | Không | `prompt_tokens<200 → VISION_IMAGE_DROPPED`; `finish_reason=length → TRUNCATED` |
| A10 | Web search/read thật (AgentReach: exa/jina, subprocess cô lập) | IMPLEMENTED, TESTED (mock cli_runner) | `integrations/agent_reach.py:110-183` (`AgentReachAdapter.search/read`, `build_isolated_env`, `parse_envelope`) | Có ở tầng integration; **agent/executor KHÔNG gọi** (executor trả honest-empty) | Có — qua research/media path, không qua agent tool | Ghim backend (search=exa, read=jina), lệch backend = lỗi; scrub secret env; stop/timeout cứng |
| A11 | Reader 2 đường REA vs local + audit | IMPLEMENTED, TESTED | `integrations/reader.py:53-154` (`ReaReader`, `LocalReader`, `ReaderRouter`, `READS_LOG`) | Có ở tầng integration | Có (qua research/reader call-site) | Policy: chặn IP private/secret URL/file ngoài allowlist; `via` ghi rõ mỗi lần đọc |
| A12 | Studio pipeline thật (download→render, revoice, overlay, ladder, stems, tracking, beat) | IMPLEMENTED, EXPOSED (`routers/studio.py`), INTEGRATED, TESTED | `studio/handlers.py:44-1027` (`StudioHandlers.*`); `tests/test_studio_*.py` | Có ở tầng Studio API; **không có tool nào trong `default_registry` trỏ tới** | Có — user/API gọi trực tiếp, không qua AI planner | `use_ai=True → PipelineError` (`handlers.py:335-337`); idempotent fingerprint + slot + contamination lock |
| A13 | Research orchestration (search/read/channel/video/compare/to_project) | IMPLEMENTED, EXPOSED (`research/router.py`), INTEGRATED, TESTED | `research/service.py:26-109` (+`models.py`, `providers.py:11-26` Protocol); `main.py:143-148` (`NullProvider` → `MediaIntelProvider`) | Có qua research router + `run_research_video_check` | Có (provider thật khi import được) | `EvidenceLevel metadata_only vs frames_analyzed`; `compare` code-computed 0 LLM |
| A14 | Multimodal eye+media 1 lượt (spoof-check, provenance tách) | IMPLEMENTED, TESTED (mock E2E M1–M13), **NOT WIRED vào tasks production** | `research/multimodal.py:30-150+` (`verify_media_url_against_eye`, `build_agent_text`, `run_multimodal_task`); `tests/test_multimodal_agent.py:1-315` | Có ở tầng research | Không production — test dùng `FakePage/FakeBrowser` + fixture local | `media-analysis` **không bao giờ là Evidence ghi** (`gateway.check_evidence` từ chối; M9); agent_text có disclaimer |
| A15 | Conversation/memory/context/subagent/multi-agent | **NOT IMPLEMENTED** | `tasks/models.py:56-76` (`TaskSubmitRequest` chỉ có `message/videos/use_ai/handoff`, không history); `kans377-scenario.ts:3003-3099` (`triggerQuickPromptTask` tạo task local) | FE hiển thị timeline hội thoại local | Không — không store, không retrieval, không delegation | Không vector store, không session memory BE, không worker/subagent spawn, không handoff agent→agent (chỉ `handoff` file/manifest studio) |
| A16 | Model selection / routing / fallback / retry LLM | **NOT IMPLEMENTED** | `integrations/__init__.py:1-53` (docstring liệt kê wrapper, không có selector); FE `AiWorkspacePage.tsx:63-68` (`MODEL_OPTIONS` tĩnh) | FE hiện 4 nhãn model tĩnh | Không — `LlmProvider(model=...)` đơn, lỗi ném `IntegrationError`, không fallback | `resolveAutoStrategyId` FE chỉ là heuristic availability (BE online + tab LIVE), không phải model router |
| A17 | Retry/fallback/recovery + lifecycle task (thật) | IMPLEMENTED, EXPOSED, INTEGRATED, TESTED | `tasks/service.py:30-40,69-107,205-224,1000-1075+` (`TRANSIENT_CODES`, `SAFE_RETRY_STEPS`, `MAX_ATTEMPTS=3`, `FakeRemote`, stop 2-phase, restart `_recoverable`) | Có (platform-level, không phải LLM-level) | Có | Mutation không replay; `REMOTE_RESULT_UNKNOWN → BLOCKED`; recover auto chỉ job sạch + budget + chủ chết + có snapshot |
| A18 | Approval/permission + revision gate (thật) | IMPLEMENTED, EXPOSED, INTEGRATED, TESTED | `tasks/service.py:194-199,459-542` + `agent/executor.py:57-75`; `tasks/router.py:312-331` (`approve/revoke`); `tests/test_agent.py:40-55` | Có | Có | Agent mẫu: `APPROVAL_REQUIRED` khi chưa grant; TaskService: `check(scope=edit, revision)` trước `apply` |
| A19 | FE AI surfaces (AssistantDrawer, AI Workspace, CapabilitiesPage) | IMPLEMENTED (FE), **NOT CONNECTED tới BE AI** | `ContextualAiAssistantDrawer.tsx:43-50` (`handleSend → triggerQuickPromptTask + navigate /workspace`); `AiWorkspacePage.tsx:141-150` (strategy auto heuristic + `useWorkspaceRuntime` read-only); `CapabilitiesPage.tsx` (đọc scenario constants) | Hiển thị capability/strategy/composite C01–C13 | Giả lập — task/progress/evidence đều là seed local | `executionStrategies` 5 mục ghi rõ "demo local / chờ Backend Strategy Engine"; runtime hook chỉ GET `/health`, `/tasks/runtime/status`, `/platforms` |

---

## 5. AI-Visible vs AI-Usable Matrix (trả lời câu 1+2)

| Nhóm | AI nhìn thấy (schema/API/docs) | AI chủ động dùng được runtime | Khoảng trống |
|---|---|---|---|
| 6 tool `default_registry` | `editor.set_voice/cut/preview`, `web.search/read`, `report.synthesize` (`registry.py:46-97`) | `editor.preview/set_voice/cut` trên **mock** (`executor.py:77-103`); `web.*` trả `{"items":[],"note":"no provider configured"}`; synthesize nối chuỗi | Web tool là stub dù AgentReach thật tồn tại |
| Browser jobs production | 3 job + patterns (`service.py:276-306`) | Có — nhưng do **TaskService code gọi**, không phải AI quyết định | AI không chọn job; regex quyết định |
| Studio 20+ ops | Toàn bộ `StudioHandlers` methods | Không qua agent — user gọi API trực tiếp | Chưa có tool-spec nào wrap studio ops |
| Research 6 hàm | `search/read_url/analyze_channel/analyze_video/compare/to_project` | Có qua research router / video-check; không qua agent planner | `to_project` handoff URL→task chưa nối vào agent loop |
| LLM/Vision | Class + request schema | Không caller | Cần 1 `llm.*` tool + wiring approval + key management |
| Memory/delegation | Không tồn tại | Không | Thiết kế mới hoàn toàn nếu cần |

---

## 6. Tool Schemas → Registration → Agent Exposure (truy vết đầy đủ)

1. **Schema**: `ToolSpec(name, capability, description, inputs, outputs, mutating, scope)` — `agent/registry.py:12-20`. Ví dụ `editor.set_voice: inputs=(video_id, segment_ids, voice_id, expected_revision), outputs=(revision, segments_updated), mutating=True` (`registry.py:49-56`).
2. **Registration**: `default_registry()` đăng ký cứng 6 tool (`registry.py:46-97`); `register()` ném nếu trùng (`registry.py:27-31`); `by_capability()` + `names()` để router/executor tra (`registry.py:39-43`).
3. **Router exposure**: `CapabilityRouter.route(message)` — `_ascii` + regex `_RULES` (`router.py:32-52`); `unsupported → RouteDecision(tool=none)`; có tool → sort tên (`router.py:60-70`).
4. **Planner exposure**: `plan_voice_change` (preview read-only + set_voice mutating) và `plan_for_route` generic (`planner.py:38-73`); validator `report.synthesize` cuối (`planner.py:26-32`).
5. **Executor binding**: `run(task_id, item, plan)` — `registry.get` từng step; read-only `_run_readonly`, mutating `permissions.check` + `_run_mutating` trên `EditorRemote` mock (`executor.py:57-103`). Receipts `[{tool, approval: auto|granted, revision}]`.
6. **Đứt gãy**: không `import miro.agent` nào ngoài `tests/` (grep §4); `main.py:150-161` đăng ký 10 router nhưng không có agent router; `POST /tasks` (submit render pipeline) và `POST /tasks/run-message` (browser jobs) đều không chạm `agent/`.

---

## 7. Model Providers, Selection & Routing

- **Providers có**: `LlmProvider` (text chat, `llm_provider.py:28-86`) + `VisionProvider` (1 frame base64, `vision_provider.py:28-95`) + `AgentReachAdapter` (web search/read, `agent_reach.py:110-183`) + `ReaderRouter` (REA vs local, `reader.py:138-154`) + `ResearchProvider` Protocol + `NullProvider`/`MediaIntelProvider`.
- **Không có**: model catalog, model picker BE, policy routing (cost/quality/latency), fallback chain, retry LLM, token budget, temperature/model override theo task (dù `LlmRequest.model` cho phép override string, không ai dùng).
- **`use_ai` là cờ chết**: `TaskSubmitRequest.use_ai=False` (`tasks/models.py:62`) không đọc trong `service.py`; `editor_plan(use_ai=True)` ném lỗi thay vì gọi LLM (`studio/handlers.py:335-337`); test render gọi `use_ai=False` "local fallback, no LLM key needed" (`tests/test_studio_idempotency.py:91`).
- **FE `MODEL_OPTIONS`** (`AiWorkspacePage.tsx:63-68`) là 4 chuỗi tĩnh, không fetch BE, không gắn vào request nào.

---

## 8. Planning, Reasoning, Decomposition

- Agent mẫu: decomposition = template cứng (voice_change 2 step; còn lại 1 step). Không reasoning trace, không ReAct loop, không reflection, không subgoal động.
- Production: decomposition = `TaskService.STEPS = (import, track, assemble, apply, render)` cho render pipeline + chuỗi Observe→Decide→Act→Verify cho browser search. "Decide" là chọn tab theo rule (TikTok trước, tránh tab Miro UI), không phải LLM decision.
- Tổng hợp (`report.synthesize` / `summarize_for_agent` / `build_agent_text`) là nối chuỗi/format kết quả, không phải reasoning.
- Không planning graph/DAG thực thi ở BE (workflow DAG `wf-kans-daily-radar` chỉ tồn tại trong seed FE).

---

## 9. Multi-Agent, Subagents, Delegation

- **Không tồn tại**: grep `subagent|delegate|multi.?agent` trong `src/miro` chỉ trúng `adapters/chatgpt.py` (CRUD conversation ChatGPT ngoài) và comment `handoff` file studio — không có spawn/delegate/communicate giữa agent.
- Tương tự "agent team" duy nhất là `test_multimodal_agent.py` chạy eye + media **tuần tự trong 1 hàm**, không phải 2 agent.
- FE có `actorAccount`, `workerLease`, `strategy` nhưng là field seed local (`kans377-scenario.ts:3006-3050`).

---

## 10. Context, Memory, Conversation, Knowledge Retrieval

- BE không lưu hội thoại: `TaskRecord` (`tasks/models.py:125-141`) có `request.message`, `items`, `checkpoints`, `events`, `evidence`, `error` — không `history[]`, không embedding, không session.
- FE hội thoại (`conversations`, `timeline` trong `kans377-scenario.ts`) là `useState` local; gửi prompt chỉ append timeline + tạo task giả, không POST BE.
- Knowledge retrieval thật duy nhất: research search/read + media analysis + `READS_LOG` audit (`integrations/base.py:85-98`) — nhưng phục vụ task browser/research, không phục vụ memory agent.
- `correction memory` duy nhất trong repo là `media_intel` C6 lưu jsonl (`media_intel/__init__.py:965`) — thuộc media-intel, không nối agent.

---

## 11. Lifecycle & Execution Control

| Cơ chế | Agent mẫu | Production TaskService |
|---|---|---|
| Idempotency | Không (chỉ revision check mock) | `request_id` fingerprint + dedupe `(project, revision, preview)` (`service.py:149-179`) |
| Write-ahead | Không | `pending_mutation` marker + checkpoint từng step (`service.py:188-224`) |
| Retry | Không | TRANSIENT + read-only/idempotent + budget 3, backoff `2^(n-1)` (`service.py:205-220`) |
| Stop | Không | `request_stop → STOP_REQUESTED → acknowledge_worker_stopped/wait_stop` 2-phase + watchdog (`service.py:1000-1050`) |
| Restart/recover | Không | `_recoverable` (sạch + chủ chết + budget + snapshot) → QUEUED + retry_count (`service.py:1059-1075+`) |
| Approval | `PermissionStore.check` (`executor.py:69`) | `permissions.check(scope=edit, revision)` trước `apply` + `POST /{id}/approve|revoke` |
| Evidence | `receipts[]` memory | event log (`task_routed/browser_*_completed/failed`) + `evidence` rea-eye + `check_evidence` (stale/tab-mismatch/spoof) |

---

## 12. Test & Verification Map

| Test | Phạm vi | Kết quả khai báo | Liên quan AI |
|---|---|---|---|
| `tests/test_agent.py` (4 test) | router pick, voice change đúng segments/revision, block khi chưa approval, stale revision | IMPLEMENTED + TESTED (mock) | Chứng minh agent mẫu chạy trên mock, không chứng minh production |
| `tests/test_slice02_negative.py:214-215` | registry smoke trong negative test | TESTED | Dùng `default_registry()` phụ |
| `tests/test_integrations.py:66-125` | LlmProvider/VisionProvider với fake http client | TESTED (mock) | Chứng minh wrapper đúng contract lỗi, không chứng minh wiring |
| `tests/test_multimodal_agent.py` M1–M13 | eye+media cùng lượt, stale/lease/spoof/timeout, ephemeral cleanup, UTF-8 | INTEGRATION E2E với BROWSER MOCK + MEDIA THẬT (docstring file: chưa FULL LIVE) | Gần nhất với "agent điều phối", nhưng caller là test, chưa production |
| `tests/test_slice01/02/02b/04*` | production caller actor/search/video/navigate/autonomous | TESTED (mock bridge/gateway) | Chứng minh TaskService orchestration, không LLM |
| E2E/RUNTIME | — | **Không có** | Không live Chrome, không live LLM, không live FE→BE prompt |

---

## 13. Bốn câu trả lời đặc biệt

### (1) AI nhìn thấy capability nào?

AI (qua code + schema) thấy: 6 tool `default_registry`; 3 browser job + patterns; toàn bộ StudioHandlers ops; research 6 hàm + providers; Gateway eye/write + lease; approval/permission API; FE strategy/capability catalog (C01–C13, 5 strategies). Nhưng "thấy" ở đây là **static visibility** — không có capability discovery runtime (không list/register/query động cho agent; `ToolRegistry.names()/by_capability()` chỉ dùng trong test).

### (2) AI chủ động dùng được capability nào?

**Hầu như không.** Trong `agent/` loop, AI dùng được 3 editor mock + 3 stub rỗng, và ngay cả loop đó cũng không chạy production. Trong production, **code — không phải AI — quyết định mọi thứ**: regex chọn job, template chọn steps, rule chọn tab. Không có LLM call nào để AI "chủ động" bất cứ gì. Ngoại lệ duy nhất tiệm cận "agent dùng tool": `run_browser_autonomous_search` (Observe→Decide→Act→Verify) và `run_research_video_check` — nhưng đó là **code orchestration**, không phải model agency.

### (3) Capability nào trong Backend chưa expose cho AI?

- Toàn bộ `StudioHandlers` (~25 ops: download/translate/TTS/mix/render/revoice/overlay/canvas/ladder/stems/tracking/beat/preview/export) — không ToolSpec nào wrap.
- `AgentReachAdapter.search/read` thật — agent executor stub rỗng thay vì gọi.
- `ReaderRouter` (REA/local) + `BrowserUseAdapter` + `CaptchaSolver` — không tool-spec.
- `ResearchProvider` 6 hàm + `MediaIntelProvider` — không qua planner.
- `LlmProvider/VisionProvider` — không caller.
- Gateway `navigate/read_*` + lease + `connections` + `scheduling/day-plan` + `publishing` — agent không biết.
- Tóm lại: **backend giàu capability nhưng agent nghèo nàn vì lớp adapter tool-spec bị bỏ trống và không wire.**

### (4) AI thực sự điều phối hệ thống hay chỉ là chatbot + tool?

**Chatbot còn chưa đạt — hiện tại là hiring form + router cứng.** FE assistant là demo local (không gọi BE). BE TaskService là **deterministic dispatcher + gatekeeper** (route → execute → verify → finalize), không có model inference, không planning động, không tool-use tự chủ, không memory, không multi-agent. Từ "Agent" trong repo chỉ đúng ở nghĩa hẹp: `AgentExecutor` (mock), `AgentReachAdapter` (kênh web), `build_agent_text` (format chữ cho agent giả định). Mọi quyết định "điều phối" đều là `if/pattern/retry-budget` trong code.

---

## 14. Gap Analysis (Backend capability chưa expose cho AI)

| # | Gap | Bằng chứng | Tác động | Gợi ý (không thực hiện) |
|---|---|---|---|---|
| G1 | Agent package rời rạc, không wire | grep `AgentExecutor|default_registry` chỉ trúng tests; `main.py:150-161` không include agent | Mọi đầu tư vào `agent/` vô hiệu production | Quyết định: hoặc wire `agent/` vào `/tasks/run-message`, hoặc xóa/đánh dấu prototype |
| G2 | Web tool stub dù backend thật có | `executor.py:81-85` honest-empty vs `agent_reach.py:152-183` thật | AI search/read luôn rỗng | Thêm `web.search/read` impl gọi AgentReachAdapter + approval read-only |
| G3 | `use_ai` chết + LLM không caller | `models.py:62`; `handlers.py:335-337` | Mọi kỳ vọng "AI edit/synthesize" đều rơi về local rules | Định nghĩa `llm.*` ToolSpec + key management + policy (không log key đã có ở `llm_provider.py:62`) |
| G4 | Không model selection/routing/fallback | `MODEL_OPTIONS` tĩnh FE; `LlmProvider(model)` đơn | Không tối ưu cost/quality, không resilience | Thêm model registry + router + budget (ngoài phạm vi task này) |
| G5 | Không memory/conversation BE | `TaskRecord` không history; FE `useState` | Mỗi prompt là stateless; không follow-up, không học | Thêm conversation store + retrieval trước khi nói "assistant" |
| G6 | Không subagent/multi-agent | grep rỗng | Không phân rã song song, không chuyên môn hóa | Thiết kế delegation + lease/ownership mở rộng từ `LeaseStore` |
| G7 | Studio ops chưa wrap thành tool | 0 ToolSpec studio | AI không studio được gì | Đăng ký tool-spec cho từng op + reuse `_run_idempotent`/approval sẵn có |
| G8 | Multimodal chưa wire production | `multimodal.py` chỉ test gọi | Video analysis không tới được task browser | Nối `run_multimodal_task` vào `run_browser_video_check` sau khi có review |
| G9 | FE AI surfaces giả lập | `triggerQuickPromptTask` local; strategies "demo local" | Demo gây hiểu nhầm E2E | Gắn composer vào `POST /tasks/run-message` thật hoặc gắn nhãn DEMO rõ ràng |

---

## 15. Coverage Report

- File báo cáo duy nhất: `docs/research/miro-capability-inventory/agents/02-ai-agent-orchestration.md` (file này). Không sửa code sản phẩm.
- Source đã đọc (trực tiếp): 4 file `agent/` + `__init__`; `integrations/{__init__,base,llm_provider,vision_provider,reader,agent_reach}.py`; `tasks/{models,router,service}.py` (service đọc tới dòng ~998 + rest qua grep); `main.py`, `app.py`; `studio/handlers.py` (toàn file, trọng tâm `editor_plan` + op catalog); `research/{service,providers,multimodal(router)}`; `tests/test_agent.py`, `tests/test_multimodal_agent.py` (full), `tests/test_integrations.py` (vùng LLM/vision); FE `AiWorkspacePage.tsx` (đầu), `ContextualAiAssistantDrawer.tsx` (full 192 dòng), `CapabilitiesPage.tsx` (full 263 dòng), `kans377-scenario.ts` (strategies 653-705, trigger 3003-3099, grep capability/composite), `workspace/page.tsx`.
- Chưa đọc sâu (ngoài phạm vi / đã đủ kết luận): `browser_use.py`, `captcha.py` chi tiết; `media_provider.py` full; `multimodal.py` dòng 151+; `service.py` dòng 1076+ (restart/resume còn lại — đã nắm contract qua signature/grep).
- Mức xác minh tối đa đạt được: IMPLEMENTED / EXPOSED / INTEGRATED / TESTED (mock). **RUNTIME VERIFIED và E2E VERIFIED: không** — subagent không được chạy server, không có live Chrome/LLM/Bridge.
