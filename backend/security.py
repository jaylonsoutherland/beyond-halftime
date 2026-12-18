import hashlib
import secrets
import time
from getpass import getpass

from sqlalchemy import delete
from sqlalchemy.dialects.sqlite import insert
from .db import connect, member_profiles, one, save, seed, sessions, users

def digest(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=16384, r=8, p=1).hex()

def password_hash(password):
    salt = secrets.token_bytes(16)
    return salt.hex() + ":" + digest(password, salt)

# Provide equivalent work for unknown accounts so login errors do not disclose user IDs.
DUMMY_HASH = password_hash(secrets.token_urlsafe(32))

def matches(password, saved):
    salt, hashed = saved.split(":", 1)
    return secrets.compare_digest(hashed, digest(password, bytes.fromhex(salt)))

def hash_token(token):
    """Store a digest for session and invitation tokens."""
    return hashlib.sha256(token.encode()).hexdigest()

LOCAL_OWNER = "@local-owner"
MEMBERS = ("jaylon", "kyle")

def create_session(db, username, seconds=28800):
    token = secrets.token_urlsafe(32)
    now = int(time.time())
    db.execute(delete(sessions).where(sessions.c.expires <= now))
    db.execute(sessions.insert().values(id=hash_token(token), user=username, expires=now + seconds))
    return token

def local_owner_session(db, seconds):
    for username, role in ((LOCAL_OWNER, "admin"), ("jaylon", "analyst")):
        if not one(db, users, users.c.id == username):
            db.execute(insert(users).values(id=username, role=role, password=DUMMY_HASH).on_conflict_do_nothing())
    return create_session(db, LOCAL_OWNER, seconds)

def login(db, username, password, *, seconds=28800, allowed_users=None):
    profile = one(db, member_profiles, member_profiles.c.username == username.casefold())
    if profile:
        username = profile["member"]
    user = one(db, users, users.c.id == username)
    valid = matches(password, user["password"] if user else DUMMY_HASH)
    if not user or not valid:
        return None
    if username == LOCAL_OWNER or (allowed_users is not None and username not in allowed_users):
        return None
    return create_session(db, username, seconds), user

def actor(db, token):
    if not token or len(token) > 128:
        return None
    session = one(db, sessions, sessions.c.id == hash_token(token), sessions.c.expires > int(time.time()))
    return one(db, users, users.c.id == session["user"]) if session else None

if __name__ == "__main__":
    import argparse
    from dotenv import load_dotenv
    load_dotenv()
    parser = argparse.ArgumentParser()
    parser.add_argument("username")
    parser.add_argument("--role", choices=["admin", "analyst", "viewer"], required=True)
    args = parser.parse_args()
    import re
    args.username = args.username.lower()
    if not re.fullmatch(r"[a-z][a-z0-9_-]{1,31}", args.username):
        parser.error("Use 2 to 32 lowercase letters, numbers, hyphens or underscores.")
    if args.username == "admin" and args.role != "admin":
        parser.error("The admin account requires the admin role")
    if args.role == "analyst" and args.username not in {"jaylon", "kyle"}:
        parser.error("Use jaylon or kyle for an analyst account.")
    password = getpass("Password (12+ characters): ")
    if len(password) < 12 or len(password) > 256 or getpass("Repeat password: ") != password:
        raise SystemExit("Use a matching password of 12–256 characters.")
    engine = connect()
    seed(engine)
    with engine.begin() as db:
        save(db, users, {"id": args.username}, {"role": args.role, "password": password_hash(password)})
        db.execute(delete(sessions).where(sessions.c.user == args.username))
    print("Account saved.")

