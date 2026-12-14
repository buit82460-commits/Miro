"""Channels (Hedra-style): nhom kenh + ket noi + soan/lich dang.

Quy uoc Miro (khong tu che flow dang):
- Moi channel gan 1 platform trong registry (threads/tiktok/facebook/
  instagram/youtube/...). Them channel KHONG tao adapter moi — post that
  van qua adapter duy nhat cua platform do (PLATFORM_RUNBOOK muc 1).
- Credential CHI luu tham chieu (vault:/ref:/env:/keychain:/oauth:/secret:).
- Post that: mac dinh dry-run; allow_post=true chi sau approval tuoi
  (scope=channels_post, fingerprint kenh+text+media_sha).
- Guard chong trung: 1 bai khong dang 2 lan cung kenh; UNKNOWN khong replay.
"""
