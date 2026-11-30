"""PoC A: Embedded Harness — import deerflow-harness + extension-api from venv, call read-only APIs."""
import json, sys, traceback

results = {"poc": "A-embedded-harness", "checks": []}

def check(name, fn):
    try:
        out = fn()
        results["checks"].append({"name": name, "status": "PASS", "detail": out})
    except Exception as e:
        results["checks"].append({"name": name, "status": "FAIL", "detail": f"{type(e).__name__}: {e}\n{traceback.format_exc(limit=3)}"})

def t_import_harness():
    import deerflow
    return f"deerflow OK file={deerflow.__file__}"

def t_import_extapi():
    import deerflow_extension_api as api
    return f"API_VERSION={api.API_VERSION}"

def t_config_readonly():
    from deerflow.config import app_config as ac
    fns = [n for n in dir(ac) if not n.startswith("_")][:12]
    return f"app_config attrs sample={fns}"

def t_knowledge_scope_pure():
    from deerflow.knowledge_scope import canonicalize_knowledge_scope
    r = canonicalize_knowledge_scope({"version": 1, "mode": "all"})
    return f"canonicalize -> {r}"

def t_schedules_pure():
    from deerflow.scheduler.schedules import normalize_cron_expression, parse_interval_seconds
    c = normalize_cron_expression(" 0 9 * * * ")
    s = parse_interval_seconds({"every_seconds": 300})
    return f"cron={c!r} interval={s}"

def t_resolve_class_readonly():
    from deerflow.reflection.resolvers import resolve_class
    from deerflow.sandbox.sandbox_provider import SandboxProvider
    cls = resolve_class("deerflow.sandbox.local:LocalSandboxProvider", SandboxProvider)
    return f"resolved={cls.__name__} subclass_ok={issubclass(cls, SandboxProvider)}"

check("import-harness", t_import_harness)
check("import-extension-api", t_import_extapi)
check("config-readonly", t_config_readonly)
check("knowledge-scope-pure", t_knowledge_scope_pure)
check("schedules-pure", t_schedules_pure)
check("resolve-class-readonly", t_resolve_class_readonly)

print(json.dumps(results, indent=2, ensure_ascii=False))
npass = sum(1 for c in results["checks"] if c["status"] == "PASS")
print(f"\nPoC-A: {npass}/{len(results['checks'])} PASS", file=sys.stderr)
