# STT Proposal — Exact Facts (READ-ONLY, chưa tải, chưa egress)

> Nguồn: `docs/verify/be-d2-stt-proposal.md` (RESEARCH ONLY). Mọi ô INFERRED/UNKNOWN
> ghi rõ, không bịa checksum/URL.

## Fact table

| Field | Value | Status |
|---|---|---|
| Model | `sherpa-onnx` streaming/non-streaming tiếng Việt (ví dụ `sherpa-onnx-streaming-zipformer-vi-2023-...`) — alternative `whisper-cpp ggml-large-v3` nếu STT offline chung | STATED-IN-PROPOSAL (ví dụ/option, version string còn `...` nguyên văn) |
| Source URL | "URL chính thức (kaldiasr/sherpa-onnx releases hoặc HuggingFace mirror)"; yêu cầu ghi rõ URL + sha256 trong approval, không tải từ mirror lạ | STATED category only — **không có URL cụ thể → UNKNOWN** |
| Version | Chưa chốt — "cần chốt exact version + checksum sau khi kiểm tra upstream khả dụng"; decision item chờ Lead bổ sung | UNKNOWN |
| License | Apache-2.0 (sherpa-onnx runtime) + model license riêng từng model; thương mại OK nếu model không CC-BY-NC | STATED-IN-PROPOSAL (conditional) |
| Checksum | Không có — "sha256 do Lead bổ sung sau" | UNKNOWN (không bịa) |
| Vietnamese support | sherpa-onnx zipformer-vi streaming/non-streaming; acceptance = STT 1 fixture tiếng Việt → transcript + confidence | STATED (claim, chưa live test) |
| Disk | ~500MB–1GB (model + tokens) | STATED (estimate) |
| RAM | ~2–4GB khi decode, CPU (onnxruntime), GPU optional | STATED (estimate) |
| Local inference feasibility | Khả thi sau cài: `C:\Miro\models\sherpa-<version>\` + env `MIRO_STT_MODEL_DIR`; offline sau cài (onnxruntime local, không egress); diarization phase 1 = energy-based local nhẹ, phase 2 = pyannate + HF token | STATED (plan, chưa verify) |
| Gate hôm nay | `speech_native_status()` → `BLOCKED / MODEL_MISSING` (`media_intel/__init__.py:691-706`); policy "không tải model ~500MB+ khi chưa approval (review PART L(2))" | VERIFIED IN CODE |

## Code cross-check (runtime gate)

- `media_intel/__init__.py:691-706` — thiếu venv → `BLOCKED/PROVIDER_UNAVAILABLE`;
  `import sherpa_onnx` fail → `BLOCKED, MODEL_MISSING`; success → `READY`.
- `MIRO_STT_MODEL_DIR`: **zero hit** trong `apps/backend/src` — env đề xuất chưa tồn
  tại trong code; model-cache env thật hiện nay là `REA_VIDEO_MODELS` (`:1325`).
- Studio path riêng: `studio/pipeline.py:237-252` — `faster_whisper.WhisperModel("small")`
  default cache, fallback VAD stub khi thiếu; không liên quan proposal sherpa.
- Contract: `docs/integration/MIRO-BACKEND-API-CONTRACT.md:67` MED-03 STT BLOCKED.

## 4 open decisions (chờ user)

1. Duyệt tải model (version + URL + sha256 pending Lead).
2. Duyệt egress yt-dlp (H4) hay giữ BLOCKED.
3. Diarization phase 1 local hay phase 2 pyannote + HF token.
4. VLM giữ DENIED mặc định.
