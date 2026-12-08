"""Hedra AI assistant: cau hinh cham soc khach (khong sinh noi dung bai dang).

- Tabs: tong quan / thong tin shop (san pham, chinh sach, FAQ, blocklist
  dung chung voi inbox) / cai dat (giong xung ho, che do tu-dong/ban-nhap,
  hang rao) + bo cau kiem tra.
- Tra loi binh luan 2 buoc: cong khai (01-prompt-cmt, giau gia) + tin nhan
  rieng (02-prompt-ibx, goi ten + 1 cau mo). Ngoai danh muc -> chi cong khai.
- Chat thu: chay offline tren prompt + blocklist, khong gui that.
"""
from __future__ import annotations

import copy
import json
import logging
import os
import tempfile
import time
from pathlib import Path

_log = logging.getLogger("miro.hedra.ai_assistant")

_DEFAULT_PROMPTS = {
    "cmt": ("Xung shop, goi ban. Toi da 1-2 cau lich su. Neu khach hoi dung "
            "danh muc: xac nhan shop co san, khong ghi gia cong khai, moi ban "
            "kiem tra tin nhan cho. Neu mon trong danh sach khong nhan: tu choi "
            "nhe nhang ngay tai binh luan, khong moi nhan tin."),
    "ibx": ("Mo dau goi dung ten '{{name}}'. Trich nhe nhu cau '{{last_content_by_user}}' "
            "va chi hoi dung 1 cau ngan ve dong may khach dang dung."),
}

_CONFIG: dict = {"shop_info": "", "policies": "", "products": "",
                 "faq": "", "tone": "shop/ban", "mode": "draft",
                 "prompts": dict(_DEFAULT_PROMPTS), "updated_at": 0.0}
_TESTS: list[dict] = []


def _state_path(name: str) -> Path:
    root = Path(os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))
    root.mkdir(parents=True, exist_ok=True)
    return root / f"hedra-ai-{name}.json"


def _persist() -> None:
    try:
        for name, data in (("config", _CONFIG), ("tests", {"items": _TESTS})):
            fd, tmp = tempfile.mkstemp(prefix=f"hedra-ai-{name}.", suffix=".tmp",
                                       dir=str(_state_path(name).parent))
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                json.dump(data, fh, ensure_ascii=False)
                fh.flush()
                os.fsync(fh.fileno())
            os.replace(tmp, _state_path(name))
    except (OSError, ValueError, TypeError) as exc:
        _log.warning("ai persist failed: %s", exc)


def _load() -> None:
    try:
        raw = json.loads(_state_path("config").read_text(encoding="utf-8"))
        if isinstance(raw, dict):
            for k in ("shop_info", "policies", "products", "faq", "tone", "mode"):
                if isinstance(raw.get(k), str):
                    _CONFIG[k] = raw[k]
            if isinstance(raw.get("prompts"), dict):
                for k in ("cmt", "ibx"):
                    if isinstance(raw["prompts"].get(k), str) and raw["prompts"][k].strip():
                        _CONFIG["prompts"][k] = raw["prompts"][k]
    except (OSError, ValueError):
        pass
    try:
        raw = json.loads(_state_path("tests").read_text(encoding="utf-8"))
        if isinstance(raw, dict) and isinstance(raw.get("items"), list):
            _TESTS.extend([t for t in raw["items"] if isinstance(t, dict)])
    except (OSError, ValueError):
        pass


_load()


def reset() -> None:
    _CONFIG.update({"shop_info": "", "policies": "", "products": "",
                    "faq": "", "tone": "shop/ban", "mode": "draft",
                    "prompts": dict(_DEFAULT_PROMPTS), "updated_at": 0.0})
    _TESTS.clear()
    _persist()


def get_config() -> dict:
    return copy.deepcopy(_CONFIG)


def update_config(patch: dict) -> dict:
    for k in ("shop_info", "policies", "products", "faq", "tone", "mode"):
        if isinstance((patch or {}).get(k), str):
            _CONFIG[k] = (patch[k] or "")[:20000]
    prompts = (patch or {}).get("prompts") or {}
    if isinstance(prompts, dict):
        for k in ("cmt", "ibx"):
            if isinstance(prompts.get(k), str) and prompts[k].strip():
                _CONFIG["prompts"][k] = prompts[k][:8000]
    _CONFIG["updated_at"] = time.time()
    _persist()
    return copy.deepcopy(_CONFIG)


def _llm_complete(prompt: str) -> str:
    """Goi LLM that neu co MIRO_AI_API_URL (OpenAI-compatible /chat/completions)."""
    import os as _os
    url = (_os.environ.get("MIRO_AI_API_URL", "") or "").strip()
    if not url:
        return ""
    try:
        import json as _json
        import urllib.request as _req
        body = _json.dumps({
            "model": _os.environ.get("MIRO_AI_MODEL", "gpt-4o-mini"),
            "messages": [{"role": "user", "content": prompt[:4000]}],
            "max_tokens": 300,
        }).encode("utf-8")
        headers = {"Content-Type": "application/json"}
        api_key = _os.environ.get("MIRO_AI_API_KEY", "")
        if api_key:
            headers["Authorization"] = "Bearer " + api_key
        request = _req.Request(url, data=body, headers=headers, method="POST")
        with _req.urlopen(request, timeout=20) as resp:
            data = _json.loads(resp.read().decode("utf-8", "replace"))
        choices = data.get("choices") or []
        if choices and isinstance(choices[0], dict):
            msg = choices[0].get("message") or {}
            text = str(msg.get("content") or "").strip()
            if text:
                return text[:2000]
    except Exception as exc:  # noqa: BLE001 - fallback rule
        _log.warning("llm call failed, fallback rule: %s", exc)
    return ""


def draft_comment_reply(comment: str, name: str = "") -> dict:
    """Soan cau cong khai: ngoai danh muc -> tu choi, khong moi inbox."""
    from miro.hedra.inbox import is_blocked
    blocked = is_blocked(comment or "")
    if blocked:
        text = (f"Cam on ban da quan tam. Mon '{blocked}' hien shop chua nhan, "
                "ban tham khao cac mon khac trong danh muc giúp shop nhe.")
        return {"public_reply": text, "send_private": False, "reason": "blocklist"}
    llm = ""
    if _CONFIG.get("mode") == "auto":
        prompt = (_CONFIG.get("prompts", {}).get("cmt", "") + "\nBinh luan: " + (comment or ""))[:4000]
        llm = _llm_complete(prompt)
    text = llm or ("Shop co san mon nay ban nhe, ban kiem tra tin nhan cho giúp shop "
                   "de shop bao chi tiet.")
    return {"public_reply": text, "send_private": True,
            "reason": "llm" if llm else "in-scope"}


def draft_private_message(name: str, last_content: str) -> dict:
    nm = (name or "ban").strip() or "ban"
    need = (last_content or "").strip()[:200]
    text = (f"Chao {nm}, shop thay ban vua hoi '{need}'. "
            "Ban dang dung dong may nao de shop bao dung ma tuong thich a?")
    return {"private_message": text}


def test_chat(comment: str, name: str = "") -> dict:
    pub = draft_comment_reply(comment, name)
    out = {"comment": comment, "public_reply": pub["public_reply"],
           "send_private": pub["send_private"], "private_message": ""}
    if pub["send_private"]:
        out["private_message"] = draft_private_message(name, comment)["private_message"]
    _TESTS.append({"at": time.time(), "comment": comment[:500],
                   "public_reply": out["public_reply"][:500],
                   "send_private": out["send_private"]})
    _persist()
    return out


def list_tests() -> list[dict]:
    return copy.deepcopy(sorted(_TESTS, key=lambda t: t.get("at", 0), reverse=True)[:50])
