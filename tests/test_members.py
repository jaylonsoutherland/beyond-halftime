from secrets import token_urlsafe

from fastapi.testclient import TestClient

from backend import db
from backend.main import create_app
from backend.privacy import COOKIE, REMEMBER_SECONDS, LaunchAccess
from backend.rubrics import STANDS
from backend.security import DUMMY_HASH, LOCAL_OWNER, create_session, password_hash
from backend.shared import shared_app


def test_member_boundary_publication_and_one_time_password_reset(tmp_path):
    engine = db.connect(tmp_path / "members.sqlite")
    db.seed(engine)
    owner_password = token_urlsafe(24)
    with engine.begin() as connection:
        for user, role, password in [(LOCAL_OWNER, "admin", DUMMY_HASH),
                                     ("jaylon", "admin", password_hash(owner_password)),
                                     ("guest", "viewer", password_hash(owner_password))]:
            connection.execute(db.users.insert().values(id=user, role=role, password=password))
        old_local_token = create_session(connection, LOCAL_OWNER)
        guest_token = create_session(connection, "guest")
        db.save(connection, db.personal_lists, {"user": LOCAL_OWNER}, {
            "revision": 1, "data": {"title": "My saved list", "rubric": "stands", "entries": []},
        })

    app = create_app(engine, members_only=True)
    with (TestClient(app, base_url="http://127.0.0.1") as owner,
          TestClient(app, base_url="http://127.0.0.1") as kyle,
          TestClient(app, base_url="http://127.0.0.1") as visitor):
        assert visitor.get("/api/health").json()["password_sign_in"]
        for token in (old_local_token, guest_token):
            assert visitor.get("/api/auth/session", headers={"Cookie": COOKIE + "=" + token}).status_code == 401
        assert visitor.get("/api/members/rankings/custom").status_code == 401
        credentials = {"username": "guest", "password": owner_password}
        assert visitor.post("/api/auth/login", json=credentials).status_code == 401
        login = owner.post("/api/auth/login", json={**credentials, "username": "jaylon", "remember": True})
        assert login.status_code == 200
        assert f"Max-Age={REMEMBER_SECONDS}" in login.headers["set-cookie"]
        assert "HttpOnly" in login.headers["set-cookie"]
        assert owner.get("/api/my-list").json()["title"] == "My saved list"

        setup = owner.post("/api/members/kyle/reset")
        assert setup.status_code == 200
        code = setup.json()["code"]
        kyle_password = token_urlsafe(24)
        assert visitor.post("/api/auth/reset", json={"code": code, "password": kyle_password}).status_code == 200
        assert visitor.post("/api/auth/reset", json={"code": code, "password": kyle_password}).status_code == 400
        assert kyle.post("/api/auth/login", json={"username": "kyle", "password": kyle_password}).status_code == 200
        assert kyle.post("/api/members/kyle/reset").status_code == 403
        assert kyle.get("/api/admin/audit").status_code == 403

        category = STANDS[0]["key"]
        url = "/api/members/rankings/custom"
        for client, member, mark in [(owner, "jaylon", 9.2), (kyle, "kyle", 8.4)]:
            draft = client.get("/api/my-list").json()
            draft["entries"] = [{"band": "jackson", "scores": {category: mark}, "reasoning": f"{member} note"}]
            saved = client.put("/api/my-list", json=draft).json()
            assert member not in client.get(url).json()
            assert client.post(url, params={"revision": draft["revision"]}).status_code == 409
            result = client.post(url, params={"revision": saved["revision"]})
            assert result.status_code == 200
            assert result.json()["entries"][0]["average"] == mark

        assert owner.get(url).json() == kyle.get(url).json()
        assert owner.get(url).json()["jaylon"]["entries"][0]["average"] == 9.2
        assert owner.get("/api/my-list").json()["entries"][0]["reasoning"] == "jaylon note"
        assert kyle.get("/api/my-list").json()["entries"][0]["reasoning"] == "kyle note"

        # Both members open the same film with separate scorecards.
        selection = {"band": "jackson", "youtube": "ICE0oKVHqVE"}
        film = "/api/members/evaluations/from-film"
        imported = owner.post(film, json=selection)
        assert imported.status_code == 200, imported.text
        performance = imported.json()["id"]
        assert kyle.post(film, json=selection).json()["id"] == performance
        evaluation = f"/api/members/evaluations/{performance}"
        marks = {item["key"]: 9.2 for item in STANDS}
        assert owner.put(evaluation, json={"scores": marks, "notes": "Jaylon's review"}).status_code == 200
        assert kyle.get(evaluation).json() is None
        assert owner.get("/api/members/dashboard").json()["drafts"] == [performance]
        assert kyle.get("/api/members/dashboard").json()["drafts"] == []
        assert owner.put(evaluation, json={"scores": marks, "notes": "Jaylon’s published review", "published": True}).status_code == 200
        shared_performance = next(row for row in kyle.get("/api/performances").json() if row["id"] == performance)
        assert shared_performance["evaluations"][0]["notes"] == "Jaylon’s published review"
        assert owner.get("/api/members/dashboard").json()["published_count"] == 1
        assert kyle.get(evaluation).json() is None
        assert kyle.put(evaluation, json={"scores": {category: 8.1}}).status_code == 200
        assert owner.get(evaluation).json()["scores"][category] == 9.2
        assert kyle.get("/api/members/dashboard").json()["drafts"] == [performance]

        reset_code = owner.post("/api/members/kyle/reset").json()["code"]
        changed = token_urlsafe(24)
        assert visitor.post("/api/auth/reset", json={"code": reset_code, "password": changed}).status_code == 200
        assert kyle.get("/api/auth/session").status_code == 401
        assert kyle.post("/api/auth/login", json={"username": "kyle", "password": kyle_password}).status_code == 401
        assert kyle.post("/api/auth/login", json={"username": "kyle", "password": changed}).status_code == 200
        assert kyle.get(url).json()["kyle"]["entries"][0]["average"] == 8.4
    engine.dispose()

def test_laptop_owner_can_issue_a_profile_specific_passcode(tmp_path):
    engine = db.connect(tmp_path / "local-members.sqlite")
    db.seed(engine)
    launch = LaunchAccess()
    app = create_app(engine, launch=launch)
    with (TestClient(app, base_url="http://127.0.0.1") as owner,
          TestClient(app, base_url="http://127.0.0.1") as visitor):
        endpoint = "/api/members/jaylon/reset"
        assert visitor.get("/api/auth/profiles").json() == {}
        assert visitor.post(endpoint).status_code == 401
        assert owner.post("/api/auth/launch", json={"code": launch.code}).status_code == 200
        assert owner.post(endpoint, headers={"Origin": "https://example.com"}).status_code == 403
        code = owner.post(endpoint).json()["code"]
        assert code.startswith("BH-")
        password = token_urlsafe(24)
        body = {"code": code, "password": password, "member": "kyle"}
        assert visitor.post("/api/auth/reset", json=body).status_code == 400
        assert visitor.post("/api/auth/reset", json={**body, "member": "jaylon"}).status_code == 200
        assert visitor.get("/api/auth/session").status_code == 401
        assert visitor.post("/api/auth/login", json={"username": "jaylon", "password": password}).json()["user"] == "jaylon"
        assert visitor.put("/api/members/appearance", json={"initials": "jS2"}).json() == {"initials": "JS2"}
        assert owner.get("/api/auth/profiles").json() == {"jaylon": "JS2"}
        assert visitor.get("/api/admin/audit").status_code == 403
        assert visitor.post(endpoint).status_code == 403
    engine.dispose()


def test_private_https_boundary_does_not_replace_member_authentication(tmp_path):
    engine = db.connect(tmp_path / "shared-members.sqlite")
    db.seed(engine)
    password = token_urlsafe(24)
    with engine.begin() as connection:
        connection.execute(db.users.insert().values(id="jaylon", role="admin", password=password_hash(password)))
    hostname = "laptop.example.ts.net"
    identity = {"Tailscale-User-Login": "test-member@example.com"}
    app = shared_app(hostname, engine)
    with TestClient(app, base_url="https://" + hostname) as client:
        assert client.get("/api/health").status_code == 403
        assert client.get("/api/health", headers=identity).status_code == 200
        assert client.get("/api/members/dashboard", headers=identity).status_code == 401
        credentials = {"username": "jaylon", "password": password, "remember": True}
        response = client.post("/api/auth/login", headers={**identity, "Origin": "https://" + hostname}, json=credentials)
        assert response.status_code == 200
        assert "Secure" in response.headers["set-cookie"]
        assert "HttpOnly" in response.headers["set-cookie"]
        assert "SameSite=strict" in response.headers["set-cookie"]
        assert client.get("/api/admin/audit", headers=identity).status_code == 403
        assert client.get("/api/members/dashboard", headers=identity).status_code == 200
        assert client.get("http://" + hostname + "/api/health", headers=identity).status_code == 403
    engine.dispose()
