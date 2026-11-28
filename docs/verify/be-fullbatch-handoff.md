# FULL BATCH Handoff — Wave 03 Capability Completion (Lead tự hoàn tất)

- Baseline: `5767dc5` · Review ref: `docs/verify/be-phase01b-review.md` + re-review R1–R6.
- Không production migration, không tải model, không egress mới, không VLM/paid,
  không sửa FE, không đụng `docs/ba-ben/`. Test DB `%TEMP%\miro-be-fullbatch\var`.
- Production DB chỉ đọc (mode=ro) khi đối chiếu request_id.

## 1. Patch đã verify trong batch này (working tree → commit)

| Patch | File | Nội dung | Risk |
|---|---|---|---|
| BE-C2 match relocation | `threads/worker.py`, `adapters/threads.py` (run_reconcile fix arg + import từ `miro.eye.threads`), `publisher.py` (match_eye_records → shim) | F-RVW-05 CLOSED + F-RVW-06b fixed: shortcode vào known_ids (không phải want_text) | AMBER-1 |
| BE-C2 journal merge | `adapters/core.py` (merge giữ text_sha256 + `import json` còn thiếu) | F-RVW-06a fixed: journal submitted giữ fingerprint, không raw text | AMBER-1 |
| BE-D3 wiring | `research/media_provider.py` (fetch tab-separated + evidence đồng nhất), `agent/executor.py` (honest stub note) | fetch parse-fragility + honest-empty labels | GREEN |
| BE-D2b studio | `routers/studio.py` (+3 routes → 34), `studio/handlers.py` (timeline/canvas persist) | mount + restart-safe | GREEN |
| BE-A3 readiness | `routers/health.py` (readiness gaps) | standalone readiness | GREEN |
| BE-B3 conflict | `storage/registry.py` (`detect_legacy_conflicts`) | conflict report trước migrate | AMBER-1 |
| Contracts | `contracts/research.json` (readiness fix) | document đúng provider | GREEN |
| Antigravity | `be-antigravity-handoff.md` §9 action mapping + §10 readiness matrix | handoff FE mới | docs |

## 2. F-RVW-05/06 — CLOSED trong batch

- F-RVW-05: `match_eye_records` về `miro.eye.threads` (home mắt trọn vẹn: collect + match);
  `publisher.py` giữ shim compat; callers (`adapters/threads.py`, `worker.py`) cập nhật.
- F-RVW-06a journal overwrite: root cause = `atomic_save` overwrite toàn bộ claim
  + thiếu `import json` làm merge fallback nuốt NameError. Fix: merge giữ `text_sha256`;
  test `test_core_journal_unified_text_sha256_no_raw_text` PASS.
- F-RVW-06b `run_reconcile` sai arg: fix shortcode → `known_ids`, `want_tag=""`;
  `want_text` (param chết S5) không truyền nữa.
- F-RVW-06c caption lax/strict: giữ nguyên semantics từng path (document, không unify ép).

## 3. Verify

- 74 passed (characterization + contracts + threads + publisher + agent + research +
  tasks + connections) + 30 passed (studio + media + slice04) = **104 passed, 2 skipped**.
- Production DB không ghi (test trên TEMP; production chỉ đọc ro).

## 4. HOLD / AMBER-2 (chờ user, không chặn batch)

- BE-B-001 production migration (conflict report sẵn, chờ duyệt apply).
- STT model download + yt-dlp egress + diarization phase 2 + VLM (giữ DENIED).
- Day-plan lock liên tiến trình, PermissionStore volatility, retention policy.
- 3 studio routes mới cần contract update (BE-E follow-up).
