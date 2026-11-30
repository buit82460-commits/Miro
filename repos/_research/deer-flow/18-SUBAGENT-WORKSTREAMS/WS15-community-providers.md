# WS15 — Community Providers + Model Providers/Routing/Selection + Managed-Models Catalog + Credentials Redaction

Snapshot: `C:\Miro\repos\deer-flow` @ `5f513a64ace8da64278fc3f6592024cfce7f960e` (xác minh read-only, không sửa code, không side-effect, không gọi paid provider, không dùng credential thật).
Phạm vi: `backend/packages/harness/deerflow/community/` + `deerflow/models/` + `deerflow/config/managed_model*.py` + `deerflow/community/provider_credentials.py` + `scripts/wizard/providers.py` + `.env.example`.

## 1. Kết luận tổng (vét khoảng trống, WS12 báo 1/75)

- Đếm thực tế trong tree: **~36 thư mục community** (`aio_sandbox, boxd_sandbox, boxlite, brave, browser_automation, browserless, crawl4ai, ddg_search, deepseek, e2b_sandbox, exa, fastcrw, firecrawl, groundroute, image_search, infoquest, jina_ai, jsonify, lightrag, opensandbox, opensandbox?, opensandbox..., ragflow, searxng, serper, serply, sofya, specstream, tavily, tencent_wsa, tenki, unbrowse, vefaas_sandbox, webz, youcom` + `warm_pool_lifecycle, url_safety, search_max_results, search_time_range` shared).
- WS12 "1/75" là thiếu — file này liệt kê toàn bộ để lấp gap.
- **BLOCKED chung cho 100% provider cần key/mạng**: môi trường offline, không key thật, không gọi paid API. Tất cả verify chỉ qua offline HTTPX transport (patch `httpx` của provider) + unit tests (`-k "<provider>"`), không live.
- Redaction tập trung duy nhất tại `community/provider_credentials.py` — không provider nào được tự chế rule riêng.

## 2. Credentials redaction (single owner) — `community/provider_credentials.py`

| Hàm/hằng | Vai trò | Dùng ở đâu |
|---|---|---|
| `resolve_api_key(raw)` | unwrap `SecretStr`, strip whitespace/newline, `None` nếu blank; placeholder `.env.example` → `None` (tránh gửi `your-jina-api-key` gây 401) | mọi search/fetch provider (brave, tavily, exa, firecrawl, serper, serply, sofya, groundroute, webz, youcom, specstream, browserless, fastcrw, crawl4ai, deepseek, tencent_wsa, jina, infoquest, unbrowse, jsonify, lightrag, ragflow) |
| `redact_secret(value, secret)` | `str.replace(secret, "[REDACTED]")` cho error text / payload / base_url trước khi log | ragflow, lightrag, jsonify, browserless, vefaas, aio_sandbox(remote_backend) |
| `reject_url_userinfo(url)` | raise `ValueError(URL_USERINFO_ERROR)` nếu base_url chứa userinfo | lightrag, ragflow, jsonify, vefaas client; `ManagedModel.valid_endpoint` cũng cấm userinfo/query/fragment |
| `is_template_placeholder(v)` + `ENV_TEMPLATE_PLACEHOLDERS` (frozenset ~45 giá trị `your-*` khớp verbatim `.env.example`) | `scripts/doctor.py` hỏi cùng rule với runtime; riêng **model credentials không qua đây** — doctor có rule rộng riêng | doctor + `test_provider_credentials_single_owner.py` giữ set == template |
| `REDACTION_MARKER="[REDACTED]"`, `URL_USERINFO_ERROR` | contract: test + grep log assert theo string | tests |
| Lưu ý AGENTS.md | `resolve_api_key` là bắt buộc cho mọi search/fetch provider; HTTPX client build off-loop (TLS setup sync), request/cleanup on-loop | — |

## 3. Model providers / routing / selection (`deerflow/models/` + config)

### 3.1 Adapters (`models/*.py`, `__init__` chỉ export `create_chat_model`)

| Adapter class | File | Base | Dùng cho |
|---|---|---|---|
| `GuardedChatOpenAI` (+`OpenAIEmptyChoicesMixin`) | `openai_response.py` | `ChatOpenAI` | mọi OpenAI-compatible (factory còn map `langchain_openai:ChatOpenAI` → `GuardedChatOpenAI`) |
| `PatchedChatOpenAI` | `patched_openai.py` | `GuardedChatOpenAI` | gateway Gemini OpenAI-compatible |
| `PatchedChatDeepSeek` / `GuardedChatDeepSeek` | `patched_deepseek.py` | `ChatDeepSeek` (`api_base` là canonical, không normalize sang `base_url`) | deepseek, doubao/volcengine, byteplus-agent-plan, moonshot/kimi, zai/zhipu, coding-plan |
| `PatchedChatMiniMax` | `patched_minimax.py` | `GuardedChatOpenAI` | minimax intl + CN |
| `PatchedChatStepFun` | `patched_stepfun.py` | `GuardedChatOpenAI` | stepfun |
| `PatchedChatMiMo` | `patched_mimo.py` | `GuardedChatOpenAI` | Xiaomi MiMo |
| `VllmChatModel` | `vllm_provider.py` | `GuardedChatOpenAI` | vLLM self-hosted; switch `thinking`/`enable_thinking` → `enable_thinking` trước khi gửi |
| `MindIEChatModel` | `mindie_provider.py` | `GuardedChatOpenAI` | MindIE; `stream=False` + giả lập streaming, parse XML tool-call; factory ép `max_retries=1` |
| `CodexChatModel` | `openai_codex_provider.py` | `BaseChatModel` (async HTTPX stream riêng, không executor) | Codex CLI; endpoint `chatgpt.com/backend-api/codex/responses`; factory drop `max_tokens`, map thinking→`reasoning_effort` (none/low/medium/high/xhigh) |
| `ClaudeChatModel` | `claude_provider.py` | `ChatAnthropic` | Claude Code OAuth; Bearer + betas `oauth-2025-04-20,claude-code-20250219`; copy-before-mark cache, strip marker stored, `thinking`/`redacted_thinking` không mark |
| Vendor SDK trực tiếp | factory `resolve_class` | `ChatAnthropic`, `ChatGoogleGenerativeAI`, `ChatOllama` | anthropic, google, ollama local |

### 3.2 Factory — `create_chat_model()` là nơi duy nhất build model

- Strip metadata trước constructor: `use, name, display_name, aliases, supports_thinking, supports_reasoning_effort, reasoning, when_thinking_enabled/disabled, thinking, supports_vision, context_window, pricing, request_admission`.
- `model_overrides` (temperature/max_tokens) layer trước thinking/Codex transforms; `None` bị bỏ qua.
- Reasoning contract (`reasoning.py`, issue #5073): legacy path vs `reasoning:` contract path; deep-merge templates (không xóa key lạ như GLM `tool_stream`); disable không synthesize effort ở contract path.
- Chuẩn hóa: `api_base`→`base_url` (trừ class tự khai `api_base` như ChatDeepSeek); `stream_chunk_timeout` default 240s cho mọi `BaseChatOpenAI` subclass; gpt-6* → inject `use_responses_api=true + output_version=responses/v1` trừ khi custom endpoint/Azure/explicit; `stream_usage=true` default; `context_window` → `profile.max_input_tokens` post-construction; Codex/MindIE rules như trên; `reasoning_effort` generic chỉ khi contract path == `reasoning_effort`.
- Wire rules: tool-call ID giữ nguyên byte; `choices==[]` → `EmptyModelResponseError`; response rỗng usage vẫn giữ text; cancel Codex async đóng HTTPX stream; `Retry-After` qua `utils.retry_after`, 429 mở rộng admission group; admission FIFO + `max_retries=0` khi có `request_admission` (retry ở middleware).
- Credential: CLI files đọc per-instance (`credential_loader.py`): Claude `CLAUDE_CODE_OAUTH_TOKEN → ANTHROPIC_AUTH_TOKEN → _FILE_DESCRIPTOR → CLAUDE_CODE_CREDENTIALS_PATH → ~/.claude/.credentials.json`; Codex `CODEX_AUTH_PATH → ~/.codex/auth.json` (3 layout token); blank/non-string bị bỏ qua, không che layout sau.

### 3.3 Selection — `models/selection.py`

- `resolve_model_control(text, models)`: chỉ catalog visible, read-only; pattern EN+ZH cho scope task/turn/conversation; token-match giữ `4.1` vs `4.10`, initials CamelCase; unknown versioned/explicit → `unavailable` (không fallback sai model).
- `authorize_selected_model(...)`: chạy off-loop; explicit choice check `model:use` as-is (không thay default khi denied); fail-closed/open theo `authz.fail_closed`.
- `bind_selected_task(...)`: clone schema+tool, Literal per-run — parallel runs không rewrite singleton; không expose full catalog/config.

## 4. Managed-models catalog (`config/managed_models.py` + `managed_model_providers.py`)

- **Registry duy nhất**: `managed_model_providers.PROVIDERS` — 14 presets, cấm suy adapter từ substring tên model:
  `openai` (api.openai.com/v1, ChatOpenAI), `anthropic` (api.anthropic.com, ChatAnthropic, x-api-key, max_tokens 4096), `deepseek` (api.deepseek.com, PatchedChatDeepSeek/api_base), `qwen-cn` (dashscope.aliyuncs), `doubao` (ark.cn-beijing/api/v3), `doubao-coding` (ark.../api/coding/v3), `byteplus-agent-plan` (ark.ap-southeast.bytepluses/api/plan/v3), `moonshot-cn` (api.moonshot.cn/v1), `zhipu-cn` (open.bigmodel.cn/paas/v4), `zai` (api.z.ai/paas/v4), `minimax` (api.minimax.io/v1, temp 1.0), `minimax-cn` (api.minimaxi.com/v1), `stepfun` (api.stepfun.com/v1), `openai-compatible` (endpoint=null, custom).
- `_capabilities()`: opt-in exact theo (provider, model-id) — GPT-6 family (responses/v1 + effort low..max), gpt-4o/4.1 vision, claude-sonnet/opus-4/4.5, deepseek-v4-flash/pro, glm-4.5/4.6/4.7/5.3-flash, doubao-seed-1-8-251228, byteplus dola/seed-2.0 + deepseek-v4.1-flash(-economy), kimi-k2.5/k3.1-pro(-highspeed, required thinking), MiniMax-M2.7/M3/M3.1-Flash. ID lạ → không window/capability (không bịa).
- `ManagedModel`: name slug auto `provider-slug+12hex`, provider phải thuộc registry, preset cấm override endpoint / custom bắt buộc base_url (http/https, không userinfo/query/fragment); `api_key` SecretStr, mask `*[＊*•●]+` bị từ chối, whitespace-only bị từ chối; giữ key cũ chỉ khi cùng (provider, base_url); response chỉ `has_api_key`.
- **Catalog 2 file** dưới `runtime_home()/managed-models/`: `catalog.enc` (Fernet) + `key`; key mất/catalog hỏng → fail-closed; backup/deploy cần cả 2; SQL không replicate.
- Merge sau YAML (`merge_managed_models`, chỉ trong `get_app_config()`/`reload_app_config()`): YAML name thắng; không mutate active run; signature (path+sig) cache; chỉ trusted admin tạo/probe (endpoint có thể trỏ LAN).
- Gateway: `app/gateway/routers/managed_models.py` + `run_models.py` + `model_discovery.py`; frontend model-catalog/picker/favorites đồng bộ qua e2e `settings-model-sync`, `model-catalog`, `model-management`.

## 5. Community providers — liệt kê từng provider

Quy ước BLOCKED: `BLOCKED(key)` = cần API key thật; `BLOCKED(net)` = cần mạng tới vendor; `OK-offline` = chạy được không key (có free tier/keyless) nhưng live vẫn BLOCKED(net) trong vét này. Config: `config.yaml` extras (`api_key`, `base_url`, `max_results`, timeouts...) — `$VAR` đã resolve bởi AppConfig — hoặc env var; key luôn qua `resolve_api_key`.

### 5.1 Search (tool `web_search`)

| Provider | Module | Env key / config | Dependency | BLOCKED gì |
|---|---|---|---|---|
| ddg_search | `community/ddg_search/tools.py` | không key | `ddgs` (`pip install ddgs`), `DDGS(timeout=30)` | BLOCKED(net) — DuckDuckGo; BLOCKED(dep) nếu thiếu `ddgs` |
| tavily | `community/tavily/tools.py` | `TAVILY_API_KEY` | httpx offline-tested | BLOCKED(key+net) |
| infoquest | `community/infoquest/` (tools+client) | `INFOQUEST_API_KEY` | httpx | BLOCKED(key+net) |
| exa | `community/exa/tools.py` | `EXA_API_KEY`, `EXA_BASE_URL` (default api.exa.ai) | httpx | BLOCKED(key+net) |
| firecrawl | `community/firecrawl/tools.py` | `FIRECRAWL_API_KEY` (+cfg `api_key`) | httpx | BLOCKED(key+net) |
| fastcrw | `community/fastcrw/tools.py` | `CRW_API_KEY`, `CRW_API_URL` (default cloud, self-host override) | httpx; single-binary self-host | BLOCKED(net); key chỉ khi dùng cloud |
| brave | `community/brave/tools.py` | `BRAVE_SEARCH_API_KEY` (+cfg) | httpx, header `X-Subscription-Token` | BLOCKED(key+net) |
| serper | `community/serper/tools.py` | `SERPER_API_KEY`, `SERPER_BASE_URL` (default google.serper.dev) | httpx | BLOCKED(key+net) |
| serply | `community/serply/tools.py` | `SERPLY_API_KEY` | httpx | BLOCKED(key+net) |
| sofya | `community/sofya/tools.py` | `SOFYA_API_KEY` | httpx | BLOCKED(key+net) |
| groundroute | `community/groundroute/tools.py` | `GROUNDROUTE_API_KEY` | httpx (6 engines price-routed) | BLOCKED(key+net) |
| webz | `community/webz/tools.py` | `WEBZ_API_KEY` | httpx (news-only, không phải general web) | BLOCKED(key+net) |
| youcom | `community/youcom/tools.py` | `YDC_API_KEY` optional — không key → keyless endpoint | httpx | OK-offline hình thức; live BLOCKED(net); key optional |
| specstream | `community/specstream/tools.py` | `SPECSTREAM_API_KEY` | httpx | BLOCKED(key+net) |
| tencent_wsa | `community/tencent_wsa/tools.py` | env `_API_KEY_ENV` (Tencent Cloud WSA) | httpx | BLOCKED(key+net) |
| searxng | `community/searxng/` | self-host instance URL | self-host SearxNG | BLOCKED(net/self-host) |
| image_search | `community/image_search/` | theo engine (brave cfg) | httpx | BLOCKED(key+net) |

### 5.2 Fetch / crawl (`web_fetch`)

| Provider | Module | Env key / config | Dependency | BLOCKED gì |
|---|---|---|---|---|
| jina_ai | `community/jina_ai/` (tools+jina_client) | `JINA_API_KEY` optional (keyless free tier OK) | httpx | OK-offline hình thức; live BLOCKED(net); placeholder `your-jina-api-key`→None (tránh 401 oan) |
| exa (fetch) | `community/exa/tools.py:web_fetch_tool` | `EXA_API_KEY` | httpx | BLOCKED(key+net) |
| infoquest (fetch) | `community/infoquest/` | `INFOQUEST_API_KEY`, timeout/navig-timeout | httpx | BLOCKED(key+net) |
| firecrawl (fetch) | `community/firecrawl/` | `FIRECRAWL_API_KEY` | httpx | BLOCKED(key+net) |
| groundroute (fetch) | `community/groundroute/` | `GROUNDROUTE_API_KEY` | httpx | BLOCKED(key+net) |
| fastcrw (fetch) | `community/fastcrw/` | `CRW_API_KEY`/`CRW_API_URL` | self-host binary hoặc cloud | BLOCKED(net) |
| sofya (fetch) | `community/sofya/` | `SOFYA_API_KEY` | httpx | BLOCKED(key+net) |
| unbrowse | `community/unbrowse/tools.py` | `UNBROWSE_API_KEY` | cloud browser (JS pages) | BLOCKED(key+net) |
| crawl4ai | `community/crawl4ai/tools.py` | không key; `base_url` default `http://localhost:11235` | self-hosted headless Chromium server | BLOCKED(self-host: Crawl4AI server chưa chạy) |
| specstream (fetch) | `community/specstream/` | `SPECSTREAM_API_KEY` (cả PDF/Word/Excel) | httpx | BLOCKED(key+net) |
| browserless | `community/browserless/` (tools+client, `redact_secret`) | `BROWSERLESS_TOKEN` | browserless cloud/self-host | BLOCKED(key+net) |
| jsonify | `community/jsonify/tools.py` (`redact_secret`,`reject_url_userinfo`) | URL-based reader | httpx | BLOCKED(net) |
| deepseek (tools) | `community/deepseek/tools.py` | `DEEPSEEK_API_KEY` | httpx | BLOCKED(key+net) |
| browser_automation | `community/browser_automation/` | local browser | playwright/browser | BLOCKED(env: browser) |

### 5.3 Knowledge / retrieval

| Provider | Module | Env key / config | Dependency | BLOCKED gì |
|---|---|---|---|---|
| lightrag | `community/lightrag/` (tools+client, redact+reject_userinfo) | base_url + api_key | LightRAG server/self-host | BLOCKED(self-host/key+net) |
| ragflow | `community/ragflow/` (tools+client, redact+reject_userinfo) | base_url + api_key | RAGFlow server | BLOCKED(self-host/key+net) |
| knowledge `providers.py` + router | `community/knowledge/` | operator allowlist scope | — | BLOCKED(config: chưa allowlist thì retrieval bị chặn — scope narrows, không authorize) |

### 5.4 Sandbox providers (`SandboxProvider`)

| Provider | Module | Env key / config | Dependency | BLOCKED gì |
|---|---|---|---|---|
| local | `sandbox/local/` | không | local runtime | OK (mặc định) |
| aio_sandbox | `community/aio_sandbox/` | `provisioner_api_key`, `environment` ($VAR resolved) | all-in-one-sandbox ≥1.9.3 cho env-bearing `bash.exec` | BLOCKED(self-host image/server) |
| boxd_sandbox | `community/boxd_sandbox/` | `boxd_api_key` / `BOXD_API_KEY` | boxd console key + server | BLOCKED(key+net) |
| boxlite | `community/boxlite/provider.py` | cfg tương tự | boxlite server | BLOCKED(net/self-host) |
| e2b_sandbox | `community/e2b_sandbox/` | `api_key` / `E2B_API_KEY` | `e2b_code_interpreter` SDK + E2B cloud | BLOCKED(key+net+dep) |
| opensandbox | `community/opensandbox/provider.py` | cfg endpoint | opensandbox server | BLOCKED(self-host) |
| vefaas_sandbox | `community/vefaas_sandbox/` (provider+client, redact) | `BYTEPLUS_*` (`your-byteplus-access-key-id/secret`, `app-id`), `BYTEPLUS_VEFAAS_SANDBOX_BASE_URL` | BytePlus veFaaS | BLOCKED(key+net) |
| tenki | `community/tenki/provider.py` | cfg | Tenki infra | BLOCKED(config/net) |

### 5.5 Wizard LLM catalog (`scripts/wizard/providers.py` — 27 entries, `use` → adapter §3.1)

byteplus_agentplan (dola-seed-2.1-turbo/deepseek-v4*/seed-2.0*, `BYTEPLUS_AGENTPLAN_API_KEY`, PatchedChatDeepSeek) · volcengine (doubao-seed-1-8, `VOLCENGINE_API_KEY`) · volcengine_codingplan (doubao-coding/glm-5.2/minimax-m2.7/m3/deepseek-v4/kimi-k2.6/k2.7) · zai (glm-5.3-flash, required-thinking contract, `ZAI_API_KEY`) · openai (gpt-5/4.1/4o) · openai_responses (gpt-5 /responses) · anthropic (claude-sonnet-5-5/opus-4-5, `ANTHROPIC_API_KEY`, budget 4096; sonnet-5-5 omit thinking templates) · deepseek (v4-pro/flash) · google (gemini-2.5-pro/2.0-flash, `GEMINI_API_KEY`, ChatGoogleGenerativeAI) · gemini_openai_gateway · ollama_qwen/gemma (localhost:11434, no key — BLOCKED(local Ollama + pull model)) · mimo (mimo-v2.5-pro/v2*, `MIMO_API_KEY`) · kimi (kimi-k2.5, `MOONSHOT_API_KEY`) · novita (`NOVITA_API_KEY`) · minimax/minimax_cn (M3/M3.1-Flash/M2.7, temp 1.0) · openrouter (`OPENROUTER_API_KEY`) · orcarouter (`ORCAROUTER_API_KEY`) · opper (`OPPER_API_KEY`) · nvidia (`NVIDIA_API_KEY`, NIM) · api_route (`API_ROUTE_API_KEY`) · rapid_mlx (127.0.0.1:8000, `not-required`) · vllm (`VLLM_API_KEY`, localhost:8000) · mindie (localhost:8989, `OPENAI_API_KEY` reuse) · codex (CodexChatModel, `~/.codex/auth.json` — BLOCKED(file login)) · claude_code (ClaudeChatModel, OAuth file/env — BLOCKED(file login)) · other (custom base_url, hỏi thinking).
Tất cả trừ ollama/rapid-mlx/codex-login/claude-login/vllm-local/mindie-local/crawl4ai-local: **BLOCKED(key+net)** trong vét này.

## 6. Env template đối chiếu (`.env.example` ↔ placeholder set)

Search/fetch keys trong cả 2: `SERPER, EXA(+BASE_URL), SERPLY, TAVILY, WEBZ, JINA, INFOQUEST, SOFYA, SPECSTREAM, UNBROWSE, FIRECRAWL, BRAVE_SEARCH_API_KEY, CRW_API_KEY(+CRW_API_URL), GROUNDROUTE, YDC`(youcom, không có trong placeholder set — keyless OK), `TENCENT_*`(wsa), `BROWSERLESS_TOKEN`, `DEEPSEEK_API_KEY`. Model keys: `BYTEPLUS_AGENTPLAN, VOLCENGINE, OPENAI, OPENVIKING, GEMINI, DEEPSEEK, NOVITA, MINIMAX, OPPER, NVIDIA, STEPFUN, VLLM, IMAGE_GENERATION*(+BASE_URL), ZAI?`(wizard dùng `ZAI_API_KEY` — template không liệt kê dòng này trong grep 45 match, cần bổ sung khi chạm wizard). Sandbox: `E2B, BOXD, BYTEPLUS_SECRET/APP_ID/VEFAAS_BASE_URL, PROVISIONER_API_KEY`. OAuth: `CLAUDE_CODE_OAUTH_TOKEN, ANTHROPIC_AUTH_TOKEN, CLAUDE_CODE_CREDENTIALS_PATH, CODEX_AUTH_PATH`. Doctor: web-provider check qua `is_template_placeholder`; model check rule rộng riêng.

## 7. Gap còn lại / đề xuất (không thực hiện trong vét read-only)

1. `ZAI_API_KEY` có trong wizard nhưng mờ trong `.env.example` grep — xác nhận bổ sung nếu đúng thiếu.
2. `YDC_API_KEY` (youcom) vắng trong placeholder set là đúng (keyless), nhưng doctor/wizard cần ghi rõ để không báo thiếu oan.
3. WS12 "1/75" cần đối chiếu lại với bảng §5 (36 dirs) — có thể WS12 đếm theo test-file thay vì provider dir.
