# 02 — MIRO Capability Catalog (hợp nhất, dedup)

- Baseline: `ui/port-prototype-v2` @ `85bc426780c66887c518fdb241b19b0545dd73a4`.
- **Rule dedup:** mỗi capability đếm 1 lần tại canonical owner (13-§3): task lifecycle→06, browser/eye/lease/bridge→03, `agent/`→02, research→08, media-intel→09, day-plan→06, publish→07+11, approval→11, desktop→04, connections→07, studio→09, workflow-mock→05 (không đếm thành capability chạy), FE per-route→12. UI label không có code không đếm.
- **Tổng capability duy nhất: 133** (chạy thật 78, gate-blocked 14, stub/trung thực 4, mock-FE 12, absent 10 — absent liệt kê để đóng phạm vi, không tính vào "có").

## A. Core runtime & task engine (12) — owner 01/06

| ID | Name | Status |
|---|---|---|
| CORE-01 | App lifecycle + state bootstrap | chạy thật |
| CORE-02 | Submit idempotent + dedupe + events | chạy thật |
| CORE-03 | Write-ahead steps pipeline + retry TRANSIENT | chạy thật |
| CORE-04 | VN dispatcher → browser jobs | chạy thật |
| CORE-05 | Stop 2 pha + restart/recover/resume | chạy thật |
| CORE-06 | Permission revision-gated (RAM-only) | chạy thật (mất khi restart) |
| CORE-07 | Connections registry + verify kép | chạy thật |
| CORE-08 | Day-plan scheduler (caller-driven) | chạy thật (Threads-only) |
| CORE-09 | `agent/` package (registry/planner/router/executor) | mồ côi (NOT INTEGRATED) |
| CORE-10 | Research orchestration + provider injection | chạy thật (search stub) |
| CORE-11 | Health/liveness probes + error envelope | chạy thật |
| CORE-12 | Notepad pilot epoch-gated (wiring) | chạy thật |

## B. Browser automation (18) — owner 03

B-01 CDP session reuse-only; B-02 profile verify P20; B-03 tab acquire reuse-only (cấm new tab); B-04 single-owner lease; B-05 READ via eye → rea-eye; B-06 Bridge read/navigate (TikTok allowlist); B-07 navigate có gate; B-08 composer fill + 1-click submit + ack; B-09 upload `set_input_files` + guard; B-10 TikTok engage eye-verify; B-11 Shopee fill; B-12 ChatGPT/Flow send/generate; B-13 YouTube upload via API; B-14 WRITE gate (mặc định disabled); B-15 account-bound verify kép; B-16 UNKNOWN-giữ-không-replay + reconcile; B-17 autonomous O→D→A→V + BUG-11 guard; B-18 CLI `read_url_once`.
Absent (không đếm vào "có"): screenshot browser, download browser, generic form-fill, structured scrape/crawl, login automation, new/close tab, `/browser` API, human-takeover backend, `BrowserUseAdapter.automate` qua Gateway (độc lập, chưa wire).

## C. Desktop (11) — owner 04

D-01 resolve window/doc exactly-1; D-02 read + read-back verify; D-03 gated write/append + receipt; D-04 epoch gate + transfer; D-05 window cross-job lock; D-06 D2 select-tab re-verify; D-07 eye window/doc read-only; D-08 watcher once-only + deadline; D-09 pilot + `POST /desktop/*`; D-10 CLI allowlist + scrubbed env + ACL; D-11 snapshot/find/get wrappers. Allowlisted-chưa-caller (~23 lệnh: type/press/launch/screenshot/…) + UI `/desktop` mock + chip `window_lease.py` sai → xem G-catalog ở 11.

## D. AI tools (10) — owner 02 (chi tiết ở 05)

AI-01 keyword router VI; AI-02 tool registry 6 ToolSpec; AI-03 template planner; AI-04 executor approval-gated (mock); AI-05 production dispatcher (thật, không LLM); AI-06 autonomous search O→D→A→V; AI-07 video research không-tab; AI-08 LLM/Vision wrappers (không caller); AI-09 AgentReach search/read thật (không qua agent); AI-10 multimodal 1-lượt (chưa wire production).

## E. Research (11) — owner 08

R-01 web search stub (`[]` trung thực); R-02 URL read; R-03 channel analysis; R-04 video + frames gate; R-05 compare code-computed; R-06 ephemeral pipeline; R-07 multimodal E2E (BE có, FE chưa gọi); R-08 structured shots/verdict/sha; R-09 batch + quota; R-10 evidence/provenance 2-track; R-11 to-project handoff (202).

## F. Studio & media (14) — owner 09

M-01 project model + 34 routers; M-02 canvas/fx/tracking (ffmpeg); M-03 video pipeline 8 steps; M-04 audio filter/mix/beat; M-05 stems (Demucs/UVR, cần lib); M-06 STT (faster-whisper/VAD; sherpa BLOCKED); M-07 MT (LLM API + NLLB, cần key/model); M-08 dubbing/TTS (engine ngoài + tone fallback); M-09 subtitles/captions/OCR; M-10 media pipelines C1–C6; M-11 generation planning (intent+spec, render DENIED); M-12 asset library dedupe + trace; M-13 threads publisher port + media gate; M-14 day-plan + reconcile (dùng chung 06).

## G. Platforms/integrations (16) — owner 07

P-01 Threads; P-02 Facebook; P-03 TikTok (+draft staging, engage+caps); P-04 Instagram; P-05 YouTube full CRUD API; P-06 Shopee (BLOCKED); P-07 freelance recon (UNSUPPORTED post); P-08 ChatGPT; P-09 Flow; P-10 AgentReach; P-11 Reader REA/Local + audit; P-12 LLM/Vision providers; P-13 Captcha confirmed-only; P-14 live-chrome/browser-use; P-15 connections service; P-16 platform store (clone/rollback/cap-patch). Webhook/MCP-server/plugin/OAuth-server: KHÔNG TỒN TẠI.

## H. Data & memory (11) — owner 10

T-01 task journal + events; T-02 render/publication idempotent stores; T-03 library SQLite + dedupe; T-04 asset↔render↔post trace; T-05 tag/collection/relink/safety; T-06 auto-tag `mi:*`; T-07 project.json + revision; T-08 idempotency + slot + contamination lock; T-09 media workspaces + quota + sweep; T-10 correction memory jsonl; T-11 research stateless + handoff. Absent: conversation store, long-term memory/KB/embeddings, library FTS/export, doc-intel tổng quát.

## I. Security & governance (12) — owner 11

G-01 actor verify (READ+WRITE); G-02 scope+revision gate; G-03 fingerprint-bound approval (Threads); G-04 revoke; G-05 generation cost-gate DENY; G-06 stop 2 pha + watchdog; G-07 resume/restart an toàn; G-08 evidence TTL + tab/instance bind; G-09 receipt verify + reconcile; G-10 guard trùng + claim O_EXCL; G-11 lease fence/token; G-12 desktop epoch; G-13 secret-reject + journal redaction; G-14 credential separation + redacted status; G-15 audit logs (task events + JSONL). (15 hàng gộp thành 12 ID nhóm; chi tiết ở 10.)

## J. Frontend user-facing (15 entries, hybrid) — owner 12 (chi tiết ở 03)

F-01 shell/nav; F-02 workspace chat + BE task; F-03 task center; F-04 live monitor; F-05 approvals; F-06 publishing dry-run; F-07 workflow builder (mock); F-08 schedules day-plan; F-09 browser/desktop observe (mock); F-10 research ops; F-11 media probe (nghiêng-mock); F-12 studio probe (nghiêng-mock); F-13 library (mock + trace thật); F-14 knowledge/skills/activity (mock); F-15 integrations/platforms/runtime/settings (BE thật).

## K. Library M1 cross-baseline (15, append sau dedup — chỉ B1/B2, absent B0)

B1-LIB-01 `GET /assets` (B1 `:53`) · B1-LIB-02 `GET /assets/{id}` (`:64`) · B1-LIB-03 `GET /assets/{id}/trace` (`:74`) · B1-LIB-04 `GET /collections` (`:85`) · B1-LIB-05 `GET /collections/{id}` (`:95`) · B1-LIB-06 `GET /trace/render/{id}` (`:105`) · B1-LIB-07 `GET /trace/post/{id}` (`:110`). B2-LIB-08 `POST /import` (`:122`) · B2-LIB-09 `POST tag` (`:136`) · B2-LIB-10 `POST untag` (`:145`) · B2-LIB-11 `POST archive` (`:155`) · B2-LIB-12 `DELETE /assets/{id}` (`:172`) · B2-LIB-13 `POST /collections` (`:206`) · B2-LIB-14 `POST /collections/{id}/assets` (`:228`) · B2-LIB-15 `GET /assets/{id}/safety` (`:163`, chỉ B2).

## L. Conversation P0/P1 + LLM (18, append sau dedup — chỉ B3, CHƯA integrated canonical)

B3-CONV-01 `POST /conversations` · B3-CONV-02 `GET /conversations` · B3-CONV-03 `GET /conversations/{id}` (history) · B3-CONV-04 `POST /{id}/messages` · B3-CONV-05 SSE stream turn · B3-CONV-06 `GET turn` · B3-CONV-07 `POST follow-up` · B3-CONV-08 `POST stop turn` · B3-CONV-09 `POST stop-all` (`router.py:29-167`). B3-SET-01 `GET /settings/ai-provider` · B3-SET-02 `GET presets` · B3-SET-03 `PUT /settings/ai-provider` · B3-SET-04 `POST test` · B3-SET-05 `GET capabilities` (`:178-213`). B3-LLM-01 provider abstraction (`llm/types.py:58`) · B3-LLM-02 FakeProvider (`fake.py:10`) · B3-LLM-03 RealAdapter (`real.py:25`) · B3-LLM-04 BudgetTracker (`budget.py:29`).

**Tổng sau reconciliation: 133 (giữ nguyên, không renumber) + 33 (15 Library + 18 Conversation/LLM) = 166 IDs.** 13 tổ hợp tương lai FC-01…13 là designed/researched, không đếm vào "có".
