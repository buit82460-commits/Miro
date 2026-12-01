import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

# P0 (2026-12-01 storage incident): khong test nao duoc ghi vao
# C:/Miro/var. Neu CI/dev chua set env, tu dong tro sang TEMP
# rieng cho ca process test. Set truoc moi import miro.* (store
# module doc env luc import).
def _ensure_isolated_storage() -> None:
    base = Path(os.environ.get("PYTEST_MIRO_TMP", "")) if os.environ.get("PYTEST_MIRO_TMP") else None
    if base is None:
        import tempfile
        base = Path(tempfile.mkdtemp(prefix="miro-test-var-"))
    var = base / "var"
    var.mkdir(parents=True, exist_ok=True)
    os.environ.setdefault("MIRO_BE_DB_DIR", str(var))
    os.environ.setdefault("MIRO_COORD_DIR", str(var / "coord"))
    os.environ.setdefault("MIRO_STUDIO_ROOT", str(var / "studio"))
    os.environ.setdefault("MIRO_THREADS_BASE", str(var / "threads" / "batch"))
    os.environ.setdefault("MIRO_THREADS_ATTEMPTS", str(var / "threads" / "social-attempts"))
    for key in ("MIRO_BE_DB_DIR", "MIRO_COORD_DIR", "MIRO_STUDIO_ROOT", "MIRO_THREADS_BASE", "MIRO_THREADS_ATTEMPTS"):
        val = os.path.realpath(os.environ[key])
        prod = os.path.realpath(r"C:\Miro\var")
        if val == prod or val.startswith(prod + os.sep):
            raise RuntimeError(
                "TEST ISOLATION REFUSED: %s tro vao production C:/Miro/var (%s)" % (key, val))


_ensure_isolated_storage()
