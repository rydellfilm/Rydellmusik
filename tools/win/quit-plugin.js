// "Close Pulse 16" button in the app: POST /p16-quit runs the same stop script as the
// "Stoppa Pulse 16" shortcut (tools/win/stop.ps1): stops this server, the stem and voice helpers,
// and closes the app window. Only this computer's own app may call it. Windows only.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STOP = path.join(path.dirname(fileURLToPath(import.meta.url)), 'stop.ps1');

function local(req) {
  const a = req.socket.remoteAddress || '';
  if (!/^(127\.|::1$|::ffff:127\.)/.test(a)) return false;
  const o = req.headers.origin;
  if (o && !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(o)) return false;
  return req.headers['x-pulse16'] === '1';
}

export default function pulse16Quit() {
  const handler = (req, res, next) => {
    if (req.url !== '/p16-quit') return next();
    const ok = req.method === 'POST' && local(req) && process.platform === 'win32';
    res.statusCode = ok ? 200 : (process.platform === 'win32' ? 403 : 501);
    res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ ok }));
    if (!ok) return;
    // Detached so the stop script outlives this server, which it stops
    setTimeout(() => {
      spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', STOP],
        { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    }, 300);
  };
  return {
    name: 'pulse16-quit',
    configureServer(server) { server.middlewares.use(handler); },
    configurePreviewServer(server) { server.middlewares.use(handler); },
  };
}
