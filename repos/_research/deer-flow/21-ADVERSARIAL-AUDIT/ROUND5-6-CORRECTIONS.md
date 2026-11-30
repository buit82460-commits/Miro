# ROUND5-6 CORRECTIONS (WS27/WS28/WS29 → Atlas, 2026-11-30, snapshot 5f513a64)

Docs-only. Không sửa code, không commit. Nguồn: `18-SUBAGENT-WORKSTREAMS/WS27-runtime-round5.md`, `WS28-eight-subsystems-deep.md`, `WS29-unexplored-sweep.md`.

## 1. Capabilities mới DF-CAP-0096…0105 (WS29 10-file sample-read, dedup với 95 cũ)

Kiểm tra dedup: `filter_tools_by_authorization`, `patched_openai`, `contracts.ts`, `migrations/env`, `RunStore`, `TodoListMiddleware`, `ActionContext` đều chưa xuất hiện trong 95 dòng cũ; `resolve_mode` đã có trong DF-CAP-0007/0041/0063 nhưng ở mức nêu tên — DF-CAP-0100 là body-deepening (ghi rõ parent).

| ID | File WS29 | Capability | Parent |
|---|---|---|---|
| DF-CAP-0096 | `agents/middlewares/todo_middleware.py` | TodoListMiddleware agent-loop control body (re-inject reminder, block premature exit, defer model_length_termination) | DF-CAP-0008 |
| DF-CAP-0097 | `extensions/manager.py` | Extension manager supply-chain surface (uv.lock tx + snapshot + secret/URL validation) | DF-CAP-0019 |
| DF-CAP-0098 | `extension-api/plugins.py` | Extension-API plugin contract (host-stamped principal, per-ns idempotency, session gating) | DF-CAP-0019 |
| DF-CAP-0099 | `runtime/runs/store/base.py` | RunStore persistence seam (ABC + visibility/lease/finalization/conflict types) — NEW, chưa cap nào quote | DF-CAP-0009 |
| DF-CAP-0100 | `approvals/policy.py` | Approvals policy kernel body (resolve_mode / effective_outcome / canonical-JSON digest) | DF-CAP-0041/0060 |
| DF-CAP-0101 | `authz/enforcement.py` | Authz tool-subset enforcement helper (fail-closed, order-preserving, pre-deferred-assembly) — NEW | DF-CAP-0040 |
| DF-CAP-0102 | `models/patched_openai.py` | PatchedOpenAI thought_signature re-inject (fix HTTP 400 via OpenAI-compatible gateways) | DF-CAP-0063 |
| DF-CAP-0103 | `config/app_config.py` | AppConfig central loader body (YAML+env, $NAME substitution, reload-signature, secret bootstrap) | DF-CAP-0028 |
| DF-CAP-0104 | `frontend/src/core/extensions/contracts.ts` | FE plugin contract types (SurfaceSlot/SurfaceContext/settings) — NEW phía FE | DF-CAP-0069 |
| DF-CAP-0105 | `persistence/migrations/env.py` | Alembic env app-tables ownership (loại trừ checkpointer tables) | DF-CAP-0049 |

Tất cả STATIC_TRACED. Tổng capabilities: 95 → **105** (85 STATIC incl. 14 TEST_VERIFIED-partial ⊂ STATIC + 5 DOC_ONLY + 1 BLOCKED; ADV-080 giữ nguyên: TEST_VERIFIED là subset, không cộng riêng).

## 2. Đính chính sandbox/tools.py vs tools/tools.py (WS28)

Claim sai cũ: file "173KB" / "`tools.py` 3500+ dòng". Đo trực tiếp (`Get-ChildItem` + `ast.parse`): file thực = **`backend/packages/harness/deerflow/sandbox/tools.py` ~169.5KB / 3863 lines / 135 symbols**; `backend/packages/harness/deerflow/tools/tools.py` chỉ 18.5KB/386L (assembly 6-nguồn, đã bung ở WS28 mục 4).

Đã sửa tại 8 vị trí:

1. `00-RESEARCH-STATE.md` L31 (bảng WS04: "`tools.py` 3500+ dòng" → "`sandbox/tools.py` (~169.5KB/3863 dòng, đính chính WS28 — không phải `tools/tools.py`)")
2. `00-RESEARCH-STATE.md` §4 CÒN LẠI ("tools.py body" → "sandbox/tools.py body (169.5KB/3863L — WS28 đã bung cấu trúc; không phải `tools/tools.py` 18.5KB/386L)")
3. `15-COVERAGE/COVERAGE-REPORT.md` §4 mục 3 ("`tools.py` 3500+ dòng" → "`sandbox/tools.py` (~169.5KB/3863 dòng — đính chính WS28, không phải `tools/tools.py` 18.5KB/386L)")
4. `15-COVERAGE/COVERAGE-REPORT.md` §4 khoảng trống ("sandbox tools.py 3500L" → "sandbox/tools.py ~169.5KB/3863L — đính chính WS28")
5. `15-COVERAGE/COVERAGE-REPORT.md` §5 W3-P2 (thêm đính chính vào mục WS22-sandbox-tools)
6. `00-EXECUTIVE-OVERVIEW.md` §4 (thêm đính chính vào "`sandbox/tools.py` body tool")
7. `00-FINAL-HANDOFF-REPORT.md` §14 (thêm đính chính)
8. `05-CAPABILITIES/capabilities.jsonl` DF-CAP-0013 + DF-CAP-0056 limitations (ghi rõ file + số đo + đính chính)
9. `21-ADVERSARIAL-AUDIT/ADVERSARIAL-FINDINGS.md` ADV-052 (title + body + evidence + bảng verdict)
10. `21-ADVERSARIAL-AUDIT/FINAL-AUDIT-VERDICT.md` §4 (dòng subsystem list)
11. `21-ADVERSARIAL-AUDIT/TEAM-B-DISCOVERY-MAP.md` (dòng `sandbox/`)

WS28 chính nó (§8 + bảng verdict) đã ghi đúng — không sửa.

## 3. TEST_VERIFIED 11 → 14 (WS27 — verifier tự áp dụng trong capabilities.jsonl, đã verify)

Xác minh: 14 TEST_VERIFIED có mặt (0003/0004/0009/0012/0017/0019/0020/0028/0032/0036/0039/0043/0049/0057), trong đó 0004/0017/0043 đã mang `runtime_requirements` "Round5 WS27 PARTIAL", 0009/0020 đã bổ sung evidence slice. Mục 2 của task ("cập nhật nếu WS27 chưa làm") = **không cần làm thêm**.

Không nâng (giữ trung thực theo WS27 §4): DF-CAP-0010 (memory backends rộng hơn vẫn STATIC) · DF-CAP-0022 (643 passed nhưng 4 failed env + 2 files BLOCKED — chưa đủ điều kiện) · redis-fallback (3 failed thiếu dep + 1 BLOCKED — giữ STATIC) · frontend (BLOCKED).

## 4. Tồn đọng (chưa làm, cần Checker/master phê duyệt)

1. **1324-file body-read plan** (WS29 §3 map theo domain): ưu tiên middleware chain (~50 files), AppConfig loader set (`config/` ~59), extension contract pair (`extension-api/` ~14 + `extensions/` ~12), `frontend/src/core/extensions/*`; sau đó runtime (~40), memory (~25), models (~12), tools (~16), skills (~24), gateway remainder (~61), FE core 196 + components 287.
2. **Frontend**: `pnpm install` + network → `rstest run tests/unit` (385 files). BLOCKED offline (WS27-T02).
3. **Redis extra**: `uv sync --extra redis` (network 1 lần) → rerun WS27-T03 3 failed + WS27-T06 collection.
4. **Skill reqs**: `tests/skills/requirements.txt` (duckdb/pandas/openpyxl/xlrd/python-pptx) + máy Developer-Mode (symlink 1314) → full 25 skill files.
5. **Từ WS26 chưa làm**: dump `run.delivery` receipt 2 followup tests → sửa fixture (code-owner) · tăng `_wait_for_worker` timeout Windows · áp mcp pin `mcp>=1.13,<2` · PG container (`TEST_POSTGRES_URI`) · live/integration markers vẫn cấm.
6. **Inventory JSON**: `evidence-files.json` STALE từ 10:40 (698 keys); cần regenerate từ WS01–WS26 mentions trước mọi claim "100% mapped" (WS29 §5).
