@echo off
rem Normally hands over to "Pulse 16 (utan fonster).vbs" so no console window stays open.
rem Run "Starta Pulse 16.bat visible" to keep the old window with the server output.
if /i not "%~1"=="visible" if exist "%~dp0Pulse 16 (utan fonster).vbs" (
  start "" wscript.exe "%~dp0Pulse 16 (utan fonster).vbs"
  exit
)
rem Visible mode: starts Pulse 16 and opens it in the browser. Close this window to stop the app.
title Pulse 16
cd /d "%~dp0"
rem Git and Node were installed after Windows started, so Explorer may not know their folders yet
set "PATH=%ProgramFiles%\nodejs;%ProgramFiles%\Git\cmd;%PATH%"

rem Always fetch the latest version first; a running app picks it up by itself
echo Updating Pulse 16...
call git.exe fetch origin main && call git.exe reset --hard origin/main
rem Hard gate: never start a version that can play synthesized or General MIDI sounds
node tools\no-synth-check.mjs
if errorlevel 1 (
  echo Pulse 16 was NOT started: the sound check found a way to play synth sounds.
  pause
  exit /b 1
)

rem Already running? Then just open it.
powershell -NoProfile -Command "try{Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://localhost:5173 | Out-Null; exit 0}catch{exit 1}"
if %errorlevel%==0 (
  echo Pulse 16 is already running. Opening it...
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\win\open-app.ps1"
  timeout /t 3 >nul
  exit /b
)

rem Stem separation helper (installed with "Installera stem-separering.bat"), runs minimized
if exist "%USERPROFILE%\pulse16-stems\Scripts\python.exe" (
  powershell -NoProfile -Command "try{Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 http://127.0.0.1:5199/health | Out-Null; exit 0}catch{exit 1}"
  if errorlevel 1 start "Pulse 16 stems" /min "%USERPROFILE%\pulse16-stems\Scripts\python.exe" tools\stems\stems_server.py
)
rem Voice helper for the Voice tab (installed with "Installera rostomvandling.bat"), runs minimized
if exist "%USERPROFILE%\Applio\env\python.exe" (
  powershell -NoProfile -Command "try{Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 http://127.0.0.1:5200/health | Out-Null; exit 0}catch{exit 1}"
  if errorlevel 1 start "Pulse 16 voice" /min "%USERPROFILE%\Applio\env\python.exe" tools\voice\voice_server.py
)

echo Checking packages...
call npm.cmd install --no-audit --no-fund
echo Starting Pulse 16. Keep this window open while you play.
rem Open the browser ourselves as soon as the app answers (Vite's own --open does not always fire on Windows)
start "" /min powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command "for($i=0;$i -lt 90;$i++){try{Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 http://localhost:5173 | Out-Null; & '%~dp0tools\win\open-app.ps1'; break}catch{Start-Sleep 1}}"
call npm.cmd run dev -- --port 5173 --strictPort
echo.
echo Pulse 16 has stopped. If something went wrong, the message is above.
pause
