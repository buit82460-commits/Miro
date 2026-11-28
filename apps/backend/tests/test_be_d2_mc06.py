"""MC-06: studio render ignored-fields + pipeline unblock verification tests.

Offline, no ffmpeg: pipeline.run is stubbed; asserts the documented
limitation contract (warning field) and unblock idempotency.
"""
import pytest

from miro.studio.handlers import StudioHandlers
from miro.studio.store import IdempotentStore


@pytest.fixture()
def handlers(tmp_path):
    return StudioHandlers(root=tmp_path / "studio", store=IdempotentStore())


def _stub_pipeline(h: StudioHandlers, vid: str = "vid-mc06"):
    h._source_of = lambda _v: "fake-source.mp4"  # noqa: E731
    h.pipeline.load_project = lambda _v: {"src_lang": "auto", "tgt_lang": "vi"}  # noqa: E731
    h.pipeline.run = lambda *a, **k: {  # noqa: E731
        "video_id": vid, "output": "fake-out.mp4", "steps_run": ["tts", "sync", "mix", "render"],
    }
    return vid


def test_mc06_render_without_flags_has_no_warning(handlers):
    vid = _stub_pipeline(handlers)
    out = handlers.tts_mix_render(vid, request_id="mc06-plain")
    assert out["output"] == "fake-out.mp4"
    assert "warning" not in out


def test_mc06_render_burn_overlays_ignored_with_warning(handlers):
    vid = _stub_pipeline(handlers)
    out = handlers.tts_mix_render(
        vid, request_id="mc06-burn", burn_subtitles=True, overlays=[{"type": "box"}])
    assert out["output"] == "fake-out.mp4"
    assert "warning" in out and "/render/final" in out["warning"]


def test_mc06_unblock_repeat_and_wrong_video(handlers):
    vid = _stub_pipeline(handlers)
    handlers.store.mark_contaminated(vid)
    first = handlers.clear_pipeline_block(vid)
    assert first["contaminated"] is False
    second = handlers.clear_pipeline_block(vid)
    assert second["contaminated"] is False
    other = handlers.clear_pipeline_block("never-contaminated-video")
    assert other["video_id"] == "never-contaminated-video"
    assert other["contaminated"] is False
