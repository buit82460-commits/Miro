# Subagent 11 — Security, Governance, Observability & Human Control

- Branch: `ui/port-prototype-v2`, HEAD: `85bc42678066887c518fdb241b19b0545dd73a4`
- Phạm vi đọc: `apps/backend/src/miro/permissions/`, `browser/gateway.py`, `browser/lease_store.py`, `publishing/publisher.py`, `tasks/{service,models,router}.py`, `threads/flow.py`, `eye/__init__.py`, `desktop/gate.py`, `media_intel/__init__.py`, `main.py`, `docs/security/*`, `apps/web/src/app/{approvals,activity,system,tasks}/`, `features/{approvals,tasks}/`, `routers/threads.py`
- Nguyên tắc: UI Approval hiển thị ≠ enforcement; mọi tuyên bố dưới đây trỏ về gate runtime.

## 1. Authentication (xác thực actor/account)

- **Eye actor verify là bắt buộc trước mọi WRITE qua Gateway.** `check_write_gate` (gateway.py:164-194): nếu không có `_verify_actor` → `WRITE_DENIED: no actor verifier`; nếu verify trả về `""` → `WRITE_DENIED: actor không xác minh được, không WRITE mù`. Không có nhánh `system`, không env bypass, không `actor=""` để bỏ qua so sánh.
- **READ cũng verify actor** (`read_via_eye`, gateway.py:212-229): `ACCOUNT_MISMATCH` → `WorkerStopped` (dừng, không tiếp tục); expected_account yêu cầu nhưng verify rỗng → `EVIDENCE_UNVERIFIED`.
- **Evaluator 3 tín hiệu** (`eye/__init__.py:249-273` `evaluate_actor_signals`): đủ `profile_href` hợp lệ + không có login-button + có upload-link mới `ACTOR_CLAIMED`; thiếu 1 → `ACTOR_UNVERIFIED` + liệt kê `missing`. CLAIMED ≠ VERIFIED (Gateway gán VERIFIED sau kênh độc lập).
- **Publisher contract** (publisher.py:350-386 `verify_actor_contract`): `browser.verify_actor(owner) is True` mới pass; nếu không có callable thì phải có `declared_actor` khớp; cả hai đều thiếu → từ chối `before_submit`, trừ khi `MIRO_ALLOW_UNVERIFIED_ACTOR=1` (chỉ test/fake, production fail-closed).
- Source Evidence: `apps/backend/src/miro/browser/gateway.py:164-194`, `apps/backend/src/miro/eye/__init__.py:249-308`, `apps/backend/src/miro/publishing/publisher.py:350-386`.

## 2. Authorization / Policy enforcement (scope, revision, fingerprint)

- **PermissionStore revision-gated** (permissions/store.py:47-58 `check`): sai scope → `SCOPE_DENIED`; sai revision → `STALE_REVISION`; revoked/missing → `APPROVAL_REQUIRED`.
- **TaskService `_step` gate ở biên `apply`** (tasks/service.py:194-203): chưa approve scope `edit` đúng revision → dừng, ghi `NEEDS_ATTENTION`, không mutation nào xảy ra.
- **Gateway `check_write_gate` binding 4 chiều** (gateway.py:98-152): `auth` phải khớp trusted task context từng field (`task_id/scope/revision/fingerprint`); approval phải khớp `auth` từng field (`APPROVAL_TASK_MISMATCH/SCOPE_DENIED/STALE_REVISION/FINGERPRINT_CONFLICT`). `auth` đến từ task/intent state do caller tin cậy, KHÔNG lấy từ approval.
- **Threads flow fingerprint** (threads/flow.py:45-117): `intent_fingerprint` = sha256 canonical 6 field (text/owner/tag/shortcode/media_*); `approve_intent` gắn fingerprint+revision; `check_approval` tại biên publish: thiếu → `APPROVAL_REQUIRED`, sai scope/revision/fingerprint → deny. `require_approval=True` ép tại `Publisher._pre_post_checks` (publisher.py:553-566) sau guard_duplicate + verify actor, trước post_once.
- Source Evidence: `permissions/store.py:31-58`, `tasks/service.py:194-203`, `browser/gateway.py:57-195`, `threads/flow.py:45-117`.

## 3. Identity & Actor context (verify_actor, expectedAccountId)

- Mọi WRITE qua Gateway là **account-bound mặc định** (gateway.py:74-76, 166-168): thiếu verifier, actor rỗng, actor ≠ expected → DENY tuyệt đối.
- `verify_actor(page, record, lease)` chạy 2 lần: trước write (gateway.py:169-186) và so sánh `actor_now` vs `evidence.actor` (đổi giữa chừng → `EVIDENCE_ACTOR_CHANGED`); `expectedAccountId` ≠ actor → `WORKER_STOPPED: ACCOUNT_MISMATCH` + invalidate lease.
- Bridge production: `read_actor_via_bridge` (gateway.py:324-370) → `bridge_transport.read_via_bridge` + `eye.evaluate_actor_signals` → Evidence `rea-eye`, tối đa `ACTOR_CLAIMED`.
- Source Evidence: `browser/gateway.py:164-195, 324-370`, `browser/session_manager.py` (reuse_or_open_tab, qua `read_via_eye`).

## 4. Approval / Human-in-the-loop (duyệt, thu hồi, hết hạn)

- **BE endpoints**: `POST /tasks/{id}/approve` (scope/revision) và `POST /tasks/{id}/revoke` (tasks/router.py:312-332). Approve lưu RAM-only trong `PermissionStore._approvals` — restart BE mất, phải duyệt lại (UI ghi rõ, ApprovalCenterPage.tsx:198).
- **Threads approval** (threads/flow.py:78-88): gắn fingerprint + revision + approved_by/at; `Publisher(require_approval=True)` (main.py:202-203).
- **Media generation cost gate**: `GENERATION_REQUIRES_APPROVAL=True`, `require_generation_approval` DENY mặc định khi thiếu `approved is True` (media_intel/__init__.py:57-58, 1087-1096); `generation_gate_status` trả DENIED.
- **UI**: `ApprovalCenterPage` (features/approvals/ApprovalCenterPage.tsx): BE-first — duyệt/thu hồi qua `useBeApprove/useBeRevoke`; scenario approve chỉ là nhãn demo, BE mới cấp quyền thật (dòng 26-31, 188-238). Readiness check 4 điều kiện (actorVerified/tabFresh/noDuplicateJournal/gatewayOnline) hiển thị trước khi duyệt.
- Source Evidence: `tasks/router.py:312-332`, `threads/flow.py:78-117`, `media_intel/__init__.py:1087-1096`, `features/approvals/ApprovalCenterPage.tsx:26-31,188-238`.

## 5. Takeover / Human override (stop 2 pha, resume, restart)

- **Stop 2 pha phân biệt rõ** (tasks/service.py:1000-1050): `request_stop` → `STOP_REQUESTED` (idempotent); `acknowledge_worker_stopped` → `STOPPED` (chỉ khi có pending stop, ngược lại 409 `STOP_NOT_REQUESTED`); `wait_stop` watchdog grace (default 10s): worker không thoát → ép `STOPPED` (force). Đã `STOPPED/COMPLETED/AWAITING_REVIEW` → `TASK_NOT_STOPPABLE`.
- **Restart an toàn** (tasks/service.py:1052-…): job sạch (có snapshot, owner chết, còn budget) → về QUEUED + retry; pending_mutation UNKNOWN / chủ còn sống / hết budget → NEEDS_ATTENTION.
- **Run loop tôn trọng stop**: `run()` kiểm tra `STOP_REQUESTED` trước mỗi item/step (tasks/service.py:240-246); các `run_browser_*` kiểm tra stop trước và qua `is_cancelled` callback (vd 480-481, 575-577).
- **UI**: `BeTaskOpsPanel` (features/tasks/BeTaskOpsPanel.tsx:171-196) có nút Stop P1 → Chờ dừng P2 (watchdog 10s) → Resume/Restart; mọi mutation qua BE, không setState giả.
- Source Evidence: `tasks/service.py:230-274, 1000-1050`, `tasks/router.py:120-159`, `features/tasks/BeTaskOpsPanel.tsx:171-196`.

## 6. Audit logs (ghi nhận quyết định, sự kiện)

- **Task events append-only**: `_emit` (tasks/service.py:109-124) ghi sequence đơn điệu vào `TaskStore.events` (SQLite, UNIQUE chống đua instance); các mốc `task_created/started/step_completed/step_retry/task_blocked/browser_*_started/completed/failed/stop_requested/worker_stopped`.
- **Threads AuditLog** (threads/flow.py:184-218): JSONL append, batch 20, queue đầy → đếm `dropped` chứ không chặn post; flush tại shutdown (main.py:58-64).
- **Journal/publication là source of truth** (publisher.py:568-626): trạng thái `submit/verified/failed-before-post/unknown`; `reconcile` read-only chỉ promote khi receipt verified (628-670); `run_batch` two-phase submit→group-reconcile (672-882).
- **UI**: `GET /tasks/{id}/events` có phân trang `?limit&after` (router.py:102-117); trang `/activity` tách 3 luồng Activity/Execution History/Security Audit (activity/page.tsx).
- Source Evidence: `tasks/service.py:109-124`, `threads/flow.py:184-218`, `publishing/publisher.py:417-670`, `tasks/router.py:102-117`.

## 7. Evidence & Receipt verification (chống đăng trùng/đăng nhầm)

- **Evidence hợp lệ duy nhất**: `check_evidence` (gateway.py:19-54): `provenance == "rea-eye"` + url http + `observed_at` tươi ≤300s + đúng `tab_id`/`instance_id`. Snapshot ngoài Gateway → `EVIDENCE_INVALID`; media-analysis → từ chối làm Evidence ghi.
- **Receipt verified** (publisher.py:497-536 `verify_receipt`): owner khớp + url non-empty + (post_id trong known_ids hoặc post_id trong url KÈM tag exact, hoặc tag exact owner+record). Không substring, không text fallback.
- **Group reconcile** (publisher.py:802-881): Phase B đọc read-only 1 lần, map post_id/tag→URL rồi mới merge publication + journal verified + timeline (`post_clicked/ack_seen/profile_match_seen`, `ack_to_match_s`).
- **Guard trùng**: `guard_duplicate` (skipped `ALREADY_IN_PUBLICATION` / `UNRECONCILED_ATTEMPT`) + `claim_attempt` O_CREAT|O_EXCL chống TOCTOU (publisher.py:421-456).
- Source Evidence: `browser/gateway.py:19-54`, `publishing/publisher.py:421-536, 672-882`.

## 8. Monitoring / Observability (user quan sát AI đang làm gì)

- **Task status machine**: `QUEUED/RUNNING/STOP_REQUESTED/STOPPED/COMPLETED/AWAITING_REVIEW/NEEDS_ATTENTION` (tasks/models.py:22-37); terminal vs active sets rõ ràng.
- **Endpoints quan sát**: `GET /tasks`, `/tasks/recent`, `/tasks/{id}`, `/tasks/{id}/events`, `/tasks/runtime/status` (bridge tabs read-only, credential redacted — router.py:62-91).
- **Web**: `/tasks` + `/tasks/[taskId]` (detail/events), `/activity` (BE tasks live + 3-stream timeline + Evidence Inspector), `/approvals` (pending/approved/rejected/revoked + readiness 4 điều kiện + fingerprint).
- **Media evidence phân cấp thật** (`_native_evidence_detail`, media_intel:372-411): `multimodal/visual/audio/frames/metadata_only/partial` từ breakdown engine gốc, không hard-code.
- Source Evidence: `tasks/models.py:22-37`, `tasks/router.py:39-117`, `app/activity/page.tsx`, `media_intel/__init__.py:372-411`.

## 9. Restrictions (allowlist, bypass-deny, scope cấm)

- **REA-MẮT**: mọi thao tác trình duyệt BẮT BUỘC qua Gateway (`read_via_eye`/`write_via_adapter`); gọi trực tiếp snapshot/click/evaluate → `deny_direct_browser` → `BYPASS_DENIED` (gateway.py:316-321); test `test_no_direct_browser.py` fail CI.
- **REA-MEDIA**: mọi phân tích media qua `miro/media_intel`; gọi `cv2/rea_video/sherpa_onnx` trực tiếp → `MEDIA_BYPASS`, `deny_direct_media` từ chối runtime (media_intel:49-58, 1057-1067); test `test_no_direct_media.py` fail CI.
- **Trust boundary media ≠ eye** (docs/security/eye-gate.md:27-37): `media-analysis` chỉ để hiểu nội dung, KHÔNG phải Evidence ghi, không thay verify actor/tab.
- **Scope cấm ghi rõ** (publisher.py:29-36): media attach bytes out-of-scope khi không gate được file thật (→ `MEDIA_UNVERIFIED`, FAILED_BEFORE_POST); không có Chrome thật → `CDP_UNAVAILABLE`, không tự mở browser thay thế.
- Source Evidence: `browser/gateway.py:316-321`, `media_intel/__init__.py:49-58, 1057-1085`, `docs/security/eye-gate.md`, `publishing/publisher.py:29-36`.

## 10. Safety / Recovery (fail-closed, retry có ngân sách, quarantine)

- **Fail-closed tuyệt đối ở gate**: bất kỳ điểm nào rớt → raise, không bấm (gateway.py:78). `write_via_adapter` (274-313): validate lease TRƯỚC gate và SAU adapter — lease mất giữa lúc bấm → receipt vô hiệu → `UNCONFIRMED_NO_REPLAY`, giữ UNKNOWN, không replay.
- **Retry có ngân sách** (tasks/service.py:30-39, 205-224): chỉ mã TRANSIENT + step read-only/idempotent (`import/track/assemble`), tối đa 3 lần backoff; mutation (`apply/render`) → BLOCKED, không replay UNKNOWN.
- **Worker ownership** (tasks/service.py:42-67): `workerOwner {pid, created_at}`; restart khi chủ cũ còn sống → BLOCKED/`OWNERSHIP_UNKNOWN`; fail-closed khi không xác minh được liveness.
- **Desktop epoch gate** (desktop/gate.py:87-98): worker chỉ ra lệnh khi epoch == epoch hiện tại; transfer bump epoch → lệnh cũ bị deny `STALE_EPOCH`.
- **Workspace quota + sweep** (media_intel:261-290, 332-369): vượt `MI_WORK_MAX_DIRS/BYTES` → `QUOTA_EXPIRED` từ chối job mới; startup sweep xóa workspace job chết/timeout.
- Source Evidence: `browser/gateway.py:274-313`, `tasks/service.py:30-67, 205-224`, `desktop/gate.py:56-98`, `media_intel/__init__.py:261-369`.

## 11. Data protection (secret, PII, journal redaction)

- **Secret gate** (threads/flow.py:30-32, 65-76): regex `api_key/secret/token/passwd/password/cookie/ds_user_id/sessionid` → `SECRET_REJECTED`, từ chối trước mọi side-effect, không ghi journal.
- **Journal/receipt/audit chỉ giữ `text_sha256`**, không bao giờ giữ raw text (threads/flow.py:65-76; publisher.py:582-584 dùng sha256).
- **Credential separation** (gateway.py:618-631; tasks/service.py:458-476): backend tạo request bằng `backend_key`, extension thực thi bằng `session/token`; `task_id`/lease owner chỉ để truy vết, KHÔNG thay HTTP auth. `runtime_status` redacted, không lộ key (router.py:62-91); bridge wiring đọc từ trusted file theo Profile 20, thiếu key → INCOMPLETE fail-closed (main.py:112-137).
- Source Evidence: `threads/flow.py:30-76`, `publishing/publisher.py:582-584`, `tasks/router.py:62-91`, `main.py:112-137`.

## 12. Session / Lease / Concurrency (1 tài nguyên – 1 chủ)

- **LeaseStore single-owner** (browser/lease_store.py:93-156): `BEGIN IMMEDIATE` + PRIMARY KEY; mỗi acquire tăng fence; token_hash xác thực chủ; hết TTL → chủ mới được acquire; `validate/renew/release` kiểm tra fence+token; sai → `LeaseLost`. Hai agent tranh 1 tab → agent 2 `TAB_LEASE_BUSY`.
- **Upload/dirty guard**: eye `upload_state` read-only (eye/__init__.py:412-453); runtime guard cấm navigate/submit khi `activeUpload/dirtyForm` → `TAB_PROTECTED_NO_NAVIGATE`.
- **Miro UI tab không bao giờ là execution tab**: autonomous search loại tab localhost/127.0.0.1, chỉ còn tab Miro UI → `NO_MANAGED_TAB` fail-closed, không cướp tab user (tasks/service.py:822-845).
- Source Evidence: `browser/lease_store.py:93-156`, `eye/__init__.py:412-453`, `tasks/service.py:822-845`.

## 13. Human-control surfaces (điểm user can thiệp trực tiếp)

| Surface | Hành động | Enforcement thật |
|---|---|---|
| `BeTaskOpsPanel` (mọi trang tasks/approvals) | Submit task, Stop P1, Chờ dừng P2 (watchdog 10s), Resume, Restart, Duyệt scope=edit, Thu hồi | POST BE thật (`/tasks`, `/stop`, `/wait-stop`, `/resume`, `/restart`, `/approve`, `/revoke`); không flip local |
| `ApprovalCenterPage` (`/approvals`) | Duyệt intent (BE), Từ chối (scenario), Thu hồi approval (BE), Mở Publication liên kết | `useBeApprove/useBeRevoke`; sai scope/revision → BE 409 fail-closed; RAM-only note |
| `/tasks/[taskId]` | Xem detail + events BE, stop/resume/restart | `useBeTask/useBeEvents` polling |
| `/activity` | Lọc 3 luồng, tìm kiếm event, mở Evidence Inspector, xem BE tasks live | Read-only BE + scenario; BE unreachable → Standby, không sinh event giả |
| Bridge/Profile 20 | Extension Chrome là nơi duy nhất chạm tab thật | `navigate_via_bridge` allowlist TikTok + verify observation khớp target |

- Source Evidence: `features/tasks/BeTaskOpsPanel.tsx`, `features/approvals/ApprovalCenterPage.tsx`, `app/activity/page.tsx`, `browser/gateway.py:618-657`.

## 14. Những gì KHÔNG có (gap trung thực)

1. **Không có login/user account trên BE**: không endpoint auth, không session cookie, không RBAC theo user — mọi "actor" là platform account (`@username`) được verify qua DOM, không phải identity người dùng. `approved_by` mặc định `"user"` là chuỗi tự khai (permissions/store.py:28; threads/flow.py:81).
2. **Approval BE lưu RAM-only** (`PermissionStore._approvals` dict): restart BE mất hết, phải duyệt lại; Threads fingerprint approval cũng nằm trong request body, không persist.
3. **Không có phân quyền theo vai trò / multi-user**: không owner của task, ai gọi API cũng stop/approve/revoke được.
4. **Audit BE chưa có chữ ký / tamper-evidence**: JSONL + SQLite events, không hash-chain; `AuditLog.dropped` đếm nhưng có thể mất quyết định khi queue đầy.
5. **Activity page audit events là scenario cứng** (`KANS_AUDIT_EVENTS` trong activity/page.tsx:36-91), không phải stream từ BE — chỉ BE task list là live.
6. **Harness allowlist nằm ngoài repo** (docs/security/SECURITY_INTEGRATION_REPORT.md:6-31): repo chỉ khóa đường code + test CI; shell/subagent vẫn có thể chạm Chrome nếu harness phiên đó còn cấp tool.

## 15. Kết luận cho người vận hành

- Muốn chặn AI: dùng **Stop P1 → Chờ dừng P2** trong `BeTaskOpsPanel`; kiểm tra status `STOPPED` + `worker_stopped: true` qua `GET /tasks/{id}`.
- Muốn cho phép đăng: duyệt **đúng task + đúng scope + đúng revision** tại `/approvals`; intent đổi 1 ký tự → fingerprint lệch → phải duyệt lại.
- Muốn kiểm chứng sau đăng: đọc **journal** (`social-attempts/threads-*.json`) + **publication** + `GET /tasks/{id}/events`; chỉ `verified` có url read-back mới là posted; `unknown` → reconcile read-only, **không bao giờ replay**.
- Mặc định an toàn: không approval → không write; evidence cũ >300s → đọc lại; lease mất → dừng; secret trong intent → từ chối trước click.

---

## Capability Inventory (Security & Governance)

| Capability | Trạng thái | Enforcement (code) | UI quan sát/can thiệp |
|---|---|---|---|
| Actor verify trước READ/WRITE | CÓ | `gateway.read_via_eye` + `check_write_gate` (DENY khi thiếu/sai) | Readiness check "Actor đã xác minh" (`/approvals`) |
| Scope + revision gate | CÓ | `PermissionStore.check` + `TaskService._step` | Nút "Duyệt (scope=edit)" + báo rev |
| Fingerprint-bound approval (Threads) | CÓ | `threads/flow.check_approval` tại biên publish | Fingerprint chip (`/approvals`) |
| Revoke approval | CÓ | `PermissionStore.revoke` → `APPROVAL_REQUIRED` | Nút "Thu hồi (BE)" |
| Generation/VLM cost gate | CÓ (DENY mặc định) | `media_intel.require_generation_approval` | Chưa có UI riêng — GAP |
| Stop 2 pha + watchdog | CÓ | `request_stop` / `acknowledge_worker_stopped` / `wait_stop` | Stop P1 + Chờ dừng P2 (`BeTaskOpsPanel`) |
| Resume / Restart an toàn | CÓ | `resume`/`restart` + ownership + budget | Nút Resume/Restart |
| Evidence tươi + đúng tab/instance | CÓ | `check_evidence` (300s, tab, instance) | Evidence Inspector (`/activity`) |
| Receipt verify + reconcile read-only | CÓ | `verify_receipt` + `reconcile` + group reconcile | Timeline `ack_to_match_s` |
| Guard trùng (publication/journal) | CÓ | `guard_duplicate` + `claim_attempt` O_EXCL | Badge `UNRECONCILED_ATTEMPT` |
| Lease single-owner + fence/token | CÓ | `LeaseStore` (fence, TTL, validate) | Readiness "Tab tươi (fresh lease)" |
| Desktop epoch gate | CÓ | `desktop/gate.gate` (`STALE_EPOCH` deny) | Không UI — BE-internal |
| Secret reject + journal redaction | CÓ | `check_secret_text` + `text_sha256` | Không UI — BE-internal |
| Credential separation + redacted status | CÓ | `bridge_transport` headers + `/runtime/status` | `/tasks` runtime panel (redacted) |
| Audit log (task events + threads audit) | CÓ (cơ bản) | `TaskStore.events` + `AuditLog` JSONL | `/activity` 3 luồng + `/tasks/{id}/events` |
| User login / RBAC | KHÔNG | — | GAP (ai cũng gọi được API) |
| Persistent approval qua restart | KHÔNG | RAM-only dict | GAP (UI đã ghi chú) |
| Tamper-evident audit | KHÔNG | — | GAP |

## Coverage Report

- **Files đã đọc (source trực tiếp)**: `permissions/__init__.py`, `permissions/store.py`, `browser/gateway.py` (657 dòng, toàn bộ), `browser/lease_store.py`, `browser/bridge_transport.py` (grep), `publishing/publisher.py` (882 dòng, toàn bộ), `tasks/service.py` (đọc 1-1075 + grep phần còn lại), `tasks/models.py`, `tasks/router.py` (toàn bộ), `threads/flow.py` (toàn bộ 218 dòng), `eye/__init__.py` (toàn bộ 646 dòng), `desktop/gate.py` (toàn bộ), `media_intel/__init__.py` (đọc 1-1207), `main.py` (1-215), `routers/threads.py` (grep), `desktop/dispatch.py` (không đọc sâu — ngoài trọng tâm), `docs/security/eye-gate.md`, `docs/security/SECURITY_INTEGRATION_REPORT.md`, `docs/security/harness-allowlist-report.md` (chưa đọc — nên đọc bổ sung), `apps/web/.../approvals/page.tsx`, `ApprovalCenterPage.tsx` (toàn bộ 259 dòng), `app/activity/page.tsx` (toàn bộ 277 dòng), `app/system/page.tsx`, `features/tasks/BeTaskOpsPanel.tsx` (toàn bộ 255 dòng).
- **Chưa đọc / cần agent khác hoặc follow-up**: `docs/security/{REA_*,security-contract-extension,INTEGRATION_SECURITY_REVIEW}.md` (đối chiếu hợp đồng Phiên A), `browser/{runtime,session_manager,observation}.py` (chi tiết `_verify_actor`, `_urls_same_destination`), `storage/db.py` (TaskStore persistence), `scheduling/*` (scheduler gate), `routers/publisher.py` + `routers/renders.py` (approval wiring phía router), `desktop/{act,dispatch,backend}.py` (human-control desktop), `adapters/*` (write path từng platform), `tests/test_browser_gateway.py` + `test_no_direct_browser.py` (bằng chứng test).
- **Xung đột phát hiện**: Không có xung đột giữa docs và code ở các điểm đã đọc — `eye-gate.md` (8 điểm) khớp `check_write_gate`; `SECURITY_INTEGRATION_REPORT.md` trung thực ghi nhận harness allowlist nằm ngoài repo. Lưu ý: `ApprovalCenterPage` scenario approvals là demo (code tự ghi chú), BE mới là enforcement thật — không được trích UI làm evidence kiểm soát.
