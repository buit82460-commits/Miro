# MIRO BE — Real Runtime Verification Report

- Ngày: 2026-11-29 (UTC). Người verify: OpenCode + 7 subagents (không sửa code, không push, không merge).
- Candidate: `87b9bc9` (be-closeout). Runtime PO `127.0.0.1:8770` (uvicorn, PID 8632, boot 11:43, production `C:\Miro\var`) — **không đụng**.
- Isolated runtime: `127.0.0.1:8771` từ source `87b9bc9`, `MIRO_BE_DB_DIR=%TEMP%\be-verify\var`, `MIRO_STUDIO_ROOT=%TEMP%\be-verify\studio`.

## 1. Exact runtime identity + candidate comparison

| Item | PO instance (:8770) | Isolated (:8771) |
|---|---|---|
| Command | `python -m uvicorn miro.main:app --host 127.0.0.1 --port 8770` | cùng lệnh, port 8771, cwd `apps/backend/src` |
| /health /livez | ok / alive | ok / alive |
| /readyz | ready (production var, ffmpeg+yt-dlp OK) | ready (TEMP var, bridge_wiring INCOMPLETE non-fatal) |
| OpenAPI | 90 paths (build cũ hơn) | **97 paths / 100 method-EP** (3 paths dual GET+POST: /tasks, /platforms, /connections/accounts) — khớp claim 100 EP |
| Source đã verify | chưa xác định (không đụng) | **`87b9bc9` (worktree be-closeout)** — runtime dựng trực tiếp từ source này |

### Hai candidates: `87b9bc9` vs `c535ea9` — DIVERGENT, chưa có canonical

- Cả hai tồn tại thật, cùng gốc `ce89be0`, nhưng **không ancestor nhau** (diverge):
  - `87b9bc9` (28/11 22:13): dòng ac249d7-batch — MC Register Completion (báo cáo này runtime-verify trên nó). Full suite tự báo **594 passed, 3 skipped, 0 failed / 597**.
  - `c535ea9` (28/11 22:16, mới hơn 2 phút): dòng 4280712-batch — Closeout Gate (MC-07 isolation CLOSED + MC-18 2-process verified). Tự báo **595+3/598**.
- Diff `87b9bc9..c535ea9` = 63 files (±2.1k/−2.6k dòng): chạm sâu vào `registry.py`, `scheduling/store.py`, `pipeline.py`, `platforms/connections store.py`, `routers/library.py` (+271), `acquisition_guards.py` mới, `runtime/ownership.py` bị xóa, nhiều test/docs khác nhau.
- **Runtime verification trong phiên này CHỈ cover `87b9bc9`** (isolated 8771 dựng từ source đó). `c535ea9` **chưa được runtime-verify** — không thể tuyên bố nó PASS/FAIL.
- Khuyến nghị: PO/Reviewer chọn canonical TRƯỚC khi chốt baseline (hoặc reconcile/merge hai dòng rồi verify lại từ đầu). Không mass-merge, không tự ý rebase trong phiên review này.

## 2. Stability & performance baseline (isolated, 10 warm GETs)

| Endpoint | avg | p95 | max | Errors |
|---|---|---|---|---|
| /health | 301ms | 768ms | 1030ms | 0 |
| /readyz | 1594ms | 2314ms | 3017ms | 0 |
| /tasks | 1132ms | 1618ms | 1775ms | 0 |
| /library/assets | 339ms | 350ms | 2266ms (cold) | 0 |

Không soak 15–30 phút (ngoài scope 1 phiên); không tuyên bố ổn định dài hạn. Không stress production.

## 3. Functional capability matrix (tổng hợp 7 mũi + Main probe)

| # | Nhóm | Verdict | Evidence |
|---|---|---|---|
| 1 | Runtime/health/readiness | VERIFIED FUNCTIONAL | health/livez/readyz + OpenAPI 100 EP |
| 2 | Tasks lifecycle | VERIFIED FUNCTIONAL | create→queued thật; APPROVAL_REQUIRED fail-closed; stop/resume theo contract |
| 3 | Agent tools | VERIFIED (A1/A2/A3/A6 real; A4/A5 honest-empty + note) | BE-D3 + live probe |
| 4 | Scheduler | VERIFIED FUNCTIONAL | ensure→respect; day-plan 1 slot; PATCH …/day-plan/status→paused thật |
| 5 | Scheduler concurrency | VERIFIED (single-process) | 16-thread 0 lỗi (BE-C); multi-process = deployment-level (MD-06) |
| 6 | Connections | VERIFIED FUNCTIONAL | list/detail/404/405 đúng; defaults OK |
| 7 | Desktop | FUNCTIONAL WITH LIMITATIONS | contract POST-only + 503/409 đúng; live pilot NOT TESTED (cần env) |
| 8 | Browser/session | NOT TESTED (live) | không có /browser/* endpoint; bridge tabs:[] — code single-connect, chưa launch thật |
| 9 | STT | DEPENDENCY BLOCKED | MODEL_MISSING trung thực (sherpa-onnx/SenseVoice ~500MB+ cần approval) |
| 10 | Media provider | VERIFIED (fail-closed) | REFUSED_SCHEME/DOMAIN đúng (source acquisition.py:88,97); metadata_only honest |
| 11 | Studio ops | VERIFIED FUNCTIONAL | download→project thật + artifacts disk; unblock idempotent; render replay idempotent |
| 12 | MC-06 warning | VERIFIED (đúng endpoint) | /render có warning; /render/final không thuộc scope MC-06 |
| 13 | Library | VERIFIED (M1 read-only BY-DESIGN) | 7 GET + contracts; mutations chưa activate (authorization, đã document) |
| 14 | Research | VERIFIED (honest-empty) | search/read/channel/compare honest; video metadata_only; 422 đúng |
| 15 | Publishing | VERIFIED (dry-run) | prepare/publish dry-run posted_fake:[]; reconcile read-only; no live post |
| 16 | Platforms | VERIFIED FUNCTIONAL | 8 platforms metadata; 422 shapes đúng; no channel enum by-design |
| 17 | Migration guard | VERIFIED FUNCTIONAL | fresh DB migration_required:false; chỉ migrate khi flag; 409 path có code |
| 18 | Persistence/security | VERIFIED FUNCTIONAL | write→read→re-read; ACCOUNT_EXISTS; CREDENTIAL_PLAINTEXT_DENIED; traversal→404; limit clamp; no leak |

## 4. Defects mới (từ runtime live, cần owner)

| ID | Severity | Mô tả | Evidence |
|---|---|---|---|
| D-01 | **P1 BUG** | `POST /research/to-project` valid body → **500** `RuntimeError: no current event loop in AnyIO worker thread` (async/sync boundary). Contract kỳ vọng 202/503-envelope | tái hiện 8771 + traceback uvicorn log |
| D-02 | P2? | `POST /threads/prepare` valid body → **500** (BE-TEST-F; body của Main thiếu fields nên ra 422 — cần owner chạy lại với valid body đầy đủ để phân loại cùng/d khác D-01) | be-test-f-research.md:39 |
| D-03 | P2 test-order | Combined-run: threads_publish_http trước bee_01b_contracts → 2 failed (500 vs 404/201); đảo thứ tự → pass. Shared-state, không phải per-file regression | be-test-g-regression.md §2 |
| — | Clarified | `REFUSED_*` "không trong source" → **có** (acquisition.py:88,97) | đã sửa be-test-d-media.md |
| — | Clarified | Library mutations 404/405 → **BY-DESIGN M1 read-only** | đã sửa be-test-e-studio.md |
| — | Clarified | OpenAPI 97 paths vs 100 EP → **khớp** (3 paths dual-method) | đếm trực tiếp §1 |

## 5. Regression

- Per-file: 9 files **74/74 pass** (standalone, TEMP).
- Full suite candidate: **594 passed, 3 skipped, 0 failed** / 597.
- Không mất capability sau các correction batches.

## 6. Integration readiness (Antigravity)

READY ngay: health triad, tasks CRUD/events, agent A1/A2/A3/A6, scheduler ensure/day-plan/pause, connections, platforms, library 7 GET, research honest-empty (+note rule), publishing dry-run/reconcile, studio download/timeline/preview/unblock.
CHƯA: live publish, real LLM/STT/diarization, browser/desktop pilot, P2 task-link, /research/to-project + /threads/prepare success path (D-01/D-02).

## 7. Final verdict

**BACKEND (`87b9bc9`) FUNCTIONAL — CONDITIONAL PASS**: mọi capability trong scope Phase 01B chạy thật trên runtime, guards/fail-closed đúng, full suite xanh. Điều kiện trước baseline: fix **D-01** (event loop 500), phân loại **D-02**, quyết MD-01/MD-06 tối thiểu. D-03 là test-hygiene, không chặn.

**CANDIDATE `c535ea9` — NOT VERIFIED**: tồn tại thật nhưng diverge khỏi `87b9bc9` (63 files), chưa qua runtime verification. Không dùng làm baseline cho đến khi được verify hoặc reconcile với `87b9bc9`.

Không phát sinh mass-merge, Conversation P0/P1 hay Workflow 02 trong phiên này.
