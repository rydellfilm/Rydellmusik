@echo off
rem Installs the local voice conversion for the Voice tab in Pulse 16 (Applio, MIT licence, RVC).
rem Runs on this computer only: your recordings and voice models never leave it.
rem Needs about 8 GB of disk space and 20-40 minutes. No graphics card is needed.
title Pulse 16 - install voice conversion
cd /d "%~dp0"
set "PATH=%ProgramFiles%\Git\cmd;%PATH%"
set "APP=%USERPROFILE%\Applio"
rem A tested version of Applio (newer versions may change their commands)
set "REV=8463492a80132634fb624a880988a5846b18461d"
if not exist "%APP%\core.py" (
  echo Downloading Applio...
  git.exe clone https://github.com/IAHispano/Applio "%APP%" || goto :fail
)
pushd "%APP%"
git.exe fetch --depth 1 origin %REV% >nul 2>nul
git.exe checkout -q %REV% || goto :fail
if not exist "%APP%\env\python.exe" (
  echo Installing Python and the voice libraries (this is the long part^)...
  call run-install.bat < nul
)
if not exist "%APP%\env\python.exe" goto :fail
echo Downloading the voice analysis models (once^)...
"%APP%\env\python.exe" core.py prerequisites --pretraineds-hifigan --models --exe
popd
if not exist "%USERPROFILE%\pulse16-voice" mkdir "%USERPROFILE%\pulse16-voice"
echo.
echo Done. "Starta Pulse 16.bat" now starts the voice helper too. Open the Voice tab in the app.
pause
exit /b 0
:fail
popd 2>nul
echo.
echo Something went wrong. Copy the text above and send it to Claude.
pause
exit /b 1
