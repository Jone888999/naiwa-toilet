@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Building React frontend...
pushd frontend
if not exist "node_modules" call npm install --no-audit --no-fund
call npm run build
if errorlevel 1 (
  echo Frontend build failed.
  popd
  pause
  exit /b 1
)
popd

echo Building naiwa-server.exe ...
go build -trimpath -ldflags "-s -w" -o naiwa-server.exe ./cmd/server
if errorlevel 1 (
  echo Build failed. Is Go 1.23+ installed and on PATH?
  pause
  exit /b 1
)

echo.
echo Build complete:
echo   %CD%\naiwa-server.exe
echo   %CD%\frontend\dist
echo Run start.bat to launch.
pause
