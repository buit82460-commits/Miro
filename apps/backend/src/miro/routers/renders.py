"""Render router — idempotent create per contracts/render.json.

Store SQLite persistent (storage/registry.RenderStore): restart BE khong
mat du lieu. Cung request_id + cung noi dung -> replay; cung request_id +
khac noi dung -> 409.
"""

from fastapi import APIRouter, HTTPException, status

from miro.models import ConflictDetail, RenderRequest, RenderResponse
from miro.storage.registry import RenderStore, canonical_render_path, migration_status

router = APIRouter(prefix="/renders", tags=["renders"])

_store: RenderStore | None = None


def _get_store() -> RenderStore:
    """Fallback lazy-init canonical cho test cũ (inject qua main thay thế)."""
    global _store
    if _store is None:
        _store = RenderStore(canonical_render_path())
    return _store


def set_store(store: RenderStore) -> None:
    """Inject từ main._init_threads_state (1 nơi init)."""
    global _store
    _store = store


@router.post("", status_code=status.HTTP_201_CREATED, response_model=RenderResponse)
def create_render(body: RenderRequest) -> RenderResponse:
    try:
        res, _ = _get_store().create(body.request_id, body.project_id,
                               body.expected_revision, body.content_hash,
                               dict(body.spec or {}))
    except KeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=ConflictDetail(
                detail="request_id already used with different content",
                existing_render_id=str(exc.args[0]),
            ).model_dump(),
        )
    return RenderResponse(**res)


@router.get("/{render_id}", response_model=RenderResponse)
def get_render(render_id: str) -> RenderResponse:
    found = _get_store().get(render_id)
    if found is None:
        # BE-B-004: canonical rong + legacy co record + chua migrate ->
        # 409 MIGRATION_REQUIRED (explicit), khong 404 gay hieu lam.
        try:
            st = migration_status()
        except Exception:
            st = {}
        if st.get("migration_required"):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "MIGRATION_REQUIRED",
                        "message": "canonical store empty, legacy records pending migration",
                        "legacy": st.get("legacy"), "canonical": st.get("canonical")},
            )
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not found")
    return RenderResponse(**found)
