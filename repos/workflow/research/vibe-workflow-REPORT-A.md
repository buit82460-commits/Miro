# Báo cáo nghiên cứu A — vibe-workflow (Anil-matcha/VibeWorkflow)

- Commit đã pin: `121bde4ef0499ea000be98bdeaf1b244b928a8f3` (đã verify bằng `git rev-parse HEAD`)
- Ngày nghiên cứu: 2026-11-28. Phương pháp: chỉ đọc source, không sửa code, không chạy API trả phí.
- Kết luận nhanh: package `workflow-builder` (React Flow canvas + node UI) là phần tái dùng giá trị nhất. Backend `server/` **không phải engine thực thi** — toàn bộ là proxy sang `https://api.muapi.ai` (proprietary, cần `MU_API_KEY`), nên "self-host" chỉ đúng cho UI, còn thực thi bị vendor lock-in.

## 1. Tổng quan + cây thư mục liên quan

```
packages/workflow-builder/          # core node editor — ưu tiên cao nhất
  src/WorkflowBuilder.jsx
  src/components/NodeFlow.jsx       # canvas chính (~2900 dòng, reactflow v11)
  src/components/TextNode.jsx       # text/LLM node (~29KB)
  src/components/ImageNode.jsx      # image node (~30KB)
  src/components/VideoNode.jsx      # video node (~34KB)
  src/components/AudioNode.jsx      # audio node (~28KB)
  src/components/ApiNode.jsx        # custom API node (~33KB)
  src/components/PromptConcate.jsx  # concat prompt node
  src/components/VideoCombiner.jsx  # nối video node
  src/components/RenderField.jsx / RenderApiField.jsx  # render dynamic params
  src/components/utility.jsx        # registry model (~41KB: textModels/imageModels/...)
  src/components/NodesNavbar.jsx    # menu thêm node theo model
  src/components/ChatWidget.jsx     # AI assistant (architect workflow)
  src/components/useGenerationCost.jsx / WorkflowStore.jsx / NodeSendButton.jsx / NodeOptionsMenu.jsx
  src/components/AudioPlayer.jsx / VideoPlayer.jsx
server/app/                         # FastAPI — THIN PROXY, không có engine
  routers/workflow_router.py        # 20+ endpoints, tất cả gọi helper
  routers/app_router.py
  utils/workflow_helper.py          # proxy_request_helper → api.muapi.ai
client/app/                         # Next.js demo app (listing + builder page)
  workflow/page.js / [id]/page.js / WorkflowListingClient.js / [id]/WorkflowBuilderClient.js
```

Không có: engine thực thi, hàng đợi job, DB, migration, worker, Dockerfile model, thư mục tests.

## 2. Inventory capability (file/function/completeness/real-vs-mock)

| # | Capability | Source thật | Completeness | Real hay mock |
|---|-----------|-------------|--------------|---------------|
| 1 | Canvas implementation | `NodeFlow.jsx` — `ReactFlow` (reactflow v11), `Background`, `Controls`, `MiniMap`, `Panel`; `panOnDrag={isDragging}`, `selectionMode={!isDragging ? "partial" : null}` | Đầy đủ, thật | Real (lib MIT) |
| 2 | Node components | `TextNode/ImageNode/VideoNode/AudioNode/ApiNode/PromptConcate/VideoCombiner.jsx` + `nodeTypes` map ở `NodeFlow.jsx:46-54` | Đầy đủ 7 loại node | Real UI |
| 3 | Input/output ports | Mỗi node khai báo Handle theo `formValues` (VD ImageNode: imageInput/imageInput2/imageInput3…); `RenderField.jsx` render param động | Đầy đủ | Real |
| 4 | Connection validation | `NodeFlow.jsx:1695-1794` `isValidConnection()` — chặn self-loop, check `handleTypes[sourceHandle]===targetType` (cho qua nếu target là `white`), check output/input theo tên handle, check `validHandles` theo `formValues` từng loại node | Chặt, hoàn chỉnh | Real |
| 5 | Drag/drop | `onConnectStart/onConnectEnd` (1810+) mở menu thả-node; `onConnect` (690) nối edge; kéo-thả node là React Flow mặc định | Có, thật | Real |
| 6 | Grouping | **KHÔNG có** — grep `group|Group` trong NodeFlow chỉ ra CSS class Tailwind `group`, không có group node | Thiếu | — |
| 7 | Pan/zoom | React Flow `panOnDrag`, `Controls`, `MiniMap`, nút zoom custom `FiZoomIn/FiZoomOut`, `MdOutlineZoomOutOnMap` | Có | Real |
| 8 | Node previews | `resultUrl` + `outputs` + carousel ảnh (`ImageNode.jsx:579-612`), `VideoPlayer/AudioPlayer`; `outputHistory` từ `run_history` (NodeFlow.jsx:184, 1419-1434) | Có | Real (hiển thị kết quả muapi trả về) |
| 9 | Model selector | `NodesNavbar.jsx:93-94` lọc `imageModels` theo id (generate vs edit); dropdown model mỗi node | Có | Real (list tĩnh + schema động) |
| 10 | Dynamic model params | `node-schemas`/`api-node-schemas` (proxy muapi) → `RenderField/RenderApiField` render theo schema; `handleTypes` gán màu handle theo type | Có, phụ thuộc muapi | Real khi có API key |
| 11 | Text/Image/Video/Audio generation | Node tương ứng → `run_node_helper` → `POST api.muapi.ai/workflow/{id}/node/{nodeId}/run`; full-workflow `run_workflow_helper` | Client đầy đủ; **server không generate gì** | Real execution = muapi.ai cloud (proprietary) |
| 12 | Reference images | `image_url` / `images_list` params + handle `textInput2/3`, `imageInput2/3`, `videoInput2/6...` | Có | Real (qua muapi) |
| 13 | API key management | `workflow_helper.py:13-19` — đọc `MU_API_KEY` từ env, thiếu thì 400. Không có per-user key, không có quản lý key trong UI | Sơ khai | Real nhưng đơn giản |
| 14 | Provider adapters | **Không có** — 1 provider duy nhất muapi.ai hard-code trong mọi helper (`https://api.muapi.ai/...`) | Thiếu (điểm yếu lớn nhất) | N/A |
| 15 | Job lifecycle | Client: `handleRunWorkflow` (1504) → save → run → `pollRunIdStatus` (1378) setInterval polling `GET run/{runId}/status` → map `nodesStatus` → cập nhật node (succeeded/completed/failed/processing). Server: passthrough | Có polling, không webhook/SSE | Real (qua muapi) |
| 16 | Polling | `pollRunIdStatus` + `pollArchitectStatus` (843) — setInterval, **không thấy clearInterval khi xong** (rủi ro leak) | Có nhưng thô | Real |
| 17 | Cancellation | **KHÔNG có** — không endpoint cancel, không AbortController | Thiếu | — |
| 18 | Parallel execution | **Không phía client** — thứ tự do muapi server quyết; client chỉ poll | Không verify được | Unknown (server đóng) |
| 19 | Partial execution (run 1 node) | Có — `handleRunSingleNode()` trong từng node (VD `ImageNode.jsx:245`, `ApiNode.jsx:390`) → `node/{nodeId}/run` | Có | Real |
| 20 | Regenerate / variations | Regenerate = bấm run lại (có); variations có cấu trúc (grid N ảnh, seed control) **không thấy**; `duplicateNode` (1635) chỉ clone node | Một nửa | Partial |
| 21 | Artifact history | `outputHistory` per-node từ `run_history` (184, 1419-1434); gallery/listing workflow (`WorkflowListingClient.js`) | Có (per-node + listing) | Real |
| 22 | Undo/redo | **KHÔNG có** — grep không thấy undo/redo/history-state nào | Thiếu | — |
| 23 | Graph persistence | `buildWorkflowPayload()` + `handleSaveWorkFlow` (1326) → `POST /api/workflow/create`; load qua `get-workflow-def/{id}`; autosave `beforeunload` (1367). Lưu ở muapi cloud, **không có schema local** | Có nhưng lưu ở vendor | Real (vendor-side) |
| 24 | Template management | `template_workflow_helper` + `publish_workflow_helper`; UI `template.showTemplateBtn/Make Template/Undo Template` (2156-2195); `presets` trong utility + preset picker (2800-2834) | Có | Real (qua muapi) |
| 25 | AI-assisted graph editing | `ChatWidget.jsx` + `architect_workflow_helper` (`POST .../architect`) + `pollArchitectStatus` (843-994): chat → server sinh workflow → load vào canvas | Có, end-to-end qua muapi | Real (vendor LLM, không kiểm chứng độc lập được) |
| 26 | Batch execution | Không thấy | Thiếu | — |
| 27 | Cost estimation | `useGenerationCost.jsx` + `calculate_dynamic_cost` endpoint + `totalWorkflowCost` (289-290, 1513) | Có | Real (giá do muapi tính) |
| 28 | Thumbnail/signed URL | `generate_thumbnail_helper`, `cloudfront_signed_url_helper` — hạ tầng CDN của vendor | Có | Vendor infra |

## 3. Reusable file/module map

| Module | Phân loại | Ghi chú |
|--------|-----------|---------|
| `packages/workflow-builder/src/components/NodeFlow.jsx` (canvas, validation, polling, save/run) | ADAPT WITH ATTRIBUTION | Giá trị nhất; cần tách `api.post("/api/workflow/...")` sang Miro BE client, sửa poll leak, đổi axios→fetch nếu muốn |
| `TextNode/ImageNode/VideoNode/AudioNode.jsx` | ADAPT WITH ATTRIBUTION | Khung node + preview + single-run; bỏ `handleSaveWorkFlow` vendor, cắm Miro job API |
| `ApiNode.jsx + RenderApiField.jsx` | ADAPT WITH ATTRIBUTION | Mẫu "custom API node" tốt cho extensibility của Miro |
| `PromptConcate.jsx`, `VideoCombiner.jsx` | DIRECT CODE REUSE | Node thuần UI, ít dính vendor |
| `RenderField.jsx`, `NodeSendButton/OptionsMenu.jsx`, `Audio/VideoPlayer.jsx` | DIRECT CODE REUSE | UI thuần, giữ nguyên + ghi attribution |
| `utility.jsx` (model registry) | REFERENCE ONLY | Cấu trúc registry đáng học nhưng list model là của muapi — Miro viết lại registry riêng |
| `ChatWidget.jsx` | REFERENCE ONLY | Luồng architect-chat đáng tham khảo; gọi vendor endpoint nên viết lại với Miro LLM |
| `server/app/**` (router+helper) | REFERENCE ONLY | Chỉ là mẫu "thin proxy router"; **không reuse logic** vì URL/key vendor. Có thể copy khung route (tên endpoint, try/except) cho Miro BE |
| `client/app/**` | REFERENCE ONLY | Demo listing/detail, tham khảo luồng trang |

## 4. License verdict

- `LICENSE` tại commit đã pin: **MIT chuẩn** (Copyright (c) 2024 Vibe Workflow Contributors) — đã đọc trực tiếp, VERIFIED.
- `packages/workflow-builder/package.json` ghi `"license": "MIT"`; deps: axios, react-icons, react-hot-toast, reactflow v11, react-markdown+remark-gfm (đều MIT/ISC) — không phát hiện dependency đáng ngờ. Tailwind/Babel/PostCSS là devDeps.
- **Cảnh báo quan trọng**: MIT chỉ bao phủ code trong repo. Mọi thực thi qua `api.muapi.ai` là dịch vụ proprietary — reuse server code không cho Miro quyền dùng miễn phí hạ tầng muapi. `MU_API_KEY` là key thương mại.
- Không phát hiện copyleft trong phạm vi đọc.

## 5. Đề xuất tích hợp FE/BE Miro

- FE (Next.js, giữ Automation Workflow nguyên): thêm route `/creative` dùng `NodeFlow.jsx` + node components đã adapt; thay baseURL `/api/workflow` của client sang Miro BE (`/api/creative-workflows/...`); registry model lấy từ Miro BE thay vì `utility.jsx` tĩnh.
- BE (FastAPI Miro): tạo router `creative_workflows` riêng, **không复用 URL muapi**; job lifecycle (create → run → poll status) học từ `workflow_router.py` + `pollRunIdStatus`; provider adapter trừu tượng (Kie.ai/Azure/self-hosted) thay vì hard-code 1 vendor — đây chính là bài học lớn nhất từ repo này.
- Việc cần làm thêm: undo/redo store, cancel job, SSE thay polling thô, lưu graph trong DB Miro (hiện repo này lưu ở vendor).

## 6. Missing requirements (so với Creative Workflow Freepik-Spaces)

1. Grouping/subgraph, 2. undo/redo, 3. cancellation, 4. parallel/partial execution có kiểm soát, 5. batch execution, 6. variations/seed grid, 7. local-first persistence (lưu ở vendor), 8. provider mở rộng (lock-in muapi), 9. self-host thực thi (server chỉ proxy). Các mục 1,2,4,7 HeliosGen làm tốt hơn — xem `heliosgen-REPORT-A.md`.
