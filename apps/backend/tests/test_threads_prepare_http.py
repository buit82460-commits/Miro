"""D-02 (BE-TEST-F): POST /threads/prepare classification probe.

Claim under test: `POST /threads/prepare` (valid body) -> HTTP 500.

Reproduction result (isolated runtime, port 8775, TEMP var dir):
- CORRECT contract body (real asset file on disk + project_id, request_id,
  expected_revision, content_hash, spec) -> HTTP 200.
- Contract-shape body with NONEXISTENT asset_path -> HTTP 500, raised as
  unhandled FileNotFoundError from LibraryService.import_asset
  (service.py:61, via flow.prepare_publish flow.py:125; the router only maps
  ApprovalError/ValueError -> 409). That input violates the endpoint
  precondition (real asset file on disk), so the 500 is INVALID TEST INPUT,
  not a defect. A dedicated 4xx mapping for missing files would be a
  separate improvement, explicitly out of D-02 scope.

Classification: (a) invalid test input.

Run: python -m pytest tests/test_threads_prepare_http.py -q
Isolation: tmp_path-backed services only; MIRO_BE_DB_DIR pointed at tmp.
"""
import sys
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from miro.library.service import LibraryService  # noqa: E402
from miro.library.store import LibraryStore  # noqa: E402
from miro.routers import threads as threads_router  # noqa: E402
from miro.storage.registry import PublicationStore, RenderStore  # noqa: E402


@pytest.fixture()
def client(monkeypatch, tmp_path):
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(tmp_path / "var"))
    monkeypatch.setenv("MIRO_THREADS_BASE", str(tmp_path / "base"))
    monkeypatch.setenv("MIRO_THREADS_ATTEMPTS", str(tmp_path / "attempts"))
    library = LibraryService(LibraryStore(tmp_path / "threads-library.db"))
    renders = RenderStore(tmp_path / "threads-renders.db")
    pubs = PublicationStore(tmp_path / "threads-publications.db")
    asset_file = tmp_path / "clip.mp4"
    asset_file.write_bytes(b"d02-valid-asset-bytes" * 8)

    import miro.main as _main

    saved = getattr(_main.app.state, "threads_services", None)
    _main.app.state.threads_services = (library, renders, pubs)
    app = FastAPI()
    app.include_router(threads_router.router)
    try:
        yield TestClient(app, raise_server_exceptions=False), asset_file
    finally:
        _main.app.state.threads_services = saved
        library.store.close()
        renders.close()
        pubs.close()


def _body(asset_path: str, request_id: str = "d02-req-valid-1") -> dict:
    return {
        "asset_path": asset_path,
        "project_id": "d02-proj",
        "request_id": request_id,
        "expected_revision": 0,
        "content_hash": "d02hash1",
        "spec": {},
        "tags": [],
    }


def test_prepare_valid_body_returns_200(client):
    c, asset_file = client
    r = c.post("/threads/prepare", json=_body(str(asset_file)))
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["asset"]["id"].startswith("asset-")
    assert body["asset"]["duplicate"] is False
    assert body["render"]["render_id"] == "rnd_d02-req-valid-1"
    assert body["render"]["status"] == "queued"
    assert body["replayed"] is False


def test_prepare_same_request_id_replays_idempotent(client):
    c, asset_file = client
    first = c.post("/threads/prepare", json=_body(str(asset_file)))
    assert first.status_code == 200, first.text
    second = c.post("/threads/prepare", json=_body(str(asset_file)))
    assert second.status_code == 200, second.text
    assert second.json()["replayed"] is True
    assert (second.json()["render"]["render_id"]
            == first.json()["render"]["render_id"])


def test_prepare_nonexistent_asset_path_is_invalid_input_currently_500(client):
    """Pin current behavior: nonexistent asset_path violates the real-file
    precondition, so this is invalid test input, not a defect. Today it
    surfaces as an unhandled FileNotFoundError -> HTTP 500 (router only maps
    ApprovalError/ValueError -> 409). A dedicated 4xx mapping is a separate
    improvement, out of D-02 scope."""
    c, _ = client
    missing = str(Path("C:/Users/Admin/AppData/Local/Temp")
                   / "d02probe-main" / "nope-missing.mp4")
    assert not Path(missing).is_file()
    r = c.post("/threads/prepare", json=_body(missing, "d02-req-missing-1"))
    assert r.status_code == 500, r.text
