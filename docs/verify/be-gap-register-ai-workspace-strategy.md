# Backend Gap Register — AI Workspace Strategy (FE-INT-B, 2026-11-28)

Phạm vi: `AiWorkspacePage.tsx` + `kans377-scenario.ts` trên nhánh `ui/port-prototype-v2`.
FE chỉ làm: presentation logic + deterministic heuristic + runtime read-only.
Mọi mục dưới đây thuộc Backend (Strategy Engine), FE KHÔNG tự xây Intelligence Engine trong React.

## Phân loại logic (đã áp dụng trong FE)

| Lớp | Ví dụ | Vị trí FE |
|---|---|---|
| Presentation logic | Chọn tab, mở/đóng panel, render timeline, badge Demo | `AiWorkspacePage.tsx` |
| Deterministic heuristic | `resolveAutoStrategyId()` — BE online + tab Bridge LIVE → reuse_result/hybrid | `hooks/data/useWorkspaceRuntime.ts` (nhãn "Heuristic FE") |
| BE execution strategy | Ước tính token/time, preflight readiness thật, chọn method tối ưu | **GAP — chờ BE** |
| Agent Intelligence | Hiểu prompt, lập plan đa bước, tự route adapter | **GAP — chờ BE** |
| Future capability | VLM/remake trả phí, STT Sherpa local, Write Gate auto | **GAP — chờ BE + approval** |

## Gaps thuộc Backend

### GAP-01: Backend Strategy Engine (BE-S1)
- **Thiếu:** endpoint chọn execution strategy + ước tính chi phí/thời gian có phương pháp.
- **FE tạm thay:** `estimatedCost: 'Chưa có ước tính (chờ Backend Strategy Engine)'` trên cả 5 strategy; badge gỡ số giả (`0đ`, `~950 tokens · 6s`, `Tiết kiệm 78%`).
- **BE cần:** `POST /strategy/resolve` (input: prompt + context + availability) → `{ strategy_id, rationale, estimated_tokens, estimated_seconds, estimation_method }`. Mọi con số phải kèm `estimation_method`; không có method thì trả `null` + FE hiển thị "chưa có ước tính".

### GAP-02: Capability availability cho strategy (BE-S2)
- **Thiếu:** BE endpoint trả availability theo capability (read/publish/reconcile…) để strategy Auto kiểm tra thay vì hardcode ID demo.
- **FE tạm thay:** đọc `GET /platforms` (registry) + `GET /health` + `GET /tasks/runtime/status` (bridge tabs, task count). Không còn check `res-kans-kol` / `ana-kans-01` trong path Auto.
- **BE cần:** `GET /strategy/availability` hoặc mở rộng `/platforms` với `capability_status` + `last_verified_at` để FE cache đúng.

### GAP-03: Task submission từ Workspace (BE-S3)
- **Đã có BE:** `POST /tasks` (submit), `GET /tasks/recent`, `GET /tasks/{id}/events`.
- **FE đã nối (đủ điều kiện):** composer gửi `RuntimeService.create()` khi `beOnline === true`; BE offline → fail-closed, giữ demo local + note rõ. Không auto-retry post.
- **Còn thiếu:** BE chưa trả `strategy_id` đã resolve + evidence link về conversation (quan hệ Conversation ↔ Task N:M hiện chỉ ở FE demo). Cần BE lưu `conversation_id` trên task record.

### GAP-04: Sync demo scenario ↔ BE tasks (BE-S4)
- **Hiện trạng:** scenario tasks (`task-kans-*`) là demo local (localStorage `miro-demo-scenario-v1-*`); BE tasks là source of truth riêng. FE hiển thị cả hai nhưng chưa merge.
- **BE cần:** quyết định merge/migration path (giữ demo namespace riêng, BE tasks hiển thị section "BE thật"). FE không tự merge để tránh fake receipt.

## Không làm trong FE (guard)
- Không xây scoring/ML chọn strategy trong React.
- Không fake số liệu tiết kiệm/token/thời gian khi BE chưa có method.
- Không hardcode ID demo (`res-kans-kol`, `ana-kans-01`, `res-kans-kol/ana-kans-01 check`) làm điều kiện availability.
- Không live publish/WRITE, không push — task này read-only + demo submit có điều kiện.
