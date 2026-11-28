# BE-D2b Handoff — Media Studio op-by-op readiness (Wave 03)

- Owner: BE-D2 (Media Studio). Baseline: `576c5d5`-era working tree (BE-D handoff wave 00+01 đã ghi nhận 31 EP).
- Phạm vi: kiểm tra TỪNG operation studio (mount → handler → output thật/plan-only → validation → revision → persistence/restart → fail-closed).
- Luật cứng tuân thủ: không tải model ngoài (TTS/Demucs), không egress mới, không VLM. Test sang `%TEMP%\miro-be-d2\var`. Không sửa FE, không commit/push, không đụng `docs/ba-ben/`.
- Patch GREEN nằm ở working tree (chưa commit): `apps/backend/src/miro/routers/studio.py`, `apps/backend/src/miro/studio/handlers.py`.

## 1. Bảng op-by-op (30 mục theo nhiệm vụ)

| # | Operation | Mount (router → handler) | Output thật / plan-only | Validation | Revision check | Persistence / restart | Fail-closed thiếu dep | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 | `GET /studio/resolve` | ✅ → `media.resolve_media_url` (không qua `_run_idempotent`) | Thật: parse URL/ID theo platform (không egress) | source xấu → 422 | N/A (GET) | N/A (stateless) | Không dep ngoài | ✅ READY |
| 2 | `POST /studio/download` | ✅ → `do_download` | Thật: `pipeline.run(... steps=["download"])` — local file copy; URL cần yt-dlp | source rỗng → ValueError; `video_id` theo `_check_video_id` | ✅ `_run_idempotent` | ✅ project.json + store persist dir | Thiếu yt-dlp → `DOWNLOAD_UNAVAILABLE` rõ ràng, không fake | ✅ READY (local). HOLD egress/model cho URL |
| 3 | `POST /studio/translate` | ✅ → `translate` | Thật: pipeline audio/stt/translate qua engine (offline stub tạo segments thật trên disk) | `_source_of` thiếu → PipelineError | ✅ | ✅ segments.json + markers | STT neural thiếu → engine fallback offline, không fake transcript | ✅ READY (offline). HOLD STT model |
| 4 | `POST /studio/subtitles/save` | ✅ → `save_segments` | Thật: `edit_subtitles` ghi segments.json + invalidate tts→render | rows list (sai shape → pipeline validate) | ✅ | ✅ atomic_write_json | — | ✅ READY |
| 5 | `GET /studio/subtitles/{video_id}` | ✅ → `load_segments` | Thật: đọc segments.json | thiếu → 409 "Chua co segments" | N/A (GET) | ✅ file-backed | — | ✅ READY |
| 6 | `POST /studio/render` | ✅ → `tts_mix_render` | Thật: ffmpeg tts/sync/mix/render (`render_slot` ≤4) | `_source_of` | ✅ | ✅ output + render.done | FFMPEG_MISSING → PipelineError, không fake file | ✅ READY (cần ffmpeg) |
| 7 | `POST /studio/render/final` | ✅ → `do_final_render` | Thật: như trên + overlays/burn_subtitles | overlays list → save_project | ✅ | ✅ (marker unlink khi đổi overlays) | như trên | ✅ READY |
| 8 | `POST /studio/revoice` | ✅ → `revoice` | Thật: `revoice_segment` + render lại | seg_id ép int, voice str | ✅ | ✅ | FFMPEG_MISSING → fail | ✅ READY |
| 9 | `POST /studio/captions/import` | ✅ → `import_captions` | Thật: parse SRT → `edit_subtitles` | srt rỗng → 422 sớm (schema min_length=1); SRT lỗi → ValueError | ✅ | ✅ | — | ✅ READY |
| 10 | `GET /studio/captions/export/{video_id}` | ✅ → `export_captions` | Thật: segments → SRT text | thiếu segments → ValueError→404 | N/A | ✅ file-backed | — | ✅ READY |
| 11 | `POST /studio/timeline/op` | ✅ → `timeline_op` | Thật: `apply_operation` trên dict + History push | op thiếu `type` → ValueError 422 | ✅ | ✅ **MỚI (patch này)**: `timeline.json` {present,undo,redo} atomic | — | ✅ READY (GREEN) |
| 12 | `POST /studio/timeline/undo` | ✅ → `timeline_undo` | Thật: History.undo | hết lịch sử → ValueError 422 | ✅ | ✅ **MỚI**: restore cả undo/redo stack sau restart | — | ✅ READY (GREEN) |
| 13 | `POST /studio/timeline/redo` | ✅ → `timeline_redo` | Thật: History.redo | hết redo → ValueError 422 | ✅ | ✅ **MỚI** (đã dọn code thừa sau `return`) | — | ✅ READY (GREEN) |
| 14 | `POST /studio/plan` (+`editor_plan`) | ✅ → `editor_plan` | Thật: `local_plan` (local rules) + `edit_plan.json` + `.bak` | instruction 1–4000 chars; `use_ai=True` → PipelineError (LLM chưa cấu hình) | ✅ | ✅ plan file + bak | Không VLM theo thiết kế | ✅ READY (local rules) |
| 15 | `POST /studio/editor/render` | ✅ → `editor_render` | Thật: ffmpeg `_concat_ranges` (+xfade transitions hợp lệ) | plan rỗng → PipelineError; transition lạ → bỏ qua + notes (không fail) | ✅ (bump chỉ khi `preview=false`) | ✅ output file | FFMPEG_MISSING → fail | ✅ READY |
| 16 | `POST /studio/editor/restore` | ✅ → `editor_restore` | Thật: restore từ `edit_plan.bak.json`, không có bak → plan trống | — | ✅ | ✅ file-backed | — | ✅ READY |
| 17 | `POST /studio/canvas/set` | ✅ → `canvas_set` | Thật: `resolve_canvas` (preset/wh + background validate) | preset lạ/wh sai → ValueError | ✅ | ✅ **MỚI**: `canvas.json` atomic (trước đây chỉ RAM) | — | ✅ READY (GREEN) |
| 18 | `POST /studio/audiofx/preview` | ✅ → `audio_fx_preview` | **plan-only theo thiết kế**: trả filter string, KHÔNG chạy ffmpeg | effect lạ → ValueError 422 (whitelist `AUDIO_EFFECTS` + bounds gain/db/fade/tempo) | ✅ (bump=False) | N/A (không side-effect) | — | ✅ READY (giữ plan-only) |
| 19 | `POST /studio/beat` | ✅ → `beat` | Thật: `beat_detect` (ffmpeg decode mono 16k + numpy RMS, stdlib+numpy) | thiếu audio/video → PipelineError | ✅ (bump=False) | N/A (phân tích, không ghi) | thiếu numpy/ffmpeg → RuntimeError rõ ràng | ✅ READY (cần ffmpeg+numpy) |
| 20 | `POST /studio/separate` | ✅ → `separate` | Thật khi có Demucs; **fail-closed khi thiếu** | clip >180s → ValueError; playlist/manifest → ValueError | ✅ + render_slot | ✅ stems vào project | `DEMUCS_MISSING` / torch thiếu → RuntimeError, không file giả | ✅ READY (fail-closed). HOLD model Demucs |
| 21 | `POST /studio/track` | ✅ → `track` | Thật: `track_frames` (ffmpeg + PIL/numpy lazy); thiếu lib → static_roi + flag trung thực | roi ngoài 0–1 → ValueError 422 | ✅ (bump=False) | N/A | thiếu ffmpeg → RuntimeError; thiếu PIL/numpy → static fallback có gắn cờ | ✅ READY |
| 22 | `POST /studio/preview/frame` **MỚI** | ✅ **MỚI** → `preview_frame` (handler đã có, router thiếu) | Thật: ffmpeg 5s preview scale 480 + drawbox | chưa render xong → 409 `_require_render_done` | ✅ (bump=False) | output temp file | FFMPEG_MISSING → PipelineError | ✅ READY (GREEN) |
| 23 | `POST /studio/preview/live` | ✅ → `realtime_preview` | Thật: ffmpeg mux 20s ultrafast (`render_slot` ≤4) | thiếu video → PipelineError | ✅ (bump=False) | output temp file | FFMPEG_MISSING → fail | ✅ READY |
| 24 | `POST /studio/export/plan` | ✅ → `export_plan` | **plan-only theo thiết kế**: canvas+cfg+args ffmpeg, KHÔNG render | codec ≠ h264 / fps / crf / bitrate sai → ValueError 422 | ✅ (bump=False) | canvas fallback file **MỚI** | — | ✅ READY (giữ plan-only) |
| 25 | `POST /studio/export/ladder` | ✅ → `export_ladder` | Kế hoạch ladder thật (scale lanczos ffmpeg args, không AI-upscale); rung lạ → ValueError | rungs validate qua `export_ladder` (480p/720p/1080p/4K) | ✅ (bump=False) | canvas fallback file **MỚI** | — | ✅ READY (plan; render rung do caller chạy ffmpeg) |
| 26 | `POST /studio/overlay` | ✅ → `add_overlay` | Thật: `pipeline.add_overlay` (chỉ invalidate render) | type ∉ blur/box/text/logo → ValueError 422 sớm | ✅ | ✅ project.json | — | ✅ READY |
| 27 | `POST /studio/cancel` | ✅ → `cancel_pipeline` | Thật: `request_cancel` (step kế tiếp dừng, thả slot, không contamination) | N/A (không raise) | N/A (no-op khi chưa chạy) | slot release | — | ✅ READY |
| 28 | `POST /studio/pipeline/unblock` **MỚI** | ✅ **MỚI** → `clear_pipeline_block` (handler đã có, router thiếu) | Thật: xóa contamination sau kiểm tra thủ công | N/A | N/A | ✅ persist `contaminated` set (C11 test restart) | — | ✅ READY (GREEN) |
| 28b | `POST /studio/timeline/open` **MỚI** | ✅ **MỚI** → `open_multitrack` → `create_from_dubtool` | Thật: guard editor_pending/output/render.done + sidecar `timelines/{id}/project.json` + cues | thiếu render.done/output → 409 | ✅ (bump=False) | ✅ sidecar file | — | ✅ READY (GREEN) |
| 29 | `POST /studio/submit` | ✅ → `submit_studio` | Queue duyệt `awaiting_review` (`prod-<sha16>`) — **KHÔNG upload** | chưa render xong → 409 | ✅ (bump=False) | idempotent replay | — | ✅ READY (giữ queue) |
| 30 | `POST /studio/handoff` | ✅ → `handoff` | Queue duyệt + `manifest.json` (output_sha + segments_sha) — **KHÔNG upload** | language ∉ vi/en/zh → ValueError; transcript rỗng + không text → PipelineError (không bịa kịch bản) | ✅ (bump=False) | ✅ manifest + segments copy | — | ✅ READY (giữ queue) |
| 31 | `create_from_dubtool` (handler trực tiếp, C9 test) | ✅ via `timeline/open` (router) + `open_multitrack` | Như 28b | Như 28b | ✅ | ✅ | — | ✅ READY |

Ghi chú đếm: router hiện có **34 routes studio** (31 cũ + 3 mới: `preview/frame`, `timeline/open`, `pipeline/unblock`); contract `contracts/studio.json` mô tả 31 EP cũ — cập nhật contract là follow-up cho BE-E (không sửa trong wave này để tránh xung đột ownership).

## 2. GREEN patches (working tree, chưa commit)

| Patch | File | Nội dung | Risk |
|---|---|---|---|
| BE-D2b-01 | `apps/backend/src/miro/routers/studio.py` | 3 endpoint mới + 2 schema: `POST /preview/frame` (PreviewFrameIn, request_id pattern + `t` + overlay), `POST /timeline/open` (SimpleIn → open_multitrack), `POST /pipeline/unblock` (ClearBlockIn{video_id} → clear_pipeline_block). Handler đã tồn tại — chỉ nối mount còn thiếu. | GREEN (additive, không đổi handler cũ) |
| BE-D2b-02 | `apps/backend/src/miro/studio/handlers.py` | Timeline persist restart-safe: `_timeline_file/_load/_save{present,undo,redo}/_restore_hist` + nối vào op/undo/redo; dọn code thừa sau `return` ở `timeline_redo`. Semantics live giữ nguyên (RAM-first, file-fallback). | GREEN |
| BE-D2b-03 | `apps/backend/src/miro/studio/handlers.py` | Canvas persist: `canvas_set` ghi `canvas.json` atomic; `export_plan`/`export_ladder` fallback đọc file khi RAM mất (restart). | GREEN |

## 3. Tests

- `pytest tests/test_studio_edit_full.py tests/test_studio_idempotency.py tests/test_studio_real_pipeline.py -q` → **31 passed** (~121s, `MIRO_BE_DB_DIR=%TEMP%\miro-be-d2\var`). Exit code 1 chỉ do `PytestDeprecationWarning`/`CallSpec2` warning của plugin (không phải fail).
- `pytest tests/test_bee_01b_contracts.py -q` → **14 passed** (registry khớp routes cũ; 3 routes mới chưa có trong contract — cố ý để BE-E cập nhật).
- Check chức năng (`%TEMP%\miro-be-d2\check_bed2.py`): 34 routes studio liệt kê đủ; `timeline_op → restart → timeline_undo` OK; `/preview/frame` thiếu render → 409 đúng; `/timeline/open` thiếu render → 409 đúng; `/pipeline/unblock` → 200; `request_id='bad id!!'` → 422 sớm ở HTTP boundary.
- Không browser thật, không live publish, không ghi production (`C:\Miro\var` untouched — chỉ đọc size/mtime trước đó).

## 4. HOLD (cần model/network — BE-D2b không tự kéo)

| # | Blocker | Owner |
|---|---|---|
| H1 | STT/diarization MODEL_MISSING (~500MB+ sherpa-onnx): giữ BLOCKED hay phê duyệt tải + etag/quota? | Main Lead + user |
| H2 | TTS voices neural ngoài: engine hiện offline-synth; voice thật cần model + license. Giữ offline hay duyệt? | Main Lead + user |
| H3 | Demucs separate: `DEMUCS_MISSING` fail-closed đúng; chạy thật cần `pip install demucs` + torch + model htdemucs. | Main Lead + user |
| H4 | URL download (yt-dlp): chưa cài → `DOWNLOAD_UNAVAILABLE` trung thực. Egress policy + max duration/size? | Main Lead + user |
| H5 | VLM/remake/generation: DENY mặc định, không chạm trong wave này. | Main Lead |
| H6 | Contract `contracts/studio.json` + registry test cập nhật 3 routes mới (`preview/frame`, `timeline/open`, `pipeline/unblock`). | BE-E / Antigravity |
| H7 | Integrate 3 patch BE-D2b-01/02/03 (working tree, chưa commit) + review. | Reviewer (phiên riêng của user) |

---
*BE-D2b bàn giao, không commit. Patch nằm ở working tree để Main Lead/Reviewer quyết định.*
