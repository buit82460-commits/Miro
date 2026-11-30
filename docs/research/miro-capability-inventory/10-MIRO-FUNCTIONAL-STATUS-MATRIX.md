# 10 — MIRO Functional Status Matrix

Chiều (chuẩn hóa 8 chiều, reconciliation): **Implementation / Exposure / Integration / Readiness / Runtime / Agent usability / FE usability / Acceptance.** Bảng gọn dưới giữ 6 cột cũ để tương thích + bổ sung hàng baseline-gated; chi tiết 8 chiều đầy đủ ở `MIRO-MASTER-CAPABILITY-INVENTORY.md` §2/§9. RUNTIME/E2E = KHÔNG cho mọi hàng B0 (không subagent nào chạy live; ngoại lệ desktop pytest 15 passed là TESTED có chạy, vẫn không phải E2E live). **Không gán ACCEPTED thiếu căn cứ; không tuyên bố 100%** — thay bằng số ID đã liệt kê + coverage note ở 14.

| Nhóm | Capability | IMPL | EXPO | INT | TEST | RUNTIME | E2E |
|---|---|---|---|---|---|---|---|
| Core | lifecycle/state/bootstrap | ✅ | ✅ health | ✅ | ⬜ chưa chạy | ❌ | ❌ |
| Core | submit/dedupe/events | ✅ | ✅ | ✅ | ⬜ | ❌ | ❌ |
| Core | write-ahead + approval retry | ✅ | gián tiếp | ✅ | ⬜ | ❌ | ❌ |
| Core | VN dispatcher | ✅ | ✅ run-message | ✅ | ⬜ mock | ❌ | ❌ |
| Core | stop/restart/resume | ✅ | ✅ | ✅ | ⬜ | ❌ | ❌ |
| Core | permission RAM-only | ✅ | ✅ | ✅ | ⬜ | ❌ | ❌ |
| Core | connections | ✅ | ✅ | ✅ | ⬜ | ❌ | ❌ |
| Core | day-plan | ✅ | ✅ | ✅ publisher | ⬜ | ❌ | ❌ |
| Core | `agent/` package | ✅ | ❌ | ❌ mồ côi | ✅ mock | ❌ | ❌ |
| Core | research orchestration | ✅ | ✅ | ✅ | ⬜ | ❌ | ❌ |
| Browser | CDP/profile/tab/lease | ✅ | ❌ BE-internal | ✅ | ✅ | ❌ | ❌ |
| Browser | eye → rea-eye | ✅ | gián tiếp | ✅ | ✅ | ❌ | ❌ |
| Browser | Bridge + navigate gate | ✅ | ❌ loopback | ✅ | partial | ❌ | ❌ |
| Browser | composer/submit/ack + engage | ✅ | ❌ | partial (LivePage; ThreadsPage UNKNOWN) | partial | ❌ | ❌ |
| Browser | WRITE gate (disabled mặc định) | ✅ | ❌ | partial | ✅ deny-cases | ❌ | ❌ |
| Desktop | pilot + gates + router | ✅ | ✅ | ✅ | ✅ 15 passed | ❌ live | ❌ |
| Research | 5/6 ops (trừ search) | ✅ | ✅ | ✅ | ⬜ | ❌ | ❌ |
| Research | search stub | ✅ trung thực | ✅ | ✅ (`[]`) | ⬜ | ❌ | ❌ |
| Research | multimodal | ✅ | ❌ | ❌ | ✅ mock M1–M13 | ❌ | ❌ |
| Media | analyze/OCR/stems/classify | ✅ | gián tiếp | ✅ | ✅ p0–c6 | ❌ | ❌ |
| Media | generation render | ❌ DENY | ❌ | ❌ | — | ❌ | ❌ |
| Studio | pipeline + 34 routers | ✅ | ✅ | ✅ | ⬜ | ❌ | ❌ |
| Publish | dry-run + reconcile + journal | ✅ | ✅ | ✅ | ⬜ | ❌ | ❌ |
| Publish | post 1-click | ✅ code-ready | ❌ | partial | partial | ❌ | ❌ |
| Library | store/service + trace | ✅ | ❌ (404) | ✅ flow | ⬜ | ❌ | ❌ |
| Security | actor/evidence/lease/secret/audit | ✅ | ✅ observe | ✅ | ✅ gateway | ❌ | ❌ |
| FE | BE-first panels | ✅ | ✅ routes | ✅ BFF | ⬜ | ❌ | ❌ |
| FE | workflow/knowledge/skills/browser-tools | ✅ UI | ✅ routes | ❌ mock | ⬜ | ❌ | ❌ (FE Functional Verification: **pending update, chờ bàn giao, không chặn**) |
| Library M1 (B1-only) | 7 GET read-only | ✅ | ✅ | ✅ | ⬜ (boot-count evidence B1 doc) | ❌ (phiên này không re-run) | ❌ |
| Library M1 full (B2-only) | 15 ops = 8 GET + 7 mutation | ✅ | ✅ | ✅ | ⬜ | ❌ | ❌ |
| Conversation P0/P1 (B3-only) | 9 conv + 5 settings + llm/fake/real/budget | ✅ (B3) | ✅ (B3) | ❌ canonical | ⬜ (B3 isolation evidence) | ❌ | ❌ |
| Agent A1–A6 (B0=B1=B2, diff 0) | ToolSpec + executor/planner/router | ✅ | ❌ (loop mồ côi) | ❌ | ✅ mock | ❌ | ❌ |
