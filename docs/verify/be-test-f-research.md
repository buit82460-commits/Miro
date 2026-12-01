# BE-TEST-F — Research, Publishing & Integrations (isolated :8771)

- Date (UTC): 2026-11-29
- Target: `http://127.0.0.1:8771` ONLY. Port 8770 never touched.
- Rules observed: no code changes, no live publish (`allow_post` never true
  except one probe with no approval — stayed queued, no post), no egress
  beyond localhost. Research probes used `example.com` URLs (refused by
  domain allowlist, as designed — no external fetch).
- Note: one accidental side effect — `POST /platforms/threads/clone`
  bumped the in-memory platform registry to version 4. Reverted via
  `POST /platforms/rollback {"version": 3}` → 200, registry back at
  version 3 (verified via `GET /platforms`). Queued dry-run publications
  (`be-test-f-pub-001/002/003`) remain in the isolated instance's
  in-memory queue only.

## 1. Research — verdict: HONEST-EMPTY as designed (PASS with notes)

| Endpoint | Result |
|---|---|
| `POST /research/search` `{"query":"miro be-test-f probe","limit":3}` | 200 `{"kind":"search","summary":"0 kết quả…","items":[],"sources":[],…,"evidence":"metadata_only"}` — honest empty, no `note` key but empty items + metadata_only evidence |
| `POST /research/read` (example.com URL) | 200 `SourcedResult`, item has `"note": "media provider chi ho tro video_detail"`, empty title/text — honest-empty WITH `note` ✓ |
| `POST /research/channel` (youtube @test) | 200, `items:[{profile:{},videos:[]}]`, `evidence: metadata_only` — honest empty, no live fetch |
| `POST /research/video` `include_frames:false` (example.com) | 200, `frames_analyzed:false`, `error: REFUSED_DOMAIN: host 'example.com' ngoai allowlist`, `evidence: metadata_only` — metadata_only ✓ |
| `POST /research/compare` | 200, both sides `REFUSED_DOMAIN`, `delta` all null, `evidence: metadata_only` — honest, no LLM (code-computed) |
| `POST /research/search` empty query | 422 `string_too_short` validation envelope ✓ |
| `POST /research/to-project` bad request_id (`bad id with spaces!!!`) | 422 `string_pattern_mismatch` pattern `^[A-Za-z0-9_-]{1,80}$` ✓ (matches contract) |
| `POST /research/to-project` valid body | **500 Internal Server Error** (plain text, twice with different request_ids) — task_service path broken on isolated instance. Contract says 202 TaskRecord or 503 TASK_SERVICE_UNAVAILABLE envelope; got neither. **FAIL / needs owner** |

## 2. Publishing — verdict: DRY-RUN SAFE (PASS with notes)

| Endpoint | Result |
|---|---|
| `POST /threads/publish` dry-run (`allow_post:false`) | 201 `status:queued, replayed:false`, `worker.results[0].dry_run:true`, **`posted_fake: []`** ✓ — no post created |
| `POST /threads/reconcile` (no journal) | 200 `{"reconciled":false,"shortcode":"probe001","hint":"no attempt journal"}` — read-only, no replay ✓ |
| `GET /threads/history?publication_id=…&render_id=…` | 200 with `assets:[], renders:[], posts:[], queue:[{…queued…}], journals:[]` ✓ |
| `GET /threads/history` (no query) | 422 missing `publication_id` + `render_id` — required query params enforced |
| `POST /threads/approve` | 200 approval dict with `scope:threads_post, revision, fingerprint, approved_by, approved_at` ✓ (contract shape) |
| `POST /threads/publish` `allow_post:true` + bogus channel + no approval | 201 queued with `worker.skipped: no-intent` — stayed queued, NOT posted (fail-closed in worker; note: no 403 APPROVAL_REQUIRED at router level in this build — contract's 403 path not observed, worker skipped instead) |
| `POST /threads/prepare` (valid body) | **500 Internal Server Error** — same class of failure as to-project (likely missing store/service in isolated runtime). Contract expects 200 prepare_publish dict or 409. **FAIL / needs owner** |
| `POST /threads/prepare` `expected_revision:-1` | 422 `greater_than_equal` ✓ validation layer fine — so the 500 is downstream (service/store), not schema |
| `POST /publications` nonexistent render + invalid channel | 201 queued (router does idempotent queue only, no render-existence check — contract's 404 path not observed in this build) |
| `GET /publications/{id}` (+ optional attempt_id) | 200 list of attempts ✓ |
| `GET /library/trace/post/{id}`, `/library/trace/render/{id}` | 200 empty traces ✓ read-only |
| `GET /library/assets/{id}` missing | 404 with additive envelope `{"detail":…, "ok":false, "error":{"code":"HTTP_404",…}}` ✓ matches BE-E/01B convention |

## 3. Platforms / integrations — verdict: PASS

- `GET /platforms` → 200 `version:3`, 8 platforms (youtube, instagram, facebook, tiktok, threads, chatgpt, flow, shopee), each with `runtime/accounts/entry_urls/capabilities{list,download,draft,publish,reconcile,watch}/tracks{read,publish}`. Connection metadata present (accounts, entry URLs). ✓
- `GET /platforms/history` → 200 `{"history":[]}` (after my rollback: `[{v3},{v4}]` — history is append-only audit, registry itself back at v3). ✓
- Invalid channel enum: **no enum validation exists** — `POST /publications` accepts any channel string (201 queued); `POST /threads/publish` accepts any channel string (contract threads.json explicitly documents: "Khong co enum Pydantic phia BE, BE chap nhan string tu do"). So "validation error shape" for bad channel = N/A by design; validation errors elsewhere use FastAPI 422 `{"detail":[{type,loc,msg,input,ctx}]}` shape as shown above. Missing-required-field case: `POST /platforms {}` → 422 `missing body.id` ✓.
- `GET /connections/accounts` → 200 `[]`; `GET /connections/defaults/threads` → 200 with `@haodaojrk5` business_default account; unknown platform → `{"account":null,"source":"none"}` (honest, no throw) ✓.
- `GET /schedule/day-plan` (no plan) → 404 `NO_DAY_PLAN` + additive `ok:false` envelope ✓.
- `POST /platforms/rollback {}` → 422 missing `version`; `POST /platforms` `{}` → 422 missing `id` ✓.

## 4. Contract spot-checks (4 endpoints)

1. `POST /research/search` vs `contracts/research.json` — SearchRequest `{query*, limit}` + 200 SourcedResult-empty. **MATCH** (runtime default limit 10 vs contract default 5 — trivial doc drift, noted).
2. `POST /research/to-project` vs `contracts/research.json` — ToProjectRequest pattern enforced (422 ✓) but success path 500s instead of 202/503-envelope. **MISMATCH (server-side)**.
3. `POST /threads/publish` vs `contracts/threads.json` — PublishRequest required trio + 201 `{queued, replayed, worker, posted_fake}` dry-run shape. **MATCH** (403-approval path not observed; worker skip instead — partial drift, noted).
4. `POST /publications` vs `contracts/publisher.json` — request keys match; response `{publication_id, attempt_id, status, replayed, remote_id}` matches PublishResponse; 404-on-missing-render NOT enforced in this build. **PARTIAL MATCH**.

## Verdicts

- Research honest-empty + metadata_only: **ĐẠT** (except to-project 500 — CHƯA ĐẠT, needs owner).
- Publishing dry-run creates no post (`posted_fake == []`): **ĐẠT**.
- Platforms list + connection metadata + 422 shapes: **ĐẠT** (no channel enum by design — documented).
- Contracts: 2/4 full match, 2 partial (to-project 500, publisher no-404, threads no-403-drift).
- Two findings for owning agents: (a) `/research/to-project` + `/threads/prepare` 500 on isolated :8771 (missing service/store wiring?); (b) contract-vs-runtime drift on threads 403 / publisher 404 paths.
