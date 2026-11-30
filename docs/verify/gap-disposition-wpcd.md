# MIRO — Gap Disposition: Phase 01B Completion (WP-C) + BE/FE Reconciliation (WP-D)

> Candidate BE: `181ebd2`. FE ref: `c3fd1ac` (+40 modified FE-owned). Live-verify gap port: 8775 (TEMP var/studio).
> Verdict dùng cho Reviewer + integration manifest. Không tự ACCEPTED.

## WP-C — Phase 01B (Cleaner · Stronger · More Capable)

| Trục | Disposition | Evidence `181ebd2` |
|---|---|---|
| Protect | COMPLETE | acquisition allowlist/SSRF/redirect/caps/quota 7 entrypoints; approval fingerprint; fail-closed gates; REA-MẮT/MEDIA tests |
| Stabilize | COMPLETE | D-01..D-04; day-plan concurrency; G-RESTART-01 real-run; full 629+3+0 |
| Clean & Consolidate | COMPLETE (code) / IN-PROGRESS (repo) | code: journal merge, eye relocation, dead-code dọn; repo: WP-B preservation batch này |
| Complete | COMPLETE với BLOCKED ghi rõ | 166 capability IDs (inventory); BE impl + contract + tests cho mọi cap trong scope; G-CONV-01/G-KNOW-01/G-PROJ-01 + MD-01..08 BLOCKED_BY_POLICY (xem WP-D) |
| Activate & Prepare | PARTIAL (đúng thiết kế) | NullProvider/metadata_only honest-empty; opt-in env cho real path; V0 prep WP-F |
| Verify & Handoff | COMPLETE (engineering) | 629+3+0; OpenAPI 101/98; parity matrix; BE→FE handoff; preservation bundles |

Phase 01B BE-scope: **READY FOR REVIEW** — không còn defect correction nào thuộc BE chưa xử lý ngoài BLOCKED_BY_POLICY.

## WP-D — Finding verdicts (BE-side, `181ebd2` + live 8775)

| ID | Verdict | Căn cứ |
|---|---|---|
| G-CONV-01 (Conversation API absent) | **OUT_OF_SCOPE** (Slice05) | Không có Conversation Engine trong canonical BE; Slice05 `ac59ea3` track riêng. FE giữ boundary composer-submit (theo FE report §9). |
| G-STUDIO-01 (0 project thật) | **FIXED_PENDING_REVIEW** | MỚI `POST /studio/project` 201 live-verified 8775 (`video_id project-*`, persist, idempotent). FE re-verify thay dead probe (FE-owned). |
| G-RESTART-01 (restart silent no-op) | **FIXED_VERIFIED** | Live 8774: stop→wait-stop→restart→queued→run thật; budget→RESTART_BUDGET_EXHAUSTED; suite `test_be_slice_abc` 7 passed. Chờ Reviewer accept (không tự ACCEPTED). |
| G-HIST-500 | **STALE_EVIDENCE** | Live 8775: `GET /threads/history?publication_id=xxx&render_id=yyy` → **200 honest-empty** (không 500). FE report từ baseline cũ. FE re-probe xác nhận. |
| G-TOPROJ-500 | **FIXED_PENDING_REVIEW** | Code: duplicate/invalid → **409** (`research_to_project`), không 500; suite cover. Live 8775 chỉ probe được schema-422 (payload test thiếu field — đúng fail-closed). FE re-probe với payload thật. |
| G-ACTOR-01 (`@` verify_actor) | **FIXED_PENDING_REVIEW** | Normalize 2 vế (router + fake); suite `test_be_slice_c` 3 dạng owner. Live publish cần approval+tab (dry-run default) — FE re-probe. |
| G-LIB-01 (không GET /library) | **STALE_EVIDENCE** | Live 8775: `GET /library/assets` → **200**, `/library/collections` → 200; router `prefix=/library` 7 GET read-only (`routers/library.py`). FE report từ baseline cũ. FE re-probe. |
| G-KNOW-01 | **BLOCKED_BY_POLICY** | Không có Knowledge API trong canonical BE (ngoài scope 01B; no second engine). Mở = PO decision. |
| G-PROJ-01 | **FIXED_PENDING_REVIEW** (một phần) | Projects-compat 5 EP COMPLETED WITH CONDITIONS (matrix-15); campaign-project scope thuộc PO decision. FE re-probe. |
| INT-BE-02 (`proc.stdout=None`) | **FIXED (real correction `8afe555`, chờ review)** — verdict FIXED_VERIFIED trước đó SAI (grep 0 hit không phải evidence; `desktop/backend.py:117` crash thật với stdout=None, Reviewer xác minh byte-identical 4 revisions). Fix: null-safe `(proc.stdout or "")` tại desktop `run_cli` + media_intel probe/keyframe/git-sha; regression `test_int_be_02_stdout_none.py` 3 tests (22 passed cùng desktop suites). Severity latent LOW, không mở rộng refactor. |
| MD-01 (production migration) | **BLOCKED_BY_POLICY** | BE-B-001 rehearsal PASS, apply production = AMBER-2 cần user duyệt. |
| MD-02 (STT model) | **BLOCKED_BY_POLICY** | `MODEL_MISSING` fail-closed; tải model = PO decision (decision package sẵn). |
| MD-03 (diarization scope) | **BLOCKED_BY_POLICY** | Như MD-02. |
| MD-04 (yt-dlp H4) | **BLOCKED_BY_POLICY** | Network acquisition cần opt-in + approval. |
| MD-05 (VLM/paid) | **BLOCKED_BY_POLICY** | DENIED mặc định; auto-run cấm. |
| MD-06 (single-instance) | **DEFERRED** (opt-in sẵn) | Proposal + `MIRO_BE_SINGLE_INSTANCE=1` default-off; multi-process lock = deployment-level. |
| MD-07 (permission retention) | **BLOCKED_BY_POLICY** | PO decision. |
| MD-08 (remote auth) | **BLOCKED_BY_POLICY** | localhost-only giữ nguyên; LAN/authN cần security review + PO. |
| F-RVW-10 (multi-process lock) | **DEFERRED** (honest OPEN) | In-process lock DONE; cross-process = MD-06 deployment-level. Không che giấu. |

Live-verify 8775 (2026-11-30): `/health` 200 · `/library/assets` 200 · `/library/collections` 200 · `/threads/history` (id lạ) 200 honest-empty · `/studio/project` (id lạ) 404 envelope · `POST /studio/project` 201 · `POST /research/search` 200 `metadata_only` · `POST /tasks/{id}/restart` (id lạ) 404 `TASK_NOT_FOUND` · `/knowledge`, `/projects` 404 (không có API — đúng G-KNOW-01/G-PROJ-01 scope).

## Không mở trong batch này

Live publish/WRITE, egress, STT/VLM/paid, migration production, remote-auth, Slice05 merge, DeerFlow, FE edits, push/merge production, force push.
