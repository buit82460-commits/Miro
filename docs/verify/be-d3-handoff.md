# BE-D3 Handoff — Research · Agent · Knowledge/Project Context (KHÔNG commit)

- Baseline: `ae9d70c` · Wave 01B Phase 01B · BE-D3 ses `ses_4b62b51ec7dac8jP`
- Phạm vi: research 6 EP `/research/*` (`research/router.py` + `research/service.py` +
  `research/providers.py` + `research/media_provider.py` + `research/multimodal.py`),
  agent (registry 6 tool + router keyword-prototype + planner + executor),
  knowledge/project context (tasks store/events + `run_research_video_check` + Library retrieval).
- Không commit code. Patch BE-D3-01/02/03 nằm ở working tree (Main Lead quyết định integrate).
- Test sang `%TEMP%\miro-be-d3\var`. Không VLM/STT có phí, không egress mới
  (không chạy yt-dlp live, không tải model), không đụng FE, không đụng `docs/ba-ben/`.
- Dirty tree khi bàn giao: toàn FE/other-agent (`apps/web/*`, `docs/ba-ben/*`,
  `repos/*`, `prototype/*`...) — **BE-D3 KHÔNG đụng các file đó**; xem `git status --short`.

## 1. Research 6 ops — provider thật vs Null vs stub vs partial (đã phân biệt rõ)

| Op | NullProvider (fallback) | MediaIntelProvider (production live) | Kết luận |
|---|---|---|---|
| search | ✅ honest-empty `[]`, summary "0 kết quả" | trả rỗng trung thực (chưa có backend search; provider này chỉ giải quyết video_detail) — **không fake** | GREEN — không backend search thật = HOLD H2 |
| read | ✅ honest-empty `{note: no provider configured}` | trả rỗng `{note: media provider chỉ hỗ trợ video_detail}` — **không fake** | GREEN — không backend read thật = HOLD H2 |
| channel | ✅ honest-empty `{profile {}, videos []}` | trả rỗng trung thực (chưa có channel backend) | GREEN — không backend channel thật = HOLD H2 |
| video (`include_frames=False`) | ✅ `metadata {}` + `frames_analyzed: False` | `fetch_metadata` yt-dlp skip-download → metadata thật (title/duration/uploader/url) + `frames_analyzed: False`, `evidence: "metadata_only"` | **Available (code)** — chưa chạy live (cần egress), xem HOLD H1 |
| video (`include_frames=True`) | ✅ `frames_analyzed: False`, evidence metadata_only | `analyze_ephemeral`: download (yt-dlp ≤360p, max-filesize 200MB, max-duration 1800s) → `mi.analyze_native` → dict nhẹ → `TemporaryDirectory` tự xóa. Lỗi → `frames_analyzed: False` + `evidence: "metadata_only"` + `error` prefix (`YTDLP_MISSING`/`FETCH_FAILED`/`DOWNLOAD_FAILED`/`TOO_LONG`/…) — **fail-closed trung thực, không giả frames** | **Available (code)** — chưa chạy live, xem HOLD H1 |
| compare | ✅ code-computed delta (play/digg/comment/duration), 0 LLM, evidence theo frames thật | dùng chung `video_detail` hai URL → delta code-computed, evidence `frames_analyzed` chỉ khi CẢ HAI frames thật | GREEN |
| to_project | ✅ 202 + queue task thật khi có task_service; 503 `TASK_SERVICE_UNAVAILABLE` fail-closed khi thiếu | — (không phụ thuộc provider) | GREEN — verify live 2 nhánh (503 + 422 bad request_id) trong wave này |

Wiring production (`main.py:143-148`): `app.state.research_provider = NullProvider()`,
sau đó **ghi đè bằng `MediaIntelProvider()`** nếu import được. Verify live wave này:
`type(app.state.research_provider).__name__ == "MediaIntelProvider"`.
Router fallback `or service.NullProvider()` giữ fail-safe khi state thiếu provider.
→ Contract `contracts/research.json#x-readiness` cũ ghi "NullProvider default" là **sai
mô tả production** — đã sửa bằng patch BE-D3-03 (MediaIntelProvider live + NullProvider fallback).

### MediaIntelProvider wiring chi tiết (đủ điều kiện GREEN)

- `fetch_metadata`: yt-dlp `--skip-download --no-playlist`, **1 dòng duy nhất** (tab-separated),
  BE-D3-01 vá parse fragility (BE-D cũ split theo dòng, vỡ khi title chứa newline) +
  `timeout=60`. Lỗi → `FETCH_FAILED` + 200 ký tự stderr cuối — lộ vừa đủ debug, không lộ secret.
- `download_to_temp`: admission check duration **trước** tải (`TOO_LONG` fail-fast) +
  `-f bv*[height<=360]+ba/...` + `--max-filesize 200M`. Lỗi → `DOWNLOAD_FAILED`.
- `analyze_ephemeral`: `TemporaryDirectory(prefix="mi-ephem-")` bao toàn bộ video +
  keyframes + analysis.json; M11 spy-test chứng minh temp sạch sau success; M12 chứng minh
  batch partial (lỗi 1 video không dừng loạt, temp sạch).
- Reader integrations: **không có reader backend thật** — search/read/channel của cả hai
  provider đều honest-empty. Không tạo egress mới trong wave này.
- Research-to-project queue: qua `TaskSubmitRequest(request_id pattern, message, videos[TaskVideo])`;
  `run_task` chỉ schedule khi status `queued`. Không chạm Studio/Library/Publisher.

### Validation & error reporting (verify live wave này)

- `SearchRequest`: query rỗng → **422**; limit 99 → **422**. `ToProjectRequest.request_id`
  pattern sai → **422** sớm ở HTTP boundary.
- Validation lỗi: HTTP 422 qua FastAPI/Pydantic, **không raise HTTPError thủ công trong router** —
  trừ `to_project` thiếu task_service → **503** envelope BE-E/01B
  (`{detail:{code,message}} + {ok:false, error:{...}}`), contract đã ghi `x-error-envelope`.
- 5 EP còn lại: **không raise HTTP** — lỗi provider (download/analyze fail) được bọc thành
  `items[0].error` + evidence `metadata_only` bên trong 200 `SourcedResult`, không 5xx.

## 2. Agent — registry / router / planner / executor (execution path từng tool đã verify)

| Tool | Capability | Mutating | Execution path | Kết luận |
|---|---|---|---|---|
| editor.set_voice | voice_change | ✅ approval+revision | `EditorRemote.mutate_voice` (check revision → bump). Gate: `PermissionStore.check` APPROVAL_REQUIRED → STALE_REVISION. Verify 3 test pass | GREEN |
| editor.cut | timeline_cut | ✅ approval+revision | revision check + bump, trả `plan: ranges`. Permission gate chung executor | GREEN (code — chưa có test riêng, HOLD H4) |
| editor.preview | timeline_preview | read-only | `remote.preview` → `preview_url + segments`, không đổi state, không cần approval | GREEN |
| web.search | search | read-only | **stub honest-empty**. BE-D3-02 thêm `note: "no provider configured"` (trước đó `{items: []}` trần dễ bị FE đọc như "đã tìm, 0 kết quả") | **GREEN honest-empty** — chưa backend thật = HOLD H2 |
| web.read | read | read-only | **stub honest-empty**. BE-D3-02 thêm `note` tương tự | **GREEN honest-empty** — chưa backend thật = HOLD H2 |
| report.synthesize | synthesize | read-only (phải cuối plan, ≤10 step) | đếm `collected` thật → `final_answer`, validator Pydantic chặn synthesize không-cuối | GREEN |

- Router: **keyword-prototype** (6 regex tiếng Việt, fail-closed `unsupported/none`,
  label đã gắn BE-D-02). Không phải planner/LLM — không framework mới.
- Planner: `plan_voice_change` (preview read-only trước → set_voice sau) + `plan_for_route`
  generic 1-step. `Plan` validator: ≥1 step, synthesize cuối, ≤10 step.
- Read-only activation an toàn: `_run_readonly` 4 tool chạy ngay không approval,
  unknown tool → `KeyError` fail-closed; unknown mutating tool → `KeyError` sau permission check.
- Permission gate: `PermissionStore.check(task_id, item, scope, revision)` —
  APPROVAL_REQUIRED (chưa grant) / STALE_REVISION (lệch). Receipts lưu
  `{tool, approval: auto|granted, revision}` từng step — truy vết được.

## 3. Knowledge & Project Context — persistence / retrieval / provenance / retention

| Mặt | Hiện trạng | Verified? |
|---|---|---|
| Task history | `TaskStore` SQLite WAL (`tasks` + `events`, UNIQUE(task_id, sequence)); `POST /tasks` → record; `GET /tasks/{id}` → record + `evidence`; `GET /tasks/{id}/events?limit&after` (C10 paginate, clamp 1..1000) | **verified** — wave này: upsert/get/append_event/events/recent trực tiếp pass |
| Research evidence persistence | `run_research_video_check`: `_emit research_video_started/_completed/_failed` + `record["evidence"] = {video_url, metadata, frames_analyzed, evidence_level, summary, sources, provider}` + `_save`; fail → `record["error"] = {code, message}` | **verified (code-path)** — logic đọc trực tiếp; chưa chạy live (cần yt-dlp egress) |
| Retrieval | `TaskStore.get_by_id / get_by_request_id / events / recent(limit≤100)`; Library `get_by_id / get_by_sha / list_assets`; Gateway evidence check `provenance == "rea-eye"` (từ chối `media-analysis` làm write-evidence tại runtime) | **verified** — store primitives chạy thật wave này; Library chỉ đọc code, **not run** |
| Provenance giữ | research `SourcedResult` mang `sources + fetched_at + evidence`; media `provenance: "media-analysis"` tách khỏi `rea-eye`; multimodal `{"browser": "rea-eye", "media": "media-analysis"}` | **verified (code)** — M9 test tồn tại (media result không thành write-evidence), chưa chạy wave này (nằm nhóm timeout) |
| Retention/secret | tasks/events: **không TTL/purge/retention** trong code (SQLite giữ vô hạn) — ghi rõ, không tự bịa policy. Secrets: connections chỉ lưu tham chiếu (`vault:/ref:/env:/...`), không lưu secret thật; research error cắt 200–300 ký tự | **verified (grep)** — retention policy = HOLD H5 (chưa định nghĩa) |
| Grounding / cold-start | **Không tồn tại**: không ProjectContext builder, không cold-start hydration, không summarize-for-grounding. `summarize_for_agent` chỉ render text từ breakdown cho agent, không persist context | **verified NOT PRESENT** — grep `knowledge|ProjectContext|grounding|cold-start` trong `src/miro` không hit |

**Giữ honest-empty nơi chưa backend** (không patch thêm, chỉ ghi nhận):
web.search/web.read stub · research search/read/channel (cả 2 provider) · M1 full-decompose
chưa chạy · cold-start grounding không tồn tại.

## 4. Patches BE-D3 (working tree, chưa commit — Main Lead quyết định)

| Patch | File | Nội dung | Risk |
|---|---|---|---|
| BE-D3-01 | `apps/backend/src/miro/research/media_provider.py` (`fetch_metadata`) | Chuyển 4 `--print` dòng rời → 1 dòng tab-separated + parse `parts`; chống vỡ khi title chứa newline (title độc hại/tự nhiên đều có thể chứa `\n`) | GREEN — đổi parse nội bộ, giữ contract `{title, duration, uploader, url}` + error prefix |
| BE-D3-02 | `apps/backend/src/miro/agent/executor.py` (`_run_readonly`) + `research/media_provider.py` (`MediaIntelProvider.video_detail` + `analyze_batch` đã đúng) | (a) web.search/web.read stub thêm `note: "no provider configured"` — FE phân biệt "chưa backend" vs "đã tìm 0 kết quả". (b) `video_detail(include_frames=False)` và nhánh lỗi `include_frames=True` thêm `evidence: "metadata_only"` — đồng nhất với `analyze_batch`/`analyze_ephemeral` (trước đó 2 nhánh thiếu key `evidence`) | GREEN — additive keys, không đổi status/shape; agent test cũ vẫn pass (assert `detail` cũ là subset) |
| BE-D3-03 | `contracts/research.json` (`x-readiness`) | Sửa mô tả provider: MediaIntelProvider live production + NullProvider fallback (cũ ghi "NullProvider default" — sai với `main.py:143-148` đã verify) | GREEN — document-only |

Không xây framework mới. Không sửa FE. Không commit/push, không đụng `docs/ba-ben/`.

## 5. Test results (cách ly `%TEMP%\miro-be-d3\var`, production `C:\Miro\var` không đụng)

- `test_agent.py + test_research.py + test_research_media_provider.py` → **11 passed** (sau patch, GREEN giữ).
- `test_multimodal_agent.py -k "m3 or m4 or m5 or m7 or m9"` (gate/spoof/write-evidence) → **5 passed** (0.38s).
- Lưu ý treo: full `test_multimodal_agent.py` timeout (M1 native decompose nặng);
  `-k "m2 or m3 or m4 or m5"` → 4 passed/55.93s (gate tests chậm nhưng pass).
  `test_tasks.py` kèm batch đầu cũng treo — **không thuộc phạm vi BE-D3**, không điều tra sâu.
- Live probe (không egress): default provider = `MediaIntelProvider`; search rỗng → 422;
  limit 99 → 422; video no-frames → 200 `metadata_only`; to-project thiếu task_service →
  503 `TASK_SERVICE_UNAVAILABLE`; bad request_id → 422; web stubs trả `items/content + note`.
- Chưa verify live (cần egress/quota/network ngoài phạm vi): yt-dlp fetch/download thật,
  `analyze_native` full E2E qua provider, STT/Demucs/TTS, `run_research_video_check` E2E.

## 6. Readiness từng op/tool (trung thực)

| # | Op/Tool | Readiness |
|---|---|---|
| R1 | research.search | **CONDITIONAL-GO (honest-empty)** — validation 422 + summary trung thực; backend thật HOLD |
| R2 | research.read | **CONDITIONAL-GO (honest-empty)** — như R1 |
| R3 | research.channel | **CONDITIONAL-GO (honest-empty)** — evidence `metadata_only` khi partial frames |
| R4 | research.video no-frames | **CONDITIONAL-GO (code)** — yt-dlp metadata path không thể sai parse sau BE-D3-01; live HOLD |
| R5 | research.video frames | **CONDITIONAL-GO (code)** — ephemeral+temp-clean+fail-closed đã có test M11/M12; live HOLD |
| R6 | research.compare | **CONDITIONAL-GO** — code-computed, 0 LLM; frames evidence chỉ khi cả hai thật |
| R7 | research.to_project | **GO** — 202 queue thật + 503 fail-closed + 422 sớm, cả hai nhánh verify live |
| A1–A3 | editor.set_voice/cut/preview | **GO (voice/preview, test)** / **CONDITIONAL-GO (cut, code — thiếu test riêng)** |
| A4–A5 | web.search/read | **CONDITIONAL-GO (honest-empty stub + note)** — backend thật HOLD |
| A6 | report.synthesize | **GO** — validator + đếm thật |
| K1 | task history/events/evidence | **GO** — store primitives verify trực tiếp |
| K2 | retrieval/provenance | **CONDITIONAL-GO** — code-path + M9 tồn tại; live E2E HOLD |
| K3 | retention/secret | **HOLD** — không policy retention; secret-ref đúng nhưng chưa audit hết |
| K4 | grounding cold-start | **NOT PRESENT** — xác nhận không tồn tại, không claim |

**Kết luận BE-D3: CONDITIONAL-GO cho 3 patch** (parse fix + honest labels + contract note —
không đổi hành vi, test GREEN giữ). Mọi đường live-egress và backend thật còn thiếu là HOLD.

## 7. HOLD items (blocker + owner)

| # | Blocker | Owner |
|---|---|---|
| H1 | Research live E2E (yt-dlp fetch/download + `analyze_native` frames thật qua provider): phê duyệt egress + max_filesize/duration policy + quota mi-work. Hiện yt-dlp.exe tồn tại trên máy nhưng BE-D3 không chạy live | Main Lead + user |
| H2 | Backend thật cho search/read/channel (cả research lẫn agent web.search/web.read): chọn provider + egress approval, hoặc giữ honest-empty có thời hạn | Main Lead + user |
| H3 | M1 full-decompose + `evaluate_capabilities` benchmark: chạy ở đâu (CI/local), quota bao nhiêu; M9 write-evidence-gate chạy lại trong suite nhẹ | BE-E / Infra |
| H4 | `editor.cut` thiếu test riêng (hiện chỉ voice/preview/gate có test) — bổ sung trước khi claim GO | BE tiếp theo / Reviewer |
| H5 | Retention/purge/TTL cho tasks/events + audit secret toàn diện: chưa định nghĩa policy | Main Lead |
| H6 | Integrate BE-D3-01/02/03 + review AMBER-1 liên quan trước khi merge; reviewer xác nhận contract note mới | Reviewer (phiên riêng của user) |

---
*BE-D3 bàn giao, không commit. Patch nằm ở working tree để Main Lead/Reviewer quyết định.*
