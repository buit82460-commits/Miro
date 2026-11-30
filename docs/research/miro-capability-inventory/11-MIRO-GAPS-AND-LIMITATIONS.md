# 11 — MIRO Gaps and Limitations

## A. 20 đứt gãy (từ draft 13, giữ nguyên)

| # | Đứt gãy | Evidence |
|---|---|---|
| G1 | `agent/` mồ côi (không wire) | 01-CORE-09, 02-G1 |
| G2 | AgentReach thật vs executor stub | 02-G2, 08-R12; grep final: `agent_reach` 0 match trong `research/` |
| G3 | Studio ~25 ops không ToolSpec | 02-G7 |
| G4 | LLM/Vision không caller agent | 02-G3; grep final `use_ai` 4 hit (khai báo + raise) |
| G5 | 2 driver browser chưa hợp nhất (LivePage đấu dây / Threads path UNKNOWN, `write_task_context=None`) | 03-§2.16, `gateway.py:67-69`; path `threads_page.py:63-66` UNKNOWN không trích |
| G6 | `BrowserUseAdapter.automate` ngoài Gateway | 03-§2.15/2.22 |
| G7 | Workflow FE ↔ BE executor: không dispatch/CRUD/store | 05-§3, 12-§7 |
| G8 | Research search stub vs FE mode | 08-R-01 (`NullProvider.search → []`) |
| G9 | Library không router riêng | 12 routers `main.py:150-161` không gồm library; `/api/library` 404 |
| G10 | FE browser/desktop eye-tools stub local | 03-§2.15, 04-§9, 12-§9 |
| G11 | Desktop allowlist thừa ~23 lệnh | 04-§3/§4 |
| G12 | Chip UI `window_lease.py` sai (file không tồn tại) | glob `desktop/*` 6 file |
| G13 | Studio heavy-ops FE chưa wire | 12-§12 |
| G14 | Media frames/audio FE chưa gọi | 12-§11 |
| G15 | Multimodal chưa wire production/FE | 02-G8 |
| G16 | Approval RAM-only | `permissions/store.py`; UI đã ghi chú |
| G17 | Không user login/RBAC | 11-§14.1/14.3 |
| G18 | Notify chỉ FE poll, không webhook/push | 06-§12, 07-§10 |
| G19 | Library không FTS/tag-search/phân trang/export | `store.py:82-83` full-scan (B2-LIB-* đã bổ sung filter tag/collection/q + limit; FTS/export vẫn thiếu → FC-08) |
| G20 | Generation/VLM auto-run DENY (đúng ý đồ) | `media_intel:56-58,737-747,1087-1096` |

## D. D-01 to-project — RUNTIME DEFECT REPORTED (reconciliation, không ghi đè snapshot cũ)

- **Trạng thái:** Runtime Reviewer đã tái hiện **HTTP 500 `no event loop`** trên B1 (`87b9bc9`); **phiên reconciliation này chưa independently reproduce** (không chạy server/Browser/Bridge/LLM live). Ghi nhận đúng mức REPORTED, KHÔNG nâng thành xác minh độc lập, KHÔNG hạ thành tin đồn, KHÔNG ghi đè kết quả snapshot cũ.
- **Phạm vi ảnh hưởng:** chuỗi handoff P15 (`research → to-project → task → publish`); ma trận 07-P15 và use case UC-05 giữ nguyên "đủ contract BE" ở tầng code, cộng thêm cờ runtime-defect-reported ở tầng vận hành B1.
- **Điều kiện tiếp tục:** re-run có kiểm soát trên B1 (bind/port/env theo `be-e-antigravity-runtime.md` §1–2) + evidence tươi (log/status/receipt) trước khi đổi trạng thái.

## E. 8 domain sót (13-§4, giữ nguyên)

S1 authN/RBAC/multi-tenant (chỉ ghi "không có", chưa thiết kế); S2 webhook/MCP/plugin — đã đóng (KHÔNG tồn tại); S3 cost/billing/quota per-account (ngoài media quota + generation gate); S4 backup/restore/export + DR (`var/*.db/*.json` rủi ro mất); S5 responsive/a11y/i18n sâu (DESIGN_SYSTEM chưa đối chiếu); S6 metrics/tracing/log-infra + tamper-evidence; S7 `repos/*` reference-only — đã đóng; S8 E2E runtime verification — khoảng trống phương pháp chung.

## C. Gap security (bổ sung từ 11-§14, giữ nguyên)

1. Không login/session/RBAC — `approved_by="user"` tự khai; ai gọi API cũng stop/approve được.
2. Approval RAM-only — restart mất, phải duyệt lại; không expiry/multi-approver.
3. Audit không chữ ký/tamper-evident — JSONL + SQLite, `dropped` đếm nhưng có thể mất quyết định.
4. Activity audit stream FE là scenario cứng (`KANS_AUDIT_EVENTS`), chỉ BE task list live.
5. Harness allowlist nằm ngoài repo (shell/subagent vẫn có thể chạm Chrome nếu tool cấp) — repo chỉ khóa đường code + test CI.
6. YouTube token + Bridge key nằm file ngoài env chuẩn (`C:\dubtool\…`, `.miro-runtime/bridge-trusted.json`) — Miro độc lập fail message rõ nhưng chưa có onboarding chuẩn.
7. `POST /connections/mock/verify-tab` còn tồn tại ở BE trong khi production UI cấm — test-backdoor cần rà soát.
8. Generation/VLM cost-gate chưa có UI riêng (DENY đúng nhưng khó vận hành).
