// Removes an instrument's sound files from this computer: Tools > All instruments, ✕ (Dary, Dec 27: "de ska raderas", "ska inte gå att väljas tillbaka").
//   GET  /p16-remove                      {gone:[keys]}            what has been removed on this computer
//   POST /p16-remove {keys, dry:true}     {bytes, files, shared}   what removing them would delete
//   POST /p16-remove {keys}               {bytes, files, left}     remembers the keys, then deletes
// The app only ever sends instrument keys, never paths. What a key owns comes from src/soundfiles.js and, for downloaded instruments, src/local/pianobook.json;
// a file that another instrument plays is kept. Only this computer's own app may call it.
// Files that belong to the app's code (public/samples) are taken out with git's sparse checkout, so an update ("git reset --hard" or a merge) doesn't bring them back.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FOLDERS, KEEP, freed, sharing } from '../../src/soundfiles.js';
import { readGone, addGone, goneName } from './removed-list.mjs';

const HOME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function local(req) {
  const a = req.socket.remoteAddress || '';
  if (!/^(127\.|::1$|::ffff:127\.)/.test(a)) return false;
  const o = req.headers.origin;
  if (o && !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(o)) return false;
  return req.headers['x-pulse16'] === '1';
}
const walk = d => { const out = []; let L; try { L = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return out; }
  for (const e of L) { const p = path.join(d, e.name); if (e.isDirectory()) out.push(...walk(p)); else out.push(p); } return out; };
const size = f => { try { return fs.statSync(f).size; } catch (e) { return 0; } };
const inside = (dir, p) => { const r = path.relative(dir, p); return !!r && !r.startsWith('..') && !path.isAbsolute(r); };

/* the files of the folders nobody plays any more */
function ofFolders(root, gone) {
  return freed(gone).flatMap(d => { const at = path.join(root, 'public', ...d.split('/')), keep = new Set((KEEP[d] || []).map(k => path.join(at, ...k.split('/'))));
    return walk(at).filter(f => !keep.has(f)); });
}
/* downloaded instruments: the recordings only a removed one plays, and the whole pack once every instrument made from it is removed */
function ofPacks(root, gone) {
  const base = path.join(root, 'public', 'local-samples', 'pianobook'); let L;
  try { L = JSON.parse(fs.readFileSync(path.join(root, 'src', 'local', 'pianobook.json'), 'utf8')); } catch (e) { return []; }
  const packs = new Map();
  for (const it of L) { if (!it?.sfz || !it.name) continue; const f = path.resolve(root, 'public', it.sfz); if (!inside(base, f)) continue;
    const pack = path.join(base, path.relative(base, f).split(path.sep)[0]); if (pack === f) continue;
    (packs.get(pack) || packs.set(pack, []).get(pack)).push({ f, gone: goneName(gone, it.name) }); }
  const plays = f => [f, ...[...fs.readFileSync(f, 'utf8').matchAll(/\bsample=(.+?)(?=\s+\w+=|\s*$)/gm)].map(m => path.resolve(path.dirname(f), m[1].replace(/\\/g, '/')))];
  return [...packs].flatMap(([pack, L]) => { try { if (!L.some(x => x.gone)) return []; const stay = L.filter(x => !x.gone); if (!stay.length) return walk(pack);
    const keep = new Set(stay.flatMap(x => plays(x.f))); /* a list that can't be read: nothing in the pack is deleted */
    return L.filter(x => x.gone && fs.existsSync(x.f)).flatMap(x => plays(x.f)).filter(f => !keep.has(f) && inside(pack, f) && fs.existsSync(f)); } catch (e) { console.warn('Pulse 16: nothing deleted in', pack, e.message); return []; } });
}
const filesOf = (root, gone) => [...new Set([...ofFolders(root, gone), ...ofPacks(root, gone)])];

const git = (root, ...a) => new Promise((ok, no) => execFile('git', ['-C', root, ...a], { windowsHide: true, timeout: 90000 }, (e, out, err) => e ? no(new Error((err || e.message).trim().slice(0, 300))) : ok(out)));
const OURS = /^!?\/public\/samples\//;
/* the app's own copy of the code leaves these folders out from now on */
async function outOfUpdates(root, gone) {
  const dirs = freed(gone).filter(d => d.startsWith('samples/')); if (!dirs.length || !fs.existsSync(path.join(root, '.git'))) return;
  let was = []; if ((await git(root, 'config', '--get', 'core.sparseCheckout').catch(() => '')).trim() === 'true') was = (await git(root, 'sparse-checkout', 'list')).split(/\r?\n/).filter(Boolean);
  const lines = [...(was.filter(l => !OURS.test(l)).length ? was.filter(l => !OURS.test(l)) : ['/*'])];
  for (const d of dirs) { lines.push(`!/public/${d}/*`);
    for (const k of KEEP[d] || []) { const parts = k.split('/'); for (let i = 1; i < parts.length; i++) { const up = parts.slice(0, i).join('/'); lines.push(`/public/${d}/${up}/`, `!/public/${d}/${up}/*`); } lines.push(`/public/${d}/${k}`); } }
  if (lines.join('\n') === was.join('\n')) return;
  await git(root, 'sparse-checkout', 'set', '--no-cone', ...lines);
}
async function sweep(root, gone) {
  const L = filesOf(root, gone), was = new Map(L.map(f => [f, size(f)]));
  try { await outOfUpdates(root, gone); } catch (e) { console.warn('Pulse 16: git keeps the removed sound files in its list, they are deleted again at the next start:', e.message); }
  const dirs = new Set(); for (const f of L) { try { fs.rmSync(f, { force: true, maxRetries: 3, retryDelay: 100 }); } catch (e) { /* open in another program: tried again at the next start */ } dirs.add(path.dirname(f)); }
  for (let d of [...dirs].sort((a, b) => b.length - a.length)) while (inside(path.join(root, 'public'), d) && !/[\\/](samples|local-samples|pianobook)$/.test(d)) { try { fs.rmdirSync(d); } catch (e) { if (e.code !== 'ENOENT') break; } d = path.dirname(d); }
  const left = L.filter(f => fs.existsSync(f));
  return { files: L.length - left.length, bytes: L.filter(f => !left.includes(f)).reduce((a, f) => a + was.get(f), 0), left: left.length };
}

export function remover(root = HOME) {
  let line = Promise.resolve(); const next = f => { const p = line.then(f); line = p.catch(() => {}); return p; }; /* one at a time */
  return {
    gone: () => [...readGone()],
    plan(keys) { const old = readGone(), all = new Set([...old, ...keys]), had = new Set(filesOf(root, old)), L = filesOf(root, all).filter(f => !had.has(f));
      return { files: L.length, bytes: L.reduce((a, f) => a + size(f), 0), shared: [...new Set(keys.flatMap(k => sharing(k, all)))] }; },
    remove: keys => next(() => sweep(root, addGone(keys))),
    again: () => next(async () => { const g = readGone(); return g.size ? sweep(root, g) : null; }),
  };
}

const KEY = /^(rec\|(bass|gtr|ep|harp|vox)\|.{1,200}|(kit|volca)\|.{1,200}|syn\|__syn:.{1,200})$/;
export default function pulse16Remove() {
  const R = remover();
  const handler = (req, res, next) => {
    if (req.url !== '/p16-remove') return next();
    const send = (code, o) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)); };
    if (!local(req)) return send(403, { error: 'Only this computer\'s own app may do this' });
    if (req.method === 'GET') { try { send(200, { gone: R.gone() }); } catch (e) { send(500, { error: e.message }); } return; }
    if (req.method !== 'POST') return send(405, { error: 'POST only' });
    let b = ''; req.on('data', d => { b += d; if (b.length > 1e5) req.destroy(); });
    req.on('end', async () => { try { const o = JSON.parse(b), keys = o.keys;
      if (!Array.isArray(keys) || !keys.length || keys.length > 100 || !keys.every(k => typeof k === 'string' && KEY.test(k))) return send(400, { error: 'Unknown instrument' });
      send(200, o.dry ? R.plan(keys) : await R.remove(keys)); } catch (e) { send(500, { error: e.message }); } });
  };
  /* what a file in use or an older update left behind is deleted now */
  const start = s => { s.middlewares.use(handler); setTimeout(() => R.again().catch(e => console.warn('Pulse 16 removed instruments:', e.message)), 4000).unref(); };
  return { name: 'pulse16-remove', configureServer: start, configurePreviewServer: start };
}
