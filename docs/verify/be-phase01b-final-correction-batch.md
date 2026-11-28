# MIRO BE Phase 01B — Final Correction Batch (Engineering-Ready Directive)

- Candidate base: `d456728` (be-closeout; backend code == `cc61bba`, delta A→B = docs + `contracts/studio.json` + 1 test file, zero runtime change).
- Snapshot bao toan: `cc61bba` + `d456728` (khong review moving HEAD; khong dung uncommitted working-tree lam evidence).
- Pham vi quyen: READ-ONLY review da xong; Engineering duoc sua source/test/contract theo tung item; KHONG push khi chua re-review (AMBER-1); KHONG production migrate/WRITE/egress/VLM/paid khi chua Owner AMBER-2.
- Moi truong verify moi item: `MIRO_BE_DB_DIR=%TEMP%\<ten-item>\var` (+ `MIRO_STUDIO_ROOT` cho studio), khong cham `C:\Miro\var`.
- Stop condition: Group A xanh het + full suite 519/519 (0 fail) + Group B hoan tat + Group D co quyet dinh PO; sau do Independent Re-review mot luot truoc khi integrate.

---

## GROUP A — MUST FIX (chan baseline/integration)

### MC-01. No-migration access loss guard (P1, BE-B)

- Related: F-RVW-04 residual, §20.
- Source: `storage/registry.py` (`maybe_migrate_legacy_stores`), `routers/renders.py` + `routers/publisher.py` (`_get_store`), `main.py::_init_threads_state`.
- Hien tai: default startup (thieu flag) de canonical rong → GET legacy renders/pubs 404 trong khi file legacy con nguyen (REV-B probe TEMP xac nhan).
- Correction (chon 1, de xuat a): (a) startup guard: neu phat hien legacy non-empty + canonical empty + flag OFF → `/readyz` tra `migrate_required:true` (khong fail hard) + GET legacy tra 409 `MIGRATION_REQUIRED` (thay vi 404) kem huong dan; hoac (b) fallback-read legacy read-only khi canonical miss (ghi ro trong contract la transitional). Cam tu-migrate khi chua flag.
- Protected: khong DELETE legacy; khong doi default flag OFF; khong dual-write ngoai thiet ke.
- Tests: OFF+legacy→409 MIGRATION_REQUIRED (thay 404); ON→migrate→GET 200; fresh-install→200/404 binh thuong; restart-after on-disk OK.
- Acceptance: TEMP probe 4 kich ban + readyz flag + contract note.
- Rollback: revert code + xoa unified DB (legacy nguyen).

### MC-02. Day-plan concurrency fix (P1, BE-C3)

- Related: F-RVW-10 REOPEN (silent update-loss, khong chi availability).
- Source: `scheduling/store.py` (`save_plan :34-41`, `ensure_day_plan :44-62`, `touch_* :65-75`).
- Hien tai: fixed tmp filename + unlocked read-modify-write → WinError 32 (16 threads→13 loi) + mat slot lang le (8 tasks→5/8 du co retry).
- Correction toi thieu: (1) tmp duy nhat moi writer (`pid.thread.uuid`, pattern `desktop/gate.py:30-42`) + unlink-on-fail; (2) module-level `threading.Lock` quanh load/build/save + touch_*; (3) retry `os.replace` on PermissionError ~5x exp-backoff; (4) tai su dung `DispatchLock` (msvcrt byte-range) cho inter-process; (5) `fsync` truoc replace. Sua wording RCA §2: "availability + silent-update-loss (no torn file)".
- Protected: single-instance semantics hien tai; paused-precedence (schedule.py:143-148) khong doi.
- Tests: 16-thread ensure zero-exception + N-distinct-touch completeness (bat LWW); giu sequential test. Can khoi phuc concurrency hammer that 73af5ed da luoc (MC-14).
- Acceptance: 2 repro REV-C3 ve 0 loi + du N ids.
- Rollback: revert store.py (file JSON tuong thich nguoc).

### MC-03. Migration receipt that (P1, BE-B)

- Related: F2b REOPEN.
- Source: `storage/registry.py` (`maybe_migrate` out-count `:285,:306`).
- Hien tai: `out["renders"]/["publications"] = len(rows)` — re-migrate bao full counts du khong insert.
- Correction: dem `cursor.rowcount` thuc + log per-conflict (PK, quyet dinh giu canonical) + tra `{inserted, skipped, conflicts[]}`; doc runbook verify-by-content (khong tin out-count).
- Tests: migrate lan 2 → inserted=0; dup-diff → conflicts[1] + canonical giu.
- Acceptance: probe OFF/ON/repeat/FORCE xanh.

### MC-04. Migrate exception logging (P2, BE-B)

- Related: F3 OPEN.
- Source: `main.py:186-187` bare `except Exception → {"error": True}`.
- Correction: `logger.exception` + giu fail-closed shape; them test assert log record.
- Acceptance: 1 test + 1 dong log.

### MC-05. _persist hardening + counter reset (P2, BE-B)

- Related: F4/F5 OPEN.
- Source: `connections/store.py:46-51`, `platforms/store.py:61-68` (+ `_note_persist_failure`, `persist_failures()`, `reset()`).
- Correction: `reset()` zero counter; `_persist` bat them `TypeError/ValueError` (json) → metric + warning (giu backward-compat khong raise); ghi ro caller phai poll metric (khong co success signal).
- Tests: corrupt-JSON → metric+1 khong raise; reset → 0.
- Acceptance: 2 tests.

### MC-06. Studio render ignored-fields + unblock-key tests (P2, BE-D2)

- Related: REV-F finding 3.
- Source: `routers/studio.py` (`/render` vs `/render/final`), `handlers.py::do_final_render/clear_pipeline_block`, `contracts/studio.json`.
- Hien tai: `/render` lang le ignore burn/overlays (da document); `/pipeline/unblock` khong request_id by-design (da document) nhung chua test khoa.
- Correction: them negative test `/render` + burn/overlays → assert output unchanged + warning field; them test `unblock` repeat 2x + wrong-video → behavior documented; giu implementation (khong doi API).
- Acceptance: 3 tests moi xanh.

### MC-07. F-RVW-11 test fragility (P2, BE-C3)

- Related: F-RVW-11 (code DUNG — paused check truoc slot, schedule.py:143-148; standalone 5/5 PASS ca A va B).
- Source: `tests/test_schedule_wiring.py` (shared module-global `client` + `app.state` giua cac test).
- Hien tai: full-suite combined fail voi `AttributeError day_plan` (order-dependent, khac mode NO_SLOT cu) — khong phai defect paused-precedence.
- Correction (test-only, KHONG sua production): isolate `app.state.threads_publisher` per-test (fixture reset hoac lazy-getattr) de combined run deterministic; khong doi assertion PAUSED.
- Acceptance: full suite 519/519 (0 fail) + standalone van PASS.

---

## GROUP B — COMPLETE & ACTIVATE (du dieu kien, trong scope Phase 01B)

### MC-08. Library HTTP activation M1 (P1, BE-B)

- Related: MISSING M1 xac nhan (service-only dat, 0 router/contract/OpenAPI).
- Hien co: `library/{service,store,models}.py` (6 tests xanh), dung noi bo qua `threads/flow.py`.
- Correction (S effort ~0.5-1 ngay, LOW risk, additive): (1) `routers/library.py` moi (~150 dong): `GET /library/assets?tag=&collection=&q=&limit=`, `GET /library/assets/{id}`, `POST /library/import {path,name,tags}`, tag/untag, collections CRUD toi thieu, archive/delete-guard (`KeyError→404`, `ValueError→409/422`); (2) `main.py` +1 `include_router`; (3) `contracts/library.json` + registry test (~10 tests, theo mau `test_bee_01b_contracts`); (4) mo rong `test_library.py` HTTP layer qua TestClient (import→GET→tag→collection→trace→delete-guard→force). Import la local-path-only, scope `fs_root`, khong egress.
- Protected: khong migration; khong sua service semantics; `trace_post render_ids=[]` stub giu + danh dau.
- Acceptance: contract registry xanh + HTTP tests xanh + FE BFF doc duoc endpoint that.
- Rollback: go router include (service nguyen).

### MC-09. STT integration prerequisites (khong tai model) (P2, BE-D2)

- Related: STT BLOCKED/MODEL_MISSING.
- Correction (code-only, khong download): them `MIRO_STT_MODEL` (+device/compute) env override cho faster-whisper (hien hardcode "small", F-A-01) voi default giu; pin transcript schema (text/segments/timestamps/error/partial); integration path REA-Video→transcript chay offline voi stub-model tra MODEL_MISSING ro rang.
- Acceptance: env doi model khi co san; thieu model → BLOCKED co schema.
- Owner decision ve model (version/URL/checksum/RAM/egress) tach rieng o MD-02.

### MC-10. Research provider wiring con lai (P2, BE-D3)

- Scope: bat ky provider nao da co implementation nhung chua register trong `main.py:143-146` ma du dieu kien local-only (khong egress moi). Honest-empty default giu khi thieu provider.
- Acceptance: per-op table (search/read/channel/video/compare/to-project) cap nhat provider that + test.

### MC-11. Agent existing-tool activation (P2, BE-D3)

- Scope: chi tool paths hien co execution path (registry 6 tools) — wire them vao executor voi permission checks; giu label keyword-prototype; khong tuyen bo general agent.
- Acceptance: tool table + negative tests (unsupported intent, denied permission).

### MC-12.var_dir plumbing publisher touch_* (P2, BE-C3/C1)

- Related: F-NEW-01.
- Source: `publisher.py` goi `touch_verified/touch_unknown(plan, id)` khong `var_dir` → fallback env/C:\Miro\var, lech memory/file duoi isolation.
- Correction: truyen `var_dir` tu boot state xuong call sites (S effort).
- Acceptance: isolation test (2 var_dir khac nhau khong lan).

### MC-13. Contracts moi + stale-text (P2, BE-E)

- (a) Them `contracts/{platforms,projects,desktop,connections}.json` (27 EP) hoac ghi ro "intentionally uncontracted + rationale" tung domain; (b) sua publisher channel-enum text theo C3-open + re-encode UTF-8 publisher/render/README (mojibake); (c) sua handoff §10 counts 88→93 EP, studio 31→34 + 3 EP rows §9.3, health 1→3.
- Acceptance: registry test mo rong xanh + doc counts khop live boot (97 routes/93 EP).

### MC-14. Khoi phuc 73af5ed loosenings (P2, BE-C2/BE-D)

- 3 tests bi lam yeu: concurrency hammer (sequential hien tai) → khoi phuc multi-thread co lock (sau MC-02); notepad e2e → khoi phuc FakeOps run (khong chi existence); chrome no-reconnect probe → khoi phuc behavioral (khong chi substring).
- Acceptance: 3 tests manh xanh.

### MC-15. Lease + DispatchLock + worker_owner (P3, BE-C2)

- `lease_store.py:109-116` `.get()` thay `[]` (F-C2-5, XS); `DispatchLock` them `fcntl.flock` cho POSIX hoac danh dau Windows-only (F-C2-6, S); auto-RECOVER refresh `worker_owner` (F-C2-4, XS).
- Acceptance: 3 tests/notes.

### MC-16. F-NEW-02/03 + crash-bound docs (P3, BE-C3/BE-A)

- Ghi ro memory-vs-file contract + generation check (hoac document single-instance assumption); them `fsync` (lam trong MC-02); document crash-loss bound (audit tail ≤1 batch) vao runtime docs (F-A-03).
- Acceptance: docs + fsync code.

---

## GROUP C — SAFE FOLLOW-UP (khong chan phase)

### MC-17. Insert/create race semantics (P2→C, BE-B/BE-C1)

- F1 (FORCE/TOCTOU residual), F2 (create check-then-insert 500 thay 409), merge_publication read-modify-write race, _emit single-shot retry, Phase-A cross-process claim (O_EXCL). Chon scope single-writer + document, hoac lock tuong ung — lam sau MC-02.
### MC-18. Double-migrator lock + src ro (P3, BE-B)

- F6 locking/claim cho 2 process flag=1; F7 mo src `mode=ro` (LOW).
### MC-19. RECOVER_BUDGET comment + cache_stale receipt docs (INFO, BE-C2)

- F-C2-3 ten budget gay hieu lam (comment fix); N5 cache_stale no-receipt by-design (document).
### MC-20. Zero-auth loopback hardening tuy chon (INFO, BE-A)

- F-A-02: shared-secret header cho write endpoints neu threat model mo rong; hien tai accept-by-design (khong chan).

---

## GROUP D — OWNER DECISIONS (PO duyet, khong tu tac)

| ID | Quyet dinh | Facts | Thieu | Options | RRisks | Dieu kien verify/rollback |
|---|---|---|---|---|---|---|
| MD-01 | Production migration apply (AMBER-2) | Code+rehearsal PASS; no-migrate=access-loss; hashes da ghi | Apply-time recount | Apply 1 lan single-migrator / giu nguyen | Ghi sai co backup+rollback | Backup+sha256 4 file; single-migrator downtime; verify content tay (khong tin out-count); logger.exception; rollback=revert+xoa unified |
| MD-02 | STT model download | Candidate Zipformer vi, 500MB-1GB, 2-4GB RAM, Apache-2.0 conditional; version/URL/checksum CHUA pin; MIRO_STT_MODEL_DIR chua ton tai trong code | Pin version+URL+checksum+license-verify | Duyet model cu the / doi candidate / giu BLOCKED | Egress + disk + RAM + license | MC-09 xong truoc; download cach ly + hash-verify + offline inference test; xoa model = rollback |
| MD-03 | Diarization deps | Chua implementation/scope phan biet VAD/SR/diarization | Scope phase-1 vs phase-2 + deps | Duyet scope hep (VAD+labels co san neu co) / research tiep | Scope creep | Prereq: dinh nghia output schema + test fixtures |
| MD-04 | yt-dlp egress (H4) | Research co caps (200MB/1800s/allowlist-thieu); studio/adapters chua guards | Shared enforcement + allowlist + quota + approval flow | Duyet per-task approval + shared-guards / giu BLOCKED | Egress/SSRF/disk | MC-?? shared-guards (reuse research path, khong engine moi) + dry-run default + audit; tat flag = rollback |
| MD-05 | VLM/generation/paid | Gate DENY default dung; mo can bind+journal | Cost/approval/credential policy | Giu DENIED / duyet scoped | Cost + data-egress | Bind+journal + approval + budget cap |
| MD-06 | Multi-instance architecture | Hien tai single-instance bang deployment, khong enforce trong code | Quyet dinh: enforce lock vs scope single | Enforce (MC-02 lock + lifetime hold) / document hazard | 2-process LWW silent-loss | Sau MC-02: test 2-process |
| MD-07 | Permission persistence/retention | Volatile hien tai = fail-closed co chu y; chua expiry/revoke/policy | Semantics mong muon | Giu volatile / persist scoped | Stale-approval reuse | Dinh nghia lifetime + revoke + test restart |
| MD-08 | Remote auth (LAN/Internet) | Localhost-only hien tai; mo rong can authN | Threat model + auth design | Giu localhost / thiet ke authN (ngoai phase) | Credential exposure | Khong lam trong Phase 01B |

Khong gop 8 quyet dinh thanh 1 approval chung. Khong dung proposal-doc lam approval.

---

## Dependency order + parallel plan

- Wave 1 (song song): MC-04, MC-05, MC-13c (docs), MC-15, MC-19, MC-09.
- Wave 2 (sau Wave 1): MC-01, MC-03, MC-07, MC-12, MC-14-concurrency (doi MC-02), MC-06, MC-10, MC-11.
- Wave 3 (doi MC-02): MC-02 → MC-14-concurrency, MC-16, MC-18.
- MC-08 (Library) doc lap, co the chay song song bat ky luc nao.
- Shared files: `registry.py` (MC-01/03/18) — 1 owner BE-B lam tuan tu; `store.py schedule` (MC-02/16) — 1 owner BE-C3; `main.py` (MC-04/MC-08/MC-10) — gop 1 commit.
- Xung dot: publisher touch_* (MC-12) vs merge race (MC-17) — lam MC-12 truoc.
- Re-review: AMBER-1 truoc integrate; MD items co approval rieng tung cai (AMBER-2).

## Final stop conditions

1. Group A 7/7 xanh (tests + acceptance moi item).
2. Full suite 519/519 (0 fail, 0 order-dep) tren ca A va B worktrees.
3. Group B hoan tat (it nhat MC-08 + MC-13 + MC-07).
4. MD-01 + MD-06 co quyet dinh PO (du la "giu nguyen").
5. Independent Re-review 1 luot → moi integrate/push.
