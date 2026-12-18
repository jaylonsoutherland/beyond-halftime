"""Run Beyond Halftime on loopback and pair the Windows user's default browser."""
from argparse import ArgumentParser
from threading import Event, Thread
import webbrowser

import uvicorn

from .main import create_app
from .privacy import LaunchAccess

HOST = "127.0.0.1"
PORT = 5173

def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--members", action="store_true", help="Require Jaylon or Kyle's password")
    parser.add_argument("--no-open", action="store_true", help="Keep the existing browser session during a restart")
    args = parser.parse_args()
    members_only = args.members
    access = None if members_only else LaunchAccess()
    server = uvicorn.Server(uvicorn.Config(create_app(launch=access, members_only=members_only), host=HOST, port=PORT, proxy_headers=False))
    finished = Event()

    def open_browser():
        while not server.started:
            if finished.wait(0.05):
                return
        path = "/members/jaylon" if access is None else f"/#launch={access.code}"
        opened = webbrowser.open(f"http://{HOST}:{PORT}" + path, new=2)
        if not opened:
            print("Couldn't open your default browser. Check your Windows browser settings and start Beyond Halftime again.")

    if not args.no_open:
        Thread(target=open_browser, daemon=True).start()
    try:
        server.run()
    finally:
        finished.set()

if __name__ == "__main__":
    main()

