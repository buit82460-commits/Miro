# DEERFLOW EXECUTIVE OVERVIEW

- Snapshot: `C:\Miro\repos\deer-flow @ 5f513a64ace8da64278fc3f6592024cfce7f960e` (main, 2026-11-30). Không sửa code, không chạy runtime/test.

## 1. DeerFlow là gì

DeerFlow là **LangGraph-based agent harness + Gateway + Next.js frontend**: backend Python (`backend/packages/harness/deerflow/` publishable + `backend/app/` Gateway wiring) nhúng agent runtime vào FastAPI (port 8001), frontend Next.js (port 3000, sau nginx entry 2026), thêm TUI terminal client độc lập, IM channels (10 providers), scheduler/notifications, MCP tasks plane, extension/skills ecosystem. Hướng triển khai: self-hosted, offline-first, version-pinned, contract-locked (uv lock + version-quad + JSON contracts + marker-based test sharding — WS07).

## 2. Kiến trúc tổng thể

```
User surfaces: Web (Next.js) · TUI (Textual/embedded) · IM (10 providers) · GitHub App · Lark CLI/broker
        │ nginx rewrite /api/langgraph/* → Gateway /api/* │ WS browser stream │
Gateway FastAPI (46 routers, SSE/stream/wait, auth fail-closed, run admission trust boundary)
        │ RunManager + StreamBridge + checkpointer + event-store │
Agent runtime: assemble_lead_agent / make_lead_agent → ~40 middlewares → tools/MCP → subagents (in-mem + durable batches)
        │ Sandbox (local/aio/boxlite/boxd/e2b/tenki/opensandbox/vefaas = 8 providers: 7 community + local; ADV-023 recount) │ Browser (Playwright nội bộ | delegated fetch) │
Data: checkpoint (SQLite/Postgres) + SQL repos (~30 stores, migrations ≤0064) + DeerMem/memory backends + BlobStore (off mặc định)
Ecosystem: extension-api 0.2.13 (trusted code, operator-controlled) · MCP servers · 23 public skills / 106 tracked files · capabilities catalog
Background: scheduler (cron/interval/once) + MCP durable tasks + subagent batches + notifications fan-out
Cross-cutting: authN/OIDC/PAT + RBAC/authz + guardrails/TypeSafe + HITL approvals + tracing (LangSmith/Langfuse/Monocle) + operator scripts/wizard/doctor/migrations/eval-benchmark + Helm/compose/provisioner
```

## 3. Domain chính (10 + phát hiện độc lập)

| Domain | Sở hữu | Cốt lõi |
|---|---|---|
| D1 Agent Runtime | WS01 | lead assembly, middleware chain, delegation, runs/worker, streaming, checkpoint |
| D2 Gateway & Channels | WS02 | 46 routers, SSE/stream/wait/idempotency, auth, MessageBus, 10 IM adapters, GitHub webhook/App |
| D3 Extension/MCP/Skills | WS03 | contract 0.2.13, loader/registry/compose, MCP tool plane + durable tasks, skill discovery/catalog/evolution |
| D4 Browser/Sandbox | WS04 | Playwright stateful per-thread + delegated `web_fetch`, Sandbox interface/middleware/8 providers (7 community: aio/boxd/e2b/boxlite/tenki/opensandbox/vefaas + local via `get_sandbox_provider` — recount ADV-023), SSRF/egress guards |
| D5 Memory/Context/Data | WS05 | ThreadState, durable-context injection, compaction, DeerMem/mem0/honcho, knowledge contract, persistence/checkpointer |
| D6 Frontend | WS06 | App Router, `useStream` chat core, 35 luồng REST map tới BE prefix, mock/static/demo |
| D7 Infra/Tests/Contracts | WS07 | manifests, config v68, 6 test suites, 8 JSON contracts, CI 21 workflows, Helm/compose/nginx |
| D8 Auth/HITL/Security | WS09 | Fernet credentials key, MCP OAuth 2 documented flows (browser-delegated + deployment client_credentials; xem thêm grant/user-scoped/personal mechanisms — F-AUD-05), GuardrailProvider/TypeSafe, HITL approval, TUI-auth PARTIAL |
| D9 Scheduler/Background | WS10 | scheduled tasks ledger, MCP task leases/notifications, subagent batches + continuation |
| D10 Projects/Uploads/TUI/Ops | WS11 | projects/shelf/trash, uploads atomic pipeline, blob store, TUI 16 files, scripts, migrations |
| DX lọt khe (WS08 F1–F15) | WS08 phát hiện → đã phân về D7/D8/D9/D10; wave 2 phủ sâu models zoo (WS15), skills-content (WS17), suites phân loại (WS18) | TUI, trust-plane, GitHub App, Lark broker, models zoo, tracing, operator tooling, Helm |

## 4. Con số (từ WS12 inventory + WS reports)

- Files tracked: **4829** (DISCOVERED); code đã parse AST/regex: **3198** (2554 py + 644 ts/tsx) = INDEXED; còn lại 1631 docs/config/yaml/tests-fixtures/public.
- Symbols: **54.647 rows inventory** (không phải production surface — xem note ngữ nghĩa dưới) = 46.175 code defs + 3.854 constants + 2.618 TS exports; trong đó **65,9% TEST-path (35.995)**; PROD backend defs ≈ **12,8–14,2k** (reconcile machine ±4,8%; ADV-091). Đọc "54.647 symbols" như attack/review surface thì inflated ~3–4×.
- Entry points: **226 rows / 175 unique keys / 146 files** nhưng kinds chỉ là app-shell (python-main-guard 48, factory/main 59, main-module 7, ts-default-export 62, nextjs-*) — **zero fastapi-route**; API surface thật (~297 route decorators / 54 files + 68 tool files + 12 workers) chưa taxonomy (ADV-081: relabel 226 = "app-shell entries").
- READ (được ≥1 WS trích dẫn): **~698 files**; còn **4131 files (85,5%) chưa WS evidence** (machine §5). ANALYZED: **~13.804 (25,3%)** — ước lượng trên.
- Capabilities hợp nhất: **173** (`05-CAPABILITIES/capabilities.jsonl`, DF-CAP-0001…0173: 50 wave 1 + 24 child + 1 BLOCKED WS18 + 12 wave 3 + 2 wave cuối + **6 adversarial DF-CAP-0090…0095** DOC_ONLY/STATIC_TRACED research-only + **10 WS29 DF-CAP-0096…0105** + **18 WS30 aggregate DF-CAP-0106…0123** + **50 WS31 split DF-CAP-0124…0173**; DF-CAP-0042 DOC_ONLY→STATIC_TRACED; DF-CAP-0106 STATIC→TEST_VERIFIED).
- IMPORT/CALL/TEST/RUNTIME/E2E: **0 PASS runtime thật** (WS18 trung thực: static/toolchain/manifests + compileall PASS; mọi suite BLOCKED — thiếu backend/.venv + node_modules; 2 test chạy thử ERROR môi trường, không suy thành lỗi code). Đếm suite hiệu chỉnh WS18: backend 1285 top-level (1436 recursive), root 27, FE unit 385, e2e 107 specs.
- Evidence-level arithmetic (ADV-080, đã chốt định nghĩa): 173 = **153 STATIC_TRACED (bao gồm 15 TEST_VERIFIED-partial ⊂ STATIC)** + 4 DOC_ONLY (0050-suite + 0092/0093/0094 adversarial inventory; 0042 đã STATIC_TRACED via WS31B-003) + 1 BLOCKED-suite (0075) + 15 TEST_VERIFIED-partial (scoped, round 2–6: WS24→WS25→WS26→WS27→WS32; 0106 mới nâng). TEST_VERIFIED là subset mức static, không cộng riêng.

## 5. Trạng thái evidence tổng thể

- Mạnh (đã đọc body + wiring hai đầu, CALL_VERIFIED/STATIC_TRACED chắc): gateway routers/SSE/idempotency, channel registry/manager/bus, extension loader/registry/compose, MCP tool wrapping/interceptors, guardrails/HITL config, scheduler ledger/finalization, MCP task leases, batch leases, projects/uploads pipeline, TUI app/runtime/session, frontend chat stream + 35 REST maps.
- Wave 2 phủ mới (WS13–WS17, STATIC_TRACED): sandbox local/AIO lifecycle+exec+backend+lease/middleware/prewarm + 6 providers pool; trust-plane body (typesafe/decisions/guardrails-gate/HITL-body/PII/oauth-deploy); models adapters+factory+selection + managed catalog 14 presets + credentials single-owner + community search/fetch/knowledge matrix + wizard 27; frontend 253 tsx phân loại + composer/flows; skills 23 packages + wiring/mutation-0046 + checkpointer + config v68.
- Trung bình còn lại (PARTIAL — body chưa vét hết): `sandbox/tools.py` body tool (~169.5KB/3863L — đính chính WS28, không phải `tools/tools.py`), e2b/boxd/boxlite/tenki/opensandbox/vefaas từng dòng, config sau L2316, repositories còn lại, body từng search/fetch provider + adapter patch, body từng component.
- Yếu/UNKNOWN CÒN LẠI (chưa WS nào chạm): `channels/github-app` 1/8, extension host/contract còn lại, Lark broker flows, tracing/reflection wiring, Helm/provisioner/network-proxy, `tests` đối chiếu test↔source theo file.

## 6. Limitations lớn

1. **Chưa chạy gì**: toàn bộ kết luận dừng ở static; mọi behavior runtime (failover, lease race, multi-worker, reconnect) mới là code-level. 0 RUNTIME/E2E full (ADV-060); 11 TEST_VERIFIED là partial hẹp scoped, cấm diễn giải thành "hoạt động" (ADV-061).
2. **READ ≠ đọc hết body**: file được trích dẫn chưa chắc đã đọc toàn bộ — chi tiết xem `evidence-files.json`. goal.py 47KB / journal.py 97KB / executor ~144KB body chưa vét tương xứng (ADV-012/052); skills/public content-level 106 files mới package-level (ADV-004).
2. **READ ≠ đọc hết body**: file được trích dẫn chưa chắc đã đọc toàn bộ — chi tiết xem `evidence-files.json`.
3. **Overlap ID capability giữa các WS**: mỗi WS tự đánh DF-CAP-xxx riêng — Atlas đã dedup thành DF-CAP-xxxx toàn cục (`05-CAPABILITIES/capabilities.jsonl`), không dùng ID cũ để tra cứu chéo.
4. **domain_guess heuristic**: phân loại file theo path trong `files.jsonl`, không phải chân lý kiến trúc.
5. **Single snapshot**: mọi lines/commit gắn `@5f513a64`; code sau commit này không thuộc phạm vi.

## 7. Unknown areas (cần WS tiếp theo)

- Runtime BLOCKED trung thực (WS18): thiếu `backend/.venv` + `node_modules`; live/integration/postgres/helm suites cần key/service ngoài.
- CÒN LẠI cần wave tiếp theo: test↔source mapping + chạy suites khi có env; MCP local-command bypass test (ADV-071, security boundary ưu tiên) + sandbox allowlist decision (ADV-070); Redis multi-URL fallback matrix (ADV-042); channel identity/dedupe/workspace-collision matrix (ADV-051); memory scope-vs-authz distinction + eval (ADV-050); gateway replay determinism (DF-CAP-0094 semantics).
- Vòng adversarial 2026-11-30 (Team B blind map 36 TB + Red Team 31 ADV + machine reconciliation): **1 MISSING thật (TB-035 checkpoint surgery → DF-CAP-0090)** + 9 Atlas gaps (§4a differential: task_tool_caller, activation_decisions.py, goal-reply wiring, trace_context, class-path mechanics, NLU chi tiết, skill cancel semantics, env inventory — đã bổ sung/cap hóa qua DF-CAP-0090…0095); 10 nghi ngờ Team B: 1 REJECTED (middleware-order), 2 CONFIRMED (capability-staleness design, blind-spot list), còn lại PARTIAL-UNKNOWN giữ nguyên cần owner/env.
