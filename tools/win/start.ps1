# Starts Pulse 16 with no visible windows: update, packages, stem helper, dev server, then opens Pulse 16 in its own app window.
# Launched by "Pulse 16 (utan fonster).vbs". Logs: %LOCALAPPDATA%\pulse16\*.log. Stop with "Stoppa Pulse 16.vbs".
$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
Set-Location $root
$env:Path = "$env:ProgramFiles\nodejs;$env:ProgramFiles\Git\cmd;$env:Path"
$logs = Join-Path $env:LOCALAPPDATA 'pulse16'; New-Item -ItemType Directory -Force $logs | Out-Null
$url = 'http://localhost:5173'
function Up($u, $t) { try { Invoke-WebRequest -UseBasicParsing -TimeoutSec $t $u | Out-Null; $true } catch { $false } }

$sh = New-Object -ComObject WScript.Shell
$openApp = Join-Path $PSScriptRoot 'open-app.ps1'
function Open-App { & $openApp -Url $url }

# Always bring this copy to the latest version first, even when Pulse 16 is already running
# (before, a running app was just reopened and never updated, so old sounds could come back).
$before = (git.exe rev-parse HEAD) 2>$null
git.exe fetch origin main *> (Join-Path $logs 'update.log')
$fetched = ($LASTEXITCODE -eq 0)
if ($fetched) { git.exe reset --hard origin/main *>> (Join-Path $logs 'update.log') }
$after = (git.exe rev-parse HEAD) 2>$null
$node = (Get-Command node.exe).Source

# Make sure the desktop and Start menu shortcuts (start and stop) exist and point here
& (Join-Path $PSScriptRoot 'make-shortcuts.ps1')

# Hard gate: never start a version that can play synthesized or General MIDI sounds (Dary, 13 Dec)
& $node tools\no-synth-check.mjs *> (Join-Path $logs 'no-synth.log')
if ($LASTEXITCODE -ne 0) {
  $sh.Popup("Pulse 16 startades inte: ljudkontrollen hittade en vag till syntljud.`nSe $logs\no-synth.log", 0, 'Pulse 16', 16) | Out-Null
  exit 1
}
if (-not $fetched) { $sh.Popup("Pulse 16 kunde inte hamta senaste versionen (ingen internet?). Startar den version som finns.", 6, 'Pulse 16', 48) | Out-Null }

# The helpers (stem separation, voice) are started whenever they are not answering, also when Pulse 16
# was already open (before, an open app was just reopened and a stopped helper stayed off: "Stem separation is not running", Dary Dec 19)
function Start-Helpers {
  # Stem separation helper (if installed), hidden
  $py = Join-Path $env:USERPROFILE 'pulse16-stems\Scripts\python.exe'
  if ((Test-Path $py) -and -not (Up 'http://127.0.0.1:5199/health' 1)) {
    Start-Process $py -ArgumentList 'tools\stems\stems_server.py' -WorkingDirectory $root -WindowStyle Hidden `
      -RedirectStandardOutput (Join-Path $logs 'stems.log') -RedirectStandardError (Join-Path $logs 'stems-err.log')
  }

  # Voice helper for the Voice tab (if installed with "Installera rostomvandling.bat"), hidden
  $vpy = Join-Path $env:USERPROFILE 'Applio\env\python.exe'
  if ((Test-Path $vpy) -and -not (Up 'http://127.0.0.1:5200/health' 1)) {
    Start-Process $vpy -ArgumentList 'tools\voice\voice_server.py' -WorkingDirectory $root -WindowStyle Hidden `
      -RedirectStandardOutput (Join-Path $logs 'voice.log') -RedirectStandardError (Join-Path $logs 'voice-err.log')
  }
}

# Already running? Restart it if the code changed, otherwise just open it.
if (Up $url 2) {
  if ($before -eq $after) { Start-Helpers; Open-App; exit }
  # new code: the stem helper restarts too, so it runs the new version
  foreach ($port in 5199) { Get-NetTCPConnection -LocalPort $port -State Listen | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object {
    $p = Get-Process -Id $_; if ($p -and $p.ProcessName -eq 'python') { Stop-Process -Id $_ -Force } } }
  Get-NetTCPConnection -LocalPort 5173 -State Listen | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object {
    $p = Get-Process -Id $_; if ($p -and $p.ProcessName -eq 'node') { Stop-Process -Id $_ -Force } }
  Start-Sleep 1
}

Start-Helpers

npm.cmd install --no-audit --no-fund *> (Join-Path $logs 'install.log')

# Dev server straight on node (no npm/cmd window in between), hidden
Start-Process $node -ArgumentList 'node_modules\vite\bin\vite.js','--port','5173','--strictPort' -WorkingDirectory $root -WindowStyle Hidden `
  -RedirectStandardOutput (Join-Path $logs 'vite.log') -RedirectStandardError (Join-Path $logs 'vite-err.log')

for ($i = 0; $i -lt 90; $i++) { if (Up $url 1) { Open-App; exit }; Start-Sleep 1 }
$sh.Popup("Pulse 16 did not start within 90 seconds.`nSee the logs in $logs or run 'Starta Pulse 16.bat' to see what happens.", 0, 'Pulse 16', 48) | Out-Null
