# BE-D2: Studio regression + remaining operations — evidence

Date: 2026-11-28 · Branch: `be-closeout` · Isolated DB: `$env:TEMP\be-d2-isolated`
(`$env:MIRO_BE_DB_DIR` set before every run; no `docs/ba-ben/`, no `C:\Miro\var` touched)

## 1. Test results (isolated, per file)

| File | Result |
|---|---|
| test_studio_real_pipeline.py | 12 passed |
| test_studio_edit_full.py | 15 passed |
| test_studio_idempotency.py | 4 passed |
| test_studio_p0_t3t4.py | 4 passed |
| test_studio_p1.py | 9 passed |
| test_studio_render_audio_map.py | 3 passed |
| test_media_intel_p0.py | 4 passed |
| test_media_intel_p1.py | 4 passed |
| test_no_direct_media.py | 3 passed |
| test_research.py | 3 passed |
| test_research_media_provider.py | 4 passed |
| test_slice04_runtime_ui.py | 3 passed |
| **Combined run** | **68 passed, 0 failed, 0 skipped** |

Per-file runs reproduce the same totals (68). No regressions → **no code fixes made** (per scope: fix only in-scope defects causing regressions).

Extended tests: none added (nothing regressed; no new operations exist to cover).

## 2. Wiring: 34 routes ↔ handlers (`routers/studio.py` → `studio/handlers.py`)

34 `@router` decorators confirmed by grep. Mapping:

| # | Route | Handler / backing |
|---|---|---|
| 1 | GET /resolve | `studio.media.resolve_media_url` (media module, by design) |
| 2 | GET /platform | `studio.media.guess_platform/extract_facebook_id` (by design) |
| 3 | POST /download | `do_download` ✓ |
| 4 | POST /translate | `translate` ✓ |
| 5 | POST /subtitles/save | `save_segments` ✓ |
| 6 | GET /subtitles/{video_id} | `load_segments` ✓ |
| 7 | POST /render | `tts_mix_render` ✓ |
| 8 | POST /render/final | `do_final_render` ✓ |
| 9 | POST /overlay | `add_overlay` ✓ |
| 10 | POST /revoice | `revoice` ✓ |
| 11 | POST /plan | `editor_plan` ✓ |
| 12 | POST /editor/render | `editor_render` ✓ |
| 13 | POST /editor/restore | `editor_restore` ✓ |
| 14 | POST /cancel | `cancel_pipeline` ✓ |
| 15 | POST /submit | `submit_studio` ✓ |
| 16 | POST /handoff | `handoff` ✓ |
| 17 | GET /project/{video_id} | `pipeline.load_project` + `_load_segments` directly (by design, read-only) |
| 18 | GET /media/{video_id} | `pipeline.load_project` / `_find_video_file` directly (by design) |
| 19 | POST /timeline/op | `timeline_op` ✓ |
| 20 | POST /timeline/undo | `timeline_undo` ✓ |
| 21 | POST /timeline/redo | `timeline_redo` ✓ |
| 22 | POST /captions/import | `import_captions` ✓ |
| 23 | GET /captions/export/{video_id} | `export_captions` ✓ |
| 24 | POST /audiofx/preview | `audio_fx_preview` ✓ |
| 25 | POST /preview/frame | `preview_frame` ✓ |
| 26 | POST /timeline/open | `open_multitrack` ✓ (internally calls `create_from_dubtool`) |
| 27 | POST /pipeline/unblock | `clear_pipeline_block` ✓ |
| 28 | POST /canvas/set | `canvas_set` ✓ |
| 29 | POST /export/plan | `export_plan` ✓ |
| 30 | POST /beat | `beat` ✓ |
| 31 | POST /separate | `separate` ✓ |
| 32 | POST /track | `track` ✓ |
| 33 | POST /export/ladder | `export_ladder` ✓ |
| 34 | POST /preview/live | `realtime_preview` ✓ |

**Dead-code check:** no route without backing; no public handler without a route.
`create_from_dubtool` has no direct route but is **not dead** — called by
`open_multitrack` (route #26) and referenced by `routers/projects.py` flow.
`_project/_run_idempotent/_source_of/_require_render_done` + `_timeline_*` /
`_concat_ranges/_xfade_join/_part_duration/_valid_transitions/_work_dir_out/
_editor_state` are private helpers. **No action taken** (adding routes is
explicitly out of scope).

## 3. to-project handoff (research → tasks)

- `research/router.py: POST /to-project` → `task_service.submit(TaskSubmitRequest(
  message="Dựng từ nguồn: {url}", videos=[TaskVideo(title, source=url,
  transcript)]))`, then runs it if `run_task` present.
- `service.py` has no `to_project` function — orchestration lives in the router;
  the docstring line 14 describes intent, not a missing function. Wiring works
  when `app.state.task_service` is configured; otherwise returns honest
  `503 TASK_SERVICE_UNAVAILABLE` (no fake success). **No gap; reported as-is.**

## 4. media_intel sole-adapter rule

- `test_no_direct_media.py`: **3 passed** — no `cv2`/`rea_video`/`sherpa_onnx`
  imports outside the adapter. Rule intact. No changes.

## 5. Honest-empty surfaces (code-level verification)

- **translate** (`pipeline.translate` + `translate_mt.py`): tries LLM, then
  NLLB, then local dictionary; empty source segments keep `tgt_text=""` with
  `untranslated` flag; dictionary path adds `needs_review`. No exception is
  swallowed into a fake translation — backend recorded via `_with_tgt`.
  Honest ✓.
- **revoice** (`pipeline.revoice_segment`): raises `PipelineError` on missing
  project/segment; invalidates tts→render and re-runs real pipeline. No fake
  success path ✓.
- **beat** (`audio_fx.beat_detect`): raises `RuntimeError` when numpy/ffmpeg
  missing or audio undecodable; never returns fabricated beats ✓.
- **separate** (`separate.separate_clip`): raises `RuntimeError("DEMUCS_MISSING:
  pip install demucs")` when demucs/torch absent; Demucs failures propagate
  verbatim; <= 180 s guard. No fake stems ✓.
- **OBSERVATION (reported, not fixed):** `LocalEngine.synthesize`
  (`pipeline.py:421-443`) falls back to a deterministic tone sample when
  `MIRO_TTS_ENGINE` is unset or the real engine fails, and `_step_tts` records
  no flag distinguishing tone-sample from real TTS. This predates BE-D2, no
  test regresses on it, and changing it would be new behavior — left for
  Reviewer decision (suggested: `tts_tone_fallback` flag, same pattern as
  `whisper_empty`/`words_unavailable`).

## 6. Deliverable summary

- Minimal fixes: **none** (68/68 pass, no in-scope regressions).
- Extended tests: **none added** (nothing to cover beyond existing suite).
- Gaps fixed vs reported: 0 fixed; 1 observation reported (§5 TTS tone
  fallback) + 0 wiring gaps. No commits, no contract edits, no new routes.
