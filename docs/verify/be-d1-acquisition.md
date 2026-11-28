# BE-D1 Item 5 — Acquisition Enforcement Evidence (IMPLEMENTED, offline tests)

> BE-D1 scope: `research/acquisition.py` (new) + callers
> (`research/media_provider.py`, `studio/pipeline.py` download fn,
> `studio/media.py`, `adapters/{threads,flow,instagram}.py` download_one fns).
> No egress, no model fetch, mocks/fixtures only.

## 1. Shared choke point (new file)

`apps/backend/src/miro/research/acquisition.py` — single choke point, reused
(not triplicated) by all 7 entry points:

- `validate_url()` — https-only, domain allowlist, private-network
  (localhost/RFC1918/link-local) SSRF guard via resolved IPs, DNS fail-closed.
- Allowlist: `ALLOWLIST_DEFAULT` (youtube/youtu.be/tiktok/* incl. vm/vt) always;
  `ALLOWLIST_SOCIAL` (facebook/fb.watch/instagram) default OFF, opt-in per call;
  `ALLOWLIST_THREADS` / `ALLOWLIST_FLOW` per-adapter extras.
- `check_webpage_url()` — redirect validation: `--skip-download` resolve first,
  `webpage_url` host must be allowlisted https; cross-host redirect → refuse.
- Caps: `MAX_FILESIZE_ARG=200M` (`--max-filesize`), `MAX_DURATION_S=1800`
  pre-check → `TOO_LONG`, format `bv*[height<=360]+ba/b[height<=360]/b`,
  `--no-playlist`.
- Timeouts: resolve/metadata 60s, download 900s; timeout → kill + `.part` cleanup
  (`cleanup_part_files`).
- Storage: isolated temp only (`mi-ephem-*`), per-task quota 1GB
  (`check_dir_quota`), auto-cleanup incl. `.part`.
- Fail-closed codes: `YTDLP_MISSING / FETCH_FAILED / DOWNLOAD_FAILED / TOO_LONG`
  + `REFUSED_*` (EMPTY/SCHEME/HOST/DOMAIN/DNS/SSRF/REDIRECT/QUOTA).

## 2. Caller wiring (all entry points gated)

| Entry point | Change |
|---|---|
| `research/media_provider.py` `fetch_metadata` | via `acq.resolve_metadata` (validate+redirect+SSRF+duration); `TOO_LONG`/`REFUSED_*` → `ValueError`, rest → `RuntimeError` (compat) |
| `research/media_provider.py` `download_to_temp` | via `acq.download_capped` (same signature, same error mapping) |
| `research/media_provider.py` `validate_url` | new passthrough gate for pre-exec checks |
| `studio/pipeline.py` `LocalEngine.download` | via `acq.download_capped`; was `bv*+ba/b`+600s, no caps/allowlist → now research-standard (`YTDLP_MISSING`→`DOWNLOAD_UNAVAILABLE`, `TOO_LONG` passthrough, rest→`DOWNLOAD_FAILED`) |
| `studio/media.py` `resolve_media_url` | pre-gate via `acq.resolve_metadata` + post re-validate `webpage_url`; `guess_platform` UNCHANGED (label only, not a gate — stated in docstring) |
| `adapters/threads.py` `download_one` | via `acq.download_capped` + `ALLOWLIST_THREADS`; errors → `LiveChromeError(before_submit=True)` |
| `adapters/flow.py` `download_one` | via `acq.download_capped` + `ALLOWLIST_FLOW` |
| `adapters/instagram.py` `download_one` | via `acq.download_capped` + `allow_social=True` |

MEDIA_BYPASS guard updated: `tests/test_no_direct_media.py` ALLOW +=
`research/acquisition.py` (yt-dlp fetch only, analysis still via `media_intel`).

## 3. Tests (offline, mocked `_run`/monkeypatched `download_capped`)

New `apps/backend/tests/test_be_d1_acquisition.py` — **30 passed**:
validate allow/refuse ×6, redirect ×2, duration/quota/cleanup ×3,
resolve_metadata mocked ×5, download_capped mocked ×3,
caller routing ×11 (provider fetch/download, pipeline capped/refused/missing,
media resolve, 3 adapters incl. refused-before-submit).

Existing suites (isolated, no egress):
`test_research_media_provider` + `test_no_direct_media` + `test_adapters_full`
**15 passed**; `test_multimodal_agent` **13 passed** (m11/m12 slow ~60-76s each —
pre-existing `_native_python` subprocess probes, verified on stashed baseline:
57.8s single-test); `test_media_intel_native` **4 passed**;
`test_no_direct_browser` + `test_studio_p0_t3t4` **5 passed**.

## 4. Gaps closed vs remaining

- CLOSED: studio download GAP (no filesize/duration/allowlist/height cap),
  adapter download_one GAPs (no allowlist/caps/redirect/SSRF),
  `guess_platform`-as-gate confusion (docstring + code now explicit: label only),
  missing timeout-kill/part-cleanup/quota everywhere.
- REMAINING (out of BE-D1 scope, still BLOCKED): actual URL download needs
  per-task approval (policy proposal `be-yt-dlp-policy.md` still pending user H4);
  `yt-dlp` binary presence in prod unverified; fb/ig default-OFF (per-call opt-in
  only — no global switch added).
