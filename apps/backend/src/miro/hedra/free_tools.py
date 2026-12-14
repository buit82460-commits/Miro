"""Free tools (Hedra /cong-cu-mien-phi): chay offline, khong luu server.

- check: nhu media.check_all (8 kenh).
- chat_link: tao link chat (wa.me / m.me / zalo / shopee) tu so/username.
- script_templates: mau kich ban AI (chao hoi / bao gia / chot don / follow-up).
"""
from __future__ import annotations

import re
import urllib.parse

from miro.hedra import media

TEMPLATES = [
    {"id": "chao-hoi", "name": "Chao hoi + xin nhu cau",
     "text": "Chao ban, shop co san mon ban hoi. Ban dang dung dong may nao de shop bao dung ma tuong thich a?"},
    {"id": "bao-gia", "name": "Bao gia qua inbox (khong lo gia)",
     "text": "Shop da nhan tin bao gia chi tiet cho ban. Ban mo tin nhan cho giup shop nhe."},
    {"id": "chot-don", "name": "Chot don",
     "text": "Don cua ban gom 1 mon, tong X. Ban cho shop xin ten + SDT + dia chi de len don a?"},
    {"id": "follow-up", "name": "Cham lai khach cu",
     "text": "Chao ban, mon ban hoi hom truoc ve them hang. Shop giu cho ban 24h nhe?"},
]


def chat_link(kind: str, handle: str, text: str = "") -> dict:
    kind = (kind or "").strip().lower()
    handle = (handle or "").strip()
    if not handle:
        raise ValueError("HANDLE_REQUIRED")
    digits = re.sub(r"\D", "", handle)
    if kind == "whatsapp":
        if not digits:
            raise ValueError("PHONE_REQUIRED")
        msg = urllib.parse.quote(text or "")
        return {"kind": kind, "url": f"https://wa.me/{digits}?text={msg}" if msg else f"https://wa.me/{digits}"}
    if kind == "messenger":
        return {"kind": kind, "url": f"https://m.me/{urllib.parse.quote(handle)}"}
    if kind == "zalo":
        return {"kind": kind, "url": f"https://zalo.me/{digits or handle}"}
    if kind == "shopee":
        return {"kind": kind, "url": f"https://shopee.vn/shop/{urllib.parse.quote(handle)}"}
    raise ValueError("LINK_KIND_UNKNOWN: whatsapp|messenger|zalo|shopee")


def check_all(text: str, duration_s: float = 0, size_mb: float = 0) -> dict:
    return media.check_all(text, duration_s, size_mb)


def templates() -> list[dict]:
    return [dict(t) for t in TEMPLATES]
