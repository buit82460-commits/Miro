"""Miro eye Threads — HOME DUY NHAT cua collect_post_records (BE-C AMBER-1).

Chuyen verbatim tu publishing/publisher.py (khong doi behavior):
- _norm_tag_exact / _EYE_LINK_SELECTOR / TAG_RE / extract_eye_tag /
  _strip_post_id / collect_post_records / _author_of_href.
- publisher.py giu re-export shim de test cu + caller cu van chay.
- eye/__init__.py::threads_profile_record, adapters/live.py,
  browser/threads_page.py goi home nay (mat duy nhat, luat REA-MAT).

Chi thu vien chuan + legacy rea_eye normalize (lazy, nhu cu).
"""
from __future__ import annotations

import re
from contextlib import suppress
from pathlib import Path  # noqa: F401 (giu shape import nhu publisher)
import sys

_DUBTOOL_ROOT = Path(__import__("os").environ.get(
    "MIRO_DUBTOOL_ROOT", r"C:\dubtool"))
if str(_DUBTOOL_ROOT) not in sys.path:
    sys.path.insert(0, str(_DUBTOOL_ROOT))

try:  # noqa: E402
    from core.rea_eye import normalize_tag as _dub_eye_norm  # type: ignore
    from core.rea_eye import match_eye_records as _dub_eye_match  # type: ignore
except Exception:  # noqa: E402
    _dub_eye_norm = None  # type: ignore[assignment]
    _dub_eye_match = None  # type: ignore[assignment]


def _norm_tag_exact(text) -> str:
    if _dub_eye_norm is not None:
        try:
            return _dub_eye_norm(text)
        except Exception:
            pass
    return re.sub(r"\s+", " ", str(text or "").strip().lower())


# P0 mat (A rea_eye.py + dap HOI-eye-01): chi 2 pattern locator, giu hep.
_EYE_LINK_SELECTOR = 'a[href*="/@{user}/post/"], a[href*="/@{user}/t/"]'
# Fix B3 (A TAG_RE khong boundary hit 6 so dau cua tag dai): chan bang (?!\d).
TAG_RE = re.compile(r"#dub\d{6}(?!\d)")


def extract_eye_tag(text: str) -> str:
    """Tag eye: #dub dung 6 so (A :18 + fix B3 boundary). Khong co -> ''."""
    hit = TAG_RE.search(str(text or "").lower())
    return hit.group(0) if hit else ""


def _strip_post_id(href: str) -> str:
    """Fix B2: post_id = segment cuoi, cat query/fragment."""
    seg = (href or "").strip().split("?")[0].split("#")[0].strip("/").split("/")[-1]
    return seg.strip()


async def collect_post_records(page, username: str, limit: int = 40,
                               diag: dict | None = None) -> list[dict]:
    """Mat that trong C (port rea_eye.collect_post_records :56-89 + fix B1-B8).

    - Locator hep 2 pattern theo A (khong mo rong mu).
    - has_video chi trong article (fix B1: khong fallback document).
    - post_id cat query/fragment (fix B2); TAG boundary 6 so (fix B3).
    - Dedup theo post_id/url, limit theo record unique (fix B6).
    - text preview giu tag (fix B7); dem loi thay vi nuot cam (fix B5).
    - B4: dem link/article/hit/miss vao `diag` (truyen dict vao de nhan;
      khong tron record diagnostic vao ket qua de giu contract cu).
    - B8: doc author live tu DOM (link href/@username quan sat duoc); caller
      van acquire/verify truoc, nao tu choi khi author lech tab (verified o
      match_eye_records, khong tin author tu khai o day).
    """
    user = str(username or "").lstrip("@")
    records: list[dict] = []
    scan: dict = {"links": 0, "articles": 0, "skipped_no_article": 0,
                  "skipped_no_pid": 0, "dupes": 0, "errors": 0}
    links: list = []
    with suppress(Exception):
        links = await page.locator(
            f'a[href*="/@{user}/post/"], a[href*="/@{user}/t/"]').all()
    scan["links"] = len(links or [])
    with suppress(Exception):
        scan["articles"] = await page.locator("article").count()
    seen: set[str] = set()
    for link in (links or [])[: max(1, int(limit)) * 3]:
        if len(records) >= max(1, int(limit)):
            break
        try:
            href = await link.get_attribute("href")
            if not href:
                continue
            parent_text = await link.evaluate(
                "el => (el.closest('article') || el.parentElement).innerText || ''")
            in_article = await link.evaluate(
                "el => !!el.closest('article')")
            if not in_article:
                scan["skipped_no_article"] += 1
            norm = _norm_tag_exact(parent_text)
            # Fix B1: chi query video trong article, khong lan sang document.
            has_video = await link.evaluate(
                "el => { const a = el.closest('article');"
                " return a ? !!a.querySelector('video') : false; }")
            url = href if href.startswith("http") else f"https://www.threads.com{href}"
            pid = _strip_post_id(href)
            if not pid:
                scan["skipped_no_pid"] += 1
                continue
            if not url:
                continue
            # B8: author live tu href quan sat duoc, khong tin username truyen vao.
            live_author = _author_of_href(href) or f"@{user}"
            key = pid or url
            if key in seen:
                scan["dupes"] += 1
                continue
            seen.add(key)
            # Fix B7: preview giu tag (dau + duoi) thay vi cat cung 300 ky tu.
            preview = norm[:300] if extract_eye_tag(norm) in norm[:300] else (
                norm[:240] + " … " + norm[-60:] if len(norm) > 300 else norm)
            records.append({
                "author": live_author,
                "tag": extract_eye_tag(norm),
                "url": url,
                "post_id": pid,
                "has_video": bool(has_video),
                "text": preview,
            })
        except Exception:
            scan["errors"] += 1
            continue
    if isinstance(diag, dict):
        diag.update(scan)
    return [r for r in records if "post_id" in r and "url" in r]


def _author_of_href(href: str) -> str:
    """B8: trich @username tu href quan sat duoc (/...@user/post/...)."""
    hit = re.search(r"/@([A-Za-z0-9._-]+)/", str(href or ""))
    return f"@{hit.group(1)}" if hit else ""


def match_eye_records(records: list[dict], owner: str, want_tag: str,
                      want_text: str = "", known_ids: list[str] | None = None
                      ) -> dict | None:
    """Nha that (BE-C-3 F-RVW-05): chuyen verbatim tu publishing/publisher.py.

    Semantics giu nguyen (same-record exact, S1/S5):
    - S1: record-major: voi moi record: post_id truoc roi tag, trong CUNG
      record. Loc author truoc.
    - known post_id (tu journal ack_post_codes) truoc, trong CUNG record.
    - roi exact tag equality sau normalize, trong CUNG record.
    - S5: KHONG substring/prefix, KHONG text fallback (rea_eye khong co).
      `want_text` giu cho de khong vo caller (4 cho truyen intent.text),
      CO Y KHONG DUNG — khong fallback text du co truyen.
    Uy thac cho eye goc khi import duoc (pending {sc:{tag,post_ids}}).
    """
    known_ids = [str(x).strip() for x in (known_ids or []) if str(x).strip()]
    want_tag_n = _norm_tag_exact(want_tag)
    owner_l = str(owner or "").lower().lstrip("@")
    if _dub_eye_match is not None:
        try:
            pending = {"_want": {"tag": want_tag or "",
                                 "post_ids": list(known_ids)}}
            norm_recs = [r for r in records or []
                         if str(r.get("author") or "").lower().lstrip("@") == owner_l]
            receipts, _ = _dub_eye_match(pending, norm_recs)
            rec = receipts.get("_want")
            if rec and rec.get("url"):
                via = "post_id" if (known_ids and str(rec.get("post_id") or "").strip() in set(known_ids)) else "tag"
                return {"url": rec["url"], "post_id": str(rec.get("post_id") or ""),
                        "has_video": bool(rec.get("has_video")), "match": f"eye-{via}"}
        except Exception:
            pass
    # S1 fallback record-major (giong A: record -> post_id truoc roi tag).
    for r in records or []:
        if str(r.get("author") or "").lower().lstrip("@") != owner_l:
            continue
        if not r.get("url"):
            continue
        pid = str(r.get("post_id") or "").strip()
        if pid and pid in (known_ids or []):
            return {"url": r["url"], "post_id": pid,
                    "has_video": bool(r.get("has_video")), "match": "eye-post_id"}
        rtag = _norm_tag_exact(r.get("tag") or "")
        if want_tag_n and rtag == want_tag_n:
            return {"url": r["url"], "post_id": str(r.get("post_id") or ""),
                    "has_video": bool(r.get("has_video")), "match": "eye-tag"}
    return None
