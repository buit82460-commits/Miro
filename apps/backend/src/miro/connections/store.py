"""Connection store: account/profile/thiet bi/trang thai ket noi (in-memory).

Quy uoc (port dubtool core/browser_runtime.py + JARVIS approval receipts):
- Moi account gan dung 1 platform + 1 profile binding (thiet bi/Chrome profile).
- Credential CHI luu tham chieu (vault:/ref:/env:/keychain:/oauth:/secret:),
  khong bao gio plaintext.
- Moi platform co dung 1 account mac dinh (is_default).
"""

from __future__ import annotations

import copy
import json
import logging
import os
import tempfile
import time
from pathlib import Path

_ACCOUNTS: dict[str, dict] = {}

_log = logging.getLogger("miro.connections.store")


def _state_path() -> Path:
    root = Path(os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    root.mkdir(parents=True, exist_ok=True)
    return root / "connections-accounts.json"


def _atomic_write_json(path: Path, payload: dict) -> None:
    """BE-B-002: tmp unique + fsync + os.replace (khong cua xe file khi crash).

    Ghi vao tmp file rieng trong cung dir (de replace nguyen tu),
    flush + fsync truoc khi replace, cleanup tmp khi loi.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=path.name + ".", suffix=".tmp",
                               dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp, path)
    except BaseException:
        try:
            Path(tmp).unlink(missing_ok=True)
        except OSError:
            pass
        raise


_PERSIST_FAILURES: int = 0


def _note_persist_failure(where: str, exc: BaseException) -> None:
    """BE-B-001 GREEN: log warning + dem metric thay vi pass am tham."""
    global _PERSIST_FAILURES
    _PERSIST_FAILURES += 1
    _log.warning("persist failed (%s): %s (failures=%d)", where, exc, _PERSIST_FAILURES)


def persist_failures() -> int:
    return _PERSIST_FAILURES


def _persist() -> bool:
    """BE-B-002: atomic write + verify; True = da persist, False = that bai
    (da log + dem metric; giu backward-compat no-raise cho caller cu).

    MC-05: bat them TypeError/ValueError (json serialize) thanh metric +
    warning, khong raise. Caller KHONG co success signal ngoai return False
    -> phai poll persist_failures() de phat hien mat persist.
    """
    try:
        _atomic_write_json(_state_path(), _ACCOUNTS)
    except (OSError, ValueError, TypeError) as exc:
        _note_persist_failure("connections", exc)
        return False
    if not _verify():
        _note_persist_failure("connections", OSError("verify-after-write failed"))
        return False
    return True


def _verify() -> bool:
    """Doc lai file vua ghi, doi chieu so key (false-success elimination)."""
    try:
        raw = json.loads(_state_path().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return False
    return isinstance(raw, dict) and len(raw) == len(_ACCOUNTS)


def _load() -> bool:
    """Nap tu file persist. Tra True neu doc duoc (du file rong)."""
    global _ACCOUNTS
    try:
        raw = json.loads(_state_path().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return False
    if isinstance(raw, dict):
        _ACCOUNTS = {k: copy.deepcopy(v) for k, v in raw.items()}
    return True


_load()


def reset(*, clear_file: bool = True) -> None:
    """MC-05: reset zero ca metric persist-failures (khong chi xoa data)."""
    global _PERSIST_FAILURES
    _ACCOUNTS.clear()
    _PERSIST_FAILURES = 0
    if clear_file:
        _persist()


def snapshot() -> dict:
    return copy.deepcopy(_ACCOUNTS)


def now() -> float:
    return time.time()


def put(account: dict) -> dict:
    _ACCOUNTS[account["id"]] = copy.deepcopy(account)
    _persist()
    return copy.deepcopy(account)


def get(account_id: str) -> dict | None:
    item = _ACCOUNTS.get(account_id)
    return copy.deepcopy(item) if item is not None else None


def list_accounts(platform: str = "", status: str = "") -> list[dict]:
    items = list(_ACCOUNTS.values())
    if platform:
        items = [a for a in items if a["platform"] == platform]
    if status:
        items = [a for a in items if a["status"] == status]
    return copy.deepcopy(sorted(items, key=lambda a: a["id"]))


def unset_default(platform: str, keep_id: str = "") -> None:
    for item in _ACCOUNTS.values():
        if item["platform"] == platform and item["id"] != keep_id and item["is_default"]:
            item["is_default"] = False
    _persist()


def reload() -> None:
    """Nap lai tu file persist (mo phong restart process).

    BE-B-002: file hong/thieu -> giu in-memory thay vi mat trang thai.
    """
    backup = copy.deepcopy(_ACCOUNTS)
    _ACCOUNTS.clear()
    if not _load():
        _ACCOUNTS.update(backup)
