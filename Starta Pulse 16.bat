@echo off
rem Starts Pulse 16 and opens it in the browser. Close this window to stop the app.
title Pulse 16
cd /d "%~dp0"
git pull --ff-only >nul 2>&1
if not exist node_modules call npm.cmd install
call npm.cmd install --no-audit --no-fund >nul 2>&1
call npm.cmd run dev -- --open
