# BE-D2 Handoff — F-RVW-02 verdict + STT proposal + capability tiếp (continuation)

- Baseline: `5767dc5` · Review ref: `docs/verify/be-phase01b-review.md` F-RVW-02.
- Không tải model, không mở egress, không VLM/paid. Production DB chỉ đọc (mode=ro).

## 1. F-RVW-02 — VERDICT: GIỮ 422-SỚM (fail-closed, non-breaking)

Pattern: `^[A-Za-z0-9_-]{1,80}$`. Đối chiếu toàn bộ consumer:

| Consumer | Format sinh ra | Khớp? |
|---|---|---|
| BE tasks run-message (`tasks/router.py:184,207,235,277,293`) `msg-<uuid.hex[:12]>` | hex lowercase | ✅ |
| BE renders `rnd_<request_id>` (`registry.py:82`) | prefix + request_id gốc | ✅ (gốc đã validate ở boundary) |
| BE projects `web-<preview\|final>-<project_id>-<rev>` (`routers/projects.py:149`) | alnum + dash | ✅ |
| BE tasks/research/studio models (`tasks/models.py:59`, `research/models.py:69`, 18 studio schema) | đã enforce cùng pattern | ✅ |
| FE `req-<Date.now()>` (`TasksPage.tsx:55`, `PublishingPage.tsx:23`) | digits | ✅ |
| FE input tay (PublishingPage, MediaStudioPage) + BFF forward | user-typed, validate ở BE | ✅ (422-sớm là đúng cho input lạ) |
| Publication IDs production (`threads-publications.db` 83 distinct: `batch-*`, `http-pub-*`, `bee01b`) | alnum + dash | ✅ |
| Tasks production 61 distinct + renders 2 (`probe-r1`, `e2e-*`) | alnum + dash | ✅ (probe lại với regex đúng — lần đầu escape sai `\$` báo BAD giả, đã sửa) |
| UUID chuẩn (có dash) | hex + dash | ✅ |
| Retry/idempotency paths | tái dùng request_id gốc đã validate | ✅ |

**Kết luận:** không consumer hợp lệ nào bị vỡ. Giữ validation hiện tại.
Điều kiện duy nhất: Antigravity giữ FE sinh `req-<timestamp>`/UUID (đã ghi trong
`docs/verify/be-antigravity-handoff.md`). Không nới pattern, không migrate.

## 2. STT proposal — `docs/verify/be-d2-stt-proposal.md` (tách file)

## 3. Capability tiếp (GREEN trong phạm vi)

- Library activation: `LibraryService` đã có asset listing/search/metadata/trace;
  read-only interface đủ nghiệp vụ — HOLD nhỏ: bổ sung route `/library` BE router?
  **Không tạo EP giả**: FE hiện không gọi BE library trực tiếp (BFF serve riêng);
  đề xuất Antigravity quyết định trong App mới (ghi trong antigravity handoff).
- Studio Partial (`export_plan`/`audio_fx_preview` plan-only): đúng semantics,
  giữ nguyên + đã document.
- Agent `web.search/read` stub: giữ honest-empty (chưa có backend thật được duyệt).
- F-RVW-02 evidence DB: production read-only, không ghi.
