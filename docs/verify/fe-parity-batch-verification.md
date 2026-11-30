# MIRO — FE Parity Batch Verification (2026-11-30)

> Phạm vi: FE-A runtime infra + FE-B defect corrections + FE-C Studio labels + FE-G visual protection.
> Không sửa BE, không live publish/WRITE, không push.

## 1. Snapshots

| Thành phần | Snapshot |
|---|---|
| FE branch | `ui/port-prototype-v2` |
| FE commits | `59ff74d` (batch 1) + `ffb0977` (batch 2) — chưa push |
| BE | `bf930d2` Canonical (613+3+0, OpenAPI 100/97) |
| BE runtime | `http://127.0.0.1:8770` — `/health` 200 `{"status":"ok"}` |
| FE runtime | `http://localhost:3002/overview` 200 (dev mới; cổng 3000/3001 còn process cũ) |
| Mode | REAL qua rewrite `/api/*`→BE (NEXT_PUBLIC_API_BASE) + Demo fixture KANS-377 song song, fail-closed + nhãn rõ |

## 2. Build & regression

| Check | Kết quả |
|---|---|
| Typecheck (`tsc --noEmit`) | PASS (exit 0, 3 lần: tc1/tc2/tc3) |
| Build (`next build`) | PASS — 81/81 pages, exit 0 (build-parity.log + build-parity2.log) |
| Hydration | 3 guards Sidebar PASS (sidebarMode, badge đếm, collapse groups) — reload hết lỗi |
| Routes | 14/14 routes 200 (overview, tasks, workspace, studio, editor, publishing, research, library, knowledge, projects, runtime, settings, integrations, schedules) |
| BE probes | `/health /platforms /connections/accounts /schedule/day-plan` 200 · `/studio/project/{id}` lạ 404 thật · `/threads/history` id lạ 500 (G-HIST-500 giữ nguyên) · `research/search` 200 `metadata_only` · `research/to-project` 500 (G-TOPROJ-500 giữ nguyên) |

## 3. Defect closure matrix

| ID | Sửa | Evidence |
|---|---|---|
| F-RESTART-01 | Không báo "thành công" giả — đọc lại state thật sau mutation; `stopped` sau restart → báo G-RESTART-01 rõ + gợi Resume/tạo mới | `BeTaskOpsPanel.tsx` runMut refetch · `tasks-live/[id]/page.tsx` act refetch |
| F-DUALID-01 | Task scenario gắn nhãn `[Demo local]`; timeline BE item nêu rõ tách biệt fixture | `kans377-scenario.ts` title prefix · `AiWorkspacePage.tsx` beItem content |
| F-FIELD10-01 | Gỡ claim "Đã sinh Artifact MP4 48s (sha256…)" → nhãn Demo + điều kiện render thật | `AiWorkspacePage.tsx` field 10 |
| F-RECEIPT-01 | Ô receipts gắn "Demo — chưa có receipt BE thật" | `TactilePublishingPage.tsx` |
| F-PERSIST-01 | Không sửa (localStorage scenario là Demo-by-design, đã nhãn) — giữ nguyên |
| F-TAB-01 | Inspector tab sync URL `?inspector=` sau mount + replaceState khi đổi tab (không hydration mismatch) | `AiWorkspacePage.tsx` useEffect + onClick |
| F-POLL-01 | `refetchIntervalInBackground: false` global — tab ẩn không poll BE | `query-client-config.ts` |
| F-DEAD-01 | Probe `/api/studio/project` trả kết quả BE thật (404/409 phân biệt) thay vì dead code | `CreativeStudioWorkspace.tsx` |
| F-SAVE-01 | Badge "Saved local (Demo — chưa persist BE)" + render queue `queued-demo` + sha256 demo-local | `VideoEditorWorkspace.tsx` · `CreativeStudioWorkspace.tsx` |
| F-NAV-01 | Không sửa (session khác sở hữu navigation-config) — giữ nguyên |

## 4. FE-A runtime infra (delta)

| Mục | Trạng thái |
|---|---|
| HTTP envelope | Có sẵn (`http.ts` MiroApiError kind + fail-closed) — giữ nguyên |
| Query keys | Có sẵn (`query-keys.ts`) + invalidate sau mutation — giữ nguyên |
| BFF/rewrite | Có sẵn (`next.config` rewrite + `be.ts`/`be-proxy.ts`) — giữ nguyên |
| Idempotency | **MỚI**: `useIdemKey` — key giữ tới submit success rồi rotate; 2 điểm submit (TasksPage quick dispatch, BeTaskOpsPanel) đã dùng |
| Duplicate prevention | `disabled={pending/busy}` + idempotent key — OK |
| Poll/backoff tab ẩn | **MỚI**: `refetchIntervalInBackground:false` + helper `visiblePollInterval` |
| Retry policy | queries retry 1, mutations retry 0 — đúng (không auto-retry post) |
| Real/Demo separation | Nhãn Demo/BE_PENDING/GAP ở workspace, studio, receipts, knowledge, projects — OK |

## 5. BE–FE Capability Parity (delta vs baseline PARTIAL)

| Domain | Trước | Sau batch này |
|---|---|---|
| Tasks/submit/stop/approve | L3 (schema đúng, restart BROKEN) | L3 + F-RESTART-01 đóng ở FE (BE G-RESTART-01 còn) |
| Workspace composer | L3 + nhiễu dual-ID | L3 + nhãn Demo/BE tách bạch, tab sync URL |
| Scheduler | L3 | L3 (không đổi — BE 200 thật) |
| Research/MediaIntel | L3 metadata_only | L3 (verify BE 200 `metadata_only` thật) |
| Library/trace | L3 (404 forward đúng) | L3 (không đổi) |
| Publishing dry-run/reconcile | L3 + receipt demo lọt | L3 + nhãn Demo receipts rõ |
| Platforms/Accounts/Diagnostics | L4/L3 | Không đổi (BE 200 thật) |
| Studio/Editor | L1 UI-only + fake save/sha256 | L1 UI-only + **trung thực** (save local Demo, render queued-demo, probe BE thật, G-STUDIO-01 nhãn rõ) |
| Projects/Knowledge | L1 không nhãn | L1 + nhãn Demo/GAP rõ (subtitle) |
| Browser/Desktop | Read-only Demo | Không đổi (đúng policy) |

## 6. Backend blockers (chuyển BE, không tự sửa)

- G-CONV-01 (Conversation API absent) · G-STUDIO-01 (0 project thật) · G-RESTART-01 (restart silent no-op 200) · G-HIST-500 · G-TOPROJ-500 · G-ACTOR-01 (`@` verify_actor) · G-LIB-01 (không GET /library) · G-KNOW-01 · G-PROJ-01.
- Schema `TaskVideo`: XOR `source`/`project_id` — payload FE hiện tại đã đúng (không cần sửa).

## 7. File ownership (2 commits, chưa push)

- `59ff74d`: idempotency.ts (mới), query-client-config.ts, TasksPage, BeTaskOpsPanel, CreativeStudioWorkspace, VideoEditorWorkspace, TactilePublishingPage, GlobalSidebar, AiWorkspacePage.
- `ffb0977`: AiWorkspacePage (F-TAB-01).
- KHÔNG chạm: KnowledgePage/ProjectsPage rewrite + tasks-live refactor + DeerFlow/docs của session khác; không `git add -A`; không đụng `docs/ba-ben/`.

## 8. PO test guide (delta)

1. Tạo task ở `/tasks` → bấm đúp nhanh vẫn 1 task (idempotency) → theo dõi ở `/tasks-live/{id}`.
2. Restart task stopped → message nêu rõ G-RESTART-01 + gợi Resume (không còn "tạo run mới" giả).
3. Mở `/studio` → probe project lạ trả 404 thật + nhãn G-STUDIO-01; hàng đợi render ghi `queued-demo`.
4. Mở `/workspace?inspector=plan` → đúng tab plan sau reload.
5. Tab ẩn → network không poll BE (DevTools).

## 9. Slice05 readiness handoff

- G-CONV-01 giữ nguyên tới Slice05; boundary đã sẵn (composer BE submit + timeline `linkedRoute` + fail-closed).
- Không xây Conversation Engine trong React; không biến run-message thành Conversation API.

## 10. Verdict

**FE Parity batch ĐẠT ở phạm vi đã đăng ký** (FE-A infra delta, 9/10 FE defects đóng hoặc nhãn đúng, Studio trung thực, typecheck+build+14 routes PASS). Verdict tổng vẫn **Functional Application PARTIAL** — các mục còn lại phụ thuộc BE (9 gaps) hoặc session khác (Knowledge/Projects rewrite). **Chưa push, chờ duyệt.**
