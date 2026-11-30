# 06 — MIRO Workflow Capabilities

- Baseline `ui/port-prototype-v2` @ `85bc4267`. Nguồn: báo cáo 05 (đọc `miro/workflows/`, FE WorkflowsPage, `repos/workflow/`, scheduling, threads routers).

## Headline: không có workflow execution engine ở BE

Mọi khái niệm workflow DAG/node/run/version-bound execution sống ở **frontend prototype** (`WorkflowsPage.tsx` + scenario `kans377-scenario.ts`), chế độ **dry-run local/demo** (toast `[demo]`, comment "không tạo backend run thật"). Backend chỉ có pipeline chuyên biệt.

## Chi tiết 15 khía cạnh

| # | Khía cạnh | Trạng thái | Evidence |
|---|---|---|---|
| 1 | Creation/editor | FE prototype, BE không | `WorkflowsPage.tsx:422-481,1892-1979` (local state, không POST) |
| 2 | Nodes 7 kind + lib 12 nhóm | FE spec tĩnh | `kans377-scenario.ts:520-529`; `WorkflowsPage.tsx:72-207` |
| 3 | Connections/data flow | tuyến tính, không engine | `:1432-1443` (edge idx→idx+1); `{{steps.*}}` không parser BE |
| 4 | Triggers | cron label (FE) + day-plan scheduler (BE, thuộc publisher) | `scheduling/schedule.py:82-143` |
| 5 | Actions | binding tĩnh, chưa dispatch | `adapterName` strings; Real Execution chỉ toast `:546-565` |
| 6 | Conditions | mô hình trạng thái, không expression | grp-11 approval_gate; run UNKNOWN/paused |
| 7 | Loops | ABSENT | 0 hit loop/for_each trong kind union |
| 8 | Variables | template string hiển thị | `getNodeInspectorSpec` `:221-281` |
| 9 | Scheduling | day-plan thật (publisher), workflow cron giả | `routers/schedule.py:36-95` |
| 10 | Templates | 2 bản clone cứng | `:1951-1976` |
| 11 | Execution | demo local; AI-gen absent | preflight/sim/real đều setTimeout+toast `:483-565` |
| 12 | History | mock 3 runs | `scenario:2094-2098`; run_detail `:860-1016` |
| 13 | Pause/resume/cancel | không ở tầng workflow; có ở transport/job | schedule PATCH; bridge `cancel_read` |
| 14 | Error/retry | policy chữ ở workflow; thật ở publisher | threads router UNKNOWN read-only |
| 15 | Persistence | BE ABSENT | không bảng/file workflow BE |

**Creative Canvas / Workflow 02**: grep 0 hit — không tồn tại. **`repos/workflow/`**: reference-only (0 import từ `apps/`).
**Reconciliation:** Workflow 02 + research candidates thuộc nhóm designed/researched, KHÔNG production-ready (MASTER §6, 13 tổ hợp tương lai FC-01…13 ở MASTER §7).
**Cái chạy thật**: Threads publish pipeline, day-plan, Notepad pilot (pipeline chuyên biệt, không do workflow definition điều khiển).
