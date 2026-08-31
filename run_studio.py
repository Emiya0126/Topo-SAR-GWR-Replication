# -*- coding: utf-8 -*-
"""
Production Scientific Studio Launcher: Topo-SAR-GWR Engine v2.5-PRO
"""
import os
import sys
import webbrowser
import threading
import uvicorn

PORT = 8899

def open_browser():
    url = f"http://localhost:{PORT}/index.html"
    print(f"[+] Launching UrbanTopo::Studio in your browser: {url}")
    webbrowser.open(url)

def main():
    print("=" * 80)
    print("URBANTOPO::STUDIO - PRODUCTION SPATIAL GRAPH ECONOMETRICS PLATFORM")
    print(f"Backend Server: FastAPI + Uvicorn High-Throughput Engine")
    print(f"URL: http://localhost:{PORT}/index.html")
    print("=" * 80)
    
    threading.Timer(1.2, open_browser).start()
    
    from toposargwr.server.app import app
    uvicorn.run(app, host="127.0.0.1", port=PORT, log_level="warning")

if __name__ == "__main__":
    main()
