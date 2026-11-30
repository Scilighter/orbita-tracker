#!/bin/zsh
cd "$(dirname "$0")"
if command -v python3 >/dev/null 2>&1; then
  python3 ./start_server.py
else
  open ./web/index.html
fi
