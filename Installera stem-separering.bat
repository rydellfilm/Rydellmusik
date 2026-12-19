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
rem Cleanest separation (BS-RoFormer SW, 6 tracks) and the drum splitter (MDX23C DrumSep) for "Make an instrument".
rem Own folder, so it can never break the separation above. About 3 GB with the models.
set "HQ=%USERPROFILE%\pulse16-stems-hq"
if not exist "%HQ%\Scripts\python.exe" py -3.11 -m venv "%HQ%" || py -3 -m venv "%HQ%"
"%HQ%\Scripts\python.exe" -m pip install --upgrade pip
"%HQ%\Scripts\python.exe" -m pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
"%HQ%\Scripts\python.exe" -m pip install msvc-runtime
copy /y "%HQ%\*.dll" "%HQ%\Lib\site-packages\torch\lib\" >nul
"%HQ%\Scripts\python.exe" -m pip install "audio-separator[cpu]" audioread imageio-ffmpeg
"%HQ%\Scripts\python.exe" -c "import imageio_ffmpeg,shutil,os;d=os.path.join(r'%HQ%','ffbin');os.makedirs(d,exist_ok=True);shutil.copy(imageio_ffmpeg.get_ffmpeg_exe(),os.path.join(d,'ffmpeg.exe'))"
set "PATH=%HQ%\ffbin;%PATH%"
echo Downloading the cleanest separation models (about 1.1 GB, once)...
"%HQ%\Scripts\python.exe" -c "from audio_separator.separator import Separator; s=Separator(model_file_dir=r'%HQ%\models', output_dir=r'%HQ%'); s.download_model_and_data('BS-Roformer-SW.ckpt'); s.download_model_and_data('MDX23C-DrumSep-aufr33-jarredou.ckpt'); print('Models ready')"
echo.
echo Done. "Starta Pulse 16.bat" now starts the stem separation too.
pause
