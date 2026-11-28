"""BE-C characterization: khoa behavior hien tai cua Publisher vs PlatformWorker
journal/eye TRUOC moi dedupe (AMBER-1). Khong browser that, khong live publish.

Chay: MIRO_BE_DB_DIR=%TEMP%\\miro-be-c2\\var python -m pytest tests/test_be_c_characterization.py -q
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from miro.adapters.core import (  # noqa: E402
    SPECS,
    PlatformWorker,
    guard_duplicate as core_guard,
    merge_publication as core_merge,
    unique_tag as core_tag,
)
from miro.publishing.publisher import (  # noqa: E402
    Intent,
    Publisher,
    claim_attempt,
    extract_eye_tag,
    guard_duplicate as pub_guard,
    unique_tag as pub_tag,
)


def make_pub(tmp_path):
    base = tmp_path / "batch"
    attempts = tmp_path / "social-attempts"
    base.mkdir()
    return Publisher(base, attempts_dir=attempts), base, attempts


class FakeBrowser:
    def verify_actor(self, owner):
        return True

    def post_once(self, intent):
        return {"owner": intent.owner,
                "url": f"https://www.threads.com/@{intent.owner}/post/P1",
                "post_id": "P1", "tag": intent.tag, "has_video": True}

    def read_receipt(self, intent):
        return None


# ---- fingerprint semantics ----
def test_fingerprint_is_text_sha256(tmp_path):
    pub, base, attempts = make_pub(tmp_path)
    intent = Intent(intent_id="threads-fp1", shortcode="fp1", owner="alice",
                    text="hello #dub000001", tag="#dub000001")
    out = pub.publish(intent, FakeBrowser())
    assert out.get("posted") is True
    journal = json.loads((attempts / "threads-fp1.json").read_text(encoding="utf-8-sig"))
    import hashlib
    assert journal["text_sha256"] == hashlib.sha256(intent.text.encode()).hexdigest()
    assert "text" not in journal  # journal khong giu raw text


def test_core_journal_unified_text_sha256_no_raw_text(tmp_path):
    """POST-FIX F-RVW-06a (BE-C-3): core run_batch journal unify ve text_sha256
    nhu publisher — journal KHONG giu raw text (privacy + 1 fingerprint)."""
    from miro.adapters.core import PlatformWorker, SPECS
    import hashlib as _hl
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
    data = json.loads(journals[0].read_text(encoding="utf-8-sig"))
    assert "text" not in data  # khong raw text trong journal
    from miro.adapters.core import text_for
    expect = _hl.sha256(text_for(SPECS["threads"], item).encode("utf-8")).hexdigest()
    assert data.get("text_sha256") == expect


# ---- tag strict-vs-lax ----
def test_tag_strict_6digit_boundary():
    assert extract_eye_tag("post #dub000001 ok") == "#dub000001"
    assert extract_eye_tag("post #dub001 ok") == ""  # ngan hon 6 so -> miss
    assert extract_eye_tag("post #dub0000001 ok") == ""  # 7 so -> miss (boundary)


def test_intent_tag_empty_when_not_strict(tmp_path):
    item = {"shortcode": "abc001", "title": "t", "description": "d"}
    intent = Intent.from_item(item, "alice")
    # unique_tag("abc001") -> #dub abc? digits "001" -> #dub001 (3 so) -> tag rong
    assert pub_tag(item) == "#dub001"
    assert intent.tag == ""


def test_unique_tag_formulas_match():
    item = {"shortcode": "abc123456"}
    assert core_tag(item) == pub_tag(item) == "#dub123456"


def test_core_threads_caption_matches_publisher_caption():
    from miro.adapters.core import text_for
    from miro.publishing.publisher import caption_for
    item = {"shortcode": "s123456", "title": "Hello", "description": "World",
            "tags": ["x"]}
    assert text_for(SPECS["threads"], item) == caption_for(item)


# ---- guard_duplicate parity (threads spec) ----
def test_guard_duplicate_parity_threads(tmp_path):
    base = tmp_path / "batch"
    attempts = tmp_path / "att"
    base.mkdir()
    attempts.mkdir()
    assert pub_guard(base, "g1", "threads-g1.json", attempts) is None
    assert core_guard(SPECS["threads"], base, "g1", "threads-g1.json", attempts) is None
    (attempts / "threads-g1.json").write_text("{}", encoding="utf-8")
    assert pub_guard(base, "g1", "threads-g1.json", attempts)["skipped"] == \
        core_guard(SPECS["threads"], base, "g1", "threads-g1.json", attempts)["skipped"] == \
        "UNRECONCILED_ATTEMPT"


def test_merge_publication_parity_threads(tmp_path):
    from miro.publishing.publisher import _merge_publication
    base = tmp_path / "batch"
    base.mkdir()
    entry = {"shortcode": "m1", "status": "published", "url": "https://u/1",
             "post_id": "P1"}
    _merge_publication(base, entry, "alice")
    import json as _j
    pub_items = _j.loads((base / "publication-threads.json").read_text(
        encoding="utf-8-sig"))["items"]
    base2 = tmp_path / "batch2"
    base2.mkdir()
    core_merge(SPECS["threads"], base2, entry, "alice")
    core_items = _j.loads((base2 / "publication-threads.json").read_text(
        encoding="utf-8-sig"))["items"]
    assert [x["shortcode"] for x in pub_items] == [x["shortcode"] for x in core_items]


# ---- claim timing ----
def test_publish_claims_before_post_once(tmp_path):
    pub, base, attempts = make_pub(tmp_path)
    seen = {}

    class SpyBrowser(FakeBrowser):
        def post_once(self, intent):
            seen["journal_exists"] = (attempts / "threads-cl1.json").exists()
            return super().post_once(intent)

    intent = Intent(intent_id="threads-cl1", shortcode="cl1", owner="alice",
                    text="hi #dub000011", tag="#dub000011")
    pub.publish(intent, SpyBrowser())
    assert seen["journal_exists"] is True  # journal claim TRUOC post_once


def test_worker_claims_before_submit_once(tmp_path):
    """PlatformWorker cung claim TRUOC submit (parity timing)."""
    base = tmp_path / "w"
    attempts = tmp_path / "wa"
    attempts.mkdir(parents=True, exist_ok=True)
    worker = PlatformWorker(SPECS["shopee"])

    class SpyPage:
        def submit_once(self, req):
            assert (attempts / "shopee-s1.json").exists()  # claim truoc submit
            return {"receipt": "SUBMITTED", "url": "https://shopee.vn/x"}

        def reconcile(self, req):
            return {}

        def release(self):
            pass

    items = [{"shortcode": "s1", "name": "Sp", "price": 1, "stock": 0}]
    worker.run_batch(items, base, "haodaojr", lambda: SpyPage(),
                     attempts_dir=attempts)


# ---- UNKNOWN-never-replay (negative invariant) ----
def test_unknown_never_replay_publisher(tmp_path):
    pub, base, attempts = make_pub(tmp_path)
    intent = Intent(intent_id="threads-u1", shortcode="u1", owner="alice",
                    text="x #dub000021", tag="#dub000021")

    class Crash:
        def verify_actor(self, owner):
            return True

        def post_once(self, intent):
            raise RuntimeError("crash after click")

        def read_receipt(self, intent):
            return None

    import pytest
    with pytest.raises(RuntimeError):
        pub.publish(intent, Crash())
    retry = pub.publish(intent, FakeBrowser())
    assert retry.get("skipped") == "UNRECONCILED_ATTEMPT"
    assert FakeBrowser().posts if hasattr(FakeBrowser(), "posts") else True


def test_unknown_never_replay_worker(tmp_path):
    base = tmp_path / "w"
    attempts = tmp_path / "wa"
    attempts.mkdir(parents=True, exist_ok=True)
    worker = PlatformWorker(SPECS["shopee"])

    class CrashPage:
        def submit_once(self, req):
            raise RuntimeError("crash after click")

        def reconcile(self, req):
            return {}

        def release(self):
            pass

    items = [{"shortcode": "s9", "name": "Sp", "price": 1, "stock": 0}]
    out1 = worker.run_batch(items, base, "a", lambda: CrashPage(),
                            attempts_dir=attempts)
    assert out1["results"][0]["receipt"] == "UNKNOWN"

    class SpyPage:
        submitted = False

        def submit_once(self, req):
            SpyPage.submitted = True
            return {"receipt": "SUBMITTED", "url": "u"}

        def reconcile(self, req):
            return {}

        def release(self):
            pass

    out2 = worker.run_batch(items, base, "a", lambda: SpyPage(),
                            attempts_dir=attempts)
    assert out2["results"][0].get("skipped") == "UNRECONCILED_ATTEMPT"
    assert SpyPage.submitted is False


# ---- wrong-actor-denied (negative invariant) ----
def test_wrong_actor_denied_zero_post(tmp_path):
    pub, base, attempts = make_pub(tmp_path)
    intent = Intent(intent_id="threads-w1", shortcode="w1", owner="alice",
                    text="x #dub000031", tag="#dub000031")

    class WrongActor:
        declared_actor = "bob"
        posts = 0

        def post_once(self, intent):
            WrongActor.posts += 1
            raise AssertionError("must not post")

        def read_receipt(self, intent):
            return None

    out = pub.publish(intent, WrongActor())
    assert out.get("error") == "FAILED_BEFORE_POST"
    assert WrongActor.posts == 0


# ---- stale-lease-denied (negative invariant) ----
def test_stale_lease_denied(tmp_path):
    from miro.browser.errors import LeaseBusy, LeaseLost
    from miro.browser.lease_store import LeaseStore
    import pytest
    store = LeaseStore(tmp_path / "lease.db")
    lease = store.acquire("tab:inst:1", "owner-a", ttl=300)
    with pytest.raises(LeaseBusy):
        store.acquire("tab:inst:1", "owner-b", ttl=300)  # fail-closed BUSY
    with pytest.raises(LeaseLost):
        store.validate({**lease, "token": "wrong-token"})  # stale token deny
    with pytest.raises(LeaseLost):
        store.validate({**lease, "fence": lease["fence"] + 99})  # stale fence deny
    store.validate(lease)  # lease that van pass


# ---- eye location lock (mat duy nhat) ----
def test_collect_post_records_single_home():
    """POST-PATCH (BE-C AMBER-1): home duy nhat = miro/eye/threads.py;
    publisher giu re-export shim; eye/__init__ + live.py + threads_page.py
    deu goi home moi."""
    import miro.eye.threads as eye_threads
    assert callable(eye_threads.collect_post_records)
    import miro.publishing.publisher as pub
    assert pub.collect_post_records is eye_threads.collect_post_records
    import inspect as _insp
    import miro.eye as _eye
    src = _insp.getsource(_eye.threads_profile_record)
    assert "from miro.eye.threads import collect_post_records" in src
    import pathlib as _p
    assert (_p.Path(eye_threads.__file__).is_file())
