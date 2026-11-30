# MIRO — FE Preservation & Completion Verification (2026-11-30, Work Packages A–H)

> Phạm vi: FE-owned. Không sửa BE, không live publish/WRITE, không push.
> Không commit file agent khác, không đụng docs/ba-ben/.

## A. Asset Preservation (kiểm kê ownership)

- FE candidate commits (ownership FE lead): `59ff74d` + `ffb0977` + `c3fd1ac`.
- Working tree có ~40 modified + ~86 untracked — đa số thuộc session khác:
  - Rewrite lớn lẫn ownership session khác: `WorkflowsPage.tsx` (2013 dòng), `ProjectsPage.tsx`
    (1562), `KnowledgePage.tsx` (1112), `tasks-live/*`, `runtime/page`, `activity/page`,
    `schedules/page`, `MediaStudioPage`, `kans377-scenario.ts` (50 dòng demo-labels),
    `be-proxy.ts` (MIRO_BE_BASE), `AGENTS.md`, `docs/README.md`, `be-antigravity-handoff.md`.
  - Không commit các file này (không phải FE ownership batch này).
- Batch này chỉ stage: `BeTaskOpsPanel.tsx`, `CreativeStudioWorkspace.tsx`,
  BFF `apps/web/src/app/api/studio/**` (6 files), `studio.service.ts`, verify doc này.

## B. Gap reconciliation vs BE successor 181ebd2 (re-probe trực tiếp, không dùng BE cũ)

BE probe: worktree `be-closeout` @181ebd2, cô lập TEMP dirs, cổng 8774.

| Gap | Kết quả trên 181ebd2 | Trạng thái FE |
|---|---|---|
| G-RESTART-01 | FIXED — restart tạo run thật (router auto-schedule); chủ cũ còn sống → 200 `needs_attention` + `OWNERSHIP_UNKNOWN` (không còn silent no-op) | FE hiển thị đúng semantics mới (đọc lại state, hiện error.code + retry, không báo giả) |
| G-STUDIO-01 | FIXED (STU-CREATE-01) — `POST /studio/project` 201 `project-*`, persist thật; reload GET 200; timeline op 200 | FE wiring thật: StudioService + BFF passthrough + modal tạo project thật 201 |
| G-HIST-500 | STALE (hết lỗi) — `GET /threads/history?publication_id&render_id` 200 honest-empty; param sai → 422 (không 500) | Giữ nguyên (không cần fix FE) |
| G-TOPROJ-01 | PARTIAL — 202 + 409 `REQUEST_ID_CONFLICT` đúng khi trùng request_id khác nội dung; schema yêu cầu `source_url` (không phải `research_id`) | Giữ nguyên FE (research service hiện tại chưa dùng to-project; không wiring sai schema) |
| G-ACTOR-01 | Chưa re-probe full (schema publish mới: publication_id/attempt_id/render_id) | FE không hiển thị ACTOR_MISMATCH giả; dry-run badge giữ nguyên |
| G-LIB-01 | `GET /library/assets` 200 `[]` trên 181ebd2 (không 404) | Giữ nguyên FE (read-only, fail-closed) |
| G-KNOW-01 / G-PROJ-01 | BE_MISSING thật — `/knowledge`, `/projects` 404 trên 181ebd2 | FE giữ nhãn Demo local, không fake BE |
| G-CONV-01 | BE_MISSING thật — `/conversations` 404 | FE giữ boundary Slice05 (composer BE submit + demo song song) |

## C. Defect/business-outcome reconciliation

- F-RESTART-01 → nâng lên semantics 181ebd2: hiện `needs_attention` + error.code
  (`OWNERSHIP_UNKNOWN` / `REMOTE_RESULT_UNKNOWN` / `RESTART_BUDGET_EXHAUSTED` /
  `TASK_NOT_RESUMABLE`), gợi Resume/reconcile/tạo mới. Không còn text silent no-op cũ.
- F-SAVE-01 (Studio Save) → hoàn thiện thật phần contract cho phép: Create Project 201 persist.
  Timeline ops/preview/export đã có BFF passthrough + StudioService; Editor save canvas vẫn Demo local
  (BE chưa có op persist editor-canvas → ghi dependency, không fake).
- F-RECEIPT-01 → giữ nhãn Demo receipts (BE chưa có receipt production cho FE route này).
- Render Queue → giữ `queued-demo` (BE `/studio/render` chưa verify cho FE trong batch này;
  preview/live honest `needs_attention` khi chưa có media — không báo rendered giả).
- INT-FE-01/02/03/04, INT-CT-01, INT-GAP-01: fixture fallback giữ fail-closed + nhãn tách biệt;
  HEX là Tactile palette hợp lệ (tokens), không vi phạm; contracts đồng bộ từ 181ebd2 OpenAPI.

## D. Capability coverage (BE 181ebd2 → FE)

| Operation | FE |
|---|---|
| POST /studio/project (201) | WIRED_AND_VERIFIED (StudioService + BFF + journey Create→Reload→timeline op 200 trên 8774) |
| POST /studio/timeline/op/undo/redo | WIRED passthrough (BFF + service; UI editor-canvas chưa bind — DEFERRED, không fake) |
| POST /studio/preview/live, /studio/export/plan | WIRED passthrough (BFF + service; honest needs_attention khi chưa media) |
| POST /tasks/restart/resume | WIRED_AND_VERIFIED semantics mới |
| POST /research/to-project, /threads/* | AVAILABLE_NOT_WIRED (schema BE mới, FE hiện tại chưa có UI đúng schema — không wiring sai) |
| Library 7 GET | WIRED read-only |
| STT/VLM/live publish/MD-01..08 | POLICY_BLOCKED / BACKEND_MISSING — không mở |
| Knowledge/Projects/Conversation | BACKEND_MISSING — nhãn Demo, giữ boundary |

## E. Visual preservation

- Không redesign; Tactile tokens/components giữ nguyên; modal Studio dùng TactileModal/Input/Button.
- Không beauty-masking: UNKNOWN/PARTIAL/needs_attention hiện đúng tone + error code.

## F. Verification

- Typecheck PASS (exit 0). Build PASS 87/87 pages (82 cũ + 5 BFF studio mới).
- 14/14 routes 200 trên `http://localhost:3000` (dev mới).
- Journey thật trên BE 181ebd2 (:8774): Create 201 `project-3713d90032de` → Reload GET 200 rev(title) →
  timeline add_track 200 → preview honest needs_attention → to-project 409 đúng → restart semantics mới đúng.
- BE production :8770 (baseline cũ) chưa có `POST /studio/project` → BFF trả đúng 404 fail-closed,
  UI báo "thử lại khi BE sẵn sàng", không fake. (FE candidate target BE successor 181ebd2 sau acceptance.)

## G. Handoff (Integration Owner)

- Candidate SHA: (sau commit batch này — xem git log).
- Worktree: `C:/Miro` branch `ui/port-prototype-v2`.
- BE contract revision: `181ebd2` (successor; `bf930d2` baseline cũ thiếu Studio Create).
- Closed: Studio Create thật, Restart semantics mới, 10/10 FE defects batch trước, typecheck/build/routes.
- Remaining (BE Owner): seed/accept 181ebd2 lên :8770; Editor-canvas persist; research/to-project UI đúng schema;
  Knowledge/Projects/Conversation APIs.
- Lệnh: `npm run typecheck`, `npm run build`, dev `npm run dev` (:3000).
- Không push (chờ duyệt).
