# Báo cáo D — nodetool (commit 6b73fe7a540f2e918937dec189913da6c53c5aeb)

> Chỉ đọc source, không sửa code, không chạy API trả phí. Mọi nhận định dưới đây đối chiếu source thật tại commit đã pin.
> Ngôn ngữ: tiếng Việt. Thuật ngữ kỹ thuật giữ nguyên tiếng Anh.

## 0. Tóm tắt điều hành

- nodetool là visual AI workflow platform: TypeScript monorepo (~130 packages) + React web (Vite + MUI) + Electron + React Native + CLI (Ink). Backend chạy Fastify + WebSocket (MsgPack) cổng 7777 (`packages/websocket`).
- Điểm mạnh liên quan Miro Creative Workflow: node SDK hoàn chỉnh (BaseNode/decorator/registry/type-system), DAG runner actor-model (`execution-core`, `kernel` re-export), AI agent tự xây graph (`GraphBuilder`, CodeAct, TaskPlanner, `ui_*` tools), provider adapter cho hàng chục vendor (`packages/runtime/src/providers/`), storyboard/timeline/sketch editor, custom node Python/TS + QuickJS sandbox, MCP server, DSL + SDK.
- **CẢNH BÁO AGPL (khóa cứng)**: `LICENSE.txt` là **GNU AGPL-3.0**. Điều 13 AGPL yêu cầu ai vận hành modified version trên network server phải công bố source. Miro là closed-source → **toàn bộ code nodetool phân loại LICENSE RESTRICTED / REFERENCE ONLY. CẤM copy/paste code AGPL vào Miro.** Chỉ học thiết kế (ý tưởng, kiến trúc, API shape tự viết lại clean-room).
- Không có bằng chứng Miro hiện dùng code nodetool. Báo cáo này không tạo nghĩa vụ copyleft mới — đọc và học ý tưởng không trigger AGPL; chỉ việc copy/phân phối/tích hợp code mới trigger.

## 1. License verification (đọc tại commit đã pin)

| Hạng mục | Kết quả |
|---|---|
| License chính | `LICENSE.txt`: GNU AGPL-3.0 (FSF). Preamble nêu rõ network-server copyleft (§13). |
| Phạm vi copyleft | Mọi file trong repo (packages/, web/, electron/, mobile/, native/) đều thuộc AGPL trừ third-party có license riêng. Không phát hiện dual-license file trong các module đã đọc. |
| Vì sao không copy vào Miro | AGPL §13: cho user dùng modified version qua mạng = phải cung cấp Corresponding Source. Miro closed-source + SaaS → copy code AGPL (kể cả 1 node, 1 hàm, 1 component) rồi deploy sẽ buộc open-source Miro hoặc vi phạm. Kể cả "chỉ tham khảo rồi viết lại giống hệt" cũng rủi ro derivative-work. |
| Phân loại áp dụng | **MỌI module nodetool: REFERENCE ONLY / LICENSE RESTRICTED.** Không tồn tại DIRECT CODE REUSE. ADAPT WITH ATTRIBUTION cũng KHÔNG áp dụng vì attribution không gỡ được copyleft. |
| Dependency đáng ngờ | Chưa audit `node_modules`/transitive deps (ngoài phạm vi chỉ-đọc nhanh). Trước khi học sâu thêm: kiểm tra package có license GPL/AGPL lẫn trong `packages/*/package.json`; các provider SDK (fal, replicate...) là API client, dùng API không lây license nhưng copy wrapper code vẫn dính AGPL. |
| Quy tắc làm việc | Học ý tưởng → tự thiết kế lại cho Miro (Next.js FE + FastAPI BE). Không copy quá ~15 dòng liên tiếp; không port cấu trúc file 1-1; ghi nguồn ý tưởng trong tài liệu nội bộ. |

## 2. Kiến trúc tổng thể (tham chiếu)

Nguồn: `ARCHITECTURE.md`, `packages/AGENTS.md`, root `AGENTS.md`.

```
Clients: web (React) | Electron | mobile (Expo) | CLI (Ink)
                 HTTP + WebSocket (MsgPack)
Backend packages/websocket (Fastify, port 7777)
  kernel (WorkflowRunner, DAG) | agents (planner, CodeAct, tools 100+) |
  models (SQLite+Drizzle) | auth (JWT) | node-sdk + nodes | runtime/providers
```

- Package dependency order build bằng turbo; lean composition (`server-minimal`, `cli`) tách khỏi full host. Miro học được: tách "lean runner" khỏi "full authoring host" — Automation Workflow hiện tại của Miro nên giữ nguyên, Creative Workflow mới chạy như service riêng gọi sang khi cần.
- Truyền thông: REST JSON + WS MsgPack; frontend dùng `GlobalWebSocketManager` (không new WebSocket lẻ). Miro BE là FastAPI: học pattern "1 gateway WS + REST schema-validated (Zod↔Pydantic)".

## 3. Đối chiếu capability (mỗi mục: source thật → license → Miro)

### 3.1 Canvas implementation — VERIFIED REAL

- Source: `web/src/` dùng `@xyflow/react` v12.11 (ReactFlow). Mapping graph↔ReactFlow: `web/src/core/workflow/graphMapping.ts`, `web/src/stores/graphNodeToReactFlowNode.ts`, `graphEdgeToReactFlowEdge.ts`. E2E harness render canvas thật: `web/src/e2e_runner/E2ERunnerApp.tsx`, `graphRender.ts`.
- Dependencies: `@xyflow/react`, `@xyflow/system`, ELK (auto-layout trong e2e runner).
- Completeness: production-grade (editor thật của sản phẩm). Real execution (canvas điều khiển run thật qua WS).
- License: REFERENCE ONLY (AGPL).
- Security: media render qua boundary (`ResponsiveImage/VideoPlayer/AudioPlayback`, rule `design-tokens/no-unresolved-media-src`) — Miro nên học: cấm `src` thô, resolve qua helper tập trung.
- Miro fit: cao. Miro FE là Next.js — ReactFlow tương thích. Học: tách layer `graphMapping` (domain graph thuần) khỏi ReactFlow nodes/edges (render), giống `graphMapping.ts`.
- Reuse/adapt: KHÔNG reuse code; tự viết mapping layer mới cho schema graph của Miro.
- Acceptance tests: render graph 100 nodes/150 edges mượt; mapping round-trip không mất handle; fitView đúng.

### 3.2 Node components — VERIFIED REAL

- Source: `packages/base-nodes/` (shell re-export domain packages: core/text/llm/data/document/image/audio/video/integration/code/automation-nodes). Web UI nodes trong `web/src/components/` (node editor components).
- Quy tắc cross-cutting bắt buộc (`packages/AGENTS.md` — Node Authoring): mọi key `process()` trả về phải là declared output slot; media ref chuẩn `{type, data base64 RAW (không data: URI), content_type}`; helper `imageRef/videoRef/audioRefFromBytes`; đọc media async qua `loadMediaRefBytes` (sync reader bỏ rơi asset:// URL).
- License: REFERENCE ONLY.
- Miro fit: rất cao — đây là checklist Miro nên sao chép (ý tưởng, không phải code): output-slot contract, media-ref contract, async resolver.
- Acceptance: test "mọi returned key đều là declared slot" (học từ `automation-nodes/tests/trigger-entry.test.ts`); node sink-test bị cấm (che slot mismatch).

### 3.3 Ports + connection validation — VERIFIED REAL

- Source: `packages/node-sdk/src/port-types.ts` (`CORE_PORT_TYPES`: any/str/text/int/float/number/bool/list/dict/union/enum/image/audio/video/document/file + alias map integer→int, string→str...), `type-compat.ts` (`typesIncompatible`, `valueIncompatibleWithType`), `graph-validation.ts` (static check: unknown node, duplicate id, missing required/unselected-model props, dangling edges, unknown handles, mis-spelled dynamic slot types, Code node body, edge type mismatch best-effort). CLI `validate` + agent tool `validate_workflow`.
- Dynamic slots: `dynamic-slots.ts` (execution-core + kernel), `supportsDynamicInputs/supportsDynamicOutputs` trong `base-node.ts`.
- License: REFERENCE ONLY.
- Miro fit: cao. Miro nên định nghĩa port vocabulary riêng (đừng copy list) + static validator chạy trước mọi run (rẻ, sub-second, không cần DB).
- Acceptance: nối `integer`→`int` báo lỗi gợi ý đúng tên; graph có dangling edge bị chặn pre-flight với message rõ.

### 3.4 Generation nodes (image/video/voice/music) — VERIFIED REAL

- Source: `packages/fal-nodes`, `replicate-nodes`, `elevenlabs-nodes` (TTS), `minimax-nodes` (TTS/music/image/video), `higgsfield-nodes`, `kie-nodes`, `topaz-nodes`, `replicate-codegen`/`fal-codegen` (sinh node từ vendor schema), `huggingface-nodes`.
- Transport chuẩn (`packages/AGENTS.md` External-API Wrapper Nodes — đã đối chiếu AGENTS, logic xác nhận trong provider classes): node GỌI `context.callProviderEndpoint`, upload qua `context.uploadProviderMedia`, key chỉ nằm trong provider class `packages/runtime/src/providers/`; node khai báo `requiredSettings` nhưng không tự đọc key/fetch vendor.
- Quy tắc tiền bạc: cấm retry non-idempotent POST (job-creating) khi 5xx (đã bill); bắt buộc retry download billed result (429/5xx + backoff); parse `Retry-After` cả seconds lẫn HTTP-date; terminal poll states tập trung (fail/failed/cancel/canceled/cancelled/complete/completed/done/succeeded).
- License: REFERENCE ONLY.
- Miro fit: rất cao cho Creative Workflow (Freepipes Spaces-like). Học nguyên tắc "provider seam": BE Miro viết 1 generation seam (ghi receipt/cost/prediction) rồi mọi generation node đi qua nó.
- Acceptance: test provider node qua `ScriptedProvider` (không mock fetch), assert endpoint request + prediction message; chaos test 5xx sau bill không tạo job trùng.

### 3.5 Provider adapters — VERIFIED REAL

- Source: `packages/runtime/src/providers/` — `BaseProvider` (`base-provider.ts`), `OpenAICompatProvider`, các lớp `AnthropicProvider`, `OpenAIProvider`, `GeminiProvider`, `OllamaProvider`, `MistralProvider`, `GroqProvider`, `Bedrock`, `Azure`, `AtlasCloud`, `BytePlus`, `Cerebras`...; `PythonStdioBridge` (Python nodes qua stdio MsgPack); `ClaudeAgentProvider` (Claude qua headless CLI, dùng subscription).
- SSRF hardening trong transport (`atlascloud-factory.ts` là reference): normalize host kiểu `inet_aton` đầy đủ (decimal/hex/octal/short-form, IPv4-mapped IPv6) trước khi check private/loopback/metadata; chặn `localhost`.
- License: REFERENCE ONLY.
- Security cho Miro: bắt buộc safeFetch + SSRF check mọi URL do user/model đưa; secrets chỉ resolve trong provider layer.
- Acceptance: unit test SSRF với `2130706433`, `0x7f.0x0.0x0.1`, `[::ffff:127.0.0.1]`, `*.localhost` đều bị chặn.

### 3.6 Job lifecycle — VERIFIED REAL

- Source: `packages/websocket/src/job-queue.ts` (`JobConcurrencyQueue`: FIFO per-client, cap `MAX_CONCURRENT_JOBS`, cancel-before-start qua `remove(jobId)`), `job-control.ts`, `interrupted-jobs.ts`, `headless-job-runner.ts`, `run-supervisor.ts`; runner `packages/execution-core/src/runner.ts`, `run-state.ts`, `supervisor.ts`, `trigger-wakeup.ts`; CLI `run`, `debug`, `node run` (single-node harness).
- Completeness: đầy đủ (queue/cancel/recover/supervise). Batch song song: `ParallelTaskExecutor` (agents) + execution levels (kernel).
- License: REFERENCE ONLY.
- Miro fit: cao — học per-client concurrency cap + cancel token plumbing (`AbortController` bắt buộc cho LLM/fetch/subprocess).
- Acceptance: burst 20 clicks Run chỉ chạy N job, còn lại queued có position; cancel job đang queued biến mất khỏi hàng đợi; kill giữa chừng → interrupted-jobs recover đúng.

### 3.7 Storyboard — VERIFIED REAL

- Source: `packages/storyboard/src/recast.ts` (`recastStoryboard`), `render-plan.ts` (`planShotRenders`), `io/` là render path duy nhất; skill `storyboard-core` (direct storyboards, render shots, assemble timelines); script/storyboard link design (`docs/script-storyboard-link/design.md`).
- License: REFERENCE ONLY.
- Miro fit: rất cao (checklist yêu cầu storyboard). Học: tách derivation (recast/plan) khỏi render IO; script↔storyboard link 2 chiều.
- Acceptance: recast board giữ shot order + timing; plan sinh đủ shot renders; render deterministic với cùng input.

### 3.8 Video timeline — VERIFIED REAL

- Source: `packages/timeline/src/` — `composition.ts`, `clipAudio/clipSpeed`, `keyframes.ts`, `transitionAtCut`, `lipSyncRequest.ts`, `spatialVideoRequest.ts`, `model3d*`, `subtitles.ts`, `timeRemap`, `snap/rippleEdit/slideEdit/trimClip/splitClip`, `production.ts`, `reassemble.ts`, `interchange*`; native `timeline/` (Qt) + game-renderer headless capture; agent tools `timeline-preview`, `ui_timeline_*`.
- License: REFERENCE ONLY.
- Miro fit: cao. Học: timeline math là pure functions test được, tách khỏi renderer (headless capture để verify).
- Acceptance: ripple/trim/slide giữ sync audio; interchange import/export round-trip không mất keyframes.

### 3.9 Sketch editor — VERIFIED REAL

- Source: `web/src/components/sketch/` (+ rendering `canvasUtils.ts`, resize handles, regression tests), `packages/cli-sketch`, skill `nodetool-sketch` (image document). Có `canvas2dCompositor.ts` cho preview GPU.
- License: REFERENCE ONLY.
- Miro fit: trung bình-cao (nếu Miro cần vẽ/mask). Học: sketch là image-document model riêng, không phải node.
- Acceptance: resize canvas giữ nội dung; stale-image-load không crash; undo stroke hoạt động.

### 3.10 Custom node SDK (Python/TS) — VERIFIED REAL

- Source: `packages/node-sdk/` (`base-node.ts`, `decorators.ts`, `registry.ts`, `pack-loader.ts`, `pack-verifier.ts`, `python-package-scan.ts`, `js-script-link.ts`, `sandbox-*`), `packages/dsl/` (workflow DSL type-safe + codegen `codegen:dsl`), `packages/pack-core` + `pack-manager` (admitted resolution, install/remove có audit), `packages/cli-workflow`.
- Python: `PythonStdioBridge` (length-prefixed MsgPack over stdio). JS: QuickJS sandbox (`sandbox-runtime`, guest packs `sandbox-packs`, `sandbox-compiler`).
- Quy tắc an toàn JS sandbox (`packages/agents/AGENTS.md`): lib là import, không global; bridge không reject (trả tagged error); bytes qua base64 marker; media là handle `sandbox://media/<id>`; safety limits trong host-module; dispose mọi `Lifetime`.
- License: REFERENCE ONLY.
- Miro fit: cao. Miro nên có node SDK riêng tối giản (decorator + registry + validation) và sandbox chạy user-code; học trust model của pack-manager (admit trước khi cài).
- Acceptance: pack chưa admit bị từ chối cài; user JS không đọc được secret scope; Python node crash không kéo sập host.

### 3.11 Local models — VERIFIED REAL

- Source: `packages/huggingface` (discovery/download/cache), `packages/transformers-js-provider` + `transformers-js-nodes` (local inference, cooperative cancellation qua `InterruptableStoppingCriteria` + AbortSignal), `packages/whisper-cpp`, `OllamaProvider`, conda/python runtime install (`runtime-install`).
- License: REFERENCE ONLY (chú ý: model weights có license riêng — kiểm tra từng model trước khi ship).
- Miro fit: trung bình (Miro BE Python đã thuận lợi cho local models). Học: model-execution-availability gate + download runtime tách bạch.
- Acceptance: thiếu model báo availability rõ thay vì fail mơ hồ; cancel inference giữa chừng giải phóng tài nguyên (`finally` destroy handle).

### 3.12 API key management — VERIFIED REAL

- Source: `packages/security-core` + `packages/security/` (`master-key.ts`: key qua keychain hoặc `SECRETS_MASTER_KEY` base64 32-byte; AES-256-GCM bên TS, Fernet bên Python — **không tương thích chéo**, secret tạo ở runtime nào đọc ở runtime đó), `crypto.ts` (`encrypt/encryptFernet`); `_secrets` inject vào node trước `process()`; AGENTS node-sdk: key `_`-prefix đi vào `_internalProps`, cấm lọt vào `dynamicProps`/`serialize()`/prompt variables.
- License: REFERENCE ONLY.
- Security cho Miro: sao chép nguyên tắc (ý tưởng): prefix-gate internals, regression test serialize-loại-trừ-secret, không log secret vào OTel span.
- Acceptance: `serialize()` graph không chứa secret; prompt template không liệt kê `_secrets`; xoay master key không mất secret cũ (migration path).

### 3.13 Scheduling — PARTIALLY VERIFIED (thấy entry, chưa đọc sâu handler)

- Source: `packages/automation-nodes/` (triggers, OS automation, browser, SQLite path — xem `packages/AGENTS.md` overlay), `packages/websocket/src/triggers/`, `packages/execution-core/src/trigger-wakeup.ts`. Chưa đọc chi tiết trigger entry (`trigger-entry.test.ts` được nhắc trong AGENTS nhưng chưa mở file).
- Đánh giá: real (có test + overlay riêng), nhưng cron-persistence/schedule-table chưa xác minh → Miro đối chiếu thêm với nodaro `schedule-cron` (đã verified) khi thiết kế.
- License: REFERENCE ONLY. Acceptance: trigger fire đúng lịch sau restart; misfire policy rõ ràng.

### 3.14 Webhooks — PARTIALLY VERIFIED

- Source: `packages/websocket/src/triggers/`, `external-mcp.ts`, provider webhook (Replicate training webhook pattern tương tự nodaro). Chưa đọc file trigger cụ thể.
- License: REFERENCE ONLY. Học: verify signature + idempotency key mọi inbound webhook (nodaro có `idempotency-key.ts` — xem báo cáo nodaro).
- Acceptance: replay cùng payload không chạy job trùng; chữ ký sai bị từ chối 401.

### 3.15 Publishing — VERIFIED (mức vừa)

- Source: `packages/app-export` (export mini-app thành Vite+Node project độc lập chạy workflow in-process), `packages/app-runtime` (mini-app document/bindings/streaming fold, dependency-free, dùng chung web/mobile/`app debug`), ví dụ `examples/workflow_runner/` (+ `AGENTS.md` riêng).
- License: REFERENCE ONLY.
- Miro fit: cao cho hướng "Creative→Automation": app/publish là snapshot versioned (graph + version), runner đọc snapshot — đúng pattern nodaro `published_apps` (xem báo cáo nodaro).
- Acceptance: export app chạy offline được; version publish bất biến (run lại version cũ cho kết quả cũ).

### 3.16 API / SDK / MCP — VERIFIED REAL

- Source: MCP server `packages/websocket/src/mcp-server.ts` (mount CodeAct action, image/discovery tools, renderer steering; stdio + StreamableHTTP; user-scope bắt buộc mỗi session), `mcp-agent-tools.ts` (validate/debug/run/create workflow, search/get node, job/asset tools), `openai-api.ts` (`/v1/chat/completions` tương thích OpenAI), tRPC routers (`trpc/routers/`), `packages/sdk`, `packages/dsl`, OpenAI-compat endpoint.
- User-scope cứng: session không gắn user = không có surface (dòng 43-49 mcp-server.ts).
- License: REFERENCE ONLY.
- Miro fit: rất cao — MCP + OpenAI-compat là cách rẻ nhất để AI assistant ngoài điều khiển Creative Workflow; học "mọi capability chạy dưới 1 user scope".
- Acceptance: MCP session không auth bị từ chối; `validate_workflow` bắt lỗi trước `run_workflow`.

### 3.17 AI-assisted graph building/execution — VERIFIED REAL (điểm sáng nhất)

- Source: `packages/agents/src/graph-builder.ts` (`GraphBuilder`: add_node/add_edge tools của planner LLM mutate shared instance; `finish_graph` → validate → `GraphData` cho runner; `AGENT_NODE_TYPE = "nodetool.agents.Agent"`), `graph-dsl.ts`/`graph-dsl-core.ts`, `author-graph.ts`, CodeAct (`codeact/`: `graph-model.ts` với `addNode`, action contract, `createChatCodeActSession`), `TaskPlanner` + `ParallelTaskExecutor`/`TaskExecutor` + `RunBudget` (1 budget/run, không sinh thêm), capability registry + permission ladder (`capabilities/invoke.ts`), `ui_*` workflow tools, eval suites (`tool-loop-cases`, `escalation-cases`, `task-planner-cases`), skills `nodetool-workflow-builder` + `nodetool-custom-node-developer`.
- Quy tắc: caller systemPrompt chỉ là preamble, không thay contract; step có output schema chỉ kết thúc qua `finish()`; budget stop → `ProviderStop`; step failure terminal.
- License: REFERENCE ONLY.
- Miro fit: rất cao — đây chính là mẫu "AI assistant điều khiển workflow". Học: (1) planner tools tối thiểu (add_node/add_edge/finish_graph), (2) validate-then-run, (3) single RunBudget, (4) eval structural (required/forbidden tools, bounds, substrings — không assert transcript).
- Acceptance: planner build graph 5 nodes đúng type/port; graph invalid bị builder từ chối kèm errors; budget cạn dừng sạch với ProviderStop.

### 3.18 Character / voice / music nodes — VERIFIED REAL

- Source: `elevenlabs-nodes` (TTS), `minimax-nodes` (TTS/music/image/video), `higgsfield-nodes`, `audio-nodes` (DSP/edit), `video-nodes`, entity library + media analysis tool surfaces (`agents/docs/tool-surfaces.md`: script voicing, storyboard rendering, media analysis, timeline preview).
- License: REFERENCE ONLY. Acceptance: voice-lock test phân loại mọi node dispatch sang plugin (pattern `PLUGIN_SPEECH_NODE_TYPES` bên nodaro tương tự).

### 3.19 Batch execution — VERIFIED REAL

- Source: `ParallelTaskExecutor`, execution levels trong kernel (nodes cùng level chạy song song), `JobConcurrencyQueue` (cap per-client).
- License: REFERENCE ONLY. Acceptance: N items batch chạy song song đúng cap; 1 item fail không giết cả batch (ghi `null`/error per-item như pattern nodaro `ad-creative-analysis.ts`).

### 3.20 Artifact history — VERIFIED REAL

- Source: `asset-services`, `workflow-services`, `project-services`, `search-services`, `models` (Drizzle SQLite/Postgres), `storage` (local/S3/Supabase), generations (`generations list/get/await/cancel/reconcile/sweep`).
- License: REFERENCE ONLY. Acceptance: mọi run ghi generation record + receipt; asset resolve qua locator (không URL thô).

### 3.21 Undo/redo — VERIFIED REAL

- Source: `web/src/stores/temporal.ts` (middleware undo/redo chuẩn cho stores; `stores/AGENTS.md`), `persist` middleware cho settings.
- License: REFERENCE ONLY. Acceptance: undo history tách khỏi save queue (không undo nhầm lệnh save).

### 3.22 Graph persistence — VERIFIED REAL

- Source: `models` + `database-sqlite`/`database-postgres` (Drizzle, migration sinh tự động), workflow CRUD (`/api/workflows`), project folders (`Workspace` abstraction: local dir hoặc object-storage prefix; run files qua `context.workspace`, `.nodetool/` reserved).
- License: REFERENCE ONLY. Acceptance: graph save/load round-trip; migration sinh từ schema (không viết tay).

## 4. Khả năng tương thích Miro (Next.js FE + FastAPI BE)

| Lớp Miro | Dùng gì từ nodetool (ý tưởng) | Ghi chú |
|---|---|---|
| Next.js canvas | ReactFlow + mapping layer + temporal undo + media-src boundary | Viết mới, không copy component |
| FastAPI runner | DAG levels, per-client concurrency cap, AbortSignal cancel, generation seam | Viết mới bằng Python; tham khảo logic |
| Node SDK Miro | decorator+registry+validation+pack admit | Định nghĩa vocabulary port riêng |
| AI assistant | planner tools (add_node/add_edge/finish) + validate-then-run + RunBudget | Áp vào agent Miro hiện có |
| Secrets | master-key + prefix-gate + serialize-exclusion | Dùng KMS/secret manager của Miro hạ tầng |
| Nối Creative→Automation | app-export/published snapshot pattern: Creative publish version bất biến → Automation trigger consume | Chi tiết xem báo cáo nodaro (Creative→Automation là thế mạnh nodaro) |

## 5. Kết luận phân loại license

- **Toàn repo nodetool: LICENSE RESTRICTED / REFERENCE ONLY (AGPL-3.0).** Không module nào được DIRECT CODE REUSE hay ADAPT WITH ATTRIBUTION vào Miro closed-source.
- Dependency cần audit thêm: transitive npm deps của các package định học; model weights license riêng.
- Bằng chứng đọc: `LICENSE.txt` (dòng 1-60, AGPL preamble + §13 network clause được paraphrase trong ARCHITECTURE/docs), `packages/AGENTS.md`, `packages/agents/AGENTS.md`, `packages/node-sdk/AGENTS.md`, root `AGENTS.md`, và source các file liệt kê ở §3.
