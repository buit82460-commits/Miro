# CREATIVE-WORKFLOW-RESEARCH-CONSOLIDATION — Workflow 02 Miro

- Ngày: 2026-11-28. Phạm vi: pha 1 (Vibe Workflow, HeliosGen, BeatDesign) + pha 2 (Noder, Open Canvas, NodeTool, Nodaro).
- Commits đã pin: vibe-workflow `121bde4`, heliosgen `99dd5b1`, beatdesign `174e652`, noder `c98add7`, open-canvas `a4d7e77`, nodetool `6b73fe7`, nodaro `d64b4aa3` (shallow).
- Phương pháp: 4 agent độc lập đọc source thật, không sửa Miro, không API key thật, không API trả phí.
- Báo cáo chi tiết: `repos/workflow/research/` (REPORT-A/B/C/D + LICENSE-VERDICT-B.md).

## 1. Feature comparison (Freepik Spaces parity)

| Tính năng | Vibe Workflow (MIT ✅) | HeliosGen (⚠️ NO LICENSE) | BeatDesign (Apache-2.0 ✅) | Kết luận cho Miro |
|---|---|---|---|---|
| Canvas infinite / pan-zoom | React Flow v11, đầy đủ | XYFlow v12, hiện đại nhất | XYFlow v12 + adapter, đầy đủ | Dùng XYFlow v12 (pattern Helios/Beat), KHÔNG dùng v11 của Vibe |
| Node components + preview | 7 node + preview + outputHistory | 8+ node + lightbox + ratio detect | Generation/asset/text/group cards + status pill | Kết hợp: khung node Vibe + preview Beat + GroupNode Helios (viết lại) |
| Ports + connection validation | Typed handles + `isValidConnection` chặt nhất cho DAG thực thi | Validation theo model (14 image-edges, handles từng model) | Edges chỉ visual organization, validation là document invariant | DAG thực thi: học Vibe + Helios; reference graph: học Beat |
| Drag/drop, grouping | DnD có; grouping KHÔNG có | DnD + GroupNode resize 8 hướng | Group/folders + organization-panel, có test | Grouping: port Beat (organization) + GroupNode pattern Helios |
| Model selector + dynamic params | List tĩnh + schema động qua muapi | `modelConfig.ts` single-source-of-truth (tốt nhất) | Logical modelId + effect-registry gắn BeatAPI | Pattern Helios (viết lại list model theo provider Miro) |
| Image/Video/Text gen | Real qua muapi.ai proprietary | Real 3 backend (Kie/Azure/Codex) | Real qua BeatAPI (trả phí) + mock-adapter | Miro tự implement adapter; học interface Beat + branching Helios |
| Audio generation | Có node (qua muapi) | Chỉ audio reference, KHÔNG gen | Timeline audio filter, không gen node | Miro tự xây audio-gen sau |
| API key management | `MU_API_KEY` env duy nhất, sơ khai | Per-deploy key trong SQLite + UI | Keys mã hóa SQLite + precheck-intent-upload | Port pattern Beat (mã hóa + precheck), per-user key Miro |
| Job lifecycle / polling / SSE | Polling setInterval (leak, không clear) | Poll 2 lớp 3s/timeout 12p + SSE `job-stream` | Submit + poll task + receipt bounded | Mẫu Helios (poll→settle 3 nơi) + envelope Beat |
| Cancellation | KHÔNG có | Client flag, không hủy vendor-side | Không DAG cancel | Miro tự xây cancel 2 lớp (client + provider cancel khi hỗ trợ) |
| Parallel / partial / batch | Không (vendor quyết) | Waves song song + scope subset (tốt nhất) | Atomic multi-op ≤500, không scheduler | Execution engine: reimplement `executor.ts` waves (KHÔNG copy file) |
| Regenerate / variations | Run lại; không variation grid | Count/seed có, không grid UI | Takes + rollback, không compare UI | Miro tự xây compare grid trên Takes |
| Artifact history / gallery | Per-node history (vendor-side) | SQLite generations + gallery + dedupe hash (tốt nhất local) | Bounded history + receipts (không audit vĩnh viễn) | Schema DB học Helios, port sang SQLAlchemy; audit vĩnh viễn tự xây |
| Undo/redo | KHÔNG có | Snapshot 50 (hoàn chỉnh) | Client snapshot 50, không kernel-level | Pattern snapshot 50, Miro gắn vào kernel revision |
| Graph persistence | Lưu ở muapi cloud | 3 lớp (zustand + debounce PUT + server) | Kernel persist + CAS retry + idempotency (tốt nhất BE) | BE: envelope Beat; FE autosave: debounce Helios |
| Templates | Publish/template qua muapi | Starter + portable zip export (tốt nhất) | Không nổi bật | Portable zip: reimplement (không copy asset/prompt UGC Helios) |
| Canvas→Editor handoff | VideoCombiner node | Không | `buildTimelineCanvasCard` + batch clips + deep-link (tốt nhất) | Port Beat, ưu tiên cao nhất |
| AI điều khiển canvas | Architect-chat (vendor LLM) | Chat sinh text, không sửa graph | MCP 38 tools, incremental apply, cấm full replace | Kiến trúc Beat (1 kernel, 2 mặt UI+MCP) |
| 3D Director / camera | Không | Không | Không | OPEN-CANVAS (MIT ✅): `director-stage/*` R3F + capture→upload→reference — DIRECT REUSE | Noder: prompt-variable consistency qua chip + templates (MIT ✅, DIRECT REUSE); Open Canvas pipeline giữ identity qua reference — DIRECT REUSE 3D (khâu AI giữ identity vẫn cần kiểm chứng như bạn nói) |
| Prompt variables | Không | Không | Không | **NODER (MIT ✅): chip `__CHIPID__` + `replaceChipPlaceholders` — DIRECT REUSE tốt nhất** | Bù đắp đúng khoảng trống pha 1 |
| Character reference | Không | Không | Không | **NODER (MIT ✅): `character-concept-sheet` + chip-character/style/environment; NODARO: character-training + reference-sheet pipeline (RESTRICTED, học ý tưởng)** | Noder port thẳng seed JSON; Nodaro học pipeline tổng |
| Templates | Publish/template qua muapi | Starter + portable zip (tốt nhất) | Không nổi bật | **NODER (MIT ✅): 12 templates (character sheet, product suite, editorial, storyboard, animation-keyframes) + `validate/apply` — DIRECT REUSE** | Chuyển thẳng seed JSON, viết lại apply theo XYFlow Miro |
| Gallery + compare | Per-node history (vendor-side) | SQLite generations + gallery + dedupe (tốt nhất local) | Bounded history + receipts | **NODER (MIT ✅): `OutputGallery` grid/list/compare + `GalleryCompareView` side-by-side 4 media types — DIRECT REUSE structure** | Mảnh Freepik-Spaces còn thiếu ở pha 1 |
| Schema-driven dynamic params | List tĩnh + schema động qua muapi | `modelConfig.ts` static (tốt) | Logical modelId | **NODER (MIT ✅): `replicateSchemaCache` fetch OpenAPI schema → `normalizeSchema/getInputMapping/buildReplicateInput` — port sang Python, giá trị lớn nhất** | Kết hợp modelConfig Helios (static) + schema fetch Noder (động) |
| DAG executor | Không (vendor quyết) | Waves song song (reimplement) | Atomic multi-op, không scheduler | **NODER (MIT ✅): `workflowRunner` topo+layers+cycle + `executeWorkflow` layer-parallel + partial/resume/retry + soft-stop — DIRECT REUSE/ADAPT** | Executor hoàn chỉnh nhất trong 7 repo; Helios waves viết lại làm cross-check |
| Undo/redo | KHÔNG có | Snapshot 50 (reimplement) | Client snapshot 50 | **NODER (MIT ✅): immer + lz-string + fast-json-patch diff, snapshot mỗi 10 ops — DIRECT REUSE** | Copy được (deps đều MIT) |
| BYOK / secrets | `MU_API_KEY` sơ khai | Per-deploy SQLite + UI | Mã hóa + precheck-intent | **NODER: key ở Tauri BE, FE không giữ secret (pattern tốt); NODAR0: credential-gate + server-only keys + machine-limit (RESTRICTED, học ý tưởng); NODETOOL: master-key + prefix-gate + serialize-exclusion (AGPL, học ý tưởng)** | Quy tắc chung: secret chỉ resolve ở BE/provider layer; FE không log/bundle key |
| AI điều khiển canvas | Architect-chat (vendor LLM) | Chat sinh text, không sửa graph | MCP 38 tools, incremental-only | **NODETOOL (AGPL ⛔): GraphBuilder + CodeAct + validate-then-run + RunBudget + eval structural — REFERENCE ONLY, học 4 nguyên tắc (planner tools tối thiểu, validate-then-run, single budget, eval không assert transcript)** | Kết hợp planner tự do (nodetool) + use-case guided (nodaro) cho creator phổ thông |
| Storyboard / timeline / sketch | VideoCombiner node | Không | Timeline 2 path + render commit | **NODETOOL (AGPL ⛔): storyboard recast/plan tách IO, timeline pure math + headless capture, sketch image-document — học tách derivation/render; NODAR0: script→shots→scene→render-final + EDL + editor modals per-task — REFERENCE ONLY** | Miro tự xây, học nguyên tắc tách lớp |
| Scheduling / webhooks | Không | Không | Không | **NODAR0 (RESTRICTED, học ý tưởng): claim-before-enqueue + retry sweep + multi-env ownership; webhook token-in-URL + dispatcher pool + HMAC; NODAR0 SDK `client/shared/cli` Apache-2.0 ✅ — DIRECT REUSE làm mẫu SDK** | Đối chiếu khi Automation Workflow cần; Creative→Automation qua snapshot + trigger 2 chiều |
| Publishing / Creative→Automation | Không | Không | Không | **NODAR0 (RESTRICTED, học ý tưởng): published snapshot bất biến (version) + view-link read-only + component-execute + resume; NODETOOL: app-export snapshot pattern** | Pattern: Creative publish v1 → Automation consume v1 |
| Provider interface / billing seam | 1 vendor hard-code | 3 backend branching | base-adapter + registry | **NODETOOL (AGPL ⛔): `context.callProviderEndpoint/uploadProviderMedia`, cấm retry non-idempotent POST sau bill, terminal poll states tập trung, SSRF hardening inet_aton — học nguyên tắc; NODAR0: credit lifecycle + deterministic retry + alternate-route failover — học ý tưởng** | BE Miro viết 1 generation seam duy nhất: receipt/cost/prediction + idempotency |

## 2. Actual implementation inventory (tinh gọn)

- Vibe (`packages/workflow-builder/src/components/`): `NodeFlow.jsx` (~2900 dòng, canvas+validation+poll+save/run), `Text/Image/Video/Audio/Api/PromptConcate/VideoCombiner.jsx`, `RenderField/RenderApiField.jsx`, `utility.jsx` registry, `ChatWidget.jsx`, `useGenerationCost.jsx`. Server chỉ thin proxy muapi.
- HeliosGen (REFERENCE ONLY): `lib/executor.ts`, `usePipelineRunner.ts`, `modelConfig.ts`, `kieJobPoller.ts`, `jobStore/jobEvents.ts`, `store.ts` (undo/spaces), `useSpaceSync.ts`, `export/import/makeZip.ts`, `guest/db.ts+sqlite.ts`, `app/api/*`, `components/WorkflowCanvas.tsx + nodes/*`.
- BeatDesign (ADAPT): `core/commands/*`, handoff, `core/editor/*`, assets, `core/organization/*`, `mcp/*`, adapters.
- Noder (MIT ✅ DIRECT/ADAPT): `utils/workflowRunner.ts` (DAG thuần), `workflowExecutor.ts`, `replicateSchemaCache.ts`, chip prompt-variables, `workflowTemplates.ts` (12 templates), `assistantTools.ts + assistantToolExecutor.ts`, `useUndoRedo.ts`, `components/gallery/* + OutputGallery.tsx`, `useExecutionStore.ts` (resume/retry).
- Open Canvas (MIT ✅ DIRECT/ADAPT): `director-stage/*` (toàn bộ 3D), `actions/captureScreenshot.ts`, `CanvasNodes.tsx` (ReferenceGrid/frame slots), `lib/sjolt.ts` (request builders), `types/canvas.ts`.
- NodeTool (AGPL ⛔ REFERENCE ONLY toàn repo): node SDK contract, port type-system, generation seam, SSRF hardening, job queue, GraphBuilder/CodeAct, storyboard/timeline math, pack trust model — chỉ học ý tưởng, cấm copy.
- Nodaro (RESTRICTED trừ 3 packages SDK Apache-2.0 ✅): claim-before-enqueue scheduling, webhook dispatcher + HMAC, published snapshot + view-link, credential-gate, credit lifecycle, MCP per-request isolation, use-case guided copilot — học ý tưởng; `@nodaro/sdk/shared/cli` làm mẫu SDK.

## 3. Best implementation per feature

| Nhu cầu Miro | Nguồn tốt nhất | Cách dùng |
|---|---|---|
| DAG validation thực thi | Vibe `isValidConnection` + Helios per-model validation | Viết lại cho Miro (Helios chỉ tham khảo, không copy) |
| Execution waves song song | Helios `executor.ts` + `usePipelineRunner` | Reimplement, không copy file (license) |
| Model registry động | Helios `modelConfig.ts` pattern | Viết lại danh sách theo provider Miro |
| Job poll→settle | Helios `kieJobPoller` | Adapt pattern theo provider Miro |
| Command kernel + idempotency + CAS retry | BeatDesign `core/commands/*` | ADAPT WITH ATTRIBUTION (Apache-2.0) |
| Canvas→Editor handoff | BeatDesign `buildTimelineCanvasCard` + batch clips | ADAPT, ưu tiên cao nhất |
| Asset boundary + upload intent | BeatDesign `asset-boundary` + `project-asset-transfer` + precheck flow | ADAPT sang `library/` + `storage/` Miro |
| Organization/folders | BeatDesign `core/organization/*` | ADAPT |
| Timeline doc + revision-checked render | BeatDesign `timeline-document` + `render-project-timeline.ts` | ADAPT vào `workers/media` |
| MCP control plane | BeatDesign `mcp/*` (incremental-only) | ADAPT kiến trúc |
| Node UI khung | Vibe nodes + Beat cards | ADAPT, restyle Tactile DS |
| Portable template zip | Helios export/import zip | Reimplement (không copy asset UGC) |
| Prompt variables + character consistency | Noder chip `__CHIPID__` + templates | DIRECT REUSE (MIT, giữ attribution) — seed JSON + substitution |
| DAG executor hoàn chỉnh | Noder `workflowRunner` + `executeWorkflow` | DIRECT REUSE logic thuần / ADAPT transport sang FastAPI |
| Schema-driven dynamic params | Noder `replicateSchemaCache` | Port sang Python (Pydantic), cache Redis/DB |
| Gallery compare | Noder `OutputGallery` + `GalleryCompareView` | DIRECT REUSE structure, viết lại style Tactile |
| Undo/redo nén + patch | Noder `useUndoRedo` | DIRECT REUSE (deps MIT) |
| 3D Director + first/last/multi-ref | Open Canvas `director-stage/*` + `sjolt.ts` builders | DIRECT REUSE 3D (R3F MIT) + port builders sang provider Miro |
| AI planner build graph | NodeTool GraphBuilder/CodeAct (AGPL) | REFERENCE ONLY — tự viết planner tools + validate-then-run + RunBudget |
| Provider seam + billing + SSRF | NodeTool/Nodaro patterns | Tự viết 1 generation seam; học cấm retry sau bill, HMAC webhook, credential-gate |
| Creative→Automation bridge | Nodaro published snapshot + triggers + component-execute | Tự viết: publish version bất biến + webhook/schedule 2 chiều + input-override lock |
| SDK/wire contract mẫu | Nodaro `@nodaro/sdk/shared/cli` (Apache-2.0) | DIRECT REUSE cấu trúc type, không trỏ Nodaro BE |

## 4. License restrictions (bắt buộc đọc)

- **BeatDesign — Apache-2.0 VERIFIED**: được ADAPT với 3 nghĩa vụ (kèm LICENSE, ghi file sửa, giữ attribution), gỡ brand BeatAPI. Tạo `THIRD_PARTY_NOTICES.md` khi port. mediabunny MPL-2.0 chỉ dùng npm dep, cấm fork/sửa. OpenReel + `@xyflow/react` chưa verify từ source → REFERENCE ONLY đến khi check lockfile.
- **Vibe Workflow — MIT VERIFIED**: được ADAPT/DIRECT (theo bảng report A) với điều kiện giữ copyright + permission notice. Chú ý: MIT chỉ bao code; hạ tầng `api.muapi.ai` là proprietary, không có quyền dùng miễn phí.
- **HeliosGen — NOT SUITABLE để copy**: không có file LICENSE, package.json không có trường license, README chỉ ghi 2 chữ "MIT License" (không grant/holder) → mặc định all-rights-reserved. **Chỉ học ý tưởng, viết lại; không copy file nào.** Không copy `templates.ts` asset URL + prompt UGC.
- **Noder — MIT VERIFIED ✅** (`Copyright (c) 2024 noder contributors`, package.json `"license": "MIT"`, deps trực tiếp permissive, không GPL/AGPL): được DIRECT/ADAPT theo bảng report C (giữ attribution). Chạy `license-checker`/`cargo deny` khi tích hợp để bắt transitive deps. Không hứa inpainting/mask (Noder cố ý chưa implement).
- **Open Canvas — MIT VERIFIED ✅** (`Copyright (c) 2026 Open Canvas contributors`, deps next/react/xyflow/three/fiber/drei/zustand đều permissive): được DIRECT (`director-stage/*`, `captureScreenshot.ts`) / ADAPT (CanvasEditor, storage, API routes). Lưu ý: SJolt là dịch vụ trả phí key-gated — execution path cần key + credit thật; **key cấm để localStorage** khi port sang Miro (chuyển xuống FastAPI/vault theo pattern Noder).
- **NodeTool — AGPL-3.0 ⛔ LICENSE RESTRICTED / REFERENCE ONLY toàn repo**: §13 network copyleft — copy dù 1 hàm vào Miro closed-source + deploy sẽ buộc open-source Miro hoặc vi phạm. Chỉ học ý tưởng, không copy quá ~15 dòng liên tiếp, không port cấu trúc 1-1. Đọc/học không trigger AGPL; chỉ copy/phân phối/tích hợp mới trigger.
- **Nodaro — fair-code 4 tầng**: Community (Sustainable Use, ≤3 người nội bộ, cấm SaaS/hosting/embed bán lại) + ee/ (Enterprise, tránh đọc sâu) + `packages/prompts/` FSL (cấm competing use — Miro là competing → không dùng) = **LICENSE RESTRICTED / REFERENCE ONLY**. Ngoại lệ duy nhất: `packages/client|shared|cli` (npm `@nodaro/sdk/shared/cli`) **Apache-2.0 ✅ — DIRECT CODE REUSE làm mẫu SDK/contract** (không trỏ về Nodaro BE). Commit pin thuộc `main` nên phân loại trên áp dụng.
- Quy tắc chung: public repo ≠ được copy. Chạy license scanner trên lockfile khi production hóa.

## 5. Đề xuất tích hợp Miro

- **FE (`apps/web`)**: namespace `creative/` riêng (canvas, editor, assets), tách khỏi Automation Workflow. Canvas XYFlow v12 + nodes (adapt Vibe/Beat) + status pill + preview overlay; **restyle toàn bộ theo Miro Tactile DS** (Helios/Vibe là dark HUD — cấm copy nguyên). Handoff deep-link `?focus=`/`?t=` theo Beat.
- **BE (`apps/backend/src/miro`)**: module kernel mới (port `contracts/schema/executor/persist/conflict-retry` sang Pydantic), routers `creative_canvas/creative_editor/creative_assets` dùng chung `library/` + `storage/`; schema generations/spaces/folders/api_keys (học Helios, port SQLAlchemy); job routes + SSE; render qua `workers/media` với revision-checked commit; MCP stdio+HTTP chung kernel (cấm write DB trực tiếp, cấm full replace).
- **Provider**: interface theo Beat `base-adapter` + Helios branching; implement adapter cho provider Miro chọn; logical modelId; task ghi provider identity chống drift; precheck-intent-upload; per-user key mã hóa.
- **Không reuse**: TanStack Start shell, `beatapi-adapter.ts` upstream, model catalog gắn vendor, Skill definitions rỗng, credential/endpoint key bất kỳ.

## 6. Recommended primary / supporting (cập nhật sau pha 2)

- **Primary: BeatDesign** — kernel + handoff + asset + organization + MCP là khung xương Workflow 02.
- **Supporting 1: Noder (MIT, reuse trực tiếp nhiều nhất)** — DAG executor, chip prompt-variables, 12 templates, gallery compare, schema-driven params, undo/redo: bù đúng mọi lỗ hổng pha 1.
- **Supporting 2: Open Canvas (MIT)** — 3D Director (mảnh độc đáo duy nhất trong 7 repo) + first/last frame + multi-reference + reference UX.
- **Supporting 3: Vibe Workflow** — node UI + DAG validation + single-node run + architect-chat pattern + cost estimation.
- **Patterns only (reimplement, cấm copy): HeliosGen** — executor waves, modelConfig, poller, undo, persistence 3 lớp, zip export, gallery.
- **Design reference (cấm copy code): NodeTool (AGPL) + Nodaro (fair-code)** — planner tools + validate-then-run + RunBudget (nodetool); published snapshot + claim-before-enqueue + webhook/HMAC + credential-gate + cost seam + use-case guided (nodaro); SDK mẫu Apache-2.0 duy nhất được reuse từ Nodaro.

## 7. Minimal implementation sequence

1. Kernel + persistence + tests (envelope, CAS retry, idempotency — port Beat; acceptance: CAS race, replay, full-replace bị từ chối).
2. Asset boundary + nối Library/Storage Miro (precheck→intent→upload; acceptance: asset khác project bị chặn).
3. Canvas read-only + nodes + chip prompt-variables + templates (XYFlow v12, Tactile DS, seed từ Noder; acceptance: render + validate ports + substitution `__VAR__`).
4. DAG executor layer-parallel + partial/resume/retry + soft-stop (port Noder `workflowRunner/executeWorkflow`; acceptance: cycle error, skip/cache, stop mềm).
5. Schema-driven dynamic params (port Noder `replicateSchemaCache` sang Python; acceptance: mapping style_reference/array, warn inpainting).
6. Canvas apply + handoff Editor (batch clips pin Asset — Beat; acceptance: clip không trôi khi output canvas đổi).
7. Gallery grid/list/compare + artifact history (structure Noder; acceptance: 4 media types + swap + paginate).
8. Timeline render revision-checked (acceptance: stale render bị reject + xóa temp).
9. MCP control plane chung kernel + planner tools tối thiểu (học nodetool/nodaro; acceptance: incremental-only, validate-then-run).
10. Provider adapter thật + generation seam (receipt/cost/idempotency, cấm retry sau bill, SSRF check; acceptance: no-double-bill, HMAC webhook).
11. 3D Director route riêng (DIRECT REUSE open-canvas; acceptance: stage→capture→upload→reference chạy khép kín, key ở BE).
12. Creative→Automation bridge (published snapshot version + trigger 2 chiều — học nodaro; acceptance: sửa graph không ảnh hưởng bản publish).

## 8. Ghi chú Freepik parity còn thiếu (cả 7 repo đều không có đủ)

Pixel-frame snapshot, audit trail vĩnh viễn, cancel vendor-side, audio-gen node hoàn chỉnh, collaboration realtime, cost/quota tracking — Miro tự xây. 3D Director: đã có lời giải (Open Canvas). Character consistency: chip-variables (Noder) + reference-sheet pipeline (học Nodaro) — nhưng AI giữ identity tuyệt đối vẫn cần kiểm chứng khi test thật như bạn lưu ý.
