# -*- coding: utf-8 -*-
"""
UrbanTopo-Studio Launcher: Next-Gen Scientific Spatial Analytics Web Platform
============================================================================
Launches a high-performance local server and opens UrbanTopo-Studio in your browser.
"""

import os
import sys
import webbrowser
import http.server
import socketserver
import threading

PORT = 8899
STUDIO_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "studio")

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=STUDIO_DIR, **kwargs)

def open_browser():
    url = f"http://localhost:{PORT}/index.html"
    print(f"[+] Launching UrbanTopo-Studio UI at: {url}")
    webbrowser.open(url)

def main():
    print("=" * 80)
    print("URBANTOPO-STUDIO: Scientific Spatial Graph Computing Engine")
    print(f"Serving studio directory: {STUDIO_DIR}")
    print(f"Local URL: http://localhost:{PORT}/index.html")
    print("=" * 80)

    # Allow socket reuse
    socketserver.TCPServer.allow_reuse_address = True
    
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        threading.Timer(1.0, open_browser).start()
        print(f"[+] Server active on port {PORT}. Press Ctrl+C to stop.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n[!] UrbanTopo-Studio server stopped.")

if __name__ == "__main__":
    main()
