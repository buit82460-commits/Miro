# 13 — MIRO Independent Verification

- Từ draft `agents/14-independent-verification-draft.md`, áp dụng hiệu chỉnh bắt buộc.
- Baseline xác minh lại ở phiên final: `git rev-parse HEAD` = `85bc426780c66887c518fdb241b19b0545dd73a4`. 12 `include_router` tại `main.py:150-161` (health/tasks/renders/publisher/threads/platforms/studio/projects/desktop/schedule/research/connections) — không library/agent/browser/workflow router.
- Eye TikTok: **CÓ** — `eye/__init__.py:47,88,115,153,176,276` + `EYE_COVERAGE` `:456-468` (tin 03; 08-§30 sai). Chỉ file `miro/eye/tiktok_collector.py` (nhãn FE) không tồn tại.
- `use_ai` chết: grep final 4 hit (`tasks/models.py:62`; `studio/handlers.py:316,335,356` — `True` ném `PipelineError`). `CapabilityRouter|default_registry` chỉ trong `agent/*`.
- `threads_page.py:63-66`: path không tồn tại — UNKNOWN, không trích (kết luận worker read-only giữ qua evidence 07/09/11).
- Screenshot browser: 1 match duy nhất `desktop/backend.py:33` (allowlist, không phải capture) — khớp 03.
- `window_lease.py`: không tồn tại (glob `desktop/*` 6 file) — lỗi thuộc UI.
- Ma trận SUPPORTED (07): hạ thành **code-ready, gate-blocked**; không dùng UI labels FE làm evidence; verify docs ≠ re-run.
- Library hòa giải: **store/service IMPLEMENTED, không router BE**; FE mock + trace thật.
- **Library recount (reconciliation, đọc code trực tiếp 2026-11-30):** B1 = **7 GET, 0 mutation** (`C:\Miro-accept87\...\routers\library.py` 112 dòng, `:53,64,74,85,95,105,110`); B2 = **15 ops = 8 GET + 7 mutation** (`C:\Miro-final\...\routers\library.py` 233 dòng, GET `:97,113,163,184,193,198,211,218` + mutation `:122,136,145,155,172,206,228`). **Phán xử: 8 GET + 7 mutation đúng; "7+8" SAI.**
- **D-01 to-project: RUNTIME DEFECT REPORTED** — Runtime Reviewer tái hiện HTTP 500 `no event loop` trên B1 (`87b9bc9`); phiên này **chưa independently reproduce** (không chạy live), KHÔNG ghi đè snapshot cũ. Chi tiết: 11-§D, MASTER §9–10.
- **Agent A1–A6:** B0=B1=B2 (`registry/executor/planner/router` diff 0 dòng, xác minh `difflib`); bảng 4 trạng thái implemented/callable/integrated/autonomously-selected ở 05-§7 + MASTER §4.
- Không phát hiện RUNTIME VERIFIED gian dối; desktop 15 passed tin-có-điều-kiện (final không re-run).
- Overlap dedup, lỗ hổng chéo (9 mục: Library wiring, `awaiting_review`, `worker-stopped`, `mock/verify-tab`, YT token, TikTok discover JARVIS, receipts/batches, capability-map zero-hit, launcher/workers) và đánh giá bao phủ từng báo cáo: giữ nguyên từ draft 14-§3–§5.
