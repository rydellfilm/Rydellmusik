@echo off
rem Starts Pulse 16 and opens it in the browser. Close this window to stop the app.
title Pulse 16
cd /d "%~dp0"

rem Already running? Then just open it.
powershell -NoProfile -Command "try{Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://localhost:5173 | Out-Null; exit 0}catch{exit 1}"
if %errorlevel%==0 (
  echo Pulse 16 is already running. Opening it...
  start "" http://localhost:5173
  timeout /t 3 >nul
  exit /b
)

echo Updating Pulse 16...
call git.exe pull --ff-only
echo Checking packages...
call npm.cmd install --no-audit --no-fund
echo Starting Pulse 16. Keep this window open while you play.
call npm.cmd run dev -- --open
echo.
echo Pulse 16 has stopped. If something went wrong, the message is above.
pause
