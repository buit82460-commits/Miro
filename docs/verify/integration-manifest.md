# MIRO — Unified Integration Manifest (WP-E) — Candidate `39adfde`

> Thay thế manifest `ea5d563` (RETIRED per Reviewer — thiếu DS files, tsc PASS nhờ dirty tree).
> Candidate: branch `integrate/20261201-be86cdbbe-fe5b8f73f`, worktree **`C:/Miro-unified`**.
> Merge commit: **`39adfde`** (BE `86cdbbe` + FE `5b8f73f`, auto-merge clean, 0 conflicts).
> Không push, không chạm production 8770.

## Revisions (pinned)

| Slot | SHA | Ghi chú |
|---|---|---|
| BE successor | `86cdbbe` (branch `be-closeout`) = `1b02def` + INT-BE-02 real correction + 3-test regression + 4 docs WP-B/C/D/F | `git -C C:/Miro-unified merge-base --is-ancestor 86cdbbe HEAD` → 0 |
| FE successor | `5b8f73f` (freeze 1–4) trên source thật `fd10250` | `fd10250` ancestor của `5b8f73f` (verified); FE verify worktree `C:/Miro-fe-verify-fd10250` |
| FE verify source | `fd10250` — app shell required source (providers MiroScenarioProvider + layout tactile CSS) | Reported npm ci PASS, typecheck 0 lỗi, build 75/75 |
| FE delta freeze | `6d73cc9..5b8f73f` = Freeze 1 (DS tree 10 files) + Freeze 2 (tasks BFF fail-closed) + Freeze 3 (app shell) + Freeze 4 (verification docs) | FE-owned scope, không unrelated DeerFlow/Slice05 source |
| Unified merge | **`39adfde`** — parents `86cdbbe` + `5b8f73f` | `git -C C:/Miro-unified show -s --format=%P HEAD` |
| Baselines | `bf930d2` (canonical) · `87b9bc9` · `origin/main` @ `18e3af3` | Bundles verified (preservation-finalization) |
| Out-of-scope | Slice05 `ac59ea3` · DeerFlow nested (`repos/deer-flow` research docs read-only trong FE history) · `c535ea9` diverge | Không merge vào Slice 04 |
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

## Engineering verification (trên EXACT candidate `39adfde`, không cộng worktree khác)

| Check | Lệnh / vị trí | Kết quả |
|---|---|---|
| BE full suite | `python -m pytest tests/ -q -p no:cacheprovider` trong `C:/Miro-unified/apps/backend` | **632 passed, 3 skipped** (21.5 phút, log shell phục hồi sau restart) |
| INT-BE-02 targeted | `pytest tests/test_int_be_02_stdout_none.py tests/test_desktop_m3.py` trong candidate | **6 passed** (chạy lại 2026-12-01 post-restart) |
| FE `npm ci` | `npm ci --no-audit --no-fund` trong `C:/Miro-unified/apps/web` (lockfile committed) | **PASS — 142 packages** |
| FE typecheck | `node node_modules/typescript/bin/tsc --noEmit` trong candidate | **0 lỗi** (output TSC-DONE) |
| FE production build | `npm run build` trong candidate | **PASS** — `.next/BUILD_ID` + 49 pages + 58 API routes |
| API contracts | `GET /openapi.json` trên smoke boot | **98 paths** |
| Runtime smoke boot | `uvicorn miro.main:app` port 18770 + TEMP DB | `GET /health` → `{"status":"ok"}` |
| Smoke probes | `GET /library/assets?limit=1` → 200 `{"assets":[],"count":0}`; `POST /studio/project` (request_id+title) → **201** project+renders; `GET /schedule/day-plan` (TEMP trống) → `NO_DAY_PLAN` đúng contract; `GET /library/trace` sai path → 404 đúng; research GET sai method → 404 đúng (research chỉ POST) | **ĐÚng contract, không crash** |
| Tree sạch | `git -C C:/Miro-unified status --short` | **CLEAN** (tsconfig.tsbuildinfo regenerable đã revert) |
| Secrets scan | rev-list objects + `git log -p --all` token patterns (BE+FE history) | **0 file nhạy cảm, 0 token thật** |

## Known limitations

1. Reviewer chưa accept `86cdbbe`/`39adfde` — trạng thái Engineering-reported.
2. Push chưa có PO approval — mọi SHA local, chưa push.
3. Smoke DB là TEMP (schedule/day-plan trống → `NO_DAY_PLAN`) — đúng thiết kế cách ly, không phải lỗi.
4. FE `tsconfig.tsbuildinfo` trong verify worktree là regenerable (ignored) — candidate CLEAN.
5. Slice05/DeerFlow/History-Schedule ngoài phạm vi — track riêng, không merge.

## Handoff cho Reviewer (replay exact)

```powershell
git -C C:/Miro-unified rev-parse HEAD                     # kỳ vọng 39adfde99be1798d2d1630f95a264624f4b21512
git -C C:/Miro-unified show -s --format=%P HEAD           # kỳ vọng 86cdbbe... 5b8f73f...
git -C C:/Miro-unified status --short                     # kỳ vọng trống
python -m pytest tests/ -q -p no:cacheprovider            # trong C:/Miro-unified/apps/backend → 632+3+0
node node_modules/typescript/bin/tsc --noEmit             # trong C:/Miro-unified/apps/web → exit 0
npm run build                                             # trong C:/Miro-unified/apps/web → PASS
$env:MIRO_BE_DB_DIR='<TEMP>'; uvicorn miro.main:app --host 127.0.0.1 --port 18770   # trong C:/Miro-unified/apps/backend/src
```
