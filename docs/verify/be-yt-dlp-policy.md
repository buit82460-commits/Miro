# yt-dlp Acquisition Policy (PROPOSAL — yt-dlp giữ BLOCKED tới khi user duyệt H4)

> Không tải/egress gì trong wave này. Policy dưới đây là điều kiện duyệt.

## 1. Hiện trạng code (gaps đã xác định)

- `research/media_provider.py:25-28` — chuẩn tốt: `MAX_FILESIZE 200MB`,
  `MAX_DURATION 1800s`, `MAX_BATCH 40`; pre-check duration (`:71-73`); format
  `bv*[height<=360]+ba`; `--max-filesize`; timeout metadata 60s / download 900s;
  temp dir tự xóa (`tempfile.TemporaryDirectory("mi-ephem-")`).
- `studio/pipeline.py:174-176` — **GAP**: `yt-dlp --no-playlist -f bv*+ba/b`,
  timeout 600 — thiếu `--max-filesize`, duration pre-check, allowlist, height cap.
  Phải nâng lên chuẩn research trước mọi approval URL download.
- `studio/media.py:17-29` — `guess_platform()` chỉ label, KHÔNG phải allowlist gate.
- `adapters/{threads,flow,instagram}.py` `download_one()` — timeout 300–600,
  SHA-256 receipt, nhưng không allowlist/filesize/duration/redirect check.
- Trạng thái docs: proposal §3, `be-d-handoff` H1/H4, `be-d3-handoff:143`
  đều giữ BLOCKED pending policy + quota + approval.

## 2. Policy (enforceable, minimal, dry-run default)

1. **Default posture**: dry-run/BLOCKED. Mọi URL download cần approval per-task;
   thiếu approval → `DOWNLOAD_UNAVAILABLE`/`metadata_only`, fail-closed
   (`YTDLP_MISSING / FETCH_FAILED / DOWNLOAD_FAILED / TOO_LONG`). Không tự
   retry downloader/architecture khác khi fail.
2. **Domain allowlist** (enforce pre-exec): `youtube.com, youtu.be, tiktok.com,
   www.tiktok.com, vm.tiktok.com, vt.tiktok.com` (+ `facebook.com, fb.watch,
   instagram.com` chỉ khi approval ghi rõ — default OFF). Từ chối trước spawn.
3. **Redirect validation**: resolve `--skip-download` trước; `webpage_url` host
   phải trong allowlist + `https:`; redirect cross-host ngoài list → refuse.
4. **Caps chuẩn thống nhất**: `max_filesize 200MB` (`--max-filesize 200M`),
   `max_duration 1800s` (pre-check metadata, refuse `TOO_LONG`), format
   `bv*[height<=360]+ba/b[height<=360]/b`, `--no-playlist`.
5. **Timeouts**: metadata/resolve 60s; download 600–900s; kill + xóa `.part`.
6. **Storage/quota**: chỉ temp cách ly (`mi-ephem-*`, tự xóa sau analyze), KHÔNG
   production `C:\Miro\var` hay library/store; per-task ≤ 1GB temp, batch ≤ 40.
7. **External boundaries**: egress = download URL đã duyệt (+ one-shot model
   download pinned URL + sha256 rồi offline). Không credential/cookie, không
   login flow, không upload. Subprocess allowlist: chỉ binary `yt-dlp`;
   phân tích chỉ qua `media_intel` (MEDIA_BYPASS rule).
8. **Receipts**: SHA-256 file + URL + metadata (title/duration/uploader);
   ephemeral trả text/summary (`frames_analyzed` vs `metadata_only`).
