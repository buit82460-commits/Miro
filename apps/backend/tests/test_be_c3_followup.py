"""BE-C-3 (F-RVW-05/06 + day-plan lock + reliability): offline, khong browser that.

Chay: MIRO_BE_DB_DIR=%TEMP%\\miro-be-c3\\var python -m pytest tests/test_be_c3_followup.py -q
"""
import hashlib
import sys
import threading
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))


# ---- F-RVW-05: match_eye_records home = miro.eye.threads ----
def test_match_home_is_eye_threads_shim_identity():
    import miro.eye.threads as eye_threads
    import miro.publishing.publisher as pub
    assert callable(eye_threads.match_eye_records)
    assert pub.match_eye_records is eye_threads.match_eye_records


def test_match_correct_owner_and_tag():
    from miro.eye.threads import match_eye_records
    recs = [{"author": "@alice", "tag": "#dub111111",
             "url": "https://www.threads.com/@alice/post/P1",
             "post_id": "P1", "has_video": False}]
    hit = match_eye_records(recs, "alice", "#dub111111", "", [])
    assert hit and hit["post_id"] == "P1" and hit["match"] == "eye-tag"


def test_match_wrong_actor_denied():
    from miro.eye.threads import match_eye_records
    recs = [{"author": "@bob", "tag": "#dub111111",
             "url": "https://www.threads.com/@bob/post/P9",
             "post_id": "P9", "has_video": False}]
    assert match_eye_records(recs, "alice", "#dub111111", "x", []) is None


def test_match_tag_mismatch_returns_none():
    from miro.eye.threads import match_eye_records
    recs = [{"author": "@alice", "tag": "#dub222222",
             "url": "https://www.threads.com/@alice/post/P2",
             "post_id": "P2", "has_video": False}]
    assert match_eye_records(recs, "alice", "#dub111111", "", []) is None


# ---- F-RVW-06b: run_reconcile sai arg -> fix ----
def test_run_reconcile_post_id_match(tmp_path):
    from miro.adapters import threads as T
    hit = T.run_reconcile("P1", "alice", [{
        "author": "@alice", "tag": "#dub999999",
        "url": "https://www.threads.com/@alice/post/P1",
        "post_id": "P1", "has_video": False}])
    assert hit["receipt"] == "VERIFIED" and hit["url"].endswith("/P1")


def test_run_reconcile_unknown_when_no_match():
    from miro.adapters import threads as T
    out = T.run_reconcile("ZZZ", "alice", [{
        "author": "@alice", "tag": "#dub111111",
        "url": "https://www.threads.com/@alice/post/P1",
        "post_id": "P1", "has_video": False}])
    assert out["receipt"] == "UNKNOWN"


def test_run_reconcile_wrong_actor_unknown():
    from miro.adapters import threads as T
    out = T.run_reconcile("P1", "alice", [{
        "author": "@bob", "tag": "#dub111111",
        "url": "https://www.threads.com/@bob/post/P1",
        "post_id": "P1", "has_video": False}])
    assert out["receipt"] == "UNKNOWN"


# ---- F-RVW-06c: caption parity lock ----
def test_caption_parity_all_edge_cases():
    from miro.adapters.core import SPECS, text_for, unique_tag as core_tag
    from miro.publishing.publisher import Intent, caption_for, unique_tag as pub_tag
    cases = [
        {"shortcode": "s123456", "title": "Hello", "description": "World", "tags": ["x"]},
        {"shortcode": "abc001", "title": "t", "description": "d"},  # shortcode it so
        {"shortcode": "nodigits", "text": "bai dai #dub1234567"},  # tag 7 so
        {"shortcode": "x", "title": "Video by Foo"},  # title mau
        {"shortcode": "y99", "title": "A" * 600, "description": "B"},  # trim
    ]
    for item in cases:
        assert text_for(SPECS["threads"], item) == caption_for(item)
        assert core_tag(item) == pub_tag(item)
        intent = Intent.from_item(item, "alice")
        # tag strict: "" hoac dung 6 so
        assert intent.tag == "" or __import__("re").match(
            r"^#dub\d{6}$", intent.tag), intent.tag


# ---- F-RVW-06a: journal unify sha256 (khong raw text) ----
def test_core_journal_no_raw_text_sha256_only(tmp_path):
    from miro.adapters.core import PlatformWorker, SPECS, text_for
    base = tmp_path / "b"
    attempts = tmp_path / "a"
    attempts.mkdir(parents=True, exist_ok=True)
    worker = PlatformWorker(SPECS["threads"])

    class SpyPage:
        def submit_once(self, req):
            return {"receipt": "SUBMITTED", "url": "https://u/1"}

        def reconcile(self, req):
            return {}

        def release(self):
            pass

    item = {"shortcode": "jx1", "title": "t", "description": "d"}
    worker.run_batch([item], base, "alice", lambda: SpyPage(),
                     attempts_dir=attempts)
    journals = list(attempts.glob("*.json"))
    assert len(journals) == 1
    import json
    data = json.loads(journals[0].read_text(encoding="utf-8-sig"))
    assert "text" not in data
    expect = hashlib.sha256(
        text_for(SPECS["threads"], item).encode("utf-8")).hexdigest()
    assert data.get("text_sha256") == expect


# ---- Day-plan lock phoi hop BE-B: ensure/patch/reconcile_queue concurrent ----
# BE-C: store serialize in-process (module _STORE_LOCK) + tmp rieng moi writer
# + retry os.replace khi PermissionError. 2 test duoi la characterization:
# phai pass tren Windows (fail = race/fe regression).
def test_day_plan_concurrent_ensure_no_crash(tmp_path):
    """RCA repro: 16-thread ensure -> zero exception + plan parse duoc.

    Truoc fix: ~8/16 PermissionError (WinError 32, tmp-name co dinh chung).
    Sau fix: 0 exception, file la last-writer-wins hop le.
    """
    import json

    from miro.scheduling.store import ensure_day_plan, load_plan
    errors: list[str] = []

    def _worker(i: int) -> None:
        try:
            ensure_day_plan({"status": "active", "slots": []},
                            [{"task_id": f"t{i}"}],
                            var_dir=tmp_path, date_str="2026-11-28",
                            was_clean_shutdown=False)
        except Exception as exc:  # noqa: BLE001 — thu thap de assert tap trung
            errors.append(f"{type(exc).__name__}: {exc}")

    threads = [threading.Thread(target=_worker, args=(i,)) for i in range(16)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert errors == [], f"{len(errors)} writer loi: {errors[:3]}"
    plan = load_plan(tmp_path)
    assert isinstance(plan, dict) and plan.get("date") == "2026-11-28"
    json.dumps(plan)  # parse/serialize tron vong, khong torn
    assert plan["slots"], "phai co it nhat 1 slot (last-writer-wins)"


def test_day_plan_concurrent_touch_no_lost_queue(tmp_path):
    """N-thread touch_unknown tren CUNG plan in-memory (nhu Publisher.day_plan
    shared giua run_batch/reconcile) -> du N id trong reconcile_queue, zero
    exception.

    Truoc fix: PermissionError hang loat (tmp-name co dinh chung nhau).
    LWW tren snapshot rieng biet (moi thread load file rieng) van la
    behavior duoc chap nhan (deterministic, khong exception) — test nay khong
    doi hoi merge cross-snapshot (ngoai pham vi).
    """
    import threading as _th

    from miro.scheduling.store import ensure_day_plan, load_plan, touch_unknown
    policy = {"status": "active", "daily_cap": 16}
    items = [{"task_id": f"k{i}", "eligible": True} for i in range(16)]
    plan, _ = ensure_day_plan(policy, items, var_dir=tmp_path,
                              date_str="2026-11-28")
    errors: list[str] = []
    _barrier = _th.Barrier(16)

    def _worker(task_id: str) -> None:
        try:
            _barrier.wait(timeout=30)
            touch_unknown(plan, task_id, tmp_path)
        except Exception as exc:  # noqa: BLE001
            errors.append(f"{type(exc).__name__}: {exc}")

    threads = [_th.Thread(target=_worker, args=(f"k{i}",))
               for i in range(16)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert errors == [], f"{len(errors)} writer loi: {errors[:3]}"
    assert sorted(plan.get("reconcile_queue") or []) == sorted(
        f"k{i}" for i in range(16)), "mat queue entry tren shared plan"
    final = load_plan(tmp_path)
    assert sorted(final.get("reconcile_queue") or []) == sorted(
        f"k{i}" for i in range(16)), "file persist thieu queue entry"


def test_reconcile_queue_roundtrip_cancel_recovery(tmp_path):
    from miro.scheduling import schedule as S
    from miro.scheduling.store import ensure_day_plan, load_plan, save_plan
    policy = {"status": "active", "daily_cap": 10}
    items = [{"task_id": "k1", "eligible": True},
             {"task_id": "k2", "eligible": True}]
    plan, _ = ensure_day_plan(policy, items, var_dir=tmp_path,
                              date_str="2026-11-28")
    S.record_submit_unknown(plan, "k1")  # UNKNOWN giu slot + vao queue
    save_plan(plan, tmp_path)
    reloaded = load_plan(tmp_path)
    assert reloaded["reconcile_queue"] == ["k1"]  # restart van con queue
    S.mark_slot_verified(reloaded, "k1")  # reconcile verified -> ra queue
    assert reloaded["reconcile_queue"] == []
    states = {s["task_id"]: s.get("state") for s in reloaded["slots"]}
    assert states["k1"] == "verified" and states["k2"] == "pending"


def test_patch_status_pause_blocks_due(tmp_path):
    from miro.scheduling import schedule as S
    plan = {"status": "paused", "date": "2026-11-28",
            "slots": [{"task_id": "p1", "state": "pending",
                       "planned_at": "2026-11-28T01:00:00+07:00"}]}
    from miro.publishing.publisher import Intent
    intents = [Intent(intent_id="p1", owner="a", text="x",
                      shortcode="p1")]
    due, deferred = S.select_due_intents(plan, intents,
                                         "2026-11-28T10:00:00+07:00")
    assert due == [] and deferred and deferred[0]["reason"] == "PAUSED"


# ---- Browser/Desktop reliability gaps (offline probes) ----
def test_live_chrome_fail_closed_no_reconnect(monkeypatch):
    """Behavioral no-reconnect probe: fail-closed + exactly 1 attempt.

    Fakes playwright's chromium.connect_over_cdp to count attempts and
    fail; connect_over_cdp must raise RegistryError after EXACTLY ONE
    attempt (no retry/reconnect loop). Offline, no real browser/egress.
    """
    import asyncio

    from miro.browser import live_chrome as LC
    from miro.browser.errors import RegistryError
    attempts: list[str] = []

    class _FakeChromium:
        async def connect_over_cdp(self, endpoint):
            attempts.append(endpoint)
            raise ConnectionError("no chrome here")

    class _FakePW:
        chromium = _FakeChromium()

        async def start(self):
            return self

        async def stop(self):
            return None

    import playwright.async_api as _pw

    class _Starter:
        async def start(self):
            return _FakePW()

    monkeypatch.setattr(_pw, "async_playwright", lambda: _Starter())

    with __import__("pytest").raises(RegistryError):
        asyncio.run(LC.connect_over_cdp("http://127.0.0.1:1/none"))
    assert len(attempts) == 1, \
        f"phai chi 1 connect attempt (no reconnect loop), got {len(attempts)}"


def test_desktop_epoch_stale_denied_receipt(tmp_path):
    from miro.desktop.gate import init_job, transfer_job, gate
    import importlib as _il
    D = _il.import_module("miro.desktop.dispatch")
    init_job(tmp_path, "j1", holder="A")
    ok, _ = gate(tmp_path, "j1", "A", 1)
    assert ok is True
    transfer_job(tmp_path, "j1", "B")
    ok2, detail = gate(tmp_path, "j1", "A", 1)  # epoch cu -> deny
    assert ok2 is False and "STALE_EPOCH" in str(detail)
    ok3, out = D.dispatch_window(tmp_path, "w1", "j1", "A", 1,
                                  lambda: {"ok": True})
    assert ok3 is False  # stale worker khong duoc dieu khien


def test_notepad_pilot_regression(tmp_path):
    """Notepad pilot regression: full run_notepad_pilot pipeline on FakeOps.

    Restored from pre-73af5ed (FakeOps run, ok=True + react fired once).
    Offline: no real Notepad/CLI/desktop side effects. Complements (not
    duplicates) test_desktop_watcher.py: this is the job-9 acceptance pin
    inside the BE-C3 followup file.
    """
    from miro.desktop.gate import current_epoch, init_job
    from miro.workflows.notepad_pilot import run_notepad_pilot

    class FakeOps:
        def __init__(self):
            self.writes = 0

        def find_window(self, title_substr="Notepad"):
            return {"window_id": "win-9", "title": "Untitled - Notepad"}

        def snapshot(self, window_id):
            return {"window_id": window_id, "state": "Untitled - Notepad"}

        def write(self, window_id, ref, text):
            self.writes += 1
            return {"ok": True, "window": window_id,
                    "ref": ref, "value": text}

    init_job(tmp_path, "job-9", holder="A")
    assert current_epoch(tmp_path, "job-9") == 1
    ops = FakeOps()
    fired: list = []
    ok, out = run_notepad_pilot(tmp_path, "job-9", "A", 1, "pilot text",
                                ops=ops, react=fired.append)
    assert ok is True
    assert len(fired) == 1 and ops.writes == 1
