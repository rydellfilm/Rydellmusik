# Stops Pulse 16 started without windows: the app server on port 5173 and the stem helper on 5199.
# Only stops node/python processes listening on those ports.
$ErrorActionPreference = 'SilentlyContinue'
$n = 0
foreach ($port in 5173, 5199) {
  Get-NetTCPConnection -LocalPort $port -State Listen | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object {
    $p = Get-Process -Id $_
    if ($p -and $p.ProcessName -match '^(node|python|pythonw)$') { Stop-Process -Id $_ -Force; $n++ }
  }
}
$msg = if ($n) { 'Pulse 16 has stopped.' } else { 'Pulse 16 was not running.' }
(New-Object -ComObject WScript.Shell).Popup($msg, 3, 'Pulse 16', 64) | Out-Null
