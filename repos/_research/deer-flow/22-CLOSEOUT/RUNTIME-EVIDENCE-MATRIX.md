# RUNTIME EVIDENCE MATRIX — WS18 → WS33 (snapshot 5f513a64)

## Quy ước
- TEST_VERIFIED = partial (phạm vi trong runtime_requirements), log thật trong 14-RUNTIME-EVIDENCE/logs/.
- mock-vs-real: ghi rõ test dùng mock/fake hay implementation thật.

## 18 TEST_VERIFIED (partial)

| CAP | Mechanism được test | Test / log | mock-vs-real | Chưa test |
|---|---|---|---|---|
| 0003 middleware ordering | ordering contract | WS25-T15/T17 (11 PASS) | real | per-middleware body behavior |
| 0004 tool assembly | routing/priority, plugin tools, dedup | WS33-T13/T14 (188+252 PASS) | real+fakes | live MCP servers |
| 0006 durable batch | batch service+router, delegation ledger | WS33-T11 (285 PASS; 1 fail F-TEST-01 route-path) | real | live multi-worker race |
| 0009 runs | admission fence, journal, finalization | WS25-T13/T20 + WS33-T01/T14 | real | multi-worker bridge |
| 0010 memory | manager/iface/pluggable, eviction, scope-gate, storage, PII, isolation, injection | WS33-T02 (423) + T12 (166) | real | bench suites, remote backends |
| 0011 knowledge | relevance retrieval, local index, injection | WS33-T12 (166) | real | remote providers (ragflow/e2b live) |
| 0012 scheduler | cron math, dispatch race, service, repo, fencing | WS25-T04 + WS33-T03 (198) | real | live multi-instance clock |
| 0017 channels | routing, dedupe, idempotency | WS27/T13/T14 | real+fakes | 10 live platforms |
| 0019 extensions | loader/registry/artifact/github/tui | WS24-T02 + WS26 (513) | real | live install network |
| 0020 MCP tools | discovery+invoke real stdio | WS26-T03 (8) | real stdio | servers wiring |
| 0028 config | reload boundary + appconfig | WS25-T03/T15 (11+48) | real | hot-reload production |
| 0032 model creds | discovery/fallback | WS26-T02 | real (no key) | rotation/login-mới |
| 0036 tracing | harness guard | WS25-T22 (41) | real | LangSmith/Langfuse live |
| 0039 contracts | boundary/packaging | WS24–25 (60+42) | real | — |
| 0043 goal | goal contract | WS27-T04 (211) | real | F-PROD-01 clearing-write (2 fail, code-owner) |
| 0049 persistence | migrations offline 30 files | WS26-T04 (352/58skip) | real sqlite | Postgres container |
| 0057 typesafe | config/transport/hygiene | WS25-T12 (35) | real | live transport |
| 0106 run-events | stores/bridge/cache/checkpointer | WS33-T01 (318) | real | redis live backend |

Tổng mới round này: ~3330 backend PASS + 4050 frontend cases PASS (T07 full rstest, 0 failures).
Skills full: 807 PASS/4 fail symlink (F-ENV-01). Sandbox local 413 PASS; remote BLOCKED (F-ENV-02 agent_sandbox). Browser 44 PASS. Lead/executor 317 PASS. Model/planning/tools 173 PASS.

## Failures register
- F-PROD-01 goal clearing-write (2): PRODUCT-CONTRACT, code-owner, WS33-T09.
- F-TEST-01 router path (1): TEST-FRAGILITY, WS33-T11.
- F-TEST-02 executor MagicMock order (12, chỉ khi chạy kém batch): TEST-ISOLATION, đã có T08 PASS 317.
- F-ENV-01 symlink 4: UNSOLVABLE-ON-WINDOWS (DevMode OFF, thiếu privilege, WSL có nhưng cấm đổi host settings).
- F-ENV-02 agent_sandbox: DEPENDENCY, pip timeout.
- WS25-T19 followup 2: code-owner (giữ nguyên từ WS26).
- Feishu 10 timeouts: test-env Windows (từ WS25).
