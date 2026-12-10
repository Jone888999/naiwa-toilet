@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   NAIWA DEV MODE (Vite HMR + Gin API)
echo ============================================
echo   Frontend: http://localhost:5173
echo   API     : http://127.0.0.1:8090
echo.

start "naiwa-api" cmd /k "cd /d %~dp0 && set NAIWA_DEV=1 && go run ./cmd/server -addr 127.0.0.1:8090 -dev"
start "naiwa-web" cmd /k "cd /d %~dp0frontend && npm run dev"

start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 4; Start-Process 'http://localhost:5173'"
echo Two windows were started. Close them to stop the dev servers.
