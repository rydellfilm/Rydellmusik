// Ask AI: a small helper inside the local Vite server that talks to the Claude API.
// The API key is typed into the app once and saved only on this computer
// (%USERPROFILE%\pulse16-ai\key.txt). It never goes back to the browser, to GitHub or to a web page.
// P16AI_FAKE=1 answers with fixed examples (tests, no key, no cost).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Anthropic from '@anthropic-ai/sdk';

const DIR = path.join(os.homedir(), 'pulse16-ai');
const KEYF = path.join(DIR, 'key.txt');
const MODELS = { opus: 'claude-opus-5-5', haiku: 'claude-haiku-5-5' };
const FAKE = !!process.env.P16AI_FAKE;
const readKey = () => { try { return fs.readFileSync(KEYF, 'utf8').trim(); } catch { return ''; } };
const mask = k => k ? k.slice(0, 10) + '…' + k.slice(-4) : '';
let client = null, clientKey = null;
function getClient() {
  const k = readKey();
  if (!k) return null;
  if (!client || clientKey !== k) { client = new Anthropic({ apiKey: k }); clientKey = k; }
  return client;
}

// Only this computer's own app may use the helper: no other machine, no other web site
function local(req) {
  const a = req.socket.remoteAddress || '';
  if (!/^(127\.|::1$|::ffff:127\.)/.test(a)) return false;
  const o = req.headers.origin;
  if (o && !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(o)) return false;
  return req.headers['x-pulse16'] === '1';
}
function body(req) {
  return new Promise((res, rej) => { let d = ''; req.on('data', c => { d += c; if (d.length > 400000) req.destroy(); }); req.on('end', () => { try { res(JSON.parse(d || '{}')); } catch (e) { rej(e); } }); req.on('error', rej); });
}
const send = (res, code, o) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)); };

const ROW = { type: 'object', additionalProperties: false, required: ['track', 'steps'], properties: { track: { type: 'string' }, steps: { type: 'string' } } };
function beatSchema() {
  return { type: 'object', additionalProperties: false, required: ['say', 'genre', 'bpm', 'swing', 'key', 'prog', 'style', 'kit', 'drums', 'fill', 'parts', 'sounds'], properties: {
    say: { type: 'string' },
    genre: { type: 'string' }, bpm: { type: 'integer' }, swing: { type: 'integer' }, key: { type: 'integer' },
    prog: { type: 'string' }, style: { type: 'string' }, kit: { type: 'string' },
    drums: { type: 'array', items: ROW },
    fill: { type: 'array', items: ROW },
    parts: { type: 'array', items: { type: 'string' } },
    sounds: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['part', 'sound'], properties: { part: { type: 'string' }, sound: { type: 'string' } } } }
  } };
}
function mixSchema() {
  return { type: 'object', additionalProperties: false, required: ['say', 'changes'], properties: {
    say: { type: 'string' },
    changes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['target', 'value', 'why'], properties: { target: { type: 'string' }, value: { type: 'number' }, why: { type: 'string' } } } }
  } };
}

const SYS_BEAT = `You are the drummer and arranger inside Pulse 16, a drum machine with a backing band of recorded instruments.
The musician describes what they want (often in Swedish). Answer with settings for the app, as JSON.
Rules:
- Drum rows: one 16-step bar, one character per sixteenth note: "." = off, "x" = hit, "X" = accented hit. Exactly 16 characters. Only use the track ids listed in the app info. Leave out tracks that do not play.
- Write a real, playable groove for the style: kick and snare first, then hats/ride, ghost notes and accents where the style has them. No 808 bass track unless the style is electronic/hip hop.
- "fill": the last bar before a new section or every few bars. Give the full 16-step bar for each track that plays in the fill (usually the groove's first half, then toms/snare in the second half, a crash is NOT in the fill). Empty array if no fill is wanted.
- genre, prog, style, kit and every sound MUST be names copied exactly from the lists in the app info. genre is the closest drum genre (it sets the band's feel).
- key: 0=C, 1=C#, … 11=B. Choose a minor progression when the musician asks for minor (moll).
- parts: which band parts play (ids from the list). sounds: only for parts that should change sound, else empty.
- The musician dislikes synth-like sounds: prefer recorded instruments. Never pick drum machines unless asked.
- swing 50 = straight, 58-67 = shuffle/swing.
- "say": one or two short sentences in the musician's own language about what you made. No praise, no questions.`;
const SYS_MIX = `You are the mixing engineer inside Pulse 16, a drum machine with a backing band.
The musician says in plain words (often Swedish) what they want to hear differently. Answer with small, musical changes to the mixer, as JSON.
Rules:
- target must be copied exactly from the list of mixer targets in the app info; value is the NEW absolute value inside that target's range.
- Change as little as possible: usually 1-4 targets, steps of about 5-15. Never set a part to 0 unless asked to remove it.
- Know what each does: bvol = part level, fx.<part>.tone = brightness, fx.<part>.drive = distortion/grit, fx.<part>.rev = that part's reverb, room = drum room, dvol = drums level, tape = tape warmth/saturation, fat = drum punch, vol.<track> = one drum track level.
- "Hörs inte"/"too quiet" usually means raise that part a little AND, if crowded, lower what masks it.
- "why": a few words in the musician's language. "say": one short sentence in their language. No praise, no questions.`;

function fake(task) {
  if (task === 'mix') return { say: 'Basen lite högre och gitarren lite lägre så att basen hörs.', changes: [{ target: 'bvol.bass', value: 90, why: 'basen fram' }, { target: 'bvol.gtr', value: 55, why: 'ger plats åt basen' }] };
  return { say: 'Kall post-punk i a-moll, rak åttondelshihat och tom-fill i slutet.', genre: 'Post-punk', bpm: 140, swing: 50, key: 9, prog: 'Post-punk i–VI', style: 'Post-punk', kit: 'Heavy 4-piece kit',
    drums: [{ track: 'kick', steps: 'X.....x.X.......' }, { track: 'snare', steps: '....X.......X...' }, { track: 'ch', steps: 'x.x.x.x.x.x.x.x.' }],
    fill: [{ track: 'kick', steps: 'X.......X.......' }, { track: 'snare', steps: '....X...xx.x....' }, { track: 'ht', steps: '............xx..' }, { track: 'lt', steps: '..............XX' }],
    parts: ['bass', 'gtr'], sounds: [] };
}

async function ask({ task, model, text, info, state }) {
  if (FAKE) return { result: fake(task), model: 'fake', cost: 0 };
  const c = getClient();
  if (!c) { const e = new Error('No API key saved yet. Type your key in the Ask AI panel.'); e.code = 400; throw e; }
  const id = MODELS[model] || MODELS.opus;
  const mix = task === 'mix';
  const params = {
    model: id, max_tokens: 16000,
    system: [{ type: 'text', text: mix ? SYS_MIX : SYS_BEAT }, { type: 'text', text: 'App info:\n' + JSON.stringify(info), cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: 'Current settings:\n' + JSON.stringify(state) + '\n\nThe musician says:\n' + String(text).slice(0, 2000) }],
    output_config: { format: { type: 'json_schema', schema: mix ? mixSchema() : beatSchema() }, effort: id === MODELS.haiku ? 'low' : 'medium' },
  };
  let r;
  if (id === MODELS.opus) {
    // If Opus declines (very rare), the API answers with another model instead of nothing
    try { r = await c.beta.messages.create({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }); }
    catch (e) { if (e instanceof Anthropic.BadRequestError && /fallback/i.test(e.message)) r = await c.messages.create(params); else throw e; }
  } else r = await c.messages.create(params);
  if (r.stop_reason === 'refusal') { const e = new Error('The AI declined this request. Try other words.'); e.code = 422; throw e; }
  if (r.stop_reason === 'max_tokens') { const e = new Error('The answer was cut off. Try a shorter request.'); e.code = 502; throw e; }
  const t = r.content.find(b => b.type === 'text');
  let result; try { result = JSON.parse(t?.text || ''); } catch { const e = new Error('The AI answer could not be read. Try again.'); e.code = 502; throw e; }
  const u = r.usage || {}, P = id === MODELS.haiku ? [0.10, 0.50] : [4, 20];
  const cost = ((u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) * 1.25 + (u.cache_read_input_tokens || 0) * 0.1) * P[0] / 1e6 + (u.output_tokens || 0) * P[1] / 1e6;
  return { result, model: r.model, cost };
}

function errMsg(e) {
  if (e instanceof Anthropic.AuthenticationError) return [401, 'The API key was not accepted. Check it and save it again.'];
  if (e instanceof Anthropic.PermissionDeniedError) return [403, 'The API key is not allowed to use this model.'];
  if (e instanceof Anthropic.RateLimitError) return [429, 'Too many requests or the spending limit is reached. Wait a moment or check your limit at console.anthropic.com.'];
  if (e instanceof Anthropic.APIConnectionError) return [503, 'No connection to the Claude API. Check the internet connection.'];
  if (e instanceof Anthropic.APIError) return [e.status || 500, 'Claude API error: ' + e.message];
  return [e.code || 500, e.message || String(e)];
}

function middleware() {
  return async (req, res, next) => {
    if (!req.url.startsWith('/ai-api/')) return next();
    if (!local(req)) return send(res, 403, { error: 'Only the app on this computer may use Ask AI.' });
    const u = req.url.replace(/\?.*/, '');
    try {
      if (u === '/ai-api/status' && req.method === 'GET') { const k = readKey(); return send(res, 200, { key: !!k || FAKE, hint: FAKE ? 'test mode' : mask(k), fake: FAKE }); }
      if (u === '/ai-api/key' && req.method === 'POST') {
        const { key } = await body(req), k = String(key || '').trim();
        if (!k) { try { fs.unlinkSync(KEYF); } catch {} client = null; return send(res, 200, { key: false }); }
        if (!/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(k)) return send(res, 400, { error: 'That does not look like a Claude API key (it starts with sk-ant-).' });
        fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(KEYF, k + '\n', { mode: 0o600 }); client = null;
        return send(res, 200, { key: true, hint: mask(k) });
      }
      if (u === '/ai-api/ask' && req.method === 'POST') return send(res, 200, await ask(await body(req)));
      return send(res, 404, { error: 'Unknown request' });
    } catch (e) { const [c, m] = errMsg(e); console.error('[Ask AI]', m); return send(res, c, { error: m }); }
  };
}

export default function pulse16AI() {
  return { name: 'pulse16-ai', configureServer(s) { s.middlewares.use(middleware()); }, configurePreviewServer(s) { s.middlewares.use(middleware()); } };
}
