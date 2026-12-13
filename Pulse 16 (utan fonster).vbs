Rem Starts Pulse 16 with no visible window (updates, starts the app and opens the browser).
Rem Stop it with "Stoppa Pulse 16.vbs". "Starta Pulse 16.bat" still works and shows the window.
Set sh = CreateObject("WScript.Shell")
d = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
sh.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & d & "\tools\win\start.ps1""", 0, False
