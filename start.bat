@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   NAIWA TOILET FINDER - REACT + GIN
echo ============================================
echo.

if not exist "frontend\dist\index.html" (
  echo [1/2] Frontend build not found. Building React app...
  pushd frontend
  if not exist "node_modules" (
    call npm install --no-audit --no-fund
    if errorlevel 1 (
      echo npm install failed. Please install Node.js 20+ and run npm install manually.
      popd
      pause
      exit /b 1
    )
  )
  call npm run build
  if errorlevel 1 (
    echo Frontend build failed.
    popd
    pause
    exit /b 1
  )
  popd
) else (
  echo [1/2] Frontend build found.
)

echo [2/2] Starting Gin server on http://127.0.0.1:8090
echo       Data stays in data\naiwa.json (atomic write + .bak backup).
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
