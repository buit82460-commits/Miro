"""Bulk upload 50 video (Hedra-style): dang ky hang loat, xep lich tu dong.

- Nhan toi da 50 file/lan; moi file check quota goi (file_mb) tai cho.
- Che do: draft het, hoac schedule lan luot vao slot trong cua 1 schedule
  (next_free_slot doc tu channels posts nen moi bai tao xong slot do coi nhu
  da co bai — khong dang trung).
"""
from __future__ import annotations

from miro.channels.models import PostCreate
from miro.channels import service as _channels
from miro.hedra import billing, media as _media, schedules

MAX_FILES = 50


def bulk_register(filenames: list[str], size_mb: float, plan: str = "",
                  channel_ids: list[str] | None = None,
                  mode: str = "draft", schedule_id: str = "") -> dict:
    files = [f for f in (filenames or []) if str(f).strip()]
    if not files:
        raise ValueError("BULK_FILES_REQUIRED")
    if len(files) > MAX_FILES:
        raise ValueError("BULK_TOO_MANY: toi da 50 file/lan")
    q = billing.quota_for(plan or "")
    if (size_mb or 0) > q["file_mb"]:
        raise ValueError("BULK_FILE_TOO_LARGE: vuot %s MB cua goi %s" % (q["file_mb"], q["plan_id"]))
    cids = [c for c in (channel_ids or []) if str(c).strip()]
    if not cids:
        raise ValueError("BULK_CHANNEL_REQUIRED")
    created = []
    skipped = []
    for fn in files:
        try:
            reg = _media.register_upload(fn, size_mb or 0, q["plan_id"], "bulk")
            if not reg.get("ok"):
                skipped.append({"file": fn, "reason": reg.get("error", "")})
                continue
            at = 0.0
            if mode == "schedule" and schedule_id.strip():
                try:
                    at = float(schedules.next_free_slot(schedule_id.strip())["scheduled_at"])
                except Exception:
                    at = 0.0
            post = _channels.create_post(PostCreate(
                text=fn.rsplit(".", 1)[0].replace("_", " ").replace("-", " ") or fn,
                channel_ids=cids, media_sha=reg["media_sha"],
                scheduled_at=at,
                idempotency_key="bulk:%s:%s" % (reg["media_sha"], ",".join(sorted(cids)))))
            created.append({"file": fn, "post_id": post.id,
                            "media_sha": reg["media_sha"], "scheduled_at": at})
        except Exception as exc:  # noqa: BLE001 - bulk tiep tuc file con lai
            skipped.append({"file": fn, "reason": str(exc)[:300]})
    return {"plan": q["plan_id"], "total": len(files), "created": created,
            "skipped": skipped, "mode": mode}
