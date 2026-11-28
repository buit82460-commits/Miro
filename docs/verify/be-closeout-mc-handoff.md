# FINAL MC REGISTER COMPLETION — Consolidated Candidate Handoff

- Base: `ac249d7` (be-closeout) → candidate mới (commit sau full-suite xanh).
- Phạm vi: MC-01..MC-20 + MD package. Không push, không production migration, không tải model, không egress/VLM/paid, không sửa FE.

## MC matrix (candidate, chờ Independent Re-review)

| MC | Requirement | Commit/Change | Tests | Status |
|---|---|---|---|---|
| MC-01 | No-migration access-loss guard | Giữ từ 9f6c473: 409 MIGRATION_REQUIRED + migration_status + readyz | batch 79 pass | DONE (giữ nguyên) |
| MC-02 | Day-plan concurrency | 5d50fe2 + BE-C bổ sung: unique tmp + `_STORE_LOCK` + retry + fsync; DispatchLock bounded (BE-A timeout 60s) | 16-thread 2 repro 0 lỗi + LWW | DONE; multi-process = deployment-level (MD-06) |
| MC-03 | Migration receipt counts | BE-B: `cursor.rowcount` thật, `{inserted, skipped, conflicts[]}` + log per-conflict; giữ compat ints | re-migrate inserted=0; dup-diff conflicts[1] | DONE |
| MC-04 | Migrate exception logging | BE-A: `logger.exception` trong main.py, giữ fail-closed shape + log-record test | 12-file batch pass | DONE |
| MC-05 | Persist hardening + reset | BE-B: cả 2 stores bắt OSError+ValueError+TypeError → metric; `reset()`; caller poll metric (documented) | TypeError +1 no-raise; reset → 0 | DONE |
| MC-06 | Studio render/unblock tests | BE-D2: `/render` trả `warning` khi burn/overlays (contract+handoff sync); Main bổ sung `test_be_d2_mc06.py` 3 tests (plain/burn-warning/unblock repeat+wrong-video) | 3 passed | DONE |
| MC-07 | F-RVW-11 fragility | Giữ ce89be0+20f6e6c; BE-C regression OK | schedule_wiring 22/22 hai chiều | DONE (giữ nguyên) |
| MC-08 | Library M1 read-only | Giữ 9f6c473+20f6e6c: 7 GET mounted + contract + HTTP tests | batch pass | DONE (giữ nguyên) |
| MC-09 | STT config | BE-D1: `MIRO_STT_MODEL`(+device/compute) env override, default "small"; transcript schema pin; BLOCKED MODEL_MISSING rõ ràng | `test_be_d1_stt_mc09.py` pass, offline | DONE (code-only, không tải model) |
| MC-10 | Research provider wiring | BE-D3 VERIFY: MediaIntelProvider đã wire đúng (live probe); providers khác không đủ shape → giữ honest-empty là đúng | 12 passed (agent+research+media) | VERIFIED, no change (đúng) |
| MC-11 | Agent tool activation | BE-D3 VERIFY: executor honest-stub là ĐÚNG (không có search backend trong tree); bảng agent-ops cho FE: A1/A2/A3/A6 real, A4/A5 honest-empty + `note` | negative tests pass | VERIFIED, no change (đúng) |
| MC-12 | var_dir plumbing touch_* | BE-A: `Publisher(var_dir)` → mọi touch_* + run_batch fresh-read; isolation test 2 var_dirs + e2e publish→reconcile | 12-file batch pass | DONE |
| MC-13 | Contracts gaps + counts | BE-E: 4 contracts mới (24 EP) + publisher enum C3 + recount live-boot **100 EP / 104 routes / studio 34 / health 3 / 12 files**; stale counts annotated SUPERSEDED | 19 passed | DONE |
| MC-14 | Restore 73af5ed loosenings | BE-QA: hammer multi-thread + notepad FakeOps run + chrome behavioral (1 attempt + RegistryError); collection chốt **16** (18 chưa từng tồn tại) | 16/16 + order-repro 22/22 | DONE |
| MC-15 | Lease/DispatchLock/worker_owner | BE-A: `.get()`→LeaseLost fail-closed; DispatchLock POSIX fcntl + timeout 60s bounded; auto-RECOVER refresh owner | 12-file batch pass | DONE |
| MC-16 | Crash-bound docs | BE-B docs: memory-vs-file contract + crash-loss ≤1 batch + fsync evidence (§7 be-a-runtime-handoff) | docs-only | DONE |
| MC-17 | Insert/create race (C) | Threads publish→409 đã đúng; single-writer scope documented (theo MC-02) | hiện có pass | ADDRESSED (scope single-writer, không code mới) |
| MC-18 | Double-migrator lock + src ro | BE-B: `_MIGRATE_LOCK` + `_open_legacy_ro()`; cross-process = deployment-level (MD-06) | 2-thread race 1 row | DONE (safe additive) |
| MC-19 | RECOVER_BUDGET comment + cache_stale (C) | Main: comment fix (max auto-recover attempts); cache_stale by-design đã document | — | DONE |
| MC-20 | Zero-auth loopback (C) | Accept-by-design localhost-only (MD-08: giữ localhost, không authN trong 01B) | — | DEFERRED by design (MD-08) |

## MD package (chờ PO từng cái, không tự duyệt)

MD-01 production migration · MD-02 STT model · MD-03 diarization scope · MD-04 yt-dlp H4 · MD-05 VLM/paid DENIED giữ · MD-06 single-instance (BE-A proposal opt-in `MIRO_BE_SINGLE_INSTANCE=1`, doc `be-a-md06-ownership.md`) · MD-07 permission retention · MD-08 remote auth.

## Full regression gate (FINAL — XANH)

- Lượt 1: 591 passed, 3 failed (order-dependent `test_threads_publish_http` — global client giữ sqlite cũ) + 3 skipped.
- Lượt 2: vẫn 3 failed (`importlib.reload` vỡ trong pytest).
- Lượt 3: vẫn 3 failed (`closed database` — per-test client chưa đủ, app singleton giữ connection cũ).
- Root cause: app singleton + shutdown lifespan đóng sqlite dùng chung; test sau reuse connection đã đóng.
- Fix đúng: fresh-import `miro.main` SAU khi set `MIRO_BE_DB_DIR` + `with TestClient` (lifespan riêng mỗi test) — theo mẫu `test_bea3_standalone.py`.
- **Lượt 4 (FINAL): 594 passed, 3 skipped, 0 failed** (17.6 phút, isolated TEMP). Collected 597 (594+3 skipped: skips tiền tồn tại, có lý do).

## Agent-ops cho FE (từ BE-D3, Antigravity dùng ngay)

A1 `editor.set_voice` ✅ (approval+revision) · A2 `editor.cut` ✅ (approval+revision, chưa dedicated test — H4) · A3 `editor.preview` ✅ read-only · A4/A5 `web.search`/`web.read` ⚠️ honest-empty (`note: no provider configured` → FE hiện "chưa có backend", KHÔNG "0 kết quả") · A6 `report.synthesize` ✅ (plan-final step).
