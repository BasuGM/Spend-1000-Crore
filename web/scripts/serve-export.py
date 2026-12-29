#!/usr/bin/env python3
"""
Local preview server for the Spend ₹10,000 Crore static export (web/out/).
Supports optional NEXT_PUBLIC_BASE_PATH (e.g. /Spend-1000-Crore) and SPEND_PORT.
"""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import os
import posixpath


WEB_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = WEB_DIR / "out"
BASE_PATH = os.environ.get("NEXT_PUBLIC_BASE_PATH", "").rstrip("/")
PORT = int(os.environ.get("SPEND_PORT", "8080"))


class ExportHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path: str) -> str:
        clean = urlsplit(path).path
        if BASE_PATH:
            if clean == BASE_PATH or clean == f"{BASE_PATH}/":
                clean = "/"
            elif clean.startswith(f"{BASE_PATH}/"):
                clean = clean[len(BASE_PATH) :]
            else:
                return str(OUT_DIR / "__nonexistent__")
        rel = posixpath.normpath(clean).lstrip("/")
        candidate = OUT_DIR / rel
        if candidate.is_dir():
            return str(candidate / "index.html")
        if not candidate.exists() and (OUT_DIR / rel / "index.html").exists():
            return str(OUT_DIR / rel / "index.html")
        return str(candidate)

    def do_GET(self) -> None:
        clean = urlsplit(self.path).path
        if BASE_PATH and clean in ("", "/"):
            self.send_response(302)
            self.send_header("Location", f"{BASE_PATH}/")
            self.end_headers()
            return
        super().do_GET()


def main() -> None:
    if not OUT_DIR.is_dir():
        raise SystemExit("Static export web/out/ not found. Run `npm run build` first.")
    handler = partial(ExportHandler, directory=str(OUT_DIR))
    server = ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    url = f"http://127.0.0.1:{PORT}{BASE_PATH}/"
    print(f"Serving Spend ₹10,000 Crore static export at {url}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped preview server.")


if __name__ == "__main__":
    main()
