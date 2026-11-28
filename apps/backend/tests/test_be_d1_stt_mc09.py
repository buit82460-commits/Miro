# -*- coding: utf-8 -*-
"""BE-D1 MC-09: STT model env override + transcript schema pin (offline).

- MIRO_STT_MODEL (+device/compute) co consumer that: truyen vao WhisperModel
  ctor; default giu "small"/cpu/int8 (khong doi hanh vi khi khong set env).
- stt_status() + stt_info.json pin schema: status/backend/model/device/
  compute_type/detected_language/language_probability/reason/error/partial.
- faster-whisper that nhung model trong env chua co trong cache -> thu
  constructor that -> BLOCKED im lang, fallback VAD co flag ro rang.

Toan bo test stub WhisperModel qua monkeypatch (khong tai model, khong egress).

Chay: python -m pytest tests/test_be_d1_stt_mc09.py -q
"""
import json
import sys
import wave
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from miro.studio import pipeline as PL


@pytest.fixture()
def engine():
    return PL.LocalEngine()


def _wav(path: Path, seconds: float = 0.6) -> str:
    path.parent.mkdir(parents=True, exist_ok=True)
    import array
    rate, n = 16000, int(16000 * seconds)
    with wave.open(str(path), "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(rate)
        wav.writeframes(array.array("h", [1200] * n).tobytes())
    return str(path)


# ---- env override co consumer that ----

def test_stt_config_defaults_when_env_unset(engine, monkeypatch):
    for key in ("MIRO_STT_MODEL", "MIRO_STT_DEVICE", "MIRO_STT_COMPUTE"):
        monkeypatch.delenv(key, raising=False)
    cfg = engine._stt_config()
    assert cfg == {"model": "small", "device": "cpu",
                   "compute_type": "int8"}


def test_stt_config_reads_env(engine, monkeypatch):
    monkeypatch.setenv("MIRO_STT_MODEL", "medium")
    monkeypatch.setenv("MIRO_STT_DEVICE", "cuda")
    monkeypatch.setenv("MIRO_STT_COMPUTE", "float16")
    cfg = engine._stt_config()
    assert cfg == {"model": "medium", "device": "cuda",
                   "compute_type": "float16"}


def test_whisper_ctor_receives_env_model(engine, monkeypatch, tmp_path):
    """Consumer that: model env phai toi WhisperModel ctor."""
    monkeypatch.setenv("MIRO_STT_MODEL", "medium")
    seen = {}

    class FakeModel:
        def __init__(self, name, device=None, compute_type=None):
            seen.update(model=name, device=device, compute=compute_type)

        def transcribe(self, *a, **k):
            raise RuntimeError("no audio backend offline")

    out = engine._whisper_segments(FakeModel, _wav(tmp_path / "s.wav"),
                                   "auto")
    assert seen == {"model": "medium", "device": "cpu", "compute": "int8"}
    assert out and out[0]["flags"] and "vad" in out[0]["flags"]


# ---- transcript schema pin ----

def test_stt_status_blocked_schema_when_no_faster_whisper(engine,
                                                          monkeypatch):
    """Stub import that bai -> BLOCKED voi schema day du (khong im lang)."""
    import builtins
    real_import = builtins.__import__

    def fake_import(name, *a, **k):
        if name == "faster_whisper":
            raise ImportError("No module named 'faster_whisper' (stub)")
        return real_import(name, *a, **k)

    monkeypatch.setattr(builtins, "__import__", fake_import)
    status = engine.stt_status()
    assert status["status"] == "BLOCKED"
    assert status["error"] == "MODEL_MISSING"
    assert status["reason"].startswith("MODEL_MISSING")
    for key in PL.TRANSCRIPT_INFO_FIELDS:
        assert key in status, key
    assert status["partial"] is True


def test_stt_status_ready_schema_when_import_ok(engine):
    pytest.importorskip("faster_whisper")
    status = engine.stt_status()
    assert status["status"] == "READY"
    for key in PL.TRANSCRIPT_INFO_FIELDS:
        assert key in status, key
    assert status["error"] is None and status["partial"] is False


def test_whisper_empty_keeps_segment_schema(engine, monkeypatch, tmp_path):
    """Whisper tra rong -> fallback VAD + flag whisper_empty, segment pin."""

    class EmptyModel:
        def __init__(self, *a, **k):
            pass

        def transcribe(self, *a, **k):
            class Info:
                language = "vi"
                language_probability = 0.9
            return iter([]), Info()

    out = engine._whisper_segments(EmptyModel, _wav(tmp_path / "s.wav"),
                                   "auto")
    assert out, "VAD fallback phai tra segments, khong tra rong"
    for seg in out:
        for field in PL.TRANSCRIPT_SEGMENT_FIELDS:
            assert field in seg, field
        assert "whisper_empty" in seg["flags"]


def test_vad_stt_info_schema_pinned(engine, tmp_path):
    """stt_info.json cua VAD fallback co du schema + partial=True."""
    out = engine._vad_segments(_wav(tmp_path / "w" / "s.wav"))
    assert out and out[0]["src_text"] == ""
    assert set(out[0]["flags"]) >= {"vad", "needs_review"}
    info = json.loads((tmp_path / "w" / "stt_info.json")
                      .read_text(encoding="utf-8"))
    for key in PL.TRANSCRIPT_INFO_FIELDS:
        assert key in info, key
    assert info["status"] == "PARTIAL" and info["partial"] is True
    assert info["backend"] == "vad"
