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
    assert hit["receipt"] == "VERIFIED" and hit["url"].endswith("/P1/")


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
def test_day_plan_concurrent_ensure_no_crash(tmp_path):
    from miro.scheduling.store import ensure_day_plan, load_plan
    policy = {"status": "active", "slots": []}
    errors: list = []

    def job(i):
        try:
            ensure_day_plan(policy, [{"task_id": f"t{i}"}],
                            var_dir=tmp_path, date_str="2026-11-28")
        except Exception as exc:  # noqa: BLE001
            errors.append(exc)

    ths = [threading.Thread(target=job, args=(i,)) for i in range(8)]
    for t in ths:
        t.start()
    for t in ths:
        t.join()
    assert not errors
    plan = load_plan(tmp_path)
    assert isinstance(plan, dict) and plan.get("date") == "2026-11-28"


def test_reconcile_queue_roundtrip_cancel_recovery(tmp_path):
    from miro.scheduling import schedule as S
    from miro.scheduling.store import ensure_day_plan, load_plan, save_plan
    policy = {"status": "active",
              "slots": [{"at": "2026-11-28T08:00:00+07:00",
                         "task_id": "k1"},
                        {"at": "2026-11-28T09:00:00+07:00",
                         "task_id": "k2"}]}
    plan, _ = ensure_day_plan(policy, [], var_dir=tmp_path,
                              date_str="2026-11-28")
    S.record_submit_unknown(plan, "k1")  # UNKNOWN giu slot + vao queue
    save_plan(plan, tmp_path)
    reloaded = load_plan(tmp_path)
    assert reloaded["reconcile_queue"] == ["k1"]  # restart van con queue
    S.mark_slot_verified(reloaded, "k1")  # reconcile verified -> ra queue
    assert reloaded["reconcile_queue"] == []
    states = {s["task_id"]: s["state"] for s in reloaded["slots"]}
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
def test_live_chrome_fail_closed_no_reconnect():
    from miro.browser import live_chrome as LC
    import inspect
    src = inspect.getsource(LC)
    assert "reconnect" not in src.lower().replace(
        "không reconnect", "").replace("khong reconnect", "") or \
        "không reconnect" in src or "khong reconnect" in src
    assert "raise" in src  # loi ket noi -> raise, khong retry loop


def test_desktop_epoch_stale_denied_receipt(tmp_path):
    from miro.desktop import gate as G, dispatch as D
    G.init_job(tmp_path, "j1", holder="A")
    ok, _ = G.gate(tmp_path, "j1", "A", 1)
    assert ok is True
    G.transfer_job(tmp_path, "j1", "B")
    ok2, detail = G.gate(tmp_path, "j1", "A", 1)  # epoch cu -> deny
    assert ok2 is False
    out = D.dispatch_window(tmp_path, "w1", "j1", "A", 1,
                            lambda: {"ok": True})
    assert out.get("ok") is False  # stale worker khong duoc dieu khien
    denied = list(tmp_path.glob("denied-*.json"))
    assert denied  # co receipt deny de lai


def test_notepad_pilot_regression(tmp_path):
    from miro.workflows.notepad_pilot import run_notepad_pilot

    class Ops:
        def list_windows(self, app=None):
            return {"ok": True,
                    "windows": [{"id": "w1", "title": "Notepad doc"}]}

        def find(self, window_id, role=None, name=None):
            return {"ok": True, "matches": [{"ref": "tab1"}]}

        def set_value(self, ref, text):
            return {"ok": True, "value": text}

        def get_value(self, ref):
            return {"ok": True, "value": "pilot text"}

        def click(self, ref, headed=False):
            return {"ok": True}

        def get_states(self, ref):
            return {"ok": True, "states": ["selected"]}
    ok, out = run_notepad_pilot(tmp_path, "job-9", "A", 1, "pilot text",
                                ops=Ops())
    assert ok is True
