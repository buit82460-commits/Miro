# 09 — Content, Media, Creative & Publishing (MIRO Full Product Capability Discovery)

- Branch: `ui/port-prototype-v2`, HEAD: `85bc42678066887c518fdb241b19b0545dd73a4`
- Phạm vi: `apps/backend/src/miro/media_intel/__init__.py`, `apps/backend/src/miro/studio/*`, `apps/backend/src/miro/publishing/publisher.py`, `apps/backend/src/miro/scheduling/*`, `apps/backend/src/miro/library/*`, `apps/backend/src/miro/routers/{studio,publisher,renders,schedule,threads}.py`, `apps/backend/src/miro/research/media_provider.py`, `apps/web/src/app/{media,studio,publish,publishing,media-intelligence}/**`, `repos/rea-video/**` (tham khảo)
- Ngày khảo sát: 2026-11-30. Chỉ đọc source trực tiếp, không sửa code.

## 1. Tổng quan

Miro có **2 trục thật song song**: (A) **Media intelligence read-only** qua adapter duy nhất `miro/media_intel` (native provider rea-video, provenance `media-analysis`); (B) **Studio dub pipeline 8 steps** port từ `C:\dubtool` (download→audio→stt→translate→tts→sync→mix→render) chạy thật bằng stdlib+ffmpeg với ML engine cắm thêm (faster-whisper/NLLB/Demucs/TTS dubtool). Publishing là **Threads publisher port dubtool `threads_post_one.py`** + day-plan scheduler, media attach là gate (MEDIA_UNVERIFIED → từ chối). **Không có image/video generation engine nội bộ** — generation/VLM/remake trong rea-video bị cost-gate DENY mặc định, chỉ planning (intent.yaml + spec) được phép.

Kết luận 1 dòng: **Phân tích media + dub/TTS + publish Threads + schedule day-plan là code thật đã triển khai; image generation / video generation / VLM auto-run là định hướng bị chặn (BLOCKED/DENIED); Demucs/NLLB/SenseVoice là tích hợp có điều kiện (thiếu lib/model → lỗi rõ, không mock).**

## 2. Danh sách khả năng (15 mục)

### 2.1 Content creation / management (ĐÃ TRIỂN KHAI — Studio project model + handlers)

- Source Evidence:
  - `apps/backend/src/miro/studio/handlers.py:44` — `class StudioHandlers` (submit_studio/timeline/handoff, edit_subtitles, tts_mix_render, revoice, add_overlay, do_final_render).
  - `apps/backend/src/miro/studio/store.py`, `pipeline.py:8 STEPS`, `routers/studio.py` (34 endpoints: resolve/download/translate/subtitles/render/overlay/revoice/plan/timeline/captions/audiofx/beat/separate/track/ladder/preview).
  - `apps/web/src/app/studio/page.tsx:1-13` → `CreativeStudioWorkspace`; `studio/projects/page.tsx`, `studio/projects/[projectId]/page.tsx`, `studio/renders/page.tsx`.
- Đánh giá: CRUD project/render/timeline/subtitle/overlay tồn tại thật ở backend + UI. Không phải CMS tổng quát (không có blog/post editor ngoài dub project).

### 2.2 Image processing (ĐÃ TRIỂN KHAI — canvas/fx/tracking, ffmpeg-based)

- Source Evidence:
  - `studio/canvas.py:32-173` — `resolve_canvas`, `fit_filter`, `blur_background`, `export_ladder` (480p/720p/1080p), `validate_export`, `export_args`.
  - `studio/fx.py:89-354` — `effect_filter`, `color_filter`, `transform_filter`, `transition_filter`, `mask_alpha`, `speed_filter`, `keyframe_expr`.
  - `studio/tracking.py:131-188` — `track_frames`, `reframe_box` (template match reframe).
  - `routers/studio.py:243` POST /overlay, `:415` POST /preview/frame, `:441` POST /canvas/set, `:504` POST /export/ladder.
- Đánh giá: xử lý ảnh/video frame (resize/crop/blur/color/overlay/transition/keyframe) chạy thật qua ffmpeg filter. Không có AI image edit nội bộ.

### 2.3 Image generation (ĐỊNH HƯỚNG — BLOCKED, không engine nội bộ)

- Source Evidence:
  - `media_intel/__init__.py:56-58` `GENERATION_REQUIRES_APPROVAL=True`; `:1087-1096` `require_generation_approval` (thiếu approval → `GENERATION_DENIED`); `:737-747` `generation_gate_status` (mặc định DENY).
  - `repos/rea-video/rea_video/generation.py:18+` — plan/pack/strategy cho remake/capsule-cinema (tính phí, cần ảnh/clip input + VLM).
  - Grep `diffusion|stable-diffusion|dalle|imagen|generate_image` trong `apps/backend/src/miro` = 0 hit.
- Đánh giá: **ABSENT ở Miro**. Sinh ảnh chỉ tồn tại như code tham khảo bên rea-video + gate chặn auto-run. Không có endpoint `/generate/image` nào.

### 2.4 Video processing — cắt/ghép/render (ĐÃ TRIỂN KHAI — ffmpeg pipeline thật)

- Source Evidence:
  - `studio/pipeline.py:132` `class LocalEngine` + `:875` `class Pipeline` (run 8 steps, cache marker `.done`, atomic_write_json, retry IDEMPOTENT_RETRY_STEPS).
  - `studio/timeline_ops.py`, `studio/canvas.py:export_args`, `studio/audio_fx.py:50-127` (`audio_filter`, `mix_filter`, `beat_detect`).
  - `routers/studio.py:221` POST /render, `:231` POST /render/final, `:273` POST /editor/render, `:359` POST /timeline/op (+undo/redo `:369/:378`).
- Đánh giá: cắt/ghép/mix/render video thật bằng ffmpeg, có cache/invalidation (sửa text → từ tts; thêm overlay → chỉ render — `handlers.py:5-9`).

### 2.5 Video generation / remake (ĐỊNH HƯỚNG — planning thật, render BLOCKED)

- Source Evidence:
  - `media_intel/__init__.py:709-734` `remake_plan_native` — decompose --no-vlm + plan + code-remake --no-render --no-compare thật, xuất `remake/intent.yaml` + `code/spec.json`, `generated=False`.
  - `repos/rea-video/REA-VIDEO-CAPABILITY.md:55-58` — "plan.py + remake.py + capsule-cinema: generate tính phí, Studio Miro là dub không phải remake" (Không làm ở production).
  - `routers/studio.py:263` POST /plan (planning), không có POST /generate/video.
- Đánh giá: **PARTIAL** — planning (intent+spec) chạy thật; generation/render tính phí mặc định DENY, cần approval đúng task.

### 2.6 Audio processing — filter/mix/beat (ĐÃ TRIỂN KHAI)

- Source Evidence:
  - `studio/audio_fx.py:27-127` — `atempo_chain`, `audio_filter`, `mix_filter`, `parse_lufs`, `beat_detect`.
  - `pipeline.py:478-494` mix (PCM placement + gain + normalize + atempo, port A mix.py:31-61).
  - `media_intel:analyze_audio` (ffmpeg decode + numpy, tempo/beat/energy) + `audio_native` (HPSS voice/music/sfx/tempo/energy từ breakdown goc).
  - `routers/studio.py:405` POST /audiofx/preview, `:469` POST /beat, `:487` POST /track.
- Đánh giá: xử lý audio thật, không cần model nặng.

### 2.7 Voice separation / stems (TÍCH HỢP CÓ ĐIỀU KIỆN — Demucs vs UVR)

- Source Evidence:
  - `studio/separate.py:44-77` `separate_clip` — Demucs CLI (`-m demucs --two-stems=vocals -n htdemucs`), giới hạn ≤180s, thiếu lib → `RuntimeError DEMUCS_MISSING`, không file giả.
  - `media_intel:stems_native` (`:659-688`) — `rea-video stems` (UVR ONNX CPU) → `stems/*.wav` (vocals/music/effects/original).
  - `REA-VIDEO-CAPABILITY.md:48-49` — UVR fallback so với Demucs (cần torch).
- Đánh giá: cả 2 đường đều code thật nhưng **phụ thuộc lib/model ngoài**; thiếu → lỗi rõ, không fallback lén.

### 2.8 Speech-to-text / transcription (TÍCH HỢP CÓ ĐIỀU KIỆN — faster-whisper thật, VAD fallback)

- Source Evidence:
  - `pipeline.py:236-353` — `transcribe()`: faster-whisper khi có model (`_whisper_segments`), fallback VAD cũ (`_vad_segments`); `stt_info.json` ghi backend `faster-whisper-small` hoặc flags `whisper_empty`.
  - `media_intel:speech_native_status` (`:691-706`) — sherpa_onnx/SenseVoice: BLOCKED MODEL_MISSING (~500MB+, cần approval tải), adapter + dry-run sẵn sàng.
- Đánh giá: STT chạy thật nếu môi trường có model; mặc định repo không bundle model → VAD placeholder + BLOCKED rõ ràng. Không mock kết quả.

### 2.9 Translation — MT cho dub (TÍCH HỢP CÓ ĐIỀU KIỆN — LLM API + NLLB local)

- Source Evidence:
  - `studio/translate_mt.py:1-80` — 2 backend lazy: LLM API (OpenAI-compatible/Anthropic, env `LLM_API_KEY/MODEL/ENDPOINT`) và NLLB-600M ctranslate2 int8 (`MIRO_NLLB_MODEL` hoặc `C:/Miro/models/nllb-600m-ct2`); thiếu → RuntimeError.
  - `pipeline.py` translate step + `handlers.py:176` Tab phụ đề (`edit_subtitles`, invalidate từ tts).
  - `routers/studio.py:191` POST /translate.
- Đánh giá: dịch máy thật, cắm ngoài; không key/model trong code.

### 2.10 Dubbing / TTS + voice (TÍCH HỢP — engine dubtool thật, tone-mẫu fallback)

- Source Evidence:
  - `pipeline.py:420-472` — `synthesize()`: engine `vieneu/piper` thật qua `C:/dubtool/core/tts.get_engine` (lazy, textnorm theo lang) khi `MIRO_TTS_ENGINE` set; ngược lại tone mẫu sine hash(text+voice) — file wav thật trên đĩa, không giả mạo backend.
  - `handlers.py:214` Tab Giọng (`revoice_segment` xóa tts→render), `routers/studio.py:253` POST /revoice.
  - Dubtool gốc: `C:\dubtool\core\tts`, `core\voices` (gọi qua sys.path, không copy code).
- Đánh giá: dubbing pipeline thật end-to-end; chất lượng giọng phụ thuộc engine ngoài; fallback tone chỉ để pipeline không vỡ (đánh dấu được, không nhận là giọng thật).

### 2.11 Subtitles / captions / OCR (ĐÃ TRIỂN KHAI — SRT + OCR pixel thật)

- Source Evidence:
  - `studio/captions.py:34-230` — `parse_srt/export_srt`, `cues_from_segments`, `words_from_whisper`, `merge_words_to_cues`, `retime_cues`, `merge_ocr_cues`.
  - `media_intel:ocr_native` (`:601-634`) — OCR chữ chạy thật (rapidocr trong venv, `packaging.text_cues` + per-shot overlay); thiếu → ANALYSIS_FAILED, không dùng subtitle track thay thế.
  - `media_intel:extract_subtitle_track` (`:1152-1181`) — rút subtitle nhúng → .srt (P1, chưa OCR).
  - `routers/studio.py:202/212/387/397` subtitles save/get, captions import/export.
- Đánh giá: pipeline phụ đề hoàn chỉnh (STT words → cues → SRT → retime → merge OCR). OCR pixel là code thật qua rea-video.

### 2.12 Media pipelines — analyze/classify/moments/survey (ĐÃ TRIỂN KHAI — adapter duy nhất)

- Source Evidence:
  - `media_intel/__init__.py` (1200+ dòng): `probe`, `detect_shots`, `extract_keyframes`, `analyze` (P0 ffmpeg-native); `analyze_native` (production rea-video `--no-vlm`, breakdown.json + VIDEO.md); `transitions_native`, `survey_native`, `videomd_native` (C1); `ocr_native`, `audio_native`, `stems_native` (C2); `classify_native` 11-label + uncertainty, `visual_aspects_native`, `summary_native_text`, `review_flow_status` (C3, JEV không auto-VLM); `moments_native`, `compare_videos_native` (C4); `remake_plan_native`, `generation_gate_status` (C5); `record/apply_correction`, `evaluate_capabilities` 20/20 (C6).
  - Luật cứng: `deny_direct_media` (MEDIA_BYPASS), `check_media_evidence` (provenance `media-analysis`, không `rea-eye`), `test_no_direct_media.py` fail CI.
  - `research/media_provider.py` (`MediaIntelProvider`) — điểm cắm duy nhất vào Research video_detail, vòng đời ephemeral yt-dlp → temp → analyze → xóa temp.
  - Tests: `tests/test_media_intel_{p0,p1,p2,native,c1,c2,c3,c4,c5,c6,...}.py`.
- Đánh giá: trục phân tích media là phần **hoàn thiện nhất**, evidence phân cấp (multimodal/visual/audio/frames/metadata_only/partial).

### 2.13 Asset management / Library (ĐÃ TRIỂN KHAI — dedupe sha256 + link 2 chiều)

- Source Evidence:
  - `library/service.py:32-...` `LibraryService` — import_asset, dedupe sha256, kind (video/audio/image/subtitle/file), tag/collection, relink, xóa an toàn.
  - `library/store.py:28-148` — bảng `asset_renders`, `render_posts`; `link_render`, `link_post`, `renders_for_asset`, `assets_for_render`, `posts_for_render`, truy 2 chiều asset↔render↔bài đăng.
  - `apps/web/src/app/media/page.tsx`, `media/[assetId]/page.tsx`; `app/media-intelligence/page.tsx`, `analyses/[analysisId]/page.tsx`.
- Đánh giá: asset library thật (SQLite), có dedupe + traceability tới render và publication.

### 2.14 Publishing thường — Threads (+IG/YT/TikTok/FB adapters) (ĐÃ TRIỂN KHAI — port dubtool, media gate)

- Source Evidence:
  - `publishing/publisher.py:1-37` docstring — port `threads_post_one.py` (caption/tag, journal/publication, guard_duplicate, two-phase run_batch, receipt match_eye_records, atomic JSON, media gate, integrity guard, actor/tab lease).
  - Media gate: có `media_sha256/media_path` nhưng không resolve được file thật → `FAILED_BEFORE_POST (MEDIA_UNVERIFIED)`, không post chay.
  - `routers/publisher.py:49/56` POST / + GET /{publication_id}; `routers/threads.py` prepare→approve→publish→reconcile→history; `routers/renders.py:32/49` CRUD render; `platforms/registry.py:25-69` capability matrix (YT upload visibility+schedule, IG reconcile, TikTok Studio snapshot match).
  - `adapters/{threads,instagram,tiktok,youtube,youtube_api,facebook}.py` — mỗi platform 1 adapter (runbook).
  - `apps/web/src/app/publish/page.tsx`, `publishing/page.tsx`, `publishing/[publicationId]/page.tsx`, `publishing/compose/page.tsx`.
- Đánh giá: publish pipeline thật với journal dedupe + approval + receipt reconcile; browser thật (CDP/Profile 20) là OUT-OF-SCOPE, inject qua contract verify actor.

### 2.15 Scheduled publishing + verification (ĐÃ TRIỂN KHAI — day-plan slot + reconcile không replay)

- Source Evidence:
  - `scheduling/schedule.py:1-100+` — port `posting_schedule.py`: `build_slot_times`, `build_day_plan` (carryover ưu tiên, daily_cap), `due_slots` (chỉ pending đến giờ, late-boot không burst), `record_submit_unknown` (UNKNOWN giữ slot, tính vào cap, vào reconcile_queue append-only), paused outrank.
  - `routers/schedule.py:36-95` — POST /ensure, GET /day-plan, PATCH /day-plan/status (active|paused).
  - Verify: `docs/verify/verify-publisher.md`, `verify-threads-loop.md`, `verify-studio.md`, `verify-studio-audio.md`, `verify-media-native.md`, `verify-multimodal-live.md` (live YouTube Muse.ai 11:02: frames_analyzed, 5 shots, tempo 115.4).
  - Reconcile: journal `ack_post_codes` → known_ids; UNKNOWN giữ, không replay (`publisher.py` single-submit RE-RAISE, caller ghi unknown + dừng submit).
- Đánh giá: schedule + verify/reconcile là code thật, policy fail-closed (không đăng trùng, không replay UNKNOWN, media chưa verify không publish).

## 3. Gốc Dubtool — cái gì kế thừa

| Thành phần Dubtool (A) | Miro port (C) | Evidence |
|---|---|---|
| `core/pipeline.py` 8 steps + `core/cache.py` markers/hash | `studio/pipeline.py` (LocalEngine + Pipeline, STEPS, atomic_write_json, done markers, retry idempotent) | pipeline.py:1-29 docstring ghi rõ dòng port A |
| `core/llm_translate.py` + `core/translate.py` | `studio/translate_mt.py` (LLM + NLLB lazy) | translate_mt.py:1-12 |
| `core/tts` + `core/textnorm` + voices | `pipeline._synthesize_real` (gọi qua sys.path MIRO_DUBTOOL_ROOT) | pipeline.py:445-472 |
| `core/studio_service.py` + `studio_separation.py` (Demucs ≤180s) | `studio/separate.py` | separate.py:1-14 |
| `scripts/threads_post_one.py` + `core/rea_eye.py` + `shared/execution_policy` + `shared/json_io` | `publishing/publisher.py` (gọi thẳng code cũ qua `_legacy` khi mount được, fallback local giữ semantics) | publisher.py:1-37, :58-88 |
| `core/posting_schedule.py` | `scheduling/schedule.py` (port nguyên luật A) | schedule.py:1-11 |
| `core/studio_filters.py`, `ffmpeg_utils.atempo_chain`, `mix.py`, `app.py` tabs | `studio/fx.py`, `audio_fx.py`, `handlers.py` (4 tabs), invalidation rules | fx.py:4, pipeline.py:480, handlers.py:5-9 |

## 4. Capability Inventory (tóm tắt)

| # | Khả năng | Trạng thái | Evidence |
|---|---|---|---|
| 1 | Content creation/management (Studio project) | ĐÃ TRIỂN KHAI | handlers.py:44; routers/studio.py 34 endpoints; web studio/* |
| 2 | Image processing (canvas/fx/tracking) | ĐÃ TRIỂN KHAI | canvas.py; fx.py:89-354; tracking.py:131-188 |
| 3 | Image generation | ĐỊNH HƯỚNG (BLOCKED) | generation_gate DENY; 0 hit diffusion trong apps/ |
| 4 | Video processing (cắt/ghép/render) | ĐÃ TRIỂN KHAI | pipeline LocalEngine+Pipeline; timeline op/undo/redo |
| 5 | Video generation/remake | Planning THẬT, render DENIED | remake_plan_native (intent+spec, generated=False) |
| 6 | Audio processing (filter/mix/beat) | ĐÃ TRIỂN KHAI | audio_fx.py; pipeline mix; beat/track endpoints |
| 7 | Voice separation/stems | TÍCH HỢP (cần lib) | separate.py Demucs; stems_native UVR |
| 8 | STT/transcription | TÍCH HỢP (cần model) | faster-whisper thật + VAD fallback; sherpa BLOCKED |
| 9 | Translation MT | TÍCH HỢP (cần key/model) | translate_mt.py LLM + NLLB |
| 10 | Dubbing/TTS | TÍCH HỢP (dubtool engine + tone fallback) | pipeline.py:420-472 |
| 11 | Subtitles/captions/OCR | ĐÃ TRIỂN KHAI | captions.py; ocr_native rapidocr; SRT import/export |
| 12 | Media pipelines (analyze/classify/moments/survey) | ĐÃ TRIỂN KHAI (hoàn thiện nhất) | media_intel 1200+ dòng C1-C6 + tests p0-c6 |
| 13 | Asset management/Library | ĐÃ TRIỂN KHAI | service.py dedupe sha256; store asset_renders/render_posts |
| 14 | Publishing thường (Threads + adapters) | ĐÃ TRIỂN KHAI (media gate) | publisher.py port threads_post_one; routers publisher/threads/renders |
| 15 | Scheduled publishing + verification | ĐÃ TRIỂN KHAI (fail-closed) | schedule.py day-plan; reconcile không replay; verify-*.md |

## 5. Coverage Report — độ hoàn chỉnh content-media-publishing

- **Dub + xử lý media + publish Threads: ~80% thật.** Pipeline 8 steps chạy được bằng stdlib+ffmpeg ngay cả khi thiếu model (VAD + tone mẫu + NLLB/LLM lỗi rõ); media_intel C1-C6 có tests p0→c6; publisher có journal/guard/reconcile; scheduler có day-plan/carryover/cap/pause.
- **Khoảng trống lớn nhất:** (1) STT neural + NLLB + Demucs + TTS giọng thật đều cần lib/model/key ngoài — repo không bundle, môi trường sạch sẽ rơi về fallback; (2) image/video generation + VLM auto-run bị khóa có chủ ý (cost gate), chỉ planning; (3) media attach bytes + browser thật nằm ngoài Miro (contract inject), nên E2E post thật phụ thuộc harness ngoài.
- **Khuyến nghị:** ghi rõ ma trận engine trong doc vận hành (cái nào cần `pip install`/model/env), giữ nguyên gate DENY cho generation/VLM, và coi `verify-media-native.md` + `verify-studio*.md` + `verify-publisher.md` là bằng chứng ĐẠT hiện tại — không tuyên bố STT/TTS/generation "sẵn sàng production" khi chưa có model/key.
