# MIRO BE Phase 01B — Engineering Ledger (Wave 00 baseline)

- Baseline commit: `5767dc5` (audit consolidation + đính chính)
- Snapshot audit đã push: `3cbb937`
- Commits chưa push: `7fad4ec`, `5767dc5`
- Branch: `ui/port-prototype-v2`
- Audit ref: `docs/verify/backend-phase01-audit.md` (45 caps, 88 EP, 16 issues P0×5/P1×8/P2×3)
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

## Runtime allocation

| Phiên | MIRO_BE_DB_DIR | Ghi chú |
|---|---|---|
| BE-A/B/C/D/E test | `%TEMP%\miro-be-<workstream>\var` | Không dùng `C:\Miro\var` thật |

## Next

- Wave 00: subagents xác nhận baseline + protected assets + patch plan.
- Wave 01: stabilize (P0 runtime isolation, store split rehearsal, journal dedupe characterization).
- Reviewer (phiên riêng của user) review AMBER-1 trước integrate.
