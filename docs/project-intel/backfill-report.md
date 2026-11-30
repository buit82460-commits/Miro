# Workstream D — Historical Backfill Report (P0–P5)

Script: `scripts/ws_d_backfill.py` (idempotent: rerun append 0 — đã kiểm chứng 17/17 → 0).

## Sources đã khảo sát (TEAM D inventory)

- Git log worktree (~15 commits gần nhất: DeerFlow closeout, FE parity).
- `docs/verify/verify-foundation.md`, `verify-threads-loop.md` (baselines, verdicts).
- `docs/research/miro-capability-inventory/`, DeerFlow `05-CAPABILITIES/capabilities.jsonl` (173 caps).
- `repos/_research/deer-flow/22-CLOSEOUT/` (coverage, reuse matrix, PoC A–E).
- `AGENTS.md`, `docs/PLATFORM_RUNBOOK.md` (decisions còn hiệu lực).
- `Master Roadmap` concept (Slice 04/05) — link logic, không copy.

## Đã phục hồi: 17 events

- P0 milestones (5): BE bf930d2 ACCEPTED, 181ebd2 PROPOSED (không tự nâng), FE c3fd1ac PROPOSED/PARTIAL, Slice 04 IN_PROGRESS, Slice 05 IN_PROGRESS.
- P1 decisions (4): REA-MẮT, REA-MEDIA, 1-adapter, dry-run/UNKNOWN — status CURRENT.
- P2 knowledge (2): inventory 166 + DeerFlow 173 research-only, PoC A–E PASS + gaps.
- P3 tasks (3): 10k+ files PENDING (ownership unknown), BE 01B PENDING, DeerFlow/Slice05-prod DEFERRED.
- P4 assets (1), P5 lessons (2): no-push-without-approval, ba-ben off-stream.

## UNKNOWN / chưa truy cập

- Event-time chi tiết từng milestone cũ (chỉ có revision, không dựng ngày).
- ChatGPT trao đổi lưu trong repo (chưa đọc nội dung — ngoài scope backfill seed).
- Dubtool/JARVIS provenance chi tiết (chỉ link concept).
- Số lượng files 10k+ lấy từ snapshot Product Owner, chưa đếm lại.
