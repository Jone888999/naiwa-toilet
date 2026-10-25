@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   NAIWA TOILET FINDER - LOCAL GO SERVER
echo ============================================
echo.
echo Open: http://127.0.0.1:8090
echo LAN:  check the address printed below for mobile access
echo.

start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:8090'"

if exist "naiwa-server.exe" (
  naiwa-server.exe -addr 0.0.0.0:8090
) else (
  go run ./cmd/server -addr 0.0.0.0:8090
)

echo.
echo Server stopped. Press any key to close.
pause >nul
