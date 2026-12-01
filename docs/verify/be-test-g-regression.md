# BE-TEST-G — Independent Regression Report

- Workdir (candidate): `C:\Users\Admin\.local\share\opencode\worktree\6cef47\be-closeout`
- Commit: `87b9bc9` (clean, no code changes, no push, no production touch)
- Env: `MIRO_BE_DB_DIR=%TEMP%\be-test-g\var` + `MIRO_STUDIO_ROOT=%TEMP%\be-test-g\studio`
- Date (UTC): 2026-11-29

## 1. Per-file regression results (each file run standalone)

| File | Result |
|---|---|
| test_be_c3_followup.py | **16 passed** |
| test_schedule_wiring.py | **6 passed** |
| test_threads_publish_http.py | **3 passed** |
| test_bee_01b_contracts.py | **19 passed** |
| test_registry_persist.py | **3 passed** |
| test_be_b_mc030518.py | **5 passed** |
| test_be_d2_mc06.py | **3 passed** |
| test_be_closeout_mc_batch.py | **12 passed** |
| test_be_d1_stt_mc09.py | **7 passed** |
| **Total** | **74 passed, 0 failed** |

## 2. Combined-run order dependence (known issue, reproduced)

- All 9 files in one invocation: **2 failed, 72 passed** —
  both failures in `test_bee_01b_contracts.py`
  (`test_envelope_http_exception_additive`: 500 vs 404;
  `test_c2_publish_response_carries_remote_id`: 500 vs 201).
- Bisected: `test_threads_publish_http.py` **before** `test_bee_01b_contracts.py`
  → 2 failed, 20 passed. Reversed order → **22 passed**.
- Conclusion: **order-dependent shared-state interference** between
  `test_threads_publish_http` and `test_bee_01b_contracts`; each file is
  green standalone. The candidate commit message already notes a
  "threads_publish_http order-dependent fix" — the interference in the
  threads-first order persists. NOT a per-file regression.

## 3. Public imports smoke

- Without `PYTHONPATH=src`: `ModuleNotFoundError: No module named 'miro'`
  (expected — `src/` layout, pytest config supplies the path).
- With `PYTHONPATH=src`:
  `import miro.main, miro.desktop, miro.connections, miro.platforms, miro.library, miro.scheduling, miro.research, miro.studio` → **ALL-OK, 0 failures**.

## 4. MC-01..MC-20 spot evidence (grep line refs, no re-implementation)

- **409 guard code path**: `src/miro/routers/publisher.py:60-67` —
  `get_publication` raises `HTTPException(409_CONFLICT, code=MIGRATION_REQUIRED)`
  when canonical store is empty and `migration_status()` reports
  `migration_required` (comment cites BE-B-004). Same 409 pattern also in
  `routers/desktop.py:87`, `routers/projects.py:107`, `routers/renders.py:40/54/61`.
- **rowcount return (MC-03)**: `src/miro/storage/registry.py:333,375-376,417-418` —
  `out[...]["inserted"] += cur.rowcount` gated on `cur.rowcount > 0`
  (comment: "counts are REAL inserts (cursor.rowcount), not len(rows)").
- **MIRO_STT_MODEL consumer (MC-09)**: `src/miro/studio/pipeline.py:50,257,262` —
  `_stt_config()` reads `os.environ.get("MIRO_STT_MODEL")` with default;
  comment explicitly tags MC-09.
- **var_dir threading**: `src/miro/main.py:126,198` —
  `var = Path(os.environ.get("MIRO_BE_DB_DIR", r"C:\Miro\var"))` in both
  app factory and `_init_threads_state()` (`main.py:187-198`), so threads
  state/audit honours the isolated var dir.
- **MedianIntelProvider wiring**: **NOT FOUND** under that exact name —
  `Select-String "MedianIntel"` across `src/` returns no hits;
  `src/miro/research/providers.py` defines only `ResearchProvider` (Protocol).
  Only `np.median` usage found (`media_intel/__init__.py:1240` tempo calc).
  If the provider exists under a different name, the MC-20/MC-closeout mapping
  should state the real symbol — flagging as unverified-by-name.
- **warning field (MC-06)**: `tests/test_be_d2_mc06.py:26-38`
  (`test_mc06_render_without_flags_has_no_warning`,
  `test_mc06_render_burn_overlays_ignored_with_warning` asserts
  `"warning" in out and "/render/final" in out["warning"]`).
- **contracts / 100-EP claim**: `tests/test_bee_01b_contracts.py:5,138` loads
  `contracts/{threads,tasks,studio,publisher,render,research,schedule}.json`
  (7 contract files). No literal "100" assertion found in either
  `test_bee_01b_contracts.py` or `test_be_closeout_mc_batch.py` via grep;
  the "100 EP" figure lives in commit/doc claims, not in a test assert —
  consistent with the live count below (97 paths).

## 5. Live OpenAPI vs 100-EP claim

- `http://127.0.0.1:8771/openapi.json` → **97 paths**.
- Claim "100 EP" vs live **97 paths** → short by 3 (or the claim counts
  method+path endpoint pairs rather than unique paths — either way the
  claim does not equal the live path count; recommend recount or reword
  to "97 paths").

## Verdict

- 9/9 target files green standalone (74/74). No code changes made.
- One real follow-up: threads-first ordering still breaks 2 contract tests
  (shared-state isolation), and the 100-EP claim overstates the live 97-path
  OpenAPI by 3.
