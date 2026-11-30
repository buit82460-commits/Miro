# Agent 07 — Integrations, Platforms & External Services

- Repo root: `C:\Miro` · Branch: `ui/port-prototype-v2` · HEAD `85bc4267` (verified via `git` at session start; read-only discovery, no code changes, no live posts)
- Baseline: `docs/PLATFORM_RUNBOOK.md` read and cross-checked against code; runbook claims match adapter code unless noted
- Report file: `docs/research/miro-capability-inventory/agents/07-integrations-platforms.md` (this file, sole write)

---

## 1. Mục tiêu & phạm vi

Khảo sát read-only toàn bộ integration/provider ngoài trong Miro: social (Threads/FB/IG/TikTok/YouTube), e-commerce (Shopee), freelance (vLance/FreelancerVN/Upwork), AI/gen (ChatGPT/Flow), search/web (Agent-Reach exa/jina, ReaReader/LocalReader), AI providers (LLM/Vision), captcha, browser-use/live-chrome, auth/account (connections), webhooks/MCP/plugins/connectors. Với mỗi integration trả lời: đọc gì / tìm kiếm gì / tạo-sửa gì / hành động gì / publish được không / quản lý account-session không / điều kiện-giới hạn / đã nối AI-Workflow-Frontend chưa.

## 2. Phương pháp & Source Evidence

- Đọc trực tiếp: `apps/backend/src/miro/adapters/` (15 modules), `platforms/registry.py + store.py`, `publishing/publisher.py`, `connections/{models,service,router,store,defaults}.py`, `integrations/{base,reader,llm_provider,vision_provider,captcha,agent_reach,browser_use,__init__}.py`, `apps/web/src/app/integrations/**`, `routers/platforms.py + connections router`, `PLATFORM_RUNBOOK.md`, `integrations.lock.yaml`.
- Không sửa code, không chạy post thật, không chạm production account.
- Quy ước: mọi tuyên bố "SUPPORTED/BLOCKED/UNSUPPORTED" đều kèm file:line hoặc registry entry.

## 3. Bản đồ kiến trúc integration (4 tầng)

| Tầng | Module | Vai trò |
|---|---|---|
| Adapter 1-platform-1-module | `miro/adapters/{threads,facebook,tiktok,instagram,youtube,youtube_api,shopee,chatgpt,flow,vlance,freelancer_vn,upwork}.py` + `core.py` (SPECS/PlatformWorker) + `live.py` (LivePage/submit driver) | Composer-submit, guard, journal, reconcile. Rule vàng: 1 platform = 1 adapter (`adapters/__init__.py:1-6`) |
| Registry/Store | `miro/platforms/registry.py` (8 platforms × 6 capabilities, v3) + `store.py` (versioned upsert/clone/rollback, read/publish tracks riêng) + `routers/platforms.py` | Source of truth Settings → Platforms; `GET /platforms`, `POST /{id}/clone`, `PATCH /{id}/capabilities/{cap}` |
| Publisher/Guard | `miro/publishing/publisher.py` (Intent/guard_duplicate/claim_attempt O_CREAT\|O_EXCL/2-phase run_batch/UNKNOWN-never-replay/verify_receipt owner+same-record) | Mọi side-effect đi qua guard + journal + publication JSON |
| Account/Session/Auth | `miro/connections/*` + `routers` (`/connections/accounts` CRUD, verify/pause/reconnect/revoke/default, mock/verify-tab) + `browser/*` (lease 1 owner/tab) | Credential chỉ lưu tham chiếu `vault:/ref:/env:/keychain:/oauth:/secret:` (`service.py:21`); verify actor thật trên đúng tab (`service.py:99-126`, `verify_via_browser:235-310`) |
| External providers | `miro/integrations/*` (LLM/Vision/Reader/AgentReach/BrowserUse/Captcha + `base.py` ERROR_CATALOG + READS_LOG audit) | Thin wrapper, key per-call, không log secret (`__init__.py:9-10`) |

## 4. Social publishing — ma trận đọc/tìm/tạo/publish

Nguồn: `adapters/core.py:49-106` (SPECS), `live.py:27-86` (selector tables + ACK_HINTS), registry §31-128.

| Platform | Đọc (list/download) | Tìm kiếm | Tạo/sửa | Publish | Quản lý account | Điều kiện / Giới hạn |
|---|---|---|---|---|---|---|
| Threads | ✅ download_one yt-dlp (`threads.py:47-`); list PARTIAL profile readback `collect_post_records` | profile readback (owner+tag+post_id, `eye.threads`) | Tạo post text+1 media; SỬA/XÓA/audience/draft ❌ (`unsupported=("delete","draft","audience")`, `core.py:56`) | ✅ SUPPORTED 1-click Post + ack 3 đường + reconcile (`threads.py:1-8`; `live.py:446-447`) | `@haodaojrk5` default (`defaults.py:15`) | 500 ký tự; media gate ≤100MB/≤300s (`publisher.py:99-100`); live chỉ qua inject page + approval |
| Facebook | ✅ download plugin video.php hd_src/sd_src; list PARTIAL reels_tab candidate-diff 120s | reels_tab before→after diff (`facebook.py:48-51`) | Tạo Reel (upload→Next×2→audience Public→Post); draft ❌; comment ❌ CHƯA PORT (`facebook.py:54-60` UNSUPPORTED) | ✅ SUPPORTED (`facebook.py:1-7`; `live.py:510-516`) | `61595997638624` default | Audience Public bắt buộc; verify caption+account kép |
| TikTok | ✅ download tikwm (metadata+comments ≤10 pages+mp4); list SUPPORTED 5 kinds hashtag/sound/trending/related/replies (`tiktok.py:75-80`, runtime JARVIS `tiktok_endpoints.discover`) | ✅ discover read-only 5 kinds | Tạo + **draft staging** (run_draft, không ghi publication, `tiktok.py:57-72`); engage view/like/repost/comment/follow + daily cap (view50/like20/repost10/comment10/follow5, `tiktok.py:29-31`) + guard trùng | ✅ SUPPORTED Studio upload→Uploaded→preflight (caption/Everyone/AI-label/account)→1 click→poll 5s×12 | `@kemkhongta` (`defaults.py:13`) | Audience Everyone; AI-label bật khi cần; comment text từ manifest/CLI |
| Instagram | ✅ download_one per-reel URL yt-dlp (CẤM profile /reels/); list PARTIAL snapshot scan | snapshot `a[href*="/reel/"]` scan | Tạo reel; draft/audience/caption_edit ❌ (`core.py:72-77`) | ✅ SUPPORTED, verify response `/api/v1/media/configure` owner+caption (`instagram.py:1-8`; `live.py:518-520`) | Profile 20 actor + ds_user_id | Journal `submission_unknown` TRƯỚC click; validate SHA256+caption pre-browser |
| YouTube | ✅ videos.list + yt-dlp download | channel/videos.list read-back | ✅ **Full CRUD API** (upload/set_visibility/update_metadata/schedule/delete/reconcile/token-refresh/channel-match, runbook §1) | ✅ SUPPORTED Data API resumable upload, KHÔNG browser click (`youtube_api.py:1-6`; `live.py:484-492`) | `Banh Love You (UCrUk… default)` + `Love Cr7`; token `MIRO_YOUTUBE_ACCOUNTS` → `C:\dubtool\integrations\youtube-agent\config\youtube-accounts.json` (`youtube_api.py:18-22`) | verify `privacyStatus=public` + đúng channelId; 5xx/mismatch → UNKNOWN never replay |

## 5. E-commerce — Shopee (BLOCKED live)

- Module `adapters/shopee.py:1-9`; SPEC kind=`product`, max 3000 chars (`core.py:85-91`).
- Đọc: ✅ `read_orders` read-only + research `shopee.vn` (search/sản phẩm/đánh giá/giá/link affiliate).
- Tạo/sửa: `validate_product` (name+price>0 int+stock≥0+desc≤3000+images≤9, `shopee.py:24-41`), `update_profile` LIVE_ONLY (`shopee.py:44-49`).
- Publish: ❌ **BLOCKED** — onboarding Seller Centre 1/5 (thiếu địa chỉ + SĐT), KHÔNG test live.
- UNSUPPORTED: delete, draft. Hướng research = affiliate shopee.vn, không seller onboarding.

## 6. Freelance — vLance / FreelancerVN / Upwork (READ-ONLY recon)

- `adapters/vlance.py:1-10`: entry `vlance.vn` → `/dang-du-an`; `job_for` chuẩn hóa title+description, **SECRET_REJECTED nếu chứa contact-info** (email/phone regex, `vlance.py:35-38`).
- Post thật: ❌ **UNSUPPORTED** tới khi đủ Q1/Q3/Q5/Q6/Q7 live Profile 20 (runbook §1). Eye: `freelance.vlance_record`, `freelancer_vn_record`, `upwork_record`. Chỉ recon read-only.

## 7. AI/Gen — ChatGPT / Flow (browser adapters, không phải API key)

- ChatGPT (`adapters/chatgpt.py:1-7`): prompt ≤8000 chars; full CRUD hội thoại (read/new/rename/delete/model/verify); live = Send + chờ streaming-done ≤180s (`live.py:459-478`). Draft-equivalent = new unsent session.
- Flow (`adapters/flow.py:1-8`): prompt ≤4000 chars; Generate 1 lần + poll render ≤600s (`RENDER_TIMEOUT_S=600`); download MP4 + SHA256; UNSUPPORTED delete/draft.
- Cả hai dùng Chrome Profile 20 CDP, không dùng API key riêng.

## 8. Search & web providers (read-only)

| Provider | Module | Đọc gì / Tìm gì | Tạo-sửa / Publish | Giới hạn |
|---|---|---|---|---|
| Agent-Reach (exa search + jina read) | `integrations/agent_reach.py:1-15` | ✅ search (query≤2000, limit≤20) + read URL; subprocess cô lập, scrub secret (`build_isolated_env`) | ❌ không publish; backend ghim tường minh, lệch backend = lỗi không fallback | timeout cứng + stop_event; lỗi `AGENT_REACH_*` (7 mã) |
| ReaReader vs LocalReader | `integrations/reader.py` | ReaReader: đọc target REA MCP đã mở; LocalReader: URL public http(s) + file allowlist; chặn IP private/loopback/scheme lạ/secret-in-URL | ❌ read-only | audit `READS_LOG` mọi lần đọc (tool/target/ok/ms) |
| LLM provider (text chat) | `integrations/llm_provider.py` | OpenAI-compatible `/chat/completions` qua httpx; prompt≤32000, max_tokens≤8000 | ❌ không publish; key per-call, build header tại call-site không leak log | lỗi `LLM_AUTH_MISSING/RATE_LIMITED/HTTP_ERROR/BAD_RESPONSE/EMPTY_OUTPUT` |
| Vision provider | `integrations/vision_provider.py` | 1 frame → base64 data-url → chat/completions; bẫy image-strip (prompt_tokens<200 → `VISION_IMAGE_DROPPED`) | ❌ read-only | `VISION_FRAME_UNREADABLE/TRUNCATED/EMPTY_OUTPUT` |
| Captcha | `integrations/captcha.py` | PyPasser (recaptcha-v2/v3, turnstile, geetest-v4, arcaptcha, lemin) + OhmCaptcha standby | ⚠️ solve chỉ khi `confirmed=True` (NEVER auto-solve), journal mọi lần solve | solver inject, Miro không vendor; thiếu solver → `CAPTCHA_SOLVER_MISSING` |
| Browser-use / live-chrome | `integrations/browser_use.py` | live: existing-CDP tabs/bind/read (KHÔNG launch, KHÔNG copy profile); automate: navigate/act/extract trong TTL lease | ⚠️ automate cần lease còn hiệu lực, driver inject để mock | lỗi `BROWSER_BUSY/LEASE_LOST/ACTION_FAILED/RUNTIME_MISSING` |

## 9. Auth / Account / SessionMgmt (connections)

- CRUD: `POST /connections/accounts`, `GET /accounts[?platform&status]`, `GET /{id}`, `POST /{id}/verify|pause|reconnect|revoke|default`, `GET /defaults/{platform}`, `POST /mock/verify-tab` (`router.py:27-91`).
- State machine: `pending → connected → paused → connected (reconnect) / revoked`; revoke xóa credential_ref + invalidate lease worker ngay (`service.py:313-322` + `bind_revoke_to_leases`).
- Verify kép trước/sau op (JARVIS live_chrome worker): snapshot trước vs sau lệch → `ACCOUNT_MISMATCH`/`PROFILE_MISMATCH` (`service.py:113-126`).
- Business defaults 8 platforms (`defaults.py:9-18`): yt `UCrUk…`, fb `61595997638624`, tiktok `kemkhongta`, ig/threads `@haodaojrk5`, shopee `haodaojr`, chatgpt/flow `profile20-user`.
- Media-intel/VLM note: phân tích media bắt buộc qua `miro/media_intel` duy nhất; VLM/remake trả phí cấm auto-run (AGENTS.md luật REA-MEDIA) — không thuộc integrations/ nhưng là gate cho mọi adapter có media.

## 10. Webhooks / MCP / Plugins / Connectors — kết quả kiểm tra

- Webhook inbound/outbound: **không tồn tại** trong `miro/` (grep `webhook` 0 hit trong backend src ngoài comment). Receipt/poll thay bằng read-back + publication JSON.
- MCP server: **không có MCP server** trong Miro; chỉ có MCP *client-side* wrappers (ReaReader đọc target REA MCP đã mở; Agent-Reach subprocess). Không phát hiện `mcp_server|sse|stdio` server code.
- Plugins: **không có hệ plugin**; "plugin" duy nhất là từ trong registry docstring (`plugin video.php embed` cho FB download — chỉ là kỹ thuật parse, không phải kiến trúc plugin).
- Connectors: từ `connector` chỉ xuất hiện trong `browser/live_chrome.py` + `runtime.py` ("connector không tự tạo/navigate tab") — là CDP connector nội bộ, không phải connector store ngoài.
- OAuth: chỉ `oauth:` prefix cho credential_ref + YouTube `oauth2.googleapis.com/token` refresh (`youtube_api.py:59`); không có OAuth flow conditionedserver riêng — token nằm trong file accounts JSON ngoài repo.

## 11. Điều kiện & giới hạn tổng hợp (per-integration gates)

1. Mọi publish: guard_duplicate (publication + journal) → claim_attempt atomic → `_pre_post_checks` (integrity baseline + media gate + verify_actor + approval nếu require) → 1 click → ack 3 đường → reconcile read-only → UNKNOWN never replay (`publisher.py:553-626`, `core.py:211-320`).
2. Actor/tab lease: 1 owner/tab; revoke → invalidate lease ngay; live chỉ khi caller inject page thật + approval (`live.py:1-10`).
3. Text caps: threads 500 / fb 2200 / tiktok 2200 / ig 2200 / yt 4500 / shopee 3000 / chatgpt 8000 / flow 4000 (`core.py:49-106`).
4. Media: Threads video ≤100MB/≤300s ffprobe; IG SHA256 pre-browser; Shopee ảnh ≤9 + file tồn tại; TikTok/Youtube cần local_path file thật.
5. Shopee publish BLOCKED (onboarding 1/5); freelance post UNSUPPORTED (thiếu Q-live); FB comment UNSUPPORTED (chưa trinh sát).
6. `integrations.lock.yaml` toàn "chưa chốt/spike only" — khớp trạng thái: versions ngoài chưa ghim, code port đã ĐẠT offline + live qua inject.

## 12. Nối AI / Workflow / Frontend

- AI: LLM/Vision providers nối qua `studio/translate_mt.py` (`LLM_API_KEY/MODEL/PROVIDER`) và `studio/pipeline.py:376`; media gate gọi `media_intel.probe` AIGC-hint (`publisher.py:252-273`). Không phát hiện agent-planner gọi trực tiếp adapters trong `miro/agent` (worker/gate dùng ở biên publish qua `routers/threads.py:7-8` approval).
- Workflow: `Publisher.run_batch` 2-phase + scheduler gate (`day_plan`, `select_due_intents`, `touch_verified/unknown`) — adapters tái dùng qua `PlatformWorker.run_batch` (`core.py:211-320`).
- Frontend: `/integrations` hub 5 sub-tabs (overview/accounts/models/providers/platforms) + `/integrations/{accounts,models,platforms,providers}`; BE hooks `useConnectionAccounts/usePlatforms` (`page.tsx:25-31`); cads hiển thị adapter path + version + Q1-Q10 + capabilities (dữ liệu scenario tĩnh, BE refetch nút "Tải lại BE", `page.tsx:41-46,75-80`). Settings: `/settings/connections` (thêm/verify account BE) + `/settings/platforms` (clone/update/rollback registry).

## 13. Rủi ro & khoảng trống

1. Frontend adapter cards là **dữ liệu tĩnh scenario** (`platformAdapters` hard-code v2.4.0/v2.3.1…, `page.tsx:41-46`), không bind trực tiếp registry version BE — dễ lệch (FE nói READY/DRAFT SUPPORTED trong khi registry Threads draft=UNSUPPORTED).
2. YouTube token file nằm ngoài repo (`C:\dubtool\…youtube-accounts.json`) — Miro độc lập sẽ fail `resolve_channel` nếu không mount (đã có fallback message rõ).
3. TikTok discover runtime ghi "chạy trên JARVIS backend" (`tiktok.py:75-80`) — Miro chưa có endpoint discover nội bộ.
4. Không webhook/MCP-server/plugin kiến trúc — mọi automation ngoài phải qua REST routers hiện có hoặc thêm router mới.

## 14. Capability Inventory (tóm tắt có/tìm/tạo/publish/account/giới hạn/AI-FE)

| # | Integration | Đọc | Tìm kiếm | Tạo/Sửa | Hành động đặc thù | Publish | Account/Session | Giới hạn chính | AI/WF/FE |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Threads | post dl + profile readback | profile match | tạo post+media | reconcile tag/post_id | ✅ | @haodaojrk5 / Profile20 lease | 500ch, no draft/del/audience | WF✅ FE✅(static card) |
| 2 | Facebook | reel dl + candidate-diff | reels_tab diff | tạo reel | verify_reel, set Public | ✅ | 61595997638624 | no draft/comment | WF✅ FE✅ |
| 3 | TikTok | tikwm dl + 5-kind discover | hashtag/sound/trending/related/replies | tạo+draft staging | engage 5 actions + caps | ✅ | @kemkhongta | Everyone + AI-label | WF✅ FE✅ |
| 4 | Instagram | per-reel dl | snapshot scan | tạo reel | response-payload verify | ✅ | Profile20+ds_user_id | no draft/audience/edit | WF✅ FE registry only |
| 5 | YouTube | videos.list + dl | channel list | full CRUD API | schedule/refresh/channel-match | ✅ API | 2 channels + oauth refresh | quota + channel match | WF✅ FE degraded card |
| 6 | Shopee | orders + shopee.vn research | product/search read | validate/update_profile | Seller readback | ❌ BLOCKED | haodaojr onboard 1/5 | no draft/delete | WF⛔ FE registry |
| 7 | vLance/VN/Upwork | job read recon | freelance records | job_for normalize | contact-info reject | ❌ UNSUPPORTED | chưa live login | thiếu Q-live | WF⛔ |
| 8 | ChatGPT | transcript read | conversation list | full CRUD conv | streaming-done wait | ✅ (reply) | Profile20 user | 8000ch prompt | FE provider card |
| 9 | Flow | video dl + readback | render list | generate prompt | poll ≤600s | ✅ (video) | Profile20 Google | 4000ch, no draft/delete | FE provider card |
| 10 | Agent-Reach exa/jina | URL read | web search | — | isolated subprocess | ❌ | n/a (key env scrub) | timeout/stop | AI✅ |
| 11 | LLM/Vision | frame describe | — | chat complete | strip-trap | ❌ | per-call key | rate/key | AI✅ (studio) |
| 12 | Reader REA/Local | file+URL read | — | — | policy deny + audit log | ❌ | n/a | allowlist/IP | AI✅ |
| 13 | Captcha | — | — | solve w/ confirm | journal + standby | ❌ | n/a | confirmed-only | ⛔ manual |
| 14 | Browser-use/live | tab bind/read | extract | automate w/ lease | existing-CDP only | ❌ | lease 1 owner | no launch | WF✅ |
| 15 | Connections svc | list/get/default | resolve_default | add/verify/pause/reconnect/revoke | dual snapshot verify | n/a | 8 defaults | ref-only secret | FE✅ BE router |
| 16 | Platform store | list snapshot | — | upsert/clone/rollback/cap-patch | version pin + history≤20 | n/a | n/a | track read/publish riêng | FE✅ |

## 15. Coverage Report

- Đã đọc: 15 adapter modules + core/live + registry/store + publisher (882 dòng) + connections (5 files) + integrations (7 files) + routers (platforms/connections/publisher/threads/studio) + web integrations (5 routes) + PLATFORM_RUNBOOK (187 dòng) + lock file. Đối chiếu runbook↔code: khớp (bảng adapter, guard, Q-checklist, giới hạn platform).
- Chưa đọc sâu (ngoài phạm vi/out-of-scope ghi nhận): `miro/eye/*` collectors chi tiết, `media_intel`, `browser/*` runtime đầy đủ, `repos/tiktok-api` + `repos/browser-use` vendored source, tests.
- Chưa verify live: mọi "live qua inject" chưa bấm Post thật (đúng như runbook khai báo); Shopee/freelance/FB-comment giữ BLOCKED/UNSUPPORTED có Evidence.
- Ghi chú FE: `platformAdapters`/`aiModelsAndProviders`/`scenarioAccounts` trong `page.tsx:34-53` là mock scenario — BE thật qua `useConnectionAccounts/usePlatforms` + `/settings/*`.
