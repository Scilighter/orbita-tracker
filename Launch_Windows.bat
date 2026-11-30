@echo off
chcp 65001 >nul
setlocal
set "APP_URL=file:///%~dp0web\index.html"
set "APP_URL=%APP_URL:\=/%"

echo Запуск ORBITA 3D Satellite Tracker...
where msedge >nul 2>nul
if %errorlevel%==0 (
    start "" msedge --app="%APP_URL%" --window-size=1420,880
    exit /b 0
)
where chrome >nul 2>nul
if %errorlevel%==0 (
    start "" chrome --app="%APP_URL%" --window-size=1420,880
    exit /b 0
)
start "" "%~dp0web\index.html"
