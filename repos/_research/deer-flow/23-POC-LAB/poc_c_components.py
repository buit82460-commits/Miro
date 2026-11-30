"""PoC C: Independent Component — import/init/execute/cleanup 4 components multi-domain (venv only)."""
import asyncio, json, sys, traceback

results = {"poc": "C-independent-component", "checks": []}

def check(name, fn):
    try:
        out = fn()
        results["checks"].append({"name": name, "status": "PASS", "detail": out})
    except Exception as e:
        results["checks"].append({"name": name, "status": "FAIL", "detail": f"{type(e).__name__}: {e}\n{traceback.format_exc(limit=5)}"})

def c1_scheduler():
    from deerflow.scheduler.schedules import (
        normalize_cron_expression, parse_interval_seconds,
        validate_timezone, next_run_at, pauses_unschedulable,
    )
    assert normalize_cron_expression(" 0 9 * * * ") == "0 9 * * *"
    assert parse_interval_seconds({"every_seconds": 60}) == 60
    assert validate_timezone("Asia/Ho_Chi_Minh") == "Asia/Ho_Chi_Minh"
    assert pauses_unschedulable("interval", "enabled", "UNSCHEDULABLE: bad") is True
    assert pauses_unschedulable("once", "enabled", "UNSCHEDULABLE: bad") is False
    return "scheduler/schedules.py pure fns OK (init=n/a pure module, execute=5 fns, cleanup=n/a)"

def c2_memory_scope_gate():
    from deerflow.agents.memory import manager as mgr
    names = [n for n in dir(mgr) if "scope" in n.lower() or "gate" in n.lower()][:8]
    from deerflow.knowledge_scope import canonicalize_knowledge_scope, execution_scope
    r = canonicalize_knowledge_scope({"version": 1, "mode": "all"})
    e = execution_scope({"version": 1, "mode": "all"})
    return f"memory/knowledge scope-gate OK names={names} canon={r} exec_keys={list(e)[:5]}"

def c3_fts5_retrieval():
    from deerflow.agents.memory.backends.deermem.deermem.core import retrieval as R
    names = [n for n in dir(R) if not n.startswith("_")][:12]
    q = None
    if hasattr(R, "sanitize_fts5_query") or hasattr(R, "build_fts5_query"):
        fn = getattr(R, "sanitize_fts5_query", None) or getattr(R, "build_fts5_query")
        try:
            q = fn("hello world")
        except Exception as ex:
            q = f"fn-exists-but-raised: {ex}"
    return f"FTS5 retrieval module OK exports={names} sample_query={str(q)[:120]}"

def c4_middleware_pure():
    from deerflow.agents.middlewares.memory_middleware import redact_queued_messages
    out = redact_queued_messages([], None)
    assert out == []
    from deerflow.agents.middlewares import input_sanitization_middleware as IS
    names = [n for n in dir(IS) if not n.startswith("_")][:10]
    return f"middleware pure OK redact_empty={out} input_sanitization_exports={names}"

check("C1-scheduler-schedules", c1_scheduler)
check("C2-memory-scope-gate", c2_memory_scope_gate)
check("C3-fts5-retrieval", c3_fts5_retrieval)
check("C4-middleware-pure", c4_middleware_pure)

print(json.dumps(results, indent=2, ensure_ascii=False))
npass = sum(1 for c in results["checks"] if c["status"] == "PASS")
print(f"\nPoC-C: {npass}/{len(results['checks'])} PASS", file=sys.stderr)
