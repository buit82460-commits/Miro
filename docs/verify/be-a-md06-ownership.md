# MD-06 — Single-instance ownership: proposal + authority boundary (BE-A)

- Status: `miro/runtime/ownership.py` implemented + opt-in wired in `main.py`
  lifespan; default boot unchanged. Tests: 4 in
  `tests/test_be_closeout_mc_batch.py` (off-no-lock, opt-in busy, distinct
  vars, threaded timeout). Full decision (enforce-by-default vs scope-single)
  needs PO approval — this doc is NOT that approval.
- Enforcement available today (opt-in): `MIRO_BE_SINGLE_INSTANCE=1` ->
  startup acquires `<var>/be-instance.lock` via `DispatchLock` (bounded 5s)
  and holds it for process lifetime; second BE fail-closed at boot with
  `DISPATCH_LOCK_BUSY`; stale lock from a dead process releases via OS;
  released on lifespan shutdown.
- Default (env unset): `{"enforced": False}` recorded on
  `app.state.instance_ownership`; zero behaviour change; F-RVW-10 stays OPEN.
- Authority boundary:
  - Owner of the decision: PO (MD-06 row: enforce lock vs scope single).
  - Owner of the primitive: BE-A (`miro/runtime/ownership.py` + lifespan
    wiring + tests). No other agent modifies boot gating without BE-A review.
  - Explicitly NOT built: distributed scheduler — no leader election, no
    cross-host fencing, no shared-filesystem semantics. Two hosts sharing one
    var dir remains unsupported even with env=1.
  - Preconditions for enforce-by-default: (1) full suite green with env=1 on
    both worktrees; (2) launcher sets/clears the env explicitly per install;
    (3) runbook documents DISPATCH_LOCK_BUSY recovery (check for live BE,
    never delete the lock — OS releases it).
- Residual risk accepted by design: in-process `threading.Lock` (day-plan)
  and sqlite WAL cover one process only; cross-process same-var writers
  other than BE (scripts, tools) bypass this lock entirely.
