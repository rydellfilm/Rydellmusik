# Starts Pulse 16 with no visible windows: update, packages, stem helper, dev server, then opens the browser.
# Launched by "Pulse 16 (utan fonster).vbs". Logs: %LOCALAPPDATA%\pulse16\*.log. Stop with "Stoppa Pulse 16.vbs".
$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
Set-Location $root
$env:Path = "$env:ProgramFiles\nodejs;$env:ProgramFiles\Git\cmd;$env:Path"
$logs = Join-Path $env:LOCALAPPDATA 'pulse16'; New-Item -ItemType Directory -Force $logs | Out-Null
$url = 'http://localhost:5173'
function Up($u, $t) { try { Invoke-WebRequest -UseBasicParsing -TimeoutSec $t $u | Out-Null; $true } catch { $false } }

# Already running? Just open it.
if (Up $url 2) { Start-Process $url; exit }

git.exe pull --ff-only *> (Join-Path $logs 'update.log')

# Stem separation helper (if installed), hidden
$py = Join-Path $env:USERPROFILE 'pulse16-stems\Scripts\python.exe'
if ((Test-Path $py) -and -not (Up 'http://127.0.0.1:5199/health' 1)) {
  Start-Process $py -ArgumentList 'tools\stems\stems_server.py' -WorkingDirectory $root -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $logs 'stems.log') -RedirectStandardError (Join-Path $logs 'stems-err.log')
}

npm.cmd install --no-audit --no-fund *> (Join-Path $logs 'install.log')

# Dev server straight on node (no npm/cmd window in between), hidden
$node = (Get-Command node.exe).Source
Start-Process $node -ArgumentList 'node_modules\vite\bin\vite.js','--port','5173','--strictPort' -WorkingDirectory $root -WindowStyle Hidden `
  -RedirectStandardOutput (Join-Path $logs 'vite.log') -RedirectStandardError (Join-Path $logs 'vite-err.log')

for ($i = 0; $i -lt 90; $i++) { if (Up $url 1) { Start-Process $url; exit }; Start-Sleep 1 }
(New-Object -ComObject WScript.Shell).Popup("Pulse 16 did not start within 90 seconds.`nSee the logs in $logs or run 'Starta Pulse 16.bat' to see what happens.", 0, 'Pulse 16', 48) | Out-Null
