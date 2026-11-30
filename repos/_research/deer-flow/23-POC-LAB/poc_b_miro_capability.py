"""PoC B: Direct Miro capability — REAL Miro read-only service exposed as DeerFlow extension tool.

Miro real source: C:\\Miro\\apps\\backend\\src\\miro\\scheduling\\schedule.py :: build_day_plan
(ृead-only pure function, no DB, no side effect). Wrapped as an extension-api
ModelTool/BackendAction-style async handler; a simulated DeerFlow extension host
invokes it and validates the structured result. Fixture used ONLY for host-simulation
contract check, clearly marked.
"""
import asyncio, json, sys, traceback
from pathlib import Path

MIRO_SRC = Path(r"C:\Miro\apps\backend\src")
sys.path.insert(0, str(MIRO_SRC))

results = {"poc": "B-miro-capability", "checks": [], "miro_source": str(MIRO_SRC / "miro" / "scheduling" / "schedule.py")}

def check(name, fn):
    try:
        if asyncio.iscoroutinefunction(fn):
            out = asyncio.run(fn())
        else:
            out = fn()
        results["checks"].append({"name": name, "status": "PASS", "detail": out})
    except Exception as e:
        results["checks"].append({"name": name, "status": "FAIL", "detail": f"{type(e).__name__}: {e}\n{traceback.format_exc(limit=5)}"})

def b1_import_real_miro():
    import miro.scheduling.schedule as sched
    assert callable(sched.build_day_plan)
    return f"REAL Miro import OK: {sched.__file__} :: build_day_plan"

def b2_execute_real():
    from miro.scheduling import schedule as sched
    plan = sched.build_day_plan("2026-11-30", {"daily_cap": 3, "window": {"start": "09:00", "end": "21:00"}}, [], [{"task_id": "t1"}, {"task_id": "t2"}])
    assert isinstance(plan, dict) and "slots" in plan, f"unexpected shape keys={list(plan)}"
    return f"REAL execute OK slots={len(plan['slots'])} first_keys={sorted(plan['slots'][0]) if plan['slots'] else []}"

async def b3_tool_handler_contract():
    """Wrap real Miro fn as extension-api ModelTool handler; host-sim invokes it."""
    from deerflow_extension_api.plugins import ModelTool, ToolContext
    from deerflow_extension_api.auth import ExtensionPrincipal
    from miro.scheduling import schedule as sched

    async def miro_day_plan_handler(args, ctx: ToolContext):
        plan = sched.build_day_plan(
            str(args.get("date", "2026-11-30")),
            args.get("policy", {"daily_cap": 5}),
            args.get("carryover", []),
            args.get("new_items", []),
        )
        return {"plan_date": plan.get("date"), "slot_count": len(plan.get("slots", [])), "slots": plan.get("slots", [])[:2]}

    tool = ModelTool(name="miro.day_plan", description="Miro read-only day-plan builder (REAL impl)",
                     input_schema={"type": "object"}, handler=miro_day_plan_handler)
    # FIXTURE (contract-test only): synthetic principal + args; impl under test is REAL Miro code.
    principal = ExtensionPrincipal(user_id="poc-lab-user", roles=["operator"])
    ctx = ToolContext(principal=principal, settings={}, thread_id="poc-thread", run_id="poc-run")
    res = await tool.handler({"date": "2026-11-30", "policy": {"daily_cap": 2}, "new_items": [{"task_id": "a"}]}, ctx)
    assert res["slot_count"] == 1 and res["plan_date"] == "2026-11-30", res
    return f"host-sim invoked REAL Miro via ModelTool OK -> {json.dumps(res)[:200]}"

check("B1-import-real-miro", b1_import_real_miro)
check("B2-execute-real-miro", b2_execute_real)
check("B3-extension-host-invoke", b3_tool_handler_contract)

print(json.dumps(results, indent=2, ensure_ascii=False))
npass = sum(1 for c in results["checks"] if c["status"] == "PASS")
print(f"\nPoC-B: {npass}/{len(results['checks'])} PASS", file=sys.stderr)
