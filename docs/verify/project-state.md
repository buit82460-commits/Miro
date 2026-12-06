# MIRO — Shared Project State & Continuity (WP-A)

> Owner: Integration Owner (BE Lead). Cập nhật xuyên suốt batch, không chỉ cuối batch.
> FE/Reviewer cập nhật handoff thuộc ownership mình qua file riêng, không ghi đè.
> Phân biệt **Engineering-reported** vs **Independent-Accepted** — không tự ACCEPTED.
> Bốn nguồn sự thật: Git = source hiện tại · History = việc đã làm · Schedule = việc cần làm · Project State (file này) = trạng thái tổng thể + hướng hiện hành. Không nguồn nào thay thế nguồn khác — History/Schedule nói gì vẫn phải đối chiếu Git + runtime trước khi kết luận.

Cập nhật: 2026-12-06 (P0 LAND — development baseline chung tại `C:/Miro`, branch `dev/p0-unified` = `adce5ee`, Engineering-reported, NOT ACCEPTED; accepted release giữ nguyên `2fc46cf`).
P0 LAND (`C:/Miro`, branch `dev/p0-unified`, HEAD `adce5ee`, tracked clean — chỉ untracked `.playwright-mcp/` logs cũ, LOCAL_ONLY — REMOTE_SYNC_PENDING, no upstream): từ canonical `2fc46cf` merge FE Phase A `d034e9b` + BE checkpoint `77547c3` (dev, NOT ACCEPTED) + Workflow M1 `ca30889` (PARTIAL native exec, đã port remediation `NATIVE_BLOCKED_NO_CONTRACT` + RunStatus docs từ `69a8569`, KHÔNG port Hotfix browser) + capability contract `12b94e2` + test-isolation fix `3bac43d` + governance. Final HEAD `adce5ee` = `63bb182` (land) + AGENTS.md baseline section. Testing trên `C:/Miro`: BE 54/54 targeted PASS + guards PASS; FE tsc exit 0 + `next build` PASS; runtime port 18771 (DB `C:/Temp/cmiro-run`, PYTHONPATH `C:/Miro/apps/backend/src`): /tasks 200 empty-honest, /settings/ai-provider 200 has_key=false, conv POST 200 + message 200 accepted, wf POST 201, manual run 201 → status running → stop 200 → stopped. Server dừng, port sạch. Preserve refs (không merge): B3 `ac59ea3`, Hotfix `be17908`/`fffce6a` + local refs `preserve/*`. History task `p0-unified-integration`. Công việc tiếp theo: Schedule (FE Phase B, BE contract ACCEPTED, Workflow M2-, Hotfix land quyết định riêng); 2 process tàn dư test Backend (python 11620 uvicorn mồ côi, 13816 pytest slice04) ghi nhận, không kill.
Checkout hiện tại (`git rev-parse HEAD` 2026-12-01): **`9882826`** branch `batch00/convergence`, tracked tree sạch (chỉ untracked: `.playwright-mcp/` logs, `var-backup-*`).
Accepted baseline: **`9882826`** (`batch00/convergence`, remote khớp exact SHA; BE diff rỗng vs `7278e76` nên regression 645P/3S/0F vẫn bao phủ BE; FE Data Honesty + browser verification thuộc FE Lead — xem History `batch00-final-sync-9882826` ACCEPTED).
Runtime kiểm chứng 2026-12-01: **BE 8770 launcher 200** (root `C:\Miro`, PID 14000) · **FE 3100 200/200** (từ `C:/Miro-batch00`, BFF 95 tasks, wiring `bridge_config`) · **Bridge 18767 launcher** (2 live tabs — Hotfix đang dùng) — runtime operational, FE chưa vào manifest launcher (C:\Miro dirty 9 files FE khác, launcher restart sau khi FE xong).
Context cũ Phase 01B / WP-B→F / candidate `39adfde` / `86cdbbe` / `5b8f73f` bên dưới được GIỮ NGUYÊN làm lịch sử, không phải kế hoạch hiện hành. Kế hoạch hiện hành: **Batch00 → Batch01–08** (§1 mới dưới đây).

## 0. Kế hoạch hiện hành — Batch 00 → Batch 01–08 (sau Full Product Capability Reconciliation)

| Batch | Phạm vi | Trạng thái 2026-12-01 |
|---|---|---|
| Batch 00 | Repository Convergence & Project Foundation | **CLOSED** tại `9882826` (`batch00/convergence`, remote khớp; BE diff rỗng vs `7278e76` nên 645P/3S/0F giữ nguyên; FE Data Honesty `70ed50b`+`374b16a` + continuity `fa695e7` + plan-sync `a5ee911` đã hội tụ fast-forward/cherry-pick — xem History `batch00-final-sync-9882826` ACCEPTED) |
| Batch 01 | AI Workspace & Agent Core | **READY** (chờ giao BE/FE riêng; task record tạo khi bắt đầu, không claim trước) |
| Batch 02 | Browser & Desktop | **PROPOSED** (`verify_via_browser` prod caller dồn về đây) |
| Batch 03 | Research & Library | **PROPOSED** |
| Batch 04 | Media Intelligence & Creative Studio | **PROPOSED** |
| Batch 05 | Video Editor | **PROPOSED** |
| Batch 06 | Publishing & Product Scheduler | **PROPOSED** (`should_auto_pause` dồn về đây) |
| Batch 07 | Automation & Creative Workflow | **PROPOSED** |
| Batch 08 | Knowledge & Skills | **PROPOSED** |

Kế hoạch Batch01–08 giữ trong Project State (file này); task record (`coord/tasks/`) chỉ tạo khi Batch tương ứng bắt đầu với claim + ownership thật — không claim ownership hàng loạt. Limitations kế thừa từ Batch00 (History checkpoint): runtime-sync pending, worker policy → Batch01, Projects approve check, mock/capability gaps → Batch01–08.
Module Schedule hiện có (`POST /schedule/ensure`, day-plan publishing) là **product scheduler** (Batch06), KHÔNG phải tracker kế hoạch Batch01–08 — kế hoạch Batch do History task records + file này quản lý cho tới khi có tracker riêng.

## 1. Roadmap position (Phase 01B — context cũ, giữ làm lịch sử)

Mục tiêu gốc: **Cleaner · Stronger · More Capable** — 6 trục: Protect · Stabilize · Clean & Consolidate · Complete · Activate & Prepare · Verify & Handoff.

| Trục | Trạng thái (Engineering-reported) |
|---|---|
| Protect | ĐẠT — acquisition allowlist/SSRF, approval fingerprint, fail-closed gates |
| Stabilize | ĐẠT — D-01..D-04, day-plan concurrency, G-RESTART-01 restart real-run |
| Clean & Consolidate | ĐANG LÀM — WP-B preservation (batch này) |
| Complete | ĐANG LÀM — WP-C gap disposition (batch này) |
| Activate & Prepare | MỞ — V0 pilot prep (WP-F), không Registry/Dispatcher mới |
| Verify & Handoff | ĐANG LÀM — parity matrix + BE→FE handoff, chờ Independent Reviewer |

## 2. Accepted baseline & candidates

| Slot | SHA | Evidence | Acceptance |
|---|---|---|---|
| Canonical baseline | `bf930d2` | full 613+3+0, OpenAPI 100/97 | Accepted (Independent Reviewer, trước batch) |
| BE engineering successor | `86cdbbe` = `181ebd2` + INT-BE-02 real correction (`8afe555`: null-safe stdout/stderr + regression) + docs WP-A→F (branch `be-closeout`, CLEAN) | full **632+3+0** trên `86cdbbe` và replay trên `39adfde` | **Engineering-reported, CHƯA Reviewer-accepted** |
| FE successor | `5b8f73f` (freeze 1–4) trên verify source `fd10250`; clean worktree `C:/Miro-fe-verify-fd10250` | npm ci PASS · typecheck 0 lỗi · build 75/75 (FE-reported) + replay trên `39adfde`: npm ci 142 PASS · tsc 0 lỗi · build PASS | **FE-owned, Engineering Freeze, CHƯA push remote (remote còn `6d73cc9`)** |
| Integration unified | **`39adfde`** (`C:/Miro-unified`, branch `integrate/20261201-be86cdbbe-fe5b8f73f`) = BE `86cdbbe` + FE `5b8f73f` | BE 632+3+0 · FE npm ci 142 pkgs PASS · tsc 0 lỗi · build PASS (49 pages + 58 API routes) · smoke 18770 PASS · secrets clean · tree CLEAN | **Engineering-reported, CHỜ Reviewer nghiệm thu + PO push approval** |
| Integration cũ | `ea5d563` | FAIL — thiếu DS files, tsc PASS phụ thuộc dirty tree | **RETIRED, không dùng** |
| FE parity batch | `59ff74d` + `ffb0977` + `c3fd1ac` (branch `ui/port-prototype-v2`) | tsc PASS, build 81/81, 14/14 routes 200 | **Engineering-reported (FE), chưa integrated** + 40 modified working |
| Slice05 P0-P1 | `ac59ea3` (branch `slice05/p0-p1`) | 20 tests + tsc/build clean (theo log) | Ngoài canonical — tích hợp riêng, không merge batch này |
| Diverge `c535ea9` (Miro-final) | NOT baseline | — | Không dùng |

Ancestry: `87b9bc9` → `bf930d2` → `181ebd2` (verified `merge-base --is-ancestor`).

## 3. Active workstreams & ownership

| Workstream | Owner | Worktree/branch | Trạng thái |
|---|---|---|---|
| BE closeout + integration lead | BE (tôi) | be-closeout `181ebd2`, CLEAN | Đang chạy batch A→Z |
| FE parity + ownership FE files | FE Owner (Antigravity) | `C:/Miro` `ui/port-prototype-v2` `c3fd1ac` + 40 modified | 126 files FE-agent-reported (40 modified tracked + 86 untracked paths) |
| Acceptance | Independent Reviewer | rev-*/detached (read-only) | Chờ `181ebd2` + integration candidate |
| DeerFlow research | DeerFlow agent | `repos/deer-flow` (nested git, dirty=0) | **Không đụng batch này** |
| Slice05 conversation | session khác | `C:/Miro-slice05` `ac59ea3`, CLEAN | Tách riêng |

Luật: 1 worktree = 1 owner tại một thời điểm; không sửa index/merge trên worktree của session khác.

## 4. File ownership / phạm vi được phép sửa (batch này)

| Phạm vi | Owner | Ghi chú |
|---|---|---|
| `apps/backend/**`, `contracts/**` | BE | Đã chốt `181ebd2` — không sửa thêm trừ khi Reviewer yêu cầu correction |
| `apps/web/**` | FE Owner | BE không sửa FE |
| `docs/verify/be-*.md`, `docs/verify/project-state.md` (file này) | BE | State + handoff BE |
| `docs/verify/fe-*.md` | FE Owner | BE không sửa |
| `docs/ba-ben/**` | ngoài luồng | KHÔNG add/commit/push |
| `repos/*` (nested external) | owner tương ứng | Không đưa vào history Miro |
| `C:/Miro/var`, PO runtime 8770 | PO/production | KHÔNG đụng; verify dùng TEMP ports |

## 5. Open findings (đối chiếu WP-D, chi tiết ở parity matrix)

- G-CONV-01 · G-STUDIO-01 (BE đã `POST /studio/project` create-empty — FE re-verify) · G-HIST-500 · G-TOPROJ-500 · G-ACTOR-01 (BE normalize — chờ FE re-probe) · G-LIB-01 · G-KNOW-01 · G-PROJ-01.
- G-RESTART-01: **BE FIXED_VERIFIED** (`181ebd2`), FE đã đóng F-RESTART-01 ở UI — hội tụ ở integration.
- INT-BE-02: **FIXED (real correction `8afe555`,verd review)** — trước đó FIXED_VERIFIED sai (grep 0 hit không phải evidence; dòng 117 crash thật với stdout=None). Severity latent LOW.
- G-STUDIO-01 · G-HIST-500 · G-TOPROJ-500 · G-ACTOR-01 · G-LIB-01: giữ verdict gap-disposition; FE `6d73cc9` đã completion vs BE — re-verify ở integration mới.
- Slice05 P0-P1 (Conversation) — out-of-canonical, track riêng.

## 6. Dependencies

- Integration candidate cần: BE `181ebd2` (có) + FE candidate chốt bởi FE Owner (đang 40 modified chưa commit) + contracts sync (studio 35 ops đã có).
- Push bất kỳ branch nào: cần PO approval (chưa có) — preservation branch chuẩn bị sẵn, chưa push.
- External Agent V0: chỉ dùng assets hiện có, không Registry/Dispatcher/MCP mới.

## 7. Decisions (batch này)

| # | Quyết định | Căn cứ |
|---|---|---|
| D-B1 | Nguồn "10k+ files" = `repos/` nested externals (~267k, dirty≈0) + `node_modules` (~24k, ignored) + 86 untracked paths (~275k files, chủ yếu 12 nested `repos/` clones) — KHÔNG phải source Miro mất quản lý | Triage WP-B 2026-11-30 |
| D-B2 | Không `git add -A`, không đưa nested repos vào history Miro, không xóa để giảm số | Hard boundaries |
| D-B3 | Backup = Git bundles (refs) + working-diff patch + DB snapshot nhất quán (WAL tĩnh, PO runtime không đụng) | WP-B batch này |
| D-B4 | `181ebd2` không tự ACCEPTED — chờ Independent Reviewer | Protocol §4 |
| D-B5 | Slice05/DeerFlow ngoài phạm vi integration candidate này | PO batch §11 |

## 8. Verification evidence (mới nhất)

- BE full suite `181ebd2`: **629+3+0** (~14.4 phút), OpenAPI **101 ops/98 paths** (runtime TEMP, PO 8770 không đụng).
- Preservation bundles (verify OK): `C:\Users\Admin\AppData\Local\Temp\miro-preserve-20261130\` — `be-closeout-181ebd2.bundle`, `fe-portv2-c3fd1ac.bundle`, `slice05-ac59ea3.bundle`, `baselines.bundle`, `fe-working-diff-c3fd1ac-plus.patch` (1.6MB).
- Runtime hiện hành: PO 8770 LISTENING (không đụng) · `C:/Miro/var` WAL tĩnh.

## 9. Next actions

1. WP-B: recovery verification trong môi trường cách ly (clone từ bundle → so SHA + patch apply thử).
2. WP-B: chuẩn hóa `.gitignore`/boundaries + commit consolidation đúng ownership (FE commits do FE Owner).
3. WP-C/D: Phase 01B disposition + gap verdicts từng finding (FIXED_VERIFIED/PENDING/STILL_OPEN/BLOCKED…).
4. WP-E: integration branch/worktree + manifest + engineering verification (không cộng test 2 worktree).
5. WP-F: V0 prep (read-only, assets hiện có) + test protocol, verdict riêng.
6. Bàn giao Reviewer: SHA exact + commands + evidence; push chỉ khi PO duyệt.

## 10. Handoff status

| Handoff | File | Trạng thái |
|---|---|---|
| BE→FE slices A–D | `docs/verify/be-fe-handoff-slice-abcd.md` | Sẵn, `181ebd2` |
| Capability parity A–E + D-04 | `docs/verify/be-capability-parity-slice-abcde.md` | Sẵn, `181ebd2` |
| FE parity batch | `C:/Miro/docs/verify/fe-parity-batch-verification.md` | FE-owned, `c3fd1ac` + 40 modified |
| Project state (file này) | `docs/verify/project-state.md` | BE-owned, cập nhật xuyên suốt |
| Preservation evidence | `docs/verify/preservation-report.md` | Đang lập (WP-B) |
| Integration manifest | `docs/verify/integration-manifest.md` | Mở (WP-E) |
