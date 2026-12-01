# MIRO — Preservation Finalization (WP-B, batch 2026-12-01)

> Bổ sung cho `preservation-report.md` (2026-11-30). Không push.

## B1. Refresh Snapshot (FE delta `c3fd1ac` → `6d73cc9`)

| Hạng mục | Trạng thái |
|---|---|
| FE HEAD | `6d73cc9` (đã push remote `origin/ui/port-prototype-v2` — xác minh `ls-remote` khớp) |
| FE working | 36 modified + 43 untracked paths trong `apps/web` (FE-owned, BE không đụng) |
| Bundle mới | `miro-preserve-final-20261201/fe-6d73cc9.bundle` — verify OK, SHA khớp |
| Working backup | `fe-working-6d73cc9/` — 57 files copy + 22 dirs scaffold rỗng (ghi nhận) + filelist |
| BE HEAD | `be-8afe555.bundle` — verify OK |
| Baselines | `baselines-full.bundle` (gốc thiếu 2 refs) → thay bằng verify qua fetch từ BE bundle: `bf930d2` + `87b9bc9` objects đầy đủ, log đọc được |

## B1b. Delta FE Freeze (`6d73cc9` → `5b8f73f`, source `fd10250`)

FE bàn giao successor sau Engineering Freeze — BE chỉ preservation, không sửa FE:

| Hạng mục | Trạng thái |
|---|---|
| Freeze chain | `6d73cc9` → `f8045e6` (Freeze 1: DS tree 10 files) → `85bd83b` (Freeze 2: tasks BFF fail-closed) → `fd10250` (Freeze 3: app shell source) → `5b8f73f` (Freeze 4: verification docs) — `fd10250` ancestor của `5b8f73f` verified |
| Scope check | FE-owned (DS tree + tasks BFF + app shell + docs); **không unrelated DeerFlow/Slice05 source** — `repos/_research/deer-flow/*` trong merge là research docs đã có trong FE history, không phải source merge mới |
| Delta preservation | `fe-freeze-patches/` — 4 format-patches `6d73cc9..5b8f73f` (bundle range tạo rỗng do shallow quirk → format-patch là phương án thay thế, đủ khôi phục) |
| Unified candidate | `39adfde` trên `C:/Miro-unified` (parents `86cdbbe`+`5b8f73f`, tree CLEAN) — là source of truth cho verification, không phải patch/bundle |
| Remote | `origin/ui/port-prototype-v2` vẫn `6d73cc9` (freeze commits chưa push — FE Owner + PO quyết định) |
| Dirty source | **Không copy** từ `C:/Miro` dirty (116 entries) hay `C:/Miro-fe-verify-fd10250` (`tsconfig.tsbuildinfo` modified regenerable) vào candidate |

## B2. Recovery Verification (đóng các mục NOT_VERIFIED cũ)

| Mục | Kết quả |
|---|---|
| 3 bundles clone SHA khớp | VERIFIED (BE/FE/slice05 trước đây; FE `6d73cc9` batch này) |
| Baselines refs | VERIFIED qua fetch: `bf930d2`, `87b9bc9` resolve + log đúng |
| DB snapshots (5 files) | VERIFIED trên bản copy: `pragma integrity_check` = **ok** tất cả; tables đúng schema (tasks 4, publications 1, conversations 7, renders 1, threads-library 4) |
| JSON snapshots (2 files) | VERIFIED: valid JSON, keys đúng |
| Working-tree restore (file-copy) | VERIFIED kích thước: 39 files cũ + 57 files mới tồn tại đúng size; 1 deleted-file HEAD (40.195 bytes) đã lưu |
| Patch apply | NOT APPLICABLE — file-copy là phương án chính và đầy đủ; patch giữ làm evidence bổ sung (đã ghi rõ lý do CRLF/autocrlf) |
| Nested repos refs | VERIFIED: deer-flow `5f513a6` dirty=0 · rea `23de10b` dirty=0 · openclaw `a629610` dirty=0 · agent-desktop dirty=0 · browser-use dirty=0 · rea-video `92b9df3` dirty=1 (1 untracked `.md` đã biết) |

Không ghi production DB, không dùng port 8770.

## B3. `repos/workflow/` disposition

- Nguồn: 8 packages workflow-external (beatdesign, heliosgen, nodaro, noder, nodetool, open-canvas, research, vibe-workflow) — 46.348 files, **không `.git`**, **0 tracked** trong Miro.
- Nội dung: mỗi package có `package.json` (trừ `research/`); 7/8 có LICENSE; `research/` chứa `*-REPORT-*.md` + `CREATIVE-WORKFLOW-RESEARCH-CONSOLIDATION.md` + `LICENSE-VERDICT-*.md` → **research/prototype assets**, không phải source Miro.
- Disposition: **EXTERNAL_REPOSITORY + PRESERVED_LOCAL** — giữ nguyên tại chỗ, không add vào Git, không init, không xóa.
- Quyết định cần PO: có nhập `research/` consolidation docs vào `docs/` không, và workflow packages nào (nếu có) được đưa vào dependency chính thức.

## B4. Final File Disposition (toàn repository)

| Class | Disposition |
|---|---|
| BE source + contracts + tests (`8afe555`) | COMMITTED (local, chờ Reviewer + PO push) |
| BE docs WP-A→F | COMMITTED cùng batch (pending commit cuối batch này) |
| FE `6d73cc9` | COMMITTED + PUSHED (FE Owner, remote đã khớp) |
| FE working 36 modified + 43 untracked | ACTIVE_SESSION_OWNED (FE Owner) + PRESERVED_LOCAL (file-copy batch này) |
| Slice05 `ac59ea3` | PRESERVED_LOCAL (bundle) + branch local — ngoài canonical |
| Nested `repos/*` có `.git` | EXTERNAL_REPOSITORY (refs verified, tại chỗ) |
| `repos/workflow/` (không git) | EXTERNAL_REPOSITORY + PRESERVED_LOCAL (quyết định nhập docs chờ PO) |
| Tracked `_research` + `tong-hop-repos/*.md` | COMMITTED (research assets trong history) |
| `node_modules`, `.next`, `.venv`, logs, `tsconfig.tsbuildinfo` | IGNORED_REGENERABLE |
| `C:/Miro/var` + PO 8770 | BLOCKED (production — chỉ snapshot read-only) |
| Secrets | BLOCKED — scan sạch (xem §B5), không commit/push secrets |
| UNKNOWN | Không còn sau batch này |

## B5. Full-History Secrets Scan (BE scope + FE remote check)

- Phạm vi: `git log -p be-closeout` (244 commits) trên `apps/backend/`, `contracts/`.
- Giá trị thật: **0 hit** token patterns (`sk-ant-`, `ghp_`, `xoxb-`, `ya29.`), 0 file `.env`/`.pem`/credentials/cookies/token trong toàn `--all` objects.
- Hits benign: `SECRET_REJECTED` guard, `client_secret` field plumbing (không giá trị), `secrets.token_urlsafe` generation, cookie comments — false positives đã xác minh.
- FE remote: `origin/ui/port-prototype-v2` = `6d73cc9` (đã push bởi FE Owner); scan full-history FE branch thuộc FE Owner + Reviewer — BE không rewrite/push.
- Kết luận: **BE history sạch, sẵn sàng push khi PO duyệt**. Không in giá trị nào (không có gì để in).

## B6. Boundaries (không thay đổi `.gitignore` shared trong batch này)

Lý do: `C:/Miro` là worktree FE Owner đang hoạt động; chuẩn hóa `.gitignore` cần FE đồng ý. Đề xuất giữ nguyên từ batch trước (thêm `apps/web/*.log`, `test-results/`, `ws30d-*`, `*.tsbuildinfo`, `repos/*` explicit) — chuyển PO/FE quyết định ở sync.
