# Noder — Báo cáo nghiên cứu source (REPORT-C)

- **Repo:** `C:\Miro\repos\workflow\noder`
- **Commit đã pin:** `c98add7fcf9cbc1c5955ca88a295a0e19d37e248` (đã xác minh `git rev-parse HEAD`)
- **Ngôn ngữ/viết tắt trong báo cáo:** FE = frontend, BE = backend
- **Nguyên tắc:** mọi capability dưới đây đều đối chiếu trực tiếp source tại commit pin; không copy nhận định từ README khi chưa thấy code.

## 1. Tổng quan

Noder là canvas node-based chạy AI generation (Vite + React 18 + ReactFlow 11 + Zustand + Zod), desktop-first qua **Tauri 2**. Thực thi thật qua 2 provider chính:

- **Replicate** (image/video/audio/upscale + một số text model) — FE gọi qua **Tauri `invoke` proxy** (`replicate_create_prediction`, `replicate_get_prediction`, …), key nằm ở BE Tauri.
- **OpenRouter** (text/LLM, có hỗ trợ multimodal image) — FE `fetch` trực tiếp với `Bearer` key.
- **fal.ai** — chỉ dùng cho **model listing** (`api/fal.ts`), không thấy execution path qua fal trong `workflowExecutor.ts`.

Điểm mạnh nhất để tái dùng cho Creative Workflow của Miro: **chip = prompt variables** (`__CHIPID__`), **schema-driven dynamic params** (fetch OpenAPI schema của model Replicate rồi tự map input), **templates có sẵn** (character sheet, product photography), **gallery + compare**, **DAG executor có parallel/partial/retry**, **AI-assisted graph editing** (tool registry cho assistant), **undo/redo nén + patch**, **BYOK đa provider**.

Điểm yếu: toàn bộ persistence/execution gắn Tauri (`invoke`, `localStorage`, plugin-sql) — khi mang sang Miro (Next.js FE + Python FastAPI BE) bắt buộc adaptation ở lớp transport, giữ nguyên được logic thuần (DAG, mapping, validation, templates).

## 2. Cây thư mục liên quan (đã đọc)

```
src/
  nodes/
    nodeSchemas.ts          # 7 node definitions + zod schema + defaults
    index.tsx               # nodeCreators, nodeTypes registry
    core/                   # AudioNode.tsx, ... (đọc mẫu AudioNode)
  utils/
    workflowExecutor.ts     # executeWorkflow: DAG + provider routing + polling + cleanup
    workflowRunner.ts       # buildDependencyGraph, topologicalSort, getNodeInputs, runSingleNode
    workflowTemplates.ts    # 12 templates + validate/get/apply
    workflowSchema.ts / workflowHelpers.ts / workflowId.ts
    replicateSchemaCache.ts # fetchModelSchema, normalizeSchema, getInputMapping, buildReplicateInput
    replicateModelListCache.ts / replicateFiles.ts / replicateModelCache (fal) / openrouterModelCache / openrouterClient.ts
    handleValidation.ts     # validateEdges, getHandleInfo
    assistantTools.ts       # TOOL_REGISTRY (11 tools)
    assistantToolExecutor.ts# createToolExecutor (thực thi tools lên graph)
    assistantPrompt.ts
    database.ts             # persistence qua @tauri-apps/plugin-sql (SQLite)
    layoutEngine.ts         # dagre layout (@dagrejs/dagre)
    connectionHints.ts      # gợi ý kết nối
    eventBus.ts             # emit/nodeContentChanged dispatch output
    errorLogger.ts / logger.ts / appFeedback.ts
    snapshotDiff.ts / schemaFieldBuilder.ts
    createNode.ts           # sortNodesForReactFlow (group support)
  stores/
    useWorkflowStore.ts     # nodes/edges/viewport/outputs/templates/history snapshot
    useExecutionStore.ts    # processing/failed/resume/progress/timings
    useSettingsStore.ts     # BYOK 6 keys + providers + defaults, persist Tauri + localStorage
    useUIStore.ts
  api/
    replicate.ts            # create/get/poll/run prediction, upload/delete file, retry+backoff (qua invoke)
    openrouter.ts           # chatCompletion trực tiếp, timeout + AbortSignal + retry
    fal.ts                  # listModels/listImageModels/... (listing only)
    settings.ts             # load/save settings qua invoke, provider↔key mapping
    workflows.ts
  hooks/
    useDragAndDrop.tsx      # Tauri drag-drop: ảnh → media node; JSON → load workflow
    useUndoRedo.ts          # undo/redo (immer freeze + lz-string + fast-json-patch)
    useEdgeHandling.test.ts / useAssistantMessages.ts / useAssistantModel.ts / ...
  components/
    gallery/                # GalleryThumbnails/GridView/ListView/CompareView/Header/Shortcuts/EmptyState + types.ts
    OutputGallery.tsx        # gallery chính, phân trang 20 items
    CustomEdge.tsx / BaseNode.tsx / ConnectionHintOverlay.tsx / HelperLines.tsx
    ExecutionDock.tsx / ErrorRecoveryPanel.tsx / ValidationErrorsPanel.tsx
    AssistantPanel/ (index, MessageDisplay, MessageComposer, ModelPickerPanel)
    SettingsModal/ (tabs: ApiKeys, Models, General, Appearance, Workflow, Updates)
    SettingsModelPicker.tsx / ReplicateModelPicker.tsx / SchemaForm.tsx
    NodeSettingsPopover.tsx / NodeInspectorPanel.tsx / NodeSelector.tsx
    ImageNodePreview.tsx / ImagePreviewStrip.tsx / VideoNodePreview.tsx / TextNodePreview.tsx
    Sidebar/ (index, TemplatesPopover, TemplateCard, WorkflowsPopover, WorkflowItem)
  context/WorkflowContext.tsx
  constants/handleTypes.ts / providerIcons.tsx / themes.ts / app.ts
src-tauri/                 # Tauri commands: replicate_*, load/save_settings, file IO (đọc tên command qua invoke; chưa đọc sâu Rust)
```

## 3. Inventory capability (file/function — completeness — real vs mock)

### 3.1 Canvas & nodes

| Capability | Source | Completeness | Real/Mock |
|---|---|---|---|
| Canvas ReactFlow | `App.tsx`, `stores/useWorkflowStore.ts` (`setNodes/addNode/updateNodeData/removeNode/applyNodeChanges`, `loadWorkflow/clearWorkflow`) | Cao — CRUD đầy đủ, viewport persist | Real (ReactFlow 11 runtime) |
| Node components 7 loại | `nodes/nodeSchemas.ts` (`textDefinition/imageDefinition/upscalerDefinition/videoDefinition/audioDefinition/chipDefinition/mediaDefinition`, `NODE_SCHEMAS`, `parseNodeData` zod) + `nodes/index.tsx` registry | Cao — schema + defaults + zod parse | Real |
| Ports/handles + typed data | `constants/handleTypes.ts` (`HANDLE_TYPES`: TEXT/IMAGE/VIDEO/AUDIO + `getHandleColor`, `areTypesCompatible`) | Cao | Real |
| Connection validation | `utils/handleValidation.ts` (`validateEdges`, `getHandleInfo`, `EdgeValidationError`); executor gọi lại `validateConnectedInputs` theo schema model | Cao — 2 lớp (graph + schema) | Real |
| Drag/drop | `hooks/useDragAndDrop.tsx` — Tauri `drag-drop` event: ảnh → tạo `media-*` node qua `read_file_as_base64`/`save_uploaded_file`; JSON → reconstruct workflow | Trung bình — gắn Tauri event, không phải HTML5 DnD thuần cho palette | Real (Tauri-only) |
| Grouping | `utils/createNode.ts` (`sortNodesForReactFlow` parent-first) + `useWorkflowStore.removeNode` bóc children khi xóa group; node `type:'group'` | Trung bình — group container cơ bản, không thấy group styling/logic riêng sâu | Real (cơ bản) |
| Pan/zoom | ReactFlow built-in + `HelperLines.tsx`, minimap/controls trong App | Cao (kế thừa ReactFlow) | Real |
| Node previews | `ImageNodePreview/VideoNodePreview/TextNodePreview/ImagePreviewStrip`, gallery `useLocalFileConverter` | Cao | Real |
| Model selector | `ReplicateModelPicker.tsx`, `SettingsModelPicker.tsx`, `SettingsModal/tabs/ModelsTab.tsx` + caches (`replicateModelListCache`, `falModelCache`, `openrouterModelCache`, `openrouterClient`) | Cao — list/search/cache theo provider | Real (listing API thật) |
| Dynamic params | `replicateSchemaCache.ts` (`fetchModelSchema` qua `invoke replicate_get_model`, `normalizeSchema` resolve `$ref/allOf/anyOf`, `getInputMapping` phân loại text/image(style_reference/img2img/primary)/video/audio/mask, `buildReplicateInput`) + `SchemaForm.tsx` render form từ schema | Cao — điểm khác biệt lớn nhất của Noder | Real |
| Reference images | Media node (`mediaDefinition`, `replicateFiles.ts` upload/delete, `replicateUrl` trong executor `executeNode` case `media`); `collectInputsByType` gom image/video/audio inputs | Cao cho img2img/style_reference; **inpainting/mask cố ý chưa implement** (comment trong code + `validateConnectedInputs` warn) | Real (trừ inpainting = chưa có) |

### 3.2 Generation & job lifecycle

| Capability | Source | Completeness | Real/Mock |
|---|---|---|---|
| Text generation | `workflowExecutor.executeTextNode` — routing `getModelProvider` (OpenRouter set vs Replicate owners) → `runOpenRouterCompletion` (system prompt, temperature, maxTokens, multimodal image) hoặc Replicate path | Cao | Real |
| Image generation | `executeImageNode` — schema fetch + `validateConnectedInputs` + `buildReplicateInput`, fallback thủ công khi schema fail | Cao | Real |
| Video generation | `executeVideoNode` — hỗ trợ image/video fallback URL, `maxAttempts: 300` | Cao | Real |
| Audio generation | `executeAudioNode` — text-only, `maxAttempts: 180` | Cao | Real |
| Upscale | `executeUpscalerNode` (default `nightmareai/real-esrgan`) | Cao | Real |
| Save media | `executeSaveMediaNode` → `invoke download_and_save_file` | Cao (Tauri-only) | Real |
| Polling | `replicate.ts pollPrediction` + executor `pollPrediction` — 1s interval, default 120 attempts, `onProgress` mỗi 10 attempts | Cao | Real |
| Cancellation | `ExecuteWorkflowOptions.shouldStop` kiểm tra mỗi layer + mỗi node; `AbortSignal`/timeout trong `fal.ts`/`openrouter.ts`; poll Replicate không abort giữa chừng (chờ layer xong) | Trung bình — stop hợp tác, không cancel prediction phía server | Real (mềm) |
| Parallel execution | `executeWorkflow` chạy từng topological layer, `Promise.all` trong layer | Cao | Real |
| Partial execution | `runSingleNode` (chạy subgraph upstream) + `skipNodeIds` + `initialNodeOutputs` (cache) trong `executeWorkflow` | Cao | Real |
| Regenerate/variations | `numOutputs` (1–4) trong image schema; rerun node/layer; gallery compare để chọn variation. Không có nút "variations" chuyên dụng | Trung bình | Real (gián tiếp) |
| Artifact history | `useWorkflowStore.workflowOutputs` + `OutputGallery` + `utils/database.ts` (SQLite qua plugin-sql) | Cao (FE) / BE SQLite chưa đối chiếu sâu | Real |
| Undo/redo | `hooks/useUndoRedo.ts` — immer `freeze`, `lz-string` nén >100KB, `fast-json-patch` diff, full snapshot mỗi 10 ops, profiling DEV | Cao | Real |
| Graph persistence | `loadWorkflow`/`clearWorkflow`, localStorage `noder-nodes/edges`, `workflowSchema.ts`, Tauri file save (`download_and_save_file`), JSON drag-drop import | Cao (local) | Real |
| Templates | `workflowTemplates.ts` — 12 templates (`character-concept-sheet`, `product-photo-suite`, `editorial-photo-series`, `storyboard-sequence`, `animation-keyframes`, …), `validateTemplates`, `getTemplateById`, `applyTemplate` (tự tính node size theo aspect) | Cao | Real (static JSON) |
| AI-assisted graph editing | `assistantTools.TOOL_REGISTRY` 11 tools + `assistantToolExecutor.createToolExecutor` (create/connect/validate/run/get_state/get_node/get_outputs/update/delete/clear) + `AssistantPanel` | Cao — write tools có `TOOL_RISK` phân cấp | Real (cần OpenRouter key) |
| Batch execution | Không thấy batch runner chuyên dụng (chỉ parallel trong 1 workflow + templates fan-out qua chip) | Thiếu | N/A |

### 3.3 Trọng tâm Noder

- **Character references:** pattern **chip-driven** — `chip-character`/`chip-style`/`chip-environment` + `replaceChipPlaceholders` (`__CHIPID__`, case-insensitive) trong `workflowExecutor.ts:418-467`; templates `character-concept-sheet`, `storyboard-sequence`, `animation-keyframes`. Không phải embedding/LoRA — là **prompt-variable consistency**, đơn giản mà hiệu quả, dễ port.
- **Prompt variables:** node `chip` (`chipId`/`content`, `nodeSchemas.ts:547-584`) + runtime `collectChipValues` (ưu tiên input edge hơn node data) + thay thế trong prompt/negativePrompt/text inputs. Đây là module **DIRECT REUSE** tốt nhất.
- **Reusable templates:** `workflowTemplates.ts` (12 cái, có `validateTemplates` test) + `applyTemplate`; product photography: `product-photo-suite`, `editorial-photo-series`, `brand-campaign-mixed`. Template là static data → port thẳng sang Miro dưới dạng seed JSON.
- **Output gallery + compare:** `OutputGallery.tsx` (phân trang 20, grid/list/compare modes) + `gallery/GalleryCompareView.tsx` (side-by-side image/video/audio/text + info panel + swap) + `GalleryThumbnails/Header/Shortcuts`. So sánh kết quả = **real**, là mảnh ghép Freepik-Spaces còn thiếu ở nhiều repo.
- **BYOK:** `useSettingsStore.ts` 6 keys (openai/openrouter/anthropic/replicate/fal/gemini) + Ollama/LMStudio URLs; `api/settings.ts` ánh xạ provider→key (`load_settings`/`save_settings` qua Tauri, key không vào localStorage — chỉ UI prefs được persist local); `fal.ts` gắn `Key`, `openrouter.ts` gắn `Bearer`. Pattern tốt: **secret ở BE, FE chỉ giữ UI state**.

## 4. Reusable file/module map (sang Miro)

| Module Noder | Vị trí Miro đề xuất | Cách dùng |
|---|---|---|
| `utils/workflowRunner.ts` (DAG thuần, không Tauri) | `apps/backend/.../dag.py` hoặc giữ TS ở BE Node worker | Port logic `buildDependencyGraph/topologicalSort/getNodeInputs/runSingleNode` — thuần, không dính Tauri |
| `utils/handleValidation.ts` + `constants/handleTypes.ts` | FE `apps/web/.../creative/` (adapt type system) | Giữ nguyên ý tưởng 2 lớp validate (graph + schema) |
| `utils/replicateSchemaCache.ts` (`normalizeSchema/getInputMapping/buildReplicateInput`) | BE Python (port) | Giá trị lớn nhất: dynamic params cho mọi model Replicate; viết lại bằng Pydantic |
| Chip prompt variables (`replaceChipPlaceholders/collectChipValues` + `chipDefinition`) | FE + BE | Copy ý tưởng + tests; MIT cho phép copy code có attribution |
| `workflowTemplates.ts` (data + `validate/apply`) | BE seed + FE template picker | Chuyển thẳng thành JSON seed, viết lại `applyTemplate` theo ReactFlow/@xyflow của Miro |
| `assistantTools.ts` + `assistantToolExecutor.ts` | FE/BE Miro (AI edit) | Adapt tool registry theo graph API của Miro; giữ phân cấp `TOOL_RISK` |
| `hooks/useUndoRedo.ts` | FE Miro | Copy được (immer/lz-string/fast-json-patch đều MIT) |
| `components/gallery/*` + `OutputGallery.tsx` | FE Miro (adapt CSS/Tactile DS) | Copy structure, viết lại style theo Design System Miro |
| `stores/useExecutionStore.ts` (resume/retry/downstream) | BE job state machine | Port `prepareResumeState/getDownstreamNodeIds` sang Python |
| `api/*` + `stores/useSettingsStore.ts` | Tham khảo | **Không copy** transport Tauri; chỉ học pattern BYOK (secret ở BE) |
| `useDragAndDrop.tsx` | Tham khảo | Viết lại bằng HTML5 DnD web thuần |

## 5. License verdict

- **LICENSE Noder tại commit pin: MIT** (`Copyright (c) 2024 noder contributors`) — đã đọc trực tiếp file.
- `package.json`: `"license": "MIT"`. Dependencies quan sát: `reactflow@11`, `zustand`, `zod`, `immer`, `lz-string`, `fast-json-patch`, `@dagrejs/dagre`, Tauri plugins — đều là họ permissive (MIT/Apache-2.0/BSD), **không thấy GPL/AGPL/Copyleft** trong dependency trực tiếp. (Khuyến nghị chạy `license-checker`/`cargo deny` lúc tích hợp để bắt transitive deps.)
- Phân loại module:
  - **DIRECT CODE REUSE (giữ attribution MIT):** `workflowRunner.ts`, chip utils, `workflowTemplates.ts` (data), `assistantTools.ts` (registry shape), `useUndoRedo.ts`, gallery components.
  - **ADAPT WITH ATTRIBUTION:** `workflowExecutor.ts` (thay `invoke` → gọi FastAPI), `replicateSchemaCache.ts` (port sang Python), stores (thay Tauri persist → API), `useDragAndDrop` (viết lại web DnD).
  - **REFERENCE ONLY:** `src-tauri/` (Rust), `api/settings.ts` transport, CSS hiện tại (Miro có Tactile DS riêng).
  - **LICENSE RESTRICTED:** không phát hiện.
  - **NOT SUITABLE:** inpainting/mask path (chưa implement — đừng hứa tính năng này).

## 6. Đề xuất tích hợp Miro (FE Next.js + BE FastAPI)

1. **BE (`apps/backend`):** port `workflowRunner` → module DAG Python (topo sort + layers + cycle error); port `replicateSchemaCache` → service fetch/cache OpenAPI schema Replicate (cache Redis/DB, refresh TTL); job runner theo `executeWorkflow` (layer-parallel `asyncio.gather`, `skip/cached/continueOnError`, `shouldStop` → cancel flag trong DB); secrets BYOK/user-key lưu BE (vault/env), không trả ra FE — học `settings.ts`.
2. **FE (`apps/web` — tuân Tactile DS):** node graph dùng `@xyflow/react` (đã là dep của open-canvas, MIT); chip node + `__VAR__` substitution; template picker seed từ `workflowTemplates.ts`; gallery 3-mode (grid/list/compare) viết lại bằng `Tactile*` components; undo/redo copy `useUndoRedo`; assistant edit tools adapt từ `TOOL_REGISTRY`.
3. **Contract:** `contracts/render.json`-style — thêm `creative-job` endpoints: create/poll/cancel/retry + schema endpoint cho dynamic params.

## 7. Missing requirements (Noder không có → Miro phải tự làm)

- Batch execution đa job hàng loạt; cancel prediction phía server (chỉ soft-stop); inpainting/mask; collaboration realtime; version diff UI cho graph; cost/quota tracking; moderation/filter; audio timeline editing; video first/last frame (có ở open-canvas, không ở noder); 3D staging (có ở open-canvas).

## 8. Acceptance tests cần có (khi port)

- [ ] DAG: cycle → error liệt kê đúng node (unit từ `topologicalSort`).
- [ ] `getNodeInputs` gom multi-edge thành array đúng handle.
- [ ] Chip substitution: `__CHARACTER__`/lowercase/missing chip giữ nguyên placeholder, không crash.
- [ ] Schema mapping: model có `style_reference` + array → input build đúng; model chỉ-inpainting → warn + bỏ qua ảnh đúng như `validateConnectedInputs`.
- [ ] Executor: layer parallel, `skipNodeIds`/`initialNodeOutputs` (resume), `continueOnError`, `shouldStop` dừng mềm.
- [ ] Poll: success/failed/canceled/timeout mapping đúng output type (text join array; media lấy phần tử đầu).
- [ ] Templates: `validateTemplates()` 0 issues; `applyTemplate` tính size đúng aspect.
- [ ] Assistant tools: `workflow_clear` đòi `confirm:true`; unknown tool → error; validate báo đúng edge sai.
- [ ] Undo/redo: 10 ops → full snapshot; redo stack clear sau edit mới.
- [ ] Gallery compare: render đủ 4 media types + swap + paginate.
- [ ] Secret: key không xuất hiện trong localStorageFE bundle/log (test `settings` partialize).
