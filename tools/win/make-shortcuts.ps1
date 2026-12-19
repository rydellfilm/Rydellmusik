# Creates (or repairs) the "Pulse 16" and "Stoppa Pulse 16" shortcuts on the desktop and in the Start menu.
# Run by start.ps1 every time, so a deleted or broken shortcut comes back by itself.
$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$ico = Join-Path $PSScriptRoot 'pulse16.ico'
$stopIco = Join-Path $PSScriptRoot 'pulse16-stop.ico'
$wscript = Join-Path $env:WINDIR 'System32\wscript.exe'
$sh = New-Object -ComObject WScript.Shell
$dirs = @([Environment]::GetFolderPath('Desktop'), (Join-Path ([Environment]::GetFolderPath('Programs')) 'Pulse 16'))
foreach ($d in $dirs) {
  New-Item -ItemType Directory -Force $d | Out-Null
  $s = $sh.CreateShortcut((Join-Path $d 'Pulse 16.lnk'))
  $s.TargetPath = Join-Path $root 'Starta Pulse 16.bat'
  $s.Arguments = ''
  $s.WorkingDirectory = $root
  $s.WindowStyle = 7
  if (Test-Path $ico) { $s.IconLocation = "$ico,0" }
  $s.Description = 'Startar Pulse 16 i ett eget fonster'
  $s.Save()
  $s = $sh.CreateShortcut((Join-Path $d 'Stoppa Pulse 16.lnk'))
  $s.TargetPath = $wscript
  $s.Arguments = '"' + (Join-Path $root 'Stoppa Pulse 16.vbs') + '"'
  $s.WorkingDirectory = $root
  if (Test-Path $stopIco) { $s.IconLocation = "$stopIco,0" } else { $s.IconLocation = "$env:WINDIR\System32\shell32.dll,131" }
  $s.Description = 'Stoppar Pulse 16 och stanger appfonstret'
  $s.Save()
}
