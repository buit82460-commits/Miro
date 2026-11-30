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

**Không tồn tại (B0)**: `/library`, `/browser`, `/workflows`, `/knowledge`, `/skills`, `/agent` routers (xác minh V-02/V-06/V-10).
**BFF**: `apps/web/src/app/api/**/route.ts` forward qua `be-proxy` → BE, fail-closed 503 khi BE down (không bịa).

## Bổ sung cross-baseline (reconciliation, không đổi B0)

- **B1** (`C:\Miro-accept87` detached `87b9bc9`, `main.py:172-184`, 13 routers): thêm **library router read-only — 7 GET, 0 mutation** (`apps/backend/src/miro/routers/library.py`, 112 dòng; docstring `:1-22` liệt kê scope + 10 mutations cố ý KHÔNG expose): `GET /assets` (`:53`, limit clamp 1–200) · `GET /assets/{id}` (`:64`) · `GET /assets/{id}/trace` (`:74`) · `GET /collections` (`:85`) · `GET /collections/{id}` (`:95`) · `GET /trace/render/{id}` (`:105`) · `GET /trace/post/{id}` (`:110`). Path hygiene basename-only (`_public_asset :42-50`). Runtime evidence: `docs/verify/be-e-antigravity-runtime.md:49,69`.
- **B2** (`C:\Miro-final` detached `c535ea9`, `main.py:151-163`, 13 routers): library M1 full — **15 ops = 8 GET + 7 mutation** (`routers/library.py`, 233 dòng). GET: `/assets` (`:97`, filter tag/collection/q) · `/assets/{id}` (`:113`) · `/assets/{id}/safety` (`:163`) · `/assets/{id}/trace` (`:184`) · `/trace/render/{id}` (`:193`) · `/trace/post/{id}` (`:198`, `render_ids_stub`) · `/collections` (`:211`) · `/collections/{id}` (`:218`). Mutation: `POST /import` (`:122`, `_scoped` fs_root + 404/422) · `POST tag` (`:136`) · `POST untag` (`:145`) · `POST archive` (`:155`) · `DELETE /assets/{id}` (`:172`, `force`, 409) · `POST /collections` (`:206`) · `POST /collections/{id}/assets` (`:228`). **Phán xử: đáp án đúng là 8 GET + 7 mutation ("7+8" SAI).**
- **B3** (`C:\Miro-slice05` `slice05/p0-p1` `ac59ea3`, `main.py:100-101,109-120`, 14 routers, **không** library router): **conversations/settings routers** (`conversations/router.py`: prefix `/conversations` `:13` — 9 endpoints `POST ""` `:29` · `GET ""` `:38` · `GET /{id}` `:43` · `POST /{id}/messages` `:51` · SSE stream `:121` · `GET turn` `:140` · `POST follow-up` `:148` · `POST stop` `:158` · `POST stop-all` `:166`; prefix `/settings` `:14` — 5 endpoints `:178,183,188,208,213`). Nhánh riêng, CHƯA integrated vào canonical BE.
