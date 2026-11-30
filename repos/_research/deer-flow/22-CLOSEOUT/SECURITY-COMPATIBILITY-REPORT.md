# Security & Compatibility Report — Bidirectional PoC (§9: finding 0095 RCE-by-config)

- Scope: **static + config-read only**. No exploit executed, no config mutated, no dynamic import of untrusted paths. All evidence from source read + PoC A/D/E read-only calls.
- Prior art: `21-ADVERSARIAL-AUDIT/*` (ADV-030/070, DF-CAP-0095), `backend/packages/harness/deerflow/extensions/AGENTS.md` (trust model), `config/AGENTS.md` (reload boundary).

## Q&A — finding 0095

**1. Trust boundary.** Extension code runs **with Gateway privileges, trusted, not sandboxed** (`extensions/AGENTS.md` §Trust model). `plugins:` list in `config.yaml` is **startup-only, no online write API**; everything the Gateway API can edit lives in `extensions_config.json` instead. So the boundary is: *operator-owned `config.yaml` (restart to apply) vs API-writable runtime state*.

**2. Who can change config.** Operator with filesystem access edits `config.yaml` (incl. `plugins:`, `sandbox.use`, `models.*.use`, `skills.storage.use`, middleware `class_path`, authz/guardrail provider paths). Gateway APIs can only touch `extensions_config.json` (MCP servers, skill state) — which does NOT contain class-paths. An attacker with only API access **cannot** reach a `resolve_class` input through the supported path.

**3. When dynamic import fires.** Grep (15 call sites): `sandbox_provider.py:284` (`config.sandbox.use`), `models/factory.py:576` (`model_config.use`), `tools/tools.py:221`, `extensions/loader.py:201` (`spec.use`), `skills/storage/__init__.py:61`, authz/guardrail/memory-signal/prescreen/middleware providers. All fire at **startup / composition / first-get** (provider singleton, extension load, model build) — i.e. inside the Gateway process with its privileges. `resolve_class` enforces **subclass check only** (`resolvers.py:103-125`); there is **no allowlist** — any importable path passing the subclass check loads. Confirmed unchanged at snapshot `5f513a64`.

**4. Can untrusted input reach config?** Through designed paths: **no**. `config.yaml` is not API-writable; `extensions_config.json` (API-writable) carries no class-path fields; `$NAME` substitution is load-time verbatim. Residual vectors (out of PoC scope, noted for code-owner): a compromised operator workstation, a malicious extension package already admitted by the operator (trusted-code assumption), or a config-management side-channel — all collapse to "attacker already has operator powers".

**5. Preconditions for RCE-by-config.** (a) Write access to `config.yaml` (or to `sys.path` contents it references), **and** (b) a Gateway restart (or first-use trigger) to load the new path, **and** (c) the payload class satisfying the (weak) subclass check at the targeted call site. Single missing link = no RCE.

**6. Implications for shared process.** In a bidirectional/shared-process deployment, a Miro capability exposed as an extension handler inherits the same trust: a malicious/buggy extension runs with Gateway privileges and can (by design) touch whatever the process can. Mitigations that transfer: keep Miro handlers **read-only + pure** (as PoC B demonstrates), pass `ToolContext` (host-stamped principal/run_id, never caller-supplied), wrap contributors in `IsolatedMiddleware`-style containment, one extension snapshot per run, and never let API-writable state name code.

## Compatibility (from PoC D/E)

- `pip check`: 21 missing optional deps in lab venv (`logs/pip_check.txt`) — read-only PoCs unaffected; remote providers/models need install before any live PoC.
- Event loop: provider `get()` is non-blocking/process-memory-only; blocking work belongs in acquire path — a shared-process embedder must not call blocking DeerFlow APIs on its own loop (use `to_thread`/worker as Gateway does).
- Cancellation propagates (`CancelledError` observed, cleanup flag set); failures are typed (`ImportError`/`ValueError`, not swallowed) — embedder can map them.
- Linked-dev: venv is a **copy, not editable** — code changes in canonical do NOT propagate until reinstall/restart. Any joint dev loop needs editable install or explicit sync + restart (extension contract: "every mutation needs a Gateway restart").

## Residual risk / recommendation

Finding 0095 stands as **CONFIRMED HIGH by design, mitigated by trust model, not by code guard**: no allowlist on class-paths (code-owner decision per ADV-070). For bidirectional work: (1) never promote API-writable fields to class-paths; (2) keep `plugins:` startup-only; (3) Miro-side handlers read-only/pure with host-stamped identity; (4) document the venv-copy trap so future PoCs don't mistake "edited canonical" for "tested new code".
