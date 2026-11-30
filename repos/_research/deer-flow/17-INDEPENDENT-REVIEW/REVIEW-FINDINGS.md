# INDEPENDENT REVIEW — Coverage Auditor Findings

- Role: Coverage Auditor + Independent Reviewer, DEERFLOW MASTER SYSTEM ATLAS Phase 08. Read-only; no code/Atlas edits outside this file.
- Snapshot verified: `C:\Miro\repos\deer-flow @ 5f513a64ace8da64278fc3f6592024cfce7f960e` (`git rev-parse HEAD` = `5f513a64…`, matches Atlas claim).
- Workdir Atlas: `C:\Miro\repos\_research\deer-flow\`.
- Method: machine reconciliation (counts below are my own script runs, UTF-16 read for `tracked-files.txt` which is UTF-16) + source spot-checks via grep/read on the snapshot tree. WS reports and `capabilities.jsonl` evidence strings were treated as claims, not proof.

## 1. Reconciliation (my counts)

| Check | Result |
|---|---|
| `tracked-files.txt` lines | 4829 (UTF-16; naive UTF-8 read fails with `0xff` BOM — tooling note, not a data error) |
| `files.jsonl` lines | 4829; `tracked − files.jsonl = 0`, `files.jsonl − tracked = 0` |
| `symbols.jsonl` lines | 54647; distinct files with symbols = 3012; `symfiles − files.jsonl = 0` |
| `entry-points.jsonl` lines | 226; distinct files = 146; `epfiles − files.jsonl = 0` |
| `evidence-files.json` keys | 698; all in tracked (`evidence − tracked = 0`); **145 keys not in symfiles** — all are non-code files (`.md`, `.yaml`, `AGENTS.md`, `__init__.py` empties, guides) → expected, not a gap |
| `symbols in READ files` | **13804 / 54647 = 25.3%** — exactly reproduces the Atlas "ANALYZED ~13.804 (25,3%)" figure |
| `capabilities.jsonl` lines | 89; key is `capability_id` (not `id`); `DF-CAP-0001…0089` contiguous, **no gaps, no dupes** |
| `capability evidence_status` | 86 × STATIC_TRACED, 2 × DOC_ONLY, 1 × BLOCKED — matches COVERAGE-REPORT §1 |
| WS report files | 22 files, WS01–WS11 + WS13–WS23, no WS12 — matches Atlas claim (WS12 never existed as a file) |
| `INDEXED = 3198` claim vs symfiles 3012 | **186-file delta**: 3198 files parsed (2554 py + 644 ts/tsx) but only 3012 yielded ≥1 symbol → ~186 parsed-but-empty files (re-exports, type barrels, `__init__.py`). Benign but unacknowledged |

## 2. Spot-checks (12 claims opened in source)

| # | Claim | Verdict |
|---|---|---|
| S1 | `make_lead_agent` entry exists | **CONFIRMED** — `backend/packages/harness/deerflow/agents/lead_agent/agent.py:882 `make_lead_agent`, `:887 assemble_lead_agent`, plus `_make_lead_agent:934`, `_complete_assembly:944`, `LeadAgentAssembly:99`. Wiring to `backend/langgraph.json` manifest (WS01 Q1) was NOT re-verified by me — stays as WS22 verdict, not mine |
| S2 | plugins-only loading / `STARTUP_ONLY_FIELDS` + `reload_boundary` enforcement | **NOT FOUND — see F-AUD-03**. `Select-String 'STARTUP_ONLY*'` over all of `backend/**/*.py` returns zero hits; `reload_boundary` zero hits; `extensions/loader.py` mentions only the `plugins:` config list. Whatever WS03/WS22 meant by these names, the literal enforcement symbol does not exist under that name |
| S3 | 8 sandbox providers | **CONFIRMED WITH NUANCE — see F-AUD-04**. `community/` has exactly 7 sandbox dirs (`aio_sandbox` 11 files, `boxd_sandbox` 5, `boxlite` 5, `e2b_sandbox` 4, `opensandbox` 5, `tenki` 4, `vefaas_sandbox` 5) + `sandbox/local/LocalSandboxProvider` (`local_sandbox_provider.py:36`, subclass of `SandboxProvider` in `sandbox_provider.py:18`) = 8 total iff local counts. No central registry literal found in `sandbox_provider.py` (only `get_sandbox_provider`/`get_initialized_sandbox_provider`) |
| S4 | Credential encryption = Fernet (multi-instance) | **CONFIRMED** — `config/credentials_key.py:33 `from cryptography.fernet import Fernet, InvalidToken, MultiFernet`, `:41 CIPHERTEXT_PREFIX = "fernet:v2:"`, `:42 LEGACY…v1`, key-pattern validation `:46–73` |
| S5 | MCP OAuth 2 flows | **CONFIRMED (existence), SIMPLIFICATION flagged — see F-AUD-05**. `mcp/oauth.py:101 OAuthTokenManager`, `mcp/oauth_store.py:161 McpOAuthTokenStore` (+ `McpOAuthTokenKey:59`, fingerprints `:136/:148`), `mcp/browser_oauth.py` 238 lines (`mcp_client_factory:82`, `browser_grant_fingerprint:89`, `configured_servers:95`). Plus `agent_auth.py`, `user_scoped_auth.py`, `personal_access.py` — the surface is ≥3 flows, "2 flows" is a simplification |
| S6 | TanStack Query, no zustand | **CONFIRMED** — `frontend/package.json` contains `"@tanstack/react-query": "^5.90.17"` and `"@tanstack/react-virtual"`, zero hits for `zustand` |
| S7 | Config schema v68 | **CONFIRMED** — `config.example.yaml:23 `config_version: 68`, file length 3814 lines (consistent with WS20 "tail L2316–3814") |
| S8 | "7 GET library" is Miro B1, NOT DeerFlow — must not conflate | **CONFIRMED ABSENT (good)** — `frontend/src/app/api/` contains only `memory/`; no `library/` dir; `routers/*.py` grep for `library` hits only an `LD_LIBRARY_PATH` comment in `mcp.py:337`. Atlas correctly keeps this out of DF-CAPs |
| S9 | Scheduler pure part `schedules.py:1-160` | **CONFIRMED (logic), LINE-RANGE OFF — see F-AUD-06**. File is **129 lines**, imports are pure (`datetime`, `zoneinfo`, `croniter` only, no SQL/Gateway). `finalization.py:112-203` not re-opened by me |
| S10 | Artifact/uploads no-overwrite via `os.link` | **CONFIRMED** — `backend/app/gateway/routers/uploads.py:224 mkstemp staging`, `:241 _link_staged_no_overwrite` ("The `os.link` itself is the whole no-overwrite guard"), `:274 os.link(…)`, `:291 _commit_upload_temp_no_overwrite` same contract |
| S11 | Shelf content-addressed `{project}/documents/sha/file` | **CONFIRMED (modulo sharding)** — `projects/documents.py:72-74 `shelf_relpath` returns `{project_id}/documents/{sha256[:2]}/{sha256}/{document_id}` — the crossmap's shorthand omits the 2-char shard dir. Behavior identical, path literal differs |
| S12 | Crossmap self-note "EXECUTIVE-OVERVIEW ghi 75 là số cũ" | **CONFIRMED STALE — see F-AUD-01**. `00-EXECUTIVE-OVERVIEW.md:46` still says **75** capabilities; truth is 89. Crossmap §Ghi chú already flags this honestly |

## 3. Crossmap review (MIRO-DEERFLOW-CROSSMAP.md)

- All 15 rows + 1 N/A row carry a verdict with a one-line reason; every DF-CAP cited exists in `capabilities.jsonl` (spot-checked DF-CAP-0001/0006/0009/0012/0013/0014/0017/0024/0026/0027/0047/0065/0076/0088/0089 ranges against the ID list).
- Only one REUSE-CANDIDATE (row 7, scheduler narrow: cron math + finalize semantics) and it is fenced to pure files with explicit coupling exclusions + a runtime caveat (single-active race, needs Postgres). This is the correct level of caution — **not over-optimistic**.
- REFERENCE-ONLY / NOT-APPLICABLE usages are consistent: rows 3/5/32 correctly refuse mapping where no counterpart exists.
- Reusability-facts paths I directly verified: `scheduler/schedules.py`, `config/credentials_key.py`, `projects/documents.py`, `routers/uploads.py`, `sandbox/*`, `mcp/oauth*.py`, `lead_agent/agent.py`. Paths I did **not** open (taken on WS-report trust): `channels/service.py:33`, `channels/manager.py`, `channels/message_bus.py`, `browser_automation/session.py:302-1129`, `routers/browser.py:1-534`, `approvals/middleware.py` limits, `pii_redaction_middleware.py`, `frontend hooks.ts:2153 / stream-state.ts:33-120 / api-client.ts:354-444`, `scheduler/service.py:207+`, `persistence/…/finalization.py:112-203`, `storage/manager.py:11-20`, `projects/trash.py:1-60`. Any correction touching those lines needs its own file+lines check first.

## 4. Findings

### F-AUD-01 — Stale capability count in 00-EXECUTIVE-OVERVIEW.md (75 vs 89)
- Severity: **MINOR** (docs-only, self-flagged elsewhere but unfixed at source).
- Claim: `00-EXECUTIVE-OVERVIEW.md:46` — "Capabilities hợp nhất: **75** (`…DF-CAP-0001…0075`)".
- Existing evidence: `05-CAPABILITIES/capabilities.jsonl` has 89 lines, IDs contiguous 1–89 (my count).
- Contradicting evidence: none — the file is simply pre-wave-3.
- Affected reports: `00-EXECUTIVE-OVERVIEW.md:46`; crossmap already notes the staleness (§Ghi chú) so no crossmap change needed.
- Required correction: update the line to 89 (50 wave 1 + 24 wave 2 + 1 verifier + 12 wave 3 + 2 wave cuối) to match `00-RESEARCH-STATE.md` §2/§8 and COVERAGE-REPORT §1.
- Resolution: OPEN.

### F-AUD-02 — `entry-points.jsonl`: 226 lines but only 175 unique `entry_point` keys (heuristic collision)
- Severity: **MINOR** (inventory quality; counts-as-226 overstates unique entrypoints).
- Claim: COVERAGE-REPORT §1 — "Entry points: 226 (…)".
- Existing evidence: file has 226 lines (my count).
- Contradicting evidence: `collections.Counter` on `entry_point` gives dupes — `(root).main` ×44, `(root).__main__` ×6, `(root).create_app` ×3, `deerflow.extensions.main` ×2 — i.e. same-name functions in different files collapsed to one key, so the file is neither 226 unique behaviours nor joinable without the `file` column.
- Affected reports: `02-SOURCE-INVENTORY/entry-points.jsonl`, COVERAGE-REPORT §1.
- Required correction: either dedup-key on `(file, entry_point)` and report both numbers (226 rows / 175 keys / 146 files), or qualify the "226" as rows-not-behaviours.
- Resolution: OPEN.

### F-AUD-03 — `STARTUP_ONLY_FIELDS` / `reload_boundary` enforcement symbol does not exist under that name
- Severity: **MAJOR** (a load-semantics claim future work may rely on; WS22 "ANSWERED: không có entry" hints the reporter already suspected absence).
- Claim: WS01 Q?/WS03 Q1/WS22 — "middlewares: hot-reload vs plugins: startup-only — ai enforce STARTUP_ONLY_FIELDS"; WS22 verdict says `reload_boundary` has "không có entry".
- Existing evidence: `extensions/loader.py:32,280-287` — only the `plugins:` config list concept.
- Contradicting evidence: repo-wide `Select-String 'STARTUP_ONLY*'` and `'reload_boundary|STARTUP_ONLY_FIELDS'` over `backend/**/*.py` → **zero hits**.
- Affected reports: WS03 (Q1), WS22 (reload_boundary item), DF-CAP-0022/DF-CAP-0071 descriptions if they repeat the enforcement claim.
- Required correction: reword to what the code actually does (config-list load at startup; no named enforcement gate found) with file+lines, or cite the real enforcing symbol if it lives under a different name (then give its path+lines).
- Resolution: OPEN.

### F-AUD-04 — "8 sandbox providers" holds only if local counts; no central registry literal
- Severity: **MINOR** (counting convention + wiring precision).
- Claim: Atlas/WS04/WS13 — "sandbox interface + 8/9 providers".
- Existing evidence: 7 `community/*_sandbox|boxlite|tenki` dirs + `LocalSandboxProvider(sandbox_provider.py:18 subclass, local_sandbox_provider.py:36)` = 8 iff local included; `sandbox_provider.py:258-264` exposes `get_sandbox_provider`/`get_initialized_sandbox_provider`, no `register_provider`/builtin-list literal found.
- Contradicting evidence: none on count; on mechanism — "registration" language implies a registry that grep does not show in `sandbox/*.py`.
- Affected reports: WS04, WS13 §4, DF-CAP-0013/0051…0056 descriptions, crossmap row 3 parenthetical.
- Required correction: pin the enumeration (7 remote/community + 1 local = 8) with dir list, and describe actual provider-selection wiring (`get_sandbox_provider` + `AioSandboxProvider` idle-checker note at `sandbox_provider.py:296`) instead of "registry" unless a registry symbol is cited.
- Resolution: OPEN.

### F-AUD-05 — "MCP OAuth 2 flows" understates the auth surface (≥3 mechanisms, not 2)
- Severity: **MINOR** (simplification, not falsehood).
- Claim: WS09/DF-CAP-0030/0062 framing as "2 flows".
- Existing evidence: `mcp/oauth.py` (token manager), `mcp/oauth_store.py` (persisted store), `mcp/browser_oauth.py` (browser grant) — confirmed present with classes/functions listed in §2-S5.
- Contradicting evidence: `mcp/agent_auth.py`, `mcp/user_scoped_auth.py`, `mcp/personal_access.py`, `mcp/personal_network.py` exist alongside; which two count as "the 2 flows" is never pinned to file+lines in one place.
- Affected reports: WS09, DF-CAP-0030/0062, crossmap row 13.
- Required correction: enumerate each flow → file+entry-function (e.g. browser-grant `browser_oauth.py:82-106` vs token-manager `oauth.py:101` vs user-scoped `user_scoped_auth.py`) instead of the bare "2 flows".
- Resolution: OPEN.

### F-AUD-06 — Crossmap cites `schedules.py:1-160`; file is 129 lines
- Severity: **MINOR** (line-range drift; purity claim itself verified).
- Claim: crossmap Reusability facts — "pure part `…/scheduler/schedules.py:1-160` (cron math, không deps)".
- Existing evidence: imports are dependency-free (my grep: `datetime`, `zoneinfo`, `croniter` only).
- Contradicting evidence: `(Get-Content schedules.py | Measure-Object -Line).Lines` = **129**, so `:1-160` overshoots by 31 lines.
- Affected reports: `20-MIRO-CROSSMAP/MIRO-DEERFLOW-CROSSMAP.md` (reusability facts, DF-CAP-0012 bullet) and any WS10 quote of "160L".
- Required correction: change range to `:1-129` (or actual symbol lines) after confirming no appendage beyond what WS10 read.
- Resolution: OPEN.

### F-AUD-07 — `capabilities.jsonl implementation_symbols` are free-text, not machine-reconcilable
- Severity: **MINOR** (format limitation; no data falsified).
- Claim (implicit): COVERAGE-REPORT §2/§4b treats capability evidence as file-grounded.
- Existing evidence: 89 caps × `implementation_symbols` strings like `"backend/app/gateway/app.py:1141 create_app"` or multi-file prose (`"oidc.py + pat.py + login_throttle.py"`, log bundles in DF-CAP-0075).
- Contradicting evidence: naive path-join of those strings against tracked files yields 230/305 "not in tracked" — an artifact of line-suffixes and prose, not 230 missing files. Conversely it means no script can currently verify capability↔file coverage; the 25.3% ANALYZED figure rests on `evidence-files.json`, not on capabilities.
- Affected reports: `05-CAPABILITIES/capabilities.jsonl` (schema), COVERAGE-REPORT §1/§2.
- Required correction: add a `schema note` (evidence strings are human-readable citations, canonical join is `evidence-files.json`), or future-normalize to `{file, lines}` objects. No restatement of counts needed.
- Resolution: OPEN.

### F-AUD-08 — `shelf_relpath` sharding omitted from crossmap shorthand + `finalization.py:112-203` not independently opened
- Severity: **MINOR** (precision; flagged before it becomes a reuse bug).
- Claim: crossmap — shelf `"{project}/documents/sha/file"`; scheduler reuse includes `finalization.py:112-203`.
- Existing evidence: `projects/documents.py:72-74` → `{project_id}/documents/{sha256[:2]}/{sha256}/{document_id}` (note the 2-char shard); `schedules.py` purity verified.
- Contradicting evidence: none yet — `finalization.py` lines 112–203 were not opened in this audit (declared in §3), so the "deps SQL repos" half of the reuse fence is WS10-testimony only.
- Affected reports: crossmap rows 7/12 reusability facts; WS10 hotspot section.
- Required correction: (a) write the shelf path with the shard dir; (b) before any reuse decision, open `persistence/scheduled_task_runs/finalization.py:112-203` and confirm the SQL-repo coupling + single-active semantics at those exact lines.
- Resolution: OPEN.

## 5. Auditor's verdict

- Reconciliation backbone is **sound**: tracked↔files.jsonl exact (4829=4829), symbols 54.647, READ 698, ANALYZED 13.804 (25.3%) all reproduce; capability IDs contiguous 1–89; revision pinned and matching; 22 WS files as claimed.
- No CRITICAL fabrication found in the 12 spot-checks: 8 CONFIRMED outright, 2 CONFIRMED with numeric nuance (F-AUD-04/06), 1 CONFIRMED-ABSENT as desired (F-AUD-08-style library exclusion), 1 NOT-FOUND (F-AUD-03, the only MAJOR).
- Crossmap verdicts are **appropriately conservative** (single narrow REUSE-CANDIDATE, rest REFERENCE-ONLY/NOT-APPLICABLE, runtime caveats stated, stale-75 self-flagged). No evidence of over-optimistic reusability.
- All findings OPEN; none required a code or Atlas edit from me. Recommended correction order for the owning agent: F-AUD-03 (MAJOR, load-semantics) → F-AUD-01 (user-visible count) → F-AUD-02/06/07/08/04/05 (precision, any order).
