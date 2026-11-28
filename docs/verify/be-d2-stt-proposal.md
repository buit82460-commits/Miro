# STT/Diarization Proposal — BE-D2 (RESEARCH ONLY, chưa tải, chưa egress mới)

## 1. Hiện trạng (source evidence)

- `miro/media_intel`: `speech_native_status()` → `BLOCKED / MODEL_MISSING`;
  `analyze_audio/stems` wrapper gọi native CLI `rea-video` venv — STT/diarization
  cần model sherpa-onnx chưa có local.
- Policy: không tải model ~500MB+ khi chưa có approval (review PART L(2)).

## 2. Phương án đề xuất (cần user duyệt từng mục trước khi thực hiện)

| Mục | Đề xuất | Căn cứ |
|---|---|---|
| Model STT | sherpa-onnx streaming/non-streaming tiếng Việt (ví dụ `sherpa-onnx-streaming-zipformer-vi-2023-...` hoặc whisper-cpp `ggml-large-v3` nếu STT offline chung) | tương thích wrapper native CLI hiện tại; cần chốt exact version + checksum sau khi kiểm tra upstream khả dụng |
| Source | URL chính thức (kaldiasr/sherpa-onnx releases hoặc HuggingFace mirror) | ghi rõ URL + sha256 trong approval request, không tải từ mirror lạ |
| License | Apache-2.0 (sherpa-onnx runtime) + model license riêng (kiểm tra từng model) | thương mại OK nếu model CC-BY-NC không dùng cho commercial |
| Size | ~500MB–1GB (model + tokens) | cần quota disk + thời gian tải |
| Storage dest | `C:\Miro\models\sherpa-<version>\` (ngoài `var/`, không lẫn DB) + env `MIRO_STT_MODEL_DIR` | local-first, offline sau cài đặt |
| Runtime | CPU (onnxruntime) — GPU optional; RAM ~2–4GB khi decode | không cần GPU bắt buộc |
| Diarization | pyannote (cần token HF, nặng) HOẶC simple energy-based segmentation local (nhẹ, đủ cho Studio revoice theo đoạn) | đề xuất phase 1: segmentation nhẹ local; phase 2: pyannote khi có approval token + license |
| Offline | ✅ sau khi cài đặt (model local, onnxruntime local, không egress) | đúng local-first |

## 3. Egress policy đề xuất (theo mục đích, không mở toàn bộ)

1. Tải model 1 lần (whitelist URL + sha256) → sau đó offline.
2. yt-dlp fetch (H4): chỉ khi user duyệt policy `max_filesize/max_duration` +
   whitelist domain (youtube/tiktok) — hiện giữ BLOCKED.
3. Không egress runtime cho STT/diarization sau cài đặt.

## 4. Acceptance (khi được duyệt)

- Model load local → `speech_native_status()` AVAILABLE → STT 1 file fixture
  tiếng Việt → transcript + confidence → diarization segments (nếu phase 2).
- Test: `test_media_intel_stt.py` mới (fixture local, không network).
- VLM/generation: giữ DENIED (không thuộc proposal này).

## 5. Quyết định cần user (gộp 1 lần)

- [ ] Duyệt tải model STT (exact version + URL + sha256 do Lead bổ sung sau khi kiểm tra upstream)
- [ ] Duyệt egress policy yt-dlp (H4) hay giữ BLOCKED
- [ ] Diarization phase 1 (local nhẹ) hay chờ phase 2 (pyannete + HF token)
- [ ] VLM: giữ DENIED (mặc định, không cần quyết)
