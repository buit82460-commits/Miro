"""Slice 05 ΓÇö AI Provider config (Backend, D1/D11).

Key chi o Backend (env/secret store), khong vao FE store, khong log tho.
Fake Provider chi cho tests ΓÇö khong phai default production.

PERSIST (quyet dinh luu tru, tai sao):
- Config (provider/baseURL/model/flags) -> file JSON tai `path`
  (production: <var-slice05>/ai_provider.json). Ly do: config khong nhay cam,
  can doc de hien thi + rebuild adapter sau restart; file JSON don gian,
  khong can them dependency DB.
- Key: uu tien (1) env MIRO_AI_API_KEY (operator-managed secret, tot nhat),
  (2) OS credential store Windows (DPAPI user-scope qua ctypes stdlib ΓÇö
  khong them dependency `keyring`), (3) fallback file local ma hoa mo
  (base64 + DPAPI-that-bai) KEM `key_warning` ro rang tra ve FE/BE de user
  biet key chua duoc bao ve bang OS store.
- Ma hoa "that su" (AES) can them dependency `cryptography`; repo quy uoc
  stdlib-only (xem llm/real.py) nen DPAPI-DATA_BLOB qua ctypes la muc bao ve
  OS-level cao nhat khong them lib. Neu chay ngoai Windows hoac DPAPI loi,
  tu dong roi ve fallback + canh bao chu khong im lang mat key.
- Ghi file best-effort: loi IO khong chan update RAM (van tra ok) nhung
  duoc ghi vao `persist_warning` de FE hien thi ΓÇö khong bao gio "Connected
  gia" ve kha nang luu tru.
"""
from __future__ import annotations

import base64
import json
import os
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field


# --- Adapter presets da xac minh -------------------------------------------
# Chi liet ke adapter BE that su ho tro. Hien tai chi co RealAdapter
# (OpenAI-compatible Chat Completions). Provider khac chi duoc them vao day
# khi co adapter that + probe that, khong them ten cho dep.
PROVIDER_PRESETS: dict[str, dict[str, str]] = {
    "openai-compatible": {
        "label": "OpenAI-compatible",
        "baseURL": "https://api.openai.com/v1",
        "model": "gpt-4o-mini",
        "note": "Dung cho OpenAI va moi gateway tuong thich "
                "(/chat/completions + /models).",
    },
    "custom": {
        "label": "Custom (OpenAI-compatible API)",
        "baseURL": "",
        "model": "",
        "note": "Tu nhap Base URL cua gateway tuong thich OpenAI.",
    },
}

KNOWN_PROVIDERS = frozenset(PROVIDER_PRESETS.keys())


def validate_base_url(base_url: str) -> str:
    """Validate som Base URL. Tra ve chuoi da strip; raise ValueError neu sai."""
    u = (base_url or "").strip()
    if not u:
        return ""
    if not (u.startswith("http://") or u.startswith("https://")):
        raise ValueError("INVALID_BASE_URL: Base URL phai bat dau "
                         "http:// hoac https://")
    rest = u.split("://", 1)[1]
    if not rest.split("/")[0] or "." not in rest.split("/")[0].replace("localhost", "x.y"):
        if rest.split("/")[0] not in ("localhost", "127.0.0.1"):
            raise ValueError("INVALID_BASE_URL: thieu host hop le")
    if " " in u:
        raise ValueError("INVALID_BASE_URL: URL chua khoang trang")
    return u.rstrip("/")


# --- OS credential store (Windows DPAPI, stdlib ctypes) -----------------------
def _dpapi_protect(data: bytes) -> bytes | None:
    """Ma hoa bang DPAPI user-scope. Tra ve None khi khong dung duoc."""
    if os.name != "nt":
        return None
    try:
        import ctypes
        from ctypes import wintypes

        class _Blob(ctypes.Structure):
            _fields_ = [("cbData", wintypes.DWORD),
                        ("pbData", ctypes.POINTER(ctypes.c_byte))]

        crypt32 = ctypes.windll.crypt32
        kernel32 = ctypes.windll.kernel32
        buf = ctypes.create_string_buffer(data)
        blob_in = _Blob(len(data), ctypes.cast(buf, ctypes.POINTER(ctypes.c_byte)))
        blob_out = _Blob()
        # CRYPTPROTECT_UI_FORBIDDEN = 0x1: khong hien dialog
        ok = crypt32.CryptProtectData(ctypes.byref(blob_in), None, None,
                                      None, None, 0x1, ctypes.byref(blob_out))
        if not ok:
            return None
        try:
            return ctypes.string_at(blob_out.pbData, blob_out.cbData)
        finally:
            kernel32.LocalFree(blob_out.pbData)
    except Exception:
        return None


def _dpapi_unprotect(data: bytes) -> bytes | None:
    if os.name != "nt":
        return None
    try:
        import ctypes
        from ctypes import wintypes

        class _Blob(ctypes.Structure):
            _fields_ = [("cbData", wintypes.DWORD),
                        ("pbData", ctypes.POINTER(ctypes.c_byte))]

        crypt32 = ctypes.windll.crypt32
        kernel32 = ctypes.windll.kernel32
        buf = ctypes.create_string_buffer(data)
        blob_in = _Blob(len(data), ctypes.cast(buf, ctypes.POINTER(ctypes.c_byte)))
        blob_out = _Blob()
        ok = crypt32.CryptUnprotectData(ctypes.byref(blob_in), None, None,
                                        None, None, 0x1, ctypes.byref(blob_out))
        if not ok:
            return None
        try:
            return ctypes.string_at(blob_out.pbData, blob_out.cbData)
        finally:
            kernel32.LocalFree(blob_out.pbData)
    except Exception:
        return None


class AIProviderConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")

    provider: str = Field(default="", max_length=64)
    baseURL: str = Field(default="", max_length=500)
    model: str = Field(default="", max_length=200)
    tool_calling: bool = False
    streaming: bool = False


class AIProviderStore:
    """Luu config (file JSON) + key (env > DPAPI/OS store > fallback canh bao).

    `path=None` (mac dinh, dung trong tests): chi RAM, khong cham disk ΓÇö
    giu tests cu chay nguyen khong tac dung phu.
    Production truyen `path` (VD <var>/ai_provider.json); key file nam canh
    `<stem>.key` hoac env MIRO_AI_KEY_FILE.
    """

    def __init__(self, path: Path | None = None,
                 key_path: Path | None = None):
        self._path = Path(path) if path else None
        if key_path:
            self._key_path = Path(key_path)
        elif self._path:
            self._key_path = self._path.with_suffix(".key")
        else:
            self._key_path = None
        # Cho phep override file key qua env (operator-managed vi tri)
        _env_key_file = os.environ.get("MIRO_AI_KEY_FILE", "")
        if _env_key_file:
            self._key_path = Path(_env_key_file)

        self._config = AIProviderConfig()
        self._key = os.environ.get("MIRO_AI_API_KEY", "")
        self._key_storage = "env" if self._key else "none"
        self._key_warning = ""
        self._persist_warning = ""
        if self._path:
            self._load()
        if not self._key and self._key_path:
            self._load_key()

    # -- load ---------------------------------------------------------------
    def _load(self) -> None:
        assert self._path is not None
        try:
            raw = json.loads(self._path.read_text(encoding="utf-8"))
            if isinstance(raw, dict):
                self._config = AIProviderConfig.model_validate(raw)
        except FileNotFoundError:
            pass  # lan dau chay: chua co file la binh thuong
        except Exception as exc:
            self._persist_warning = f"LOAD_CONFIG_FAILED:{type(exc).__name__}"

    def _load_key(self) -> None:
        assert self._key_path is not None
        try:
            blob = json.loads(self._key_path.read_text(encoding="utf-8"))
            if not isinstance(blob, dict) or "data" not in blob:
                return
            raw = base64.b64decode(blob["data"])
            if blob.get("protected") == "dpapi":
                plain = _dpapi_unprotect(raw)
                if plain is None:
                    self._key_warning = ("Khoa DPAPI cu khong giai ma duoc "
                                         "(doi user/machine?) ΓÇö hay nhap lai key.")
                    return
                self._key = plain.decode("utf-8")
                self._key_storage = "os-credential"
            else:
                self._key = base64.b64decode(blob["data"]).decode("utf-8")
                self._key_storage = "local-fallback"
                self._key_warning = ("Key dang luu o file local CHUA qua OS "
                                     "credential store (DPAPI khong kha dung) ΓÇö "
                                     "ai co quyen doc file deu thay duoc. "
                                     "Nen dung env MIRO_AI_API_KEY.")
        except FileNotFoundError:
            pass
        except Exception:
            self._key_warning = "Doc file key that bai ΓÇö hay nhap lai key."

    # -- public ---------------------------------------------------------------
    def get_public(self) -> dict:
        c = self._config
        out = {"provider": c.provider, "baseURL": c.baseURL,
               "model": c.model, "tool_calling": c.tool_calling,
               "streaming": c.streaming, "has_key": bool(self._key),
               "key_storage": self._key_storage}
        if self._key_warning:
            out["key_warning"] = self._key_warning
        if self._persist_warning:
            out["persist_warning"] = self._persist_warning
        return out

    def get_presets(self) -> dict:
        return {"presets": [
            {"id": pid, **info} for pid, info in PROVIDER_PRESETS.items()]}

    # -- update ---------------------------------------------------------------
    def update(self, payload: dict) -> dict:
        key = str((payload or {}).get("key") or "")
        data = {k: v for k, v in (payload or {}).items() if k != "key"}

        provider = str(data.get("provider", self._config.provider) or "")
        if provider and provider not in KNOWN_PROVIDERS:
            raise ValueError(
                f"INVALID_PROVIDER: '{provider}' chua co adapter that. "
                f"Chon trong: {sorted(KNOWN_PROVIDERS)}")
        if "baseURL" in data:
            data["baseURL"] = validate_base_url(str(data["baseURL"] or ""))
        new_config = AIProviderConfig.model_validate(
            {**self._config.model_dump(), **data})
        if new_config.baseURL:
            new_config = new_config.model_copy(
                update={"baseURL": validate_base_url(new_config.baseURL)})
        self._config = new_config

        if key:
            self._key = key
            self._key_warning = ""
            if os.environ.get("MIRO_AI_API_KEY"):
                self._key_storage = "env"
            elif self._key_path:
                self._save_key()
            else:
                self._key_storage = "memory"
                self._key_warning = ("Chua cau hinh persist (thieu key_path) ΓÇö "
                                     "key chi o RAM, restart BE se mat.")

        if self._path:
            self._save_config()

        out: dict = {"ok": True, "redacted": self.get_public(),
                     "key_storage": self._key_storage}
        if self._key_warning:
            out["key_warning"] = self._key_warning
        if self._persist_warning:
            out["persist_warning"] = self._persist_warning
        return out

    def _save_config(self) -> None:
        assert self._path is not None
        try:
            self._path.parent.mkdir(parents=True, exist_ok=True)
            self._path.write_text(
                json.dumps(self._config.model_dump(), ensure_ascii=False,
                           indent=2), encoding="utf-8")
        except Exception as exc:
            self._persist_warning = f"SAVE_CONFIG_FAILED:{type(exc).__name__}"

    def _save_key(self) -> None:
        assert self._key_path is not None
        try:
            self._key_path.parent.mkdir(parents=True, exist_ok=True)
            protected = _dpapi_protect(self._key.encode("utf-8"))
            if protected is not None:
                blob = {"protected": "dpapi",
                        "data": base64.b64encode(protected).decode("ascii")}
                self._key_storage = "os-credential"
                self._key_warning = ""
            else:
                blob = {"protected": "local-fallback",
                        "data": base64.b64encode(self._key.encode("utf-8")).decode("ascii")}
                self._key_storage = "local-fallback"
                self._key_warning = ("DPAPI/OS credential store khong kha dung "
                                      "nen key luu file local dang ma hoa mo ΓÇö "
                                      "ai co quyen doc file deu thay duoc. "
                                      "Nen dung env MIRO_AI_API_KEY.")
            self._key_path.write_text(json.dumps(blob), encoding="utf-8")
        except Exception as exc:
            self._key_storage = "memory"
            self._key_warning = (f"Luu key that bai ({type(exc).__name__}) ΓÇö "
                                 "key chi o RAM, restart BE se mat.")

    # -- probe / adapter (giu nguyen hanh vi D11) ------------------------------
    def test_connection(self) -> dict:
        # F5: probe network that qua adapter (GET /models). Khong bao gio
        # tra ok:true khi chi co config ΓÇö chua cau hinh day du thi that bai
        # trung thuc, loi mang thi PROBE_FAILED that.
        if not self._config.baseURL or not self._key:
            return {"ok": False, "latency_ms": 0,
                    "error": "PROVIDER_NOT_CONFIGURED"}
        adapter = self.build_real_adapter()
        if adapter is None:
            return {"ok": False, "latency_ms": 0,
                    "error": "PROVIDER_NOT_CONFIGURED"}
        probed = adapter.probe()
        if not probed.get("ok"):
            return {"ok": False,
                    "latency_ms": probed.get("latency_ms", 0),
                    "error": probed.get("error") or "PROBE_FAILED"}
        return {"ok": True, "latency_ms": probed.get("latency_ms", 0),
                "capabilities": probed.get("capabilities") or {}}

    def build_real_adapter(self):
        """Lazy-build RealAdapter tu config Backend (P1 production path).

        Tra ve None khi chua du config/key ΓÇö caller phai bao loi that,
        KHONG fallback Fake (D11).
        """
        if not self._config.baseURL or not self._config.model or not self._key:
            return None
        from ..integrations.llm_provider import LlmProvider
        return LlmProvider(model=self._config.model, api_key=self._key,
                           base_url=self._config.baseURL)
