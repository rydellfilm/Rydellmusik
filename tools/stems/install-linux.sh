#!/bin/sh
# Installs the local stem separation (Demucs) for Pulse 16 on Linux. Needs python3 with venv.
set -e
VENV="$HOME/pulse16-stems"
[ -x "$VENV/bin/python" ] || python3 -m venv "$VENV"
"$VENV/bin/python" -m pip install --upgrade pip
"$VENV/bin/python" -m pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
"$VENV/bin/python" -m pip install demucs==4.0.1 "numpy<2.3" sounddevice
"$VENV/bin/python" -c "from demucs.pretrained import get_model; get_model('htdemucs'); print('Model ready')"
# cleanest separation + drum splitter for "Make an instrument" (own venv, never breaks the one above)
HQ="$HOME/pulse16-stems-hq"
[ -x "$HQ/bin/python" ] || python3 -m venv "$HQ"
"$HQ/bin/python" -m pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
"$HQ/bin/python" -m pip install "audio-separator[cpu]" audioread imageio-ffmpeg
"$HQ/bin/python" -c "import imageio_ffmpeg,shutil,os;d=os.path.join('$HQ','ffbin');os.makedirs(d,exist_ok=True);shutil.copy(imageio_ffmpeg.get_ffmpeg_exe(),os.path.join(d,'ffmpeg'))"
PATH="$HQ/ffbin:$PATH" "$HQ/bin/python" -c "from audio_separator.separator import Separator; s=Separator(model_file_dir='$HQ/models', output_dir='$HQ'); s.download_model_and_data('BS-Roformer-SW.ckpt'); s.download_model_and_data('MDX23C-DrumSep-aufr33-jarredou.ckpt')"
echo "Start it with: $VENV/bin/python tools/stems/stems_server.py"
