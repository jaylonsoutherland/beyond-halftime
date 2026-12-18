"""Start an isolated test server with disposable member accounts and SQLite data."""

import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
import uvicorn
from backend import db
from backend.main import create_app
from backend.privacy import LaunchAccess
from backend.security import DUMMY_HASH, LOCAL_OWNER, hash_token, password_hash

if __name__ == "__main__":
    members_only = "--members" in sys.argv
    with TemporaryDirectory() as directory:
        engine = db.connect(Path(directory) / "browser.sqlite")
        db.seed(engine)
        access = None if members_only else LaunchAccess()
        if access is not None:
            access.code = "test-launch-code".ljust(43, "0")
        with engine.begin() as connection:
            for name, role, token in [(LOCAL_OWNER, "admin", "isolated-owner"), ("guest", "viewer", "isolated-viewer")]:
                connection.execute(db.users.insert().values(id=name, role=role, password=DUMMY_HASH))
                connection.execute(db.sessions.insert().values(id=hash_token(token), user=name, expires=4102444800))
            if members_only:
                password = os.environ["BH_TEST_MEMBER_PASSWORD"]
                connection.execute(db.users.insert().values(id="jaylon", role="admin", password=password_hash(password)))
        try:
            uvicorn.run(create_app(engine, launch=access, members_only=members_only), host="127.0.0.1",
                        port=5175 if members_only else 5174, proxy_headers=False)
        finally:
            engine.dispose()

