# MIRO — CX-01/CX-02 Correction Handoff (FE, Unified)

> Phạm vi: chỉ FE correction tối thiểu trên Unified. Không push, không BE, không History/Schedule/DeerFlow.

## 1. Candidate

| Mục | Giá trị |
|---|---|
| Correction SHA | `22fcf2c` (branch `fix/cx01-cx02-workspace-ds`) |
| Parent/base | `39adfde` (Unified: BE 86cdbbe + FE 5b8f73f) |
| Clean verify worktree | `C:/Miro-cx-verify-22fcf2c` @ `22fcf2c` (giữ nguyên) |
| Remote | chưa push — chờ duyệt |

## 2. Findings disposition

### CX-01 — Product Entry Route: CONFIRMED & FIXED
- `39adfde`: `/` → `/workspace` → trang handoff stub (YoucareShell + link), `AiWorkspacePage` không được mount.
- Fix (`apps/web/src/app/workspace/page.tsx`): mount `AiWorkspacePage` thật, tái dùng idempotency `useIdemKey` + API wiring hiện có. Không xây Workspace mới.
- Navigation config đã trỏ `/workspace` → AiWorkspacePage (giữ nguyên).

### CX-02 — Design System Compliance: CONFIRMED & FIXED (phạm vi tasks-live + entry flow)
- `tasks-live/page.tsx` + `tasks-live/[id]/page.tsx`: raw `<input>`/`<button>`, inline hex (`#eceaf4`, `#B52E2E`, `#fafaff`).
- Fix: thay bằng `TactileInput`/`TactileButton` từ `TactileCommonComponents`, màu qua DS tokens (`--ds-*`, `--sem-error-fg`). `data-testid` giữ nguyên.
- DESIGN_SYSTEM docs: `docs/foundation/DESIGN_SYSTEM.md` (223 dòng canonical) + `DESIGN_SYSTEM.md` (quick entry) đã commit kèm provenance FE owner — trước đó untracked, không tồn tại trong candidate.
- Không redesign toàn bộ FE; các violations tương tự ở 23 pages Youcare khác nằm ngoài scope, bàn giao Reviewer quyết định.

## 3. Clean verification (worktree `C:/Miro-cx-verify-22fcf2c` @ exact `22fcf2c`)

- `npm ci` — PASS.
- `npm run typecheck` — PASS, exit 0, 0 lỗi.
- `npm run build` — PASS, 75/75 pages. `/workspace` 12.5 kB (AiWorkspacePage thật) thay vì stub.
- Smoke production (`next start` :3200): `/` → redirect `/workspace` OK; `/workspace` mount AiWorkspacePage thật (snapshot: AppShell + nav + main workspace content); `/tasks-live` form Tactile inputs + buttons render đủ, BE-empty state trung thực; console chỉ còn extension noise.

## 4. Diff tóm tắt (5 files)

- `apps/web/src/app/workspace/page.tsx` — CX-01 mount.
- `apps/web/src/app/tasks-live/page.tsx` — Tactile inputs/buttons + DS tokens.
- `apps/web/src/app/tasks-live/[id]/page.tsx` — Tactile buttons/inputs + DS error tokens + evidence block tokens.
- `docs/foundation/DESIGN_SYSTEM.md`, `DESIGN_SYSTEM.md` — canonical docs + provenance.

## 5. Freeze

Dừng phát triển trên correction branch. Mọi việc tiếp theo qua Integration Owner / Reviewer Delta Acceptance.
