# EXISTING BACKEND SLICES RECOVERY & INTEGRATION — Consolidated Report

- Ngày: 2026-11-28. Người xác minh: OpenCode (đọc source + git, không merge, không push, không sửa code).
- Nhánh làm việc hiện tại: `ui/port-prototype-v2` (commit `3a49971`). Candidate BE: `main` (không có conversations/llm).
- Kết luận nhanh: **Antigravity báo đúng** — Conversation API (G-CONV-01) tồn tại thật trên nhánh `slice05/p0-p1`, đã có tests, nhưng **chưa hề được merge vào `main`**. Không có "hệ thống Conversation thứ hai" — chỉ có 1 implementation này.

## 1. G-CONV-01 — XÁC MINH: EXISTING BUT NOT INTEGRATED ✅

- Nguồn duy nhất: nhánh `slice05/p0-p1`, các commit `10d0e84` (P0+P1 Conversation Foundation) + `765ee5c` (P1 FE wiring) + `ac59ea3` (GAP-fix provider persist).
- So sánh `main...slice05/p0-p1`: module mới `conversations/` (router/manager/store/provider), `llm/` (types/budget/fake/real), `agent/loop.py`, wiring `main.py`, 3 test files. **`main` không có bất kỳ file nào trong số này** (ls-tree trên main = rỗng; grep `conversation` trên main chỉ ra ChatGPT adapter + eye collectors, không phải Conversation API).
- Spec: `docs/foundation/slice05-architecture-proposal.md` (Revision 2, §4.1 Conversation API, §5 models, §22 SSE/cancel, §24 P0–P4, §27 handoff) — file hiện **untracked local** tại `C:\Miro\docs\foundation\` (chưa thuộc branch nào, `git ls-files` rỗng), nội dung đã đối chiếu khớp các trích dẫn.

### Contract thực tế (từ source slice05, không suy đoán)

| Method & path | Hành vi thật | Ghi chú |
|---|---|---|
| `POST /conversations` | `{title?, account_id?}` → `{id, ...}` | Manager giới hạn title/account 200 ký tự |
| `GET /conversations?limit=` | list, clamp 1..100 | — |
| `GET /conversations/{id}?limit=` | `{conversation, messages, turns}` | 404 CONVERSATION_NOT_FOUND |
| `POST /conversations/{id}/messages` | `{message, account_id?, task_ref?}` → `{message_id, turn_id, accepted:true}` + schedule Agent Loop | Validate: EMPTY_MESSAGE / MESSAGE_TOO_LONG (>8000). Loop chạy sync khi provider fake (tests), async qua `app.state.run_task` khi thật; không runner → client poll turn |
| `GET /conversations/{id}/turns/{turn_id}` | `{turn_id, status, budget, synthesis, task_ids, ...}` | Cross-conv → 404 TURN_NOT_FOUND |
| `GET /conversations/{id}/turns/{turn_id}/stream` | SSE replay từ `after_seq` (`id/seq + event + data`), reconnect/dedup phía client | Chỉ replay events đã persist, không push live |
| `POST /conversations/{id}/follow-up` | post_message + `ref_turn_id`, validate ref cùng conversation | 404 REF_TURN_NOT_FOUND khi ref lạ |
| `POST /conversations/{id}/turns/{turn_id}/stop` | set cancelled nếu chưa terminal; terminal → trả nguyên | Idempotent |
| `POST /conversations/{id}/stop-all` | cancel mọi turn non-terminal, **bắt buộc `{confirm:true}`** | Thiếu confirm → 400 CONFIRM_REQUIRED |
| `GET/PUT /settings/ai-provider`, `POST /settings/ai-provider/test`, `GET /settings/ai-provider/{presets,capabilities}` | config provider (presets: openai-compatible/custom), key Backend-only, test connection, probe tool-calling/streaming/usage | Key: env MIRO_AI_API_KEY > DPAPI Windows (ctypes stdlib) > fallback mã hóa mờ + `key_warning`. Lỗi IO persist → RAM vẫn ok + `persist_warning` (không "Connected giả") |

### Persistence & recovery (P0 thật, P2+ chưa có)

- `conversations.db` mới: conversations / messages (dedupe UNIQUE theo conv+turn+role+body) / turns (idle/assisting/clarifying/done/failed/cancelled) / turn_tasks / tool_intents (durable intent §21) / turn_events (seq replay SSE).
- `tasks.db` không sửa schema (đúng spec D4). Link conv↔task qua `turn_tasks` + `messages.task_id` + `tool_intents` (reconcile bằng request_id, không replay unknown side-effect).
- P0: **không tạo task cho mọi message, không gọi TaskService trong Manager** (giữ đúng §27). Liên kết task thật (link_task/dispatcher) thuộc P2, **chưa implementation** trên nhánh này → `turn_tasks` hiện chỉ qua `task_ref` string.

### Streaming / Agent Loop / LLM (P1 ở mức conversational)

- `AgentLoop` (loop.py): Observe→Decide→Execute→Verify; zero-tool-call bắt buộc; respond/finish/clarify persist + done/clarifying; **tool_call ở P1 chỉ clarify trung thực vì chưa có dispatcher P2**. Budget 12 steps/15 calls/300s + daily caps; không fallback Fake khi LLM thật lỗi (raise trung thực).
- `RealAdapter`: OpenAI-compatible `/chat/completions` qua stdlib urllib (không thêm dependency), system prompt Miro, temperature 0.7/max_tokens 1024; không streaming trong chat call (streaming ra client qua SSE replay events).
- Tests: `test_slice05_p0.py` (CRUD/isolation/dedup/persistence), `test_slice05_p1.py`, `test_slice05_provider_persist.py` — đều chạy trên TestClient với DB tạm, không cần key (Fake provider chỉ cho tests).

### Đánh giá G-CONV-01 từng điểm Antigravity nêu

| Yêu cầu | Thực trạng slice05 | Verdict |
|---|---|---|
| Create/list/get conversations | Có, tests pass | READY TO INTEGRATE |
| Persist messages + user/assistant turns | Có (schema + dedupe + turn lifecycle) | READY TO INTEGRATE |
| Conversation→task relationship | Chỉ `task_ref` string + bảng `turn_tasks` trống ở P0/P1; link thật cần P2 | REQUIRES ADAPTATION (cần P2 dispatcher) |
| Task events + actual results | Task nền vẫn qua `/tasks/{id}/events` hiện có (spec §9 giữ nguyên) | READY (tái dùng tasks hiện có) |
| Reload/restart recovery | Schema + durable intent có; kill-restart e2e chưa thấy test trên nhánh | NEEDS TEST (recovery foundation ready, chưa chứng minh e2e) |
| Streaming | SSE replay persisted events, chưa live-push | PARTIAL (đủ cho poll/replay, thiếu push thật) |
| Error semantics | Codes rõ: CONVERSATION_NOT_FOUND/TURN_NOT_FOUND/REF_TURN_NOT_FOUND/EMPTY_MESSAGE/MESSAGE_TOO_LONG/PROVIDER_NOT_CONFIGURED/CONFIRM_REQUIRED | READY |
| Cancellation | stop turn idempotent + stop-all confirm | READY (P0/P1 scope) |
| Resource references (video/project) | Không có — messages chỉ text + task_ref | MISSING (cần mở rộng P2+) |
| Project context | Chỉ `account_id` string, không project binding | MISSING (cần thiết kế) |

## 2. Capability recovery inventory (so với candidate `main`)

| Capability | Branch/Commit | Trạng thái | Ghi chú tích hợp |
|---|---|---|---|
| Conversation API + persistence (P0) | slice05/p0-p1 `10d0e84` | EXISTING BUT NOT INTEGRATED | Cherry-pick `conversations/` + wiring main.py + 3 tests. Không đụng tasks.db |
| Agent Loop conversational (P1) | slice05/p0-p1 `10d0e84` | EXISTING BUT NOT INTEGRATED | Kèm loop.py + llm/ (fake+real+budget+types). P1 tool_call = clarify, an toàn |
| AI Provider config + persist (DPAPI/env) | slice05/p0-p1 `ac59ea3` | EXISTING BUT NOT INTEGRATED | 20 tests; secret handling đã đúng (redacted, warning rõ). Cần review Windows-only path trên Linux |
| FE Chat wiring F1-F6 + DB isolation | slice05/p0-p1 `765ee5c` | EXISTING BUT NOT INTEGRATED (FE slice) | FE hiện tại ở ui/port-prototype-v2 khác xa; chỉ tham khảo, không merge FE |
| Slice 04 runtime/UI repair | slice05/p0-p1 (1bfdb31...ec94b0e...) | SUPERSEDED | main đã qua Slice 04 khác (verify-foundation); không mang sang |
| Tasks/run-message/rules engine | main + slice05 chung gốc | ALREADY INTEGRATED | Loop P1 không sửa run-message (giữ D5). Không động vào |
| Bridge/feed-eye (TikTok) | exp/feed-eye-bridge `2f5c27b` | PARTIAL, OUT OF SCOPE | Không liên quan Conversation; không merge kèm |
| BE closeout (Library/persist/migration guard/scheduler) | be-closeout (BE-A/B/C/D) | ALREADY INTEGRATED (vào main qua Wave batches) | MC-01→MC-20 giữ nguyên; tích hợp Conversation không được chạm các guard này |
| P2+ (dispatcher, tool registry động, task link thật, live-push SSE, project context) | — | SPECIFICATION ONLY (spec §18–§21, chưa code) | Không bịa là đã có. Cần implementation mới khi tới P2 |

## 3. Integration safety — phương án tích hợp chọn lọc (không mass-merge)

1. **Cách ly**: tạo nhánh/worktree mới từ `main` (VD `integrate/conversation-p0p1`), cherry-pick CHỈ: `conversations/` (4 files) + `llm/` (5 files) + `agent/loop.py` + wiring block trong `main.py` (conv store/manager/provider + include 2 routers + `_var_dir()` isolation) + 3 test files slice05. Không mang FE slice05, không mang Slice 04 repair commits, không mang exp/*.
2. **Xung đột đã biết**: `main.py` main đã khác xa (92 routes, lifespan sweep, bridge wiring) — wiring slice05 phải port thủ công, không apply patch mù. `agent/` main có registry/planner/router/executor cũ — `loop.py` mới không đụng, nhưng import `..conversations.store` phải giữ đúng. `TURN` status set mới (assisting/clarifying...) không trùng tasks status — không xung đột.
3. **MC-01→MC-20 + corrections bảo toàn**: không sửa tasks.db schema, không sửa run-message, không sửa Library/migration guard/scheduler/acquisition (BE-A/B/C/D), không đổi error envelope `{ok:false,error:{code,message}}`, không mở WRITE/prod-post/VLM/provider thật/egress. Key LLM chỉ Backend; tests dùng Fake; smoke real-provider cần approval riêng (spec §24 P1-cuối).
4. **Cấm**: mass-merge slice05/p0-p1 vào main (kéo theo Slice 04 cũ + FE slice), production merge/push, live WRITE, VLM trong loop, paid provider không approval, migration production, egress ngoài.
5. **Acceptance trước khi coi là integrated**: 3 test files slice05 pass trên nhánh cách ly + regression tasks suite hiện có pass + `GET /conversations` 200 rỗng + post_message→turn assisting→stop→cancelled + restart giữ history (kill-restart test mới) + `PUT /settings/ai-provider` không lộ key + SSE replay đúng seq.

## 4. Antigravity handoff — consolidated availability

| Operation | Verdict | Bằng chứng |
|---|---|---|
| `POST /conversations`, `GET /conversations`, `GET /conversations/{id}` | READY TO INTEGRATE | router.py + manager.py + store.py + test_slice05_p0 (CRUD/isolation/dedup/persistence) |
| `POST .../messages` → turn assisting + accepted | READY TO INTEGRATE | manager.post_message + loop schedule + test post_message_creates_turn |
| `GET .../turns/{turn_id}` + stop/stop-all/follow-up | READY TO INTEGRATE | manager + TERMINAL_TURNS + CONFIRM_REQUIRED; tests |
| SSE `.../stream?after_seq=` replay | READY (replay-only) | router stream_turn + turn_events; chưa live-push → Antigravity dùng poll turn status kèm SSE replay, không chờ push |
| Settings AI Provider CRUD/test/probe | READY TO INTEGRATE | provider.py + persist DPAPI/env + 20 tests persist |
| Zero-tool-call chat (P1, fake/tests) | READY TO INTEGRATE | AgentLoop + FakeAdapter; không task rác |
| Real LLM chat (P1-cuối) | BLOCKED (cần approval + key + chi phí) | RealAdapter có thật; smoke chỉ khi user duyệt (spec §24) |
| Conversation→task link thật | REQUIRES ADAPTATION (P2) | Chỉ task_ref string; cần dispatcher + tool registry |
| Task events/results trong conversation view | READY (qua tasks API hiện có) | Antigravity gọi `GET /tasks/{id}` + `/events` song song, nối bằng task_ids/task_ref — không chờ P2 |
| Resource refs / project context | MISSING | Chưa spec chi tiết; thiết kế riêng |
| E2E kill-restart recovery | NEEDS TEST | Foundation có, chưa chứng minh — viết test mới khi tích hợp |

**Thông điệp cho Antigravity**: các operation READY có thể kết nối ngay sau khi BE tích hợp P0/P1 lên candidate (FE poll turn + SSE replay, nối task qua tasks API hiện có). Không chờ P2/full capability. Real-LLM smoke và P2 dispatcher là phase riêng cần approval.
