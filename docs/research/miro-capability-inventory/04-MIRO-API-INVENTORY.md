# 04 — MIRO API Inventory (đối chiếu main.py routers thực tế)

- Baseline `ui/port-prototype-v2` @ `85bc4267`. Xác minh final: `main.py:150-161` có đúng **12 `include_router`** (không có library/agent/browser/workflow router).

| Router | Prefix chính | Endpoints tiêu biểu | Nguồn |
|---|---|---|---|
| health | `/health /livez /readyz` | checks tasks_db + dirs (fatal) | `routers/health.py:20-81` |
| tasks | `/tasks` | `POST /` (202), `GET /`, `/recent`, `/{id}`, `/{id}/events`, `/run-message`, `/runtime/status`, `/{id}/{stop,worker-stopped,wait-stop,restart,resume,approve,revoke}` | `tasks/router.py:27-332` |
| renders | `/renders` | CRUD render + replay idempotent | `routers/renders.py:32/49`, `storage/registry.py` |
| publisher | `/publications` | `POST /`, `GET /{id}`, receipts/batches (FE chưa surface) | `routers/publisher.py:49/56` |
| threads | `/threads` | `prepare/approve/publish/reconcile/history` | `routers/threads.py:1-17,106-186+` |
| platforms | `/platforms` | `GET /`, `POST /{id}/clone`, `PATCH /{id}/capabilities/{cap}`, history/rollback | `routers/platforms.py`, `platforms/store.py` |
| studio | `/studio` | 34 endpoints: resolve/download/translate/subtitles/render/overlay/revoice/plan/timeline/captions/audiofx/beat/separate/track/ladder/preview | `routers/studio.py` |
| projects | `/projects` | `GET /{id}`, operations, subtitles, renders, approve (revision 409) | `routers/projects.py:98-179` |
| desktop | `/desktop` | `POST /init /act /transfer` (503 CLI thiếu, 409 STALE_EPOCH, 422 resolve) | `routers/desktop.py` |
| schedule | `/schedule` | `POST /ensure`, `GET /day-plan`, `PATCH /day-plan/status` | `routers/schedule.py:36-95` |
| research | `/research` | `POST /{search,read,channel,video,compare,to-project}` | `research/router.py:26-71` |
| connections | `/connections` | `POST/GET /accounts`, `/{id}/{verify,pause,reconnect,revoke,default}`, `/defaults/{platform}`, `/mock/verify-tab` (cấm production UI) | `connections/router.py:27-91` |

**Không tồn tại**: `/library`, `/browser`, `/workflows`, `/knowledge`, `/skills`, `/agent` routers (xác minh V-02/V-06/V-10).
**BFF**: `apps/web/src/app/api/**/route.ts` forward qua `be-proxy` → BE, fail-closed 503 khi BE down (không bịa).
