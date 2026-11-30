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
- Không phát hiện RUNTIME VERIFIED gian dối; desktop 15 passed tin-có-điều-kiện (final không re-run).
- Overlap dedup, lỗ hổng chéo (9 mục: Library wiring, `awaiting_review`, `worker-stopped`, `mock/verify-tab`, YT token, TikTok discover JARVIS, receipts/batches, capability-map zero-hit, launcher/workers) và đánh giá bao phủ từng báo cáo: giữ nguyên từ draft 14-§3–§5.
