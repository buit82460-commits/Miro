# BE-A2 Handoff — F-RVW-01 + runtime isolation đầy đủ (continuation)

- Baseline: `5767dc5` · Review ref: `docs/verify/be-phase01b-review.md` F-RVW-01.
- Mọi test DB cách ly `%TEMP%\miro-be-lead-final\var`. Production `tasks.db` giữ nguyên 245,760 bytes. Không commit/push.

## 1. F-RVW-01 — CLOSED (code trong working tree, đã verify)

- `apps/backend/src/miro/app.py:12-23`: `create_app(db_path=None)` giờ honour
  `MIRO_BE_DB_DIR` qua `_resolve_tasks_db_path()` từ `main.py` (backward-compatible,
  giữ default `C:\Miro\var\tasks.db`). Evidence: diff working tree.
- Verify: `test_bee_01b_contracts + test_tasks + test_tasks_m3 + threads_flow +
  publisher_realdata/threads + research + connections` — **81 passed, 3 skipped**;
  agent/media/research/studio/slice04 — **34 passed**. Import `miro.main` + `create_app` OK.

## 2. Quét hardcoded paths toàn `apps/backend/src` (evidence grep)

| Path cứng | Trạng thái sau BE-A-001/BE-A-002 |
|---|---|
| `tasks.db` (`main.py:42→_resolve`, `app.py:22→_resolve`, `lease` via `MIRO_BE_DB_DIR`) | ✅ env override xong |
| Mọi store JSON/SQLite (threads, connections, platforms, schedule, desktop, studio) | ✅ honour `MIRO_BE_DB_DIR` |
| `StudioHandlers.root` | ✅ `MIRO_STUDIO_ROOT` (default `C:/Miro/var/studio`) |
| `_DUBTOOL_ROOT` (`publisher.py:55`, `eye/threads.py:20`) | ✅ `MIRO_DUBTOOL_ROOT` (default `C:\dubtool`, fallback silent giữ nguyên) |
| rea-video repo/venv (`media_intel/__init__.py:37,46`) | ✅ `MIRO_REA_VIDEO_REPO` + `MIRO_REA_VIDEO_PYTHON` |
| `youtube_api.py:20` accounts | ✅ đã có `MIRO_YOUTUBE_ACCOUNTS` từ trước — không cần sửa |
| `translate_mt.py:23` NLLB model | ✅ đã có `MIRO_NLLB_MODEL`/`MIRO_NLLB_TOKENIZER` từ trước — không cần sửa |
| `bridge_config.py:16` MIRO_ROOT | ✅ đã có env từ trước |
| Docstring/comment nhắc `C:\dubtool\scripts\*` (7 adapters) | KEEP — provenance port, không phải path runtime |
| `_DEFAULT_NLLB_MODEL`, comment default paths | KEEP — default tương thích ngược, đã có env |

## 3. Runtime resource isolation (2 BE song song)

- DB/JSON/studio/journals: cách ly hoàn toàn khi BE thứ 2 set
  `MIRO_BE_DB_DIR` + `MIRO_STUDIO_ROOT` sang scratch dir riêng.
- Còn chia sẻ (ghi nhận, ngoài phạm vi GREEN): HTTP port (cấu hình khi chạy),
  browser profile thật (cấm dùng khi chưa phép), desktop ownership (1 worker),
  `MIRO_DUBTOOL_ROOT`/`MIRO_REA_VIDEO_*` (read-only, an toàn chia sẻ).
- Shutdown: BE-A-001 lifespan close TaskStore; continuation bổ sung close
  threads_services + flush audit trong `main.py` lifespan (working tree).

## 4. Patch (working tree, chưa commit)

- BE-A-002: `app.py` (F-RVW-01) + `main.py` lifespan mở rộng + `studio/handlers.py`
  (`MIRO_STUDIO_ROOT`) + `media_intel/__init__.py` (`MIRO_REA_VIDEO_REPO`) +
  `eye/threads.py` (`MIRO_DUBTOOL_ROOT`) + `publishing/publisher.py` (dubtool root env).

## 5. Rollback

- Revert từng file → default paths cũ. Không migration dữ liệu, không schema.
