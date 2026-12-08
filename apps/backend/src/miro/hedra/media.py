"""Media sources: may tinh / Google Drive / Cloudflare R2 + gioi han 8 kenh."""
from __future__ import annotations

import copy
import hashlib

PLATFORM_LIMITS = {
    "tiktok": {"chars": 2200, "daily_api": 15, "note": "0 / 2.200 ký tự · Tối đa ~15 bài/24h qua API"},
    "youtube": {"chars": 5000, "title": 100, "note": "Tiêu đề 0/100 · Mô tả 0/5000 · Dòng 1 = tiêu đề (≤100 ký tự)"},
    "facebook": {"chars": 63206, "daily_api": 30, "note": "0 / 63.206 ký tự · Reels API tối đa 30 bài/24h"},
    "instagram": {"chars": 2200, "daily_api": 50, "note": "0 / 2.200 ký tự · Carousel ≤10 mục · 50 bài API/24h"},
    "threads": {"chars": 500, "daily_api": 250, "note": "0 / 500 ký tự · Carousel ≤20 mục · 250 bài/24h"},
    "zalo": {"chars": 300, "title": 150, "note": "Tiêu đề 0/150 · Mô tả 0/300 · Dòng 1 ≤150 · thân ≤300 · video ≤50 MB"},
    "shopee": {"chars": 150, "daily_api": 0, "note": "0 / 150 ký tự · Chú thích ≤150 · video 4–180s (≤1 GB)"},
    "google": {"chars": 1500, "daily_api": 0, "note": "0 / 1.500 ký tự · Bài cập nhật Maps ≤1.500 · ảnh ≤10 MB"},
}

PLAN_FILE_MB = {"free": 50, "creator": 500, "pro": 1024, "business": 2048, "agency": 2048}


def check_text(platform: str, text: str) -> dict:
    lim = PLATFORM_LIMITS.get((platform or "").lower(), {"chars": 2200})
    n = len(text or "")
    cap = int(lim.get("chars", 2200))
    return {"platform": platform, "length": n, "limit": cap,
            "ok": n <= cap, "remaining": cap - n}


def check_all(text: str, duration_s: float = 0, size_mb: float = 0) -> dict:
    return {"results": [check_text(p, text) | {"note": v.get("note", "")}
                        for p, v in PLATFORM_LIMITS.items()],
            "duration_s": duration_s or 0, "size_mb": size_mb or 0}


def register_upload(filename: str, size_mb: float, plan: str = "free",
                    source: str = "pc") -> dict:
    cap = PLAN_FILE_MB.get(plan, 50)
    ok = (size_mb or 0) <= cap
    sha = hashlib.sha256(f"{filename}:{size_mb}:{source}".encode()).hexdigest()[:16]
    return {"filename": filename, "source": source, "size_mb": size_mb,
            "plan": plan, "plan_cap_mb": cap, "ok": ok,
            "media_sha": sha if ok else "",
            "error": "" if ok else f"FILE_TOO_LARGE: vuot {cap} MB cua goi {plan}"}


def list_sources() -> list[dict]:
    return copy.deepcopy([
        {"id": "pc", "name": "May tinh", "desc": "Tai len truc tiep tu trinh duyet"},
        {"id": "drive", "name": "Google Drive", "desc": "Chon file qua OAuth, khong tai ve"},
        {"id": "r2", "name": "Cloudflare R2", "desc": "Kho S3 rieng cua ban"},
    ])
