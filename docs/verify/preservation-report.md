# MIRO — Preservation & Recovery Report (WP-B)

> Owner: Integration Owner. Ngày: 2026-11-30. Không push (chưa có PO approval).
> Backup tại: `C:\Users\Admin\AppData\Local\Temp\miro-preserve-20261130\`
> Verify clone tại: `C:\Users\Admin\AppData\Local\Temp\miro-verify-20261130\`

## B1. Triage — nguồn gốc ">10.000 files"

| Nhóm | Đếm | Tính chất |
|---|---|---|
| `C:/Miro` tracked | 1.387 files | Source Miro thật sự |
| `C:/Miro` modified (unstaged) | 40 files | FE session: 39 `apps/web` + AGENTS.md + docs (BE không đụng) |
| `C:/Miro` staged | 0 | Không có gì staged |
| `C:/Miro` untracked paths | 86 paths | Chứa **~275.434 files** — xem phân rã dưới |
| `C:/Miro` ignored | 1.983 paths | Đúng ignore (node_modules 24.426, `.next`, `repos/_research`, pycache…) |
| Unpushed commits | BE 72 (vs origin/main) · FE 1 (`c3fd1ac`) · slice05 local-only | Đã bundle hết |
| Stash | 0 (mọi worktree) | Không có gì kẹt trong stash |
| Nested git `repos/*` dirty | 9/10 sạch, `rea-video` 1 untracked `.md` | Không mất mát |

Phân rã 86 untracked paths (~275.434 files):

| Nhóm | Files | Hướng xử lý |
|---|---|---|
| 12 nested `repos/` clones (deer-flow 71k, openclaw 62k, workflow 46k, `_research` env…) | ~267.000 | EXTERNAL_REPOSITORY — mỗi repo có `.git` riêng, dirty≈0 → **không đưa vào history Miro**, giữ nguyên tại chỗ |
| `apps/web` build/log/scaffold mới (routes, design-system, logs) | ~43 paths | SESSION_OWNED (FE) — FE Owner quyết định commit |
| `docs/` verify/design-system/bao-cao mới | 20 paths | DOCUMENTATION — FE/BE owner quyết định |
| Root reports (`ws30d-*.txt/json`, scope, DESIGN_SYSTEM.md…) | ~10 files | RESEARCH/EVIDENCE — giữ, commit chọn lọc |
| `prototype/`, `Tổng hợp ideas/` | 2 paths | PROTOTYPE — giữ branch riêng nếu cần |

**Kết luận B1:** "10k+ files chưa quản lý" = nested externals + FE working set + research docs. Source Miro tracked chỉ 1.387 files, sạch sẽ.

## B2. Asset Classification

| Class | Ví dụ | Hướng xử lý |
|---|---|---|
| SOURCE_CODE | `apps/backend/src`, `apps/web/src` (tracked) | Đã quản lý; 40 modified chờ FE commit |
| CONTRACTS | `contracts/*.json` (8 files) | BE-owned, đã chốt `181ebd2` |
| TESTS | `apps/backend/tests` | BE-owned, 629+3+0 |
| DOCUMENTATION | `docs/verify/*`, design-system | Owner tương ứng |
| RESEARCH | `docs/trao_doi_chatgpt`, `repos/_research` (tracked 163) | Giữ, không merge vào product |
| EXTERNAL_REPOSITORY | 10 nested `repos/*` có `.git` | Boundary cứng — không add vào Miro |
| DEPENDENCY | `node_modules` (24k), `.venv` | Ignored, tái tạo được |
| GENERATED | `.next` (200 files), `tsconfig.tsbuildinfo`, build logs | Ignored/không commit |
| RUNTIME_DATA | `C:/Miro/var` (tasks.db 270KB + WAL 3.3MB tĩnh, journals…) | Snapshot nhất quán (xem B3), không push |
| SENSITIVE | Không phát hiện trong status (`.env`/secret/cookie/token: 0 hit) | Quét lại toàn history trước push |
| SESSION_OWNED | 40 modified + 86 untracked | FE Owner (FE), BE đã chốt BE |
| CONFLICT | Không có competing implementation trong scope | — |
| UNKNOWN | Không còn sau triage | — |

## B3. Preservation — đã thực hiện

| # | Tài sản | Phương pháp | Kết quả |
|---|---|---|---|
| 1 | BE `be-closeout` `181ebd2` | `git bundle` + verify | OK — SHA khớp khi clone |
| 2 | FE `ui/port-prototype-v2` `c3fd1ac` | `git bundle` + verify | OK — SHA khớp |
| 3 | Slice05 `ac59ea3` | `git bundle` + verify | OK — SHA khớp, working CLEAN |
| 4 | Baselines (`bf930d2`, `87b9bc9`, `origin/main`) | `git bundle` + verify | OK — complete history |
| 5 | FE 40 modified working | file-level copy (39/39 tồn tại) + patch UTF-8 (evidence bổ sung) | 39 files + 1 deleted-file HEAD (40KB) đã lưu |
| 6 | File FE xóa trong working (`MIRO-Research-Consolidation-v1.md`, 319 dòng) | `git show HEAD` → `DELETED-*.md` | OK 40.195 bytes |
| 7 | Runtime DBs (`tasks`, `publications`, `conversations`, `renders`, `threads-library`) | `sqlite3 backup API` (nhất quán, WAL tĩnh, PO 8770 không đụng) | OK — `tasks.db` snapshot 344KB |
| 8 | Runtime JSON (`connections-accounts`, `threads-day-plan`) | copy2 | OK |
| 9 | Deleted-file + filelist manifest | `fe-working-filelist.txt` | OK |

Không backup: `node_modules`, `.next`, `.venv`, nested `repos/` nội dung (có `.git` riêng + dirty≈0, giữ tại chỗ).

## B4. Recovery Verification (môi trường cách ly `miro-verify-20261130`)

| Check | Kết quả |
|---|---|
| Clone BE bundle → checkout `be-closeout` | SHA `181ebd2` khớp exact |
| Clone FE bundle → checkout `ui/port-prototype-v2` | SHA `c3fd1ac` khớp exact |
| Clone slice05 bundle → checkout `slice05/p0-p1` | SHA `ac59ea3` khớp, working CLEAN |
| FE working patch `apply --check` trên clone sạch | **KHÔNG apply sạch** (CRLF/autocrlf context) — patch giữ làm evidence bổ sung, **file-level copy là bản phục hồi chính** (39/39 + 1 deleted) |
| Runtime DB snapshot mở được | Chưa verify mở (ghi NOT_VERIFIED dưới) |
| Untracked nested repos | Giữ tại chỗ, không cần restore (dirty≈0) |

**Chưa kiểm chứng:** mở DB snapshot bằng sqlite3 + đếm bảng; restore nested repo từ remote (có `.git` riêng nên rủi ro thấp). Không tuyên bố "toàn bộ an toàn" cho 2 mục này.

## B5. Ownership & Reconciliation

- BE changes (`181ebd2`): BE-owned, đã bundle — chờ Reviewer, không ai khác sửa.
- FE changes (40 modified + untracked `apps/web`, `docs` mới): **FE Owner** — BE không commit hộ, không `git add -A`.
- Deleted tracked file (`MIRO-Research-Consolidation-v1.md`): nội dung đã bảo toàn; quyết định restore/xóa thuộc owner docs (ghi rõ trong closeout).
- Nested repos: owner tương ứng/deer-flow session — không đụng.
- Không phát hiện competing implementations trong scope BE/FE canonical.

## B6. Git Ignore & Boundaries (đề xuất, CHƯA áp dụng — cần FE Owner đồng ý vì ảnh hưởng working tree FE)

- `.gitignore` hiện tại đã cover: `node_modules/`, `.next/`, `.venv/`, `var/`, `.miro-runtime/`, pycache.
- Thiếu đề xuất: `apps/web/*.log`, `apps/web/test-results/`, `apps/web/e2e/`, `ws30d-*`, `scope-ws*.txt`, `*.tsbuildinfo`, `repos/*` (explicit, trừ `repos/tong-hop-repos/*.md` + `repos/_research` đã tracked — cần quyết định thu hẹp).
- Không dùng `.gitignore` để che source chưa xử lý; không xóa tài sản để giảm số.

## B7. Commit Consolidation — trạng thái

- BE: đã chốt `181ebd2`, working CLEAN — không còn gì để commit.
- FE: 1 unpushed `c3fd1ac` + 40 modified + untracked mới — **thuộc FE Owner**, BE không chiếm ownership.
- `docs/verify/project-state.md` + `preservation-report.md` (file này): BE-owned, sẽ commit vào `be-closeout` ở cuối batch cùng disposition WP-C/D + manifest WP-E.

## B8. Remote Synchronization

- Chưa push bất kỳ gì (đúng policy — cần PO approval).
- Sẵn sàng khi được duyệt: `be-closeout` (1 commit `181ebd2` trên `bf930d2`), FE branch + working (do FE Owner push), bundles có thể upload làm preservation copies.
- Pre-push checklist khi PO duyệt: secrets toàn history, file-size/binary, external boundaries, đúng remote/branch.

## B9. Closeout checklist

| Điều kiện | Trạng thái |
|---|---|
| Giải thích nguồn gốc + số lượng files | ĐẠT (§B1) |
| Tài sản quan trọng được bảo toàn | ĐẠT (§B3: 4 bundles + 40 working files + DB snapshots) |
| Recovery evidence | ĐẠT MỘT PHẦN — bundles verify OK; DB mở lại + patch-apply NOT_VERIFIED (ghi rõ) |
| Source hợp lệ commit đúng ownership | BE ĐẠT (`181ebd2`); FE CHỜ FE Owner |
| Implementation chưa hoàn thiện giữ đúng nơi | ĐẠT (slice05/prototype/nested tách riêng) |
| Dependencies/generated quản lý đúng | ĐẠT (ignored + lockfiles giữ) |
| External boundaries bảo toàn | ĐẠT (không nested nào vào history Miro) |
| Secrets không lên remote | Chưa push gì; scan working sạch; full-history scan khi PO duyệt |
| Branches cần push đã verify + chuẩn bị | ĐẠT (bundles sẵn) |
| Tài sản chưa xử lý có lý do + owner | ĐẠT (FE working → FE Owner; nested → session owners) |
| Không gián đoạn runtime/session khác | ĐẠT (PO 8770 không đụng, không sửa worktree khác) |

Phân biệt: PRESERVED (bundles + copies OK) / COMMITTED (BE `181ebd2` local; FE chờ owner) / PUSHED (chưa — cần PO) / INTEGRATED (WP-E) / RELEASED (không — PO + Reviewer).
