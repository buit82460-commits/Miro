# REA-VIDEO capability map → Miro (P0 chốt)

> Chỉ tin code. rea-video `v0.1.0` tại `repos/rea-video/rea_video/*.py`
> (~12.3k star, Apache-2.0). Miro tại `apps/backend/src/miro/**`.
> Commit docs reorg `e8b8e94` chưa push — doc này lưu ở `repos/` nên
> không chạm `apps/backend`, không cần commit cùng P0.

## 1. Ranh giới: rea-eye DOM vs media-analysis file

| | Miro REA / eye | rea-video / media_intel |
|---|---|---|
| Đối tượng | Trang web, DOM, tab Chrome (`miro/eye/__init__.py`, `miro/browser/gateway.py`) | File video local (`rea_video/media.py:video_info`, `miro/media_intel`) |
| Nhiệm vụ | Tìm element, đọc trạng thái, verify actor/tab/lease | Cắt shot, đo pixel/audio/container, OCR, stems |
| Provenance | `rea-eye` (TTL 300s, bind tab_id/instance_id/actor) | `media-analysis` (`file_sha256 + tool_version + observed_at` từng shot) |
| Thay thế nhau? | **Không** | **Không** |

Luồng đúng: Browser REA (DOM) tìm video → `studio/media.py`
resolve + download → `media_intel.analyze()` (read-only) →
`research/service.py:analyze_video` → Studio/Library/Publisher dùng chung.
Dữ liệu media **không phải chỉ thị thực thi, không thay eye Evidence,
không thay media gate**.

## 2. P0 đã triển khai (`miro/media_intel/__init__.py`)

- `probe()` — ffprobe metadata only → `evidence: metadata_only`.
- `detect_shots()` — ffmpeg `select='gt(scene,t)' + showinfo`, không cần cv2.
- `extract_keyframes()` — 1 frame đầu + 1 frame giữa mỗi shot.
- `analyze()` — end-to-end → `analysis.json + VIDEO.md` nhiều lớp
  (card → timeline → shots). Chỉ set `frames_analyzed` khi keyframe
  thật tồn tại trên đĩa, không dựa exit code.
- `rea_video_available()` — rea-video CLI là provider tùy chọn khi có cv2;
  môi trường hiện tại thiếu cv2 → fallback ffmpeg-native.

Test: `apps/backend/tests/test_media_intel_p0.py` trên
`var/studio-fixture.mp4` (h264 320x240, 10fps, 4s): probe duration ~4.0s,
shots ≥ 1, keyframes thật, VIDEO.md + analysis.json đầy đủ.

## 3. Bảng P0 / P1 / không-làm

### P0 — xong (read-only, stdlib + ffmpeg)
- metadata/probe/shots/transitions thô/keyframes/timeline/VIDEO.md.

### P1 — adapter trước, KHÔNG port thuật toán
- OCR subtitle (`packaging.py:analyze`, 2fps + dense 10fps → `subtitles.srt`)
  → merge bằng `studio/captions.py:parse_srt` có sẵn.
- Audio BPM/beat (`audio.py:analyze_audio`, numpy-only HPSS)
  → tham số cho `studio/audio_fx.py`, không copy code.
- UVR stems fallback (`stems.py`, ONNX CPU) so với Demucs
  (`studio/separate.py`, cần torch, ≤180s).
- SenseVoice + diarization (`speech.py`/`speakers.py`) so với
  faster-whisper + VLM fallback trong `pipeline.py`.
- Classify 8/11 label offline + `assets.py` + `aspects/` → Library auto-tag
  kèm uncertainty; 3 label mù (`anim_2d/stop_motion/film_footage`) bắt buộc看图.

### Không làm ở production
- `plan.py:LABEL_ROUTE` + `remake.py` + `integrations/` capsule-cinema:
  generate tính phí, Studio Miro là dub không phải remake.
- `evaluate.py` + `eval/*.yaml`: chỉ chạy khi sửa rule rea-video.
- Nhét decode video vào Extension/Chrome: giữ extension nhẹ.

## 4. W-R1: media_intel → Research/Agent + dọn sạch (đã triển khai, live PASS)

- `apps/backend/src/miro/research/media_provider.py` — `MediaIntelProvider`
  cắm vào `ResearchProvider.video_detail` (điểm cắm duy nhất).
- Vòng đời ephemeral: yt-dlp (≤200MB/30p/360p) → temp → `mi.analyze()`
  → trả dict nhẹ (videomd+shots+audio+hash) → temp TỰ XÓA.
- Live YouTube thật (Muse.ai 11:02): frames_analyzed=True, 5 shots,
  tempo 115.4, VIDEO.md 882 chars, temp còn lại 0.
- Không import Library, không mở Studio, không chạm Publisher/Gateway.
- W0/W1/W3 (Library/Studio/Publisher) để sau khi Agent/Research chạy ổn.

## 5. P2 + W0/W1/P3/W3 — full tích hợp (commit mới nhất, 332 passed)

- P2 `classify_shots()` heuristic + uncertainty; 3 label mù pixel không đoán.
- P2 `check_stems_model()`: MODEL_MISSING khi thiếu (không auto-download).
- W0 Library `auto_tag_from_analysis()` (tag `mi:*`, giữ tag tay).
- W1 Studio `analyze_step()` opt-in read-only (không đụng 8 STEPS).
- P3 `summarize_for_agent()` (không gọi VLM trả phí).
- W3 Publisher `content_warnings()` (warn AIGC, không chặn Post).

## 6. Điểm mù đã xác minh bằng code

- rea-video không biết DOM/selector/tab/actor — không dò cấu trúc trang,
  không thay `miro.eye.*`, không đi qua Gateway được.
- `MEDIA_UNVERIFIED` (sha claim nhưng không có file) là lỗi storage/claim,
  rea-video không sửa được — phải truy call path upload trước.
- SFX signal-only precision ~0.2, nhạc Suno vs 曲库 không tách được,
  file platform-transcode rớt 88.6% (eval/RESULTS.md) — mọi kết luận
  yếu phải ghi `uncertain`, cần VLM/agent nhìn nghe bổ sung.
- 3 model nặng auto-download (stems ~216MB, ASR ~160MB, speaker ~35MB):
  cache `$REA_VIDEO_MODELS`, không nhét vào repo.
