# MIRO BE Phase 01B — Engineering Ledger (Wave 00 baseline)

- Baseline commit: `5767dc5` (audit consolidation + đính chính)
- Snapshot audit đã push: `3cbb937`
- Commits chưa push: `7fad4ec`, `5767dc5`
- Branch: `ui/port-prototype-v2`
- Audit ref: `docs/verify/backend-phase01-audit.md` (45 caps, 88 EP Wave 00 baseline —
  SUPERSEDED bởi MC-13 recount 2026-11-28: 100 EP, `be-antigravity-handoff.md` §10;
  16 issues P0×5/P1×8/P2×3).
- Runtime isolation: BE work dùng `MIRO_BE_DB_DIR` / `MIRO_THREADS_BASE` / `MIRO_THREADS_ATTEMPTS` trỏ sang thư mục cách ly; KHÔNG ghi `C:\Miro\var\*.db` production, KHÔNG dùng profile/browser thật, KHÔNG live publish.
- `docs/ba-ben/`: KHÔNG add/commit/push.

## Patch register

| Patch ID | Workstream | Owner | Risk | Status | Baseline | Candidate | Review |
|---|---|---|---|---|---|---|---|
| BE-P0-01 | BE-A | BE-A | GREEN | CANDIDATE | 5767dc5 | — | — |
| BE-P0-02 | BE-A/B | BE-A+BE-B | AMBER-1 | CANDIDATE | 5767dc5 | — | — |
| BE-P0-03 | BE-C | BE-C | AMBER-1 | CANDIDATE | 5767dc5 | — | — |
| BE-P1-EYE | BE-C | BE-C | AMBER-1 | CANDIDATE | 5767dc5 | — | — |
| BE-P1-MEDIA | BE-D | BE-D | GREEN | CANDIDATE | 5767dc5 | — | — |
| BE-P1-CONTRACT | BE-E | BE-E | GREEN | CANDIDATE | 5767dc5 | — | — |

Patch ID chi tiết do Main Lead cấp khi subagent bàn giao handoff (BE-A-xxx, BE-B-xxx...).

## Integrated

- `1b0805f` BE-A-001 GREEN (INTEGRATED): tasks.db + lease.db honour `MIRO_BE_DB_DIR`
  (backward-compatible, default `C:\Miro\var`), lifespan close TaskStore.
  Verify: import OK, `test_tasks.py + test_tasks_m3.py` 14 passed (DB cách ly
  `%TEMP%\miro-be-lead-verify\var`, không ghi production). Chưa push (chờ Checker).
- BE-B-001 AMBER-1 (PATCH_READY, chờ Reviewer): unify Render/PublicationStore +
  WAL/timeout; rehearsal cách ly PASS (2 renders + 225 pubs migrate, replay/409/
  restart đúng). Handoff: `docs/verify/be-b-handoff.md` (đã commit cùng 1b0805f).
  **Chưa apply code** — candidate cho phiên Reviewer.
- BE-D WIP (unstaged, chưa bàn giao chính thức): docstring media gate
  (`publisher.py`) khớp `_media_gate` thật + label keyword-prototype/NullProvider.
  Để BE-D tự verify + handoff rồi Lead integrate.

## Integrated Wave 02 (continuation, chưa push — chờ Checker/Reviewer)

- `85579f0` BE-A-002 GREEN (F-RVW-01 CLOSED): `create_app` honour `MIRO_BE_DB_DIR`;
  lifespan close threads_services + flush audit; `MIRO_STUDIO_ROOT`,
  `MIRO_REA_VIDEO_REPO`, `MIRO_DUBTOOL_ROOT` env. Quét 32 hardcode: còn lại đều
  đã có env hoặc là provenance/default tương thích. Verify 81+34 passed, prod DB nguyên.
- `788c4f6` BE-B-001 ISOLATED (AMBER-1 code, chưa production migration):
  unify 1 nơi init + inject routers + WAL/timeout + `MIRO_BE_MIGRATE_STORES=1`
  explicit (default startup KHÔNG đụng legacy); `_persist` log+metric.
  Rehearsal PASS; production sha256 khớp. **Apply production = AMBER-2, cần user duyệt.**
- `cb4760b` BE-C-001 AMBER-1 ISOLATED: journal/core ủy thác publisher
  (giữ spec.platform semantics, drift tag/fingerprint document giữ nguyên);
  eye home `miro/eye/threads.py` + shim compat; 16 characterization tests.
  131 passed. Không đổi semantics, không mở WRITE.
- `b3eb9a2` BE-D2 + BE-E2: F-RVW-02 CLOSED (giữ 422-sớm — 61 tasks + 83 pubs +
  FE/BE consumers đều khớp); STT proposal (chờ duyệt, chưa tải);
  F-RVW-03 document 409-permission; handoff Antigravity C3/C9;
  contracts research/schedule mới; registry 14 passed + regression 64 passed.

## Integrated Wave 03 — Full Batch (chưa push — chờ Checker/Reviewer)

- `5abee84` Full Batch: F-RVW-05 CLOSED (match_eye_records về `miro.eye.threads`,
  publisher giữ shim; callers cập nhật) — trừ journal merge còn thiếu import;
  F-RVW-06b fixed (run_reconcile shortcode → known_ids); studio 34 routes +
  persist; research/agent wiring; conflict detection; antigravity mapping.
  Verify 104 passed.
- `73af5ed` journal merge fix: `atomic_save` overwrite → merge giữ `text_sha256`
  (F-RVW-06a) + bổ sung `import json` còn thiếu — 18 passed followup.
- `3ea5f12` test fix: dispatch_window import via importlib (tránh shadowing
  `miro.desktop/__init__`) — 18 passed.
- Handoff: `docs/verify/be-fullbatch-handoff.md` (§1–4: patch list, F-RVW-05/06
  closed, verify, HOLD/AMBER-2).

- `62bc0cf` BE-D-01/02/03 GREEN (INTEGRATED): docstring publisher khớp gate +
  label keyword-prototype/NullProvider + request_id pattern 18 studio schema.
  Verify: 52 passed 2 skipped (~106s, DB cách ly). Gate trung thực:
  STT BLOCKED/MODEL_MISSING, VLM DENIED mặc định, 6 HOLD (H1–H6) trong handoff.
  Chưa push (chờ Checker).
- BE-E-01/02/03 GREEN (`94e21ff` INTEGRATED): envelope thống nhất
  additive (legacy detail byte-identical) + remote_id + events pagination +
  contracts threads/tasks/studio.json + 11 contract tests passed.
  Regression threads/publisher/tasks/research/connections 44+13 passed.
  Mismatch: C1/C2/C7/C8/C10 đóng; C3/C9 + P0 WRITE/zero-auth/SPLIT mở → Antigravity.

## Runtime allocation

| Phiên | MIRO_BE_DB_DIR | Ghi chú |
|---|---|---|
| BE-A/B/C/D/E test | `%TEMP%\miro-be-<workstream>\var` | Không dùng `C:\Miro\var` thật |

## Next

- Wave 00: subagents xác nhận baseline + protected assets + patch plan.
- Wave 01: stabilize (P0 runtime isolation, store split rehearsal, journal dedupe characterization).
- Reviewer (phiên riêng của user) review AMBER-1 trước integrate.
