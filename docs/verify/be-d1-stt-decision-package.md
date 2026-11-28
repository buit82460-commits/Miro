# BE-D1 Item 6 — STT/Diarization Owner Decision Package (STAYS BLOCKED)

> NO downloads, NO model fetch, NO new egress in this wave.
> Verified 2026-11-28: code paths read + local cache inspected read-only
> (no network). Builds on `be-d2-stt-proposal.md` / `be-d2-stt-facts.md`.

## 1. Actual model loader paths (verified in code)

| Path | What it does | Env var | Consumer? |
|---|---|---|---|
| `media_intel/__init__.py:691-706` `speech_native_status()` | probes native venv python → `import sherpa_onnx`; fail → `BLOCKED/MODEL_MISSING`, ok → `READY` | none (fixed candidates `MIRO_REA_VIDEO_PYTHON` / `C:\Miro\repos\rea-video\.venv`) | VERIFIED — gate already wired (benchmark `test_media_intel_c6.py:46` asserts `BLOCKED`) |
| `studio/pipeline.py:237-299` `transcribe` / `_whisper_segments` | `from faster_whisper import WhisperModel("small", device="cpu", compute_type="int8")`, default HF cache, VAD fallback when import/model fails | **none** — no `MIRO_*` config for model name/dir | VERIFIED — proposal env `MIRO_STT_MODEL_DIR` has **zero consumers** in `apps/backend/src` (matches `be-d2-stt-facts.md:25`); do NOT invent it without a consumer |
| `media_intel/__init__.py:1316-1339` `check_stems_model()` | UVR stems `.onnx` lookup | `REA_VIDEO_MODELS` (+ `~/.cache/rea-video/models` fallback) | VERIFIED — only model-dir env with a real consumer; stems-only, not STT |

Live status today (local probes, no egress): `speech_native_status()` →
`BLOCKED/MODEL_MISSING` (`sherpa_onnx` not importable in system python NOR
native venv probe); `check_stems_model()` → available (UVR onnx cached,
stems-only); `faster_whisper 1.2.1` importable in system python.

## 2. Exact model selection package (per-option table)

Every cell marked STATED (from proposal/code/cache) vs UNKNOWN (unverified —
no egress to confirm). Nothing was downloaded; checksums below are
local-cache observations, NOT upstream release pins.

### Option A — sherpa-onnx zipformer-vi (proposal default)

| Field | Value | Status |
|---|---|---|
| Version | `sherpa-onnx-streaming-zipformer-vi-2023-...` (trailing `...` verbatim) | STATED-IN-PROPOSAL, exact version UNKNOWN |
| Source URL | kaldifi/sherpa-onnx releases or HF mirror (category only) | UNKNOWN (no exact URL) |
| License (runtime) | Apache-2.0 | STATED-IN-PROPOSAL (conditional) |
| License (model) | per-model, commercial OK iff not CC-BY-NC | STATED (conditional, unverified for exact model) |
| Checksum (sha256) | none on record | UNKNOWN — DO NOT FABRICATE |
| Size | ~500MB–1GB (model + tokens) | STATED (estimate) |
| Runtime/RAM | onnxruntime CPU, ~2–4GB decode, GPU optional | STATED (estimate) |
| Vietnamese | zipformer-vi streaming/non-streaming; acceptance = 1 vi fixture → transcript + confidence | STATED (claim, no live test) |
| Diarization bundled? | No — separate phase decision (§3) | STATED |
| Cache presence local | `sherpa_onnx` import fails; no zipformer files in HF/rea caches | STATED (verified absent today) |

### Option B — whisper-cpp `ggml-large-v3` (proposal alternative, offline chung)

| Field | Value | Status |
|---|---|---|
| Version / source URL / checksum / license (model) | not specified beyond name | ALL UNKNOWN |
| Size | large-v3 class ≈ 3GB (ggml) | UNKNOWN (unstated estimate — needs confirmation, not asserted) |
| Runtime | whisper-cpp local, CPU | STATED category only |
| Cache presence local | no `whisper-cpp`/ggml files found in caches inspected | STATED (verified absent today) |

### Option C — faster-whisper (already in studio path, NOT proposal-gated)

| Field | Value | Status |
|---|---|---|
| Loader | `WhisperModel("small", device="cpu", compute_type="int8")`, default HF cache, VAD fallback | STATED (code-verified `pipeline.py:254-299`) |
| Local cache TODAY | `Systran/faster-whisper-small` rev `536b0662` (model.bin 483MB, complete snapshot), `faster-whisper-medium` rev `08e178d4` (blobs EMPTY — incomplete/partial), `mobiuslabsgmbh/faster-whisper-large-v3-turbo` rev `0a363e91` (model.bin 1.6GB, complete snapshot), `nunu-willump/PhoWhisper-medium-ct2` (refs only, EMPTY — not downloaded) | STATED (read-only cache listing, sizes observed) |
| Vietnamese | PhoWhisper (vi-tuned) EMPTY; base small/medium/large-v3-turbo multilingual incl. vi, quality unverified here | STATED (presence) / UNKNOWN (quality — no test run) |
| License | small/medium/large-v3-turbo = MIT-fine-tune of OpenAI Whisper (large-v3-turbo: mobiuslabsgmbh conversion) | UNKNOWN (not verified — needs license check before prod use) |
| Checksums (upstream pins) | rev hashes observed are CACHE state, not release pins | UNKNOWN as pins — DO NOT treat as approved |
| Env config | none — hardcoded `"small"` | STATED (no `MIRO_STT_MODEL_DIR`-style knob; inventing one is out of scope) |

Related cached (NOT STT, listed for completeness — do not conflate):
`csukuangfj/speaker-embedding-models` (CampPlus 28MB, useful for phase-2
diarization R&D), `MOSS-Audio-Tokenizer` (~90MB, TTS codec), `adefossez/HTDemucs`
(84MB), `facebook/nllb-200-distilled-600M` (2.4GB ×2 snapshots), `VieNeu-TTS-v3`
cached, `rea-video/models` = bandit/face-detection/UVR onnx + 1 stale `.part`.

## 3. Diarization — research note (no implementation, per scope)

- **Phase 1** (proposal): energy-based segmentation local (VAD-style, matches
  existing `_vad_segments` in studio pipeline) — sufficient for Studio revoice
  segmentation; no new model, no token, no egress. Still needs owner go-ahead
  to wire as a supported path (currently fallback stub with `needs_review`).
- **Phase 2** (proposal): pyannote + HF token — heavy, license/token-gated;
  `speaker-embedding-models` cached locally could support future R&D but NO
  implementation or download in this wave.
- Decision asked: phase 1 local now vs wait for phase 2 (with HF token + license
  review). Recommendation: phase 1 only after STT model itself is approved;
  both stay BLOCKED today.

## 4. Exact approval asks (owner decision)

1. [ ] Approve STT model download: exact version + URL + sha256
   (Lead to fill after upstream check — current `...` placeholder NOT approvable).
2. [ ] Approve one-shot egress for that pinned URL (+sha check) → then offline.
3. [ ] License sign-off per chosen model (esp. Option C conversions + Option A
   model license) before any production use of cached weights.
4. [ ] Diarization: phase-1-local vs phase-2-pyannote (+HF token + license).
5. [ ] yt-dlp egress (H4) stays BLOCKED or approved with per-task fingerprint.
6. [ ] Confirm: do NOT create `MIRO_STT_MODEL_DIR` (or any new STT env) until a
   code consumer exists — proposal env currently consumer-less.

**Status: STT/diarization stay BLOCKED (`MODEL_MISSING` / DENIED-by-default).
No implementation, no download, no egress in BE-D1.**
