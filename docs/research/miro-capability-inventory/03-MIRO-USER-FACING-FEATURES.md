# 03 — MIRO User-Facing Features

- Baseline `ui/port-prototype-v2` @ `85bc4267`. Phân loại: **BE-first (thật)** = handler gọi `/api/*` → BE và fail-closed khi BE down; **mock/scenario** = `useMiroScenario()` + fixture KANS-377 local.

| Route | User làm được | Thật/Mock | BE endpoint | Ghi chú |
|---|---|---|---|---|
| Shell (mọi trang) | nav IA_V02, palette, drawers, banner an toàn | Thật (số liệu mock) | — | badge số demo |
| `/workspace` | chat giao việc + tạo BE task + xem plan | Hybrid | `POST /tasks`, `GET /{id}/events`, `/runtime/status` | hội thoại/timeline KANS là fixture local |
| `/tasks` | Task Center: lọc, tạo, stop 2 pha, resume/restart, approve/revoke, events | Hybrid | `/tasks/*`, `/stop`, `/wait-stop`, `/resume`, `/restart`, `/approve`, `/revoke`, `/run-message` | BE ops thật với BE id; scenario timeline demo |
| `/live`, `/tasks-live` | monitor live, stop/resume/restart, takeover local | Hybrid | stop/wait-stop/resume/restart | takeover = flip local (BE `write_task_context=None` → G_BLOCKED) |
| `/approvals` | queue + duyệt/từ chối/thu hồi (scenario + BE) | Hybrid | `/tasks/{id}/approve\|revoke`, `/threads/approve` | scenario approve là nhãn demo |
| `/publishing`, `/publish` | soạn + đăng Threads dry-run, reconcile, history, day-plan | **Thật** (`PublishingPage`) / scenario shell (`TactilePublishingPage`) | `/threads/*`, `/renders`, `/publications`, `/schedule/*` | post thật gate-blocked; UNKNOWN cấm repost |
| `/workflows` | builder ReactFlow, 12 node-group, runs demo | Mock 100% | — (BE chưa có) | không `/api/workflows/*` |
| `/schedules` | day-plan ensure/pause, calendar, reconcile | Hybrid | `/schedule/ensure\|day-plan\|status` | calendar demo |
| `/browser`, `/desktop` | xem P20 tabs/windows, eye-tools, takeover | Mock | — (Gateway là Python) | eye-tools = toast local |
| `/research` | search/read/compare/video/channel/to-project | Hybrid | `/research/*` | sessions/findings mặc định scenario |
| `/media-intelligence`, `/media` | probe BE + shots mẫu | Hybrid nghiêng-mock | `/studio/project\|media` metadata | frames/audio thật chưa có endpoint FE |
| `/studio`, `/editor` | 9-stage pipeline + probe + render queue local | Hybrid nghiêng-mock | `GET /studio/project/{id}` | `POST submit/render/timeline/translate/revoice/beat/separate/download` FE chưa wire |
| `/library` | duyệt assets, SHA, trace | Mock + trace thật (B0: `/api/library` **404**; trace qua `/threads/history` + studio resolvers) | relink/delete = luật FE-local. **Reconciliation (B1/B2, BE-only):** B1 7 GET read-only, B2 15 ops — FE Functional Verification **pending update, chờ bàn giao, không chặn** |
| `/knowledge`, `/skills`, `/activity` | 5-tier knowledge, candidates, validation, audit list | Mock 100% | — | không BFF |
| `/integrations`, `/capabilities`, `/runtime`, `/settings`, `/overview` | verify accounts, registry clone/rollback, status poll, settings local | Hybrid (BE phần thật) | `/platforms*`, `/connections/accounts*`, `/tasks/runtime/status`, `/health`, `/settings/*` | `POST /connections/mock/verify-tab` cấm ở production UI |

Nguồn: báo cáo 12 (đọc handler + API wiring từng route).
