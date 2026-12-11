#!/bin/sh
# Installs the local stem separation (Demucs) for Pulse 16 on Linux. Needs python3 with venv.
set -e
VENV="$HOME/pulse16-stems"
[ -x "$VENV/bin/python" ] || python3 -m venv "$VENV"
"$VENV/bin/python" -m pip install --upgrade pip
"$VENV/bin/python" -m pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
"$VENV/bin/python" -m pip install demucs==4.0.1 "numpy<2.3" sounddevice
"$VENV/bin/python" -c "from demucs.pretrained import get_model; get_model('htdemucs'); print('Model ready')"
echo "Start it with: $VENV/bin/python tools/stems/stems_server.py"
