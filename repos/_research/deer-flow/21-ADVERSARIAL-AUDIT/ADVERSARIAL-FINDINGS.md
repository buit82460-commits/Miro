# ADVERSARIAL FINDINGS — Red Team vs Master Atlas (DeerFlow @ 5f513a64)

- Auditor: RED TEAM (10 vai). Method: đọc Atlas (`05-CAPABILITIES/capabilities.jsonl` 89 dòng đã xác minh đếm,
  `00-EXECUTIVE-OVERVIEW.md`, `15-COVERAGE/COVERAGE-REPORT.md`) + `21-ADVERSARIAL-AUDIT/MACHINE-COVERAGE-RECONCILIATION.md`
  + `TEAM-B-DISCOVERY-MAP.md` + source trực tiếp tại `C:\Miro\repos\deer-flow @ 5f513a64` (read-only, không sửa code).
- HEAD xác minh: `5f513a64ace8da64278fc3f6592024cfce7f960e`; `git ls-files` = **4829** (khớp machine).
- Quy ước severity: 🔴 HIGH (claim sai / hổng bảo mật / thiếu capability lớn), 🟡 MEDIUM (mô tả thiếu granularity,
  đếm lệch ngữ nghĩa), 🟢 LOW (nit, doc drift nhẹ).
- Mỗi finding: ID `ADV-xxx`, claim cũ, quan sát độc lập, evidence (file + lines hoặc lệnh đếm), verdict, correction yêu cầu.

---

## VAI 1 — Missing Capability Hunter (vùng hổng machine audit: helm 27, skills/public 105, eval/benchmark, operator scripts)

### ADV-001 🟡 Helm deploy capability không tồn tại trong 89 CAPs
- Claim cũ: Atlas 89 CAPs được cho là phủ toàn bộ hệ thống; COVERAGE-REPORT §4 mục 12 chỉ ghi Helm/provisioner
  là "khoảng trống", không có CAP nào owned.
- Quan sát độc lập: `git ls-files deploy/helm` = **30 files** (Chart.yaml, templates configmap-config,
  configmap-extensions, NOTES.txt, _helpers.tpl…). Không một DF-CAP nào mô tả Helm values/schema,
  configmap render, hay provisioner. Deploy production = unmapped.
- Evidence: `deploy/helm/deer-flow/Chart.yaml`; `deploy/helm/deer-flow/templates/configmap-config.yaml`;
  `deploy/helm/deer-flow/templates/configmap-extensions.yaml` (đếm: 30 tracked files).
- Verdict: CONFIRMED — thiếu capability.
- Correction: thêm DF-CAP mới "Helm/provisioner deploy surface" (chart values → configmap → Gateway config wiring),
  hoặc ghi rõ out-of-scope trong Atlas.

### ADV-002 🟡 Eval/benchmark scripts không có capability
- Claim cũ: DF-CAP-0050 "tests inventory" + DF-CAP-0075 "runtime verifier" được cho là phủ tests/suites.
- Quan sát độc lập: `backend/scripts/benchmark/checkpoint/` (bench_channels.py, bench_production.py,
  bench_tool_result_probe.py, checkpoint_bench_common.py, summarize_*.py) + `backend/scripts/eval_memory_prescreen.py`
  + `backend/scripts/eval_typesafe_risk_gate.py` + `typesafe_risk_gate_cases.json` là **eval/benchmark harness riêng**,
  không phải unit test — không CAP nào mô tả cách eval memory prescreen hay typesafe risk gate chạy, threshold ở đâu.
- Evidence: `backend/scripts/benchmark/checkpoint/bench_channels.py`; `backend/scripts/eval_memory_prescreen.py`;
  `backend/scripts/eval_typesafe_risk_gate.py`; `backend/scripts/typesafe_risk_gate_cases.json`.
- Verdict: CONFIRMED — thiếu capability (eval methodology unmapped).
- Correction: thêm DF-CAP "eval/benchmark methodology" hoặc mở rộng DF-CAP-0050 ghi rõ eval scripts out-of-scope.

### ADV-003 🟡 Operator scripts (`scripts/` root + `backend/scripts/`) không capability hóa
- Claim cũ: D10 "scripts, migrations" + DF-CAP-0049 (migrations) được cho là phủ operator tooling.
- Quan sát độc lập: `git ls-files scripts` = **57 files** (wizard, doctor…); `backend/scripts/` có
  `migrate_agents_to_db.py`, `migrate_memory_markdown.py`, `migrate_user_isolation.py`, `record_gateway.py`,
  `run_replay_gateway.py`, `run_producer_fencing.py`, `subagent_history_inventory.py`, `manual_task_continuity_check.py`,
  `e2e_safety_termination_demo.py`. Các script migrate/replay/record là **data-mutating operator tools** —
  không CAP nào mô tả replay/record gateway hay producer fencing.
- Evidence: `backend/scripts/run_replay_gateway.py`; `backend/scripts/record_gateway.py`;
  `backend/scripts/run_producer_fencing.py`; `backend/scripts/migrate_user_isolation.py`.
- Verdict: CONFIRMED — thiếu capability (operator mutation surface unmapped).
- Correction: thêm DF-CAP "operator scripts (record/replay/fencing/migrate)" với cảnh báo mutation.

### ADV-004 🟢 `skills/public` content 106 files không có capability đọc body
- Claim cũ: DF-CAP-0071/0072 (WS17) "23 packages body" được cho là đã phủ skills-content.
- Quan sát độc lập: `git ls-files skills/public` = **106 files** (SKILL.md + references/ + templates/ như
  `bootstrap/templates/SOUL.template.md`, `chart-visualization/references/*`). WS17 đếm 23 packages nhưng body
  từng reference/template (vd generate_bar_chart.md, conversation-guide.md) chưa evidence chi tiết.
- Evidence: `skills/public/bootstrap/templates/SOUL.template.md`;
  `skills/public/chart-visualization/references/generate_bar_chart.md` (106 tracked).
- Verdict: CONFIRMED (mức LOW — package-level đã phủ, content-level chưa).
- Correction: DF-CAP-0071 ghi rõ phạm vi "package-level, chưa đọc từng reference/template".

---

## VAI 2 — Unexplored Code Hunter (file/symbol quan trọng chưa WS nào evidence)

### ADV-010 🟡 `checkpoint_patches.py` — monkey-patch LangGraph không WS nào evidence
- Claim cũ: không CAP nào nhắc tới checkpoint patch; Team B TB-035 suy từ tên file nhưng WS18/WS26 không đọc body.
- Quan sát độc lập: file tồn tại ở **top-level package** `backend/packages/harness/deerflow/checkpoint_patches.py`
  (~116+ dòng), patch `BinaryOperatorAggregate` unwrap `Overwrite` first-write (#4380), neo từ
  `deerflow.agents.thread_state` để mọi process đều dính patch. Đây là **behavior-altering monkey-patch**
  của langgraph internals — drift khi upgrade langgraph là rủi ro thật, chỉ có 1 regression gate
  (`test_delta_channel_checkpointers.py::test_full_to_delta_migration_replays_on_same_thread`).
- Evidence: `backend/packages/harness/deerflow/checkpoint_patches.py:1-30` (docstring nêu patch #4380,
  floor `langgraph-checkpoint>=4.2.0`); lines 37,58,71,91,94,113,116 (patch body);
  `backend/tests/test_checkpoint_patches.py` (gate duy nhất).
- Verdict: CONFIRMED — file quan trọng chưa WS nào evidence body.
- Correction: thêm DF-CAP child "LangGraph checkpoint compatibility patch + upgrade-drift risk".

### ADV-011 🟡 `reflection/` package (resolve_class) — dynamic import hub chưa evidence
- Claim cũ: không CAP nào mô tả cơ chế resolve class-path động.
- Quan sát độc lập: tồn tại thư mục `backend/packages/harness/deerflow/reflection/` (package riêng),
  được import bởi `sandbox_provider.py:10` (`from deerflow.reflection import resolve_class`).
  Mọi class-path trong config (sandbox.use, provider adapters) đi qua đây — single choke point chưa WS nào đọc.
- Evidence: `backend/packages/harness/deerflow/reflection/` (tồn tại, package riêng);
  `backend/packages/harness/deerflow/sandbox/sandbox_provider.py:10` (import site).
- Verdict: CONFIRMED — hub quan trọng chưa evidence.
- Correction: đọc body `reflection/` + thêm DF-CAP hoặc gộp vào ADV-030 (RCE-by-config).

### ADV-012 🟢 `runtime/goal.py` 47KB + `runtime/journal.py` 97KB — body chưa evidence tương xứng
- Claim cũ: DF-CAP batch/journal được cho là STATIC_TRACED.
- Quan sát độc lập: `runtime/goal.py` (47.443 bytes), `runtime/journal.py` (96.873 bytes),
  `subagents/executor.py` (~144KB theo Team B) — Team B tự nhận (§6.10) chưa đọc nội dung chi tiết 5 file này.
  READ ở mức "trích dẫn path", body 100–150KB/file chưa vét.
- Evidence: `backend/packages/harness/deerflow/runtime/goal.py` (47.443 bytes);
  `backend/packages/harness/deerflow/runtime/journal.py` (96.873 bytes).
- Verdict: CONFIRMED (mức granularity, xem thêm Vai 6).
- Correction: hạ mức claim các CAP liên quan xuống PARTIAL hoặc ghi rõ "path-cited, body chưa vét".

---

## VAI 3 — False Claim Hunter (kiểm 3–5 claim cụ thể bằng source)

### ADV-020 ✅ Claim "46 routers" — ĐÚNG (verified, không phải finding)
- Claim: Gateway có 46 routers (Overview §2, TB-015).
- Đối chiếu: `Select-String include_router backend/app/gateway/app.py` = **46**. KHỚP. Ghi nhận để loại trừ.

### ADV-021 🔴 Claim "24 public skills" trong Overview vs "23 packages" trong WS17 — SAI số
- Claim cũ: Overview §2 viết "24 public skills"; COVERAGE-REPORT §4 mục 7 + WS17 hiệu chỉnh "24→23".
- Quan sát độc lập: `skills/public/` có **23 thư mục** (academic-paper-review … web-design-guidelines, đếm trực tiếp)
  nhưng `git ls-files skills/public` = **106 files**. Overview vẫn giữ số 24 ở §2 trong khi WS17 đã hiệu chỉnh 23.
- Evidence: `skills/public/` (23 dirs, liệt kê trực tiếp); Overview §2 dòng 19 ("24 public skills").
- Verdict: FALSE CLAIM (doc drift — Overview chưa cập nhật hiệu chỉnh WS17).
- Correction: sửa Overview §2 thành 23 packages / 106 files.

### ADV-022 🟡 Claim "8 provider adapter" (Team B TB-005/models) vs thực tế 9+ adapter files
- Claim cũ: Team B TB-005 + WS15 nói "8 provider adapter" / "11 adapters".
- Quan sát độc lập: `backend/packages/harness/deerflow/models/` chứa **9 adapter files**:
  claude_provider, mindie_provider, openai_codex_provider, patched_deepseek, patched_mimo, patched_minimax,
  patched_openai, patched_stepfun, vllm_provider (+ factory, selection, reasoning…).
  "8" thiếu ít nhất 1 (patched_mimo hoặc mindie mới thêm).
- Evidence: `backend/packages/harness/deerflow/models/` (liệt kê 19 files, 9 adapters).
- Verdict: UNVERIFIED/UNDERCOUNT — claim đếm thiếu.
- Correction: recount adapters từ source, pin danh sách file trong DF-CAP-0063.

### ADV-023 🟡 Claim "Sandbox 8 providers (7 community + local)" vs thực tế 6 backend qua 1 ABC
- Claim cũ: Overview §2 "8 providers (7 community + local)"; Team B TB-018 "6 backend qua 1 ABC".
- Quan sát độc lập: `community/` có 6 sandbox dirs: aio_sandbox, boxd_sandbox, boxlite, e2b_sandbox, opensandbox,
  vefaas_sandbox (+ local trong `sandbox/`). 6 community + local = 7, không phải 8. Hai claim mâu thuẫn nhau (8 vs 6+1=7).
- Evidence: `backend/packages/harness/deerflow/community/` (6 sandbox dirs liệt kê trực tiếp).
- Verdict: CONTRADICTION giữa hai claim Atlas (8 vs 7).
- Correction: đếm lại chính xác (có thể vefaas chỉ là dir rỗng/stub), thống nhất 1 con số.

### ADV-024 🟢 Claim "harness KHÔNG import app.*" (TB-036) — chưa đủ bằng chứng loại trừ
- Claim cũ: một chiều `app → harness`, CI gate `test_harness_boundary.py`.
- Quan sát độc lập: machine audit §4 ghi "harness → backend/app 66 refs (shared-module refs)" và yêu cầu
  "verify manually if strict layering is claimed". 66 refs tồn tại — claim "không import" phụ thuộc định nghĩa
  "package root vs shared-module", chưa được chứng minh trong Atlas.
- Evidence: MACHINE-COVERAGE-RECONCILIATION.md §4 (66 refs); `backend/tests/test_harness_boundary.py` (gate, chưa đọc body).
- Verdict: CLAIM VƯỢT QUÁ EVIDENCE — cần đọc body gate test + phân loại 66 refs.
- Correction: đọc `test_harness_boundary.py`, liệt kê 66 refs là gì, rồi mới giữ claim.

---

## VAI 4 — Dynamic Registration Hunter (cơ chế kích hoạt động Atlas chưa ghi)

### ADV-030 🔴 Class-path driven activation (`sandbox.use`, provider adapters, `resolve_class`) — RCE-by-config chưa CAP hóa
- Claim cũ: không CAP nào mô tả cơ chế resolve class-path động.
- Quan sát độc lập: `sandbox_provider.py:209-277` — singleton `_default_sandbox_provider` + resolve qua
  `config.sandbox.use` (class path tự do) qua `deerflow.reflection.resolve_class`; Team B TB-019 + suspicion #3
  đã nêu "không allowlist → RCE-by-config" nhưng Atlas không có CAP/guard nào ghi nhận. Tương tự provider adapter
  string `"module:Class"` (TB-005) cũng là dynamic import theo config.
- Evidence: `backend/packages/harness/deerflow/sandbox/sandbox_provider.py:10` (import resolve_class);
  `:209-277` (singleton + get_sandbox_provider); Team B TB-019/TB-005.
- Verdict: CONFIRMED — dynamic registration mechanism + security implication chưa Atlas ghi.
- Correction: thêm DF-CAP "class-path dynamic activation + operator-trust boundary" + allowlist recommendation.

### ADV-031 🟡 Tool assembly 6 nguồn (`get_available_tools`) — registration order/priority chưa ghi
- Claim cũ: TB-009 + DF-CAP-0004 mô tả 6 nguồn tool (builtin 13–14 files + skill + MCP + personal + browser-MCP + ACP).
- Quan sát độc lập: `deerflow/tools/tools.py::get_available_tools()` là điểm hợp nhất duy nhất, cộng thêm
  `skill_evolution.enabled` gắn `skill_manage_tool` có điều kiện. Thứ tự ưu tiên khi trùng tên tool giữa 6 nguồn
  + nhánh điều kiện skill_manage_tool là **registration logic động** — Atlas mô tả danh sách nguồn nhưng không
  ghi conflict-resolution/priority order.
- Evidence: `backend/packages/harness/deerflow/tools/tools.py` (`get_available_tools`);
  `backend/packages/harness/deerflow/tools/builtins/` (14 files).
- Verdict: CONFIRMED (partial gap — danh sách có, semantics hợp nhất thiếu).
- Correction: bổ sung vào DF-CAP-0004: priority order + conditional branch matrix.

### ADV-032 🟡 Extension plugin auto-discovery (`load_extensions` + `plugins:` config) — restart-only semantics chưa CAP
- Claim cũ: TB-013 mô tả lifecycle nhưng Atlas DF-CAP-0019 (extension) ở mức loader/registry suites.
- Quan sát độc lập: `load_extensions(specs)` đọc `plugins:` trong config.yaml; `enabled=false` → skip không import;
  đổi plugin = restart (không hot-reload); `rollback_to(mark)` tồn tại. Đây là **activation mechanism** (config→import
  code với quyền Gateway) — ranh giới plugin (restart-only, operator) vs mcp_server (API-writable qua
  extensions_config.json) là dynamic boundary chưa CAP nào pin (Team B suspicion #5).
- Evidence: `backend/packages/harness/deerflow/extensions/loader.py` (`load_extensions`);
  Team B TB-013/TB-025 (STARTUP_ONLY_FIELDS gồm plugins).
- Verdict: CONFIRMED — activation semantics + code-vs-data boundary chưa CAP hóa.
- Correction: thêm DF-CAP "extension activation boundary (config-code vs API-data)" + bypass test.

---

## VAI 5 — Dependency Auditor (dependency Atlas chưa phát hiện)

### ADV-040 🟡 `langchain-mcp-adapters` — dependency thật nhưng Atlas không ghi (WS26 vấp mới biết)
- Claim cũ: không CAP/dependency-map nào liệt kê `langchain-mcp-adapters`.
- Quan sát độc lập: WS26-T01 fail 1 test vì **thiếu `langchain-mcp-adapters` trong venv**, phải `pip install
  langchain-mcp-adapters==0.3.2` mới rerun T03 PASS (8 tests, real stdio MCP tool). Một dependency runtime thật
  của MCP tool plane mà Atlas dependency map (Team B §5, WS07 manifests) không hề nhắc — phát hiện do vấp, không do audit.
- Evidence: COVERAGE-REPORT §4d (WS26-T01/T03 logs `WS26-T01-loader-registry-batch1.log`,
  `WS26-T03-capability-registry-rerun.log`); `backend/packages/harness/pyproject.toml` (cần đối chiếu pin).
- Verdict: CONFIRMED — missing dependency trong Atlas map.
- Correction: bổ sung vào dependency map + kiểm tra `mcp>=1.13,<2` pin recommendation (WS26 §3 chưa áp dụng).

### ADV-041 🟢 `deerflow-extension-api==0.2.13` exact pin — có trong Team B nhưng không trong CAP
- Claim cũ: DF-CAP extension không ghi contract pin.
- Quan sát độc lập: `backend/packages/harness/pyproject.toml:16` pin cứng `deerflow-extension-api==0.2.13`
  (chống resolve drift). Đây là dependency invariant quan trọng (contract 20 modules) nhưng chỉ nằm trong
  Team B discovery, không thành CAP/guard có regression gate.
- Evidence: `backend/packages/harness/pyproject.toml:16`; `backend/packages/extension-api/` (20 modules contract).
- Verdict: CONFIRMED (LOW — đã phát hiện bởi Team B, chưa CAP hóa).
- Correction: pin vào DF-CAP extension + contract-drift gate.

### ADV-042 🟡 Redis URL chain (multi-purpose: stream-bridge, checkpoint-cache, sandbox-ownership, leader-lease, dedupe)
- Claim cũ: các CAP nhắc Redis rời rạc (ownership redis/memory, dedupe_store, leader_lease).
- Quan sát độc lập: Team B TB-026 liệt kê `STREAM_BRIDGE_REDIS_URL`, `CHECKPOINT_CACHE_REDIS_URL`,
  `SANDBOX_OWNERSHIP_REDIS_URL`, `REDIS_URL`, `SANDBOX_OWNERSHIP_REDIS_URL`… — một **Redis chain phân vai**
  (ai dùng URL nào, fallback memory khi thiếu) chưa CAP nào mô tả tổng thể. Mất Redis từng phần = behavior gì?
- Evidence: Team B TB-026; `sandbox/` ownership backend (memory/redis); `channels/dedupe_store.py`,
  `channels/leadership.py`.
- Verdict: CONFIRMED — cross-cutting dependency chain chưa CAP hóa.
- Correction: thêm DF-CAP "Redis/memory fallback matrix per subsystem".

---

## VAI 6 — Granularity Auditor (subsystem mô tả bề mặt trong khi code còn hàng chục cơ chế)

### ADV-050 🟡 Memory subsystem: `agents/memory/` manager 56KB + 5 backends + prescreen/signals — 1–2 CAPs quá mỏng
- Claim cũ: DF-CAP-0010/0087 (memory) STATIC_TRACED.
- Quan sát độc lập: WS20 vét "5 memory backends" + prescreen, nhưng `agents/memory/` gồm manager (~56KB),
  backends (deermem/mem0/honcho/…), prescreen, signals, scope narrowing (`knowledge_scope.py` +
  `knowledge_scope_middleware.py`, TB-033) — scope narrowing là **admission allowlist, không phải authorize**
  (distinction tinh tế chưa CAP nào ghi). Eval prescreen (`eval_memory_prescreen.py`) cũng chưa mapped (ADV-002).
- Evidence: `backend/packages/harness/deerflow/agents/memory/` (manager + backends + prescreen + signals);
  `backend/scripts/eval_memory_prescreen.py`.
- Verdict: CONFIRMED — bề mặt phủ, chiều sâu thiếu (scope-vs-authz distinction + eval).
- Correction: tách DF-CAP con "knowledge scope narrowing (admission ≠ authorization)".

### ADV-051 🟡 IM channels: 10 adapters × (run_policy + seen_events + identity + card_interaction + qr_login) — ma trận chưa vét
- Claim cũ: D2/D7 "10 IM adapters" STATIC_TRACED.
- Quan sát độc lập: `backend/app/channels/` có 37 files: mỗi platform kèm phụ kiện (feishu + card_interaction +
  run_policy; wechat + qr_login; buzz + nostr + run_policy + seen_events; connection_identity, credential_staging,
  dedupe_store, leadership, message_bus, notification_groups, reply_locale, runtime_config_store, sandbox_files…).
  Atlas đếm adapters nhưng **per-channel policy/identity/dedupe matrix** (ai dedupe thế nào, workspace scoping
  `users/{platform_user}` collision — Team B suspicion #6) chưa CAP nào vét.
- Evidence: `backend/app/channels/` (37 files liệt kê trực tiếp: feishu_card_interaction.py,
  wechat_qr_login.py, buzz_nostr.py, buzz_seen_events.py, connection_identity.py, dedupe_store.py…).
- Verdict: CONFIRMED — adapter list có, interaction matrix thiếu.
- Correction: thêm DF-CAP "channel identity/dedupe/workspace-scoping matrix".

### ADV-052 🟡 Sandbox: `sandbox/tools.py` ~169.5KB/3863L (đính chính WS28: không phải `tools/tools.py` 18.5KB/386L) + middleware/lease/prewarm — body tool chưa đọc
- Claim cũ: DF-CAP-0051…0056 (WS13) STATIC_TRACED sandbox.
- Quan sát độc lập: chính COVERAGE-REPORT §4 mục 3 thừa nhận "`sandbox/tools.py` ~169.5KB/3863 dòng body tool thuộc WS04 vẫn mở",
  "e2b/boxd/boxlite/tenki/opensandbox/vefaas từng dòng" chưa vét; network_proxy sidecar image
  `ghcr.io/bytedance/deer-flow-sandbox-network-proxy` + SSRF/egress guards mới nêu tên.
- Evidence: `backend/packages/harness/deerflow/sandbox/tools.py` (~169.5KB/3863L, đính chính WS28); COVERAGE-REPORT §4 mục 3 (tự nhận mở).
- Verdict: CONFIRMED (Atlas tự nhận — nhưng mức STATIC_TRACED gây hiểu lầm đã xong).
- Correction: hạ DF-CAP-0056 xuống PARTIAL hoặc tách CAP "sandbox tools.py body" riêng, trạng thái OPEN.

---

## VAI 7 — Runtime Auditor (capability claim hoạt động nhưng chưa test)

### ADV-060 🔴 78/89 STATIC_TRACED, 0 RUNTIME/E2E full — mọi behavior claim (failover, lease race, reconnect) chưa chạy
- Claim cũ: 78 STATIC_TRACED được trình bày như "đã phủ"; Overview §6.1 thừa nhận "toàn bộ dừng ở static".
- Quan sát độc lập: WS18 trung thực: **0 PASS runtime thật**, compileall PASS duy nhất là static; 2 test chạy thử
  ERROR môi trường. Mọi claim behavior (scheduler failover multi-instance, MCP task lease race, channel reconnect,
  admission FIFO dưới cancel — Team B suspicions #8) đều chưa execute. WS24–WS26 gỡ được 11 TEST_VERIFIED **partial**
  (loader/registry/migrations offline, `-m "not live and not integration"`, PG tests skipped 58).
- Evidence: COVERAGE-REPORT §4d (11 TEST_VERIFIED partial, 58 skipped PG, marker not-live);
  WS18 logs T00/T01/T02 (BLOCKED, thiếu backend/.venv + node_modules).
- Verdict: CONFIRMED — toàn bộ behavior claims ở mức code-reading, chưa runtime proof.
- Correction: Atlas bổ sung cột `runtime_proof: NONE/PARTIAL` cho từng CAP; cấm diễn giải STATIC_TRACED thành "hoạt động".

### ADV-061 🟡 11 TEST_VERIFIED là partial hẹp (loader/registry/migrations) — 7/11 là "giữ nguyên WS25", phạm vi trong runtime_requirements
- Claim cũ: "11 TEST_VERIFIED" nghe như 11 capabilities đã test xong.
- Quan sát độc lập: breakdown §4d: chỉ 4 CAPs có proof mới từ WS26 (0019/0020/0032/0049), 7 CAPs còn lại "giữ nguyên
  WS25" (ordering/fence/schedules/reload-boundary/tracing-config/harness-boundary/typesafe-config). Mỗi CAP chỉ
  verified **trong phạm vi `runtime_requirements`** (partial scope), không full-capability.
- Evidence: COVERAGE-REPORT §4d breakdown (4 mới + 7 giữ nguyên).
- Verdict: CONFIRMED — con số 11 gây hiểu lầm quy mô.
- Correction: đổi nhãn thành "11 PARTIAL-TEST (scoped)" + liệt kê scope từng CAP trong capabilities.jsonl.

---

## VAI 8 — Security Auditor (điều kiện quyền hạn bị bỏ qua)

### ADV-070 🔴 RCE-by-config qua `sandbox.use` class-path (không allowlist) — không guard, không CAP
- Claim cũ: AGENTS.md coi là "operator-controlled", Atlas không câu hỏi nào về validate class path.
- Quan sát độc lập: `sandbox_provider.py` resolve `config.sandbox.use` qua `resolve_class` (dynamic import
 任意 path). Operator (hoặc ai ghi được config.yaml) trỏ arbitrary import path = **remote code execution
  bằng config**. Không thấy allowlist/validate trong loader; Team B suspicion #3 đã hỏi, Atlas chưa trả lời.
- Evidence: `backend/packages/harness/deerflow/sandbox/sandbox_provider.py:209-277`;
  `backend/packages/harness/deerflow/reflection/` (resolve hub); Team B suspicion #3.
- Verdict: CONFIRMED HIGH — attack surface thật, chưa guard.
- Correction: thêm security CAP + allowlist class-path (hoặc documented risk-accept) + test bypass.

### ADV-071 🟡 MCP server trỏ local command — ranh giới plugin-vs-MCP (code vs data) chưa test bypass
- Claim cũ: "plugins chỉ config.yaml (code), MCP servers API-writable (data)" — loader phân biệt.
- Quan sát độc lập: `extensions_config.json` ghi được qua Gateway (lock kép + atomic replace). Nếu MCP server
  config trỏ local command (stdio transport), kẻ ghi được extensions_config.json = chạy lệnh local với quyền
  Gateway. Team B suspicion #5 đã hỏi "biên này có test bypass không", Atlas chưa trả lời qua WS19–WS23.
- Evidence: Team B TB-013/TB-032 + suspicion #5; `app/gateway/capabilities.py` (4 install adapters).
- Verdict: CONFIRMED — boundary claim chưa có bypass test.
- Correction: viết bypass test (mcp server → local command) hoặc document guard hiện tại.

### ADV-072 🟡 Fernet credentials key: multi-key rotation + decrypt-fail semantics — Atlas mô tả 1 dòng
- Claim cũ: Overview §D8 "Fernet credentials key" (1 cụm từ).
- Quan sát độc lập: `config/credentials_key.py` (~69+ dòng đã grep): key **chỉ từ env**
  (`DEER_FLOW_CREDENTIALS_KEY`), multi-key rotation (first-encrypt/rest-decrypt), `credentials_key_consumers`
  registry, `read_or_create_secret_file` concurrent-safe, decrypt-fail = missing-data không lộ key material.
  Cơ chế rotation + consumer registry + fail semantics là 3 quyết định bảo mật — Atlas gộp thành 1 cụm từ.
- Evidence: `backend/packages/harness/deerflow/config/credentials_key.py:33-69`
  (Fernet import, CIPHERTEXT_PREFIX, _FERNET_KEY, rotation logic).
- Verdict: CONFIRMED (MEDIUM — cơ chế tốt nhưng Atlas chưa ghi, không audit được).
- Correction: mở rộng DF-CAP credentials: rotation/fail-semantics/consumer-registry.

---

## VAI 9 — Contradiction Auditor (mâu thuẫn giữa các WS reports)

### ADV-080 🟡 75 vs 89 vs "50+24+1+12+2": phép cộng đúng nhưng "75 wave 1+2" gây nhầm với 78 STATIC_TRACED
- Claim cũ: COVERAGE-REPORT §1 "Tổng: 89 (75 wave 1+2 + 12 wave 3 + 2 wave cuối)"; Overview §4 "89 (50 wave 1 +
  24 child + 1 BLOCKED + 12 wave 3 + 2 wave cuối)".
- Quan sát độc lập: 50+24+1 = 75 ✔; 75+12+2 = 89 ✔ — phép cộng khớp. Nhưng §1 dòng 29 đồng thời viết
  "78 STATIC_TRACED + 1 DOC_ONLY + 1 DOC_ONLY-suite + 1 BLOCKED + 11 TEST_VERIFIED (partial)" = 78+1+1+1…:
  78 đã **bao gồm** 11 TEST_VERIFIED hay chưa? Nếu 78 bao gồm 11 → tổng phân loại = 78+1+1+1 = 81 ≠ 89.
  Nếu 78 + 11 riêng → 78+1+1+1+11 = 92 ≠ 89. **Phép cộng mức evidence không ra 89 theo cách đọc nào.**
- Evidence: COVERAGE-REPORT §1 dòng 29 ("78 STATIC_TRACED + 1 DOC_ONLY + 1 DOC_ONLY-suite + 1 BLOCKED-suite +
  11 TEST_VERIFIED").
- Verdict: CONTRADICTION — evidence-level arithmetic không khớp 89.
- Correction: chốt định nghĩa (TEST_VERIFIED ⊂ STATIC_TRACED hay riêng), viết lại dòng 29 thành bảng cộng đúng 89.

### ADV-081 🟡 "226 rows / 175 keys / 146 files" vs machine "226 rows confirmed" — khớp số nhưng khác taxonomy claim
- Claim cũ: Atlas gọi 226 là "entry points".
- Quan sát độc lập: machine §3 xác minh 226 rows tồn tại nhưng kinds chỉ là
  (python-main-guard 48, factory/main 59, python-main-module 7, ts-default-export 62, nextjs-* 50) —
  **zero fastapi-route** trong khi scan độc lập thấy 297 route decorators/54 files + 68 tool files + 12 workers.
  Atlas dùng từ "entry points" cho cái thực chất là "app-shell entries".
- Evidence: MACHINE-COVERAGE-RECONCILIATION.md §3 (297 routes, 68 tool files, 12 workers thiếu);
  `backend/app/gateway/routers/` (48 files, 297 decorators).
- Verdict: CONFIRMED — mislabel (đã được machine nêu ở unresolved #5, Atlas chưa sửa).
- Correction: relabel 226 → "app-shell entries" + mở rộng taxonomy (fastapi-route, tool-def, worker, handler).

### ADV-082 🟢 "IM 10 providers" — Atlas nội bộ khớp (10), nhưng Team B đếm file ra 10+2 (nostr, github)
- Claim cũ: "10 providers" (Overview, WS02).
- Quan sát độc lập: `channels/` có telegram, feishu, wechat, wecom, slack, discord, dingtalk, qq, buzz, github = 10,
  nhưng thêm `buzz_nostr.py` (nostr — platform thứ 11?) và github vừa là channel vừa là webhook-app.
  TB-016 viết "10 platform (suy từ file)" rồi liệt kê buzz (+nostr…) + github — 10 hay 12 tùy cách đếm.
- Evidence: `backend/app/channels/` (37 files: buzz.py + buzz_nostr.py riêng, github.py riêng).
- Verdict: MINOR — định nghĩa "provider" chưa pin (nostr = channel riêng hay sub-mode của buzz?).
- Correction: pin danh sách 10 + ghi rõ nostr/github status trong DF-CAP channel.

---

## VAI 10 — Counting Auditor (sai lệch/trùng lặp thống kê)

### ADV-090 🟡 2 trùng machine audit CONFIRMED + `.env.example` misclassified là "implementation symbol"
- Claim cũ: capabilities uniqueness (dedup hoàn hảo).
- Quan sát độc lập: machine §6 đã chứng minh 2 dup: `scripts/wizard/providers.py` → DF-CAP-0065 + DF-CAP-0068;
  `.env.example` → DF-CAP-0065 + DF-CAP-0074. `.env.example` là **dotenv template, không phải code** —
  liệt làm implementation symbol là misclassification, và `implementation_symbols` là free-text
  (COVERAGE-REPORT §1 dòng 21 tự nhận "KHÔNG join máy được") nên dedup không thể verify tự động.
- Evidence: MACHINE-COVERAGE-RECONCILIATION.md §6; `05-CAPABILITIES/capabilities.jsonl` (DF-CAP-0065/0068/0074).
- Verdict: CONFIRMED (nhẹ, machine đã nêu — Atlas chưa sửa).
- Correction: gỡ `.env.example` khỏi implementation_symbols (chuyển sang references), dedup wizard/providers.py.

### ADV-091 🟡 "54,647 symbols" trình bày như production surface — thực tế ~12.8k backend defs (lệch ~3–4×)
- Claim cũ: Overview §4 + Coverage §1 liệt kê "Symbols: 54.647 (…)" như quy mô codebase.
- Quan sát độc lập: machine §1–§2 chứng minh: 65.9% rows là TEST-path (35.995), +3.854 constants + 2.618 TS exports;
  PROD backend defs ≈ **12.8–14.2k** (±5% giữa 2 phương pháp). Đọc "54,647 symbols" như attack/review surface
  thì inflated **~3–4×**. Machine unresolved không phải là Atlas đã fix — Overview/Coverage vẫn giữ cách trình bày cũ.
- Evidence: MACHINE-COVERAGE-RECONCILIATION.md §2 (bảng composition + reconciliation ±4.8% PROD);
  Overview §4 dòng 43; Coverage §1 dòng 15.
- Verdict: CONFIRMED — lệch ngữ nghĩa (machine: "LỆCH NGỮ NGHĨA").
- Correction: mọi nơi ghi symbols phải kèm breakdown (prod-backend ~13k / test ~36k / const+TS ~6.5k).

### ADV-092 🟢 Helm: machine ghi "27 files" vs `git ls-files` hiện tại 30 files
- Claim cũ: machine §5 "deploy/helm 27 files" never-evidenced.
- Quan sát độc lập: đếm trực tiếp `git ls-files deploy/helm` = **30**. Lệch +3 (có thể machine đếm uncovered-files
  trong 30 tracked, hoặc tree khác lúc đếm — cần làm rõ).
- Evidence: lệnh đếm 30 vs MACHINE §5 (27).
- Verdict: UNRESOLVED COUNT — cần reconcile (27 uncovered-of-30 hay miscount).
- Correction: machine rerun đếm helm, ghi rõ tracked vs uncovered.

### ADV-093 🟢 `skills/public`: machine "105" vs `git ls-files` hiện tại 106
- Claim cũ: machine §5 "skills/public 105" uncovered.
- Quan sát độc lập: đếm trực tiếp = **106 tracked**. Lệch +1 (tương tự ADV-092 — có thể 105 uncovered-of-106).
- Evidence: lệnh đếm 106 vs MACHINE §5 (105).
- Verdict: UNRESOLVED COUNT (nhỏ, cùng pattern với ADV-092).
- Correction: gộp với ADV-092 — machine làm rõ tracked-vs-uncovered cho mọi vùng.

---

## TỔNG HỢP (22 findings: 🔴 3 · 🟡 13 · 🟢 6)

| ID | Vai | Severity | Tóm tắt | Verdict |
|---|---|---|---|---|
| ADV-001 | Missing | 🟡 | Helm 30 files, 0 CAP | CONFIRMED |
| ADV-002 | Missing | 🟡 | Eval/benchmark scripts unmapped | CONFIRMED |
| ADV-003 | Missing | 🟡 | Operator record/replay/fencing scripts unmapped | CONFIRMED |
| ADV-004 | Missing | 🟢 | skills/public content-level chưa đọc | CONFIRMED |
| ADV-010 | Unexplored | 🟡 | checkpoint_patches.py monkey-patch | CONFIRMED |
| ADV-011 | Unexplored | 🟡 | reflection/resolve_class hub | CONFIRMED |
| ADV-012 | Unexplored | 🟢 | goal.py 47KB / journal.py 97KB body chưa vét | CONFIRMED |
| ADV-020 | FalseClaim | ✅ | 46 routers verified đúng | VERIFIED (loại trừ) |
| ADV-021 | FalseClaim | 🔴 | "24 skills" vs 23 thực tế | FALSE CLAIM |
| ADV-022 | FalseClaim | 🟡 | "8 adapters" vs 9 files | UNDERCOUNT |
| ADV-023 | FalseClaim | 🟡 | "8 sandbox providers" vs 6+1=7 | CONTRADICTION |
| ADV-024 | FalseClaim | 🟢 | harness-boundary claim vượt evidence (66 refs) | OVERCLAIM |
| ADV-030 | Dynamic | 🔴 | RCE-by-config sandbox.use, không guard | CONFIRMED |
| ADV-031 | Dynamic | 🟡 | Tool 6-nguồn priority order chưa ghi | CONFIRMED |
| ADV-032 | Dynamic | 🟡 | Plugin restart-only vs MCP API-writable boundary | CONFIRMED |
| ADV-040 | Dependency | 🟡 | langchain-mcp-adapters thiếu trong map | CONFIRMED |
| ADV-041 | Dependency | 🟢 | extension-api==0.2.13 pin chưa CAP hóa | CONFIRMED |
| ADV-042 | Dependency | 🟡 | Redis multi-URL fallback matrix | CONFIRMED |
| ADV-050 | Granularity | 🟡 | Memory scope-vs-authz distinction | CONFIRMED |
| ADV-051 | Granularity | 🟡 | Channel identity/dedupe matrix | CONFIRMED |
| ADV-052 | Granularity | 🟡 | sandbox/tools.py ~169.5KB/3863L body mở (đính chính WS28; Atlas tự nhận) | CONFIRMED |
| ADV-060 | Runtime | 🔴 | 0 RUNTIME/E2E full, behavior claims chưa proof | CONFIRMED |
| ADV-061 | Runtime | 🟡 | "11 TEST_VERIFIED" là partial hẹp | CONFIRMED |
| ADV-070 | Security | 🔴 | (gộp ADV-030, phía guard) RCE-by-config | CONFIRMED HIGH |
| ADV-071 | Security | 🟡 | MCP local-command bypass test thiếu | CONFIRMED |
| ADV-072 | Security | 🟡 | Fernet rotation semantics chưa ghi | CONFIRMED |
| ADV-080 | Contradiction | 🟡 | Evidence-level 78+1+1+1(+11) ≠ 89 | CONTRADICTION |
| ADV-081 | Contradiction | 🟡 | "226 entry points" mislabel | CONFIRMED |
| ADV-082 | Contradiction | 🟢 | 10 providers vs nostr/github status | MINOR |
| ADV-090 | Counting | 🟡 | 2 dup + .env.example misclassified | CONFIRMED |
| ADV-091 | Counting | 🟡 | 54,647 inflated ~3–4× vs ~13k prod | CONFIRMED |
| ADV-092 | Counting | 🟢 | Helm 27 vs 30 | UNRESOLVED COUNT |
| ADV-093 | Counting | 🟢 | skills/public 105 vs 106 | UNRESOLVED COUNT |

> Ghi chú trung thực: mọi quan sát source đều từ read-only (đếm file, grep, đọc head/body).
> Không sửa code, không chạy runtime/test. Đếm lại độc lập: HEAD 5f513a64 ✔, 4829 files ✔,
> capabilities.jsonl 89 dòng ✔, include_router 46 ✔, skills/public 23 dirs + 106 files,
> deploy/helm 30 files, models 9 adapter files, community 6 sandbox dirs.
> Các findings HIGH (ADV-021/030/060/070) nên được Checker ưu tiên trước khi Atlas tuyên bố "hoàn thành".
