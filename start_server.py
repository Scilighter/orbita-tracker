#!/usr/bin/env python3
"""
ORBITA — Локальный веб-сервер в 1 клик (не требует установки библиотек).
Запускает приложение на http://127.0.0.1:8440 и открывает браузер автоматически.
В этом режиме также доступна установка настольного PWA-приложения в Chrome / Edge / Safari!
"""

import http.server
import os
import socketserver
import threading
import webbrowser

PORT = 8440


def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    web_dir = os.path.join(base_dir, "web")
    os.chdir(web_dir)

    handler = http.server.SimpleHTTPRequestHandler
    socketserver.TCPServer.allow_reuse_address = True

    port = PORT
    while port < PORT + 20:
        try:
            httpd = socketserver.TCPServer(("127.0.0.1", port), handler)
            break
        except OSError:
            port += 1

    url = f"http://127.0.0.1:{port}/index.html"
    print("=" * 62)
    print("  🛰️  ORBITA — 3D Мониторинг спутников Земли в реальном времени")
    print(f"  🌐 Откройте в браузере: {url}")
    print("  Нажмите Ctrl+C для остановки сервера.")
    print("=" * 62)

    threading.Timer(0.4, lambda: webbrowser.open(url)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nСервер остановлен.")
        httpd.server_close()


if __name__ == "__main__":
    main()
