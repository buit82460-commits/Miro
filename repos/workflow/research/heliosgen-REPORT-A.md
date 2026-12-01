# Báo cáo nghiên cứu A — HeliosGen (SegFault42/HeliosGen)

- Commit đã pin: `99dd5b12c05d5e883e03e9c9ea5e8e88120bf273` (đã verify bằng `git rev-parse HEAD`)
- Ngày nghiên cứu: 2026-11-28. Phương pháp: chỉ đọc source, không sửa code, không chạy API trả phí, không dùng API key.
- Kết luận nhanh: HeliosGen là **Next.js + SQLite local-first** có thực thi thật qua Kie.ai (polling, không webhook), pipeline waves song song/tuần tự, undo/redo, grouping, export/import zip, generation history trong SQLite. Đáng reuse nhất: `executor.ts`, `usePipelineRunner.ts`, `kieJobPoller.ts`, `guest/db.ts + sqlite.ts`, `modelConfig.ts`, `WorkflowCanvas.tsx` + node components.

## 1. Tổng quan + cây thư mục liên quan

```
app/api/
  generate/route.ts          # image gen: Kie / Azure Foundry / Codex CLI (3 nhánh)
  generate-image/route.ts    # (legacy/simple image endpoint)
  generate-video/route.ts    # video gen qua Kie (~23KB)
  job-status/route.ts        # polling job status + recover sau restart
  job-stream/route.ts        # SSE stream job event
  gallery/route.ts           # generation history cho gallery
  workflows/route.ts         # CRUD spaces (graph persistence server-side)
  upload*.ts / upload-asset/ # upload + mirror asset
  assistant/route.ts         # AI chat (Kie Claude/Gemini/GPT-5-2 + Azure auto)
  settings/kie-key|azure-key|codex-*.ts  # quản lý API key
  folder*/route.ts, download/extract-frame/trim-video/fetch-url/lookup-asset/open-external/update-check/credit
lib/
  executor.ts                # topoSort + buildPipelineWaves + resolveInputs (thuần, dễ reuse nhất)
  usePipelineRunner.ts       # chạy pipeline theo waves
  store.ts                   # zustand+ppersist: spaces/nodes/edges/undo-redo/toasts (~700 dòng)
  modelConfig.ts             # registry IMAGE_MODELS/VIDEO_MODELS (~38KB, single source of truth)
  kieJobPoller.ts            # poll kie.ai recordInfo 3s/timeout 12p + settle jobStore+DB+SSE
  jobStore.ts / jobEvents.ts / pendingJobs.ts
  providers.ts               # per-model backend kie/azure/codex (localStorage)
  useSpaceSync.ts            # debounce sync spaces → /api/workflows (PUT) + flush pagehide
  templates.ts               # UGC starter template (4 image→video + avatar ref)
  exportWorkflow.ts / importWorkflow.ts / makeZip.ts  # export/import .zip tự chứa asset
  guest/db.ts                # SQLite data-access (generations/uploads/folders/settings/asset_cache)
  guest/sqlite.ts            # better-sqlite3 bootstrap + schema
  guest/localStorage.ts / spaces.ts / paths.ts
  storage.ts / kieUpload.ts / assetCache.ts / assetHash.ts / mediaMetadata.ts
  nodeTypes.tsx / edgeStyles.ts / arrangeNodes.ts / galleryUtils.ts / folderStore.ts
  getKieToken.ts / getAzureKey.ts / guestMode.ts / chatSessionStore.ts / chatStreamingStore.ts
  useGeneratingPhase.ts / useGeneratingBorderAnimation.ts / useAnimatedPopup.ts
components/
  WorkflowCanvas.tsx         # canvas @xyflow/react v12 (~81KB): drop/connect/validate/pan/zoom/delete
  nodes/GenerateNode.tsx     # image gen node (~95KB, poll job-status 3s, provider pill, quality/ratio)
  nodes/VideoGeneratorNode.tsx (~134KB) / PromptNode.tsx (~60KB) / ImageInputNode.tsx / VideoInputNode.tsx (~70KB)
  nodes/AssistantNode.tsx / GroupNode.tsx / CommentNode.tsx / NoteNode.tsx / ImageGenNode.tsx / VideoGenNode.tsx
  edges/CuttableEdge.tsx / AddNodeMenu.tsx / NodePickerMenu.tsx / SelectionToolbar.tsx / CanvasToolbar.tsx
  AppSidebar.tsx / WorkflowDashboard.tsx / WorkflowHero.tsx / SettingsModal.tsx (~71KB) / MediaPickerModal.tsx
  QuickAssist.tsx / GlobalModals.tsx / Toaster.tsx / KieBanner.tsx / UpdateBanner.tsx / DesktopLinkHandler.tsx
data/ public/ scripts/ src-tauri/  # desktop Tauri wrapper, không thuộc phạm vi Creative Workflow
```

## 2. Inventory capability (file/function/completeness/real-vs-mock)

| # | Capability | Source thật | Completeness | Real hay mock |
|---|-----------|-------------|--------------|---------------|
| 1 | Canvas implementation | `WorkflowCanvas.tsx` trên `@xyflow/react@12` (React Flow v12): `onNodesChange/onEdgesChange/onConnect/onDrop`, `deleteKeyCode=[Delete,Backspace]`, `multiSelectionKeyCode=Shift`, `selectionOnDrag`, `panOnDrag={hand?[0]:[2]}` | Đầy đủ, hiện đại hơn vibe-workflow (v11) | Real |
| 2 | Node components | `nodes/GenerateNode/VideoGeneratorNode/PromptNode/ImageInputNode/VideoInputNode/AssistantNode/GroupNode/CommentNode/NoteNode.tsx` + `lib/nodeTypes.tsx` registry | 8+ loại, đầy đủ | Real |
| 3 | Input/output ports | Handles có tên ngữ nghĩa: `prompt/image/resource/startFrame/endFrame/videoRef/referenceVideo/audioRef` + `startFrameOut/endFrameOut/imagePickOut`; resolve qua `resolveInputs()` trong executor | Rõ ràng, handle-first (tốt hơn vibe) | Real |
| 4 | Connection validation | `WorkflowCanvas.tsx:989+` `isValidConnection`: chặn self-loop, ref-node chỉ nhận decorative, prompt-handle chỉ nhận prompt/assistant node, videoRef chỉ nhận video node, prompt node không vào image-handle, giới hạn 14 image-edges + chống duplicate, video handle theo `VIDEO_MODELS.handles` từng model | Rất chặt, theo model | Real |
| 5 | Drag/drop | `onDrop` (WorkflowCanvas:480) drop node từ menu; kéo-thả di chuyển node của XYFlow; `DragDropGuard.tsx` | Có | Real |
| 6 | Grouping | `GroupNode.tsx` — group node resize 8 hướng, màu sắc, lock, đồng bộ style w/h vào store; child grouping qua parent XYFlow | Có thật | Real |
| 7 | Pan/zoom | XYFlow mặc định + `panOnDrag`, hand tool, zoom controls, `CanvasToolbar.tsx` | Có | Real |
| 8 | Node previews | GenerateNode hiển thị image/video inline + lightbox double-click blur-up; `imageNaturalRatio`, natural-size detect | Có | Real |
| 9 | Model selector | Dropdown trong `GenerateNode` (model/provider/ratio/quality) đọc từ `IMAGE_MODELS`; `modelHasProviderChoice()` hiện provider pill khi có nhiều backend | Có, động theo registry | Real |
| 10 | Dynamic model params | `modelConfig.ts`: `apiInput{aspectRatioKey,imageInputKey,qualityKey,qualityMap,extra,promptMaxLength}` + `maxImages`, `azureSizeMap`, `handles[]` cho video; UI tự render ratio/quality/resolution/custom-size theo caps | Hoàn chỉnh, single-source-of-truth | Real |
| 11 | Text/Image/Video/Audio generation | Image: `generate/route.ts` (Kie createTask / Azure t2i+i2i / Codex CLI); Video: `generate-video/route.ts`; Text/chat: `assistant/route.ts` (SSE). Audio: chỉ là **reference audio** (`audioRef`, Seedance), **không có audio generation node** | Image/Video/Text thật; Audio-gen thiếu | Real (trả phí) |
| 12 | Reference images | `image` (multi ≤14), `resource` (ref ≤3 cho video), start/endFrame, `ensureKieReachableImages` push ảnh local lên Kie temp-store trước | Rất đầy đủ | Real |
| 13 | API key management | `settings/kie-key|azure-key` routes + `guest/db.ts` settings table (`getKieApiToken/getAzureApiKey` + fallback env) + `SettingsModal.tsx` + `KieBanner.tsx` | Per-deploy key trong SQLite, có UI | Real |
| 14 | Provider adapters | `providers.ts` (kie/azure/codex per-model, localStorage) + 3 nhánh trong `generate/route.ts` + `generate-video/route.ts`; `modelConfig` khai `azureSizeMap/azureApiVersion/textOnlyApiId` | 3 backend thật, trừu tượng tốt | Real |
| 15 | Job lifecycle | `jobStore.ts` (pending→done/error) + `jobEvents` emit + `job-stream` SSE + `job-status` GET + `kieJobPoller` settle 3 nơi (jobStore+SSE+SQLite) | Đầy đủ vòng đời | Real |
| 16 | Polling | 2 lớp: server `kieJobPoller` poll kie.ai 3s/timeout 12p; client `GenerateNode:499-552` poll `/api/job-status` 3s + poll ngay khi tab visible lại | Có, production-grade | Real |
| 17 | Cancellation | Client có `cancelled` flag + clearInterval khi unmount/tab (GenerateNode:471-552); **không có API hủy job phía Kie** (job vẫn chạy/charged phía vendor) | Nửa vời | Partial |
| 18 | Parallel execution | `buildPipelineWaves()` (executor.ts:37-65) chia gen-nodes thành waves không phụ thuộc → `usePipelineRunner` chạy wave: set `pendingGenerate` đồng loạt trong wave, wave sau chờ wave trước done; topoSort cho thứ tự | Có thật, client-side orchestration | Real |
| 19 | Partial execution | `usePipelineRunner(scopeNodeIds?)` — chạy subset nodes (selection scope) | Có | Real |
| 20 | Regenerate / variations | Regenerate = generate lại (có); `count` (kling), `seed` trong NodeData nhưng **không thấy variation grid/seed-matrix UI** | Một nửa | Partial |
| 21 | Artifact history | `guest/db.ts` generations table (task_id/prompt/model/status/image(s)/video_url/refs) + `gallery/route.ts` + `gallery/page.tsx` (~391KB) + `MediaPickerModal` reuse asset; asset dedupe qua `asset_cache` hash | Rất đầy đủ, local-first | Real |
| 22 | Undo/redo | `store.ts:133-137,251-278` — snapshot {nodes,edges} MAX_UNDO=50, push trước mọi mutation (413/442/467), undo/redo stacks | Có, hoàn chỉnh | Real |
| 23 | Graph persistence | 3 lớp: zustand persist (localStorage) + `useSpaceSync` debounce PUT `/api/workflows` + `workflows/route.ts` lưu server; base64 strip trước save;Spaces đa-workflow + viewport + counters | Rất đầy đủ | Real |
| 24 | Template management | `templates.ts` `makeUGCTemplate()` (starter UGC 4×image→video, kèm asset R2 public) + export/import zip (`exportWorkflow/importWorkflow/makeZip`) + `WorkflowDashboard` | Template + portable zip export | Real |
| 25 | AI-assisted graph editing | `assistant/route.ts` (chat SSE qua Kie/Azure) + `AssistantNode` + `QuickAssist`; **AI sửa graph trực tiếp (thêm/nối node hộ) chưa thấy — AI chỉ sinh text/prompt** | Chat có, graph-editing không | Partial |
| 26 | Batch execution | Waves song song là dạng batch tự nhiên; không thấy batch-queue UI riêng | Một nửa | Partial |

## 3. Reusable file/module map

| Module | Phân loại | Ghi chú |
|--------|-----------|---------|
| `lib/executor.ts` (topoSort/waves/resolveInputs) | DIRECT CODE REUSE | Thuần TS, không dính vendor/UI — copy nguyên + attribution |
| `lib/usePipelineRunner.ts` | DIRECT CODE REUSE | Orchestration waves; đổi `updateNodeData` sang store Miro |
| `lib/modelConfig.ts` (schema registry) | ADAPT WITH ATTRIBUTION | Giữ pattern `apiInput/maxImages/handles`; viết lại danh sách model theo provider Miro chọn |
| `lib/kieJobPoller.ts` | ADAPT WITH ATTRIBUTION | Mẫu poll→settle (jobStore+DB+event) rất đáng học; đổi BASE/payload theo provider Miro |
| `lib/jobStore.ts + jobEvents.ts` | DIRECT CODE REUSE | In-memory job registry + event bus, nhỏ gọn |
| `lib/store.ts` (undo/redo/spaces) | ADAPT WITH ATTRIBUTION | Copy pattern snapshot MAX_UNDO=50 + spaces model; Miro nên thay persist bằng BE thay vì localStorage-only |
| `lib/useSpaceSync.ts` | ADAPT WITH ATTRIBUTION | Debounce 1.5s/immediate 250ms + flush pagehide — pattern tốt cho autosave Miro |
| `lib/providers.ts` | ADAPT WITH ATTRIBUTION | Per-model backend map; Miro mở rộng thêm provider tự host |
| `lib/exportWorkflow.ts/importWorkflow.ts/makeZip.ts` | DIRECT CODE REUSE | Portable zip template — tính năng Miro chưa có |
| `lib/templates.ts` | REFERENCE ONLY | Học cấu trúc starter template; nội dung UGC + asset R2 public **không copy** (bản quyền + hotlink) |
| `app/api/generate*/route.ts, job-status, job-stream` | ADAPT WITH ATTRIBUTION | Khung route + branching provider; thay key/vendor theo Miro; lưu ý `curl` binary + `spawn codex-imagegen` là nợ hạ tầng — Miro nên dùng fetch/queue chuẩn |
| `app/api/workflows/route.ts + guest/db.ts + guest/sqlite.ts` | ADAPT WITH ATTRIBUTION | Schema generations/spaces/folders/settings/asset_cache là mẫu DB tốt; Miro port sang Postgres/SQLAlchemy thay vì better-sqlite3 |
| `components/WorkflowCanvas.tsx + nodes/*` | ADAPT WITH ATTRIBUTION | XYFlow v12 + validation + GroupNode; Miro phải restyle theo Design System Miro (hiện dark AI-HUD, trái chuẩn Tactile) |
| `SettingsModal/KieBanner/MediaPickerModal/gallery` | REFERENCE ONLY | Luồng UX đáng tham khảo, viết lại UI theo Miro DS |

## 4. License verdict

- ⚠️ **LICENSE FILE KHÔNG TỒN TẠI trong repo tại commit đã pin** (đã `ls` gốc: không có file LICENSE; README dòng 296-298 chỉ ghi chữ "MIT License" nhưng **không có text license, không có copyright holder**). Trạng thái: **README-claimed MIT, UNVERIFIED**.
- Không có package.json `license` field (`"private": true`); các dep chính (`@xyflow/react`, `zustand`, `next`, `sharp`, `undici`) đều MIT/Apache nhưng cần lockfile audit khi reuse.
- **Khuyến nghị pháp lý**: coi toàn bộ HeliosGen là **REFERENCE ONLY / ADAPT WITH CAUTION** cho đến khi upstream bổ sung LICENSE text + copyright. Không copy nguyên file vào Miro; chỉ học pattern rồi viết lại, hoặc mở issue xin xác nhận license từ tác giả. Tuyệt đối không copy `templates.ts` asset URL (hotlink R2 của tác giả) và không copy prompt UGC nguyên văn.
- Không phát hiện copyleft trong phạm vi đọc; rủi ro chính là **tình trạng license không tường minh**, không phải copyleft.

## 5. Đề xuất tích hợp FE/BE Miro

- FE: dựng `/creative` canvas trên `@xyflow/react` (v12 như HeliosGen, không dùng reactflow v11 của vibe để tránh nợ version); port `executor + usePipelineRunner + store (undo/spaces) + modelConfig pattern + validation` ; restyle toàn bộ theo Miro Tactile DS (hiện HeliosGen là dark HUD — vi phạm luật UI Miro nếu copy nguyên).
- BE FastAPI: port `guest/db.py` schema → SQLAlchemy (generations/tasks/spaces/folders/api_keys), router `POST /creative/generate|generate-video`, `GET /creative/job-status`, SSE `/creative/job-stream`, `PUT /creative/workflows`; worker poll Kie (hoặc webhook khi có public URL); per-user key thay vì single shared key của HeliosGen.
- Kết hợp 2 repo: canvas/node UI học cả hai (validation vibe + waves/executor helios), provider abstraction bắt buộc (bài học lock-in từ vibe), persistence local-first như helios thay vì vendor-cloud như vibe.

## 6. Missing requirements

1. Audio generation node (chỉ có audio reference), 2. cancel job phía vendor, 3. variation grid/seed matrix UI, 4. AI trực tiếp sửa graph (chỉ có chat sinh text), 5. multi-user/quota/billing, 6. LICENSE rõ ràng (rủi ro pháp lý lớn nhất), 7. Windows/Linux desktop build (không liên quan Miro web).
