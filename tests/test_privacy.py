from fastapi.testclient import TestClient
from backend import db
from backend.main import create_app
from backend.security import password_hash

def test_local_privacy_and_session_boundaries(tmp_path):
    engine = db.connect(tmp_path / "private.sqlite")
    db.seed(engine)
    with engine.begin() as connection:
        connection.execute(db.users.insert().values(id="guest", role="viewer", password=password_hash("local-test-password")))
    with TestClient(create_app(engine), base_url="http://127.0.0.1") as client:
        assert client.get("/api/health", headers={"Host": "other.example"}).status_code == 400
        for path in ("/api/bands", "/api/rankings", "/api/external", "/api/performances", "/api/admin/audit"):
            response = client.get(path)
            assert response.status_code == 401
            assert response.headers["Cache-Control"] == "no-store"
        credentials = {"username": "guest", "password": "local-test-password"}
        assert client.post("/api/auth/login", json=credentials, headers={"Origin": "https://other.example"}).status_code == 403
        login = client.post("/api/auth/login", json=credentials)
        assert login.status_code == 200 and "token" not in login.json()
        assert "HttpOnly" in login.headers["Set-Cookie"] and "SameSite=strict" in login.headers["Set-Cookie"]
        assert client.get("/api/bands").status_code == 200
        assert client.get("/api/admin/performances").status_code == 403
        assert client.get("/api/docs").status_code == 404
        assert client.get("/data/beyond-halftime.sqlite").status_code == 404
        assert client.delete("/api/auth/session").status_code == 200
        assert client.get("/api/bands", headers={"Cookie": "bh_session=" + login.cookies["bh_session"]}).status_code == 401
        invalid_credentials = {"username": "guest", "password": "wrong-password"}
        for attempt in range(7):
            assert client.post("/api/auth/login", json=invalid_credentials).status_code == 401
        assert client.post("/api/auth/login", json=credentials).status_code == 429


def test_local_launch_is_private_and_passwordless(tmp_path):
    import time
    from backend.privacy import LaunchAccess

    engine = db.connect(tmp_path / "launch.sqlite")
    access = LaunchAccess()
    code = access.code
    with TestClient(create_app(engine, launch=access), base_url="http://127.0.0.1") as client:
        assert client.get("/api/bands").status_code == 401
        assert client.post("/api/auth/login", json={"username": "admin", "password": "test"}).status_code == 401
        assert client.post("/api/auth/launch", json={"code": code}, headers={"Origin": "https://other.example"}).status_code == 403
        assert client.post("/api/auth/launch", json={"code": "A" * 43}).status_code == 401
        opened = client.post("/api/auth/launch", json={"code": code})
        assert opened.status_code == 200
        assert opened.json()["role"] == "admin"
        assert "HttpOnly" in opened.headers["Set-Cookie"]
        assert client.post("/api/auth/launch", json={"code": code}).status_code == 401
        assert client.get("/api/bands").status_code == 200
        show = {"band": "jackson", "kind": "zero", "event": "Local launch test", "date": "2026-10-17"}
        performance = client.post("/api/admin/performances", json=show)
        assert performance.status_code == 201
        path = "/api/admin/performances/" + str(performance.json()["id"]) + "/evaluation"
        assert client.put(path, json={"scores": {"musicianship": 8}}).status_code == 200
        assert client.get(path).json()["analyst"] == "jaylon"
        assert client.delete("/api/auth/session").status_code == 200
        assert client.get("/api/bands").status_code == 401
    expired = LaunchAccess()
    expired.expires = time.monotonic() - 1
    with TestClient(create_app(engine, launch=expired), base_url="http://127.0.0.1") as client:
        assert client.post("/api/auth/launch", json={"code": expired.code}).status_code == 401

