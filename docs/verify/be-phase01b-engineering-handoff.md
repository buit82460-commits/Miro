# MIRO BE Phase 01B — Final Engineering Handoff (candidate 4280712)

- Candidate: worktree `C:/Miro-final` @ `4280712` (detached, tren `ce89be0` → `d456728` → `cc61bba` → `5767dc5`; ancestry linear da verify). Chua push, chua merge, chua integrate.
- Review docs `061c2c2` bao toan (khong nam trong candidate; chi co trong `C:\Miro`).

## A. Exact candidate + ancestry

`4280712` = Final Correction Batch (35 files, +2329/-147): BE-B (MC-01/03/04/05/08/18 + MC-17-registry) + BE-C (MC-02/07/12/14c/15/19) + BE-D (MC-06/09/10/11/14n/guards) + BE-E (MC-13a/b/c + port check). Ke thua `ce89be0` (F-RVW-11 paused-file + tab-safe + editor.cut test).

## B. MC-01→MC-20 (tung item + evidence)

| ID | Trang thai | Evidence |
|---|---|---|
| MC-01 (P1) | IMPLEMENTED+VERIFIED | registry.py migration_required()+legacy_nonempty_flags() (ro, khong DELETE); renders.py:49-63 + publisher.py:56-70 GET-miss→409 MIGRATION_REQUIRED; readyz checks.migration non-fatal. Probe TEMP 7/7 |
| MC-02 (P1) | IMPLEMENTED+VERIFIED | scheduling/store.py unique-tmp + in-process Lock + replace-retry + DispatchLock reuse + fsync; 16-thread 0 loi (BE-C) |
| MC-03 (P1) | IMPLEMENTED+VERIFIED | _copy_table rowcount→inserted/skipped/conflicts[] + log; repeat→inserted 0 |
| MC-04 (P2) | IMPLEMENTED+VERIFIED | logger.exception + test_be_b_migration (8 tests) |
| MC-05 (P2) | IMPLEMENTED+VERIFIED | OSError+TypeError+ValueError→metric; reset() zero counter |
| MC-06 (P2) | IMPLEMENTED+VERIFIED | test_studio_mc06_negative.py 2 tests (render-ignore + unblock 2x/wrong-video) |
| MC-07 (P2) | IMPLEMENTED, can xac nhan combined | Test isolation fixture (ke thua ce89be0 + mo rong); schedule_wiring standalone xanh |
| MC-08 (P1) | IMPLEMENTED+VERIFIED | routers/library.py 15 ops; main.py +1 include; contracts/library.json + registry; test_library +4 HTTP (fresh FastAPI, khong import miro.main); 40 passed (BE-B battery) |
| MC-09 (P2) | IMPLEMENTED+VERIFIED | MIRO_STT_MODEL/DEVICE/COMPUTE env + TRANSCRIPT_KEYS schema + MODEL_MISSING; test_studio_stt_mc09 6 tests |
| MC-10 (P2) | AUDIT XONG = NO-CHANGE | MediaIntelProvider da register; con lai can keys/egress → giu NullProvider honest-empty; khong co 1-liner |
| MC-11 (P2) | IMPLEMENTED+VERIFIED | executor 6 tools co execution path + UNSUPPORTED_INTENT fail-closed; test_agent +4 |
| MC-12 (P2) | IMPLEMENTED | publisher.var_dir plumb vao touch_* (6 sites) |
| MC-13 (P2) | IMPLEMENTED+VERIFIED | 4 contracts moi (24 EP) + publisher channel-enum + UTF-8 sach 12 files + handoff 93 EP/studio-34/health-3 + §12 moi; registry 19 passed |
| MC-14 (P2) | IMPLEMENTED+VERIFIED | concurrency hammer (voi MC-02 lock) + notepad FakeOps e2e + chrome behavioral |
| MC-15 (P3) | IMPLEMENTED | lease .get + DispatchLock POSIX + worker_owner refresh |
| MC-16 (P3) | IMPLEMENTED | memory-vs-file contract + crash-bound docs (MC-02 fsync) |
| MC-17 | PART registry IMPLEMENTED | create→409 thay 500 + TOCTOU documented; publisher merge race + _emit retry + Phase-A O_EXCL → Group C (scope single-writer + document) |
| MC-18 (P3) | IMPLEMENTED (1-process verified) | migrate inter-process lock + src mode=ro; 2-process contention CHUA test (gap QA) |
| MC-19 | IMPLEMENTED | RECOVER_BUDGET comment + cache_stale docs |
| MC-20 | ACCEPT-BY-DESIGN | Khong code; zero-auth loopback van accepted + documented |

## C. Da thuc hien / D. Da co tu ce89be0 / E. Source changes

Muc C = toan bang B (35 files commit 4280712). Muc D = F-RVW-11 paused-file fresh-read (publisher.py), test isolation fixture (schedule_wiring), fetch_metadata \x1f tab-safe, editor.cut route test. Muc E = commit hash 4280712 (cha ce89be0).

## F. Historical findings

F-RVW-10: fix MC-02 (can re-review xac nhan silent-loss het). F-RVW-11: correction ce89be0 giu + MC-07 isolation mo rong. F1: downgrade giu + TOCTOU documented. F2: create→409 (registry side). F2b: CLOSED boi MC-03. F3/F4/F5: CLOSED boi MC-04/05. F6/F7: MC-18 (2-process contention con gap). F8: giu CLOSED. 73af5ed loosenings: khoi phuc (MC-14). C4-C6/C11-C13: UNDEFINED (khong bia). Handoff counts: fixed 93 EP.

## G. F-RVW-10/11 evidence

- F-RVW-10: store.py moi (unique-tmp/Lock/retry/DispatchLock/fsync); repro 16-thread 0 loi + N-distinct completeness (BE-C evidence).
- F-RVW-11: paused-file outranks memory (ce89be0, giu); MC-07 isolation; standalone xanh; combined can QA xac nhan.

## H. Test-loosening corrections

concurrency hammer + notepad e2e + chrome behavioral — khoi phuc (MC-14), xanh trong battery tuong ung.

## I. Library HTTP activation

15 ops live + contract + registry + 4 HTTP tests; import local-only (MIRO_LIBRARY_ROOT); service semantics nguyen; `render_ids_stub=true` danh dau.

## J. Migration activation safety

MC-01 guard + MC-03 receipt + MC-04 log + MC-18 lock + MC-05 persist; rehearsal-ready; apply van AMBER-2 (MD-01).

## K. Persistence & concurrency

WAL/timeout giu; create 409; _persist metric; day-plan lock+fsync; lease/DispatchLock; var_dir isolation.

## L. Studio/Research/Agent

Studio: MC-06 tests (khong doi API; burn/overlays van ignore o /render, honored o /final). Research: audit no-change + guards module. Agent: 6 tools wired + negatives; van keyword-prototype.

## M. Full regression

`python -m pytest tests -q -p no:warnings` (TEMP cach ly): **556 passed, 3 failed, 3 skipped / 562** (917s). 3 failed = test_threads_publish_http (closed-database) — co lap 3/3 PASS → order-dependent (module-global TestClient + DB lifecycle), khong phai regression chuc nang; can fix isolation Be-QA follow-up. Denominator moi 562 (them 43 tests: migration 8, library HTTP 4, MC-06 2, STT 6, agent 4, guards 10, contracts registry mo rong, day-plan hammer...). Skips 3 = cu (dubtool-oracle/slice04).

## N. API inventory + handoff

97 routes = 93 EP + 4 docs; OpenAPI 90 paths; contracts 12 files cover 93/93 EP (+ health probe). Handoff §9/§10/§11 + §12 moi (bind 127.0.0.1:8770, startup command, env, API base). Khong fake endpoint; agent router van unmounted (dung).

## O. Cleaner/Stronger/More Capable (delta batch nay)

- Cleaner: guards tap trung (acquisition_guards), channel-enum dung C3, UTF-8 sach, counts dung.
- Stronger: migrate guard+receipt+log+lock, day-plan lock+fsync, persist metric+reset, create 409, STT schema, lease/dispatch hardening, publish var_dir.
- More Capable: Library 15 HTTP ops + contract; 4 domain contracts moi; STT env-knob; provider audit xong.

## P. 15 Groups + Library

01 PASS; 02 PASS; 03 PASS; 04 CONDITIONAL (POSIX lock/Windows-only note); 05 CONDITIONAL (STT MODEL_MISSING dung, schema san); 06 CONDITIONAL PASS (render ignore documented+tested; unblock tested); 07 PASS offline; 08 CONDITIONAL (honest-empty + guards audit-only); 09 PARTIAL; 10 CONDITIONAL (logic PASS + persistence lock, 2-process contention gap); 11 PARTIAL (6 tools wired, keyword label); 12 NOT PRESENT general / compat CONDITIONAL; 13 CONDITIONAL PASS (accepted boundary + MC-20); 14 FOUNDATIONS; 15 PASS. X Library: SERVICE+HTTP (conditional: trace stub + root scoping review).

## Q. MD-01→MD-08

Bang Group D trong Correction Batch van nguyen (PO quyet). Batch nay chi chuan bi dieu kien: MD-01 (guard+receipt+lock san), MD-02 (MC-09 schema+env san, chua model), MD-04 (guards module audit-only, chua enforce), MD-06 (lock code san, 2-process test gap), MD-03/05/07/08 khong tac dong.

## R. Remaining blockers

1. 3 order-dependent fails (threads_publish_http closed-DB) — can Be-QA isolation fix (du kien nho: fixture per-test app.state hoac TestClient lifecycle), sau do full 562/562.
2. MC-18 2-process contention — can QA chay 2 boots dong thoi (Windows msrvc lock).
3. Independent Re-review (AMBER-1) → moi integrate/push. Cam: push, production merge/migrate/WRITE, egress/VLM/paid.

## S. Independent Reviewer handoff

Source: worktree C:/Miro-final @4280712 (35 files diff vs ce89be0). Tests: full 556+3+3/562 + cac battery thanh phan (BE-B 40, BE-D 98, BE-E 19, BE-C scheduler xanh). Evidence files: git show 4280712; test output luu tai shell sh_2227b3b4d0014x8AOLfMfDuxaZ. Review docs goc: C:\Miro docs/verify (061c2c2), khong nam trong candidate.
