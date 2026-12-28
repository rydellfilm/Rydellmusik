// "Cast the sound only": the app's own sound as an endless MP3 stream that a Chromecast fetches over the home network.
// The app (src/castsound.js) sends finished MP3 pieces to /p16-cast/push. A second, tiny server that is open only while casting
// hands them out at http://<this computer>:<port>/<secret>/live.mp3 and nothing else. Whoever connects first gets the last seconds
// at once, faster than they are played, so the Chromecast always has that much in reserve when the Wi-Fi hesitates.
import http from 'node:http';
import os from 'node:os';
import dgram from 'node:dgram';
import { randomBytes } from 'node:crypto';

export const RESERVE = 5; // seconds of sound the Chromecast gets ahead
const PORT = 5185, IDLE = 30e3, MAXBEHIND = 60; // seconds of sound that may wait for a slow receiver before it has to connect again

function local(req) { // only this computer's own app may start, feed and stop
  if (!/^(127\.|::1$|::ffff:127\.)/.test(req.socket.remoteAddress || '')) return false;
  const o = req.headers.origin;
  if (o && !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(o)) return false;
  return req.headers['x-pulse16'] === '1';
}
// the address the home network knows this computer by: the one used to reach the internet first (connect on UDP sends nothing), then the others
function route() {
  return new Promise(done => {
    const s = dgram.createSocket('udp4'), end = a => { try { s.close(); } catch (e) {} done(a); };
    s.once('error', () => end('')); s.connect(53, '192.0.2.1', () => { try { end(s.address().address); } catch (e) { end(''); } });
  });
}
async function addresses() {
  const all = Object.values(os.networkInterfaces()).flat().filter(a => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map(a => a.address), first = await route();
  return [...new Set([first, ...all])].filter(a => all.includes(a));
}
const body = (req, max = 4e6) => new Promise((ok, no) => { const l = []; let n = 0; req.on('data', d => { n += d.length; if (n > max) { no(new Error('too big')); req.destroy(); } else l.push(d); }); req.on('end', () => ok(Buffer.concat(l))); req.on('error', no); });

export function makeCast() {
  let C = null;
  const stop = () => { if (!C) return; const c = C; C = null; clearInterval(c.idle); for (const r of c.to) r.destroy(); c.srv.close(); };
  async function start(rate) {
    stop();
    const c = { key: randomBytes(12).toString('hex'), ring: [], size: 0, rate, to: new Set(), asked: 0, last: Date.now() };
    c.srv = http.createServer((req, res) => {
      if (C !== c || (req.url || '').split('?')[0] !== `/${c.key}/live.mp3` || !/^(GET|HEAD|OPTIONS)$/.test(req.method)) { res.statusCode = 404; return res.end(); }
      res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store', 'Accept-Ranges': 'none', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' });
      if (req.method !== 'GET') return res.end();
      c.asked++; req.socket.setNoDelay(true); for (const b of c.ring) res.write(b);
      c.to.add(res); res.on('close', () => c.to.delete(res)); res.on('error', () => c.to.delete(res));
    });
    const listen = p => new Promise((ok, no) => { c.srv.once('error', no); c.srv.listen(p, '0.0.0.0', () => { c.srv.off('error', no); ok(); }); });
    try { await listen(PORT); } catch (e) { await listen(0); }
    c.srv.on('error', () => {}); C = c; c.idle = setInterval(() => { if (C === c && Date.now() - c.last > IDLE) stop(); }, 5000); c.idle.unref?.();
    const p = c.srv.address().port; return (await addresses()).map(a => `http://${a}:${p}/${c.key}/live.mp3`);
  }
  function push(b) {
    C.last = Date.now(); C.ring.push(b); C.size += b.length;
    while (C.size - C.ring[0].length >= RESERVE * C.rate) C.size -= C.ring.shift().length;
    for (const r of C.to) { if (r.writableLength > MAXBEHIND * C.rate) r.destroy(); else r.write(b); }
  }
  const status = () => C ? { on: true, ready: C.size >= RESERVE * C.rate * .9, asked: C.asked, listening: C.to.size } : { on: false };
  return async (req, res, next) => {
    const u = (req.url || '').split('?')[0]; if (!u.startsWith('/p16-cast/')) return next();
    const out = (code, o) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)); };
    if (!local(req)) return out(403, { ok: false });
    try {
      if (u === '/p16-cast/status') return out(200, status());
      if (req.method !== 'POST') return out(405, { ok: false });
      if (u === '/p16-cast/start') { const { rate } = JSON.parse(String(await body(req, 1000)) || '{}'); return out(200, { urls: await start(Math.max(4000, Math.min(40000, +rate || 40000))), reserve: RESERVE }); }
      if (u === '/p16-cast/push') { const b = await body(req); if (!C) return out(409, { ok: false }); if (b.length) push(b); return out(200, status()); }
      if (u === '/p16-cast/stop') { stop(); return out(200, { on: false }); }
      out(404, { ok: false });
    } catch (e) { out(500, { ok: false, error: String(e.message || e) }); }
  };
}
export default function pulse16Cast() {
  const use = server => { server.middlewares.use(makeCast()); };
  return { name: 'pulse16-cast', configureServer: use, configurePreviewServer: use };
}
