# MACHINE COVERAGE RECONCILIATION — DeerFlow @ 5f513a64

Auditor: Machine-assisted Coverage Auditor (subagent). Method: tools only
(`git ls-files`, Python `ast` walk, regex scans). No code modified.
Source inventory files (`files.jsonl`, `symbols.jsonl`, `entry-points.jsonl`,
`evidence-files.json`, `capabilities.jsonl`) were read **only for
reconciliation**, after independent counts were produced.

## 1. Independent counts (machine ground truth)

- `git ls-files` tracked files: **4829** (HEAD `5f513a64` confirmed)
- By extension: **py 2721, ts/tsx 1159, js 54, config (yaml/yml/toml/json/ini/cfg/xml) 215, md 363**, other 317
- Path containing test/spec/`__tests__`: **2061** (42.7% of repo)
- Path containing `skill`: **383**
- Top dirs: `backend/` 2730 (tests 1442, packages 930, app 181, scripts 103),
  `frontend/` 1432 (src 644 prod + ~510 tests + configs), `examples/` 202,
  `docs/` 132, `skills/` 107, `scripts/` 57, `tests/` 33, `deploy/` 30

### AST parse, all 2721 py files (2720 parsed, 1 failed)

| scope | files | classes | sync funcs¹ | async funcs¹ | TOTAL defs |
|---|---|---|---|---|---|
| PROD (non-test path) | ~1182–1239² | 1651 | 9597 | 2961 | **14209** |
| TEST (tests/, fixtures, benchmark) | ~1482–1538² | 3678 | 30334 | 13121 | **47133** |
| ALL | 2721 | 5329 | 39931 | 16082 | **61342** |

¹ `ast.walk` counts **nested/inner functions and methods** — see §2 for why this
exceeds 54,647. ² Range reflects two `is_test` heuristics (with/without
`scripts/benchmark`); TEST defs are **~77% of all defs**.

Top def-dense PROD dirs: `backend/packages/harness` 9512 (classes 1047),
`backend/app/gateway` 1890, `backend/app/channels` 1053,
`backend/packages/extension-api` 193. Top TEST: `test_channels.py` 1232,
`blocking_io/` 1169, `test_subagent_executor.py` 556, `scripts/benchmark` 459.

## 2. Symbol count 54,647 — VERDICT: row-count matches, semantics differ

`symbols.jsonl` has exactly **54,647 rows** (confirmed). But its composition:

| type | rows | note |
|---|---|---|
| function 21504 + method 12259 + async_function 7256 + async_method 3560 + class 3596 | 46175 | code defs |
| constant 3854 | 3854 | **module constants counted as "symbols"** |
| exported-function 1254, exported-const 314, exported-type 425, type 417, interface 60, exported-interface 127, exported-class 21 | 2618 | TS/frontend exports |
| **TEST-path rows** | **35995 (65.9%)** | tests, fixtures, benchmark |
| **PROD rows** | **18652 (34.1%)** | of which ~3380 frontend, ~2472 constants → **~12.8k prod backend defs** |

Reconciliation vs my AST:

- My PROD-backend defs 14209 (incl. harness 9512) vs inventory PROD-backend
  defs ≈ 13562 (16034 incl. constants minus 2472 constants): **Δ ≈ +647 (+4.8%)**,
  explained by `ast.walk` counting nested closures + `is_test` boundary
  differences. **PROD backend: KHỚP trong sai số phương pháp.**
- My ALL-py 61342 vs 54647: **Δ +6695 (+12.2%)** — my walk counts every nested
  `def` (test closures, fixtures, decorators); inventory counts fewer per file
  in TEST (35995 vs my 47133, ratio 0.76). **Lệch nằm ở TEST + nested defs,
  không phải PROD.**
- ⚠️ If "54,647 symbols" is read as production capability surface, it is
  inflated ~3×: only **~18.6k prod rows**, and only **~12.8k** are backend
  classes/functions/methods.

## 3. Entry points 226 — VERDICT: taxonomy mismatch, API surface NOT counted

`entry-points.jsonl` has exactly **226 rows** (confirmed), but kinds are only:
`python-main-guard` 48, `factory/main` 59, `python-main-module` 7,
`ts-default-export` 62, `nextjs-layout` 11, `nextjs-page` 23, `nextjs-route` 16.

Independent scan (PROD py only) found a **different, larger surface the 226
does not cover**:

- **FastAPI route decorators: 297 in 54 files** (e.g. `thread_runs.py` 27,
  `threads.py` 16, `skills.py` 15, `auth.py`/`projects.py` 13) — **zero**
  `fastapi-route` kind exists in the 226.
- Tool-def files (`@tool`/`BaseTool`/`StructuredTool`): **68 files**
- `__main__`-guard files: **94** (vs 48 `python-main-guard` rows → ~46 guards
  unlisted, mostly `backend/scripts/*` one-off migrate/benchmark/eval scripts)
- Handler-ish files (`def handle|on_*|handler*`): **24**; worker-ish: **12**
  (`coordination_workers.py`, `runs/worker.py`, `mutations/workers.py`, …)

**Kết luận: 226 rows khớp file, nhưng KHÔNG phải "entry points" theo nghĩa
API/tool/worker — thiếu ~297 HTTP routes + 68 tool files + workers/handlers.**

## 4. Import graph (top-level, PROD py, files importing target)

- `backend/app` → self 124; `harness` → `backend/app` 66 (gateway consumes harness)
- `harness` → `skills` 59, → `extension-api` 52, → `community` 45, → self ~3
- `examples/*` → `extension-api` 36 (canonical extension seam), → `community` 1
- `backend/app` → `extension-api` 14, → `community` 6, → `skills` 4
- `backend/scripts` → `backend/app` 13; `scripts/` (root wizard) ↔ `backend/*` thin

Direction is consistent: **harness = core, app = composition root, examples =
extension-api consumers**. No inverted edge found (nothing in harness imports
`backend/app` as package root beyond 66 shared-module refs — verify manually
if strict layering is claimed).

## 5. Coverage gaps — files never evidenced

- `files.jsonl`: 4829 distinct — **covers 100% of tracked files. KHỚP.**
- `evidence-files.json`: only **698 files** carry WS evidence → **4131 tracked
  files (85.5%) never appear in any workstream evidence.**
- Uncovered by area (top): `backend/tests` 1280, `backend/packages` 724,
  `frontend/src` 707, `frontend/tests` 525, `skills/public` 105,
  `backend/scripts` 89, `frontend/public` 76, `backend/app` 61,
  `docs/experiments` 51, `deploy/helm` 27, `.agent/skills` 18,
  `.github/workflows` 18.
- Uncovered by ext: py 2219, ts 616, tsx 457, md 300, mdx 134, json 103,
  yaml 42, sh 22. Notable never-evidenced zones: **helm chart (`deploy/helm`
  27 files), provisioner, eval/benchmark scripts, `skills/public` content
  (105), `.agent/skills` (18), operator scripts (`scripts/`), `docker/`,
  `frontend/public/` assets, `docs/guide` + `docs/superpowers` (47).**

## 6. Capability dedup check (89 CAPs, 305 symbol refs, 18 EP refs)

- Duplicate file+symbol claimed by 2 CAPs: **2 cases**
  1. `scripts/wizard/providers.py` → **DF-CAP-0065 + DF-CAP-0068**
  2. `.env.example` → **DF-CAP-0065 + DF-CAP-0074** (a dotenv example listed
     as an "implementation symbol" — misclassified, not code)
- Duplicate entry-point refs: **0**. No triple-claims.

## 7. Discrepancy table (claimed → machine)

| # | Claimed | Machine | Status |
|---|---|---|---|
| 1 | 54,647 symbols | 54,647 rows confirmed; but 65.9% TEST, +constants/TS-exports; prod backend defs ≈ 12.8–14.2k | ⚠️ LỆCH NGỮ NGHĨA |
| 2 | AST backend total (implied) | 61,342 by `ast.walk` (+12.2%: nested defs) | ⚠️ LỆCH PHƯƠNG PHÁP, PROD khớp ±5% |
| 3 | 226 entry-point rows | 226 confirmed; misses 297 API routes, 68 tool files, 12 workers, ~46 main-guards | ❌ THIẾU API SURFACE |
| 4 | files inventory | 4829/4829 (100%) | ✅ KHỚP |
| 5 | WS evidence coverage | 698 files (14.5%); 4131 never evidenced | ❌ HỔNG 85.5% |
| 6 | capability uniqueness | 2 dup symbol refs incl. `.env.example` misclassified | ⚠️ 2 TRÙNG NHẸ |
| 7 | TS prod symbols | frontend rows 3380 (mostly exported-fn 1254); my regex TS scan timed out — **TS class/fn recount NOT independently verified** | ⏳ CHƯA XÁC MINH |

## 8. Unresolved items for adversarial review

1. Re-run TS symbol extraction with a proper parser (regex scan timed out at
   120 s); frontend 3380 rows unverified.
2. Decide canonical `is_test` boundary (`backend/scripts/benchmark` = 459 defs
   flips PROD/TEST by ~3%).
3. 1 py file failed `ast.parse` — identify it.
4. Confirm whether 66 `harness → backend/app` import refs violate claimed
   layering.
5. Either expand entry-points taxonomy (add `fastapi-route`, `tool-def`,
   `worker`, `handler`) or relabel 226 as "app-shell entries".
6. Deep-evidence the zones in §5 (helm, provisioner, eval, skills-content,
   operator scripts) or mark them explicitly out-of-scope.
