#!/usr/bin/env python3
"""
ORBITA — Локальный веб-сервер в 1 клик (не требует установки библиотек).
Запускает приложение на http://127.0.0.1:8440 и открывает браузер автоматически.
В этом режиме также доступна установка настольного PWA-приложения в Chrome / Edge / Safari,
а заменённые 3D-модели (.glb) и текстуры (.jpg) подхватываются мгновенно без кэша!
"""

import http.server
import os
import socketserver
import sys
import threading
import webbrowser

PORT = 8440


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    """Serve static files with Cache-Control: no-store so edited .glb/.jpg assets reload immediately."""

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        super().end_headers()


class ReusableThreadingTCPServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    web_dir = os.path.join(base_dir, "web")
    os.chdir(web_dir)

    httpd = None
    port = PORT
    while port < PORT + 20:
        try:
            httpd = ReusableThreadingTCPServer(("127.0.0.1", port), NoCacheHandler)
            break
        except OSError:
            port += 1

    if httpd is None:
        print(f"Ошибка: все порты в диапазоне {PORT}–{PORT + 19} заняты.", file=sys.stderr)
        sys.exit(1)

    url = f"http://127.0.0.1:{port}/index.html"
    print("=" * 62)
    print("  🛰️  ORBITA — 3D Мониторинг спутников Земли в реальном времени")
    print(f"  🌐 Откройте в браузере: {url}")
    print("  Нажмите Ctrl+C для остановки сервера.")
    print("=" * 62)

    if "--no-browser" not in sys.argv:
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nСервер остановлен.")
        httpd.server_close()


if __name__ == "__main__":
    main()
