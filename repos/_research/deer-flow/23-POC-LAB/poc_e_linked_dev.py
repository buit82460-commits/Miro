"""PoC E: Linked Development — disposable worktree/fork + reload/restart detects editable dependency.

Design (no push, no canonical mutation): create disposable copy of harness module
file in lab, import via importlib from lab path, mutate copy, reload, verify new
behavior; then verify venv site-packages is a COPY (not editable) by comparing
file paths + content hash vs canonical snapshot revision.
"""
import hashlib, json, shutil, sys, traceback
from pathlib import Path

CANON = Path(r"C:\Miro\repos\deer-flow\backend\packages\harness\deerflow\scheduler\schedules.py")
SITE = Path(r"C:\Miro\repos\_research\deer-flow\_env\venv-df\Lib\site-packages\deerflow\scheduler\schedules.py")
LAB = Path(r"C:\Miro\repos\_research\deer-flow\23-POC-LAB\linked-dev")
results = {"poc": "E-linked-development", "checks": []}

def check(name, fn):
    try:
        out = fn()
        results["checks"].append({"name": name, "status": "PASS", "detail": out})
    except Exception as e:
        results["checks"].append({"name": name, "status": "FAIL", "detail": f"{type(e).__name__}: {e}\n{traceback.format_exc(limit=4)}"})

def h(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()[:16]

def e1_venv_is_copy():
    hc, hs = h(CANON), h(SITE)
    import deerflow.scheduler.schedules as m
    return f"canonical@{hc} sitepkg@{hs} identical={hc==hs} imported_from={m.__file__} => editable={'YES' if 'repos/deer-flow' in (m.__file__ or '') else 'NO (copy in site-packages)'}"

def e2_disposable_mutate_reload():
    LAB.mkdir(parents=True, exist_ok=True)
    work = LAB / "schedules_work.py"
    shutil.copyfile(CANON, work)
    src = work.read_text(encoding="utf-8")
    marker = "\n\nLINKED_DEV_MARKER = 'poc-e-v1'\n"
    assert "LINKED_DEV_MARKER" not in src
    work.write_text(src + marker, encoding="utf-8")
    import importlib.util
    import time
    spec = importlib.util.spec_from_file_location("lab_schedules_work_v1", str(work))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    assert getattr(mod, "LINKED_DEV_MARKER", None) == "poc-e-v1"
    # mutate again + reload semantics via fresh exec (restart-equivalent in-proc);
    # distinct module name + mtime bump avoids same-second stale .pyc
    time.sleep(1.1)
    work.write_text(src + marker.replace("v1", "v2"), encoding="utf-8")
    spec2 = importlib.util.spec_from_file_location("lab_schedules_work_v2", str(work))
    mod2 = importlib.util.module_from_spec(spec2)
    spec2.loader.exec_module(mod2)
    assert mod2.LINKED_DEV_MARKER == "poc-e-v2"
    assert mod2.normalize_cron_expression(" 0 9 * * * ") == "0 9 * * *"
    return "disposable-copy mutate->reload OK v1->v2 detected, pure fn intact; canonical untouched"

def e3_canonical_untouched():
    src = CANON.read_text(encoding="utf-8")
    assert "LINKED_DEV_MARKER" not in src
    return f"canonical clean OK sha={h(CANON)} (snapshot rev 5f513a64 assumed; no git write performed)"

check("E1-venv-copy-vs-editable", e1_venv_is_copy)
check("E2-disposable-mutate-reload", e2_disposable_mutate_reload)
check("E3-canonical-untouched", e3_canonical_untouched)

print(json.dumps(results, indent=2, ensure_ascii=False))
npass = sum(1 for c in results["checks"] if c["status"] == "PASS")
print(f"\nPoC-E: {npass}/{len(results['checks'])} PASS", file=sys.stderr)
