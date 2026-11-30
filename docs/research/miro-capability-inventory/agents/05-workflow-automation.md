# 05 — Workflow & Automation Engine (MIRO Full Product Capability Discovery)

- Branch: `ui/port-prototype-v2`, HEAD: `85bc42678066887c518fdb241b19b0545dd73a4`
- Phạm vi: `apps/backend/src/miro/workflows/`, `apps/web/src/app/workflows/` (+ `runs/`, `new/`), `repos/workflow/` (mã tham khảo), `apps/web/src/features/workflows/WorkflowsPage.tsx`, `apps/web/src/lib/scenario/kans377-scenario.ts`, `apps/backend/src/miro/scheduling/`, `apps/backend/src/miro/routers/schedule.py`, `apps/backend/src/miro/routers/threads.py`
- Ngày khảo sát: 2026-11-30. Chỉ đọc source trực tiếp, không sửa code.

## 1. Tổng quan

Miro **không có workflow execution engine tổng quát ở backend**. Mọi khái niệm workflow DAG, node, run, version-bound execution hiện tại sống ở **frontend prototype** (`WorkflowsPage.tsx` + scenario mock `kans377-scenario.ts`), chạy ở chế độ **dry-run local / demo** (toast ghi rõ `[demo]`, "không tạo backend run thật"). Backend chỉ có:
1. `miro/workflows/` = **desktop automation pilot duy nhất** (Notepad, epoch-gated) — không phải DAG engine.
2. `miro/scheduling/` + `POST /schedule/*` = **day-plan slot scheduler** cho Threads publisher (pending/verified/unknown/defer/pause), không phải cron workflow engine.
3. `POST /threads/*` (prepare/approve/publish/reconcile/history) = pipeline xuất bản tuyến tính, không phải workflow DAG thực thi được.
4. `repos/workflow/` (vibe-workflow, noder) = **mã tham khảo ngoài**, không được import/wire vào `apps/` (không có import nào từ `apps/` tới `repos/`).

Kết luận 1 dòng: **Workflow Studio là UI prototype tương tác đầy đủ về mặt thiết kế (builder + version + runs snapshot), nhưng runtime automation thực tế = 0% generic engine; chỉ có các pipeline chuyên biệt (Threads publish, day-plan, Notepad pilot) là code thật.**

## 2. Danh sách khả năng (15 mục)

### 2.1 Workflow creation / editor (FE prototype — Verified tồn tại, backend: KHÔNG)

- Source Evidence:
  - `apps/web/src/features/workflows/WorkflowsPage.tsx:297-297` — `WorkflowsPage({initialWorkflowId, initialRunId, initialCreateNew})`.
  - `apps/web/src/app/workflows/page.tsx:1-13`, `new/page.tsx:1-13`, `[workflowId]/page.tsx:1-19`, `[workflowId]/runs/[runId]/page.tsx:1-22` — 4 routes đều render cùng `WorkflowsPage` với props khác nhau.
  - `WorkflowsPage.tsx:1892-1979` — `TactileModal` "Khởi tạo Workflow Mới / Trích xuất từ C04 & C05" với 2 nguồn clone (`wf-kans-daily-radar` 7 nodes, `wf-candidate-threads` 3 nodes); nút xác nhận chỉ gọi `handleSelectWorkflow(newWfBase)` + toast — **không POST backend nào**.
  - `WorkflowsPage.tsx:422-454` (`handleAddNodeFromLibrary`), `:456-481` (`handleRemoveNode`) — thêm/xóa node chỉ mutate `useState` local (`draftNodesByWf`, `removedNodeIdsByWf`, `draftVersionBumpByWf`).
- Đánh giá: editor tồn tại ở UI (add/remove node, chọn workflow, modal tạo mới), nhưng **toàn bộ là local state, không persistence, không API**.

### 2.2 Nodes — 7 kind + thư viện 12 nhóm (FE prototype — Verified)

- Source Evidence:
  - `kans377-scenario.ts:520-529` — `WorkflowNodeSpec { id, stepNumber, title, kind: 'trigger'|'rea_eye_read'|'media_intel'|'llm_synthesis'|'approval_gate'|'adapter_write'|'reconcile', inputSchema, outputSchema, status, adapterName }`. **Không có kind `loop`, `condition`, `subflow`, `webhook`, `timer` riêng** — logic rẽ nhánh được mô hình hóa bằng `approval_gate`/`reconcile` (xem 2.6).
  - `WorkflowsPage.tsx:72-207` — `NODE_LIBRARY_12_GROUPS` (grp-01..grp-12: Trigger, REA-MẮT Eye Read, Media Intel, AI Synthesis, Research, Creative Studio, Resource Library, Approval Gate, Adapter Write, Reconcile, Condition/Logic, Verification).
  - `WorkflowsPage.tsx:1216-1448` — Zone 3 DAG Canvas render từng node card + badge màu theo kind (`kindBadgeMap`, 7 entries).
- Đánh giá: thư viện node đầy đủ về mặt thiết kế, gắn 1:1 với adapter Miro (`miro/eye`, `miro/media_intel`, `miro/studio/*`, `miro/security/write_gate`, `miro/browser/gateway`, `miro/verification/auditor`). Nhưng là **spec tĩnh trong file TSX**, không có registry node ở backend.

### 2.3 Connections / data flow (FE prototype — Verified tồn tại dạng tuyến tính)

- Source Evidence:
  - `WorkflowsPage.tsx:1432-1443` — edge nối node `idx → idx+1` hiển thị `{node.outputSchema} → {activeNodes[idx+1].inputSchema}` (chuỗi tuyến tính, **không có branching edge, không có edge condition, không kéo-thả wire**).
  - `WorkflowsPage.tsx:1509-1537` — Inspector §3 "Parameter Mapping & Variable References" hiển thị `mappingFrom → mappingTo` + canonical binding `{{steps.rea_eye_read.output.eyeRecords}} → {{steps.media_intel.input.videoUrls}}`.
- Đánh giá: data passing được **mô tả bằng chuỗi template `{{steps.<id>.output.*}}`**, không có evaluator/expression engine nào trong source (grep `{{steps` chỉ xuất hiện trong TSX/scenario, không có backend parser).

### 2.4 Triggers (FE: cron string hiển thị; BE: day-plan due-slot, không phải workflow trigger)

- Source Evidence:
  - `kans377-scenario.ts:2084` — `scheduleCron: '0 8,12,20 * * * (08:00, 12:10, 20:00 hàng ngày)'`; `WorkflowsPage.tsx:801-806` chỉ render chuỗi này với icon ⏰.
  - Backend thật: `miro/scheduling/schedule.py:82-94` (`due_slots`), `:134-143` (`select_due_intents` — plan paused → tất cả deferred lý do PAUSED), `store.py:44-...` (`ensure_day_plan`); router `routers/schedule.py:36-95` (POST /ensure, GET /day-plan, PATCH /day-plan/status active|paused).
  - `miro/workflows/__init__.py:1-3` + `notepad_pilot.py:1-180` — trigger duy nhất ở backend là `attach_window()` + `watcher.observe()` cho Notepad (desktop event), không liên quan workflow DAG.
- Đánh giá: **không có trigger engine cho workflow** (không cron daemon, không webhook listener, không event bus). Cron chỉ là label; scheduler thật chỉ phục vụ day-plan Threads.

### 2.5 Actions — gọi capability khác từ workflow (thiết kế binding, chưa thực thi)

- Source Evidence: mỗi node có `adapterName` trỏ tới capability Miro thật:
  - `read_via_eye (miro/eye)`, `miro/media_intel`, `miro/studio/planner`, `miro/studio/renderer`, `miro/library/registry`, `miro/security/write_gate`, `write_via_adapter (miro/browser/gateway)`, `miro/publishing/reconciler`, `miro/verification/auditor`, `miro/scheduler`, `miro/workflow/router`, `miro/research/comparator` (`WorkflowsPage.tsx:72-207`, `kans377-scenario.ts:2086-2092`).
  - Inspector §1 (`WorkflowsPage.tsx:1471-1487`) hiển thị "Adapter / Capability Binding" + badge "Capability Ready / Conditional (Sherpa STT)".
- Đánh giá: **binding là khai báo tĩnh**; không có dòng code nào dispatch từ workflow node tới adapter (không import adapter trong `WorkflowsPage.tsx`; `handleTriggerRealExecution` `:546-565` chỉ setTimeout + toast demo).

### 2.6 Conditions / branching (mô hình hóa bằng node, không có expression engine)

- Source Evidence:
  - grp-11 "Condition / Logic" (`WorkflowsPage.tsx:186-195`): kind `approval_gate`, adapter `miro/workflow/router`, output `BranchDecision (Continue | DeferNextSlot | Halt)`.
  - Run snapshot demo: `WorkflowsPage.tsx:949-963` — `isUnknownStep` (wfr-02 + adapter_write/reconcile → "UNKNOWN · Khóa Replay"), `isPausedGate` (wfr-03 + approval_gate → "Awaiting Approval").
  - Day-plan slot-05 (`kans377-scenario.ts:2166-2174`): status `Deferred` — "Tạm hoãn tự động cho tới khi suất 13:40 được đối soát".
- Đánh giá: branching thể hiện qua **trạng thái run + defer slot**, không có `if/else/switch` node hay điều kiện biểu thức do user soạn.

### 2.7 Loops (KHÔNG tồn tại)

- Source Evidence: grep `kind` union (`kans377-scenario.ts:524`) chỉ có 7 giá trị, không `loop/for_each/while`; grep `loop|forEach|iterate` trong `WorkflowsPage.tsx` = 0 hit; backend `miro/workflows/` không có vòng lặp DAG nào.
- Đánh giá: **loops = ABSENT**. Lặp lại duy nhất là cron lặp theo slot giờ trong day-plan (không phải loop node).

### 2.8 Variables / data passing (chuỗi template hiển thị, không evaluator)

- Source Evidence: `getNodeInspectorSpec()` (`WorkflowsPage.tsx:221-281`) trả về `mappingFrom/mappingTo/sampleOutput` cứng theo `kind` (7 nhánh switch); ví dụ `{{run.context.leaseToken}}`, `{{steps.llm_synthesis.output.artifactSha256}}`.
- Đánh giá: **không có variable store, không scope, không type-check runtime** (dù UI ghi "Typed I/O Verified" — đó là label hiển thị, không có validator).

### 2.9 Scheduling (day-plan thật cho Threads; workflow cron là label)

- Source Evidence: xem 2.4 + `routers/threads.py:1-17` docstring (prepare → approve → publish → reconcile → history).
- Đánh giá: scheduling **tồn tại nhưng thuộc publisher, không thuộc workflow engine**. Không có UI đặt lịch workflow ( nút "Mở Lịch & Day-plan" chỉ `navigate('/schedules')`).

### 2.10 Templates (2 mẫu clone + 12 nhóm node — FE only)

- Source Evidence: modal tạo mới chỉ cho chọn 2 nguồn (`WorkflowsPage.tsx:1951-1976`); không có template gallery, không import/export JSON/YAML, không marketplace.
- Đánh giá: templates = **PARTIAL (2 bản sao cứng)**.

### 2.11 Execution — manual / AI-generated (tất cả là demo local)

- Source Evidence:
  - `handleRunPreflight` (`:483-498`): setTimeout 700ms → toast `[demo] Preflight Validate: ĐẠT 4/4` + comment "Dry-run kiểm tra, không ghi backend".
  - `handleRunSimulation` (`:500-544`): step-through bằng `setTimeout` 350ms/node, ghi `localSimHistory` với comment "NOT a backend run".
  - `handleTriggerRealExecution` (`:546-565`): toast `[demo] Đã xếp hàng thực thi... Dry-run local: chưa tạo backend run thật`.
  - Execution thật duy nhất liên quan: `POST /threads/publish` (`routers/threads.py:66-...`) với `allow_post` + approval, và `ThreadsWorker.run_batch` — nhưng đó là **publisher pipeline, không phải workflow runner**.
- Đánh giá: manual execution UI có nút bấm nhưng **không tạo run thật**; AI-generated execution (sinh run từ prompt) **không tồn tại**.

### 2.12 History — run snapshot version-bound (FE mock, 3 runs mẫu)

- Source Evidence:
  - `ScenarioWorkflow.runs` (`kans377-scenario.ts:541`): `{ id, version, startedAt, duration, status: 'completed'|'partial'|'unknown', summary }`.
  - `INITIAL_WORKFLOWS[0].runs` (`:2094-2098`): wfr-03 (partial, v2.1), wfr-02 (unknown, v2.1), wfr-01 (completed, v2.0).
  - Zone 5 Tab 3 (`WorkflowsPage.tsx:1755-1820`) + Mode B run_detail (`:860-1016`, route `/workflows/[workflowId]/runs/[runId]`) render execution steps breakdown per node với output snapshot cứng.
- Đánh giá: history UI đầy đủ (immutable version label, per-step status), nhưng dữ liệu là **mock hằng số**; không có run store/persistence ở backend cho workflow.

### 2.13 Pause / resume / cancel (workflow: KHÔNG; day-plan/publisher: có một phần)

- Source Evidence:
  - Workflow UI: không nút pause/resume/cancel run nào (chỉ có trạng thái hiển thị "PAUSED AT WRITE GATE" / "UNKNOWN"). `handleTriggerRealExecution` không trả về handle để hủy.
  - Backend có: `PATCH /schedule/day-plan/status` active|paused (`routers/schedule.py:71-95`); `bridge_transport.py:116-118` `cancel_read`; `media_intel/__init__.py:333-357` sweep job `cancelled`; `connections/service.py:203-...` pause_account.
- Đánh giá: pause/cancel tồn tại ở **tầng transport/job/account**, không phải tầng workflow run.

### 2.14 Error handling / retry (quy tắc fail-closed ở UI copy; backend retry = cấm replay)

- Source Evidence:
  - Inspector §5 (`WorkflowsPage.tsx:1550-1559`): "Failure & Recovery Policy (Fail-Closed)" — adapter_write: "CẤM TUYỆT ĐỐI auto-retry hay replay"; reconcile: giữ UNKNOWN + defer suất kế tiếp.
  - Backend: `routers/publisher.py:4` — "Retry cung cap -> replay, khong dang trung"; `routers/threads.py:12` — reconcile UNKNOWN read-only, không replay; approval replay bị reject (`kans377-scenario.ts:2052-2071` appr-kans-threads-replay-03 rejected).
- Đánh giá: error handling là **policy thật ở publisher** (journal + approval + reconcile), nhưng ở tầng workflow nó chỉ là text hiển thị, không có retry-with-backoff hay DLQ.

### 2.15 Persistence — immutable version per run (nguyên tắc thiết kế, chưa backend)

- Source Evidence:
  - `WorkflowsPage.tsx:384-400` (`activeNodes`), `:437-450` (edit → `v2.x-draft.N`), entity strip Zone (`:656-730`): Definition / Version (Immutable) / Run (Version-Bound) / Execution Step (Typed Node).
  - Không có bảng/file lưu workflow definition, version, run ở backend (grep `workflow|Workflow` trong `apps/backend/src` chỉ hit `miro/workflows/__init__.py` + `notepad_pilot.py`).
- Đánh giá: persistence = **ABSENT ở backend**; nguyên tắc immutable version chỉ được thực thi bằng label `activeVersionLabel` trong React state.

## 3. Truy vết definition → runtime

| Tầng | Definition ở đâu | Runtime ở đâu | Mất nối ở đâu |
|---|---|---|---|
| Workflow DAG | `kans377-scenario.ts:2074-2116` (2 workflows hằng số) + `NODE_LIBRARY_12_GROUPS` | Không có — `setTimeout` mô phỏng step-through (`WorkflowsPage.tsx:512-543`) | Không có executor, không API CRUD, không store |
| Node → Adapter | `adapterName` string trên mỗi node | Không dispatch — nút Real Execution chỉ toast demo (`:546-565`) | Không có adapter invocation layer cho workflow |
| Trigger cron | Chuỗi `scheduleCron` hiển thị | `miro/scheduling/*` chỉ chạy day-plan publisher | Cron workflow không được parse/schedule |
| Run/History | `runs[]` mock + run_detail view | `POST /threads/*` + journal/publication store (pipeline riêng) | Hai hệ thống không nối với nhau |
| Backend duy nhất | `notepad_pilot.py` (epoch gate + watcher + dispatch_window) | Chạy thật qua agent-desktop CLI | Là desktop pilot, không phải workflow DAG |

## 4. Creative Canvas / Workflow 02

- Grep `Creative Canvas|Workflow 02|workflow-02|creative-canvas` trong `apps/web/src` = **0 hit**. Không có route, component, hay scenario nào tên này.
- Kết luận: **KHÔNG tồn tại trong source hiện tại** — không xác nhận cũng không bác bỏ đề xuất ngoài luồng; đơn thuần absent.

## 5. repos/workflow — phân biệt tích hợp vs tham khảo

- Nội dung: `repos/workflow/vibe-workflow/` (Next.js client + FastAPI server + `packages/workflow-builder` với `WorkflowBuilder.jsx`, `NodeFlow.jsx`, các node Video/Audio/Image/Api/Text/Upload...) và `repos/workflow/noder/` (Tauri + Vite). Đây là **visual workflow builder ngoại lai** (media-generation nodes), không phải Miro code.
- Bằng chứng không tích hợp: không có import từ `apps/` tới `repos/workflow`; `apps/web/package.json` không phụ thuộc `workflow-builder`; node model 2 bên khác nhau hoàn toàn (vibe: VideoNode/ApiNode/TextNode... vs Miro: trigger/rea_eye_read/.../reconcile).
- Kết luận: **tham khảo (reference-only)**. Không dùng làm evidence cho capability Miro.

## 6. Capability Inventory (tóm tắt)

| # | Khả năng | Trạng thái | Evidence |
|---|---|---|---|
| 1 | Workflow creation/editor | FE prototype, no backend | WorkflowsPage.tsx:422-481, 1892-1979 |
| 2 | Nodes (7 kind, lib 12 nhóm) | FE prototype | WorkflowsPage.tsx:72-207; scenario:520-529 |
| 3 | Connections / typed edges | FE tuyến tính, không engine | WorkflowsPage.tsx:1432-1443, 1509-1537 |
| 4 | Triggers | Label cron (FE) + day-plan scheduler (BE, thuộc publisher) | scenario:2084; scheduling/schedule.py:82-143 |
| 5 | Actions (gọi capability) | Khai báo binding tĩnh, chưa dispatch | NODE_LIBRARY adapterName |
| 6 | Conditions/branching | Mô hình trạng thái, không expression | grp-11; run status UNKNOWN/paused |
| 7 | Loops | ABSENT | 0 hit |
| 8 | Variables/data passing | Template string hiển thị, không evaluator | getNodeInspectorSpec :221-281 |
| 9 | Scheduling | Day-plan thật (publisher), workflow cron giả | routers/schedule.py:36-95 |
| 10 | Templates | 2 bản clone cứng | WorkflowsPage.tsx:1951-1976 |
| 11 | Manual/AI execution | Demo local only; AI-gen absent | :483-565 + comments |
| 12 | History/version snapshot | Mock 3 runs, UI đầy đủ | scenario:2094-2098; run_detail :860-1016 |
| 13 | Pause/resume/cancel | Không ở tầng workflow; có ở transport/job | schedule router PATCH; bridge cancel_read |
| 14 | Error handling/retry | Policy fail-closed (publisher thật, workflow text) | threads router; Inspector §5 |
| 15 | Persistence/version immutability | Nguyên tắc UI, không backend store | :384-450, :656-730 |

## 7. Coverage Report — độ hoàn chỉnh automation

- **Workflow engine tổng quát: ~5% (thiết kế UI) / 0% (runtime).** Builder, inspector, preflight, simulation, run ledger đều là React local state + setTimeout. Không có backend CRUD, executor, queue, worker, hay persistence cho workflow DAG.
- **Cái chạy thật:** (a) Threads publish pipeline (prepare/approve/publish/reconcile + journal dedupe + approval gate); (b) Day-plan scheduler (ensure/due/pause/defer); (c) Notepad desktop pilot (epoch-gated write). Cả ba đều là pipeline chuyên biệt, không điều khiển bởi workflow definition.
- **Khoảng trống lớn nhất:** executor nối node → adapter; trigger/cron daemon; run store version-bound; expression/variable evaluator; retry/pause/resume ở tầng run; template gallery/import-export.
- **Khuyến nghị:** hoặc (i) công nhận Workflow Studio hiện tại là hiring/design prototype và giữ nguyên nhãn `[demo]`, hoặc (ii) nếu muốn automation thật, bắt đầu từ việc wire `adapter_write`/`reconcile` nodes tới `POST /threads/publish|reconcile` đã có, rồi mới thêm run store + executor tối thiểu.
