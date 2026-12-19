// Ask AI panel: describe a beat or a mix change in plain words; Claude answers with settings for the app.
// The key and the API call live in the local server (tools/ai/ai-plugin.js). Off until switched on.
const $ = id => document.getElementById(id);
const LS = 'pulse16aiui';
const st = (() => { try { return { on: false, task: 'beat', model: 'auto', ...JSON.parse(localStorage.getItem(LS) || '{}') }; } catch { return { on: false, task: 'beat', model: 'auto' }; } })();
const put = () => localStorage.setItem(LS, JSON.stringify(st));
const H = { 'Content-Type': 'application/json', 'x-pulse16': '1' };
let snap = null, busy = false, spent = 0;
const NAMES = { drive: 'drive', tone: 'tone', rev: 'reverb' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));

function api() { return window.__p16ai; }
function msg(t, err) { const m = $('aiMsg'); m.textContent = t; m.classList.toggle('err', !!err); }

async function call(url, o) {
  let r;
  try { r = await fetch(url, o ? { method: 'POST', headers: H, body: JSON.stringify(o) } : { headers: H }); }
  catch { throw new Error('The app\'s local server does not answer. Start Pulse 16 with "Starta Pulse 16.bat".'); }
  let j = {}; try { j = await r.json(); } catch {}
  if (r.status === 404 && !j.error) throw new Error('Ask AI needs the app started with "Starta Pulse 16.bat" (npm run dev), not the web page.');
  if (!r.ok) throw new Error(j.error || ('Error ' + r.status));
  return j;
}

/* ---------- mixer targets the AI may change ---------- */
function targets() {
  const A = api(), S = A.S, t = {};
  for (const p of A.parts) {
    if (S.bvol?.[p.id] != null) t['bvol.' + p.id] = { n: p.n + ' level', v: S.bvol[p.id], max: 200 };
    for (const k of ['drive', 'tone', 'rev']) if (S.fx?.[p.id]?.[k] != null) t[`fx.${p.id}.${k}`] = { n: p.n + ' ' + NAMES[k], v: S.fx[p.id][k] };
  }
  t.dvol = { n: 'Drums level', v: S.dvol ?? 80, max: 200 };
  t.room = { n: 'Drum room', v: S.room ?? 15 };
  t.fat = { n: 'Drum punch', v: S.fat ?? 60 };
  t.tape = { n: 'Tape warmth', v: S.tape ?? 40 };
  A.tracks.forEach((id, i) => { if (S.vol?.[i] != null) t['vol.' + id] = { n: id + ' (drum) level', v: S.vol[i] }; });
  return t;
}
function setTarget(S, key, v) {
  const A = api(), p = key.split('.');
  if (p[0] === 'bvol') S.bvol[p[1]] = v;
  else if (p[0] === 'fx') S.fx[p[1]] = { ...S.fx[p[1]], [p[2]]: v };
  else if (p[0] === 'vol') S.vol[A.tracks.indexOf(p[1])] = v;
  else S[p[0]] = v;
}

/* ---------- what the AI sees ---------- */
function state(task) {
  const A = api(), S = A.S, rows = {};
  (S.pat || []).forEach((r, i) => { if (r.some(Boolean)) rows[A.tracks[i]] = r.map(v => v === 2 ? 'X' : v ? 'x' : '.').join(''); });
  const on = A.parts.filter(p => S.bon?.[p.id]).map(p => p.id);
  const base = { bpm: S.bpm, swing: S.swing, key: S.key, genre: S.genre, prog: S.prog, style: S.style, kit: S.kit, fills: S.dfill, parts_on: on, sounds: Object.fromEntries(on.map(id => [id, S.snd?.[id]])) };
  if (task === 'beat') return { ...base, drums: rows };
  return { ...base, mixer: Object.fromEntries(Object.entries(targets()).map(([k, o]) => [k, o.v])) };
}
function info(task) {
  const A = api(), i = A.info();
  if (task === 'mix') return { parts: i.parts, tracks: i.tracks, mixer_targets: Object.fromEntries(Object.entries(targets()).map(([k, o]) => [k, o.n + ', range 0-' + (o.max || 100) + (o.max ? ' (100 = unity)' : '')])) };
  return i;
}

/* ---------- turning an answer into settings ---------- */
const row = s => { const a = String(s || '').replace(/\s/g, '').slice(0, 16).split('').map(c => c === 'X' ? 2 : /[xo1*]/i.test(c) ? 1 : 0); while (a.length < 16) a.push(0); return a; };
function beatPlan(r) {
  const A = api(), S = A.S, has = A.has, out = [], ch = {};
  if (has.genre(r.genre)) ch.genre = r.genre;
  if (Number.isFinite(r.bpm)) ch.bpm = clamp(r.bpm, 60, 220);
  if (Number.isFinite(r.swing)) ch.swing = clamp(r.swing, 50, 75);
  if (Number.isFinite(r.key)) ch.key = ((Math.round(r.key) % 12) + 12) % 12;
  if (has.prog(r.prog)) ch.prog = r.prog;
  if (has.style(r.style)) ch.style = r.style;
  if (has.kit(r.kit)) ch.kit = r.kit;
  const pat = A.tracks.map(() => Array(16).fill(0)); let n = 0;
  for (const d of r.drums || []) if (has.track(d.track)) { pat[A.tracks.indexOf(d.track)] = row(d.steps); n++; }
  if (n) ch.pat = pat;
  if ((r.fill || []).length) {
    const fp = A.tracks.map(() => Array(16).fill(0)); let m = 0;
    for (const d of r.fill) if (has.track(d.track)) { fp[A.tracks.indexOf(d.track)] = row(d.steps); m++; }
    const g = ch.pat || S.pat; let from = 16;
    for (let s = 0; s < 16 && from === 16; s++) if (fp.some((rr, i) => rr[s] !== (g[i]?.[s] || 0))) from = s;
    from = Math.max(4, Math.min(from, 12));
    const F = [];
    for (let s = from; s < 16; s++) fp.forEach((rr, i) => { if (rr[s]) F.push([s, A.tracks[i], rr[s] === 2 ? 1 : .7]); });
    if (m && F.length) ch.aifill = F;
  }
  const parts = (r.parts || []).filter(has.part); if (parts.length) ch.parts = parts;
  const snd = (r.sounds || []).filter(x => has.sound(x.part, x.sound)); if (snd.length) ch.sounds = snd;
  const K = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  if (ch.genre) out.push('Drum genre: ' + ch.genre);
  if (ch.bpm) out.push('Tempo: ' + ch.bpm + ' BPM' + (ch.swing > 52 ? ', swing ' + ch.swing + '%' : ''));
  if (ch.key != null) out.push('Key: ' + K[ch.key] + (ch.prog ? ', chords: ' + ch.prog : ''));
  if (ch.style) out.push('Band style: ' + ch.style);
  if (ch.kit) out.push('Kit: ' + ch.kit);
  if (ch.pat) out.push('New drum beat (' + n + ' tracks)');
  if (ch.aifill) out.push('AI fill at the end of every ' + (/4/.test(S.dfill) ? 4 : 8) + ' bars and before new song sections');
  if (ch.parts) out.push('Band: ' + ch.parts.map(id => A.parts.find(p => p.id === id).n).join(', '));
  for (const x of ch.sounds || []) out.push(A.parts.find(p => p.id === x.part).n + ' sound: ' + x.sound);
  return { lines: out, run: S2 => {
    if (ch.genre) { S2.genre = S2.preset = ch.genre; }
    for (const k of ['bpm', 'swing', 'key', 'prog', 'style', 'kit']) if (ch[k] != null) S2[k] = ch[k];
    if (ch.pat) A.setPat(ch.pat);
    if (ch.aifill) { S2.aifill = ch.aifill; S2.dfill = /4|snare/.test(S2.dfill) ? 'ai4' : 'ai8'; }
    if (ch.parts) { A.parts.forEach(p => { S2.bon[p.id] = ch.parts.includes(p.id); }); S2.band = true; }
    for (const x of ch.sounds || []) S2.snd[x.part] = x.sound;
  } };
}
function mixPlan(r) {
  const T = targets(), ch = [];
  for (const c of r.changes || []) { const t = T[c.target]; if (!t || !Number.isFinite(c.value)) continue; const v = clamp(c.value, 0, t.max || 100); if (v !== t.v) ch.push({ k: c.target, from: t.v, v, n: t.n, why: c.why }); }
  return { lines: ch.map(c => `${c.n}: ${c.from} → ${c.v}` + (c.why ? ` (${c.why})` : '')), run: S2 => ch.forEach(c => setTarget(S2, c.k, c.v)) };
}

/* ---------- panel ---------- */
function btns(trying) { $('aiUse').disabled = $('aiBack').disabled = !trying; }
function showOn() {
  $('aiOn').setAttribute('aria-pressed', st.on); $('aiOn').textContent = st.on ? 'AI on' : 'AI off';
  $('aiBody').hidden = !st.on;
  if (st.on) checkKey();
}
async function checkKey() {
  try { const j = await call('/ai-api/status'); $('aiKeyHint').textContent = j.key ? 'Saved on this computer: ' + j.hint : 'No key saved yet'; $('aiKeyBox').open = !j.key; $('aiAsk').disabled = !j.key; }
  catch (e) { $('aiKeyHint').textContent = ''; $('aiAsk').disabled = true; msg(e.message, true); }
}
function model(task) { return st.model === 'auto' ? (task === 'mix' ? 'haiku' : 'opus') : st.model; }

async function ask() {
  const text = $('aiText').value.trim(), A = api();
  if (!text || busy || !A || !st.on) return;
  const task = st.task; busy = true; $('aiAsk').disabled = true; msg((model(task) === 'opus' ? 'Claude Opus' : 'Claude Haiku') + ' is thinking…');
  $('aiPlan').innerHTML = '';
  try {
    const j = await call('/ai-api/ask', { task, model: model(task), text, info: info(task), state: state(task) });
    const plan = task === 'mix' ? mixPlan(j.result) : beatPlan(j.result);
    spent += j.cost || 0; $('aiCost').textContent = spent ? `This session: about ${(spent * 10).toFixed(2)} kr ($${spent.toFixed(3)})` : '';
    if (!plan.lines.length) { msg((j.result.say || '') + ' Nothing to change.'); return; }
    $('aiPlan').innerHTML = plan.lines.map(l => '<li></li>').join('');
    [...$('aiPlan').children].forEach((li, i) => { li.textContent = plan.lines[i]; });
    if (!snap) snap = A.snap();
    A.change(plan.run); A.play(); btns(true);
    msg((j.result.say || '') + ' Listen now: Use keeps it, Back to mine undoes it.');
  } catch (e) { msg(e.message, true); }
  finally { busy = false; $('aiAsk').disabled = false; }
}

function init() {
  const A = api(); if (!A || !$('aiUi')) return setTimeout(init, 200);
  $('aiTask').value = st.task; $('aiModel').value = st.model; showOn();
  $('aiOn').addEventListener('click', () => { st.on = !st.on; put(); if (!st.on && snap) { A.back(snap); snap = null; btns(false); } showOn(); msg(st.on ? 'Ask AI is on. Nothing is sent until you press Ask.' : 'Ask AI is off.'); });
  $('aiTask').addEventListener('change', e => { st.task = e.target.value; put(); $('aiText').placeholder = st.task === 'mix' ? 'e.g. basen hörs inte · mer luft i trummorna · torrare gitarr' : 'e.g. kall post-punk i moll, 140 bpm, fill inför refrängen'; });
  $('aiTask').dispatchEvent(new Event('change'));
  $('aiModel').addEventListener('change', e => { st.model = e.target.value; put(); });
  $('aiAsk').addEventListener('click', ask);
  $('aiText').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(); } });
  $('aiUse').addEventListener('click', () => { snap = null; btns(false); msg('Kept. Ctrl+Z still undoes it.'); });
  $('aiBack').addEventListener('click', () => { if (snap) A.back(snap); snap = null; btns(false); $('aiPlan').innerHTML = ''; msg('Back to your own settings.'); });
  $('aiKeySave').addEventListener('click', async () => {
    const k = $('aiKey').value.trim(); if (!k) return;
    try { await call('/ai-api/key', { key: k }); $('aiKey').value = ''; msg('Key saved on this computer.'); checkKey(); } catch (e) { msg(e.message, true); }
  });
  $('aiKeyDel').addEventListener('click', async () => { try { await call('/ai-api/key', { key: '' }); msg('Key removed from this computer.'); checkKey(); } catch (e) { msg(e.message, true); } });
}
init();
