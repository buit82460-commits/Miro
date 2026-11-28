"""Library router — READ-ONLY HTTP exposure of the existing LibraryService.

Scope (BE-B Item 1): additive exposure only, no new engine.
- GET /library/assets (list, limit)
- GET /library/assets/{id} (detail + metadata, sanitized)
- GET /library/assets/{id}/trace (asset <-> render <-> post refs)
- GET /library/collections, GET /library/collections/{id}
- GET /library/trace/render/{render_id}, GET /library/trace/post/{publication_id}

404s raise HTTPException(detail=...) — main.py's unified handler adds the
{ok:false, error:{code,message}} envelope additively.

Deliberately NOT activated (no mutations):
- import_asset / tag / untag / create_collection / add_to_collection /
  archive / delete / relink / link_usage / link_publication — no authZ or
  write-guard exists anywhere in the current stack for library writes, so
  exposing them would create an unauthenticated write path. Documented in
  contracts/library.json (x-mutations-disabled).

Path hygiene: asset metadata never exposes raw absolute source paths —
only the basename is returned (name field already carries it).
"""

from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, HTTPException, Request, status

router = APIRouter(prefix="/library", tags=["library"])


def _service(request: Request):
    """LibraryService injected by main._init_threads_state (state slot 0)."""
    svcs = getattr(request.app.state, "threads_services", None)
    if not svcs:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                            detail="library service not initialized")
    return svcs[0]


def _public_asset(asset: dict) -> dict:
    """Metadata view: basename only, never raw absolute source paths."""
    out = dict(asset)
    try:
        out["file_name"] = Path(str(asset.get("path") or asset.get("name") or "")).name
    except Exception:
        out["file_name"] = str(asset.get("name") or "")
    out.pop("path", None)
    return out


@router.get("/assets")
def list_assets(request: Request, limit: int = 50) -> dict:
    try:
        n = max(1, min(int(limit), 200))
    except (TypeError, ValueError):
        n = 50
    svc = _service(request)
    items = svc.store.list_assets(include_archived=False)[:n]
    return {"assets": [_public_asset(a) for a in items], "count": len(items)}


@router.get("/assets/{asset_id}")
def get_asset(asset_id: str, request: Request) -> dict:
    svc = _service(request)
    asset = svc.store.get_by_id(asset_id)
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                            detail=f"asset not found: {asset_id}")
    return _public_asset(asset)


@router.get("/assets/{asset_id}/trace")
def trace_asset(asset_id: str, request: Request) -> dict:
    svc = _service(request)
    try:
        out = svc.trace_asset(asset_id)
    except KeyError:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                            detail=f"asset not found: {asset_id}")
    return out


@router.get("/collections")
def list_collections(request: Request) -> dict:
    svc = _service(request)
    store = svc.store
    db = store._db
    rows = db.execute("SELECT id FROM collections ORDER BY id").fetchall()
    cols = [store.get_collection(r["id"]) for r in rows]
    return {"collections": [c for c in cols if c], "count": len(rows)}


@router.get("/collections/{collection_id}")
def get_collection(collection_id: str, request: Request) -> dict:
    svc = _service(request)
    col = svc.store.get_collection(collection_id)
    if col is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                            detail=f"collection not found: {collection_id}")
    return col


@router.get("/trace/render/{render_id}")
def trace_render(render_id: str, request: Request) -> dict:
    return _service(request).trace_render(render_id)


@router.get("/trace/post/{publication_id}")
def trace_post(publication_id: str, request: Request) -> dict:
    return _service(request).trace_post(publication_id)
