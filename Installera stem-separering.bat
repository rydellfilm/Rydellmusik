@echo off
rem Installs the local stem separation (Demucs) for Pulse 16: vocals, drums, bass, other.
rem Runs on this computer only. Needs Python 3.10-3.12 and about 3 GB of disk space.
title Pulse 16 - install stem separation
cd /d "%~dp0"
set "VENV=%USERPROFILE%\pulse16-stems"
py -3.11 -c "" >nul 2>nul
if errorlevel 1 (
  echo Python is not installed. Installing Python 3.11 with winget...
  winget install -e --id Python.Python.3.11 --scope user --accept-source-agreements --accept-package-agreements
  set "PATH=%LOCALAPPDATA%\Programs\Python\Python311;%LOCALAPPDATA%\Programs\Python\Launcher;%PATH%"
)
if not exist "%VENV%\Scripts\python.exe" py -3.11 -m venv "%VENV%" || py -3 -m venv "%VENV%"
"%VENV%\Scripts\python.exe" -m pip install --upgrade pip
rem CPU build of PyTorch (works on every PC; no NVIDIA card needed)
"%VENV%\Scripts\python.exe" -m pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
rem Newer Visual C++ runtime inside the venv only (older Windows lacks it: "WinError 126 ... shm.dll")
"%VENV%\Scripts\python.exe" -m pip install msvc-runtime
copy /y "%VENV%\*.dll" "%VENV%\Lib\site-packages\torch\lib\" >nul
"%VENV%\Scripts\python.exe" -m pip install demucs==4.0.1 "numpy<2.3" sounddevice
rem Lyrics transcription for karaoke (runs on this PC only)
"%VENV%\Scripts\python.exe" -m pip install faster-whisper
echo Downloading the separation model (once)...
"%VENV%\Scripts\python.exe" -c "from demucs.pretrained import get_model; get_model('htdemucs'); print('Model ready')"
echo.
echo Done. "Starta Pulse 16.bat" now starts the stem separation too.
pause
