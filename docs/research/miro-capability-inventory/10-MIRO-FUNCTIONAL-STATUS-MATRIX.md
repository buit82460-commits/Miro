# 10 — MIRO Functional Status Matrix

Chiều: IMPLEMENTED (code có) / EXPOSED (router/UI gọi được) / INTEGRATED (caller production) / TESTED (test trong repo) / RUNTIME VERIFIED (live run) / E2E. RUNTIME/E2E = KHÔNG cho mọi hàng (không subagent nào chạy live; ngoại lệ desktop pytest 15 passed là TESTED có chạy, vẫn không phải E2E live).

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
| FE | workflow/knowledge/skills/browser-tools | ✅ UI | ✅ routes | ❌ mock | ⬜ | ❌ | ❌ |
