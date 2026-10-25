@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Building naiwa-server.exe ...
go build -trimpath -ldflags "-s -w" -o naiwa-server.exe ./cmd/server
if errorlevel 1 (
  echo Build failed. Is Go installed and on PATH?
  pause
  exit /b 1
)
echo.
echo Build complete: %CD%\naiwa-server.exe
echo Run start.bat to launch.
pause
