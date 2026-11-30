@echo off
chcp 65001 >nul
setlocal
set "TARGET=%~dp0Launch_Windows.bat"
set "SHORTCUT=%USERPROFILE%\Desktop\ORBITA Satellite Tracker.lnk"

powershell -NoProfile -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('%SHORTCUT%'); $s.TargetPath = '%TARGET%'; $s.WorkingDirectory = '%~dp0'; $s.Description = 'ORBITA 3D Satellite Tracker'; $s.Save()"
echo Ярлык "ORBITA Satellite Tracker" успешно создан на Рабочем столе!
pause
