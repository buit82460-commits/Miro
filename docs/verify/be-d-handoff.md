# BE-D Handoff — Domain Capability Completion (Wave 00+01)

- Baseline: `5767dc5` · Audit ref: `docs/verify/backend-phase01-audit.md`
- Phạm vi: Media Intelligence · Studio operations · Research providers · Agent tools
- Không commit code. Patch GREEN để ở working tree (Main Lead quyết định integrate).
- Test sang `%TEMP%\miro-be-d\var`. Không VLM/STT có phí, không upstream mới, không đụng `docs/ba-ben/`.

## 1. Capability Completion Gate

### 1.1 Media Intelligence (qua `miro/media_intel` duy nhất)

| Năng lực | Level | Evidence (ngày 2026-11-28, ffmpeg local + venv rea-video) |
|---|---|---|
| probe (metadata/container/streams) | **Available** | `mi.probe()` trên video testsrc 2s → `evidence: metadata_only`, format+streams đầy đủ |
| visual: detect_shots (ffmpeg scene filter, không cv2) | **Available** | `detect_shots()` → `[{0, 0.0, 2.0}]` đúng video 1 cảnh |
| visual: keyframes (ffmpeg, 2 frame/shot) | **Available** | `extract_keyframes()` → 2 file jpg thật |
| visual: transitions/survey/classify/moments/compare (rea-video native, `--no-vlm`) | **Available khi venv sẵn** | `rea_video_available() = True` tại máy này; `analyze_native` yêu cầu exe venv, fail-closed `PROVIDER_UNAVAILABLE` khi thiếu. Không chạy full decompose trong wave này (tốn phút + quota mi-work) — giữ nguyên claim ở mức code-path |
| audio: analyze_audio/stems (native) | **Partial** | wrapper gọi native CLI tồn tại; chưa chạy thật STT/diarization |
| audio: STT/diarization (sherpa-onnx) | **Blocked** | `speech_native_status()` → `BLOCKED / MODEL_MISSING` (thiếu sherpa-onnx ~500MB+, cần approval trước khi tải). Không tải model trong wave này (luật cứng chi phí) |
| transcript track sẵn (extract_subtitle_track) | **Available khi file có track** | read-only mux-existing, không STT |
| OCR | **Partial** | wrapper `ocr_native` qua native CLI; JEV labels mặc định `uncertain` khi chưa VLM |
| VLM / remake generation / render trả phí | **Blocked (DENY mặc định)** | `generation_gate_status(None)` → `DENIED`; `require_generation_approval` chặn auto-run. Chỉ mở khi có approval đúng task |
| `evaluate_capabilities` benchmark | **Available (code)** | chạy C1–C5 thật trên fixture, tổng hợp PASS/BLOCKED; chưa chạy full ở đây vì tốn thời gian + cần fixture chuẩn |

### 1.2 Studio operations (31 EP `routers/studio.py` → `StudioHandlers`)

| Nhóm op | Mount (router→handler) | Output thật | Ghi chú |
|---|---|---|---|
| download / translate / save_segments / load_segments | ✅ | ✅ pipeline thật (download audio/stt/translate qua engine) | cần network + models ngoài cho STT/TTS thật |
| tts_mix_render / do_final_render / revoice | ✅ | ✅ ffmpeg thật (`_concat_ranges`, xfade join) | thiếu ffmpeg → `FFMPEG_MISSING` fail-closed, đã có test |
| preview_frame / realtime_preview | ✅ | ✅ ffmpeg thật (5s preview / 20s live mux) | render_slot guard tối đa 4 |
| overlay / timeline_op-undo-redo / captions import-export | ✅ | ✅ state + file thật (edit_subtitles, SRT parse) | `export_plan`/`audio_fx_preview` chỉ trả plan/filter (chưa chạy ffmpeg) — **Partial, đã đúng semantics "plan-only"** |
| canvas_set / export_ladder / beat / separate / track | ✅ | ✅/⚠️ plan thật; `separate` cần Demucs, `track`/`beat` cần video thật | thiếu dep → PipelineError rõ ràng, không fake |
| submit_studio / handoff / create_from_dubtool | ✅ | ✅ queue duyệt (`awaiting_review`, manifest + sha) — **KHÔNG upload YouTube** | đúng thiết kế (CẤM đăng luôn) |
| cancel_pipeline / clear_pipeline_block | ✅ | ✅ slot/contamination thật | — |

Studio validation trước wave: handler `_REQUEST_ID_RE` đã enforce; router schema **thiếu** → request_id xấu lọt qua HTTP rồi mới 409/ValueError ở handler. Patch BE-D-03 vá đúng chỗ này.

### 1.3 Research providers (6 EP `/research/*` → `service.py`)

| Op | NullProvider (default) | Evidence |
|---|---|---|
| search | ✅ honest-empty (`[]`, summary "0 kết quả") | `service.search(NullProvider(),…)` + test suite |
| read | ✅ honest-empty (`note: no provider configured`) | tương tự |
| channel | ✅ honest-empty (`profile {}, videos []`, evidence metadata_only) | tương tự |
| video (`include_frames=False`) | ✅ metadata_only trung thực | tương tự |
| video (`include_frames=True`) | ✅ `frames_analyzed: False`, evidence metadata_only | NullProvider không phân tích frame — trung thực, không fake |
| compare | ✅ code-computed delta, evidence metadata_only | 0 LLM |
| to_project | ✅ 202 + queue task thật khi có task_service; 503 rõ ràng khi thiếu | router đã có contract |

`MediaIntelProvider.video_detail(include_frames=True)` → `analyze_ephemeral` (yt-dlp + `mi.analyze_native` + xóa temp) là đường thật duy nhất có frames; chưa chạy live trong wave này (cần network + yt-dlp + quota) — giữ ở **Available(code) / chưa verify live**.

### 1.4 Agent tools (6 tool + regex router)

| Tool | Capability | Mutating | Trạng thái |
|---|---|---|---|
| editor.set_voice | voice_change | ✅ approval+revision | ✅ Executor + EditorRemote thật (mock có revision), test gate APPROVAL_REQUIRED/STALE_REVISION |
| editor.cut | timeline_cut | ✅ approval+revision | ✅ tương tự (revision bump thật trên remote giả lập) |
| editor.preview | timeline_preview | read-only | ✅ trả preview_url + segments, không đổi state |
| web.search | search | read-only | ⚠️ stub `{"items": []}` — honest-empty, chưa backend thật |
| web.read | read | read-only | ⚠️ stub `{"content": ""}` — honest-empty, chưa backend thật |
| report.synthesize | synthesize | read-only (phải cuối plan, ≤10 step) | ✅ tổng hợp đếm bước thật, validator Pydantic enforce vị trí cuối |

Router: **keyword-prototype** (6 regex tiếng Việt, fail-closed `unsupported/none`) — không phải planner/LLM. Đã gắn label trong docstring (BE-D-02).

## 2. GREEN patches (working tree, chưa commit)

| Patch | File | Nội dung | Risk |
|---|---|---|---|
| BE-D-01 | `apps/backend/src/miro/publishing/publisher.py:29-35` | Cập nhật docstring Scope cho khớp `_media_gate` hiện tại (MEDIA_UNVERIFIED khi claim mà không có file; mở đường media thật khi file pass gate). Giữ nguyên hành vi gate, chỉ sửa chữ | GREEN |
| BE-D-02 | `apps/backend/src/miro/agent/router.py:1-7`, `apps/backend/src/miro/research/service.py:27` | Gắn label `keyword-prototype` (router) + `NullProvider (default backend)` (research) | GREEN |
| BE-D-03 | `apps/backend/src/miro/routers/studio.py` (18 schema) | Thêm `request_id` pattern `^[A-Za-z0-9_-]{1,80}$` vào mọi `*In` schema — khớp regex handler, trả 422 sớm ở HTTP boundary thay vì 409 muộn | GREEN |

Lưu ý: `git status` còn cho thấy sửa staged ở `main.py`/`tasks/service.py` (BE-A DB isolation) và `tsconfig.tsbuildinfo` — **không phải của BE-D, không đụng**.

## 3. Verification results

- `pytest tests/test_agent.py tests/test_research.py tests/test_research_media_provider.py tests/test_publisher_threads.py tests/test_studio_real_pipeline.py tests/test_no_direct_media.py tests/test_media_intel_p0.py tests/test_media_intel_p1.py -q` → **52 passed, 2 skipped** (~82s, `MIRO_BE_DB_DIR=%TEMP%\miro-be-d\var`).
- Router schema: `request_id='bad id!!'` → `ValidationError string_pattern_mismatch`; `'ok-123_abc'` accept.
- Media live (ffmpeg testsrc 2s, workspace cách ly): probe metadata_only ✅ · shots 1 đoạn ✅ · keyframes 2 file ✅ · `rea_video_available()=True` · STT `BLOCKED/MODEL_MISSING` · generation `DENIED` — đúng policy chi phí.
- `test_no_direct_media` pass → không bypass adapter.

## 4. Readiness 6 chiều (trung thực, không fake success)

| Chiều | Kết luận |
|---|---|
| Implementation | Media core (probe/shots/keyframes/native wrappers) + studio 31 EP mount + research 6 EP + agent 6 tool/router/planner/executor đều có execution path thật hoặc honest-empty/stub đúng semantics. `export_plan`/`audio_fx_preview` là plan-only theo thiết kế |
| Verification | 52 passed + live ffmpeg probe/shots/keyframes + gate status thật. Chưa verify live: full rea-video decompose, yt-dlp fetch, STT, Demucs separate, TTS render E2E (cần deps/network/quota ngoài phạm vi wave) |
| Availability | ffmpeg/ffprobe ✅ · rea-video venv ✅ tại máy này · STT model ❌ · VLM/generation ❌ (DENIED theo policy) · yt-dlp/network chưa kiểm |
| Authorization | Generation/VLM/remake cần approval đúng task (`require_generation_approval`); agent mutating cần PermissionStore grant + revision; publisher cần actor verify + approval bound. Không auto-run trả phí |
| Integration | Media phân tích chỉ qua `miro/media_intel` (`test_no_direct_media` pass). Studio→handoff queue duyệt, không chạm Publisher upload. Research `MediaIntelProvider` dùng xong xóa temp, không mở Studio/Library |
| Readiness | **CONDITIONAL-GO cho GREEN patches** (docstring/label/schema — không đổi hành vi). Full pipeline E2E và bất kỳ tải model/VLM nào là **HOLD** (mục 5) |

## 5. HOLD items (blocker + owner cần quyết định)

| # | Blocker | Owner |
|---|---|---|
| H1 | STT/diarization MODEL_MISSING (~500MB+): có phê duyệt tải model + etag/quota không, hay giữ BLOCKED? | Main Lead + user |
| H2 | VLM/remake/generation approval flow: ai cấp approval đúng task, ghi ở đâu (journal/publication)? Hiện tại DENY mặc định là đúng | Main Lead |
| H3 | Full rea-video decompose E2E + `evaluate_capabilities` trên fixture chuẩn: chạy ở đâu (CI/local), quota mi-work bao nhiêu? | BE-E / Infra |
| H4 | Research live backend (yt-dlp + video_detail frames thật): phê duyệt network egress + max_filesize/duration policy? | Main Lead + user |
| H5 | Studio TTS/Demucs E2E: models ngoài + license; BE-D không tự kéo | Main Lead |
| H6 | Integrate 3 patch BE-D-01/02/03 + review AMBER-1 liên quan (journal dedupe, store split) trước khi merge | Reviewer (phiên riêng của user) |

---
*BE-D bàn giao, không commit. Patch nằm ở working tree để Main Lead/Reveiwer quyết định.*
