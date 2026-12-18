"""Run the members-only app behind the laptop's private Tailscale HTTPS listener."""
import re
from argparse import ArgumentParser

import uvicorn
from fastapi import Request
from fastapi.responses import JSONResponse

from .main import create_app

PORT = 5180


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--hostname", required=True, help="This device's Tailscale DNS name")
    args = parser.parse_args()
    hostname = args.hostname.rstrip(".").lower()
    if not re.fullmatch(r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+ts\.net", hostname):
        parser.error("Use this device's full Tailscale DNS name.")

    uvicorn.run(shared_app(hostname), host="127.0.0.1", port=PORT, proxy_headers=True, forwarded_allow_ips="127.0.0.1")


def shared_app(hostname, engine=None):
    app = create_app(engine, allowed_hosts=(hostname,), members_only=True)

    @app.middleware("http")
    async def private_transport(request: Request, call_next):
        # Serve strips spoofed identities, and Funnel supplies no identity.
        # The header admits the connection only. Member identity comes from the password.
        if request.url.scheme != "https" or not request.headers.get("Tailscale-User-Login"):
            return JSONResponse({"detail": "Connect using the private Tailscale link."}, 403,
                                headers={"Cache-Control": "no-store"})
        return await call_next(request)

    return app


if __name__ == "__main__":
    main()
