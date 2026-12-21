#!/usr/bin/env python3
"""Standalone zero-dependency offline launcher for NetGit-Academy (PyInstaller compatible)."""

from __future__ import annotations
import functools
import http.server
import os
import socketserver
import sys
import threading
import webbrowser
from pathlib import Path


def resolve_dist_dir() -> Path:
    if hasattr(sys, "_MEIPASS"):
        bundled = Path(getattr(sys, "_MEIPASS")) / "dist"
        if bundled.exists():
            return bundled
    local = Path(__file__).resolve().parent.parent / "dist"
    if local.exists():
        return local
    raise FileNotFoundError("Built dist/ directory not found. Run 'npm run build' first.")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        return


def main() -> None:
    dist_dir = resolve_dist_dir()
    os.chdir(dist_dir)
    handler = functools.partial(QuietHandler, directory=str(dist_dir))
    with socketserver.TCPServer(("127.0.0.1", 0), handler) as httpd:
        port = httpd.server_address[1]
        url = f"http://127.0.0.1:{port}/index.html"
        print(f"NetGit Academy Desktop offline server running at {url}")
        print("Press Ctrl+C to quit.")
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down NetGit Academy Desktop.")


if __name__ == "__main__":
    main()
