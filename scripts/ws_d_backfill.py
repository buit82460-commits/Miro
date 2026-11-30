"""Workstream D historical backfill P0-P5 -> canonical coord history-index.jsonl.

Idempotent: skips events already present (match by backfill_id).
Run: python scripts/ws_d_backfill.py [--dry-run]
"""
import json, os, sys, time
from pathlib import Path

COORD = Path(os.environ.get("MIRO_COORD_DIR", r"C:\Miro\var\coord"))
IDX = COORD / "history-index.jsonl"
NOW = time.time()

P = []
def ev(backfill_id, kind, summary, refs=None, extra=None):
    d = {"event": "backfill", "backfill_id": backfill_id, "kind": kind,
         "summary": summary, "refs": refs or [], "backfilled_at": NOW,
         "provenance": "reconstructed"}
    if extra: d.update(extra)
    P.append(d)

# P0 milestones / baselines
ev("P0-miro-be-accept", "milestone", "BE accepted correction baseline bf930d2 (629 passed, 3 skipped)",
   ["docs/verify/verify-foundation.md"], {"revision": "bf930d2", "status": "ACCEPTED"})
ev("P0-miro-be-successor", "milestone", "BE engineering successor 181ebd2 awaiting independent review (NOT auto-accepted)",
   ["docs/verify/verify-foundation.md"], {"revision": "181ebd2", "status": "PROPOSED"})
ev("P0-miro-fe-c3fd1ac", "milestone", "FE c3fd1ac typecheck PASS, 81/81 pages build, 14/14 routes 200, verdict PARTIAL",
   ["docs/verify/verify-foundation.md"], {"revision": "c3fd1ac", "status": "PROPOSED"})
ev("P0-slice04", "milestone", "Slice 04 Product Integration & Implementation Closeout in progress",
   ["Master Roadmap"], {"status": "IN_PROGRESS"})
ev("P0-slice05", "milestone", "Slice 05 P0/P1 implementation on branch slice05/p0-p1 (separate)",
   [], {"branch": "slice05/p0-p1", "status": "IN_PROGRESS"})
# P1 decisions
ev("P1-rea-mat", "decision", "REA-MAT hard law: all browser ops via Browser Gateway; direct snapshot/click = BYPASS_DENIED",
   ["AGENTS.md", "miro/browser/gateway.py"], {"status": "CURRENT"})
ev("P1-rea-media", "decision", "REA-MEDIA hard law: all media analysis via miro/media_intel only",
   ["AGENTS.md"], {"status": "CURRENT"})
ev("P1-one-adapter", "decision", "One platform = one maintained adapter; no per-batch scripts",
   ["docs/PLATFORM_RUNBOOK.md"], {"status": "CURRENT"})
ev("P1-dryrun", "decision", "Dry-run default; real post needs approval bound fingerprint+revision; UNKNOWN never replayed",
   ["AGENTS.md"], {"status": "CURRENT"})
# P2 capabilities
ev("P2-inventory", "knowledge", "Miro 166-cap inventory reconciled (d188970); DeerFlow Atlas 173 caps research-only snapshot 5f513a64, 161/173 reuse-capable",
   ["docs/research/miro-capability-inventory/", "repos/_research/deer-flow/05-CAPABILITIES/capabilities.jsonl"],
   {"status": "CURRENT"})
ev("P2-poc", "knowledge", "DeerFlow PoC A-E all PASS; gaps in 0116/0108/0141 + F-PROD-01 + env limits (symlink, sandbox pip, live creds)",
   ["repos/_research/deer-flow/22-CLOSEOUT/"], {"status": "CURRENT"})
# P3 pending/blocked
ev("P3-unknown-10k", "task", "10k+ unclassified uncommitted files reported; ownership undetermined; do NOT git add -A",
   [], {"state": "PENDING", "blocker": "ownership-unknown"})
ev("P3-be-phase01b", "task", "BE Phase 01B not closed per latest info; verify before concluding",
   ["docs/verify/verify-foundation.md"], {"state": "PENDING"})
ev("P3-deerflow-prod", "task", "DeerFlow production integration + Slice05 prod integration OUT OF SCOPE for WS-D",
   [], {"state": "DEFERRED"})
# P4 research assets
ev("P4-assets", "knowledge", "Research assets preserved: DeerFlow Atlas, Automation Workflow, Creative Workflow, Technology Solution Map",
   ["repos/_research/"], {"status": "CURRENT"})
# P5 lessons
ev("P5-push-policy", "lesson", "Never push without explicit user/Checker approval (prior push without request was flagged)",
   [], {"status": "CURRENT"})
ev("P5-baben", "lesson", "docs/ba-ben/ is off-stream: never git add/commit/push; A/B/C slots required",
   ["AGENTS.md"], {"status": "CURRENT"})

def main():
    dry = "--dry-run" in sys.argv
    COORD.mkdir(parents=True, exist_ok=True)
    have = set()
    if IDX.exists():
        for line in IDX.read_text(encoding="utf-8").splitlines():
            try: have.add(json.loads(line).get("backfill_id"))
            except ValueError: pass
    new = [e for e in P if e["backfill_id"] not in have]
    if dry:
        print(f"would append {len(new)}/{len(P)}")
        return
    with open(IDX, "a", encoding="utf-8") as f:
        for e in new:
            f.write(json.dumps(e, ensure_ascii=False) + "\n")
    print(f"appended {len(new)}, skipped {len(P)-len(new)} (idempotent)")

if __name__ == "__main__":
    main()
