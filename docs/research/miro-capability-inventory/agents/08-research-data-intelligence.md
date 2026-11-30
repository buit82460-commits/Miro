# Subagent 08 — Research, Data Intelligence & Discovery

- Repo root: `C:\Miro`, Branch: `ui/port-prototype-v2`, HEAD: `85bc426780c66887c518fdb241b19b0545dd73a4`
- Phạm vi: `apps/backend/src/miro/research/`, `apps/web/src/app/research/`, `repos/trend-opportunity-radar/` (tham khảo), `repos/rea/` (tham khảo)
- Nguyên tắc: chỉ đọc source trực tiếp; mọi tuyên bố có Source Evidence. Phân biệt capability **tích hợp trong Miro** vs **tham khảo ngoài** vs **tool mặc định của model (websearch/webfetch)** — hai tool sau KHÔNG phải capability của Miro.

## 01 — Web Search (tìm kiếm web mở)

- **Trạng thái Miro: STUB / chưa có backend thật.** `service.NullProvider.search()` trả `[]` rỗng trung thực (`apps/backend/src/miro/research/service.py:26-31`).
- FE gắn nhãn trung thực: mode `web_search` hiển thị `NullProvider (Local Fallback)` tone warning (`apps/web/src/features/research/ResearchPage.tsx:132-139`).
- Luồng gọi: `useResearchSearch` → `ResearchService.search` → `POST /api/research/search` (BFF passthrough) → BE `POST /research/search` (`apps/web/src/hooks/data/useMiro.ts:79-80`, `apps/web/src/lib/services/miro.service.ts:76-77`, `apps/web/src/app/api/research/search/route.ts`, `apps/backend/src/miro/research/router.py:26-28`).
- Model `SearchRequest(query 1–500 ký tự, limit 1–50)` (`apps/backend/src/miro/research/models.py:31-35`).
- **Tham khảo ngoài (KHÔNG tích hợp):** `repos/trend-opportunity-radar` là skill độc lập (CLI `scripts/trend_radar.py start/resume`, preflight adapter, receipt `.trend-radar-receipts/`) — xem `skills/trend-opportunity-radar/SKILL.md:47-77`. Không có import/call nào từ `apps/` sang repo này.
- **Adapter ported:** `apps/backend/src/miro/integrations/agent_reach.py` — search ghim backend `exa`, read ghim `jina`, chạy subprocess cô lập (`:1-15`). Đây là adapter kênh web duy nhất có backend thật được đặt tên trong source; mức độ đấu dây vào research router cần Reader khác xác minh (router hiện tại chỉ dùng `app.state.research_provider`).

## 02 — URL Reader (đọc trang / tài liệu / INCI)

- BE: `POST /research/read` → `service.read_url(provider, url)` → `SourcedResult(kind="read")` (`apps/backend/src/miro/research/router.py:31-33`, `service.py:55-60`).
- NullProvider trả `{title:"", text:"", note:"no provider configured"}` — trung thực, không bịa (`service.py:32-34`).
- Agent Reach: `ReadUrlRequest(url, max_content_chars ≤100000)` → backend `jina` (`agent_reach.py:38-41`, `:10`).
- FE: mode `url_reader` (adapter label `miro/research/url_reader.py` — label scenario, file này không tồn tại trong BE; BE thật đi qua `POST /research/read`), nút "Đọc URL (BE)" (`ResearchPage.tsx:122-131`, `:640-641`).
- Giới hạn: chưa thấy trích xuất structured (heading/table/OCR tài liệu) trong research module — đọc INCI trong scenario là dữ liệu mẫu FE.

## 03 — Channel / Creator Research (kênh & KOL)

- BE: `POST /research/channel` → `service.analyze_channel` → `SourcedResult(kind="channel")`, đếm `frames_analyzed` từng video, evidence chung `metadata_only` trừ khi TẤT CẢ video có frames (`service.py:63-76`).
- `ChannelRequest(channel_url, max_videos 1–50)` (`models.py:45-48`).
- MediaIntelProvider trung thực trả rỗng cho channel (`media_provider.py:177-179`) — provider này chỉ giải quyết `video_detail`.
- FE: 2 mode `tiktok_discovery` + `creator_research` đều dispatch sang `researchChannel.mutateAsync` (`ResearchPage.tsx:294-303`); mode label REA-MẮT Live Tab là dữ liệu scenario KANS 377, không phải BE live.
- Mắt đọc duy nhất trong Miro: `apps/backend/src/miro/eye/` chỉ có `threads.py`, `freelance.py` — **không có eye collector TikTok** trong Miro; label `miro/eye/tiktok_collector.py` trong FE (`ResearchPage.tsx:110`) là scenario text, file không tồn tại.

## 04 — Video Research (phân tích video đơn)

- BE: `POST /research/video` → `service.analyze_video(url, include_frames)`; evidence = `frames_analyzed` chỉ khi provider báo `frames_analyzed=True` (`service.py:79-88`). Quy ước anti-bịa: `include_frames=True` mà provider không phân tích frames vẫn trả `metadata_only`.
- Backend thật duy nhất: `MediaIntelProvider.video_detail` (`media_provider.py:181-197`): `include_frames=False` → chỉ `fetch_metadata` (yt-dlp `--skip-download`); `True` → `analyze_ephemeral` (tải ≤360p/200MB/30ph → `mi.analyze_native` → xóa sạch temp) (`media_provider.py:37-61`, `:90-143`).
- Công tắc BE: `apps/backend/src/miro/main.py:143-146` — mặc định `NullProvider()`, thử import `MediaIntelProvider` nếu được.
- FE: mode `video_research` gọi `researchVideo` với `includeFrames: true` (`ResearchPage.tsx:275-282`).
- Đa phương thức E2E: `run_multimodal_task` — Gateway `read_via_eye` → đối chiếu URL chống spoofing → `analyze_ephemeral` → `build_agent_text`/`summarize_for_agent` (`multimodal.py:132-191`, `verify_media_url_against_eye:30-45`).

## 05 — Source Comparison (đối chiếu 2 nguồn)

- BE: `POST /research/compare` → `service.compare` — delta **code-computed, 0 LLM**: `play_count/digg_count/comment_count/duration` cặp `[a, b]` (`service.py:91-109`).
- `CompareRequest(url_a, url_b, include_frames)` (`models.py:59-63`).
- FE: mode `source_comparison` lấy 2 URL đầu của session (`ResearchPage.tsx:283-293`); card UI KOL-vs-Brand 3 chiều là scenario mẫu, BE chỉ trả delta số liệu thô.
- Tham khảo: trend-radar có `generate_platform_comparison.py` + `merge_*_snapshots.py` (so sánh cross-platform/cross-snapshot đã hoàn thành) — ngoài Miro runtime.

## 06 — Trend Discovery (trinh sát trend)

- **Trong Miro: chỉ khung UI + nhãn, không có engine trend.** FE có "Trend Opportunity Radar" 4 chỉ số độc lập (Observed Heat / Evidence Confidence / Opportunity Hypothesis / Actual Business Outcome) + luật cứng "Cấm đánh đồng Trend Score với Doanh thu" (`ResearchPage.tsx:1007-1048`, `:945`).
- Phát hiện trend trong scenario FE là dữ liệu mẫu `kans377-scenario` (15 video KOL), không qua thu thập live.
- **Tham khảo:** `repos/trend-opportunity-radar/skills/trend-opportunity-radar/scripts/` — 60+ script pipeline: `orchestrate_collection.py`, `normalize_signals.py`, `generate_opportunities.py`, `monitoring.py`, `collection_pacing.py`, platform capture `run_*_capture.py` + parser `parse_*` (tiktok/x/xhs/youtube/reddit/instagram/facebook/dokobot). Tích hợp vào Miro = 0 (không import, không adapter đăng ký).

## 07 — Opportunity Analysis (phân tích cơ hội)

- Miro BE: không có scorer/opportunity model nào trong `research/` — không tồn tại file `synthesizer.py` mà FE label (`ResearchPage.tsx:118`, adapterName `miro/research/synthesizer.py` là scenario text).
- FE thể hiện opportunity ở dạng `opportunityHypothesis` + nhãn `Hypothesis` bắt buộc trong phân loại 3 cấp (`ResearchPage.tsx:1029-1037`).
- Tham khảo: `generate_opportunities.py`, `decision_profiles.py`, `profile_decisions.py`, `validate_decision_profiles.py` trong trend-radar — pipeline decision-study hoàn chỉnh nhưng ngoài Miro.

## 08 — Competitor / Creator Comparison (đối thủ, KOL pattern)

- Miro BE: chỉ `compare` 2 video (mục 05). Không có profile competitor, không scoring KOL.
- FE scenario: phân nhóm KOL 3 nhóm (Beauty Reviewer 47% / Brand Showcase 33% / Da liễu 20%) + sampling N=15 + tiêu chí loại trừ re-up (`ResearchPage.tsx:826-860`). Đây là nội dung mẫu, không phải capability tính toán.
- Tham khảo: trend-radar `generate_profile_report.py`, `generate_instagram_account_report.py`, `compile_research_context.py` — báo cáo hồ sơ đối thủ/audience ngoài Miro.

## 09 — Audience / Sentiment / Comment Intelligence

- Miro BE research: không có comment pipeline (delta compare có `comment_count` nhưng chỉ là số đếm metadata, không phân tích nội dung).
- **Tham khảo:** trend-radar `run_tiktok_comment_enrichment.py`, `derive_comment_demand_topics.py`, `comment_prominence.py`, `prepare_comment_review.py`/`apply_comment_review.py` (semantic review bình luận) — ngoài Miro.
- Kết luận: Miro hiện không có capability sentiment/comment analysis tích hợp.

## 10 — Aggregation & Synthesis (tổng hợp đa nguồn)

- Miro BE: `SourcedResult` là envelope tổng hợp tối thiểu (`kind/summary/items/sources/fetched_at/evidence`, `models.py:20-28`) — mọi op đều trả cùng contract, FE render panel "Kết quả BE thật" thống nhất (`ResearchPage.tsx:648-676`).
- `summarize_for_agent(result, max_chars=4000)` trong `media_intel/__init__.py:1343` — hàm tóm tắt media breakdown cho agent tiêu thụ; được `build_agent_text` ưu tiên (`multimodal.py:55-60`).
- Tham khảo: trend-radar `normalize_signals.py` + `merge_*_snapshots.py` + `calculate_evidence_index.py` — chuẩn hóa/tổng hợp tín hiệu cross-platform, ngoài Miro.

## 11 — Structured Extraction (trích xuất có cấu trúc)

- Có thật trong Miro (qua media_intel, không phải research BE thuần): `analyze_native` trả breakdown `{shots, summary{verdict, production_mix}, videomd_path, file_sha256, provenance}`; `analyze_ephemeral` rút gọn thành shots `{index,start,end,label,deterministic,evidence:"rea-video-native"}` (`media_provider.py:111-143`).
- `check_media_evidence(result)` gate phân biệt evidence level (`media_intel/__init__.py:1069`, gọi tại `media_provider.py:107`).
- `_video_duration_s`: lấy duration video (metadata → max shot end), tách khỏi wall-clock (`multimodal.py:98-129`).
- Chưa có: OCR text output, transcript/ASR structured, INCI table parse trong BE (OCR/Stems chỉ là label scenario FE).

## 12 — Evidence, Provenance & Epistemic Honesty

- Hai provenance tách cứng: `"rea-eye"` (browser observation) vs `"media-analysis"` (hiểu nội dung, KHÔNG phải Evidence ghi; Gateway từ chối lúc runtime) — `multimodal.py:11-16`, `media_intel/__init__.py:1-11`, `PROVENANCE="media-analysis"` (`:25`).
- `EvidenceLevel = "metadata_only" | "frames_analyzed"` trên mọi `SourcedResult` (`models.py:13`).
- FE thực thi 3-tier epistemic: Observation (E02-OBS) / Inference (E02-INF) / Hypothesis (E02-HYP) + filter pills + counterevidence bắt buộc + limitations (`ResearchPage.tsx:318-338`, `:956-975`, `:1058-1082`, `:1101-1121`).
- SHA-256 trace: `sha256_file`, `file_sha256` trong kết quả; FE hiển thị hash rút gọn khi lưu Library (`media_intel/__init__.py:77-80`, `ResearchPage.tsx:769-773`).

## 13 — Handoff Research → Project (to-project)

- BE: `POST /research/to-project` (202) → `task_service.submit(TaskSubmitRequest(message="Dựng từ nguồn: ...", videos=[TaskVideo(source=...)])` → auto-run nếu queued; thiếu task_service → 503 envelope `TASK_SERVICE_UNAVAILABLE` (`router.py:51-71`).
- `ToProjectRequest(request_id pattern ^[A-Za-z0-9_-]{1,80}$, title ≤100, transcript ≤50000)` (`models.py:66-72`).
- FE: nút "Dựng từ nguồn (BE to-project)" + BFF passthrough `app/api/research/to-project/route.ts` (`ResearchPage.tsx:679-711`).

## 14 — Batch & Sequential Pipeline (xử lý hàng loạt)

- `analyze_batch(urls, max_batch=40)` tuần tự, lỗi 1 video không dừng loạt (`media_provider.py:146-160`); `run_multimodal_batch` tuần tự, `max_batch=10` (`multimodal.py:194-217`).
- Quota/admission: `max_filesize 200MB`, `max_duration 1800s` từ chối trước tải (`media_provider.py:24-27`, `:64-87`).
- Temp lifecycle: `TemporaryDirectory` tự xóa video+keyframes+analysis.json, chỉ giữ dict nhẹ (`media_provider.py:90-99`).
- Tham khảo: trend-radar `resume` state-machine + `prove_collection_route.py` + receipts bất biến — mô hình batch có kiểm soát mà Miro chưa có.

## 15 — Reporting & Workspace UI (báo cáo, không gian làm việc)

- Routes: `/research` + `/research/[researchId]` → `ResearchPage` (`apps/web/src/app/research/page.tsx`, `[researchId]/page.tsx`).
- 10 components workbench: Question, Search Strategy, Source Collection, Sampling, Comparison, Findings+Radar, Counterevidence, Evidence Confidence, Limitations, Report+Handoff (`ResearchPage.tsx:512-1125+`).
- BFF: 6 route passthrough `app/api/research/{search,read,channel,video,compare,to-project}` (`grep apps/web/src/app/api` — 12 match).
- Service FE: `ResearchService.{search,read,channel,video,compare,toProject}` + `MediaIntelService.analyzeVideo` (`miro.service.ts:62-116`).
- Edge states: loading (Gateway scan), empty, fail-closed BE-down giữ scenario (`ResearchPage.tsx:429-451`, `:712` comment FE-INT-D).

## Capability Inventory (tích hợp Miro — đã xác minh source)

| # | Capability | BE source | FE source | Trạng thái |
|---|-----------|-----------|-----------|------------|
| R-01 | Web search stub | `research/service.py:26-31` ([]) | `ResearchPage.tsx:132-139` (NullProvider label) | Stub trung thực |
| R-02 | URL read | `research/router.py:31-33`, `service.py:55-60` | `useResearchRead`, `…/api/research/read/route.ts` | Có, stub khi Null |
| R-03 | Channel analysis | `service.py:63-76` | `useResearchChannel` | Có (metadata) |
| R-04 | Video analysis + frames gate | `service.py:79-88`, `media_provider.py:181-197` | `useResearchVideo` | Có; frames thật cần yt-dlp + rea-video venv |
| R-05 | 2-video compare (0 LLM) | `service.py:91-109` | `useResearchCompare` | Có |
| R-06 | Ephemeral media pipeline | `media_provider.py:90-143` | qua R-04 | Có (điều kiện tool ngoài) |
| R-07 | Multimodal E2E + anti-spoof | `multimodal.py:132-191` | — (chưa thấy FE gọi trực tiếp) | Có BE, chưa lộ FE |
| R-08 | Structured shots/verdict/sha | `media_provider.py:111-143`, `media_intel:1343` | panel BE result | Có |
| R-09 | Batch tuần tự + quota | `media_provider.py:146-160`, `multimodal.py:194-217` | — | Có |
| R-10 | Evidence/provenance 2-track | `models.py:13`, `media_intel:25` | E02 badges, filters | Có |
| R-11 | to-project handoff | `router.py:51-71` | `useResearchToProject` | Có (cần task_service) |
| R-12 | Agent Reach web adapter (exa/jina) | `integrations/agent_reach.py:1-60` | — | Ported; đấu dây vào research chưa xác minh |
| REF-01 | Trend radar full pipeline | `repos/trend-opportunity-radar/skills/…/scripts/` (60+ file) | — | **Tham khảo, KHÔNG tích hợp** |
| REF-02 | REA reverse-engineering | `repos/rea/` | — | **Tham khảo, KHÔNG tích hợp** |
| MODEL-01 | websearch/webfetch | tool mặc định của model | — | **Không phải capability Miro** |

## Coverage Report

- **Bao phủ tốt (BE+FE+BFF):** R-02, R-03, R-04, R-05, R-11 — 6 op research khép kín qua BFF passthrough, fail-closed khi BE down.
- **Bao phủ một phần:** R-01 (stub), R-07 (BE có, FE chưa gọi), R-12 (adapter tồn tại, wiring chưa rõ — cần Reader xác minh `main.py` có đăng ký Agent Reach vào research_provider không; hiện tại chỉ thấy Null/MediaIntel tại `main.py:143-146`).
- **Khoảng trống thật:** (a) không có web-search backend đấu vào `/research/search`; (b) không có eye collector TikTok trong `miro/eye/` (chỉ threads/freelance); (c) không có synthesizer/scorer opportunity trong BE (label FE là scenario text); (d) không có sentiment/comment pipeline; (e) trend-opportunity-radar và REA là repo tham khảo độc lập, 0 import từ `apps/`.
- **Rủi ro nhãn mác:** FE `SEARCH_MODES` gán adapterName `read_via_eye (Profile 20)`, `miro/eye/tiktok_collector.py`, `miro/research/synthesizer.py`, `miro/research/url_reader.py` — các file sau không tồn tại trong BE; đây là text scenario KANS 377, Reader/FE cần đối chiếu trước khi coi là capability.
- Đề xuất quy trình lớn có thể ghép từ capability nhỏ: Search stub → (khi có backend) Channel list → Video ephemeral analysis → Compare delta → Findings 3-tier → to-project — chuỗi này đã có đủ contract BE/FE, chỉ thiếu backend search/discovery thật ở đầu vào.
