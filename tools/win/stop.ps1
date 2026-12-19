# Stops Pulse 16: the app server on port 5173, the stem helper on 5199 and the voice helper on 5200,
# and closes the Pulse 16 app window. Only stops node/python processes listening on those ports;
# other Chrome/Edge windows stay open (the app window gets a normal close message, nothing is killed).
$ErrorActionPreference = 'SilentlyContinue'
$n = 0
foreach ($port in 5173, 5199, 5200) {
  Get-NetTCPConnection -LocalPort $port -State Listen | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object {
    $p = Get-Process -Id $_
    if ($p -and $p.ProcessName -match '^(node|python|pythonw)$') { Stop-Process -Id $_ -Force; $n++ }
  }
}

# Close the app window(s) titled "Pulse 16" that belong to Chrome or Edge
Add-Type @'
using System; using System.Text; using System.Collections.Generic; using System.Runtime.InteropServices;
public static class P16Win {
  delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc f, IntPtr l);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  public static List<KeyValuePair<IntPtr, uint>> Find(string title) {
    var r = new List<KeyValuePair<IntPtr, uint>>();
    EnumWindows((h, l) => {
      if (!IsWindowVisible(h)) return true;
      var s = new StringBuilder(256); GetWindowText(h, s, 256);
      if (s.ToString() == title) { uint pid; GetWindowThreadProcessId(h, out pid); r.Add(new KeyValuePair<IntPtr, uint>(h, pid)); }
      return true;
    }, IntPtr.Zero);
    return r;
  }
}
'@
foreach ($w in [P16Win]::Find('Pulse 16')) {
  $p = Get-Process -Id $w.Value
  if ($p -and $p.ProcessName -match '^(chrome|msedge)$') { [P16Win]::PostMessage($w.Key, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero) | Out-Null; $n++ }
}

$msg = if ($n) { 'Pulse 16 har stoppats.' } else { 'Pulse 16 var inte igang.' }
(New-Object -ComObject WScript.Shell).Popup($msg, 3, 'Pulse 16', 64) | Out-Null
