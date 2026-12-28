// Takes an instrument's sound files out of the app on this computer: Tools > All instruments, ✕ (Dary, Dec 27), and puts them back with Undo (Dary, Dec 28:
// "Du måste lägga till en ångra om jag tar bort ett instrument").
//   GET  /p16-remove                      {gone, back, held, lost}  removed keys, keys brought back, bytes set aside, removed ones whose files are deleted for good
//   POST /p16-remove {keys, dry:true}     {bytes, files, shared}    what removing them would take out
//   POST /p16-remove {keys}               {bytes, files, left}      remembers the keys, then takes the files out
//   POST /p16-remove {undo:keys}          {missing}                 forgets the keys and puts the files back; missing: names whose files are gone
//   POST /p16-remove {purge:true}         {bytes}                   deletes the files that were set aside
// The app only ever sends instrument keys, never paths. What a key owns comes from src/soundfiles.js and, for downloaded instruments, src/local/pianobook.json;
// a file that another instrument plays is kept. Only this computer's own app may call it.
// Files that belong to the app's code (public/samples) are taken out with git's sparse checkout, so an update ("git reset --hard" or a merge) doesn't bring them back;
// git still has them for Undo. Other files (downloaded packs) are moved to a folder of their own in the user folder (HOLD).
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FOLDERS, KEEP, freed, sharing } from '../../src/soundfiles.js';
import { readGone, readBack, addGone, dropGone, goneItem, HOLD } from './removed-list.mjs';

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
    (packs.get(pack) || packs.set(pack, []).get(pack)).push({ f, gone: goneItem(gone, it) }); }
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
  const dirs = freed(gone).filter(d => d.startsWith('samples/')); if (!fs.existsSync(path.join(root, '.git'))) return;
  let was = []; if ((await git(root, 'config', '--get', 'core.sparseCheckout').catch(() => '')).trim() === 'true') was = (await git(root, 'sparse-checkout', 'list')).split(/\r?\n/).filter(Boolean);
  if (!dirs.length && !was.some(l => OURS.test(l))) return;
  const rest = was.filter(l => !OURS.test(l) && l !== '/*'); if (!dirs.length && !rest.length) return void await git(root, 'sparse-checkout', 'disable');
  const lines = [...(was.filter(l => !OURS.test(l)).length ? was.filter(l => !OURS.test(l)) : ['/*'])];
  for (const d of dirs) { lines.push(`!/public/${d}/*`);
    for (const k of KEEP[d] || []) { const parts = k.split('/'); for (let i = 1; i < parts.length; i++) { const up = parts.slice(0, i).join('/'); lines.push(`/public/${d}/${up}/`, `!/public/${d}/${up}/*`); } lines.push(`/public/${d}/${k}`); } }
  if (lines.join('\n') === was.join('\n')) return;
  await git(root, 'sparse-checkout', 'set', '--no-cone', ...lines);
}
async function sweep(root, gone) {
  const L = filesOf(root, gone), was = new Map(L.map(f => [f, size(f)]));
  try { await outOfUpdates(root, gone); } catch (e) { console.warn('Pulse 16: git keeps the removed sound files in its list, they are deleted again at the next start:', e.message); }
  const dirs = new Set(); for (const f of L) { try { if (inside(path.join(root, 'public', 'local-samples'), f)) hold(root, f); else fs.rmSync(f, { force: true, maxRetries: 3, retryDelay: 100 }); } catch (e) { /* open in another program: tried again at the next start */ } dirs.add(path.dirname(f)); }
  for (let d of [...dirs].sort((a, b) => b.length - a.length)) while (inside(path.join(root, 'public'), d) && !/[\\/](samples|local-samples|pianobook)$/.test(d)) { try { fs.rmdirSync(d); } catch (e) { if (e.code !== 'ENOENT') break; } d = path.dirname(d); }
  const left = L.filter(f => fs.existsSync(f));
  return { files: L.length - left.length, bytes: L.filter(f => !left.includes(f)).reduce((a, f) => a + was.get(f), 0), left: left.length };
}

/* set aside, and back again */
function move(a, b) { fs.mkdirSync(path.dirname(b), { recursive: true }); try { fs.renameSync(a, b); } catch (e) { if (e.code !== 'EXDEV') throw e; fs.copyFileSync(a, b); fs.rmSync(a); } }
const hold = (root, f) => { if (fs.existsSync(f)) move(f, path.join(HOLD(), path.relative(path.join(root, 'public'), f))); };
function unhold(root) { let left = 0; for (const f of walk(HOLD())) { const to = path.join(root, 'public', path.relative(HOLD(), f)); try { if (fs.existsSync(to)) fs.rmSync(f); else move(f, to); } catch (e) { left++; } } if (!left) fs.rmSync(HOLD(), { recursive: true, force: true }); }
/* downloaded instruments whose files are neither in the app nor set aside */
function lostOf(root) { let L; try { L = JSON.parse(fs.readFileSync(path.join(root, 'src', 'local', 'pianobook.json'), 'utf8')); } catch (e) { return []; }
  return L.filter(it => it?.sfz && it.name && inside(path.join(root, 'public', 'local-samples', 'pianobook'), path.resolve(root, 'public', it.sfz)) && !fs.existsSync(path.join(root, 'public', it.sfz)) && !fs.existsSync(path.join(HOLD(), it.sfz))).map(it => it.name); }

export function remover(root = HOME) {
  let line = Promise.resolve(); const next = f => { const p = line.then(f); line = p.catch(() => {}); return p; }; /* one at a time */
  return {
    state: () => ({ gone: [...readGone()], back: [...readBack()], held: walk(HOLD()).reduce((a, f) => a + size(f), 0), lost: lostOf(root) }),
    gone: () => [...readGone()],
    plan(keys) { const old = readGone(), all = new Set([...old, ...keys]), had = new Set(filesOf(root, old)), L = filesOf(root, all).filter(f => !had.has(f));
      return { files: L.length, bytes: L.reduce((a, f) => a + size(f), 0), shared: [...new Set(keys.flatMap(k => sharing(k, all)))] }; },
    remove: keys => next(() => sweep(root, addGone(keys))),
    /* everything set aside goes back, then what is still removed is taken out again: two instruments can share recordings */
    undo: keys => next(async () => { const g = dropGone(keys); unhold(root); await sweep(root, g);
      const back = freed(new Set(keys)).filter(d => d.startsWith('samples/') && !freed(g).includes(d) && !walk(path.join(root, 'public', ...d.split('/'))).some(f => !(KEEP[d] || []).some(k => f.endsWith(path.join(...k.split('/'))))));
      if (fs.existsSync(path.join(root, '.git'))) for (const d of back) if ((await git(root, 'ls-tree', 'HEAD', 'public/' + d)).trim()) await git(root, 'checkout', 'HEAD', '--', 'public/' + d);
      const lost = new Set(lostOf(root)); return { missing: [...new Set(keys.map(k => k.split('|').slice(2).join('|')).filter(n => lost.has(n)))] }; }),
    purge: () => next(() => { const bytes = walk(HOLD()).reduce((a, f) => a + size(f), 0); fs.rmSync(HOLD(), { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); return { bytes }; }),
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
    if (req.method === 'GET') { try { send(200, R.state()); } catch (e) { send(500, { error: e.message }); } return; }
    if (req.method !== 'POST') return send(405, { error: 'POST only' });
    let b = ''; req.on('data', d => { b += d; if (b.length > 1e5) req.destroy(); });
    req.on('end', async () => { try { const o = JSON.parse(b), keys = o.undo || o.keys;
      if (o.purge === true) return send(200, await R.purge());
      if (!Array.isArray(keys) || !keys.length || keys.length > 500 || !keys.every(k => typeof k === 'string' && KEY.test(k))) return send(400, { error: 'Unknown instrument' });
      send(200, o.dry ? R.plan(keys) : o.undo ? await R.undo(keys) : await R.remove(keys)); } catch (e) { send(500, { error: e.message }); } });
  };
  /* what a file in use or an older update left behind is deleted now */
  const start = s => { s.middlewares.use(handler); setTimeout(() => R.again().catch(e => console.warn('Pulse 16 removed instruments:', e.message)), 4000).unref(); };
  return { name: 'pulse16-remove', configureServer: start, configurePreviewServer: start };
}
