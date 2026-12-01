# MIRO — Shared Project State & Continuity (WP-A)

> Owner: Integration Owner (BE Lead). Cập nhật xuyên suốt batch, không chỉ cuối batch.
> FE/Reviewer cập nhật handoff thuộc ownership mình qua file riêng, không ghi đè.
> Phân biệt **Engineering-reported** vs **Independent-Accepted** — không tự ACCEPTED.

Cập nhật: 2026-12-01 (FINAL INTEGRATION — candidate `39adfde`, chờ Reviewer + PO).
Worktree chính: be-closeout `86cdbbe` CLEAN. Integration candidate: `C:/Miro-unified` **`39adfde`** = BE `86cdbbe` + FE `5b8f73f` (auto-merge clean, 0 conflicts).
Integration cũ `C:/Miro-integrate` `ea5d563`: **FAIL per Reviewer — RETIRED, không dùng**.
FE: successor `5b8f73f` / verify source `fd10250` (clean worktree `C:/Miro-fe-verify-fd10250`), Engineering Freeze. Remote `origin/ui/port-prototype-v2` vẫn `6d73cc9` (freeze commits chưa push — thuộc FE Owner).

## 1. Roadmap position (Phase 01B)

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
| Integration unified | **`9964a24`** (nhánh `integrate/20261201-be86cdbbe-fe5b8f73f-cx`, parent `6601da4` ← `39adfde`) = targeted correction P0 + CX-03/04/06/05 + 6 trust tests | BE **638+3+0** isolated · FE kế thừa `39adfde` (npm ci 142 PASS · tsc 0 lỗi · build PASS) · smoke 18770 PASS · secrets clean · tree CLEAN | **Engineering-reported, CHỜ Reviewer + PO; replay đúng SHA (worktree đang ở nhánh FE khác)** |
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
