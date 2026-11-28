"""Publisher router — idempotent publish per contracts/publisher.json.

Khoa luy dang = cap (publication_id, attempt_id), store SQLite persistent
(storage/registry.PublicationStore). Retry cung cap -> replay, khong dang trung.
"""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from miro.storage.registry import PublicationStore, canonical_pub_path, migration_status

router = APIRouter(prefix="/publications", tags=["publisher"])


class PublishRequest(BaseModel):
    publication_id: str = Field(min_length=1)
    attempt_id: str = Field(min_length=1)
    render_id: str = Field(min_length=1)
    channel: str = Field(min_length=1)


class PublishResponse(BaseModel):
    publication_id: str
    attempt_id: str
    status: str
    replayed: bool = False
    # BE-E/01B C2 additive: remote_id khoi tao None (chua co content that de
    # reconcile). FE moi doc remote_id; FE cu ignore field thua.
    remote_id: str | None = None


_store: PublicationStore | None = None


def _get_store() -> PublicationStore:
    """Fallback lazy-init canonical cho test cũ (inject qua main thay thế)."""
    global _store
    if _store is None:
        _store = PublicationStore(canonical_pub_path())
    return _store


def set_store(store: PublicationStore) -> None:
    """Inject từ main._init_threads_state (1 nơi init)."""
    global _store
    _store = store


@router.post("", status_code=status.HTTP_201_CREATED, response_model=PublishResponse)
def publish(body: PublishRequest) -> PublishResponse:
    res, _ = _get_store().publish(body.publication_id, body.attempt_id,
                            body.render_id, body.channel)
    return PublishResponse(**res)


@router.get("/{publication_id}", response_model=list[PublishResponse])
def get_publication(publication_id: str) -> list[PublishResponse]:
    items = _get_store().list_by_publication(publication_id)
    if not items:
        # BE-B-004: giong renders — 409 MIGRATION_REQUIRED thay vi 404 lam.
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
    return [PublishResponse(**i) for i in items]
