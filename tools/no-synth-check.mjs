// HARD RULE (Dary, Dec 13 2026): the band must never play a synth or a General MIDI soundfont sound.
// Run before every merge:  node tools/no-synth-check.mjs   (exit code 1 = a rule is broken)
// Checks, without a browser:
//  1. every instrument in CAT (main.js) plays real recordings (or the modelled tonewheel organ Dary accepted)
//  2. nothing in src/ builds a smplr Soundfont (General MIDI) instrument
//  3. every instrument named by rigs, genre sounds, sound presets, ready-made songs and song starters exists in CAT
//  6. the ONE exception Dary chose by hand (Dec 20): the keyboard synths (Poly D-style, Juno-D6-style synth patches) in src/vsynth.js,
//     plus the Oscillator module (src/synth.js, Dary Dec 20 "jag vill ha igång den trots tidigare regler"; its play-along still starts off),
//     reachable only from the keyboard's "Keyboard plays" picker, never from genres, presets, songs, starters or the band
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
const REAL = ['jb', 'gl', 'vcsl', 'vsco', 'mtron', 'ep', 'piano', 'smolken', 'pipes', 'sfz', 'tw', 'pk', 'bb', 'timp']; // bb = big band section (bigband.js: VSCO/VCSL horns via lead.js), timp = timpani (timpani.js: VCSL recordings)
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

// 4c. the singers (singer.js) only play VocalSet recordings
{const t=read('singer.js'),d=JSON.parse(read('singers.json'));if(/createOscillator|createPeriodicWave/.test(t))fail('singer.js makes a synthesized sound');
 for(const f of Object.values(d).flat())if(!fs.existsSync(new URL('../public/samples/singers/'+f.file,import.meta.url)))fail(`singer recording ${f.file} is missing`)}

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

// 6. the keyboard synths (Dary's hand-picked exception, Dec 20 2026) stay a keyboard-only island
{const files=fs.readdirSync(root).filter(f=>f.endsWith('.js')),ISLAND=['vsynth.js','polyd.js','juno.js','obx.js','montage.js','synthfit.js','iconic.js','synthstudio.js','bandsynth.js','synthtracks.js','synthbake.js'],WIRE=['main.js','synth.js'];
 const vs=fs.existsSync(new URL('vsynth.js',root))?read('vsynth.js'):'';
 if(vs){
  if(/createOscillator/.test(vs))fail('vsynth.js must not use OscillatorNodes (the oscillator guard stays strict for everything)');
  if(!/registerProcessor\('p16-vsynth'/.test(vs))fail('vsynth.js: the keyboard synth processor is missing or renamed');
  for(const f of files){const t=read(f);
   if(!ISLAND.includes(f)&&/registerProcessor\(\s*['"]p16-vsynth/.test(t))fail(`${f} registers the keyboard synth processor`);
   if(![...ISLAND,'synth.js','vdrum.js'].includes(f)&&/from '\.\/vsynth\.js'/.test(t))fail(`${f} imports the keyboard synth engine (only polyd.js, juno.js and the Oscillator in synth.js may)`);
   if(![...ISLAND,'main.js'].includes(f)&&/from '\.\/(polyd|juno|obx|montage|iconic)\.js'/.test(t))fail(`${f} imports a keyboard synth (only main.js may)`);
   if(![...ISLAND,...WIRE,'song.js','names.js'].includes(f)&&/['"](polyd|juno|obx|montage|braams|cs80|supersaw|fmbass|synclead|mxbass)['"]/.test(t))fail(`${f} names a keyboard synth: only the keyboard's own picker may choose it`);
   if(/kbSnd\s*=\s*['"](polyd|juno|obx|montage|braams|cs80|supersaw|fmbass|synclead|mxbass)['"]|setKb\(\s*['"](polyd|juno|obx|montage|braams|cs80|supersaw|fmbass|synclead|mxbass)/.test(t))fail(`${f} switches the keyboard to a synth by code: only a hand pick may`)}
  const SN="synthNote:(k,m,t,d,v,pv,mid,nv,pa)=>{const h=(window.__vsRoute||((x,f)=>f()))(pv!=null?partOut('p'+pv):null,()=>k==='polyd'?PD?.syn.play([m],t,v):k==='juno'?JD?.tone([m],t,v):k==='obx'?OB?.syn.play([m],t,v):k==='montage'?MT?.tone([m],t,v):ICK.has(k)?IC?.tone(k,[m],t,v):k==='osc'?SY?.voice(m,t,v):null,mid&&MX[mid]?MX[mid].out:null,nv,pa);h?.off?.(t+d)}",main2=main.replace(SN,'');
  if(!main.includes(SN))fail('main.js: the song-part synth hook (synthNote) is missing or changed');
  const m1=(main2.match(/['"]polyd['"]/g)||[]).length,m2=(main2.match(/['"]juno['"]/g)||[]).length,m3=(main2.match(/['"](obx|montage)['"]/g)||[]).length;
  if(!main.includes("hs=o.snd==='polyd'?(PD?[PD.play(notes,t,v)]:[]):o.snd==='juno'?(JD?[JD.play(notes,t,v,m)]:[]):o.snd==='obx'?(OB?[OB.play(notes,t,v)]:[]):o.snd==='montage'?(MT?[MT.play(notes,t,v)]:[]):ICK.has(o.snd)?(IC?[IC.play(o.snd,notes,t,v)]:[]):")||m1!==1||m2!==1||m3!==2)fail('main.js: the keyboard synths may only be reached from keyPlay0 when the keyboard plays them');
  if(/\b(PD|JD|OB|MT|IC)\.(play|tone)\(|IC\?\.(play|tone)\(/.test(main2.replace("hs=o.snd==='polyd'?(PD?[PD.play(notes,t,v)]:[]):o.snd==='juno'?(JD?[JD.play(notes,t,v,m)]:[]):o.snd==='obx'?(OB?[OB.play(notes,t,v)]:[]):o.snd==='montage'?(MT?[MT.play(notes,t,v)]:[]):ICK.has(o.snd)?(IC?[IC.play(o.snd,notes,t,v)]:[]):",'')))fail('main.js plays a keyboard synth from somewhere else');
  {const sg=read('song.js');if(/slot\s*=\s*['"](polyd|juno|obx|montage|osc|braams|cs80|supersaw|fmbass|synclead|mxbass)['"]|slot\s*:\s*['"](polyd|juno|obx|montage|osc|braams|cs80|supersaw|fmbass|synclead|mxbass)['"]/.test(sg))fail('song.js sets a part to a keyboard synth by code: only a hand pick may');
   if(!/const SYNP=\[\['polyd'/.test(sg))fail('song.js: the synth part choices moved; re-check that only a hand pick reaches them')}
  {const ic=fs.existsSync(new URL('iconic.js',root))?read('iconic.js'):'';if(ic){ /* Braams, CS-80, Supersaw, FM growl bass, Sync lead (Dary Dec 20): same island rules */
   if(/createOscillator|OscillatorNode\(/.test(ic))fail('iconic.js must not use OscillatorNodes');
   if(!/registerProcessor\('p16-iconic'/.test(ic))fail('iconic.js: its synth processor is missing or renamed');
   for(const f of files)if(f!=='iconic.js'&&/registerProcessor\(\s*['"]p16-iconic/.test(read(f)))fail(`${f} registers the iconic synth processor`);
   if((main.match(/\bIC\??\.(play|tone)\(/g)||[]).length!==2)fail('main.js: Braams/CS-80/Supersaw/FM/Sync may only be reached from keyPlay0 and synthNote');
   if(/GENRE_SND[\s\S]*\b(braams|cs80|supersaw|fmbass|synclead|mxbass)\s*:/.test(vs))fail('vsynth.js: genres must not pick Braams/CS-80/Supersaw/FM/Sync')}}
  for(const f of ['juno.js','montage.js'])if(fs.existsSync(new URL(f,root))&&!/acoustic-type|RECORDED/i.test(read(f)))fail('juno.js must keep acoustic-type patches on recorded instruments');
 }}

// 7. the Volca Drum-style synth drum machine (Dary, Dec 20 2026: "kan du lägga till en fet trummaskin Korg Volca Drum") is a second
//    hand-picked island: its own panel only, starts off every time, never in the kit picker, never named by genres/presets/kits/songs/band
{const f0='vdrum.js';if(fs.existsSync(new URL(f0,root))){const vd=read(f0),main0=main;
  if(/createOscillator/.test(vd))fail('vdrum.js must not use OscillatorNodes');
  if(/__volca/.test(vd)&&!/if\(el\.value===VK\)\{e\.stopImmediatePropagation\(\)/.test(vd))fail('vdrum.js: picking the drum machine in a kit picker must be caught before the app sets its kit');
  if(/__volca/.test(main0)||/__volca/.test(fs.readFileSync(new URL('../index.html',import.meta.url),'utf8')))fail('the drum machine kit choice may only be added by vdrum.js at runtime (a hand pick), never by the app or index.html');
  if(!/registerProcessor\('p16-vdrum'/.test(vd))fail('vdrum.js: the drum machine processor is missing or renamed');
  if(!/\n D\.on=0; \/\* always starts off/.test(vd))fail('vdrum.js: the drum machine must start off every time the app opens');
  if(/localStorage\.setItem\(\s*['"]pulse16['"]/.test(vd)||/\bS\.(kit|genre|preset|snd)\b/.test(vd))fail('vdrum.js must not change the app\'s kit, genre, preset or band sounds');
  for(const f of fs.readdirSync(root).filter(f=>f.endsWith('.js')&&f!==f0)){const t=read(f);
   if(/registerProcessor\(\s*['"]p16-vdrum/.test(t))fail(`${f} registers the drum machine processor`);
   if(f!=='main.js'&&/vdrum|initVDrum|__vdrum/i.test(t))fail(`${f} reaches the Volca Drum-style machine: only its own panel may play it`)
   if(/__songDrumsTaken\s*=/.test(t))fail(`${f} decides that a drum machine takes a song's drums: only the drum machine's own hand-picked switch may`)}
  if((main0.match(/from '\.\/vdrum\.js'/g)||[]).length!==1||(main0.match(/initVDrum\(/g)||[]).length!==1)fail('main.js: the drum machine may only be imported and started once');
  if(/VDR\??\.(hit|engine|state)|__vdrum\.(hit|engine)/.test(main0))fail('main.js plays the drum machine from code: only its own panel may');
  if((main0.match(/VKIT=/g)||[]).length!==2||!/kitGate:fn=>\{VKIT=typeof fn==='function'\?fn:null\}/.test(main0))fail('main.js: the drum hits may go to the drum machine only after its own hand-picked kit choice (kitGate)');
  if(!/if\(on\)\{D\.asKit=1;api\.kitGate\?\.\(kitHit\)/.test(vd)||(vd.match(/kitGate\?\.\(kitHit\)/g)||[]).length!==1)fail('vdrum.js: the kit hook may only be set by the hand pick');
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),km=html.match(/<select id="kit">([\s\S]*?)<\/select>/);
  if(km&&/volca|vdrum/i.test(km[1]))fail('the kit picker offers the synth drum machine')}}

// 8b. the All instruments window (Dary, Dec 25 2026: "jag vill kunna lyssna på alla instrument i en lista") may play a synth when its name is clicked there, on a
//     channel of its own: the engine is reached from one place, and the window never chooses a sound for the band
/* names.js knows the synth sounds by name to show your own names for them: text only. It may never choose, change or play anything */
{const nm=read('names.js').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm,'');if(/^\s*import|import\(|\.value\s*=[^=]|selectedIndex|\.selected|new Event\(|\.click\(|\.play\(|\.start\(|\bS\.|openState|__synStudio|__mixer/m.test(nm))fail('names.js may only write names in the lists, never choose or play a sound')}
{const sl=fs.existsSync(new URL('soundlist.js',root))?read('soundlist.js'):'';if(sl){
  if(/createOscillator|registerProcessor|bsyn\b|S\.(snd|kit|genre)/.test(sl))fail('soundlist.js may only listen, through main.js HEAR');
  if((main.match(/BSY\.hear\(/g)||[]).length!==2)fail('main.js: BSY.hear is for the All instruments window only (HEAR)');
  for(const f of fs.readdirSync(root).filter(f=>f.endsWith('.js')&&!['main.js','soundlist.js'].includes(f)))if(/__p16hear|BSY\.hear/.test(read(f)))fail(`${f} plays through the All instruments window's channel`)}}

// 8. Recorded | Synth per band part (Dary, Dec 21 2026: "alla musikgrupper ... analog eller synth på samma sätt som basen"): the third hand-picked
//    door. Default recorded; S.bsyn is set in one place (bsynPick), reached only from the Sound picker; genres, styles, presets, rigs and songs clear it
{const f0='bandsynth.js';if(fs.existsSync(new URL(f0,root))){const bs=read(f0),html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  if(/createOscillator|registerProcessor/.test(bs))fail('bandsynth.js must only use the existing synth engines');
  if((main.match(/from '\.\/bandsynth\.js'/g)||[]).length!==1||(main.match(/initBandSynth\(/g)||[]).length!==1)fail('main.js: the band synths may only be imported and started once');
  if((main.match(/bsynPick\(/g)||[]).length!==2||!/else if\(ds\.snd&&el\.value\.startsWith\('__syn:'\)\)\{bsynPick\(ds\.snd,el\.value\)/.test(main))fail('main.js: a band part may only be switched to a synth from its Sound picker');
  if((main.match(/S\.bsyn\s*=(?!=)/g)||[]).length!==1||/bsyn\s*:/.test(main))fail('main.js: S.bsyn (the synth choice of a part) is set outside bsynPick');
  if((main.match(/BSY\.(play|key)\(/g)||[]).length!==2||!main.includes("const sy=SB(id);if(sy){bandOut(id);if(BSY.play(id,sy,e,t,sd))return}"))fail('main.js: a band synth is played without the hand-picked switch');
  for(const [fn,n] of [['function cleanBand(){','genre'],['function applySpre(name,mine){const P=SPRE[name];if(!P)return;','sound preset'],['function applyStyleMix(K){if(!K.on)return;','style']])if(!main.includes(fn+'bsynOff();'))fail(`main.js: picking a ${n} must put every part back to recorded sounds`);
  if(!main.includes("if(!ce)continue;bsynOff([id]);S.snd[id]=v;"))fail('main.js: a ready-made song must put its parts back to recorded sounds');
  for(const f of fs.readdirSync(root).filter(f=>f.endsWith('.js')&&!['main.js',f0].includes(f))){const t=read(f);
   if(f==='workflow.js'){ /* the Workflow view: a step you LOCKED (or put back with Back to mine) keeps the synth you had picked for it by hand, when a genre is tried. It may only copy that earlier choice along
      with the part's other settings (the PER list) and read it for the Recorded | Synth button; it may never set one or name a synth. tools/workflow-check.cjs tests that an unlocked part goes back to recorded */
    const rest=t.replace("'bsyn','bsynAmp','bsynLast',",'').replace('!!(s.bsyn?.[b.dataset.rs])','');if(/\bbsyn|__syn:|__bandsyn/.test(rest))fail('workflow.js does more with the band synth choice than keep the one you picked by hand');continue}
   if(/\bbsyn/.test(t)||(!['instcat.js','names.js'].includes(f)&&/__syn:|__bandsyn/.test(t)))fail(`${f} reaches the band synth choice: only a hand pick in the Sound picker may`)}
  if(/__syn:/.test(html))fail('index.html offers a band synth: the choices may only be added by the app after start')}}

// 9. Synth tracks (Dary, Dec 21 2026, picked "Syntspår i sequencern"): the fourth hand-picked door. Starts off every time; only its own switch,
//    its Play alone, the drum machine's Play alone (when the tracks are already on) or a song saved with it on may start it
{const f0='synthtracks.js';if(fs.existsSync(new URL(f0,root))){const st=read(f0);
  if(/createOscillator|registerProcessor/.test(st))fail('synthtracks.js must only use the existing synth engines');
  if(!/\n T\.on=0; \/\* always starts off/.test(st))fail('synthtracks.js: the synth tracks must start off every time the app opens');
  if((main.match(/from '\.\/synthtracks\.js'/g)||[]).length!==1||(main.match(/initSynthTracks\(/g)||[]).length!==1)fail('main.js: the synth tracks may only be imported and started once');
  if(/localStorage\.setItem\(\s*['"]pulse16['"]/.test(st)||/\bS\.(kit|genre|preset|snd)\b/.test(st))fail('synthtracks.js must not change the app\'s kit, genre, preset or band sounds');
  if(!/start\(me,c\)\{for\(const \[n,m\] of M\)if\(n!==me&&m\.on\(\)/.test(read('rig.js')))fail('rig.js: a machine may only be started along when it is already switched on');
  for(const f of fs.readdirSync(root).filter(f=>f.endsWith('.js')&&f!==f0))if(/from '\.\/synthbake\.js'/.test(read(f)))fail(`${f} uses the synth tracks' note maker: only synthtracks.js may`);
  if((main.match(/__strk/g)||[]).length!==1)fail('main.js reaches the synth tracks: only their own panel may play them');
  for(const f of fs.readdirSync(root).filter(f=>f.endsWith('.js')&&!['main.js',f0].includes(f)))if(/__strk|synthtracks\.js'/.test(read(f)))fail(`${f} reaches the synth tracks: only their own panel may play them`)}}

if (bad.length) { console.error('no-synth-check FAILED:\n - ' + bad.join('\n - ')); process.exit(1); }
console.log(`no-synth-check ok: ${Object.values(CAT).reduce((n, l) => n + Object.keys(l).length, 0)} instruments, all recorded; all 128 General MIDI programs mapped to recordings; no soundfont; guards in place; keyboard synths (Poly D, Juno-D6, OB-X8, Montage M8x, Braams, CS-80, Supersaw, FM bass, Sync lead) hand-pick only; Volca Drum-style machine only from its own panel, starts off`);
