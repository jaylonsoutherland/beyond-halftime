from fastapi.testclient import TestClient

from backend import db
from backend.main import create_app
from backend.security import password_hash

def test_personal_list_persists_and_is_private(tmp_path):
    path = tmp_path / "personal.sqlite"
    engine = db.connect(path)
    db.seed(engine)
    with engine.begin() as connection:
        for username in ("first", "second"):
            connection.execute(db.users.insert().values(id=username, role="viewer", password=password_hash("personal-list-test")))
    profile = {"title": "My top two", "rubric": "stands", "revision": 0, "entries": [
        {"band": "jackson", "scores": {"musicianship": 9.4, "tone": None}, "reasoning": "Clean attacks in the exposed passage."},
        {"band": "southern", "scores": {"musicianship": 8.8}, "reasoning": "Clear phrasing."},
    ]}
    with TestClient(create_app(engine), base_url="http://127.0.0.1") as client:
        assert client.get("/api/my-list").status_code == 401
        assert client.put("/api/my-list", json=profile).status_code == 401
        assert client.post("/api/auth/login", json={"username": "first", "password": "personal-list-test"}).status_code == 200
        assert len([band for band in client.get("/api/bands").json() if band.get("official_logo")]) == 53
        saved = client.put("/api/my-list", json=profile)
        assert saved.status_code == 200
        assert saved.json() == {**profile, "revision": 1}
        assert client.put("/api/my-list", json=profile).status_code == 409
        assert client.put("/api/my-list", json={**profile, "rubric": "halftime", "revision": 1}).status_code == 422
        assert client.get("/api/rankings").json()["rows"] == []
        assert client.post("/api/auth/login", json={"username": "second", "password": "personal-list-test"}).status_code == 200
        assert client.get("/api/my-list").json()["entries"] == []
    engine.dispose()
    with TestClient(create_app(db.connect(path)), base_url="http://127.0.0.1") as client:
        assert client.post("/api/auth/login", json={"username": "first", "password": "personal-list-test"}).status_code == 200
        assert client.get("/api/my-list").json() == {**profile, "revision": 1}



def test_presets_and_battle_wishlist_are_private(tmp_path):
    engine = db.connect(tmp_path / "formats.sqlite")
    db.seed(engine)
    with engine.begin() as connection:
        for username in ("first", "second"):
            connection.execute(db.users.insert().values(id=username, role="viewer", password=password_hash("personal-list-test")))
    with TestClient(create_app(engine), base_url="http://127.0.0.1") as client:
        assert client.get("/api/my-battles").status_code == 401
        assert client.post("/api/auth/login", json={"username": "first", "password": "personal-list-test"}).status_code == 200
        formats = {item["id"]: item for item in client.get("/api/my-list-formats").json()}
        assert formats["swac-top-three"]["limit"] == 3
        assert formats["swac-top-five"]["limit"] == 5
        assert {phase["id"]: phase["weight"] for phase in formats["gameday"]["phases"]} == {"zero": 25, "halftime": 50, "fifth": 25}
        top_three = "/api/my-lists/swac-top-three"
        assert client.put(top_three, json={"entries": [{"band": "howard"}]}).status_code == 422
        assert client.put(top_three, json={"entries": [{"band": band} for band in ("jackson", "southern", "grambling", "famu")]}).status_code == 422
        assert client.put(top_three, json={"entries": [{"band": "jackson", "scores": {"musicianship": 8.7}}]}).status_code == 200
        assert client.get("/api/my-lists/swac-top-five").json()["entries"] == []
        quarters = "/api/my-lists/quarters"
        assert client.put(quarters, json={"entries": [{"band": "jackson", "phase_scores": {"halftime": {"execution": 8}}}]}).status_code == 422
        payload = {"entries": [{"band": "jackson", "phase_scores": {"zero": {"musicianship": 9}, "fifth": {"musicianship": 8}}, "reasoning": "My two marks."}]}
        saved = client.put(quarters, json=payload)
        assert saved.status_code == 200
        assert client.get(quarters).json() == saved.json()
        assert client.get("/api/my-list").json()["entries"] == []
        matchup = {"kind": "percussion", "first": "jackson", "second": "southern", "notes": "Compare the battery parts."}
        duplicate = {**matchup, "first": "southern", "second": "jackson"}
        assert client.put("/api/my-battles", json={"entries": [matchup, duplicate]}).status_code == 422
        assert client.put("/api/my-battles", json={"entries": [matchup]}).status_code == 200
        assert client.get("/api/my-battles").json()["entries"] == [matchup]
        assert client.post("/api/auth/login", json={"username": "second", "password": "personal-list-test"}).status_code == 200
        assert client.get(quarters).json()["entries"] == []
        assert client.get("/api/my-battles").json()["entries"] == []

