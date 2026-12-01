# BE-TEST-E — Studio & Library real-runtime verification (port 8771, isolated)

- Target: `http://127.0.0.1:8771` (PID 22096, `uvicorn miro.main:app --port 8771`). Port 8770 never touched.
- Isolation (disk-verified): `MIRO_BE_DB_DIR=C:\Users\Admin\AppData\Local\Temp\be-verify\var`,
  `MIRO_STUDIO_ROOT=C:\Users\Admin\AppData\Local\Temp\be-verify\studio`
  (leaked honestly by a 404 path in `captions/export` response; cross-checked with files on disk).
- No code changes. No restart performed; persistence verified by re-GET after operations.
- Date: 2026-11-29. Verdict column uses ĐẠT / CHƯA ĐẠT / HONEST-EMPTY / BY-DESIGN (M1 read-only scope).

## 1. Library (GET-only BY-DESIGN per MC-08 M1 read-only scope — no POST /library/import on this runtime)

Route table (OpenAPI, 97 paths) mounts only:
`GET /library/assets(?limit)`, `GET /library/assets/{id}`, `GET /library/assets/{id}/trace`,
`GET /library/collections`, `GET /library/collections/{id}`,
`GET /library/trace/post/{publication_id}`, `GET /library/trace/render/{render_id}`.
There is **no** `POST /library/import`, no archive/delete mutation endpoints.

| Check | Result | Evidence |
|---|---|---|
| `GET /library/assets` empty | ĐẠT (honest-empty) | `{"assets":[],"count":0}` |
| `GET /library/assets?limit=2` | ĐẠT | `{"assets":[],"count":0}` |
| `GET /library/assets/invalid-id-xyz` | ĐẠT (404 honest) | 404 `asset not found: invalid-id-xyz` + unified envelope `ok:false error.code=HTTP_404` |
| `GET /library/collections` | ĐẠT (honest-empty) | `{"collections":[],"count":0}` |
| `GET /library/collections/invalid-id-xyz` | ĐẠT (404 honest) | 404 `collection not found: …` + envelope |
| `GET /library/assets/{id}/trace` invalid | ĐẠT (404 honest) | 404 asset-not-found + envelope |
| `GET /library/trace/post/nonexistent-pub` | ĐẠT (honest-empty, 200) | 200 `{"publication_id":"nonexistent-pub","asset_ids":[],"render_ids":[]}` — no fixture invented |
| `GET /library/trace/render/nonexistent-render` | ĐẠT (honest-empty, 200) | 200 `{"render_id":"…","asset_ids":[],"posts":[]}` |
| `POST /library/import` | BY-DESIGN (M1 read-only scope) | 404 `{"detail":"Not Found"}` (plain FastAPI, no envelope) — BY-DESIGN per MC-08 Library M1 read-only scope: router `apps/backend/src/miro/routers/library.py` is GET-only by design; mutations NOT activated due to authorization limitation (documented in `be-closeout-mc-handoff.md`) |
| `POST /library/assets`, `DELETE /library/assets/{id}`, `POST …/archive` | BY-DESIGN (M1 read-only scope) | 405 Method Not Allowed / 404 — there is **no** archive/delete endpoint to return 403/409; authorization boundary is "method not allowed / not found", not a 403/409 guard — expected under M1 read-only scope, not a defect |
| Disk truth | ĐẠT | `threads-library.db`: tables assets/collections/asset_renders/render_posts all `count=0`. Store `C:\Miro\var` untouched (8771 writes went to `be-verify\var`) |

Library conclusion: read surface is honest (empty = empty, unknown = 404 with envelope). Import/mutation
flows from the task brief do not exist on this runtime — BY-DESIGN per MC-08 Library M1 read-only scope
(GET-only router; mutations not activated due to authorization limitation), not a defect.

## 2. Studio (actual contract: download → pipeline steps; no `tts_mix_render` route, no GET timeline)

Mounted reality: project creation = `POST /studio/download` (source URL or local file path);
render-with-subtitles = `POST /studio/render/final` (`burn_subtitles` flag);
`POST /studio/render` maps to `tts_mix_render` (no burn flag — burn is ignored there by design in
`routers/studio.py:222-228`); timeline open = `POST /studio/timeline/open`;
project read = `GET /studio/project/{video_id}`; unblock = `POST /studio/pipeline/unblock`.

| Check | Result | Evidence |
|---|---|---|
| Create project via submit (`betest-e1`, no download) | GHI NHẬN 409-by-design | `POST /studio/submit` → 409 "Render ban cuoi truoc khi dua sang YouTube." — contamination/render-gate fires because no download data exists. This is the guard, not a create path |
| Create project via download (local temp file) | ĐẠT | `POST /studio/download` source=`be-test-e-src.txt` → 200 `video_id=local-5326c708c059`, `steps_run=["download"]`, `revision=1` |
| `GET /studio/project/{vid}` | ĐẠT | 200 with `steps_done=["download"]`, source path, revision 1 |
| Timeline open (guard) | ĐẠT (honest 409) | 409 "Video dubtool co thay doi chua dung. Render ban cuoi truoc khi chuyen sang timeline." |
| preview_frame without render | ĐẠT (honest-empty-as-409) | 409 "Render ban cuoi truoc khi dua sang YouTube." — no fake frame bytes returned |
| `render/final` + `burn_subtitles=true` (MC-06 watch) | NOT TESTED (wrong endpoint for MC-06) | 200 `status=needs_attention`, `error.code=PIPELINE_FAILED`, message "Buoc tts loi: 'segments'" — honest failure, but this endpoint is `do_final_render`, NOT the MC-06 contract endpoint. The MC-06 `warning` contract applies ONLY to `POST /studio/render` (`tts_mix_render` handler, verified in `test_be_d2_mc06.py`). MC-06 NOT invalidated — correct endpoint was not exercised here |
| `render/final` repeat (idempotency) | ĐẠT (replay bit) | 2nd call same `request_id` → identical `render_id=render-acd3c9246638d751`, `idempotent_replay:true` (first `false`), fingerprint match |
| `pipeline/unblock` ×2 (idempotent) | ĐẠT | Both 200 `contaminated:false`, same message "Da mo khoa pipeline sau kiem tra thu cong." |
| Revision guard | ĐẠT | submit with `expected_revision=9999` → 409 "Revision conflict for betest-e1: expected 9999, current 0." |
| Persistence without restart | ĐẠT | `GET /studio/project/local-5326c708c059` after all ops → 200, `steps_done=["download"]`, `revision=1` unchanged; compat `GET /projects/{id}` → 200 with canvas/tracks shape |
| Disk truth | ĐẠT | `be-verify\studio\work\cache\local-5326c708c059\` contains `project.json` (steps_done download, source path), `download.*.done` marker, copied source bytes. `studio\store\idempotency.json` (3700 B) holds fingerprints incl. replayed render. `output/` empty — no output file was ever produced, matching honest `needs_attention` |
| `resolve` / `health` | ĐẠT (side observation) | `GET /studio/resolve?source=<yt URL>` → 200 with real title/duration (network egress works); `GET /health` → `{"status":"ok"}` |

Studio conclusion: lifecycle is honest end-to-end (download persists on disk + reloads; guards 409
instead of fabricating frames/timelines; idempotency replay bit works; unblock idempotent). One note
vs the task brief: (a) the burn_subtitles probe hit `render/final` (`do_final_render`), which is NOT the
MC-06 `warning` contract endpoint — MC-06 applies only to `POST /studio/render` (`tts_mix_render`), so
MC-06 is NOT TESTED here (not invalidated);
(b) `render` (non-final) ignores `burn_subtitles` by code design, so burn coverage lives only in
`render/final`, which fails honestly at the tts step for a text-file source.

## 3. Files / artifacts touched

- Only probe inputs in `%TEMP%\opencode\` (`be-test-e-src.txt` 27 B source, probe scripts, saved openapi/results) and
  runtime-owned data under `C:\Users\Admin\AppData\Local\Temp\be-verify\` (var/*.db, studio work dirs).
- Production `C:\Miro\var` untouched. No repo files modified.
- Port 8770 probed once read-only (`GET /library/assets` → 404 Not Found — different build, no library routes);
  no writes sent there.

## 4. Summary

- Library: ĐẠT — honest empty + 404-envelope reads; import/mutations absent on this build BY-DESIGN (M1 read-only scope, not a defect).
- Studio: ĐẠT — download→project→reload + guards + idempotent render/unblock all verified
  against disk; `burn_subtitles=true` was probed on `render/final` (wrong endpoint for MC-06) with honest
  `PIPELINE_FAILED` — MC-06 NOT TESTED here (contract lives on `POST /studio/render`, verified in `test_be_d2_mc06.py`), NOT invalidated.
- Restart intentionally not performed per instructions; reload-after-ops persistence verified instead.
