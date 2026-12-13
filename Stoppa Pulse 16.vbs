Rem Stops Pulse 16 that was started with "Pulse 16 (utan fonster).vbs".
Set sh = CreateObject("WScript.Shell")
d = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
sh.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & d & "\tools\win\stop.ps1""", 0, False
