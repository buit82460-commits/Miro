# 08 — MIRO Underutilized Capabilities

| # | Capability có nhưng chưa khai thác | Có ở đâu | Thiếu ở đâu | Kích hoạt cần gì |
|---|---|---|---|---|
| U01 | `agent/` package (6 tools + planner + executor + test) | `miro/agent/*`, `tests/test_agent.py` | wire vào `POST /tasks/run-message` hoặc router riêng | quyết định wire/xóa + approval |
| U02 | AgentReach search/read thật | `integrations/agent_reach.py:110-183` | `agent/executor` stub; research_provider | tool-spec `web.*` gọi adapter + approval read-only |
| U03 | Studio ~25 ops | `studio/handlers.py` + 34 routers | ToolSpec | đăng ký tool-spec + reuse idempotency/approval |
| U04 | LLM/Vision providers | `integrations/llm_provider.py`, `vision_provider.py` | agent loop caller; key management | `llm.*` ToolSpec + policy không log key (đã có) |
| U05 | LivePage driver (composer/submit/ack đấu dây) | `adapters/live.py` | ThreadsPage path + `write_task_context` | hợp nhất 2 driver + wire resolver có approval |
| U06 | `BrowserUseAdapter.automate` | `integrations/browser_use.py:44-117` | Gateway wiring | driver qua `read/write_via_adapter` hoặc đánh dấu độc lập |
| U07 | Workflow nodes → adapters | WorkflowsPage `adapterName` | invocation layer + run store + CRUD | wire `adapter_write/reconcile` → `POST /threads/publish\|reconcile` trước |
| U08 | Research search backend | FE mode + contract | provider thật | gắn AgentReach/exa vào `/research/search` |
| U09 | Library service | `LibraryService/Store` + flow wiring | router riêng (B0) + FTS/export | thêm router + index + API export. **Reconciliation:** B1 7 GET (`87b9bc9`), B2 15 ops (`c535ea9`), FTS/export vẫn thiếu → FC-08 |
| U10 | Desktop allowlist ~23 lệnh | `backend.py:30-39` | caller + sandbox | caller từng lệnh + path policy trước khi mở rộng |
| U11 | Studio heavy-ops FE forms | BE routers | FE wire | form `submit/render/timeline/translate/revoice/beat/separate/download` |
| U12 | Media frames/audio FE surface | `media_intel` | endpoint + FE | endpoint analyze + FE đối chiếu sha256 |
| U13 | Multimodal E2E | `research/multimodal.py` | caller production + FE | nối vào `run_browser_video_check` sau review |
| U14 | receipts/batches APIs | BE | FE surface | batch view ở PublishingPage |
| U15 | `to-project` surface | BE 202 | FE | nút surface ngoài 1 chip |
| U16 | `worker-stopped`/history/receipts endpoints | BE/BFF | FE surface | surface ở Tasks/Live |
