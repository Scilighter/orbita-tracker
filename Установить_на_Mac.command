#!/bin/zsh
set -e
cd "$(dirname "$0")"
echo "🚀 Установка нативного приложения ORBITA (OrbitTracker.app) в папку /Applications..."
rm -rf /Applications/OrbitTracker.app
cp -R ./OrbitTracker.app /Applications/OrbitTracker.app
xattr -cr /Applications/OrbitTracker.app 2>/dev/null || true
echo "✅ Успешно установлено! Запускаем ORBITA..."
open /Applications/OrbitTracker.app
