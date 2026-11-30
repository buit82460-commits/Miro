# RESEARCH CORRECTIONS — Adversarial Round (DeerFlow @ 5f513a64)

- Snapshot: `5f513a64ace8da64278fc3f6592024cfce7f960e` (read-only, khong sua code, khong commit).
- Inputs: `DIFFERENTIAL-ANALYSIS.md` (36 TB, Atlas gap 9 muc, 10 nghi ngo) + `ADVERSARIAL-FINDINGS.md` (31 ADV) + `MACHINE-COVERAGE-RECONCILIATION.md` (AST 61.342 vs 54.647 rows) + `capabilities.jsonl` (89 dong ban dau).
- Output vong nay: capabilities.jsonl append DF-CAP-0090...0095 (95 dong) + sua claims truc tiep + file nay.

## 1. Capabilities moi (dedup, ID tiep 0090...)

| Cap | Nguon | Status | Ghi chu dedup |
|---|---|---|---|
| DF-CAP-0090 checkpoint surgery | TB-035 + ADV-010 | STATIC_TRACED | MISSING that duy nhat; khong trung cap cu (khong DF-CAP nao neu checkpoint_patches.py) |
| DF-CAP-0091 trace context + log redaction | TB-029 gap + ADV differ §4a-5 | STATIC_TRACED | Bo sung DF-CAP-0036 (0036 chi factory + resolvers) |
| DF-CAP-0092 Helm/provisioner inventory | ADV-001 | DOC_ONLY | Child cua DF-CAP-0038 (0038 chi compose/nginx surface); 30 tracked files |
| DF-CAP-0093 eval/benchmark inventory | ADV-002 | DOC_ONLY | Tach khoi DF-CAP-0050 (0050 la tests inventory, loai tru eval scripts) |
| DF-CAP-0094 operator record/replay/fencing | ADV-003 | DOC_ONLY | Child cua DF-CAP-0037 (0037 chi neu ten surface); them mutation warning |
| DF-CAP-0095 class-path dynamic activation | TB-019/Q3 + ADV-030/070 | STATIC_TRACED | Hub chung cho sandbox.use + provider adapters + resolve_variable; khong tach nho hon |

Khong cap hoa rieng (ly do): task_tool_caller -> thuoc DF-CAP-0020/0021 (MCP plane, khong du body de tach); activation_decisions.py -> thuoc DF-CAP-0040 (file-level, chua doc body); goal-reply wiring -> thuoc DF-CAP-0017/0077 (chua doc body); skill cancel semantics -> DF-CAP-0022 limitations; env inventory -> DF-CAP-0074 limitations; NLU chi tiet -> DF-CAP-0063 limitations; Redis matrix / channel matrix / scope-vs-authz / tool-priority / plugin-boundary / dep pins -> ghi limitations cua cap cha (chua du body de tach cap con trung thuc).

## 2. Claims da sua (file + phuong phap dem)

| Claim cu | So dung | Phuong phap | File sua |
|---|---|---|---|
| 24 public skills | 23 dirs / 106 tracked files | `git ls-files skills/public` + dem thu muc truc tiep | Overview §2/§4d; DF-CAP-0046/0071; ADV-021 FALSE CLAIM |
| 9 sandbox providers | 8 (7 community: aio/boxd/e2b/boxlite/tenki/opensandbox/vefaas + local) | Liet ke community/ truc tiep (boxlite + tenki nam ngoai pattern `*_sandbox`) | Overview §2/D4; DF-CAP-0013 features; ADV-023 |
| 11 adapters / 8 adapters | 9 adapter files (patched_openai/deepseek/minimax/stepfun/mimo + vllm/mindie/codex/claude; + factory/selection/reasoning/credential_loader la infra, khong phai adapter) | Liet ke models/*.py truc tiep | DF-CAP-0063 description; ADV-022 |
| 54.647 symbols = production surface | 54.647 rows = 46.175 code defs + 3.854 constants + 2.618 TS exports; 65,9% TEST; PROD backend ~12,8-14,2k (±5% vs AST) | Machine AST walk + inventory composition | Overview §4; Coverage §1; ADV-091 |
| 226 entry points | 226 app-shell rows (zero fastapi-route); API that ~297 decorators/54 files + 68 tool files + 12 workers chua taxonomy | Scan decorators + tool-def + worker files doc lap | Overview §4; Coverage §1; ADV-081 relabel |
| 78 STATIC + 1 + 1 + 1 + 11 = 89/92 | 95 = 78 STATIC_TRACED (bao gom 11 TEST_VERIFIED-partial) + 5 DOC_ONLY + 1 BLOCKED + 11 partial-scoped | TEST_VERIFIED la subset, khong cong rieng | Overview §4; Coverage §1-d29; ADV-080 |
| dup + .env misclassified | Go `.env.example` khoi implementation_symbols (chuyen references); danh dau shared wizard/providers.py o 0065/0068 | Machine §6 | DF-CAP-0065/0068/0074; ADV-090 |
| Helm 27 vs 30 / skills 105 vs 106 | 27/105 = never-evidenced-of-tracked trong 30/106 tracked | Phan biet tracked vs uncovered | DF-CAP-0092 limitations; ADV-092/093 RECONCILED |

## 3. RESOLUTIONS tung ADV (31 findings)

- ADV-001 Helm: FIXED — DF-CAP-0092 (DOC_ONLY inventory, body mo).
- ADV-002 eval/benchmark: FIXED — DF-CAP-0093 (DOC_ONLY, thresholds UNKNOWN).
- ADV-003 operator scripts: FIXED — DF-CAP-0094 (DOC_ONLY + mutation warning).
- ADV-004 skills content-level: FIXED (LOW) — DF-CAP-0071 limitations ghi ro package-level.
- ADV-010 checkpoint_patches: FIXED — DF-CAP-0090 (STATIC_TRACED, drift risk that).
- ADV-011 reflection hub: FIXED (partial) — DF-CAP-0095 implementation_symbols hub-level; body package mo.
- ADV-012 goal/journal body: GHI NHAN — Overview Limitations §5 muc 2 (body 47-144KB chua vet).
- ADV-020 46 routers: VERIFIED (loai tru, khong phai finding).
- ADV-021 24 skills: FIXED — 23 dirs/106 files moi noi.
- ADV-022 adapters: FIXED — recount 9 files trong DF-CAP-0063.
- ADV-023 sandbox 8-vs-7: FIXED — chot 8 (7 community + local) trong DF-CAP-0013 + Overview.
- ADV-024 harness boundary 66 refs: GIU NGUYEN — chua doc test_harness_boundary body + phan loai 66 refs; claim giu o muc STATIC, khong nang.
- ADV-030/070 RCE-by-config: FIXED (cap) + MO (guard) — DF-CAP-0095 ghi attack surface + mitigation hien tai; allowlist/test-bypass mo cho code-owner.
- ADV-031 tool priority: GHI NHAN — DF-CAP-0004 limitations (conflict-resolution chua ghi); chua du body de cap moi.
- ADV-032 plugin-vs-MCP boundary: GHI NHAN — DF-CAP-0019/0028 limitations; bypass test mo (uu tien sau ADV-071).
- ADV-040 langchain-mcp-adapters: GHI NHAN — WS26 log evidence; dependency map day du chua thuoc pham vi Atlas hien tai, de nghi WS trien khai ap pin `mcp>=1.13,<2`.
- ADV-041 extension-api pin: GHI NHAN — DF-CAP-0019 co contract version; contract-drift gate mo.
- ADV-042 Redis matrix: GHI NHAN — chua cap hoa (chua du body); de xuat wave tiep theo.
- ADV-050 scope-vs-authz: GHI NHAN — DF-CAP-0011/0067 limitations; eval thuoc DF-CAP-0093.
- ADV-051 channel matrix: GHI NHAN — DF-CAP-0017 limitations; collision UNKNOWN (Q6).
- ADV-052 tools.py body: GHI NHAN — DF-CAP-0056 limitations giu PARTIAL hieu dung (Atlas da tu nhan).
- ADV-060 0 RUNTIME/E2E: GHI NHAN TRUNG THUC — Overview §4/§5 + Coverage §4d/§4e bo sung runtime_proof NONE/PARTIAL; cam dien giai STATIC thanh hoat dong.
- ADV-061 11 TEST_VERIFIED: FIXED nhan — doi thanh "11 PARTIAL-TEST (scoped)" moi noi + pham vi tung cap trong runtime_requirements.
- ADV-071 MCP local-command: MO — bypass test chua co; uu tien security cao nhat cho wave tiep theo.
- ADV-072 Fernet rotation: GHI NHAN — DF-CAP-0029 co rotation/consumers/redaction; fail-semantics chi tiet mo cho WS sau.
- ADV-080 arithmetic: FIXED — dinh nghia TEST_VERIFIED ⊂ STATIC + bang cong dung 95.
- ADV-081 mislabel: FIXED — relabel "app-shell entries" + mo taxonomy.
- ADV-082 nostr/github: GHI NHAN (MINOR) — DF-CAP-0017 limitations; dinh nghia provider chua pin.
- ADV-090 dup: FIXED — go .env, danh dau shared refs.
- ADV-091 inflated: FIXED — breakdown moi noi.
- ADV-092/093 count: RECONCILED — tracked vs uncovered.

## 4. Nghiem ngo Team B (10 muc)

1. Middleware order — REJECTED (extension ordering co test pin) / PARTIAL-OPEN (internal chain chua pin) — DF-CAP-0003.
2. Capability staleness — CONFIRMED (design) + UNKNOWN (owner/cadence) — DF-CAP-0064 limitations.
3. sandbox.use RCE — PARTIALLY CONFIRMED — DF-CAP-0095.
4. checkpoint_patches — REJECTED (khong test) + CONFIRMED (drift risk) — DF-CAP-0090.
5. code-vs-data boundary — UNKNOWN, can owner test — DF-CAP-0019 limitations.
6. dedupe/collision — PARTIALLY CONFIRMED (sanitize co) + UNKNOWN (collision-proof) — DF-CAP-0017 limitations.
7. thinking 2-path fuzz — CONFIRMED design + UNKNOWN fuzz — DF-CAP-0007 limitations.
8. admission FIFO — REJECTED (khong test) + UNKNOWN (stress) — DF-CAP-0007.
9. get_app_config hot-path — UNKNOWN toan bo — DF-CAP-0028 limitations.
10. Blind-spot list — CONFIRMED — phu boi §4b differential + DF-CAP-0090...0095.

## 5. Coverage trung thuc (thay 1 con so %)

Files 4829/4829 (100%) | evidence 698 (14,5%), chua evidence 4131 (85,5%) | PROD backend ~12,8-14,2k defs | entries 226 app-shell (API/tool/worker chua taxonomy) | caps 95 (78 STATIC incl. 11 partial + 5 DOC_ONLY + 1 BLOCKED) | runtime proof 0 full, 11 partial-scoped. Chi tiet Coverage §4e.

## 6. Chua lam (cho wave tiep theo, co uu tien)

1. Bypass test MCP local-command (ADV-071) + allowlist decision sandbox.use (ADV-070) — security boundary.
2. Redis fallback matrix (ADV-042), channel identity/dedupe (ADV-051), scope-vs-authz + eval (ADV-050).
3. Tool priority order (ADV-031), plugin-vs-MCP boundary test (ADV-032), Fernet fail-semantics (ADV-072).
4. Harness 66 refs phan loai (ADV-024), reflection/ body (ADV-011), goal/journal/executor body (ADV-012/052).
5. mcp pin ap dung + dependency map day du (ADV-040, can WS trien khai, vuot docs-only).
