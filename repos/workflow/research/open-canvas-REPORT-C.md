# Open Canvas — Báo cáo nghiên cứu source (REPORT-C)

- **Repo:** `C:\Miro\repos\workflow\open-canvas`
- **Commit đã pin:** `a4d7e772546db2dee6346297047b098ba6e45b94` (đã xác minh `git rev-parse HEAD`)
- **Nguyên tắc:** mọi capability đều đối chiếu source tại commit pin; README chỉ để định hướng, kết luận theo code.

## 1. Tổng quan

Open Canvas là app **Next.js 14 + `@xyflow/react@12` + three.js (react-three-fiber + drei)** cho flow: **dựng bố cục 3D trong Director Stage → chụp screenshot → gửi làm reference cho node image/video generation**, chạy generation thật qua aggregator **SJolt API** (`https://sjolt.ai/sjolt-ai/v1`). Khác Noder ở chỗ: graph đơn giản hơn (không có DAG executor tổng — mỗi node chạy độc lập qua API route), nhưng có 2 mảnh độc đáo cho Creative Workflow: **3D Director** và **first/last frame + multi-reference video**.

Kiến trúc chạy: FE (`CanvasEditor`) → Next API routes (`/api/sjolt/generate`, `/api/sjolt/tasks/[id]`, `/api/uploads`) → SJolt cloud. API key SJolt nhập ở FE (`/` login), lưu `localStorage`, gửi qua header `X-SJolt-API-Key`, server đọc qua `requireApiKey`. Persistence: **IndexedDB** browser (`client-storage.ts`), export/import JSON project.

## 2. Cây thư mục liên quan (đã đọc)

```
src/
  pages/
    index.tsx                    # login/API key entry
    projects/index.tsx           # project list
    canvas/[id].tsx              # canvas page
    api/sjolt/generate.ts        # POST: build request → sjoltFetch → { taskId }
    api/sjolt/tasks/[id].ts     # GET: poll task status
    api/sjolt/verify.ts          # verify key
    api/uploads.ts               # presigned upload flow
  components/
    canvas/
      CanvasEditor.tsx           # ReactFlow editor: nodes/edges/poll/run/save/export/history/Director modal
      CanvasNodes.tsx            # 6 node UI: UploadNode/ImageGen/VideoGen/DepthVideo/Director + BaseNode/ReferenceGrid
      TaskHistoryDialog.tsx      # artifact history dialog
    director-stage/
      DirectorStage.tsx          # modal 3D: Canvas + LeftPanel + RightPanel + BottomToolbar
      store.ts                   # zustand: objects/selected/transform/sky/aspect + add/duplicate/pose
      types.ts / constants.ts    # SceneObject, BodyType, JointRotations, DEFAULT_POSE, BODY_TYPE_CONFIGS
      viewport/SceneViewport.tsx + SceneOrbitControls.tsx + TransformGizmo.tsx + GridFloor.tsx
      characters/MannequinModel.tsx
      panels/LeftPanel.tsx + RightPanel.tsx + PropertiesTab.tsx + PoseTab.tsx
      toolbar/BottomToolbar.tsx
      actions/captureScreenshot.ts # captureScreenshot + canvasToPngBlob
    Brand.tsx
  lib/
    sjolt.ts                     # IMAGE_MODELS/VIDEO_MODELS/ASPECT_RATIOS + buildImageRequest/buildVideoRequest + sjoltFetch
    client-api.ts                # sjoltApiFetch (gắn X-SJolt-API-Key từ localStorage)
    client-storage.ts            # IndexedDB projects + API key localStorage helpers + import/export
    server-api-key.ts            # requireApiKey(req)
  types/canvas.ts                # CanvasNodeType/MediaType/TaskState/CanvasTaskHistoryItem/CanvasReference/CanvasDocument/ProjectFile
  styles/globals.css             # reference tiles, frame slots, director styles
```

## 3. Inventory capability

### 3.1 Canvas & nodes

| Capability | Source | Completeness | Real/Mock |
|---|---|---|---|
| Canvas @xyflow/react 12 | `CanvasEditor.tsx` — `useNodesState/useEdgesState`, `Background/Controls/MiniMap`, `panOnScroll`, `zoomOnScroll=false`, double-click add, `deleteKeyCode` | Cao | Real |
| Node components 6 loại | `CanvasNodes.tsx` (`canvasNodeTypes`: imageUpload/videoUpload/imageGen/videoGen/depthVideo/director) + `types/canvas.ts:CanvasNodeType` | Cao — gọn, đúng nhu cầu media | Real |
| Ports + validation | Mỗi node 1 input + 1 output (`Handle id=input/output`); `canConnect` (L294): imageGen chỉ nhận image; depthVideo chỉ nhận đúng 1 video; kling3/seedance-first-last/veo3 chỉ nhận image | Trung bình — rule theo model, đơn giản, thiếu type-system tổng quát như Noder | Real |
| Drag/drop | Upload node có click + HTML5 file drop (`onDrop` trong `UploadNode`); kéo file OS vào canvas: **không thấy** (chỉ Noder có Tauri drop) | Trung bình | Real (giới hạn trong node) |
| Grouping | **Không có** | Thiếu | N/A |
| Pan/zoom | xyflow built-in + MiniMap/Controls | Cao | Real |
| Node previews | `ResultPreview` (img/video + empty state), upload preview `URL.createObjectURL` + revoke, Director node preview screenshot | Cao | Real |
| Model selector | `IMAGE_MODELS` (nano-banana-2/pro, gpt-image-2, seedream-v5-pro/4.5 + `maxRefs` 6–10 + resolutions) và `VIDEO_MODELS` (kling3, seedance2, seedance2-first-last, veo3/fast/fast-reference) trong `sjolt.ts:3-18`; UI select trong node param panel | Cao (static catalog qua SJolt) | Real (catalog tĩnh, chạy thật qua SJolt) |
| Dynamic params | Param panel đổi theo model (resolution theo tier, duration/ratio options theo model, hint text theo model) — nhưng **options hard-code**, không fetch schema động như Noder | Trung bình | Real (static) |
| Reference images | `ReferenceGrid/ReferenceTile/ReferenceAdd` + `buildReferences` từ edges + pending-reference flow (click "Add" → crosshair → click source node → tạo edge) + `maxRefs` theo model | Cao — UX reference tốt nhất trong các repo đã đọc | Real |

### 3.2 Generation & job lifecycle (qua SJolt)

| Capability | Source | Completeness | Real/Mock |
|---|---|---|---|
| Image generation | `runNode` → `POST /api/sjolt/generate {kind:'image', model, input, imageRefs, videoRefs}` → `buildImageRequest` (text-to-image vs image-edit + `image_urls` slice theo `maxRefs`) → SJolt endpoint `{provider}/{model}/{variant}` | Cao | Real (cần SJolt key + credit) |
| Video generation | `buildVideoRequest`: kling3 (text/image-to-video, first+last frame qua `image_url`/`end_image_url`, `multi_shot:true`), veo3/fast (text/image-to-video, reference-to-video 4 ảnh), seedance2 (text/image/reference-to-video 9 ảnh + 3 video, tier standard/fast/mini), depth-video (video-to-video) | Cao | Real |
| Text/audio generation | **Không có** node text/audio | Thiếu | N/A |
| Job lifecycle | `runNode` tạo `taskHistory` entry `running` → server trả `taskId` → `pollTask` mỗi `POLL_INTERVAL=4000ms` qua `/api/sjolt/tasks/[id]` (`status 1=succeeded/2=failed`) → cập nhật node + history; resume polling sau reload (effect L500) | Cao — tạo/poll/history/resume đủ | Real |
| Cancellation | **Không thấy** cancel task (không có abort/cancel endpoint trong source đã đọc) | Thiếu | N/A |
| Parallel/partial/batch | Mỗi node run độc lập, không có DAG/batch runner; không retry/downstream | Thiếu (bù bằng Noder) | N/A |
| Regenerate/variations | Run lại node; history lưu mọi lần chạy (`TaskHistoryDialog`) — không có variations chuyên dụng | Trung bình (gián tiếp) | Real |
| Artifact history | `taskHistory: CanvasTaskHistoryItem[]` (prompt/model/refs/status/outputUrls/timestamps) + dialog + persist trong CanvasDocument + IndexedDB | Cao | Real (local) |
| Undo/redo | ReactFlow `useNodesState/useEdgesState` mặc định — **không có** history riêng | Thiếu | N/A |
| Graph persistence | `serializableCanvas` (strip callbacks/localUrl) + autosave debounce 700ms vào IndexedDB (`updateProject`) + export JSON + `importProject` | Cao (local-first) | Real |
| Templates | **Không có** template system | Thiếu (bù bằng Noder) | N/A |
| AI-assisted editing | **Không có** | Thiếu (bù bằng Noder) | N/A |
| API key management | `client-storage` (`getApiKey/saveApiKey/removeApiKey/maskApiKey`), login page, `X-SJolt-API-Key` header, `server-api-key.requireApiKey` | Cao cho single-key; key nằm localStorage (kém hơn pattern Tauri của Noder) | Real |

### 3.3 Trọng tâm Open Canvas

- **3D Director:** `DirectorStage` (R3F `Canvas preserveDrawingBuffer`, camera `[4,3,6] fov 50`) + `store.ts` (add character theo `BodyType`/primitive, duplicate/remove, `updateJoint`/`applyPose`) + `MannequinModel` + `SceneOrbitControls`/`TransformGizmo`/`GridFloor` + `LeftPanel/RightPanel (Properties/Pose tabs)` + aspect picker (free/16:9/9:16/1:1/3:4/4:3) + `BottomToolbar`. Đây là **storyboard/layout staging** — dựng nhân vật/pose/vật thể/camera rồi xuất hình.
- **Camera/pose control:** orbit (drag) + zoom (scroll) + `TransformMode` translate (gizmo) + joint rotations từng khớp + pose presets (`PoseTab`, `director-pose-*` CSS) + sky color. Đủ cho "dựng bố cục → chụp".
- **First/last frame:** `VideoGenNode` `frameLabels` — kling3 / seedance2-first-last / veo3-fast hiện 2 slot First/Last theo đúng thứ tự edge (`imageRefs[0]/[1]` → `image_url`/`end_image_url` trong `buildVideoRequest`); veo3 1 slot; seedance thường dùng reference grid. **Thứ tự slot = thứ tự refs** (có hint trong UI `seedance2-first-last`).
- **Multi-reference:** imageGen `maxRefs` theo model (6–10); seedance reference-to-video 9 ảnh + 3 video; veo3-fast-reference 4 ảnh. Request builder tự `slice` đúng giới hạn.
- **Xuất reference 3D → generation:** `canvasToPngBlob` (`toBlob image/png`, cần `preserveDrawingBuffer:true`) → `sendDirectorCapture` trong `CanvasEditor:251` (upload qua `/api/uploads` presigned `signedUrl` PUT → `remoteUrl` lên director node) → director node trở thành **source image** (`getNodeMediaType` trả `image` cho `director`) → nối edge sang imageGen/videoGen như mọi reference khác. Chuỗi khép kín **đã chạy thật**, là pattern Miro nên copy nguyên: *stage → capture → upload → node reference*.

## 4. Reusable file/module map (sang Miro)

| Module open-canvas | Vị trí Miro đề xuất | Cách dùng |
|---|---|---|
| `lib/sjolt.ts` (`buildImageRequest/buildVideoRequest` + catalog) | BE Python `creative/providers/sjolt_like.py` | Port request-builder (first/last, multi-ref slice, tier/resolution rules) sang provider interface của Miro; catalog thành DB/seed |
| `components/canvas/CanvasNodes.tsx` (ReferenceGrid/frame slots/param panel theo model) | FE `apps/web/.../creative/` (Tactile DS) | Copy UX pattern (slot order, max counter, hint), viết lại style |
| `CanvasEditor.tsx` (run/poll/history/autosave/export, pending-reference flow) | FE + BE | Học `runNode/pollTask/serializableCanvas`; poll chuyển sang BE job endpoint; autosave → BE draft API |
| `director-stage/*` (toàn bộ) | FE Miro (micro-frontend/route riêng) | **DIRECT REUSE** gần nguyên — R3F + zustand + drei đều MIT; chỉ thay CSS + capture upload sang BE Miro |
| `actions/captureScreenshot.ts` | FE | Copy nguyên (2 hàm) |
| `types/canvas.ts` + `client-storage.ts` (shape) | FE/BE | Adapt `CanvasDocument/ProjectFile/taskHistory` thành schema Miro (thêm version/migration) |
| `pages/api/sjolt/*` + `server-api-key.ts` | Tham khảo | Viết lại thành FastAPI endpoints; **không để key ở localStorage** — dùng session/BYOK vault như Noder pattern |
| `lib/client-api.ts` | Tham khảo | Thay bằng fetch client của Miro gắn session token |

## 5. License verdict

- **LICENSE open-canvas tại commit pin: MIT** (`Copyright (c) 2026 Open Canvas contributors`) — đã đọc trực tiếp.
- `package.json` deps: `next@14`, `react@18`, `@xyflow/react@12`, `three`, `@react-three/fiber@8`, `@react-three/drei@9`, `zustand`, `lucide-react` — toàn bộ permissive (MIT/Apache-2.0), **không thấy GPL/AGPL**. Lưu ý: `three` MIT; drei/fiber MIT.
- Phân loại:
  - **DIRECT CODE REUSE (giữ attribution):** `captureScreenshot.ts`, `director-stage/*` (store/types/constants/viewport/characters/panels), `types/canvas.ts`, `sjolt.ts` request builders (logic), `CanvasNodes.tsx` patterns.
  - **ADAPT WITH ATTRIBUTION:** `CanvasEditor.tsx` (tách poll/save sang BE), `client-storage.ts` (IndexedDB → BE persistence + giữ offline cache nếu muốn), API routes (port sang FastAPI).
  - **REFERENCE ONLY:** CSS hiện tại (Miro dùng Tactile DS), login page đơn giản.
  - **LICENSE RESTRICTED / NOT SUITABLE:** không phát hiện về license; về kỹ thuật: SJolt là **dịch vụ trả phí, key-gated** — mọi execution path đều cần key + credit thật, không dùng được offline/mock.

## 6. Đề xuất tích hợp Miro

1. **BE FastAPI:** provider adapter `sjolt` (port `buildImageRequest/buildVideoRequest` + `sjoltFetch` + key từ vault/BYOK, không qua browser); job endpoints create/poll/cancel (bổ sung cancel — open-canvas thiếu); upload endpoint cho director capture (thay `/api/uploads` presigned flow bằng storage của Miro).
2. **FE Next.js:** route `/creative` dùng `@xyflow/react` (đã có trong open-canvas dep tree); node catalog hợp nhất: text/image/video/audio (logic Noder) + director node (open-canvas); reference UX + frame slots copy từ `CanvasNodes.tsx`; Director Stage nhúng nguyên `director-stage/` (R3F) trong modal, nút "Send to canvas" gọi BE upload rồi gán `remoteUrl`.
3. **Kết hợp 2 repo:** DAG/executor/chip/templates/gallery/undo/AI-edit từ **Noder** + Director/first-last/multi-ref từ **open-canvas** = Creative Workflow hoàn chỉnh; Automation Workflow giữ nguyên.

## 7. Missing requirements (cả 2 repo đều thiếu → Miro tự làm)

Cancel job phía server, batch/batch-queue, collaboration, versioning/diff, cost/quota, moderation, audio editing, text node trong open-canvas flow, inpainting, mobile responsive cho director, E2E tests (cả 2 repo chủ yếu unit/vitest hoặc không test).

## 8. Acceptance tests cần có (khi port)

- [ ] Catalog: mỗi model có đúng maxRefs/resolution/duration options như `sjolt.ts`.
- [ ] `buildVideoRequest`: seedance-first-last thiếu 2 ảnh → throw đúng message; kling frames order `[first,last]` đúng `image_url/end_image_url`.
- [ ] `canConnect`: imageGen từ chối video source; depthVideo đúng 1 video (test matrix).
- [ ] Poll: running→succeeded lưu `outputUrls[0]` vào node + history; failed lưu error; reload resume polling.
- [ ] Autosave: debounce, strip callbacks (`serializableCanvas` không chứa function/localUrl).
- [ ] Director: add/duplicate/pose update đúng store; capture PNG non-empty (`preserveDrawingBuffer`); upload → `remoteUrl` gắn node; edge director→imageGen chạy được.
- [ ] Key: thiếu key → lỗi rõ ràng `Configure a SJolt API Key first` (hoặc message Miro tương đương), không gọi provider.
- [ ] Không regression Automation Workflow (suite hiện tại vẫn xanh).
