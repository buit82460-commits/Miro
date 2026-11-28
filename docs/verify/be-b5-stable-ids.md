# B5 Stable Capability IDs — Assessment (NO mass rename)

> Negative finding quan trọng: **không tồn tại "B5", "25 FE IDs", registry/manifest
> hay alias file nào trong repo** (grep 0 hit — "B5" trong audit là số issue-tracker,
> không phải ID scheme). Không bịa IDs để stabilize. Thực thể sống là 3 bề mặt ID
> dưới đây; mọi rename chạm cả ba.

## 1. ID surfaces thật

- **(a) Platform capability keys** (canonical): `platforms/registry.py:13`
  `CAPABILITIES = (list, download, draft, publish, reconcile, watch)`,
  `REGISTRY_VERSION = 3`, 8 platforms × 6 caps (`:16-129`);
  mutation `platforms/store.py:184-191`; route `PATCH /platforms/{id}/capabilities/{capability}`
  (`routers/platforms.py:68-72`); FE schema `lib/schemas/miro.schema.ts:52-67,162-171`;
  FE service `platforms.service.ts:68-76`; FE page `app/settings/platforms/page.tsx:244-403`;
  mock fallback `app/api/settings/platforms/route.ts:35` + `lib/fixtures/store.ts:71`.
- **(b) Agent capability strings** (BE-internal): `agent/registry.py:51-95`
  (`voice_change, timeline_cut, timeline_preview, search, read, synthesize`) +
  `agent/router.py:32-39`; **không HTTP exposure, không FE mirror**.
- **(c) API/contract IDs** (`PUB-01…`, `TASK-01…`, `STUDIO-01…` trong
  `docs/integration/MIRO-BACKEND-API-CONTRACT.md`): docs-only, không code import.

## 2. Consumers

- Platform keys: FE settings page (render table, selects, patch form, history),
  `platforms.service.ts`, `useConnections.ts:144-145`, BFF `/api/platforms*`,
  BE `platforms/store.py:107-162`; persisted `platforms-registry.json` + history ≤20
  + journals tham chiếu keys cũ. Không deep link capability riêng.
- Agent caps: chỉ BE-internal (`router.py` → `registry.by_capability`); lộ ra user
  chỉ như `run-message` route/reason strings. Không FE component, không deep link.
- Contract IDs: cosmetic only.

## 3. Migration impact nếu rename

| Surface | Breaks |
|---|---|
| `PATCH .../capabilities/{capability}` + `update_capability` (raise on unknown) | old key → 500/ValueError; FE form gửi key cũ |
| FE zod schema + settings selects + fixture | validation/render drift; mock vs BE mismatch |
| Persisted registry JSON + history + journals | records cũ mis-mapped |
| Agent caps | blast radius thấp hôm nay (BE-internal) nhưng log `RouteDecision.capability` lệch |
| Docs/contract IDs | cosmetic |

## 4. Recommendation — alias mapping tương thích ngược (KHÔNG mass rename)

1. Freeze keys hiện tại làm **stable wire IDs**; display name đẹp chỉ sống ở FE labels.
2. Thêm 1 alias file versioned (mới, ví dụ `platforms/capability_aliases.py`),
   không sửa keys cũ — draft:
   `CAPABILITY_ALIASES_VERSION = 1`; `PLATFORM_CAPABILITY_ALIASES` + 
   `AGENT_CAPABILITY_ALIASES`: `{stable: {legacy: [...], label: ...}}`;
   `resolve_capability(raw)` normalize legacy→stable, unknown→raise.
3. Resolve tại đúng 2 choke points: `store.update_capability` + PATCH route
   (echo canonical + additive `resolved_from`); agent: resolve ở `router.route` output.
4. Envelope additive: giữ `capability` = stable id + optional `aliases`/`resolved_from`;
   persist stable id mới, backfill lazy on read.
5. Deprecation window ≥2 registry versions + log `deprecated_capability_key`;
   gỡ legacy chỉ sau khi grep journals/registry/FE selects zero-use. FE chỉ đổi labels.
6. Nếu B5 list đến từ ngoài repo sau này: ingest nó làm cột `legacy` của alias table,
   giữ wire keys hiện tại canonical.
