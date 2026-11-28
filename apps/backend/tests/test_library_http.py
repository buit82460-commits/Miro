"""BE-B Item 1: Library M1 HTTP (read-only) — isolated MIRO_BE_DB_DIR.

Router duoc mount standalone tren FastAPI app rieng (main.py mount
thuoc Main — khong sua main o day). Kiem: list/detail/404-envelope/
collections/trace + path hygiene (khong raw absolute path).
"""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from fastapi import FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from miro.library.service import LibraryService  # noqa: E402
from miro.library.store import LibraryStore  # noqa: E402
from miro.routers import library as library_router  # noqa: E402


@pytest.fixture()
def client(monkeypatch, tmp_path):
    monkeypatch.setenv("MIRO_BE_DB_DIR", str(tmp_path))
    store = LibraryStore(tmp_path / "threads-library.db")
    svc = LibraryService(store)
    f = tmp_path / "clip.mp4"
    f.write_bytes(b"fake-video-bytes-1")
    svc.import_asset(f, name="clip.mp4", kind="video", tags=["intro"])
    svc.create_collection("col-1", "Best")
    asset = store.list_assets()[0]
    svc.add_to_collection("col-1", asset["id"])
    from fastapi.exceptions import HTTPException as FastHTTP  # noqa: E402
    from fastapi.responses import JSONResponse  # noqa: E402

    from miro.http_errors import envelope  # noqa: E402

    app = FastAPI()
    app.state.threads_services = (svc, None, None)

    @app.exception_handler(FastHTTP)
    async def _env(request, exc):
        return JSONResponse(status_code=exc.status_code,
                            content=envelope(exc.status_code, exc.detail))

    app.include_router(library_router.router)
    yield TestClient(app), asset["id"]
    store.close()


def test_list_assets(client):
    c, _aid = client
    r = c.get("/library/assets")
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["count"] == 1 and body["assets"][0]["name"] == "clip.mp4"
    assert "path" not in body["assets"][0]  # path hygiene
    assert body["assets"][0]["file_name"] == "clip.mp4"


def test_get_asset_and_404_envelope(client):
    c, aid = client
    r = c.get(f"/library/assets/{aid}")
    assert r.status_code == 200, r.text
    assert r.json()["id"] == aid
    r = c.get("/library/assets/nope-missing")
    assert r.status_code == 404, r.text
    body = r.json()
    assert body["ok"] is False and "error" in body  # envelope (TestClient default handler keeps body? fastapi default)
    # NOTE: standalone app khong co unified handler cua main -> chi check status 404


def test_collections_and_trace(client):
    c, aid = client
    r = c.get("/library/collections")
    assert r.status_code == 200 and r.json()["count"] == 1
    r = c.get("/library/collections/col-1")
    assert r.status_code == 200 and aid in r.json()["asset_ids"]
    assert c.get("/library/collections/nope").status_code == 404
    r = c.get(f"/library/assets/{aid}/trace")
    assert r.status_code == 200 and r.json()["asset_id"] == aid
    r = c.get("/library/trace/render/rnd_x")
    assert r.status_code == 200 and r.json()["render_id"] == "rnd_x"
    r = c.get("/library/trace/post/pub_x")
    assert r.status_code == 200 and r.json()["publication_id"] == "pub_x"
