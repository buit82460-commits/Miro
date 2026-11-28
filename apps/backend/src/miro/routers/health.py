"""Health + readiness endpoints (BE-A-003 standalone readiness).

- GET /health  — liveness ngoai (da co tu Wave 00, giu nguyen).
- GET /livez   — event-loop responsive, khong cham DB/disk.
- GET /readyz  — traffic readiness: tasks_db + threads dirs (fatal);
  optional deps + bridge wiring + media sweep (informational, KHONG fatal).

Mo rong additive: khong doi /health, khong them auth, khong mo WRITE.
"""
from __future__ import annotations

import shutil
from pathlib import Path

from fastapi import APIRouter, Request

router = APIRouter()


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/livez")
def livez() -> dict[str, str]:
    return {"status": "alive"}


def _optional_deps() -> dict[str, str | None]:
    """ffmpeg/ffprobe/yt-dlp: co/khong chi de bao cao trung thuc, KHONG fatal."""
    return {name: shutil.which(name) for name in ("ffmpeg", "ffprobe", "yt-dlp")}


@router.get("/readyz")
def readyz(request: Request) -> dict:
    checks: dict[str, dict] = {}

    svc = getattr(request.app.state, "task_service", None)
    try:
        store = getattr(svc, "store", None)
        probe = store.get_by_id("__readyz_probe__") if store is not None else "missing"
        db_ok = store is not None and probe is None
        db_detail = "tasks.db readable" if db_ok else "task_service/store missing"
    except Exception as exc:  # noqa: BLE001 — readiness phai bao cao, khong raise
        db_ok, db_detail = False, f"{type(exc).__name__}: {exc}"[:200]
    checks["tasks_db"] = {"ok": db_ok, "fatal": True, "detail": db_detail}

    for attr in ("threads_base", "threads_attempts"):
        raw = str(getattr(request.app.state, attr, "") or "")
        good = bool(raw) and Path(raw).is_dir()
        checks[attr] = {"ok": good, "fatal": True, "detail": raw}
        if attr == "threads_base":
            base_ok = good
        else:
            attempts_ok = good

    deps = _optional_deps()
    checks["optional_deps"] = {
        "ok": all(deps.values()),
        "fatal": False,
        "detail": {k: (v or "MISSING") for k, v in deps.items()},
    }

    wiring = getattr(request.app.state, "bridge_wiring", None) or {}
    checks["bridge_wiring"] = {
        "ok": bool(wiring.get("ok")),
        "fatal": False,
        "detail": wiring.get("reason") or ("ok" if wiring.get("ok") else "INCOMPLETE (fail-closed)"),
    }

    sweep = getattr(request.app.state, "media_sweep", None)
    if isinstance(sweep, dict):
        sweep_detail = (f"swept={len(sweep.get('swept') or [])} "
                        f"kept={len(sweep.get('kept') or [])}")
    else:
        sweep_detail = "not-run (lifespan chua chay hoac sweep skipped)"
    checks["media_sweep"] = {"ok": sweep is not None, "fatal": False, "detail": sweep_detail}

    # BE-B-004 additive (informational, KHONG fatal): migration readiness.
    try:
        from miro.storage.registry import migration_status as _mig_status
        mig = _mig_status()
        checks["migration"] = {
            "ok": not mig.get("migration_required"),
            "fatal": False,
            "detail": mig,
        }
    except Exception as exc:  # noqa: BLE001
        checks["migration"] = {"ok": True, "fatal": False,
                               "detail": f"status unavailable: {type(exc).__name__}"}

    ready = bool(db_ok and base_ok and attempts_ok)
    return {"status": "ready" if ready else "not-ready", "checks": checks}
