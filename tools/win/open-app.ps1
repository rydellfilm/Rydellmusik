# Opens Pulse 16 in its own app window (no tabs, no address bar) instead of a browser tab.
# Uses Chrome's normal profile so saved songs and settings stay; falls back to Edge, then the default browser.
param([string]$Url = 'http://localhost:5173')
$ErrorActionPreference = 'SilentlyContinue'
$candidates = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
)
$browser = $candidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if ($browser) {
  Start-Process $browser -ArgumentList "--app=$Url", '--start-maximized'
} else {
  Start-Process $Url
}
