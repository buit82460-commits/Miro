# Bidirectional Integration PoC Report (§8 Closeout)

- Date: 2026-11-30 | Lab: `C:\Miro\repos\_research\deer-flow\23-POC-LAB\` | Scripts + logs: `23-POC-LAB\*.py`, `23-POC-LAB\logs\`
- Snapshot: DeerFlow `5f513a64` (verified `git rev-parse HEAD` = `5f513a64ace...`) — canonical NOT modified
- Venv: `C:\Miro\repos\_research\deer-flow\_env\venv-df\Scripts\python.exe` (Python 3.12.6, deerflow-harness 2.3.0-dev + extension-api 0.2.13 as **site-packages copies, NOT editable**)
- Miro canonical: untouched (all PoC B reads via `sys.path` import only; PoC E mutated a lab copy only, verified canonical sha unchanged `e1fe14e65a278961`)

## Verdict table

| PoC | Result | Evidence |
|---|---|---|
| A Embedded Harness | **PASS 6/6** | `logs/poc_a.log` — import harness + ext-api, config attrs, knowledge-scope canon, schedules pure fns, resolve_class LocalSandboxProvider |
| B Direct Miro capability | **PASS 3/3** | `logs/poc_b.log` — REAL `miro.scheduling.schedule.build_day_plan` imported/executed, wrapped as extension-api `ModelTool`, host-sim invoked, structured result `{plan_date, slot_count, slots[]}` |
| C Independent Component | **PASS 4/4** | `logs/poc_c.log` — C1 scheduler pure fns, C2 knowledge/memory scope-gate, C3 FTS5 retrieval module, C4 middleware pure |
| D Shared Runtime | **PASS 7/7** | `logs/poc_d.log` + `logs/pip_check.txt` — pip-check, event loop, config, multi-instance deterministic, cancellation, typed failure propagation, ownership model |
| E Linked Development | **PASS 3/3** | `logs/poc_e.log` + `linked-dev/` — venv confirmed COPY (same content `e1fe14e6…`, import path = site-packages), disposable-copy mutate→reload v1→v2 OK, canonical clean |

## Notes / limitations (honest)

1. **PoC A/C initial FAILs were my wrong input shapes, not product bugs**: `parse_interval_seconds` takes `{"every_seconds": N}` (not `interval_seconds`); `KnowledgeScope` requires `{version:1, mode:...}`; `pauses_unschedulable` needs `(type, status∈{enabled,running}, error)` semantics; middleware module is `input_sanitization_middleware`. All fixed by reading source; final runs green.
2. **PoC E stale-bytecode trap**: two rewrites within the same second reused `.pyc` under same module name — fixed with distinct module names + 1.1s mtime bump. Lesson for linked-dev: use editable install or restart, never same-second re-exec.
3. **pip check (D1)**: 21 missing optional deps in venv (agent-client-protocol, agent-sandbox, bs4, ddgs, dotenv, e2b, exa-py, firecrawl, …). Pure/read-only paths used here do NOT need them; any PoC touching sandbox-remote/models/providers would be BLOCKED until installed. Recorded as constraint, not failure.
4. **PoC B fixture scope**: synthetic principal/args are fixture (marked in script); the *implementation under test is REAL Miro code* (`apps/backend/src/miro/scheduling/schedule.py`). No Miro DB/service touched — pure function only.
5. **No worktree needed**: PoC E used a disposable file-copy in lab instead of a git worktree (lighter, same semantics: mutate disposable → reload → verify). No push, no canonical write. Worktree path remains available if code-owner wants a real editable loop.
6. **Scope**: read-only + pure-function level. No Gateway boot, no live run, no network. E2E (real extension host process loading a real Miro service) is future work — contracts used (`ModelTool`, `ToolContext`, `ExtensionPrincipal`, `ActionContext`/`BackendAction`) are the real extension-api surface.
