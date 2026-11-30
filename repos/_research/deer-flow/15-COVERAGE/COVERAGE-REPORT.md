# 15-COVERAGE — Coverage Report (Atlas, cập nhật từ bản WS12 sơ bộ)

- Snapshot cứng: `C:\Miro\repos\deer-flow @ 5f513a64ace8da64278fc3f6592024cfce7f960e` (main, `git status` sạch tại thời điểm WS12; WS11 xác nhận lại sạch).
- Nguyên tắc: SOURCE FIRST, read-only, không sửa code, không runtime/test.
- Output: `02-SOURCE-INVENTORY/{symbols,files,entry-points}.jsonl` + `evidence-files.json` + `coverage-by-domain.json`.
- **Hiệu chỉnh so với bản WS12 sơ bộ**: bản cũ viết khi `18-SUBAGENT-WORKSTREAMS/` mới có 10 file ("WS09 không tồn tại"). Hiện thư mục đã có **đủ 11 file WS01–WS11** (WS09 `WS09-auth-hitl-security.md` ghi 10:43 cùng ngày). Reconciliation dưới đây đối chiếu trên **11/11 WS**.

## 1. Inventory — số liệu từ quét thật (AST Python + regex TS/TSX)

| Chỉ số | Giá trị |
|---|---|
| File tracked (`git ls-files`) | 4829 = DISCOVERED |
| File code quét AST/regex (2554 py + 644 ts/tsx) | 3198 = INDEXED |
| File còn lại (docs/config/yaml/tests fixtures/public...) | 1631, chỉ ghi package/domain, không trích symbol |
| Symbols trích được | **54647 rows** (khớp file; composition: 46175 code defs + 3854 constants + 2618 TS exports; **65,9% TEST-path = 35995 rows**; PROD backend defs ≈ **12,8–14,2k** ±5%. Đọc 54.647 như production surface = inflated ~3–4× — ADV-091) |
| Entry points | **226 rows / 175 unique keys / 146 files** nhưng kinds chỉ là **app-shell** (main-guard/factory/nextjs/ts-default-export — zero fastapi-route). API surface thật (~297 route decorators/54 files + 68 tool files + 12 workers + ~46 main-guards unlisted) chưa taxonomy (ADV-081: relabel "app-shell entries") |
| Capabilities hợp nhất (Atlas dedup chéo) | **173** (`05-CAPABILITIES/capabilities.jsonl`, DF-CAP-0001…0173; DF-CAP-0075 BLOCKED verifier; DF-CAP-0088/0089 wave cuối; **+6 adversarial DF-CAP-0090…0095 DOC_ONLY/STATIC_TRACED research-only** + **+10 WS29-sweep DF-CAP-0096…0105 STATIC_TRACED** + **+18 WS30-merge DF-CAP-0106…0123 STATIC_TRACED aggregate** + **+50 WS31-tách DF-CAP-0124…0173 STATIC_TRACED**; DF-CAP-0042 DOC_ONLY→STATIC_TRACED via WS31B-003; DF-CAP-0106 STATIC→TEST_VERIFIED via WS32; snapshot 5f513a64 không đổi) |

Schema `symbols.jsonl`: `qualified_name, type, file, start_line, end_line?, signature?, package, exported?`.
Schema `files.jsonl`: `file, package, domain_guess`. `package` = `deerflow.*` / `app.*` / `frontend:<path>` / `(other)`.
**Schema note (F-AUD-07)**: `implementation_symbols` trong `capabilities.jsonl` là free-text human-readable (vd `"backend/app/gateway/app.py:1141 create_app"`, `"oidc.py + pat.py + login_throttle.py"`), KHÔNG join máy được với tracked-files — join chuẩn là `evidence-files.json` (698 keys). Số ANALYZED 25.3% dựa trên `evidence-files.json`, không dựa trên capability strings.
`domain_guess` là heuristic theo prefix path (19 backend domains + frontend routes/core/components + tests/docs/deploy...), dùng để đối chiếu, không phải chân lý kiến trúc.

### Rule dedup capability (Atlas)

- Mỗi WS tự đánh DF-CAP-xxx riêng → trùng nhau (ví dụ WS01-007 durable batch = WS10 batch; WS01-022 MCP tasks = WS03-MCP-04 = WS10 MCP plane).
- Atlas gộp các mục trùng thành **1 dòng DF-CAP-xxxx toàn cục**, giữ mọi evidence từ các WS trong `implementation_symbols`, ghi nguồn WS trong description ("Dedup: gộp …").
- ID cũ của WS (WS01-001, WS02 DF-CAP-001…) **không dùng để tra cứu chéo** — chỉ dùng DF-CAP-xxxx trong `05-CAPABILITIES/capabilities.jsonl`.
- Tổng: **173 capabilities** (75 wave 1+2 + 12 wave 3 DF-CAP-0076…0087 + 2 wave cuối DF-CAP-0088/0089 + **6 adversarial DF-CAP-0090…0095** + **10 WS29-sweep DF-CAP-0096…0105** + **18 WS30-merge aggregate DF-CAP-0106…0123** + **50 WS31-tách DF-CAP-0124…0173**), **153 STATIC_TRACED (bao gồm 15 TEST_VERIFIED-partial ⊂ STATIC)** + 4 DOC_ONLY (DF-CAP-0050 tests inventory + DF-CAP-0092 Helm + DF-CAP-0093 eval/benchmark + DF-CAP-0094 operator-scripts; DF-CAP-0042 đã STATIC_TRACED via WS31B-003) + 1 BLOCKED-suite (DF-CAP-0075 runtime verifier) + 15 TEST_VERIFIED partial (scoped, round 2–6: WS24→WS25→WS26→WS27→WS32; 0106 mới nâng WS32). **TEST_VERIFIED là subset của STATIC_TRACED, không cộng riêng** (ADV-080 đã chốt; cộng riêng đều sai). Không mục nào đạt IMPORT/CALL/RUNTIME/E2E full — mọi behavior claim ở mức code-reading, chưa runtime proof (ADV-060).
- **Rule dedup wave 2 (WS13–WS17)**: 24 capability mới DF-CAP-0051…0074 đều là **child deepening** của capability wave 1 (ghi rõ parent trong description, ví dụ DF-CAP-0052 child of DF-CAP-0013), không thay thế/ghi đè dòng cũ — vì WS wave 2 đọc body sâu bên trong phạm vi capability đã tồn tại, không tạo domain mới. Ngoại lệ duy nhất là DF-CAP-0075 (WS18 verifier evidence, BLOCKED). Mức cao nhất wave 2 là STATIC_TRACED theo đúng chỉ thị (không capability nào vượt mức này khi chưa chạy).
- **Rule split WS31 (P2g)**: 50 caps DF-CAP-0124…0173 đều là **split child** của aggregate caps WS30 (ghi rõ `Split child of DF-CAP-01xx` + nguồn WS31x-00y trong description), không xóa/collapse caps cha (cha giữ làm subsystem index). 3 proposals không tách mà supplement vào caps có sẵn (WS31B-001→0057, WS31C-CH-Dedupe→0017, WS31B-003→0042 DOC_ONLY→STATIC). Mức cao nhất WS31 là STATIC_TRACED (chưa runtime — trừ 0106 nâng WS32).

## 2. Trạng thái file coverage (chưa runtime)

| Level | Định nghĩa | Số lượng |
|---|---|---|
| DISCOVERED | file có trong `git ls-files` tại snapshot | 4829 |
| INDEXED | file code đã parse ra symbols + package/domain | 3198 files → 54647 symbols |
| READ | file được ít nhất 1 WS trích dẫn làm evidence (path khớp, kể cả path tương đối được resolve) | **~698 files** (11 WS wave 1) + wave 2 đọc sâu nhưng trích dẫn body trong file đã READ/chưa-index (xem §4b reconciliation wave 2) |
| ANALYZED | symbols nằm trong file READ (ước lượng trên, chưa đếm thủ công từng symbol) | **~13804 symbols (25.3%)** — wave 1; wave 2 tăng độ sâu trong cùng file, không tăng nhiều READ mới |
| TRACED | quan hệ caller/callee, luồng, capability map — nằm trong báo cáo từng WS | định tính (wave 2: WS13 8 flows, WS16 8 flows props→hook→client→API) |
| IMPORT/CALL/TEST/RUNTIME/E2E | 15 TEST_VERIFIED partial (round 2–6: WS24 197 PASS → WS25 8 caps → WS26 11 caps → WS27 14 caps → WS32 15 caps; xem §4d/§4f/§4h) — còn lại chưa chạy hoặc STATIC | 15/173 |

Đối chiếu trên **11/11 báo cáo**: WS01–WS08 + WS09 (`auth-hitl-security`) + WS10 (`scheduler-mcp-tasks`) + WS11 (`projects-tui-ops`).

## 3. Coverage theo domain (READ/total files)

Mạnh (≥50%): `gateway/routers` 87% (41/47), `channels` 83% (30/36), `interaction/tui` 73%, `workspace/projects` 71%, `background/scheduler` 67%, `background/mcp-tasks` 67%, `workspace/uploads` 67%, `gateway` 51%, `mcp` 58%, `sandbox` 50%, `workspace/storage` 50%, `background/subagent-batches` 50%, `browser/delegated` 50%, `contracts` 69% (9/13).

Trung bình (20–45%): `extension` 43%, `trust/gateway-auth` 43%, `operator/scripts` 40%, `frontend/core` 29%, `agent-runtime/delegation` 27%, `models` 26%, `agent-runtime` 20%, `agent-runtime/run` 22%, `trust/authz` 29%, `skills` 29%, `tools` 35%.

Cải thiện nhờ WS09–WS11 (so với bản 10-WS): `trust/*` (credentials/guardrails/HITL/authn) từ "mới nêu tên" lên STATIC_TRACED ở mặt config+wiring; `interaction/tui` 73%; `workspace/*` ≥50%; `background/*` ≥50%; `operator/scripts` 40%.

## 4. Khoảng trống còn lại (domain READ < 20% hoặc = 0, file code thật)

> **Trạng thái sau wave 2 (WS13–WS18, 2026-11-30)**: các mục 1, 2, 4, 6, 7, 8 (một phần), 11 đã được phủ body ở mức STATIC_TRACED qua DF-CAP-0051…0074 — chi tiết xem §4b. Các mục dưới đây giữ nguyên để truy vết lịch sử, mức phủ mới ghi trong ngoặc [WAVE2].

1. **`sandbox/aio` 0/15** [WAVE2: ĐÃ PHỦ body — WS13 §1–§3 → DF-CAP-0052/0053/0054 STATIC_TRACED; còn dư địa vét từng dòng L1008+/L1076+/local_backend L614+] — toàn bộ `community/aio_sandbox/` (provider, backend local/remote, ownership redis/memory, quarantine, network_proxy): provider container chính cho deploy, chưa WS nào đọc body.
2. **`trust/typesafe` 0/5 + `trust/openai-decisions` 0/2 + `trust/approvals` 0-1/7 + `trust/guardrails` 0-1/6** [WAVE2: ĐÃ PHỦ body — WS14 §1–§4 → DF-CAP-0057/0058/0059/0060 STATIC_TRACED; WS09 wiring + WS14 body giờ khớp hai đầu] — WS09 đọc provider/middleware/policy config nhưng body risk-gate sâu (typesafe 23KB, openai_decisions, approvals store) mới ở mức nêu tên.
3. **`sandbox` core 13/26 (50%) nhưng `sandbox/tools.py` (~169.5KB/3863 dòng — đính chính WS28, không phải `tools/tools.py` 18.5KB/386L) + `middleware.py` mới đọc 1 phần** [WAVE2: PHỦ MỘT PHẦN — WS13 §1.5–1.9 → DF-CAP-0056 (lease/serialization/middleware/prewarm/identity/exceptions); `tools.py` mới grep defs + vùng resolve/mask chính, body tool thuộc WS04 vẫn mở] (WS04 đọc sâu, còn lease/acquire/env_policy/artifact_snapshot mới liệt kê).
4. **`community-providers` 1/75** [WAVE2: ĐÃ PHỦ matrix — WS15 §2–§6 → DF-CAP-0063/0064/0065/0066/0067/0068 STATIC_TRACED (adapters/factory/selection, managed catalog 14 presets, credentials single-owner, ~36 dirs search/fetch/knowledge/sandbox matrix + BLOCKED từng provider, wizard 27 entries); body từng provider chưa deep-read từng dòng] — 75 file search/fetch/sandbox providers (ddg, tavily, exa, firecrawl, e2b, boxd...) mới chỉ inventory tên + contract `web_fetch` stateless; body chưa đọc.
5. **`channels/github-app` 1/8** [WAVE2: KHÔNG CHẠM — vẫn mở] — dispatcher/identity/triggers/run_policy/app_auth mới nêu tên (WS02 F4).
6. **`frontend/components` 1/288, `frontend/routes` 1/51, `frontend/src` 4/152** [WAVE2: ĐÃ PHỦ phân loại + trace — WS16 → DF-CAP-0069/0070 STATIC_TRACED (253 tsx + 27 api + 26 hooks phân loại UI_ONLY/BACKEND_CONNECTED/MOCK-nhánh + 8 flows); body từng component chưa deep-read] — WS06 map route→API tốt nhưng body component/route handler (chat render, browser-view, settings, shares...) chưa đọc.
7. **`skills-content` 2/107, `skills` runtime 15/51** [WAVE2: ĐÃ PHỦ body — WS17 §2–§4 → DF-CAP-0071/0072 STATIC_TRACED (23 packages thực tế, hiệu chỉnh 24→23; prompt cache/wiring + mutation journal 0046 5 tables)] — 24 public skills + scan/mutation/review pipeline mới inventory (WS08-F14).
8. **`persistence` 15/174, `config` 10/69** [WAVE2: ĐÃ PHỦ body lõi — WS17 §5–§6 → DF-CAP-0073/0074 STATIC_TRACED (checkpointer sync/async/cached/thread_spans + database/checkpointer/skill configs + v68 keys đến L2316 + heads 0064); `config.example.yaml` sau L2316 + repositories còn lại vẫn mở] — migrations versions, repositories, 69 module config (schema v68) mới chạm bề mặt.
9. **`tests` 161/1436 (11%)** [WAVE2: PHỦ PHÂN LOẠI + BLOCKED TRUNG THỰC — WS18 §3 → DF-CAP-0075 BLOCKED (backend 1285 top-level/1436 recursive hiệu chỉnh brief cũ; root 27; FE unit 385; e2e 107 specs; markers live 5/integration 21/benchmark 15/bundled 20/posix-gated 46); 2 test chạy thử ERROR do môi trường, không suy thành lỗi code] — WS07 đếm suites nhưng chưa đối chiếu test↔source theo file.
10. **`extension` host 10/23, `extension/contract` 2/19** [WAVE2: KHÔNG CHẠM — vẫn mở] — manager/loader/gateway routers + 19 module contract mới đọc 1 phần.
11. **`models` 5/19** [WAVE2: ĐÃ PHỦ body — WS15 §3 → DF-CAP-0063/0064 STATIC_TRACED (11 adapters + factory transforms + selection + managed catalog); patch body từng adapter file chưa đọc hết] — providers patch + reasoning contract + admission mới liệt kê.
12. **`integrations` (lark_cli 158KB + broker) 1/3, `tracing/reflection` 1–2/6, `deploy` Helm 3/30, `frontend/tests` 1/526** [WAVE2: KHÔNG CHẠM body — WS18 chỉ phân loại suites FE tests, không đọc body] — các surface vận hành/tích hợp ít ai owned (F8/F10/F11/F12 WS08).

### 4b. Reconciliation wave 2 (WS13–WS18 → DF-CAP-0051…0075)

| WS | Phạm vi phủ | DF-CAP mới | Mức | Ghi chú trung thực |
|---|---|---|---|---|
| WS13 sandbox-aio-deep | sandbox interface + local + AIO lifecycle/exec/backend + lease/middleware/prewarm + 6 providers còn lại (AGENTS.md+grep) | 0051–0056 (child of 0013) | STATIC_TRACED | Body sâu §1–§3; §4 mức CƠ BẢN ĐẠT (provider ~1600L chưa vét từng dòng); verify chưa chạy (lệnh chuẩn `make test-blocking-io` ghi trong WS13 §9) |
| WS14 trust-plane-deep | typesafe client/connection/validation + openai-decisions + guardrails 5 files + approvals middleware/policy/reviewer + PII + oauth deploy | 0057–0062 (child of 0013/0040/0031/0041/0010/0030) | STATIC_TRACED | Khớp hai đầu với WS09 wiring; trust invariant lặp lại toàn plane; fail-closed gate/approval vs fail-open PII |
| WS15 community-providers | provider_credentials + models adapters/factory/selection + managed catalog 14 presets + ~36 dirs matrix + wizard 27 + env template | 0063–0068 (child of 0007/0028/0029/0032/0011/0045) | STATIC_TRACED | 100% provider cần key/mạng BLOCKED trong vét (offline, không key thật); hiệu chỉnh WS12 "1/75"→~36 dirs; gap ZAI template/YDC note còn mở |
| WS16 frontend-components-deep | 253 tsx + 27 api + 26 hooks + 4 hooks/lib phân loại + 8 flows props→hook→client→API | 0069–0070 (child of 0024/0025/0034) | STATIC_TRACED | Không tồn tại component MOCK độc lập (MOCK = runtime branch); input-box ~3200 dòng là file rủi ro cao nhất; hiệu chỉnh WS12 "1/288 đã vét" |
| WS17 skills-persistence-config | 23 packages body (hiệu chỉnh 24→23) + wiring/cache/state/mutation 0046 + checkpointer + config v68 + env map | 0071–0074 (child of 0022/0046/0049/0028) | STATIC_TRACED | config.example.yaml sau L2316 chưa đọc; skill_mutations writer service chưa xác định (câu hỏi mở WS17 Q2) |
| WS18 runtime-verifier | static PASS + suite phân loại + BLOCKED trung thực + logs WS18-T00/T01/T02 | 0075 BLOCKED | BLOCKED | 0 PASS runtime thật; PASS duy nhất static/compileall; 2 test chạy thử ERROR môi trường (không suy thành lỗi code); hiệu chỉnh số liệu brief (1269→1285 top-level, 33→27 root) |

### 4c. Reconciliation wave 3+4+cuối (WS19–WS23 → DF-CAP-0076…0089)

| WS | Phạm vi phủ | DF-CAP mới | Mức | Ghi chú trung thực |
|---|---|---|---|---|
| WS19 github-ext-lark | GitHub webhook→agent full chain + IM tail (nostr/feishu/wechat/notify-groups) + ops routers + browser_capability/share_fork/skill_export + 19 examples packaging + lark deep | 0076–0080 + 0086 (6 caps, child of 0018/0017/0015/0022/0019/0035) | STATIC_TRACED | Đọc body đầy đủ từng file; §5 mục 5 (github-app) và §4 mục 12 (lark/tracing/deploy) giờ ĐÃ PHỦ ở mức chain/packaging |
| WS20 tools-config-tail | tool assembly body 386L + 14 builtins + config tail L2316–3814 + 5 memory backends + 58 middlewares inventory + batch/lease/fence + checkpointer sync/async + run-events + frontend prefs/i18n/notify/browser-WS | 0081–0085 + 0087 (6 caps, deepening of 0004/0028/0010/0003/0006/0049/0024/0025) | STATIC_TRACED | §4 mục 8 (config sau L2316) ĐÃ PHỦ key-level; per-middleware bodies vẫn thuộc WS01/WS18 |
| WS21 open-questions | Verdict 28 mục §5 + câu hỏi WS: 14 ANSWERED / 15 PARTIAL / 8 UNKNOWN | — (không thêm cap, chỉ verdict) | — | Mỗi PARTIAL/UNKNOWN ghi rõ file+lines cần đọc tiếp — WS22 thực hiện |
| WS22 wave 4 | Vét trực tiếp 15 PARTIAL: middleware tail L519+ (ANSWERED) + assembly call sites (ANSWERED) + batch deploy (ANSWERED in-Gateway) + retention (ANSWERED LRU/TTL+prune API) + stream-bridge rule (ANSWERED) + reload_boundary middlewares (ANSWERED: không có entry) + diagnostics surface (ANSWERED: GET /api/plugins/diagnostics) + OAuth body (ANSWERED) + knowledge buckets (PARTIAL thu hẹp) + threads_meta (PARTIAL: không repair job) + memory timer (PARTIAL: còn migrate scripts) + DeltaChannel (ANSWERED: TaskNotesChannel + _COMPOSE_MAX_DEPTH=8) + race (BLOCKED giữ nguyên) + purge/marker/mode (ANSWERED 3/3: stale-bounded / skew-safe / fail-loud) + UNKNOWN cũ (4 ANSWERED: skill-reviewer CI, SOUL, config-tail; 2 PARTIAL: branch-history, PII-seed, chart-js; 1 UNKNOWN còn lại: Q24 paid-skill guard) | — (không thêm cap, chỉ đóng verdict) | STATIC_TRACED / BLOCKED | Tồn đọng: 6 PARTIAL nhỏ + 1 UNKNOWN (Q24) + 1 BLOCKED (race runtime); không sửa code, không đổi revision |
| WS23 wave cuối | Vét nốt 6 PARTIAL + 1 UNKNOWN WS22: buckets mapping (ANSWERED: 3 slots registry, tên do operator/extension) + threads_meta chiều thắng (ANSWERED: checkpoint thắng nội dung, meta thắng ownership, fence loại trừ lệch) + migrate scripts user-scope (ANSWERED: per-user buckets, owner map từ threads_meta, conflicts dir, idempotent) + branch-history (ANSWERED: branch seed từ snapshot + per-turn run_id #4458) + PII-seed (ANSWERED: seed verbatim, redact chỉ model-bound) + chart-js exec (ANSWERED: sandbox subprocess, không allowlist riêng) + Q24 paid guard (ANSWERED: không quota trong tree, key từ env, guard = env scrub + required-secrets) + race (BLOCKED giữ nguyên) | 0088–0089 (2 caps, deepening of 0011/0048) | STATIC_TRACED / BLOCKED | 0 PARTIAL, 0 UNKNOWN; 1 BLOCKED race runtime; không sửa code, không đổi revision |

**Khoảng trống còn lại sau wave 3+4+cuối**: §4 mục 5 (github-app) ĐÃ PHỦ chain; mục 8 (config tail) ĐÃ PHỦ; mục 12 (lark/tracing/deploy) ĐÃ PHỦ lark-chain, còn tracing/reflection body + Helm body sâu; mục 3 (sandbox/tools.py ~169.5KB/3863L — đính chính WS28) và mục 6 (frontend body từng component) vẫn mở cho wave tiếp theo. **WS23 đã đóng toàn bộ 6 PARTIAL + 1 UNKNOWN còn lại của WS22 → 0 PARTIAL, 0 UNKNOWN** (chi tiết `WS23-wave5-final-close.md`); chỉ còn 1 BLOCKED race runtime cần env. Capabilities: **89** (DF-CAP-0001…0089; +2 wave cuối: 0088 workspace-search slot, 0089 history-seed).

### 4e. Reconciliation vòng adversarial (Team B blind map + Red Team + machine, 2026-11-30, research-only)

Vòng verify độc lập 3 cánh trên cùng snapshot 5f513a64, không sửa code, không chạy runtime:

- **Team B blind map** (36 TB-xxx, 16 domains, 10 nghi ngờ): 20 MATCH / 15 PARTIAL / **1 MISSING thật (TB-035 checkpoint surgery)**; 0 hallucination. Team B đạt ~55–60% coverage Atlas (59/89 chạm) — mạnh nhất ở đếm định lượng (46 routers, 14 providers, ~20 startup paths, 61 middlewares) và phát hiện gap checkpoint-surgery.
- **Red Team** (31 ADV: 3 HIGH / 13 MEDIUM / 6 LOW trong bản findings + 9 counting/contradiction): CONFIRMED 27 (trong đó ADV-020 là VERIFIED-đúng loại trừ; ADV-092/093 là UNRESOLVED COUNT đã reconcile: 27/105 = never-evidenced-of-tracked trong 30/106), FALSE CLAIM 1 (ADV-021: 24→23 skills), CONTRADICTION/UNDERCOUNT 3 (ADV-080 evidence-arithmetic, ADV-023 sandbox 8-vs-7, ADV-022 adapters 8-vs-9).
- **Machine reconciliation** (AST 61.342 vs 54.647 rows): PROD backend khớp ±5% (phương pháp lệch ở TEST + nested defs); 226 rows khớp file nhưng thiếu API taxonomy; files inventory 4829/4829 (100%); evidence-files 698 keys → **4131 files (85,5%) chưa WS evidence**; capability dedup: 2 trùng nhẹ (wizard/providers.py, .env.example misclassified).

Coverage trung thực nhiều chiều (thay cho 1 con số %):
| Chiều | Số liệu |
|---|---|
| Files tracked | 4829/4829 (100%) |
| Files có WS evidence | 698 (14,5%) — 4131 chưa evidence (85,5%) |
| Symbols PROD backend | ~12,8–14,2k defs (không phải 54.647) |
| Entry points mapped | 226 app-shell rows; API/tool/worker surface chưa taxonomy |
| Capabilities | 95 (78 STATIC_TRACED incl. 11 TEST_VERIFIED-partial + 5 DOC_ONLY + 1 BLOCKED) |
| Runtime proof | 0 full RUNTIME/E2E; 11 partial-scoped |

> **Cập nhật rounds 5–6 (WS27/WS28/WS29, 2026-11-30, snapshot 5f513a64)**: 14 TEST_VERIFIED-partial ⊂ 85 STATIC_TRACED + 5 DOC_ONLY + 1 BLOCKED = **105 caps** (DF-CAP-0001…0105; +10 WS29-sweep DF-CAP-0096…0105). WS27: 643+199+211+33 PASS mới, 4 failed symlink + 3 failed thiếu redis (env), frontend BLOCKED, redis-stream BLOCKED. WS28: 8/8 subsystem ANSWERED + đính chính sandbox/tools.py ~169.5KB/3863L. WS29: 1324 PROD files chưa body-read (gap thật; machine 4131 sai số 27), 10 files đọc mẫu → 10 caps mới, 2780 files non-capability xác nhận. Kế hoạch tồn đọng: 1324-file body-read plan (ưu tiên middleware chain + AppConfig loader set + extension contract pair + `frontend/src/core/extensions/*`), frontend cần pnpm install, redis extra để rerun. Chi tiết §4f.

Hành động đã thực hiện trong vòng này (docs-only): +6 caps DF-CAP-0090…0095 (checkpoint surgery, trace context, Helm, eval/benchmark, operator scripts, class-path activation); sửa claims ADV-021/022/023/080/081/090/091 trong Overview + capabilities hiện có; RESOLUTIONS từng ADV trong `21-ADVERSARIAL-AUDIT/RESEARCH-CORRECTIONS.md`.

### 4f. Reconciliation rounds 5–6 (WS27/WS28/WS29 → 14 TEST_VERIFIED + 10 caps mới, snapshot 5f513a64, research-only)

| WS27 suite | Files | Kết quả | Log |
|---|---|---|---|
| WS27-T01 root skill tests | `tests/skills` (23/25 files) | 643 passed / 4 failed / 18 skipped (4 failed = symlink `WinError 1314`, lỗi ENV Windows) + collect 659 tests + 2 collection errors thiếu `pptx` | `WS27-T01-skills.log` |
| WS27-T02 frontend unit | `frontend/tests/unit` (385 files) | **BLOCKED** — `frontend/node_modules` không tồn tại, cần `pnpm install` + network | (ghi nhận tại WS27 §2) |
| WS27-T03 subsystems batch A | memory-scope-gate + redis-history-validation + inbound-dedupe + multi-pod-dedupe + mcp-routing + plugin-tools + reflection-resolvers | 199 passed / 3 failed / 5 skipped (3 failed = thiếu `redis`) | `WS27-T03-subsystems-a.log` |
| WS27-T04 subsystems batch B | thread-goal-contract + run-journal + middleware-declared-tools | 211 PASSED (exit 0) | `WS27-T04-subsystems-b.log` |
| WS27-T05 subsystems batch C | channel-inbound-idempotency + tool-dedup | 33 PASSED (exit 0) | `WS27-T05-subsystems-c.log` |
| WS27-T06 redis stream | `test_redis_stream_cleanup_gap` | **BLOCKED (collection)** — ImportError thiếu `redis` (fail-fast đúng thiết kế) | (error trong batch A) |

Breakdown 14 TEST_VERIFIED (partial, phạm vi trong từng `runtime_requirements`): DF-CAP-0004 STATIC→TEST_VERIFIED (declared-tools scope, T04) · DF-CAP-0017 STATIC→TEST_VERIFIED (inbound dedupe/idempotency, T03+T05) · DF-CAP-0043 STATIC→TEST_VERIFIED (thread goal contract, T04) · DF-CAP-0009 giữ+cập nhật (journal slice, T04) · DF-CAP-0020 giữ+cập nhật (MCP priority-routing slice, T03). 9 giữ nguyên (0003/0012/0019/0028/0032/0036/0039/0049/0057). Không nâng: DF-CAP-0010 (memory backends rộng hơn vẫn STATIC), DF-CAP-0022 (4 failed env + 2 files BLOCKED), redis-fallback (giữ STATIC), frontend (BLOCKED).

WS28 (8/8 ANSWERED): memory scope-vs-authz · Redis fallback matrix (None/env/memory/redis/import-hint/ValueError) · channel dedupe matrix (4-tuple/discord-snowflake/fail-closed/fail-open) · tool 6-nguồn priority first-wins theo tên · plugin-vs-MCP boundary (plugin-plugin raise strict, host-vs-plugin first-wins) · reflection/resolve_class hub · goal/journal body · sandbox/tools.py cấu trúc. **Đính chính**: "173KB" = `sandbox/tools.py` ~169.5KB/3863L/135 defs, KHÔNG phải `tools/tools.py` (18.5KB/386L); mọi nhắc sai trong Atlas đã sửa (danh sách `21-ADVERSARIAL-AUDIT/ROUND5-6-CORRECTIONS.md` §2).

WS29 sweep: 4829 tracked MINUS union evidence-files (698 keys, STALE 10:40) + WS mentions → ~4104 unexplored; buckets: 1324 PROD source chưa body-read ❌ / 1943 test-fixture-bench-example ✅ / 298 docs-md ✅ / 238 config ✅ / 301 other ✅ (2780 non-capability xác nhận). 10 files đọc mẫu → 10 caps DF-CAP-0096…0105 STATIC_TRACED (dedup, xem ROUND5-6-CORRECTIONS §1). Gap 1324 files map theo domain trong WS29 §3 (middlewares ~50, config ~59, extension-api ~14, extensions ~12, runtime ~40, memory ~25, models ~12, tools ~16, skills ~24, gateway ~61, FE core 196+components 287+app 37…).

**Runtime BLOCKED tồn đọng (trung thực)**: frontend `pnpm install` + network (385 tests) · `uv sync --extra redis` rerun 3 failed + T06 · skill reqs (duckdb/pandas/openpyxl/xlrd/python-pptx) + Developer-Mode Windows (symlink 1314) · PG container (`TEST_POSTGRES_URI`) cho migration dialects · live/integration markers cấm.

### 4d. Reconciliation round 4 (WS26 → 11 TEST_VERIFIED, snapshot 5f513a64, research-only)

| WS26 suite | Files | Kết quả | Log |
|---|---|---|---|
| WS26-T01 loader/registry batch 1 | `test_extension_loader` + `test_extension_registry` + `test_artifact_registry` + `test_capability_registry` | 340 PASS / 1 fail (thiếu `langchain-mcp-adapters` trong venv, không phải bug product — T03 xác minh) | `WS26-T01-loader-registry-batch1.log` |
| WS26-T02 loader/registry batch 2 | `test_github_registry` + `test_managed_subagent_registry` + `test_tui_command_registry` + `test_credential_loader` + `test_skills_loader` | 165 PASS / 1 skipped | `WS26-T02-loader-registry-batch2.log` |
| WS26-T03 capability_registry rerun (sau `pip install langchain-mcp-adapters==0.3.2`) | `test_capability_registry` | 8 PASS (real stdio MCP tool) | `WS26-T03-capability-registry-rerun.log` |
| WS26-T04 migration suites offline (30 files) | `test_migration_0004` … `test_migration_0055` + user_isolation/env/mcp-file/markdown-cli/scheduled-task-postgres | 352 PASS / 58 skipped (PG-dialect tự skip, `TEST_POSTGRES_URI` không set) | `WS26-T04-migrations-offline.log` |

Collect-only cross-check: 9 files loader/registry = 507 tests collected (341 + 166), khớp số run. Marker `-m "not live and not integration"` toàn round.

Breakdown 11 TEST_VERIFIED (partial, phạm vi trong từng `runtime_requirements` capabilities.jsonl): DF-CAP-0019 (giữ+cập nhật: loader/registry suites T01+T02) · DF-CAP-0020 STATIC→TEST_VERIFIED (discovery+invoke, T03) · DF-CAP-0032 STATIC→TEST_VERIFIED (credential discovery/fallback, T02) · DF-CAP-0049 STATIC→TEST_VERIFIED (offline migrations, T04) · 7 giữ nguyên WS25 (0003 ordering / 0009 fence / 0012 schedules / 0028 reload-boundary / 0036 tracing-config / 0039 harness-boundary / 0057 typesafe-config).

2 root-cause đã đóng (static trace): fixture bug followup artifacts (§1 WS26) + feishu 12s timeout test-env Windows (§2 WS26). Recommendation chưa áp dụng: `mcp>=1.13,<2` pin (`backend/packages/harness/pyproject.toml`) — WS26 §3.

**Runtime BLOCKED (WS18, trung thực — đã gỡ một phần qua WS24–WS26, còn lại giữ nguyên)**:
- Env: không tồn tại `backend/.venv` hay `frontend/node_modules`; system python thiếu `langgraph`/`deerflow-*`; không dựng env riêng (uv sync cần network + thời gian, vượt read-only) và tuyệt đối không cài vào Miro.
- Suites phân loại đầy đủ: backend 1285 top-level (1436 recursive) — live 5 / integration 21 / benchmark 15 / bundled 20 / posix-gated 46 / còn lại offline-chạy-được-khi-có-env; root 27; FE unit 385; e2e 107 specs (mock backend, Playwright).
- Lệnh canonical khi được phê duyệt + network (worktree/sandbox riêng): `cd backend && uv sync` → `make test`, `make test-blocking-io`; `cd frontend && pnpm install && pnpm test`; e2e `pnpm test:e2e`; live (`make test-live`, `DEER_FLOW_RUN_LIVE_TESTS=1`) vẫn cấm khi thiếu credential thật.

### 4g. Reconciliation WS30 merge (WS30A–G → 18 aggregate caps DF-CAP-0106…0123, snapshot 5f513a64, research-only, docs-only)

Thực hiện đúng body-read plan 1324-file WS29 đã hứa (middlewares/config, runtime/extensions, memory/models/tools/skills, gateway/persistence/misc, frontend-core, frontend-components/app, migrations/scripts).

| WS30 file | Raw unique IDs (regex `WS30[A-G]-\d+`) | Xử lý merge |
|---|---|---|
| WS30A middlewares-config | 8 (WS30A-001…008, proposals tương lai) | **Dropped toàn bộ** — đề xuất chưa thành code, không append |
| WS30B runtime-extensions | 66 | Dedup vs DF-CAP-0001…0105 + cross-WS → gộp 4 aggregate: DF-CAP-0106 (runs-events) · 0107 (runtime-primitives) · 0108 (extension-host) · 0109 (extension-api-rest) |
| WS30C memory-models-tools-skills | 63 | Dedup → gộp 4 aggregate: DF-CAP-0110 (memory-internals) · 0111 (models-helpers) · 0112 (tools-remainder) · 0113 (skills-internals) |
| WS30D gateway-persistence-misc | 424 (452 files digested; 6 rows COVERED không cấp ID mới + rows DOC_ONLY/AGENTS) | **6 COVERED tôn trọng** (gateway/services.py, channels/manager.py, mcp_tasks/service, scheduler/service, ragflow/tools.py, batch_service.py — WS02/WS10/WS28 đã phủ, chỉ dẫn chiếu) → gộp 7 aggregate: DF-CAP-0114 (gateway-auth-body) · 0115 (gateway-routers-rest) · 0116 (channels-rest) · 0117 (scheduler-misc-rest) · 0118 (persistence-rest) · 0119 (community-adapters-rest) · 0120 (platform-remainder) |
| WS30E frontend-core | 57 (1 row WS30E-104 playwright/rstest = TOOLING) | WS30E-104 dropped (tooling, không phải capability) → gộp 1 aggregate: DF-CAP-0121 (fe-core-rest) |
| WS30F frontend-components-app | 15 | Dedup → gộp 1 aggregate: DF-CAP-0122 (fe-components-rest) |
| WS30G migrations-scripts | 91 | Dedup → gộp 1 aggregate: DF-CAP-0123 (migrations-scripts-rest) |

**Tổng**: ~720 unique raw WS30 IDs → **18 aggregate caps DF-CAP-0106…0123** (mỗi subsystem 1 DF-CAP, features liệt kê exhaustive, không mất cơ chế). Capabilities Atlas: **105 → 123**. 18 caps mới đều STATIC_TRACED (chưa runtime). Chi tiết dedup: `21-ADVERSARIAL-AUDIT/WS30-MERGE-REPORT.md`.

### 4h. Reconciliation WS31 deep-dive + WS32 round 6 (→ 50 caps DF-CAP-0124…0173 + 15 TEST_VERIFIED, snapshot 5f513a64, research-only, docs-only)

Thực hiện khoan body toàn bộ 18 aggregate caps (file-hàm: class/function/signature/logic/error-path/config-flag), rồi tách cơ chế độc lập đủ lớn thành caps riêng + runtime round 6 đóng các đề xuất mở WS27.

| WS31 file | Đề xuất tách | Xử lý merge |
|---|---|---|
| WS31A aggregates 0106–0109 | 14 (WS31A-001…014) | Tách 14/14 → DF-CAP-0124…0137 (redis-lease · producer-fencing · jsonl-watermark · input-delivery · attachment-dispatch · stream-fence · cached-compose · atomic-seed · model-budget · router-clash · evidence-reader · plugin-path · agentruns-guards · release-hash) |
| WS31B aggregates 0110–0113 | 6 (WS31B-001…006) | Tách 4/6 → DF-CAP-0138 (FTS5) · 0139 (tool_search promotion) · 0140 (skill secrets) · 0141 (scan-budget); **2 supplement**: WS31B-001 TypeSafe transport → DF-CAP-0057, WS31B-003 ACP body → DF-CAP-0042 DOC_ONLY→STATIC_TRACED |
| WS31C aggregates 0114–0120 | 16 proposals (WS31C-*) | Tách 15/16 → DF-CAP-0142…0156 (PAT · OIDC · throttle · ch-lease · sb-acquire · sb-proxy · sb-capacity · sb-ownership · sched-outbox · rbac · approval · know · blob · tui-state · ws-changes); **1 supplement**: WS31C-CH-Dedupe → DF-CAP-0017 |
| WS31D aggregates 0121–0123 | 17 (WS31D-001…017) | Tách 17/17 → DF-CAP-0157…0173 (activity · run-inputs · hitl-fe · branch-tree · draft · subtask · artifact-edit · upload-session · ext-surfaces · browser-stream · sidecar · share · sched-fe · capcenter · fe-models · wizard-catalog · migration-repair); backend-owned paths (wizard-101/108 đã có 0037/0068, scripts-201/207 đã có 0094, agent-skills-401/404 + suites-501/524 thuộc 0022/0074) không double-count — chỉ ghi reference, không append lặp |

| WS32 suite | Kết quả | Kết luận |
|---|---|---|
| T01a pptx (2 files từng collection-error) | 26 passed, exit 0 | pptx collection errors ĐÓNG |
| T01b full `tests/skills` | 807 passed / 4 failed / 17 skipped | +164 vs WS27; 4 failed = cùng `WinError 1314` symlink → **UNSOLVABLE-ON-WINDOWS**, giữ BLOCKED-env |
| T02 frontend sample (2 files, rstest) | 7 cases, 0 failures | Sample PARTIAL — full 385 files vẫn mở; `node_modules` nay TỒN TẠI |
| T03 redis-validation | 50 passed, exit 0 | WS27-T03 3 failed (thiếu `redis`) ĐÓNG |
| T06 redis-stream | 27 passed / 8 deselected, exit 0 | WS27-T06 collection-BLOCKED ĐÓNG; 8 deselected = live-Redis marker filter theo thiết kế; **redis BLOCKED ĐÓNG** |

**Tổng**: 53 đề xuất → **50 caps tách DF-CAP-0124…0173** + 3 supplement. Capabilities Atlas: **123 → 173**. DF-CAP-0106 STATIC→TEST_VERIFIED (T03+T06) → **TEST_VERIFIED 14→15**. 50 caps mới đều STATIC_TRACED (chưa runtime). Chi tiết: `21-ADVERSARIAL-AUDIT/WS31-WS32-MERGE-REPORT.md`.

## 5. Đề xuất workstream tiếp theo (cho Checker/master, không tự thực hiện)

> **Cập nhật sau wave 2**: P0 cũ (aio sandbox + trust plane sâu + community providers) đã HOÀN THÀNH qua WS13/WS14/WS15. Dưới đây là wave 3 cụ thể cho khoảng trống CÒN LẠI.

- ~~P0: lập **WS mới (không dùng số 09 — đã tồn tại)** nhận các khoảng trống 1+2+4 (aio sandbox, trust plane sâu, community providers) — đều là runtime-trust boundary.~~ → **ĐẠT wave 2 (WS13+WS14+WS15).**
- **W3-P0 (runtime verify, cần phê duyệt + network)**: chạy suites đã phân loại WS18 trong worktree/sandbox riêng — `uv sync` → `make test` + `make test-blocking-io`; `pnpm install` → `pnpm test` + `pnpm test:e2e`; đối chiếu test↔source theo file (`tests` 1436 file, WS07+WS09 cũ mới đếm suite). Live (`DEER_FLOW_RUN_LIVE_TESTS=1`) vẫn cấm khi thiếu key thật.
- **W3-P1 (khoảng trống chưa WS nào chạm — §4 mục 5, 10, 12)**: WS19-github-app (dispatcher/identity/triggers/run_policy/app_auth 1/8); WS20-extension-contract còn lại (host 10/23, contract 2/19); WS21-lark-tracing-deploy (lark_cli 158KB/broker, tracing/reflection wiring, Helm/provisioner/network-proxy).
- **W3-P2 (vét sâu body còn lại)**: WS22-sandbox-tools (`sandbox/tools.py` ~169.5KB/3863 dòng — đính chính WS28, không phải `tools/tools.py` 18.5KB/386L — body tool + `tools.py` regions WS13 chưa vét + e2b/boxd/boxlite/tenki/opensandbox/vefaas từng dòng); WS23-config-tail (`config.example.yaml` sau L2316 verification trở đi + repositories còn lại + skill_mutations writer service WS17 Q2); WS24-frontend-body (body ~20 core api + components/workspace chi tiết, input-box regions).
- **W3-P3 (câu hỏi mở wave 2)**: ZAI_API_KEY template gap + YDC doctor/wizard note (WS15 §7); `describe_skill` authz khi deferred_discovery bật (WS17 Q3); CachedHistorySaver purge race + snapshot/channel-mode mismatch (WS17 Q4–Q5); skills-cache cross-replica clock skew (WS17 Q6); skill-reviewer fixtures có trong CI gate không (WS17 §8).
- Lưu ý phương pháp: matcher WS12 resolve cả path tương đối; file READ nghĩa là "được trích dẫn", không đồng nghĩa đã đọc toàn bộ body — Checker nên dùng `evidence-files.json` + đọc lại từng file khi khoan sâu.
- Cấm claim mức cao hơn STATIC_TRACED/CALL_VERIFIED khi chưa chạy; runtime/E2E cần Checker phê duyệt môi trường + keys (live/BLOCKED như WS07 §4, WS09 TUI-headless, WS10 6 hotspots).
