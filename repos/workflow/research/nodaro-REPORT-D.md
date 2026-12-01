# Báo cáo D — nodaro (commit d64b4aa3058e6cd2f632d9fcaa531757041218)

> Chỉ đọc source, không sửa code, không chạy API trả phí, không fetch thêm (shallow clone giữ nguyên). Mọi nhận định đối chiếu source thật tại commit đã pin.
> Ngôn ngữ: tiếng Việt. Thuật ngữ kỹ thuật giữ nguyên tiếng Anh.

## 0. Tóm tắt điều hành

- nodaro là creative workflow platform (visual workflows for AI video generation): frontend Next.js + backend Fastify (`backend/src/`) + Supabase/Postgres + worker queue + `packages/` (client/shared/cli/prompts/picker-ui/remotion/render-rules).
- Thế mạnh đúng hướng Miro cần: **Creative→Automation** — workflow editor sinh media (image/video/voice/music/character) rồi scheduling, webhooks hai chiều, social publishing, scheduled posts, published-apps/components, API/SDK/MCP cho agent ngoài gọi vào.
- License là **fair-code source-available 4 tầng** (`LICENSE.md` + `LICENSE`): Community = Nodaro Sustainable Use License (≤3 người nội bộ; cấm SaaS/hosting/embed bán lại; >3 người cần commercial); `ee/` = Enterprise License (trả phí cho production); `packages/prompts/` = FSL-1.1-Apache-2.0 (cấm dùng cạnh tranh); `packages/client|shared|cli` = **Apache-2.0 (được phép reuse)**.
- Phân loại: **backend/frontend/packages trong (remotion/picker-ui/render-rules/scripts) = LICENSE RESTRICTED / REFERENCE ONLY** (không copy vào Miro closed-source/SaaS). **Chỉ 3 packages SDK (`client/shared/cli`) + SDK npm (`@nodaro/sdk`, `@nodaro/shared`, `@nodaro/cli`) là DIRECT CODE REUSE (Apache-2.0)** — và chúng là client gọi REST `/v1/`, không phải engine.

## 1. License verification (đọc tại commit đã pin)

| Tầng | File | Nội dung | Phân loại cho Miro |
|---|---|---|---|
| Community (mặc định) | `LICENSE` (Sustainable Use v1.0, ©2026 Nodaro LTD) | Cho phép: personal, dev/test/eval mọi quy mô, nội bộ ≤3 người. CẤM: SaaS/hosted/managed cho bên thứ ba; embed vào sản phẩm bán/phân phối; nội bộ >3 người cần commercial (`license@nodaro.ai`). Chỉ phân phối lại miễn phí phi thương mại. Luật Israel, tòa Tel Aviv. | LICENSE RESTRICTED / REFERENCE ONLY — Miro là SaaS thương mại >3 người → không được dùng code này trong production. Học thiết kế only. |
| Enterprise | `backend/src/ee/LICENSE` (mọi path chứa segment `ee`/`.ee.`) | Đọc/sửa/chạy local dev-test không cần sub; production cần Enterprise sub; code dormant (không lắp key, không bật feature) không cần sub (combined-build rule). | LICENSE RESTRICTED — tránh đọc sâu ee/ để khỏi vô tình port logic trả phí. |
| Prompt layer | `packages/prompts/` FSL-1.1-Apache-2.0 | Free cho non-competing use (kể cả embed trong app thương mại build trên Nodaro); CẤM dùng cho competing product; mỗi version chuyển Apache-2.0 sau 2 năm. | REFERENCE ONLY — Miro Creative Workflow là competing product → không dùng prompt/catalog content. Tự viết prompt/doctrine. |
| Published SDK | `packages/client|shared|cli` → `@nodaro/sdk`, `@nodaro/shared`, `@nodaro/cli`, Apache-2.0 | Grant Apache-2.0 CHỈ cho 3 packages này (typed REST client, wire contracts, CLI). Dùng trong app thương mại gọi Nodaro instance qua `/v1/` REST. | DIRECT CODE REUSE — được phép dùng SDK/contract-shape làm mẫu (ý tưởng + cấu trúc type) cho Miro SDK. Không copy code gọi Nodaro backend. |
| Branch scope | `LICENSE` bullet 1 | Chỉ branch `main` được license; branch khác chỉ reference/dev. | Tuân thủ: commit pin `d64b4aa3` thuộc main → các kết luận license ở trên áp dụng. |

- Giới hạn giấy phép (nói rõ): (1) KHÔNG được offer Nodaro features cho user Miro (embedded/white-label/hosted) dưới Community license; (2) KHÔNG dùng `ee/` production; (3) KHÔNG dùng prompt-pack cho sản phẩm cạnh tranh; (4) Output (video/image/audio sinh ra) thuộc user — nhưng Miro không chạy Nodaro nên điểm này không áp dụng, mà là lý do Miro phải tự xây engine.
- Không mặc định public = được sao chép. Không coi README có tính năng là verified — mọi capability §3 đều có source file + hàm.

## 2. Kiến trúc tổng thể (tham chiếu)

Nguồn: `ARCHITECTURE.public.md` (84 routes/48 files), `backend/src/app.ts`, `frontend/src/components/editor/`.

- Backend: Fastify `app.ts` (~1000+ dòng đăng ký routes) + `server.ts` (start cron workers: `startScheduleCron`, `startScheduledPostsCron`, `startWebhookDispatcher`, social-publish worker, trend/competitor crons) + `worker.ts` (job workers) + `services/workflow-engine/` (orchestrator thuần, port từ frontend) + `lib/` (~400 modules: billing, credit, policy, safety, schedule, webhooks...).
- Frontend: Next.js App Router; editor `frontend/src/components/editor/` — `workflow-canvas.tsx` (154KB, ReactFlow), `workflow-editor/` (executor, asset-executors, ai-writer-handlers...), studio shells (character/creature/location/object/scene3d/pipeline-panel), media editors (freecut/filerobot/scene/mask/kling3-director...).
- Contract chia sẻ: `@nodaro/shared` (workflow, nodes, catalogs, social, ugc) + `@nodaro/render-rules` (ENGINE_SKIPPED_NODE_TYPES...) — đây là phần Apache-2.0 duy nhất đáng học cấu trúc.

## 3. Đối chiếu capability (trọng tâm Creative→Automation)

### 3.1 Canvas implementation — VERIFIED REAL

- Source: `frontend/src/components/editor/workflow-canvas.tsx` (153987 bytes), `config-panel.tsx` (72KB), `animated-flow-edge.tsx` (33KB), `node-toolbar.tsx`, `canvas-toolbar.tsx` (18KB), CSS `.react-flow__*` + `.workflow-view-canvas` + `workflow-view-canvas .react-flow__node` lockdown trong `globals.css` (dòng 1070-1084: read-only canvas ẩn mọi control).
- Read-only viewer: `workflow-viewer-modal.tsx`, `sub-workflow-breadcrumb.tsx`, `ReadOnlyCanvas` pattern.
- License: RESTRICTED / REFERENCE ONLY. Miro fit: cao — học phân biệt editor-canvas vs view-canvas (CSS class lockdown + store read-only), sub-workflow breadcrumb.
- Acceptance: view-link render đúng nhưng không bấm được nút node; editor 200 nodes vẫn tương tác được.

### 3.2 Node components + ports + validation — VERIFIED REAL

- Source: `lib/node-registry.ts`, `lib/node-handles.ts`, `lib/route-node-gate.ts`, `lib/input-links.ts`, `lib/input-link-lanes.ts`, `lib/unit-descriptors.ts` + `UNIT_NODE_DESCRIPTORS`, `PARAMETER_NODE_TYPES` (@nodaro/shared/catalogs), `ENGINE_SKIPPED_NODE_TYPES` (@nodaro/render-rules), `normalize-node-types.ts` (legacy migration single-source-of-truth), `workflow-edge-normalization.ts`, `exposed-quick-field-check.ts`/`exposed-unit-field-check.ts`.
- License: RESTRICTED. Miro fit: cao — học registry + handle map + legacy-type migration tập trung (Miro sẽ cần khi node schema tiến hóa).
- Acceptance: legacy type tự migrate; edge sai handle bị normalize hoặc từ chối kèm message.

### 3.3 Generation nodes — VERIFIED REAL (rất đầy đủ)

- Source routes: `generate-image.ts`, `image-to-image.ts`, `generate-video.ts`, `text-to-video.ts`, `video-to-video.ts`, `still-to-video.ts`, `extend-video.ts`, `generate-music.ts`, `suno.ts` (+`suno-add-track.ts`), `text-to-speech.ts`, `text-to-dialogue.ts`, `text-to-audio.ts`, `voice-changer.ts`, `voice-clones.ts`, `voice-design.ts`, `generate-character/creature/location/object (+ -asset/-motion)`, `generate-face.ts`, `generate-script.ts`, `generate-location.ts`.
- Providers: `backend/src/providers/` (fal, kie, replicate, elevenlabs, heygen, beeble, video, image, audio, script, rss, nodaro...) + `lib/image-provider.ts`, `run-model.ts`, `job-resolved-model.ts`, `house-models*.ts` (self-served models + lanes/timeout/failure), `alternate-route*.ts` (failover route + pricing).
- Quy tắc tiền bạc đã verify: `job-batch*.ts` (claim/holds), `credits-job-lifecycle.ts`, `job-step-charge.ts`, `pre-charge-probe-bounds.ts`, `deterministic-job-error.ts` (retry cho cùng đáp án, không double-bill), 1 ad fail không giết batch (`ad-creative-analysis.ts` dòng 14).
- License: RESTRICTED. Miro fit: rất cao — đây là shopping-list generation nodes cho Creative Workflow Miro; học provider interface + billing seam + alternate-route failover.
- Acceptance: mỗi route có credit-id + probe-bounds; failover route giữ nguyên giá hiển thị; retry cùng idempotency key không trừ tiền lần 2.

### 3.4 Character / voice / music nodes — VERIFIED REAL

- Source: `characters.ts`, `faces.ts` (+`face-detect/face-mesh` services), `voices.ts`, `voice-library-facets.ts`, `dialogue-voice-pool.ts`, `voice-lock.ts`, `plugin-voices` (`dispatched-voices.ts`, `PLUGIN_SPEECH_NODE_TYPES`, `pluginVoicesTheBuildDispatches`), `generate-character-asset.ts`, `character-training.ts` (+`replicate-training-webhook.ts`), `dubbing*.ts` (add-language/delivery/duration/pricing/structure), `lip-sync.ts`, `voice-remix.ts`, `suno*.ts`.
- License: RESTRICTED. Miro fit: rất cao (Freepik Spaces cần persona/voice nhất quán). Học: voice-lock totality test (mọi node dispatch sang plugin đều phải phân loại), reference-sheet pipeline (`reference-sheet*/`, `scene3d-reference-scoping.ts`).
- Acceptance: thêm node speech mới mà chưa phân loại voice → test fail; character reference set giữ identity qua nhiều shot.

### 3.5 Storyboard / scene / shot-sequence — VERIFIED REAL

- Source: `shots.ts`, `shot-sequence/` service, `scene-graph-ai.ts` (+validator), `scene-helpers.ts`, `scene3d*/` (+artifacts/revision-edits/reference-scoping), `expand-storyboard-dialog.tsx`, `script-preview-modal.tsx` (46KB), `generate-script.ts`, `speaker-view-*` (plan/tracks/clip-run), `scene-cut-frames.ts`, `video-scene-cuts.ts`, `apply-edl*.ts`, `storyboard` liên quan `render-final*.ts`.
- License: RESTRICTED. Miro fit: rất cao — học pipeline script→shots→scene→render-final, EDL apply, speaker-view planning.
- Acceptance: expand storyboard giữ mapping shot↔script line; EDL apply deterministic.

### 3.6 Video timeline / editors — VERIFIED REAL

- Source FE: `freecut-editor-modal.tsx` (24KB) + `freecut-studio.ts` + `freecut-ai-slot.tsx` + `freecut-import-picker.tsx`, `after-effects-preview.tsx` (+ai), `remotion-player-preview.tsx`, `motion-graphics-preview.tsx`, `lottie-overlay-preview.tsx`, `scene-editor-modal.tsx` (34KB), `scene-config.tsx` (70KB), `mask-painter-modal.tsx` (29KB), `filerobot-editor-modal.tsx`, `audiomass-editor-modal.tsx`, `caption-panel-levers.ts`, `add-captions*` backend.
- License: RESTRICTED. Miro fit: cao — học pattern "editor modal chuyên dụng per-task" thay vì 1 timeline khổng lồ; preview player tách khỏi editor.
- Acceptance: mỗi editor modal mở/đóng không rò rỉ state sang canvas; caption pipeline có probe refusal rõ (503 retryable).

### 3.7 Sketch / mask / image edit — VERIFIED REAL

- Source: `mask-painter-modal.tsx`, `generate-mask.ts`, `mask-composite.ts`, `mask-erase.ts`, `mask-outline.ts` (+services `mask-outline/`), `edit-image.ts`, `image-overlay.ts` (+placement), `image-collage.ts`, `split-image.ts`, `filerobot-editor-modal.tsx`.
- License: RESTRICTED. Miro fit: trung bình-cao. Acceptance: mask composite giữ độ dài/timing; overlay placement có validator.

### 3.8 Custom node SDK (Python/TS) — NOT FOUND as SDK; PLUGIN pattern thay thế

- Không phát hiện custom-node SDK công khai kiểu nodetool (BaseNode/decorator). Thay vào đó: `lib/private-plugins/` (load + types + scopes), `lib/plugin-daemons/`, `lib/plugin-triggers.ts`, `lib/plugin-route-scopes.ts`, `lib/plugin-node-voices.ts`, `lib/plugin-connect.ts`, `lib/plugin-account-secrets.ts`, `collection-nodes.ts`, `component-execute.ts`, `packages/picker-ui` (in-repo, KHÔNG phải Apache-2.0).
- License: RESTRICTED. Miro fit: trung bình — nếu Miro cần custom node, học nodetool SDK (báo cáo kia), không học nodaro plugin (đóng, gắn billing nội bộ).
- Acceptance: (cho Miro tự xây) plugin route nào cũng qua scope check; secret per-account không lọt tenant khác.

### 3.9 Local models — PARTIAL (house-models, không phải local inference)

- Source: `lib/house-models*.ts` (served/claim/delivery/failure/lanes/timeouts), `routes/house-models-served.ts`, `services/workflow-engine/house-models-served-loopback.ts`. Đây là self-served/hosted models (hàng đợi riêng), KHÔNG phải local inference như transformers.js/whisper-cpp bên nodetool.
- License: RESTRICTED. Miro fit: thấp-trung bình — học lane/timeout/failure pattern cho model tự host (nếu Miro tự host), còn local inference học nodetool.
- Acceptance: house model timeout có lane riêng, không chiếm lane vendor.

### 3.10 API key management — VERIFIED REAL

- Source: `routes/provider-keys.ts`, `routes/http-credentials.ts`, `routes/api-tokens.ts`, `routes/oauth*.ts` (+`oauth-plugin-connect.ts`), `lib/provider-keys-runtime.ts`, `lib/provider-credentials.ts`, `lib/credential-gate.ts` (+`graphNeedsCredentialGate`, `unboundCredentialUsesFor`), `lib/credential-binding.ts`, `lib/machine-credential-limit.ts`, `lib/server-only-keys.ts`, `lib/key-ownership.ts`, `lib/plugin-account-secrets.ts`, `lib/instance-cipher.ts`, `lib/selfhost-keys*.ts`.
- Pattern tốt: credential gate chặn run khi node dùng credential chưa bind; machine-credential-limit; server-only keys tách khỏi user keys.
- License: RESTRICTED. Miro fit: cao — học credential-gate (refuse-to-run thay vì fail giữa chừng).
- Security acceptance: unbound credential → run bị từ chối kèm danh sách uses; server-only key không bao giờ về FE.

### 3.11 Scheduling — VERIFIED REAL (mẫu cho Miro học sâu nhất)

- Source: `lib/schedule-cron.ts` (tick 60s, `msUntilNextTick`, `startScheduleCron`, chỉ env sở hữu trigger mới fire — staging/prod chia DB), `lib/schedule-fire.ts` (ONE path cho fire + retry: claim-before-enqueue, check quyền owner, billing context, idempotency `UNIQUE_VIOLATION 23505`, preview/unpriced refusal), `lib/schedule-retry*.ts` (retry sweep + normalize + defaults/limits), `routes/scheduled-posts.ts` + `lib/scheduled-posts-cron.ts` (social scheduling), `SCHEDULE_TRIGGER_NODE_TYPE` + `normalizeScheduleRetry` (@nodaro/shared/workflow — Apache-2.0!), `schedule-toggle.tsx` (FE).
- Khác nodetool: có cron persistence + claim (chống double-fire multi-env) + retry sweep riêng.
- License: code RESTRICTED; **riêng shape `SCHEDULE_TRIGGER_NODE_TYPE`/retry constants trong `@nodaro/shared` là Apache-2.0 → được tham khảo cấu trúc**.
- Miro fit: rất cao — Automation Workflow Miro giữ nguyên nhưng nên đối chiếu claim-before-enqueue + retry-sweep + multi-env ownership.
- Acceptance: restart giữa tick không replay cả giờ (fresh start); 2 env cùng DB không double-fire; retry tạo đúng như fire gốc.

### 3.12 Webhooks (in + out) — VERIFIED REAL

- Source IN: `routes/webhook-triggers.ts` (token-in-URL = auth, rate-limit 10/phút/token in-memory, zod schema, scope check, billing/pair columns, trigger-data-stamps), `routes/telegram-webhook.ts`, `routes/replicate-training-webhook.ts`.
- Source OUT: `lib/webhooks/` (`dispatcher.ts`: pool trong API process, TICK 5s, CAPACITY 25, PER_ENDPOINT 5, PER_ACCOUNT 10, lease 60s, giữ 30 ngày; `signature.ts` HMAC headers; `retry.ts`; `secret.ts`; `send.ts`), `routes/webhook-output.ts` + `routes/webhook-endpoints.ts` (job.completed/job.failed — core mọi edition).
- License: RESTRICTED. Miro fit: rất cao cho Creative→Automation (Creative xong → webhook ra Automation/social).
- Security acceptance: token sai → 401 không lộ thông tin; chữ ký HMAC verify; dispatcher có per-account cap chống 1 tenant đói cả hệ thống.

### 3.13 Publishing / social / embed — VERIFIED REAL (trọng tâm Creative→Automation)

- Source: `routes/social-publish.ts` (SSRF gate comment, `publishDeadlineMs` ~300s browser-cut, typed retryable failure, creditGuard), `services/social/` (platforms/execute-publish/actions), `routes/scheduled-posts.ts`, `routes/published-apps.ts` + `app-runner.ts` + `app-run-resume.ts` + `app-render-final.ts` + `app-analytics.ts` (snapshot nodes/edges/settings, `publish_type`, versioning, monetization columns, withheld-access), `routes/embed.ts`, `routes/workflow-view-links.ts` (+schemas/docs), `routes/shares.ts` + `share-card.ts` + `og-tags.ts`, `routes/component-execute.ts`, `routes/presentation.ts`.
- Published snapshot pattern: run app đọc từ `published_apps.snapshot_*` (bất biến theo version), không đọc graph live — đúng pattern Miro nên dùng nối Creative→Automation.
- License: RESTRICTED. Miro fit: rất cao — học snapshot-version publish + view-link read-only + resume.
- Acceptance: publish xong sửa graph không ảnh hưởng bản đã publish; resume run đúng version đã chạy.

### 3.14 API / SDK / MCP — VERIFIED REAL (phần Apache-2.0 duy nhất được reuse)

- Source: `packages/client/` (`@nodaro/sdk` typed REST), `packages/shared/` (types/model catalog/wire contracts), `packages/cli/` (`@nodaro/cli`), `routes/openapi.ts` + `lib/openapi-registry.ts`, `routes/mcp.ts` + `lib/mcp/` (per-request fresh `McpServer` — không cache vì mỗi token khác userId/scopes; `tools-built-once.ts`; OAuth Bearer; scope checks), `routes/llm-chat.ts` + `llm-structured*.ts`, `routes/api-tokens.ts`, `lib/api-token-resolver.ts`, `lib/scopes.ts` + `scope-prehandler.ts`.
- MCP per-request isolation là pattern bảo mật đáng học (chống leak identity/scopes cross-user).
- License: **client/shared/cli = Apache-2.0 → DIRECT CODE REUSE (chỉ dùng làm mẫu SDK/contract cho Miro, không trỏ về Nodaro BE)**. Còn lại RESTRICTED.
- Miro fit: rất cao — Miro nên có OpenAPI registry + per-request MCP server + scope prehandler tương đương (tự viết).
- Acceptance: 2 token khác user không bao giờ share MCP server instance; scope thiếu bị từ chối trước khi vào handler.

### 3.15 AI-assisted graph building/execution — VERIFIED (mức vừa, khác nodetool)

- Source: `frontend/src/components/editor/canvas-copilot-planning.tsx`, `canvas-tab-intent.ts`, `ee/app/embed-edit-with-ai/page.tsx` (studio panel edit-with-AI), `lib/use-case/` (use-case-run/outer-run), `services/use-case-execution.ts`, `services/workflow-engine/use-case-*.ts` (inputs/node/output/request), FE `use-case-executor.ts` + `use-case-io.ts` (+parity test `use-case-unit-output-parity.test.ts`), `routes/use-case-run.ts` + `use-case-continue.ts`, `routes/ai-writer.ts`, `describe-to-picker.ts`, `text-to-picker.ts`, `picker-catalogs.ts`, `packages/prompts/` (FSL — KHÔNG dùng).
- Mô hình: use-case guided execution + copilot planning + picker catalogs, thiên "AI dẫn dắt theo use-case" hơn "planner tự do build graph" như nodetool GraphBuilder.
- License: code RESTRICTED; prompts FSL (cấm competing use).
- Miro fit: cao — kết hợp cả hai: planner tự do (nodetool) cho power-user + use-case guided (nodaro) cho creator phổ thông (Freepik Spaces audience).
- Acceptance: parity test unit-output giữa FE executor và BE engine phải pass; picker describe→catalog mapping đúng node.

### 3.16 Batch execution — VERIFIED REAL

- Source: `lib/job-batch*.ts` (batch/claim/holds), `lib/image-batch*.ts` (+replay), `lib/keyed-batch-replay.ts`, `routes/jobs.ts` batch-status (`GET /v1/jobs/status?ids=` cho studio poll 2s), `lib/queue.ts` + `orchestration-queue.ts` + `concurrency-lanes/` (lanes + `execution-wait.ts`), `lib/inflight-slots.ts` + `download-slots*.ts` (slot ledger redis/in-memory).
- License: RESTRICTED. Acceptance: batch claim đúng slot; poll 100 ids 1 request; lane đầy báo queued rõ.

### 3.17 Artifact history — VERIFIED REAL

- Source: `routes/library.ts` (save/promote/demote, `save-generated`), `routes/gallery.ts`, `routes/jobs.ts` + `job-trash*.ts`, `routes/generation-sessions*.ts` (+docs), `routes/execution-stats.ts` (+services `execution-stats.ts`), `lib/retained-images/videos*.ts` (retention + cleanup + probe), `lib/job-output-*.ts` (keys/urls/dimensions/visibility), `lib/execution-result.ts` + `execution-events.ts`.
- License: RESTRICTED. Acceptance: retained media có probe + cleanup theo policy; trash purge đúng hạn.

### 3.18 Undo/redo — NOT VERIFIED

- Không phát hiện temporal/undo middleware trong phạm vi đã đọc (`workflow-canvas.tsx` 154KB chưa đọc sâu; `unsaved-changes-dialog.tsx`, `save-refused-pill.tsx` gợi ý có dirty-tracking + save-guard nhưng không đủ kết luận undo/redo). Ghi NOT VERIFIED — Miro học nodetool `temporal.ts` thay thế.

### 3.19 Graph persistence — VERIFIED REAL

- Source: `routes/workflows.ts` (export/strip: `stripExportContent`, `stripUnownedRefs`, `stripTransientRuntimeData`, `validateSubWorkflowRoutes`; trigger reconcile `reconcileWorkflowTriggers`; credential gate; video-overlay delta upserts), `routes/projects.ts`, `lib/workflow-access.ts` (ACL levels + `canRunWorkflow/canShareWorkflow...`), `lib/compatible-workflow-writes.ts`, `lib/workflow-creator.ts`, `lib/workflow-delete.ts` (+audit), `lib/public-workflow-projection.ts`, supabase migrations.
- License: RESTRICTED (trừ shared types Apache-2.0).
- Miro fit: cao — học export-strip pipeline (3 lớp strip trước khi xuất graph) + trigger reconcile khi save.
- Acceptance: export graph không chứa transient runtime/unowned refs; đổi trigger trong graph tự reconcile trigger rows.

## 4. Nối Creative Workflow với Automation Workflow (bài học chính cho Miro)

1. **Publish snapshot bất biến** (`published_apps.snapshot_nodes/edges/settings` + version): Creative xong → publish v1 → Automation consume v1, sửa graph không ảnh hưởng bản chạy. Miro tự xây tương đương.
2. **Trigger 2 chiều**: schedule-cron (poll) + webhook-trigger (push, token-auth) + outbound webhook dispatcher (job.completed/failed) — Creative emit event, Automation subscribe.
3. **Component/app execute** (`component-execute.ts`, `app-runner.ts`, `app-run-resume.ts`): Automation gọi Creative như 1 node (sub-workflow handler `sub-workflow-handler.ts`) với input-override lock (`input-override-lock.ts`) + resume.
4. **Credential gate trước run** (`graphNeedsCredentialGate`): Automation chain dừng sớm nếu Creative node thiếu credential, kèm danh sách uses.
5. **Cost seam thống nhất** (billing-context + insert-job + step-charge + deterministic retry): Creative cost (media) và Automation cost (LLM/compute) đi qua 1 ledger — Miro BE nên 1 seam duy nhất.

## 5. Khả năng tương thích Miro (Next.js FE + FastAPI BE)

| Lớp Miro | Học từ nodaro (ý tưởng, tự viết lại) | Lưu ý license |
|---|---|---|
| Next.js editor | view-canvas lockdown, editor modals per-task, batch-status poll, schedule-toggle, dirty-guard | RESTRICTED — viết mới |
| FastAPI engine | execution levels (Kahn), claim-before-enqueue, retry sweep, dispatcher pool + HMAC, published snapshot | RESTRICTED — viết mới bằng Python |
| SDK Miro | shape của `@nodaro/sdk/shared` (typed client + wire contract) | Apache-2.0 — được tham khảo cấu trúc |
| AI assistant | use-case guided + copilot planning + picker catalogs (kết hợp planner nodetool) | Code RESTRICTED, prompts FSL — tự viết prompt |
| Secrets/billing | credential-gate, server-only keys, credit lifecycle, deterministic retry | RESTRICTED — học pattern |

## 6. Kết luận phân loại license

- **Backend/frontend/packages-trong (remotion/picker-ui/render-rules/scripts...) + ee/ + prompts/: LICENSE RESTRICTED / REFERENCE ONLY.** Không DIRECT CODE REUSE, không ADAPT WITH ATTRIBUTION vào Miro SaaS closed-source.
- **Ngoại lệ duy nhất: `packages/client`, `packages/shared`, `packages/cli` (npm `@nodaro/sdk`, `@nodaro/shared`, `@nodaro/cli`): Apache-2.0 → DIRECT CODE REUSE** với giới hạn: chỉ reuse như mẫu SDK/wire-contract cho Miro; không phụ thuộc Nodaro backend; giữ attribution Apache.
- Chưa audit transitive deps (`backend/package-lock.json`, `frontend/package-lock.json`) và model-weight license — làm trước khi học sâu/sao chép kể cả phần Apache-2.0.
- Bằng chứng đọc: `LICENSE`, `LICENSE.md` (4 tiers + FAQ), `packages/client/LICENSE` (Apache-2.0), `ARCHITECTURE.public.md`, `backend/src/app.ts`, `server.ts`, `routes/{workflows,webhook-triggers,mcp,social-publish,jobs}.ts`, `lib/{schedule-cron,schedule-fire,webhooks/dispatcher,credential-gate,job-batch}.ts`, `services/workflow-engine/{types,execution-graph}.ts`, FE `components/editor/` listing.
