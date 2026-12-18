from fastapi.testclient import TestClient
from backend import db
from backend.main import create_app, youtube_id
from backend.ranking import DEFAULT, performance_consensus, performance_score, rank
from backend.rubrics import STANDS
from backend.security import password_hash

def test_score_denominator_and_anchors():
    keys = [category["key"] for category in STANDS]
    assert all(len(category["anchors"]) == 10 for category in STANDS)
    data = dict.fromkeys(keys[:8], 8.6)
    data[keys[8]] = None
    assert performance_score(data, keys, 8) == (86, 8)
    assert performance_score(data, keys, 9) == (None, 8)

def test_performance_level_consensus_and_missing_composite():
    def e(analyst, normalized):
        return dict(analyst=analyst, normalized=normalized, scores={"musicianship": normalized / 10}, notes="")
    duo = [e("jaylon", 80), e("kyle", 100)]
    solo = [e("jaylon", 70)]
    assert performance_consensus(duo, "consensus", DEFAULT)["disagreement"] == {"musicianship": 2}
    bands = [{"id": "x", "status": "active"}]
    samples = {"x": [{"kind": "halftime", "evaluations": e} for e in (duo, solo)]}
    all_row = rank(bands, samples, "all", "consensus", DEFAULT)[0]
    assert (all_row["score"], all_row["rank"], all_row["sample"]) == (80, 1, 2)
    composite = rank(bands, samples, "gameday", "consensus", DEFAULT)[0]
    assert composite["score"] is None and composite["rank"] is None
    assert composite["missing"] == ["fifth", "zero"]

def test_rank_total_uses_only_eligible_components():
    bands = [{"id": "x", "status": "active"}]
    shows = {
        "x": [
            {"kind": kind, "evaluations": [{"analyst": "jaylon", "normalized": score, "scores": {}, "notes": ""}]}
            for kind, score in [("zero", 70), ("halftime", 90), ("fifth", 80), ("stand", 10)]
        ]
    }
    row = rank(bands, shows, "gameday", "consensus", DEFAULT)[0]
    assert row["score"] == 82.5 and row["sample"] == 3

def test_youtube_validation():
    assert youtube_id("https://youtu.be/eVtRBHANCmE?t=30") == "eVtRBHANCmE"
    assert youtube_id("https://www.youtube.com/shorts/eVtRBHANCmE") == "eVtRBHANCmE"
    assert youtube_id("https://youtube.com.bad.test/watch?v=eVtRBHANCmE") is None
    assert youtube_id("https://youtu.be/eVtRBHANCmE/extra") is None

def test_end_to_end_write_restart_and_snapshot(tmp_path):
    path = tmp_path / "test.sqlite"
    engine = db.connect(path)
    db.seed(engine)
    with engine.begin() as conn:
        for name, role in [("jaylon", "analyst"), ("admin", "admin")]:
            conn.execute(db.users.insert().values(id=name, role=role, password=password_hash("test-passphrase")))
    with TestClient(create_app(engine), base_url='http://127.0.0.1') as client:
        assert client.get("/api/health").json()["status"] == "ok"
        assert client.get("/api/bands").status_code == 401
        assert client.get("/api/admin/performances").status_code == 401

        def auth(name):
            response = client.post("/api/auth/login", json={"username": name, "password": "test-passphrase"})
            assert response.status_code == 200
            token = response.cookies["bh_session"]
            client.cookies.clear()
            return {"Cookie": "bh_session=" + token}

        analyst, admin = auth("jaylon"), auth("admin")
        assert len(client.get("/api/bands", headers=admin).json()) == 53
        assert len(client.get("/api/external", headers=admin).json()) == 4
        assert not client.get("/api/rankings", headers=admin).json()["rows"]
        assert client.put("/api/admin/settings", json=DEFAULT, headers=analyst).status_code == 403
        show = {"band": "jackson", "event": "Test Show", "kind": "zero", "date": "2026-05-01"}
        item = client.post("/api/admin/performances", json=show, headers=analyst)
        assert item.status_code == 201, item.text
        assert client.post("/api/admin/performances", json=show, headers=analyst).status_code == 409
        prefix = "/api/admin/performances/" + str(item.json()["id"])
        marks = {category["key"]: 8.2 for category in STANDS[:8]}
        assert client.put(prefix + "/evaluation", json={"scores": marks}, headers=analyst).status_code == 200
        assert not client.get("/api/performances", headers=analyst).json()
        assert client.put(prefix + "/evaluation", json={"scores": marks, "published": True}, headers=analyst).status_code == 422
        clip = {"url": "https://youtu.be/eVtRBHANCmE", "title": "Test clip", "verified": True}
        assert client.post(prefix + "/videos", json=clip, headers=analyst).status_code == 200
        assert client.get("/api/performances", headers=analyst).json()[0]["evaluations"] == []
        assert client.put(prefix + "/evaluation", json={"scores": marks, "published": True}, headers=analyst).status_code == 200
        assert client.get("/api/rankings", headers=analyst).json()["rows"][0]["eligibility"] == "provisional"
        assert client.put("/api/admin/settings", json={**DEFAULT, "minimum_performances": 1}, headers=admin).status_code == 200
        assert client.post("/api/admin/snapshots", headers=admin).status_code == 201
        assert client.put("/api/admin/settings", json=DEFAULT, headers=admin).status_code == 200
    engine.dispose()
    with TestClient(create_app(db.connect(path)), base_url='http://127.0.0.1') as restarted:
        show = restarted.get("/api/performances", headers=analyst).json()[0]
        assert show["evaluations"][0]["normalized"] == 82
        assert restarted.get("/api/rankings", headers=analyst).json()["rows"][0]["rank"] is None
        snapshot = restarted.get("/api/snapshots", headers=analyst).json()[0]
        assert snapshot["version"] == 2 and snapshot["rows"][0]["rank"] == 1

