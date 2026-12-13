#!/usr/bin/env bash
# Installs Applio (RVC voice conversion) for the Pulse 16 Voice tab on Linux. Local only.
set -e
APP="${APPLIO_DIR:-$HOME/Applio}"
REV=8463492a80132634fb624a880988a5846b18461d
[ -f "$APP/core.py" ] || git clone https://github.com/IAHispano/Applio "$APP"
cd "$APP"; git fetch --depth 1 origin $REV || true; git checkout -q $REV
[ -x .venv/bin/python ] || ./run-install.sh
.venv/bin/python core.py prerequisites --pretraineds-hifigan --models --exe
mkdir -p "$HOME/pulse16-voice"
echo "Done. Start the helper with: python3 tools/voice/voice_server.py (uses only the standard library + numpy)"
