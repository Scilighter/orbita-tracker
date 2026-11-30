#!/bin/zsh
set -e
cd "$(dirname "$0")"
echo "🔄 Обновление 3D-моделей (.glb), текстур (.jpg) и приложения OrbitTracker.app..."
python3 ./scripts/sync_assets.py
echo ""
echo "🎉 Готово! Можно открывать OrbitTracker.app или обновлять страницу в браузере."
