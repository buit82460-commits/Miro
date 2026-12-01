# BE-TEST-D — REA-Video & Media Intelligence (isolated 8771)

- Date (UTC): 2026-11-29
- Target: `http://127.0.0.1:8771` only. Port 8770 never touched.
- Scope: read-only probes, no code changes, no egress, no model downloads.
- Verdicts are honest: DEPENDENCY BLOCKED / POLICY BLOCKED where observed.

## 1. STT readiness — DEPENDENCY BLOCKED (MODEL_MISSING)

- No HTTP endpoint on 8771 exposes `_stt_config`/STT status.
  Searched `routers/studio.py` (34 routes: resolve/platform/download/translate/
  subtitles/render/revoice/plan/editor/cancel/submit/handoff/project/media/
  timeline/captions/audiofx/preview/pipeline/canvas/export/beat/separate/track)
  — none is a status/STT-config endpoint. No `/studio/status`, no media-status route.
- Ground truth from adapter directly (read-only, same machine, no download):
  `miro.media_intel.speech_native_status()` →
  ```json
  {"status": "BLOCKED",
   "reason": "MODEL_MISSING: thieu sherpa-onnx/SenseVoice (~500MB+, can approval truoc khi tai)",
   "note": "adapter + dry-run san sang, chua chay that STT/diarization"}
  ```
  (run: `PYTHONPATH=apps/backend/src python -c "from miro.media_intel import speech_native_status; ..."`)
- Verdict: **DEPENDENCY BLOCKED (MODEL_MISSING)** — adapter + dry-run ready,
  real STT/diarization cannot run until sherpa-onnx/SenseVoice model is approved + provisioned.
  No model was downloaded during this test.

## 2. Media provider (metadata-only path) — honest metadata_only / POLICY BLOCKED

- `POST /research/video` with `{"url":"C:/Miro/var/studio-fixture.mp4","include_frames":false}` →
  ```json
  {"kind":"video","evidence":"metadata_only","items":[
    {"url":"C:/Miro/var/studio-fixture.mp4","metadata":{},
     "frames_analyzed":false,
     "error":"REFUSED_SCHEME: chi cho phep https, got 'c'."}]}
  ```
- `POST /research/video` with `{"url":"not-a-url","include_frames":false}` →
  `error":"REFUSED_SCHEME: chi cho phep https, got ''."`, `evidence":"metadata_only"`.
- Local file path is NOT accepted as a research URL (fail-closed on scheme).
  Honest `metadata_only` + `frames_analyzed:false` + explicit error — no fake result.
- Correction: `REFUSED_*` guards ARE in repo source — candidate 87b9bc9
  `apps/backend/src/miro/research/acquisition.py` lines 88 (`REFUSED_SCHEME`)
  and 97 (`REFUSED_DOMAIN`), consumed in `media_provider.py` lines 54-55
  and 80-81. The earlier "not in src" note came from grepping the wrong
  checkout (local tree has no `acquisition.py`); withdrawn.
- Verdict: **POLICY BLOCKED (by design)** for local-path input; provider stays honest.

## 3. Existing fixture baseline — PASS (local ffprobe, no BE call)

- `C:\Miro\var\studio-fixture.mp4` — EXISTS.
- Local ffprobe (binary from `/readyz` optional_deps:
  `.../Codex/tools/ffmpeg/ffmpeg-9.0.2-essentials_build/bin/ffprobe.EXE`):
  ```
  codec_name=h264, width=320, height=240, r_frame_rate=10/1
  codec_name=aac, r_frame_rate=0/0
  duration=4.000000, size=55885
  ```
- Baseline: 4.0 s, 320×240 H264 @10fps + AAC, 55 885 bytes.
- Verdict: **PASS** — fixture present and probed locally; usable as reference
  for future native-analysis tests (needs approval-gated run, not done here).

## 4. Acquisition policy (allowlist/SSRF) — PASS (fail-closed, no egress)

- `POST /research/video` with `{"url":"http://127.0.0.1:9/nope","include_frames":false}` →
  `error":"REFUSED_SCHEME: chi cho phep https, got 'http'."` — non-https refused.
- `POST /research/video` with `{"url":"https://127.0.0.1:9/nope","include_frames":false}` →
  ```json
  {"items":[{"metadata":{},"frames_analyzed":false,
    "error":"REFUSED_DOMAIN: host '127.0.0.1' ngoai allowlist."}],
   "evidence":"metadata_only"}
  ```
  — loopback host refused by domain allowlist. No connection attempted
  (refusal happens before any fetch; error is synchronous policy rejection).
- No real egress performed in any probe: all URLs were invalid/local/loopback.
- Verdict: **PASS (fail-closed)** — scheme guard (https-only) + domain allowlist
  both enforce; error shape is explicit (`REFUSED_SCHEME` / `REFUSED_DOMAIN`).

## Summary

| # | Check | Verdict |
|---|-------|---------|
| 1 | STT readiness | DEPENDENCY BLOCKED (MODEL_MISSING) |
| 2 | Media provider metadata-only | POLICY BLOCKED by design, honest `metadata_only` |
| 3 | Fixture baseline | PASS — 4 s 320×240 H264+AAC, 55 885 B |
| 4 | Allowlist/SSRF | PASS — fail-closed, no egress |

- Nothing faked; every verdict above carries its actual response.
- Resolved: `REFUSED_*` guards confirmed present in candidate 87b9bc9 source
  (`acquisition.py:88,97`; consumed `media_provider.py:54-55,80-81`).
  Earlier flag withdrawn — no uncommitted overlay.
