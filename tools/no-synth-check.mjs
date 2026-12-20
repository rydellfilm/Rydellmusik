// HARD RULE (Dary, Dec 13 2026): the band must never play a synth or a General MIDI soundfont sound.
// Run before every merge:  node tools/no-synth-check.mjs   (exit code 1 = a rule is broken)
// Checks, without a browser:
//  1. every instrument in CAT (main.js) plays real recordings (or the modelled tonewheel organ Dary accepted)
//  2. nothing in src/ builds a smplr Soundfont (General MIDI) instrument
//  3. every instrument named by rigs, genre sounds, sound presets, ready-made songs and song starters exists in CAT
//  4. the engine guards are in place: getInst refuses non-recorded sources, the Oscillator starts off,
//     song voices are Mellotron tapes, saved synth/drum-machine kits go back to recorded drums once
import fs from 'node:fs';
const root = new URL('../src/', import.meta.url);
const read = f => fs.readFileSync(new URL(f, root), 'utf8');
const main = read('main.js');
const bad = [];
const fail = m => bad.push(m);

// 1. CAT
const a = main.indexOf('const CAT={'), b = main.indexOf("{const MAP={'Finger'");
if (a < 0 || b < 0) fail('could not find CAT in main.js');
const CAT = Function('return ' + main.slice(a + 10, b).trim().replace(/;$/, ''))();
const REAL = ['jb', 'gl', 'vcsl', 'vsco', 'mtron', 'ep', 'piano', 'smolken', 'pipes', 'sfz', 'tw', 'bb', 'timp']; // bb = big band section (bigband.js: VSCO/VCSL horns via lead.js), timp = timpani (timpani.js: VCSL recordings)
// the big band and timpani players may only play recordings
for (const f of ['bigband.js', 'timpani.js']) if (fs.existsSync(new URL(f, root)) && /createOscillator|createPeriodicWave|Soundfont/.test(read(f))) fail(`${f} makes a synthesized sound`);
for (const [part, list] of Object.entries(CAT))
  for (const [name, c] of Object.entries(list)) {
    if ('sf' in c) fail(`CAT.${part}["${name}"] uses a General MIDI soundfont (sf:${c.sf})`);
    if (!REAL.some(k => k in c)) fail(`CAT.${part}["${name}"] has no recorded source (${Object.keys(c).join(',')})`);
  }

// 2. no Soundfont anywhere
for (const f of fs.readdirSync(root).filter(f => f.endsWith('.js')))
  if (/\bSoundfont\s*\(|MusyngKite|FluidR3/.test(read(f))) fail(`${f} builds a General MIDI soundfont instrument`);

// 3. names used elsewhere must be recorded CAT instruments
const known = id => n => CAT[id]?.[n] || /^Mine: |^Your sample$/.test(n);
const checkSnd = (where, obj) => { for (const [id, n] of Object.entries(obj || {})) if (CAT[id] && !known(id)(n)) fail(`${where}: ${id} "${n}" is not a recorded instrument`); };
for (const m of main.matchAll(/(bass|gtr|ep|harp|vox):\['([^']+)','[^']+'\]/g)) if (!known(m[1])(m[2])) fail(`RIGS: ${m[1]} "${m[2]}" is not a recorded instrument`);
for (const m of main.matchAll(/rig:'[^']+',harp:'([^']+)'/g)) if (!known('harp')(m[1])) fail(`GSND harp:'${m[1]}' is not a recorded lead`);
for (const m of main.matchAll(/snd:\{([^}]*)\}/g)) for (const x of m[1].matchAll(/(bass|gtr|ep|harp|vox):'([^']+)'/g)) if (!known(x[1])(x[2])) fail(`main.js snd ${x[1]} "${x[2]}" is not recorded`);
for (const f of ['library.js', 'starters.js', 'ideas.js'].filter(f => fs.existsSync(new URL(f, root)))) {
  const t = read(f);
  for (const m of t.matchAll(/snd:\{([^}]*)\}/g)) for (const x of m[1].matchAll(/(bass|gtr|ep|harp|vox):'([^']+)'/g)) if (!known(x[1])(x[2])) fail(`${f} snd ${x[1]} "${x[2]}" is not recorded`);
}

// 3b. every General MIDI program (0-127) in imported MIDI goes to a recorded instrument
{const t = read('song.js'), i = t.indexOf('export const GMMAP=('), j = t.indexOf('})();', i);
 if (i < 0) fail('song.js has no GMMAP');
 else {
  const G = Function('return ' + t.slice(i + 'export const GMMAP='.length, j + 4))();
  const orch = [...main.slice(main.indexOf('const VPO={'), main.indexOf('const VPO={') + 3000).matchAll(/'([A-Za-z ()]+)':\['/g)].map(m => m[1]);
  const SL = { ep: 'ep', gtr: 'gtr', bass: 'bass', harp: 'harp' };
  for (let g = 0; g < 128; g++) {
   const e = G[g];
   if (!e) { fail(`GM program ${g} has no mapping`); continue }
   if (e[0] === 'orch') { if (!orch.includes(e[1])) fail(`GM program ${g} -> orchestra "${e[1]}" does not exist`) }
   else if (SL[e[0]]) { if (!CAT[SL[e[0]]]?.[e[1]]) fail(`GM program ${g} -> ${e[0]} "${e[1]}" is not a recorded instrument`) }
   else if (!['aahs', 'oohs', 'timp', 'off'].includes(e[0])) fail(`GM program ${g} -> unknown slot ${e[0]}`)
  }
 }}

// 4. guards
if (!/refused a non-recorded instrument/.test(main)) fail('getInst guard against non-recorded instruments is missing');
if (!/P\.mode='off';P\.mv=1;/.test(read('synth.js'))) fail('the Oscillator play-along must start off every time');
if (/choir_aahs|voice_oohs/.test(read('song.js'))) fail('song.js voices use General MIDI choir sounds');
if (!/S\.nsv>=1/.test(main)) fail('the once-only synth kit migration is missing');
// 4b. runtime guard: no oscillator at an audible pitch may reach the speakers (main.js, before any audio is made)
{const gi = main.indexOf('B.prototype.__p16noSynth=1'), ai = main.search(/new \(window\.AudioContext|new AudioContext|initAudio\(\)\{/);
 if (gi < 0) fail('the oscillator guard (__p16noSynth) is missing from main.js');
 else if (ai >= 0 && gi > ai) fail('the oscillator guard must come before any AudioContext is made');
 if (!/d instanceof AudioParam\|\|\(o\.frequency\.value<LFO/.test(main) || !main.includes('o.__node&&v>=LFO') || !main.includes('o.__node&&F.value>=LFO')) fail('the oscillator guard was weakened');
 if (/VOICES\[TRACKS\[i\]\.id\]\(/.test(main)) fail('the synthesized drum voices can be played');
 if (/\{tw:'/.test(main)) fail('a catalogue sound uses the modelled (oscillator) tonewheel organ');
 for (const f of fs.readdirSync(root)) if (/\.js$/.test(f) && /TX81Z|Electrophones\//.test(read(f))) fail(`${f} uses a VCSL synthesizer (Electrophones/TX81Z)`);}

// 5. the drum kit picker offers recorded kits only, and every recorded kit
{const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), m = html.match(/<select id="kit">([\s\S]*?)<\/select>/);
 if (!m) fail('index.html has no kit picker');
 else {
  if (/synth/i.test(m[1])) fail('the kit picker offers a synthesized kit');
  const opts = [...m[1].matchAll(/<option[^>]*>([^<]+)<\/option>/g)].map(x => x[1].trim());
  const keys = (main.match(/KITLIST_KEYS=\[([^\]]*)\]/) || [, ''])[1].match(/'[^']+'/g)?.map(x => x.slice(1, -1)) || [];
  for (const k of keys) if (!opts.includes(k)) fail(`recorded kit "${k}" is missing from the kit picker`);
  for (const o of opts) if (!keys.includes(o)) fail(`kit picker option "${o}" is not a recorded kit`);
 }
 if (/Drum synth \(morph\)<\/option>/.test(main)) fail('main.js adds the drum synth to the kit picker');
 if (/KITLIST\[S\.kit\]&&TRACKS\[i\]\.id!=='bass'/.test(main)) fail('the drum grid 808 bass can play as a synth with a recorded kit');}

if (bad.length) { console.error('no-synth-check FAILED:\n - ' + bad.join('\n - ')); process.exit(1); }
console.log(`no-synth-check ok: ${Object.values(CAT).reduce((n, l) => n + Object.keys(l).length, 0)} instruments, all recorded; all 128 General MIDI programs mapped to recordings; no soundfont; guards in place`);
