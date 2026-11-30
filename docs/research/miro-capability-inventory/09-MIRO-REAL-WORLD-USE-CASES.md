# 09 — MIRO Real-World Use Cases

Phân loại: **verified** (code + caller + evidence) / **partial** (chạy một phần hoặc gate-blocked) / **chưa tích hợp** (code có, chưa wire) / **chưa thể** (absent).

| # | Use case | Mục tiêu | Capability + flow | Đã có / thiếu | Điều kiện | Khả năng hiện tại | Evidence |
|---|---|---|---|---|---|---|---|
| UC-01 | Giao việc tiếng Việt → quan sát TikTok | user gõ "kiểm tra tài khoản / tìm N video / video đang mở" | CORE-04 → Bridge read → eye evidence → finalize | đã có | Bridge trusted + tab managed + Chrome P20 mở | **verified** (không LLM) | `tasks/service.py:374-457` |
| UC-02 | Autonomous search thu thập N video | tìm keyword không cần tab chỉ định | O→D→A→V + BUG-11 guard + collect retry 3 | đã có | như trên | **verified** | `service.py:771-998` |
| UC-03 | Phân tích video URL → metadata/frames | hiểu nội dung video | research video ephemeral + frames gate | đã có (frames cần yt-dlp + rea-video venv) | tool ngoài + quota 200MB/1800s | **verified** (metadata) / **partial** (frames) | `research/media_provider.py:37-143` |
| UC-04 | So sánh 2 video + findings 3-tier | đối chiếu hiệu năng | compare code-computed + FE epistemic UI | đã có | — | **verified** | `research/service.py:91-109` |
| UC-05 | Research → dựng video → publish Threads dry-run | pipeline content khép kín | to-project → task → studio → publisher → reconcile | đã có (search stub, to-project ít surface) | studio root + media file thật | **partial** | P15 chain |
| UC-06 | Dub video (dịch + TTS + mix + render) | lồng tiếng video | studio 8 steps + translate_mt + TTS | đã có core; STT/NLLB/Demucs/TTS-giọng cần lib/key | ffmpeg + model/key ngoài | **partial** | `studio/pipeline.py`, `translate_mt.py` |
| UC-07 | Đăng Threads thật 1-click | publish production | LivePage composer + ack + reconcile | code-ready, **gate-blocked** (resolver chưa wire) | approval + actor verify + lease + Chrome | **partial** | `adapters/live.py:100-323`; `gateway.py:67-69` |
| UC-08 | Đăng đa kênh (FB/TikTok/IG/YouTube) | mở rộng kênh | adapters + guards | code-ready, gate-blocked; Shopee BLOCKED, freelance UNSUPPORTED | như UC-07 + token ngoài repo (YT) | **partial** | 07-§4 |
| UC-09 | Lên lịch day-plan + auto-defer UNKNOWN | vận hành lịch đăng | ensure/due/pause/reconcile_queue | đã có (Threads-only) | caller ensure | **verified** | `scheduling/schedule.py` |
| UC-10 | Quản trị accounts + verify tab thật | đúng tài khoản đúng thiết bị | connections verify kép + revoke→lease | đã có | tab thật + Profile 20 | **verified** | `connections/service.py:99-126,235-310` |
| UC-11 | Desktop Notepad automation | ghi text app local có gate | act epoch-gated + receipt | đã có (Notepad scope) | agent-desktop binary + Notepad | **verified** (test 15 passed) | `desktop/act.py`, `routers/desktop.py` |
| UC-12 | Giám sát + dừng khẩn cấp + duyệt đăng | human control | stop 2 pha, approve/revoke, events/journal | đã có | — | **verified** | 11-§5/§6 |
| UC-13 | AI tự lên kế hoạch + gọi tools | agent tự chủ | `agent/` loop | mồ côi, chưa wire | quyết định product | **chưa tích hợp** | 05 |
| UC-14 | Workflow DAG tự chạy | automation tổng quát | Workflow Studio FE | BE engine absent | xây executor + store | **chưa thể** | 06 |
| UC-15 | Chatbot nhớ hội thoại + KB | assistant dài hạn | conversation/KB/embeddings | absent | thiết kế mới | **chưa thể** | 10-D12–D13 ❌ |
| UC-16 | Sinh ảnh/video bằng AI nội bộ | generation | diffusion nội bộ | absent + DENY có chủ ý | policy + engine ngoài | **chưa thể** (đúng ý đồ) | `media_intel:56-58,737-747` |
| UC-17 | Webhook/notify/MCP/plugin | tích hợp ngoài | webhook/MCP-server/plugin | absent | thêm router | **chưa thể** | 07-§10 |
| UC-18 | Multi-user + RBAC + approval bền | vận hành team | login/RBAC/persist approval | absent (RAM-only, no authN) | thiết kế auth + store | **chưa thể** | 11-§14 |

**Reconciliation append (không đổi UC-01…18):** UC-19 Library read-only API (B1-LIB-01…07, verified-code, baseline B1) · UC-20 Library full CRUD scoped (B2-LIB-08…15, verified-code, baseline B2) · UC-21 Conversation + AI provider chat có budget (B3-CONV/SET/LLM, nhánh-riêng B3, pending verification, CHƯA integrated canonical). UC-15 cập nhật: absent ở canonical B0, P0/P1 có trên B3 (partial-nhánh-riêng).
