# 07 — MIRO Cross-Domain Integration Matrix

- Từ draft `agents/13-cross-domain-draft.md`, hiệu chỉnh theo verification: (a) eye TikTok CÓ (tin 03); (b) `threads_page.py:63-66` UNKNOWN không trích; (c) SUPPORTED của 07 = code-ready gate-blocked.
- Quy ước: NỐI THẬT / ĐỨT / MOCK-FE / KHÔNG TỒN TẠI.

| # | Cặp | Trạng thái | Kết luận |
|---|---|---|---|
| P1 | AI ↔ Capability Registry | ĐỨT | 6 ToolSpec tồn tại nhưng loop không chạy; capability thật không có ToolSpec |
| P2 | AI ↔ Browser | NỐI một nửa + ĐỨT một nửa | NỐI: task-service→Gateway→eye→evidence. ĐỨT: `agent/` + `BrowserUseAdapter.automate` ngoài Gateway |
| P3 | AI ↔ Desktop | ĐỨT | Desktop chạy qua BE API; agent loop không biết |
| P4 | AI ↔ Research | NỐI (qua task-service, không qua agent) | research router + video-check nối; executor web stub vs AgentReach thật là đứt |
| P5 | AI ↔ Workflow | ĐỨT (cả hai yếu) | planner mẫu + builder mock, không gì để nối |
| P6 | Workflow ↔ Task engine | ĐỨT | nodes không dispatch; task engine không biết DAG |
| P7 | Workflow ↔ Integrations | MOCK-FE | `adapterName` tĩnh, không invocation layer |
| P8 | Workflow ↔ Publishing | ĐỨT (chung policy chữ) | fail-closed thật ở publisher, chữ ở workflow |
| P9 | Frontend ↔ API (BFF) | NỐI (BE-first) + MOCK (vùng chưa BE) | NỐI: tasks/publishing/schedules/research/integrations/runtime. MOCK: workflows/knowledge/skills/library-registry/browser-eye-tools |
| P10 | API ↔ Backend | NỐI THẬT | BFF passthrough trung thực |
| P11 | Runtime ↔ Security | NỐI THẬT (gate) + WRITE mặc định KHÓA | fail-closed đúng thiết kế |
| P12 | Library ↔ Artifacts | NỐI (BE service) / ĐỨT (FE registry) | service + flow wiring có; router riêng không → FE mock + trace thật |
| P13 | Execution ↔ Observability | NỐI (BE) / MOCK (audit stream FE) | events/journal thật; `KANS_AUDIT_EVENTS` scenario cứng |
| P14 | Data ↔ Memory | ĐỨT | journal/artifacts tốt; không conversation/KB/long-term memory (B3 có P0/P1 trên nhánh riêng, chưa integrated — xem MASTER §5) |
| P15 | Research → Content → Publishing | NỐI THẬT (chuỗi handoff) | đủ contract BE; đầu vào search stub, to-project ít surface; **D-01 REPORTED** (xem 11-§D, 13) |

Mâu thuẫn phán xử: C1 eye TikTok tin 03 (08 sai); C2 Threads publish — LivePage đấu dây / ThreadsPage path UNKNOWN, worker hiện read-only; C3 `agent/` 01+02 khớp (mồ côi); C4 WRITE-disabled = thiết kế không phải bug; C5 Library service CÓ / router KHÔNG; C6 `use_ai` chết vs LLM cho MT — hai luồng khác nhau, cùng đúng; C7 takeover khớp (chỉ stop/approve thật); C8 screenshot khớp theo domain; C9 multimodal khớp (chưa wire).
