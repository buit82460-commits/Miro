# MIRO — Unified Integration Manifest (WP-E) — Candidate `4a589c0` (successor của `39adfde`)

> Thay thế manifest `ea5d563` (RETIRED per Reviewer — thiếu DS files, tsc PASS nhờ dirty tree).
> Candidate: branch `integrate/20261201-be86cdbbe-fe5b8f73f-cx`, worktree **`C:/Miro-unified`**.
> Commit: **`4a589c0`** — parent `6601da4` (source fixes) + docs pin; `6601da4` parent
> duy nhất `39adfde` + targeted correction (P0 guard + CX-03/04/06 + CX-05
> manifest-into-tree + 6 trust tests). Tree CLEAN.
> KHÔNG chứa FE CX-01/CX-02 (nằm trên branch `fix/cx01-cx02-workspace-ds` của FE session — ngoài phạm vi).
> Không push, không chạm production 8770.

## Revisions (pinned)

| Slot | SHA | Ghi chú |
|---|---|---|
| Unified candidate | **`4a589c0`** (parent `6601da4` ← `39adfde`) | Targeted correction batch Codex 2026-12-01; `git -C C:/Miro-unified rev-parse 4a589c0` |
| BE successor | `86cdbbe` (branch `be-closeout`) = `1b02def` + INT-BE-02 real correction + 3-test regression + 4 docs WP-B/C/D/F | Ancestor của candidate (verified) |
| FE successor | `5b8f73f` (freeze 1–4) trên source thật `fd10250` | `fd10250` ancestor của `5b8f73f` (verified); FE verify worktree `C:/Miro-fe-verify-fd10250` |
| FE verify source | `fd10250` — app shell required source (providers MiroScenarioProvider + layout tactile CSS) | Reported npm ci PASS, typecheck 0 lỗi, build 75/75 |
| FE delta freeze | `6d73cc9..5b8f73f` = Freeze 1 (DS tree 10 files) + Freeze 2 (tasks BFF fail-closed) + Freeze 3 (app shell) + Freeze 4 (verification docs) | FE-owned scope, không unrelated DeerFlow/Slice05 source |
| Unified merge (base) | `39adfde` — parents `86cdbbe` + `5b8f73f` | auto-merge clean 0 conflicts |
| Baselines | `bf930d2` (canonical) · `87b9bc9` · `origin/main` @ `18e3af3` | Bundles verified (preservation-finalization) |
| Out-of-scope | Slice05 `ac59ea3` · DeerFlow nested · `c535ea9` diverge · FE CX-01/02 (branch FE session) | Không trong candidate này |
| Retired | `ea5d563` | KHÔNG dùng |

## Contracts & API

- OpenAPI runtime trên candidate: **98 paths** (`/openapi.json`), FE build phân giải **49 pages + 58 API routes = 107** entries.
- `contracts/*.json`: 12 files BE-owned (chốt từ `86cdbbe`).
- FE tasks BFF fail-closed (`GET 503`, `POST` nhận `demo_local`) — production route không trả fixture như BE thật (Freeze 2).
- Delta BE→FE: xem `docs/verify/be-fe-handoff-slice-abcd.md` (restart/resume semantics, 422/409, studio create flow, actor/dry-run).

## Runtime config (verification-only)

| Mục | Giá trị |
|---|---|
| Ports | PO 8770 KHÔNG đụng · smoke dùng **18770** (TEMP, đã dừng sạch sau smoke) |
| Storage | `MIRO_BE_DB_DIR=C:\Users\Admin\AppData\Local\Temp\miro-smoke-20261201\db` (TEMP, cách ly hoàn toàn) |
| Feature flags | `MIRO_BE_SINGLE_INSTANCE` off · guards opt-in off · STT MODEL_MISSING · VLM DENIED |
| Policy boundaries | dry-run default · approval bound fingerprint · Library read-only · no live publish/egress/paid · no migration prod · localhost-only |

## Engineering verification (trên EXACT candidate `4a589c0`, không cộng worktree khác)

| Check | Lệnh / vị trí | Kết quả |
|---|---|---|
| BE full suite | `python -m pytest tests/ -q -p no:cacheprovider` trong `C:/Miro-unified/apps/backend` | **638 passed, 3 skipped** (632 base + 6 trust CX mới; isolated qua conftest guard, production var mtime đứng yên suốt suite) |
| INT-BE-02 targeted | `pytest tests/test_int_be_02_stdout_none.py tests/test_desktop_m3.py` trong candidate | **6 passed** |
| CX trust tests (mới) | `pytest tests/test_cx03_cx04_cx06_trust.py` trong candidate | **6 passed** (P0 guard + router 403 + mock gate + revoke→LeaseLost + single-instance) + connections regression **25 passed** (4 tests cũ cập nhật contract CX-03) |
| FE `npm ci` | `npm ci --no-audit --no-fund` trong `C:/Miro-unified/apps/web` (lockfile committed) | **PASS — 142 packages** |
| FE typecheck | `node node_modules/typescript/bin/tsc --noEmit` trong candidate | **0 lỗi** (output TSC-DONE) |
| FE production build | `npm run build` trong candidate | **PASS** — `.next/BUILD_ID` + 49 pages + 58 API routes |
| API contracts | `GET /openapi.json` trên smoke boot | **98 paths** |
| Runtime smoke boot | `uvicorn miro.main:app` port 18770 + TEMP DB | `GET /health` → `{"status":"ok"}` |
| Smoke probes | `GET /library/assets?limit=1` → 200 `{"assets":[],"count":0}`; `POST /studio/project` (request_id+title) → **201** project+renders; `GET /schedule/day-plan` (TEMP trống) → `NO_DAY_PLAN` đúng contract; `GET /library/trace` sai path → 404 đúng; research GET sai method → 404 đúng (research chỉ POST) | **ĐÚng contract, không crash** |
| Tree sạch | `git -C C:/Miro-unified status --short` | **CLEAN** (tsconfig.tsbuildinfo regenerable đã revert) |
| Secrets scan | rev-list objects + `git log -p --all` token patterns (BE+FE history) | **0 file nhạy cảm, 0 token thật** |

## Known limitations

1. Reviewer chưa accept — trạng thái Engineering-reported (`4a589c0` successor của `39adfde`).
2. Push chưa có PO approval — mọi SHA local, chưa push. LƯU Ý worktree: `C:/Miro-unified`
   hiện ở nhánh `integrate/...-cx` (`6601da4`); FE session đang dùng cùng worktree trên
   nhánh `fix/cx01-cx02-workspace-ds` (`9a619e1`, chứa FE CX-01/02 ngoài phạm vi batch này).
   Reviewer replay đúng SHA `4a589c0`, không lấy HEAD worktree.
3. Smoke DB là TEMP (schedule/day-plan trống → `NO_DAY_PLAN`) — đúng thiết kế cách ly, không phải lỗi.
4. P0 incident: `connections-accounts.json` production mất entry `tiktok:kemkhongta (revoked)`
   (test pollution, backup còn) — chờ PO duyệt minimal restore; KHÔNG tự restore.
5. Slice05/DeerFlow/History-Schedule + FE CX-01/02 ngoài phạm vi — track riêng, không merge.

## Handoff cho Reviewer (replay exact)

```powershell
git -C C:/Miro-unified rev-parse 4a589c0                  # kỳ vọng 4a589c07fcb861935db12a6d0a859434660a6500
git -C C:/Miro-unified show -s --format='%P %s' 4a589c0  # parent 6601da4 ← 39adfde
git -C C:/Miro-unified status --short                   # (checkout 6601da4 detached để verify) kỳ vọng trống
python -m pytest tests/ -q -p no:cacheprovider          # trong C:/Miro-unified/apps/backend → 638+3+0 (isolated)
node node_modules/typescript/bin/tsc --noEmit           # trong C:/Miro-unified/apps/web → exit 0 (kế thừa 39adfde)
npm run build                                           # trong C:/Miro-unified/apps/web → PASS (kế thừa 39adfde)
```
