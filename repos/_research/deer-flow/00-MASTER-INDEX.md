# DEERFLOW MASTER SYSTEM ATLAS — 00-MASTER-INDEX

- Snapshot: repo `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (main, 2026-11-30, `fix(runtime): fence delayed memory stream cleanup by generation (#8784)`).
- Thư mục nghiên cứu: `C:\Miro\repos\_research\deer-flow\`.
- Nguyên tắc toàn Atlas: SOURCE FIRST, read-only; không sửa code DeerFlow/Miro; không chạy runtime/test; mọi tuyên bố có evidence file+symbol+lines+commit; mức evidence cao nhất khi chưa chạy là STATIC_TRACED / CALL_VERIFIED; không claim E2E/RUNTIME.

## 1. Bắt đầu từ đâu

| Muốn tìm gì | Đọc file nào |
|---|---|
| DeerFlow là gì, kiến trúc tổng thể, con số tổng | `00-EXECUTIVE-OVERVIEW.md` |
| Trạng thái nghiên cứu, WS nào xong, còn trống gì, việc tiếp theo | `00-RESEARCH-STATE.md` (file này kèm §4–§6) |
| Domain / subsystem / capability / symbol / entrypoint / file | `05-CAPABILITIES/capabilities.jsonl` + bảng §2–§3 dưới đây |
| Đối chiếu files↔symbols↔entrypoints↔WS, khoảng trống, đề xuất WS tiếp | `15-COVERAGE/COVERAGE-REPORT.md` |
| Chi tiết từng workstream (22 file) | `18-SUBAGENT-WORKSTREAMS/WS01…WS11.md` (wave 1) + `WS13…WS18.md` (wave 2) + `WS19…WS21.md` (wave 3) + `WS22.md` (wave 4) + `WS23-wave5-final-close.md` (wave cuối) |
| Inventory thô (54.647 symbols / 4829 files / 226 entrypoints) | `02-SOURCE-INVENTORY/{symbols,files,entry-points}.jsonl` + `evidence-files.json` + `coverage-by-domain.json` |
| Cây thư mục + revision + tracked files | `directory-tree.txt`, `git-revision.txt`, `tracked-files.txt` |

## 2. Bản đồ domain → subsystem → nguồn chính

| # | Domain | Subsystem chính | WS sở hữu | Entry code |
|---|---|---|---|---|
| D1 | Agent Runtime | lead assembly, middleware chain (~40), delegation, runs/worker, streaming, checkpoint | WS01 | `backend/packages/harness/deerflow/agents/lead_agent/agent.py`, `agents/factory.py`, `runtime/runs/` |
| D2 | Gateway & Channels | FastAPI 46 routers, SSE/stream, auth, 10 IM providers, GitHub App | WS02 | `backend/app/gateway/app.py`, `routers/`, `channels/` |
| D3 | Extension / MCP / Skills | extension-api 0.2.13, loader/registry, MCP runtime, skills runtime+content | WS03 | `packages/extension-api/`, `harness/deerflow/extensions/`, `mcp/`, `skills/` |
| D4 | Browser / Sandbox / Exec | Playwright nội bộ, delegated fetch, sandbox interface+providers, artifacts FS | WS04 | `community/browser_automation/`, `sandbox/`, `community/browserless/` |
| D5 | Memory / Context / Data | thread state, durable-context, compaction, DeerMem, knowledge, persistence SQL | WS05 | `agents/memory/`, `agents/middlewares/durable_context*`, `persistence/`, `storage/` |
| D6 | Frontend | App Router routes, chat stream (`useStream`), REST map 35 luồng, mock/static | WS06 | `frontend/src/` |
| D7 | Infra / Tests / Contracts | manifests, config v68, scripts, suites (1269+120+107…), 8 JSON contracts, Helm | WS07 | `backend/pyproject.toml`, `config.example.yaml`, `contracts/`, `deploy/helm/` |
| D8 | Auth / HITL / Security | credentials key, MCP OAuth 2 documented flows (+ grant/user-scoped/personal mechanisms), guardrails/TypeSafe, HITL approval, TUI-auth | WS09 | `config/credentials_key.py`, `mcp/browser_oauth.py`, `guardrails/`, `config/hitl_approval_config.py` |
| D9 | Scheduler / Background | scheduled tasks, MCP durable tasks, subagent batches, notifications | WS10 | `app/scheduler/`, `app/mcp_tasks/`, `harness/deerflow/scheduler/`, `subagents/batch_*` |
| D10 | Projects / Uploads / TUI / Ops | projects/shelf/trash, uploads pipeline, blob store, TUI 16 files, scripts, migrations ≤0064 | WS11 | `projects/`, `uploads/`, `tui/`, `routers/{projects,uploads,artifacts}.py` |
| DX | Độc lập / lọt khe (F1–F15) | TUI, trust-plane, GitHub App, Lark CLI/broker, models zoo, tracing, operator tooling, Helm | WS08 | xem WS08 (phát hiện) → đã phân về WS09/WS10/WS11/D7 |

## 3. Cách tra cứu

- **Capability → code**: mở `05-CAPABILITIES/capabilities.jsonl`, lọc theo `domain`/`subsystem`; mỗi dòng có `implementation_symbols` (file+lines), `entry_points`, `dependencies`, `evidence_status`, `limitations`. Quy tắc dedup + tổng số ghi ở `00-RESEARCH-STATE.md` §3 và `15-COVERAGE/COVERAGE-REPORT.md` §1.
- **Symbol → nghĩa**: `02-SOURCE-INVENTORY/symbols.jsonl` (`qualified_name, type, file, start_line, end_line?, signature?, package, exported?`) — 54.647 dòng, grep theo `qualified_name` hoặc `file`.
- **File → domain**: `02-SOURCE-INVENTORY/files.jsonl` (`file, package, domain_guess`) — `domain_guess` là heuristic theo path, chỉ dùng đối chiếu, không phải chân lý kiến trúc.
- **Entrypoint → chạy ở đâu**: `02-SOURCE-INVENTORY/entry-points.jsonl` (226: nextjs-page 23, nextjs-route 16, layout 11, ts-default-export 62, python-main-guard 48, factory/main 59…).
- **File đã được WS nào đọc**: `02-SOURCE-INVENTORY/evidence-files.json` (698 files READ) + `coverage-by-domain.json`.
- **WS gốc**: `18-SUBAGENT-WORKSTREAMS/WS0X-*.md` — mỗi file có cây L0–L8, file index, limitations, remaining questions.

## 4. Đường dẫn đầy đủ các tài liệu Atlas

```
C:\Miro\repos\_research\deer-flow\
├── 00-MASTER-INDEX.md            (file này)
├── 00-EXECUTIVE-OVERVIEW.md
├── 00-RESEARCH-STATE.md
├── 02-SOURCE-INVENTORY\
│   ├── symbols.jsonl             (54.647 symbols)
│   ├── files.jsonl               (4829 files)
│   ├── entry-points.jsonl        (226 entry points)
│   ├── evidence-files.json       (698 files READ bởi WS)
│   └── coverage-by-domain.json
├── 05-CAPABILITIES\
│   └── capabilities.jsonl        (89 dòng DF-CAP-0001…0089: 50 wave 1 + 24 wave 2 + 1 verifier BLOCKED + 12 wave 3 + 2 wave cuối)
├── 15-COVERAGE\
│   └── COVERAGE-REPORT.md        (reconciliation + gaps + đề xuất WS tiếp)
├── 18-SUBAGENT-WORKSTREAMS\
│   ├── WS01-agent-runtime.md … WS11-projects-tui-ops.md (11 file)
├── directory-tree.txt | git-revision.txt | tracked-files.txt
```

## 5. Quy ước evidence trong Atlas

- `STATIC_TRACED` — đã đọc code/guide trực tiếp (mức cao nhất mặc định khi chưa chạy).
- `CALL_VERIFIED` — đã đối chiếu caller/callee hoặc wiring hai đầu (code-level, chưa runtime).
- `DOC_ONLY` — chỉ có trong guide/doc/contract, chưa đọc body implementation.
- `PARTIAL` — đã đọc một phần, còn phần chưa mở (ghi rõ phần nào trong `limitations`).
- `BLOCKED` — cần môi trường/key/tool mới xác minh được (live tests, Postgres, Helm…).
- `UNKNOWN` — được nêu tên nhưng chưa có evidence.
- Cấm claim `IMPORT/CALL/TEST/RUNTIME/E2E` khi chưa chạy — toàn Atlas = 0 ở các mức này.
