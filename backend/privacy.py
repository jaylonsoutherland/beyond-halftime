"""Same-origin and session boundaries for local and private HTTPS access."""
import secrets
from collections import deque
from pathlib import Path
from threading import Lock
from time import monotonic

from fastapi import Request
from fastapi.responses import FileResponse, JSONResponse
from starlette.concurrency import run_in_threadpool
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .db import ROOT
from .security import MEMBERS, actor

COOKIE = "bh_session"
SESSION_SECONDS = 8 * 60 * 60
REMEMBER_SECONDS = 30 * 24 * 60 * 60
PUBLIC_API = {("GET", "/api/health"), ("GET", "/api/auth/profiles"), ("POST", "/api/auth/login"), ("POST", "/api/auth/launch"), ("POST", "/api/auth/reset")}

class LaunchAccess:
    """Exchange the launcher’s short-lived code for a single browser session."""

    def __init__(self):
        self.code = secrets.token_urlsafe(32)
        self.expires = monotonic() + 120
        self.lock = Lock()

    def exchange(self, code, issue_session):
        with self.lock:
            if self.code is None or monotonic() >= self.expires or not secrets.compare_digest(code, self.code):
                return None
            # Consume the code after the session is saved, while the lock is held.
            session = issue_session()
            self.code = None
            return session

class LoginThrottle:
    def __init__(self, limit=8, window=60):
        self.lock = Lock()
        self.attempts = deque()
        self.limit = limit
        self.window = window

    def reserve(self):
        now = monotonic()
        with self.lock:
            while self.attempts and self.attempts[0] <= now - self.window:
                self.attempts.popleft()
            if len(self.attempts) >= self.limit:
                return False
            self.attempts.append(now)
            return True

def private_boundary(app, engine, allowed_hosts, *, members_only=False, local_member_login=False):
    @app.middleware("http")
    async def guard(request: Request, call_next):
        path = request.url.path
        unsafe = request.method not in {"GET", "HEAD", "OPTIONS"}
        origin = request.headers.get("Origin")
        expected = f"{request.url.scheme}://{request.headers.get('Host', '')}"
        # Browser writes must come from the same origin that served the workspace.
        if unsafe and ((origin and origin != expected) or request.headers.get("Sec-Fetch-Site") == "cross-site"):
            response = JSONResponse({"detail": "Use your Beyond Halftime tab to make changes."}, 403)
        else:
            denial = None
            if path.startswith("/api/") and (request.method, path) not in PUBLIC_API:
                denial = await run_in_threadpool(access_denial, engine, request, members_only, local_member_login)
            response = denial or await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        response.headers["Content-Security-Policy"] = (
            "default-src 'none'; script-src 'self' https://www.youtube.com/iframe_api https://www.youtube.com/s/player/; "
            "style-src 'self' 'unsafe-inline'; "
            "font-src 'self'; media-src 'self'; img-src 'self' data: https:; connect-src 'self'; "
            "frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; "
            "base-uri 'none'; object-src 'none'; form-action 'self'"
        )
        return response

    app.add_middleware(TrustedHostMiddleware, allowed_hosts=allowed_hosts)

def access_denial(engine, request, members_only, local_member_login):
    token = request.cookies.get(COOKIE)
    user = None
    if token:
        with engine.connect() as connection:
            user = actor(connection, token)
    if not user or (members_only and user["id"] not in MEMBERS):
        return JSONResponse({"detail": "Sign in to continue."}, 401)
    if request.url.path.startswith("/api/admin/") and (
        members_only or (local_member_login and user["id"] in MEMBERS) or user["role"] not in {"admin", "analyst"}
    ):
        return JSONResponse({"detail": "This account lacks administrative access."}, 403)
    return None

def serve_application(app):
    frontend = (ROOT / "frontend" / "dist").resolve()

    @app.get("/{path:path}", include_in_schema=False)
    def application(path: str):
        if path == "api" or path.startswith("api/"):
            return JSONResponse({"detail": "Not found."}, 404)
        candidate = (frontend / path).resolve()
        if not candidate.is_relative_to(frontend):
            return JSONResponse({"detail": "Not found."}, 404)
        if path and candidate.is_file() and candidate.suffix in {".css", ".js", ".woff", ".woff2", ".jpg", ".png", ".ico", ".webm"}:
            return FileResponse(candidate)
        if Path(path).suffix:
            return JSONResponse({"detail": "Not found."}, 404)
        index = frontend / "index.html"
        if not index.is_file():
            return JSONResponse({"detail": "Build the frontend using scripts/setup.ps1."}, 503)
        return FileResponse(index)

