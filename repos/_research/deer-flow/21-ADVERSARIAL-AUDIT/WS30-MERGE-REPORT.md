# WS30 MERGE REPORT — WS30A–G into DEERFLOW MASTER SYSTEM ATLAS

- Snapshot: `5f513a64ace8da64278fc3f6592024cfce7f960e` (main, 2026-11-30). Research-only, docs-only, no code change, **no commit**.
- Scope: merge 7 files `18-SUBAGENT-WORKSTREAMS/WS30A…WS30G.md` (body-read plan 1324-file WS29 đã hứa) vào Atlas: dedup toàn bộ WS30 IDs vs 105 DF-CAPs cũ (DF-CAP-0001…0105) + cross-WS dedup, append chỉ cơ chế thật mới.

## 1. Dedup rules (đã áp dụng)

1. Mọi WS30 ID đối chiếu vs DF-CAP-0001…0105: mechanism đã có parent cap → không append, chỉ dẫn chiếu parent trong description aggregate mới (ghi `parent …` / `deepening of …`).
2. Cross-WS dedup: tôn trọng mọi verdict **COVERED** của WS30D + parent-owned paths trong WS30 §§3–4 → không cấp ID mới, không double-count.
3. Chỉ append cơ chế genuinely new dưới dạng aggregate caps (1 DF-CAP / subsystem, features liệt kê exhaustive, không mất mechanism). Raw ~720 unique IDs → 18 aggregate caps.
4. Drop (không append): WS30A toàn bộ (8 proposals tương lai, chưa thành code) · WS30E-104 (playwright/rstest = TOOLING) · mọi rows DOC_ONLY/AGENTS/config-json trong WS30D (tài liệu, không phải capability).

## 2. Counts

| WS30 file | Raw unique IDs | Kết quả |
|---|---|---|
| WS30A middlewares-config | 8 | Dropped 8/8 (proposals, không append) |
| WS30B runtime-extensions | 66 | Merged → DF-CAP-0106/0107/0108/0109 |
| WS30C memory-models-tools-skills | 63 | Merged → DF-CAP-0110/0111/0112/0113 |
| WS30D gateway-persistence-misc | 424 (+6 COVERED + N DOC_ONLY rows, 452 files digested) | 6 COVERED respected, DOC_ONLY dropped → DF-CAP-0114/0115/0116/0117/0118/0119/0120 |
| WS30E frontend-core | 57 (incl. WS30E-104 tooling) | WS30E-104 dropped → DF-CAP-0121 |
| WS30F frontend-components-app | 15 | Merged → DF-CAP-0122 |
| WS30G migrations-scripts | 91 | Merged → DF-CAP-0123 |

- **Append**: 18 aggregate caps DF-CAP-0106…0123 (STATIC_TRACED). File `05-CAPABILITIES/capabilities.jsonl` = 123 dòng tuần tự DF-CAP-0001…0123 (đã dedup 1 trùng DF-CAP-0106, validate JSON parse OK, sequential check OK).
- **Drop**: 8 WS30A proposals + 1 WS30E-104 tooling + toàn bộ DOC_ONLY/AGENTS rows.

## 3. 18 aggregate caps mới

| DF-CAP | Tên | Nguồn WS30 chính |
|---|---|---|
| 0106 | Run-event catalog + stores + stream bridge + checkpoint cache | WS30B |
| 0107 | Runtime host primitives (evidence/cancel/keys/origin/serialize/locks) | WS30B |
| 0108 | Extension host internals (mount/compose/isolate/policy/evidence) | WS30B |
| 0109 | Extension-API remaining contracts (runs/assembly/auth/evidence/placement) | WS30B |
| 0110 | Memory signals/prescreen judge + DeerMem storage internals | WS30C |
| 0111 | Model runtime helpers (payload replay/reasoning/admission/errors) | WS30C |
| 0112 | Agent tool surface remainder (batch/inspect/present/review/lifecycle/meta) | WS30C |
| 0113 | Skills subsystem internals (export/install/parse/scan/mutate/review/store) | WS30C |
| 0114 | Gateway auth internals (JWT/PAT/OIDC/session/provisioning/repos) | WS30D |
| 0115 | Gateway routers + services remainder | WS30D |
| 0116 | Channels remainder internals | WS30D |
| 0117 | Scheduler/MCP-task/batch remainder | WS30D |
| 0118 | Persistence stores remainder | WS30D |
| 0119 | Community sandbox/knowledge adapters remainder | WS30D |
| 0120 | Shared platform remainder | WS30D |
| 0121 | Frontend core remainder | WS30E |
| 0122 | Frontend workspace components + app routes remainder | WS30F |
| 0123 | Migrations catalog + wizard + operator scripts + agent-skills + skill-test suites | WS30G |

## 4. COVERED respected (không double-count, chỉ dẫn chiếu)

- `backend/app/gateway/services.py` — COVERED (WS02/WS10/WS28)
- `backend/app/channels/manager.py` — COVERED (WS02/WS10/WS28)
- `backend/app/mcp_tasks/service.py` — COVERED (WS02/WS10/WS28)
- `backend/app/scheduler/service.py` — COVERED (WS02/WS10/WS28)
- `backend/packages/harness/deerflow/community/ragflow/tools.py` — COVERED (WS02/WS10/WS28)
- `backend/packages/harness/deerflow/subagents/batch_service.py` — COVERED (WS02/WS10/WS28)

## 5. Backlog (sau WS30, trung thực)

- 18 caps WS30 mới đều STATIC_TRACED — chưa có TEST_VERIFIED nào (cần runtime suites khi có env phê duyệt).
- DOC_ONLY rows (AGENTS.md/README/builtin.json/config) không phải capability — giữ trong WS30 files làm tài liệu, không vào capabilities.jsonl.
- WS30A 8 proposals vẫn là future work cho code-owner, không phải Atlas claims.
