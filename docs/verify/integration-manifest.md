# MIRO — Unified Integration Manifest (WP-E)

> Branch: `integrate/20261130-be181ebd2-fe-c3fd1ac`, worktree `C:/Miro-integrate`.
> Merge commit: `ea5d563` (BE `181ebd2` + FE `c3fd1ac`, auto-merge clean 0 conflicts).
> 39/40 FE working files đã copy vào tree (uncommitted, FE-owned); 1 file deleted đã bảo toàn nội dung.
> Push/merge production: CHƯA (cần PO + Reviewer).

## Revisions

| Slot | SHA | Vị trí |
|---|---|---|
| BE candidate | `181ebd2` (+ `2e9264a` docs WP-A/B/C/D — merge sau khi Reviewer chốt) | be-closeout worktree |
| FE candidate | `c3fd1ac` + 39 working files (FE Owner commit tiếp) | `C:/Miro` + integration tree |
| Bridge/extension | Không có bridge riêng (FE rewrite `/api/*`→BE trực tiếp) | `apps/web` be-proxy |
| Merge commit | `ea5d563` | `C:/Miro-integrate` |
| Baselines | `bf930d2` (canonical) · `87b9bc9` · `origin/main` @ `18e3af3` | bundles verified |
| Out-of-scope | Slice05 `ac59ea3` · DeerFlow nested · `c535ea9` diverge | Tách riêng, không trong candidate |

## Contracts & API

- OpenAPI BE: **101 ops / 98 paths** (studio 35 ops: +`POST /studio/project`).
- `contracts/*.json`: 12 files (BE-owned, đã chốt `181ebd2`).
- Delta BE→FE: xem `docs/verify/be-fe-handoff-slice-abcd.md` (restart/resume semantics, 422/409 mới, studio create flow, actor/dry-run).

## Runtime config

| Mục | Giá trị |
|---|---|
| Ports | PO 8770 (không đụng) · verify TEMP 8771/8774/8775 · FE dev 3002 |
| Storage | SQLite per-var-dir (`MIRO_BE_DB_DIR` isolation); snapshots nhất quán đã backup |
| Feature flags | `MIRO_BE_SINGLE_INSTANCE` off · guards opt-in off · STT MODEL_MISSING · VLM DENIED |
| Policy boundaries | dry-run default · approval bound fingerprint · Library read-only · no live publish/egress/paid · no migration prod · localhost-only |

## Engineering verification (trên integration tree, không cộng 2 worktree)

| Check | Kết quả |
|---|---|
| BE full suite (`C:/Miro-integrate/apps/backend`) | **629 passed, 3 skipped, 0 failed** (26.9 phút, 2026-11-30) — trùng BE-tree `2e9264a` |
| FE `tsc --noEmit` (deps tại `C:/Miro/apps/web`) | **PASS** (exit 0, không lỗi src; e2e thiếu playwright-types là nợ có sẵn) |
| FE build 81/81 + 14/14 routes | Theo FE report `c3fd1ac` (FE-owned evidence); re-run khi FE chốt working |
| Gap live probes (8775) | 200/201/404/409/422 đúng contract (xem gap-disposition) |

## Known limitations

- FE 40 working files chưa commit (FE Owner) — integration tree giữ uncommitted đúng ownership.
- FE re-probe 4 items FIXED_PENDING_REVIEW/STALE (G-STUDIO-01, G-HIST-500, G-TOPROJ-500, G-ACTOR-01, G-LIB-01) chưa xong.
- Reviewer chưa accept `181ebd2`; push chưa có PO approval.
- Recovery DB reopen + patch-apply NOT_VERIFIED (ghi trong preservation-report).

## Handoff cho Reviewer

1. `git -C C:/Miro-integrate log --oneline -3` → `ea5d563`.
2. BE: `python -m pytest tests/ -q -p no:cacheprovider` trong `C:/Miro-integrate/apps/backend`.
3. FE: `tsc --noEmit` + `next build` trong tree có `node_modules` (`C:/Miro/apps/web`).
4. Probes: boot TEMP (`MIRO_BE_DB_DIR`, `MIRO_STUDIO_ROOT`) rồi chạy bảng gap-disposition §WP-D.
