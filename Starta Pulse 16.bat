@echo off
rem Starts Pulse 16 and opens it in the browser. Close this window to stop the app.
title Pulse 16
cd /d "%~dp0"
echo Updating Pulse 16...
git pull --ff-only
echo Checking packages...
call npm.cmd install --no-audit --no-fund
echo Starting Pulse 16. Keep this window open while you play.
call npm.cmd run dev -- --open
echo.
echo Pulse 16 has stopped. If something went wrong, the message is above.
pause
