// Oscillator module: a two-oscillator analog-style synth with filter, envelopes, LFO and drive.
// It can follow the band's chords (bass line, arpeggio, pad) and be played from the on-screen
// keyboard or the computer keyboard (Z-row = white keys, S-row = black keys).
const WAVES=[['sawtooth','Saw'],['square','Square'],['triangle','Triangle'],['sine','Sine']];
const MODES=[['off','Off (keys only)'],['bass','Bass line'],['arp','Arpeggio'],['pad','Pad']];
const DEF={dyn:'filter',fold1:0,warp:0,sym2:50,refl2:0,pb:[{s:-1,d:'fold1',a:0},{s:-1,d:'cut',a:0},{s:-1,d:'refl2',a:0},{s:-1,d:'pw2',a:0}],on:true,mode:'off',w1:'sawtooth',w2:'square',oct2:0,det:7,mix:40,sub:20,cut:45,res:25,env:45,a:2,d:35,s:55,r:30,lfo:20,lfoDepth:0,lfoTo:'filter',drive:20,glide:0,vol:55,rev:20,kbOct:4};
const PRESETS={
 'Warm bass':{w1:'sawtooth',w2:'square',oct2:-1,det:4,mix:35,sub:40,cut:28,res:20,env:40,a:0,d:30,s:40,r:15,lfoDepth:0,drive:30,glide:8,mode:'bass'},
 'Acid line':{w1:'sawtooth',w2:'sawtooth',oct2:0,det:0,mix:0,sub:0,cut:22,res:70,env:75,a:0,d:22,s:10,r:10,lfoDepth:0,drive:45,glide:12,mode:'bass'},
 'Brass pad':{w1:'sawtooth',w2:'sawtooth',oct2:0,det:12,mix:50,sub:10,cut:40,res:15,env:35,a:30,d:50,s:70,r:45,lfo:15,lfoDepth:10,lfoTo:'pitch',drive:15,glide:0,mode:'pad'},
 'Glass arp':{w1:'square',w2:'triangle',oct2:1,det:5,mix:45,sub:0,cut:55,res:35,env:40,a:0,d:25,s:20,r:30,lfoDepth:0,drive:10,glide:0,mode:'arp'},
 'Cold strings':{w1:'sawtooth',w2:'sawtooth',oct2:0,det:18,mix:50,sub:0,cut:35,res:10,env:15,a:45,d:60,s:80,r:60,lfo:10,lfoDepth:20,lfoTo:'pitch',drive:5,glide:0,mode:'pad'},
 'Voltage Lab folded pluck':{dyn:'pluck',w1:'sine',w2:'sine',oct2:0,det:3,mix:30,sub:0,fold1:55,warp:10,sym2:50,refl2:20,cut:80,res:30,env:20,a:0,d:55,s:0,r:35,lfoDepth:0,drive:15,glide:0,mode:'off'},
 'Voltage Lab gate bongo':{dyn:'lpg',w1:'triangle',w2:'sine',oct2:1,det:0,mix:25,sub:0,fold1:30,warp:0,cut:60,res:45,env:10,a:0,d:28,s:0,r:25,lfoDepth:0,drive:0,glide:0,mode:'off'},
 'Sync lead':{w1:'square',w2:'sawtooth',oct2:1,det:9,mix:55,sub:0,cut:60,res:40,env:30,a:2,d:40,s:60,r:25,lfo:55,lfoDepth:15,lfoTo:'pitch',drive:35,glide:15,mode:'off'}};
import {makeSynth,HOOK,analyzeSound} from './vsynth.js';
import {PARTS} from './rig.js';
import {toneName} from './names.js';
import {synthReset} from './reset.js';
const PBS=[[-1,'(no cable)'],[0,'LFO'],[1,'Filter env'],[2,'Amp env'],[3,'Random (S&H)'],[4,'Sequencer CV 2'],[5,'Velocity']];
const PBD=[['fold1','Osc 1 fold'],['warp','Osc 1 warp'],['pw2','Osc 2 symmetry'],['refl2','Osc 2 reflection'],['fold2','Osc 2 fold'],['cut','Filter cutoff'],['pitch','Pitch']];
const KEYMAP='zsxdcvgbhnjm,l.;/'; // computer keys: two rows like a piano (US names)
const KCODES=['KeyZ','KeyS','KeyX','KeyD','KeyC','KeyV','KeyG','KeyB','KeyH','KeyN','KeyJ','KeyM','Comma','KeyL','Period','Semicolon','Slash']; /* physical keys, so a Swedish keyboard works too (Ö and - instead of ; and /) */
let KLBL=KEYMAP.split('').map(c=>c.toUpperCase());
const NOTE_NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];

export const keyLabels=()=>KLBL; /* the letters on the computer keys that play notes, from C and up */
/* window.__keysTo(note, strength, computer key number): a window that writes notes from the keyboard takes the key and plays it with its own instrument (src/addpartwin.js) */
export function initSynth(api){
 const $=id=>document.getElementById(id),body=$('synthBody');if(!body)return null;
 const kbEl=$('kbBody')||body; /* the keyboard has its own panel when the page has one */
 const on=(t,f)=>{body.addEventListener(t,f);if(kbEl!==body)kbEl.addEventListener(t,f)};
 let HOLD=false;const LIT=new Set();const glMode=()=>P.kbMulti==='glide'; /* several keys at once: a chord (standard since 25 Dec) or, as before, one gliding note */
 const AREC={on:false,pos:0,touched:new Set()};
 let P={...DEF};const VS=()=>['polyd','juno','obx','montage','braams','cs80','supersaw','fmbass','synclead','mxbass'].includes(P.kbSnd),ENG=()=>P.kbSnd==='osc'||VS(); /* osc = the old Oscillator; polyd/juno = the hand-picked keyboard synths (src/polyd.js, src/juno.js) */try{P={...DEF,...JSON.parse(localStorage.getItem('pulse16synth')||'{}')}}catch(e){}
 P.mode='off';P.mv=1; /* HARD RULE (Dary): the Oscillator never plays along by itself; it starts off every time the app opens */if(P.kglide==null)P.kglide=150; /* glide is on (medium) until you pick Glide: off */ // once: presets used to switch play-along on by themselves, so it played over a band set to bass only
 const save=()=>{try{localStorage.setItem('pulse16synth',JSON.stringify(P))}catch(e){}};
 window.__vsGenFollow=()=>P.genFollow!==false;{const g=n=>{if(!PRESETS[n]||P.preset===n&&!P.pedit)return false;const {mode,...snd}=PRESETS[n];P={...P,...snd,preset:n,pedit:false};render();apply();save();return true};g.k='osc';HOOK.genre?.add(g)} /* genre change: the Oscillator's sound (never its play-along) */
 let bus=null,an=null,last=null;const held=new Map();
 /* Dary, Dec 20 2026 ("jag vill ha igång den trots tidigare regler"): the Oscillator sounds again, as a hand-picked exception like the
  Poly D-style synth. It plays on the keyboard synth engine (src/vsynth.js, an AudioWorklet), so the oscillator guard in main.js stays
  strict for everything else, and its play-along still starts Off every time (P.mode='off' below). The knobs are the same as before. */
 const SYN=makeSynth(api,{voices:8});
 function ensure(){
  api.init();const ac=api.ctx();if(bus)return ac;
  bus=1;an=ac.createAnalyser();an.fftSize=2048;SYN.load().then(()=>{try{SYN.tap().connect(an)}catch(e){}}).catch(()=>{});
  apply();requestAnimationFrame(scope);return ac;
 }
 const WV={sawtooth:2,square:3,triangle:0,sine:7},TMI=t=>Math.max(0,Math.min(1,Math.log10(t/.001)/4));
 const cutHz=()=>40*2**(P.cut/100*9.2); // 40 Hz to about 23 kHz on a musical curve
 const sec=v=>.002+(v/100)**2*4;
 function apply(){const hz=.1+(P.lfo/100)**2*14,g=P.glide?(P.glide/100)*.3:0;
  SYN.set({mode:2,trig:1,glide:g?Math.max(.001,Math.log(g/.003)/Math.log(700)):0,gl:1,r:[2,2+(+P.oct2||0),1,2],w:[WV[P.w1]??2,WV[P.w2]??3,7,2],t:[-P.det/200,P.det/200,0,0],
   l:[1-P.mix/100,P.mix/100,P.sub/100*.8,0],on:[1,1,1,0],noise:0,cut:Math.max(0,Math.min(1,Math.log(Math.min(19000,cutHz())/20)/Math.log(1000))),emph:P.res/100*.9,cont:P.env/100,ktrk:0,
   fa:TMI(sec(P.a)),fd:TMI(sec(P.d)),fs:P.s/100,aa:P.dyn==='pluck'?0:TMI(sec(P.a)),ad:TMI(sec(P.d)),as:P.dyn==='pluck'?0:P.s/100,fmode:{lpg:2,pluck:2,vca:3}[P.dyn]||0, /* Voltage Lab 2 dynamics: low pass gate (filter closes with the loudness), pluck gate (struck, always decays) or VCA; filter = the classic ladder */ar:TMI(sec(P.r)),dsw:2,
   lrate:Math.max(0,Math.log(hz/.05)/Math.log(400)),lwave:0,lpitch:P.lfoTo==='pitch'?P.lfoDepth*.006:0,lfilt:P.lfoTo==='filter'?P.lfoDepth/120:0,modw:0,
   fold:[(+P.fold1||0)/100,0,0,0],warp:(+P.warp||0)/50,pw:[.5,(+P.sym2||50)/100,.5,.5],refl:[0,(+P.refl2||0)/100,0,0],mods:(P.pb||[]).filter(m=>m.s>=0&&+m.a).map(m=>({s:+m.s,d:m.d,a:m.a/100})),
   vel:.6,drift:.1,drive:P.drive/100*.35,tone:.75,chorus:0,dly:0,gain:1.6,vol:(P.vol/100)**1.6*3.5,rev:P.rev/100})}
 apply();HOOK.bend.add(st=>SYN.set({bend:st}));HOOK.modw.add(v=>SYN.set({modw:v}));

 // one voice on the keyboard synth engine: two oscillators + sub, low-pass filter with its own envelope, amp envelope
 function voiceOn(m,t,vel=.8,dur=null){
  ensure();if(!P.on)return null;last=m;
  const h=SYN.play([m],t,vel);if(dur!=null)h.off(t+dur);return h;
 }

 // follow the band: called on every 16th step with the current chord
 function step(s,t,bar,ch,sd){const pos=(((bar%4)+4)%4)*16+s;AREC.pos=pos;
  if(P.auto){for(const k in P.auto){const a=P.auto[k];if(AREC.on&&AREC.touched.has(k)){a[pos]=P[k];continue} // while recording, a knob you have touched is written on every step
   if(a[pos]!=null&&a[pos]!==P[k]){P[k]=a[pos];const el=document.querySelector(`[data-sy="${k}"]`);if(el)el.value=P[k];const lab=$(`sy-${k}-v`);if(lab)lab.textContent=P[k];apply()}}
   const n=Object.keys(P.auto).length;const inf=$('syAutoInfo');if(inf)inf.textContent=n?`Moves recorded for ${n} knob${n>1?'s':''}, replayed every 4 bars`:''}
  if(!P.on||P.mode==='off'||!bus)return;
  const root=48+ch.pc-(ch.pc>6?12:0),tones=ch.ints.slice(0,3);
  if(P.mode==='bass'){if(s%2===0){const iv=[0,0,12,0,0,7,12,0][s/2];voiceOn(root-12+iv,t,s%8===0?.95:.75,sd*1.6)}}
  else if(P.mode==='arp'){const seq=[...tones,12,...tones.map(x=>x+12),24].slice(0,8),i=s%8;voiceOn(root+12+seq[i],t,i===0?.9:.65,sd*.9)}
  else if(P.mode==='pad'){if(s===0)tones.concat([12]).forEach(iv=>voiceOn(root+iv,t,.55,sd*15.5))}
 }

 let scD=null,scCol='',scColT=0,scLast=0,scVis=true,scIO=null;
 function scope(){
  const cv=$('synthScope');if(!cv||!an){setTimeout(scope,500);return} /* nothing to draw yet: look again in a moment, not every frame */
  if(window.IntersectionObserver&&scIO?.el!==cv){scIO?.disconnect();scVis=true;scIO=new IntersectionObserver(es=>{scVis=es[es.length-1].isIntersecting});scIO.el=cv;scIO.observe(cv)} /* scrolled out of sight: no drawing */
  if(document.hidden||!scVis||cv.offsetParent===null){setTimeout(scope,300);return} /* Dec 21: the scope redrew 60 times a second even when it could not be seen, and took time from the music on Dary's laptop */
  const now=performance.now();if(now-scLast<33){requestAnimationFrame(scope);return}scLast=now; /* 30 pictures a second is plenty for a scope */
  const W=Math.round(cv.clientWidth*devicePixelRatio),H=Math.round(cv.clientHeight*devicePixelRatio);if(cv.width!==W)cv.width=W;if(cv.height!==H)cv.height=H;
  const w=W,h=H,x=cv.getContext('2d');if(!scD||scD.length!==an.fftSize)scD=new Float32Array(an.fftSize);const d=scD;an.getFloatTimeDomainData(d);
  if(now-scColT>1000){scColT=now;scCol=getComputedStyle(document.body).getPropertyValue('--acc')||'#b9f06a'}
  let st=0;for(let i=1;i<d.length/2;i++)if(d[i-1]<0&&d[i]>=0){st=i;break} // trigger on a rising zero crossing, like a real scope
  x.clearRect(0,0,w,h);x.strokeStyle='#2a2a30';x.lineWidth=1;x.beginPath();x.moveTo(0,h/2);x.lineTo(w,h/2);x.stroke();
  x.strokeStyle=scCol;x.lineWidth=2*devicePixelRatio;x.beginPath();
  const n=1024;for(let i=0;i<n;i++){const y=h/2-d[st+i]*h*1.6;i?x.lineTo(i/n*w,y):x.moveTo(0,y)}x.stroke();
  requestAnimationFrame(scope);
 }

 /* Reset (Dary Dec 23): the preset as it was made; recorded knob moves go too. The keyboard's own settings, play-along and sequencer stay */
 const RST=synthReset({name:'Oscillator',get:()=>P,put:s=>{P=JSON.parse(JSON.stringify(s));render();apply();save()},std:()=>{const {mode,on,kbOct,...d}=JSON.parse(JSON.stringify(DEF)),{mode:m2,...x}=PRESETS[P.preset]||{};return {...P,...d,...x,pedit:false,auto:{}}}});
 // UI
 const sl=(k,l,min=0,max=100)=>`<label class="ctl"><span>${l} <b id="sy-${k}-v">${P[k]}</b></span><input type="range" min="${min}" max="${max}" value="${P[k]}" data-sy="${k}"></label>`;
 const sel=(k,l,opts)=>`<label class="ctl"><span>${l}</span><select data-sy="${k}">${opts.map(([v,n])=>`<option value="${v}"${String(P[k])===String(v)?' selected':''}>${n}</option>`).join('')}</select></label>`;
 function render(){
  body.innerHTML=`<div class="bar" style="margin-bottom:10px"><button class="btn" id="syRec" type="button">● Record knob moves</button><button class="btn" id="syClr" type="button">Clear moves</button><span id="syAutoInfo" class="edited"></span></div><div class="sy-top">
   ${sel('mode','Synth plays along',MODES)}
   <label class="ctl"><span>Preset</span><select id="syPreset"><option value="">${P.preset?'Choose…':'Own sound'}</option>${Object.keys(PRESETS).map(k=>`<option value="${k}"${P.preset===k?' selected':''}>${k}${P.preset===k&&P.pedit?' (changed)':''}</option>`).join('')}</select></label>
   ${sl('vol','Volume')}${sl('rev','Reverb')}
   <canvas id="synthScope" class="sy-scope" aria-label="Oscilloscope"></canvas></div>
  <div class="sy-grid">
   <div class="sy-box"><h3>Oscillators</h3>${sel('w1','Osc 1',WAVES)}${sel('w2','Osc 2',WAVES)}${sel('oct2','Osc 2 octave',[[-1,'−1'],[0,'0'],[1,'+1']])}${sl('det','Detune',0,50)}${sl('mix','Osc 2 mix')}${sl('sub','Sub')}</div>
   <div class="sy-box"><h3>Filter</h3>${sel('dyn','Dynamics',[['filter','Filter (classic)'],['lpg','Low pass gate (Voltage Lab 2)'],['pluck','Pluck gate (Voltage Lab 2)'],['vca','VCA only, no filter']])}${sl('cut','Cutoff')}${sl('res','Resonance')}${sl('env','Env amount')}${sl('drive','Drive')}</div>
   <div class="sy-box"><h3>Envelope</h3>${sl('a','Attack')}${sl('d','Decay')}${sl('s','Sustain')}${sl('r','Release')}${sl('glide','Glide')}</div>
   <div class="sy-box"><h3>LFO</h3>${sl('lfo','Rate')}${sl('lfoDepth','Depth')}${sel('lfoTo','Target',[['filter','Filter'],['pitch','Pitch (vibrato)']])}</div>
   <div class="sy-box vl"><h3>Osc 1 · warped wavefolder</h3>${sl('fold1','Fold (up to 6 folds)')}${sl('warp','Warp',-50,50)}<small class="edited">Voltage Lab 2-style: folds the wave back on itself for bright, vocal tones. Try Osc 1 = Sine or Triangle</small></div>
   <div class="sy-box vl"><h3>Osc 2 · symmetry + reflection</h3>${sl('sym2','Pulse symmetry',5,95)}${sl('refl2','Reflection fold')}<small class="edited">Symmetry works when Osc 2 is Square. Reflection folds the lower half of the wave up onto the upper half</small></div>
   <div class="sy-box vl sy-pb"><h3>Patch bay</h3>${(P.pb||DEF.pb).map((m,i)=>`<div class="sy-pbr"><select data-pb="${i}" data-f="s" aria-label="Cable ${i+1} from">${PBS.map(([v,l])=>`<option value="${v}"${+m.s===v?' selected':''}>${l}</option>`).join('')}</select><span>→</span><select data-pb="${i}" data-f="d" aria-label="Cable ${i+1} to">${PBD.map(([v,l])=>`<option value="${v}"${m.d===v?' selected':''}>${l}</option>`).join('')}</select><input type="range" min="-100" max="100" value="${+m.a||0}" data-pb="${i}" data-f="a" aria-label="Cable ${i+1} amount" title="Amount (left = inverted)"></div>`).join('')}</div>
  </div>
  <div class="sy-seq" id="sySeq"></div>
  `;
  RST.at(body.querySelector('.bar'),$('syClr'));
  const keepP=['pdPanel','jdPanel','obPanel','mtPanel','icPanel'].map(id=>$(id)).filter(Boolean); /* the keyboard synth panels are built once; keep them when this re-renders */
  const latOpts=()=>[...($('outBuf')?.options||[])].map(o=>`<option value="${o.value}"${o.value===$('outBuf').value?' selected':''}>${o.textContent}</option>`).join('');
  kbEl.innerHTML=`<div class="sy-kb-wrap"><div class="sy-kbar"><div class="sy-bend" id="syBend" role="slider" aria-label="Pitch wheel" aria-valuemin="-1" aria-valuemax="1" title="Pitch wheel: drag up or down, it springs back. Keys: hold Q (up) or A (down), the longer you hold the further it bends"><i></i><b id="syBendT"></b></div><span class="sy-bendv"><span id="syBendV">0</span><select id="syBendR" aria-label="Pitch wheel range">${[[1,'±1'],[2,'±2'],[5,'±5'],[7,'±7'],[12,'±12']].map(([v,l])=>`<option value="${v}"${(+P.bendR||2)===v?' selected':''}>${l}</option>`).join('')}</select></span><button class="btn sm" id="syDown" aria-label="Octave down">−</button><select id="syOct" aria-label="Keyboard octave" title="Which octave the keyboard plays (lowest key)">${[1,2,3,4,5,6].map(o=>`<option value="${o}"${P.kbOct===o?' selected':''}>Octave C${o}</option>`).join('')}</select><button class="btn sm" id="syUp" aria-label="Octave up">+</button><span class="sy-key"><label for="kbKey">Key</label><select id="kbKey">${NOTE_NAMES.map((x,i)=>`<option value="${i}">${x}</option>`).join('')}</select><button class="btn sm" id="kbMaj" type="button">Major</button><button class="btn sm" id="kbMin" type="button">Minor</button></span><select id="syKbSnd" aria-label="Keyboard plays">${[['lead','Keyboard plays: Lead instrument'],['piano','Keyboard plays: Keys (piano, organ, strings…)'],['guitar','Keyboard plays: Rhythm guitar'],['bass','Keyboard plays: Bass'],['choir','Keyboard plays: Voices'],['osc','Keyboard plays: Oscillator'],['polyd','Keyboard plays: Poly D-style synth'],['juno','Keyboard plays: Juno-D6-style synth'],['obx','Keyboard plays: OB-X8-style synth'],['montage','Keyboard plays: Montage M8x-style workstation'],['braams','Keyboard plays: Braams (Inception-style)'],['cs80','Keyboard plays: CS-80-style brass and pads'],['supersaw','Keyboard plays: Supersaw (JP-8000-style)'],['fmbass','Keyboard plays: FM growl bass'],['synclead','Keyboard plays: Sync lead (Prophet-5-style)'],['mxbass','Keyboard plays: Wavetable bass (modern, big)']].map(([v,l])=>`<option value="${v}"${(P.kbSnd||'lead')===v?' selected':''}>${l}</option>`).join('')}</select><label class="sy-gf" title="When you change genre, the synth you picked (here or in a song part) gets a sound that fits it, e.g. Disco = brass, Rock = lead. Untick to keep your own sound"><input type="checkbox" id="syGenFollow"${P.genFollow===false?'':' checked'}> Synth follows genre</label><button type="button" class="btn sm" id="syStudio" title="Synth studio: start from a preset, a recording or a sound you saved, compare the synths, shape the sound and save it under your own name">Synth studio…</button><button type="button" class="btn sm" id="syMatch" title="Load a recording (WAV, MP3…) of a sound: Sample it makes that exact sound playable on the keyboard (Synth studio)">Sample a sound…</button><input type="file" id="syMatchFile" accept="audio/*,.wav,.mp3,.ogg,.flac,.m4a" hidden><select id="syKbInst" aria-label="Keyboard instrument" title="The instrument the keyboard plays, e.g. an organ. The band keeps its own sound"${ENG()?' hidden':''}>${instOpts()}</select><select id="syKbMulti" aria-label="Several keys at once" title="What happens when you hold several keys. Chord: every key sounds. Glide: one note that slides to the newest key">${[['chord','Several keys: chord'],['glide','Several keys: glide']].map(([v,l])=>`<option value="${v}"${(glMode()?'glide':'chord')===v?' selected':''}>${l}</option>`).join('')}</select><button type="button" class="btn sm${HOLD?' on':''}" id="syHold" aria-pressed="${HOLD}" title="Hold keys: each key you click stays down until you click it again, so you can build a chord with the mouse. Turn off to let go of them all">Hold keys</button><select id="syGlide" aria-label="Glide between notes" title="Glide: drag across the keys and the note slides to the new pitch. With Several keys: glide, it also slides when you hold a key and press another">${[['off','Glide: off'],[60,'Glide: fast'],[150,'Glide: medium'],[350,'Glide: slow'],[800,'Glide: very slow']].map(([v,l])=>`<option value="${v}"${String(P.kglide||'off')===String(v)?' selected':''}>${l}</option>`).join('')}</select><label class="sy-kvol" title="Volume of what you play on the keyboard (the band is not affected)">Volume<input type="range" id="syKbVol" min="0" max="100" value="${P.kbVol??100}" aria-label="Keyboard volume"></label><label class="sy-klat" title="How soon you hear a key you press. A small sound buffer answers sooner, a big one is safer against crackle. The same setting as Sound buffer under Sound and feel">Key response<select id="syKbLat" aria-label="Key response (sound buffer)">${latOpts()}</select><span id="syKbMs"></span></label><select id="syKbChord" aria-label="Chord per key">${[['off','Single notes'],['song','Whole chord (minor in a minor song)'],['diatonic','Chord in key'],['diatonic7','Seventh chord in key'],['maj','Major chord'],['min','Minor chord'],['7','Dominant 7th'],['dim','Diminished chord (dim)'],['dim7','Diminished 7th (dim7)'],['m7b5','Half-diminished (m7♭5)'],['power','Power chord']].map(([v,l])=>`<option value="${v}"${(P.kbChord||'off')===v?' selected':''}>${l}</option>`).join('')}</select><select id="syKbTrip" aria-label="How the chord is played" title="Triplets: three even hits per beat, in the song's tempo">${[['off','Plays: held'],['trip','Plays: triplets while held'],['trip1','Plays: one triplet (3 hits)'],['tripb','Plays: broken chord in triplets']].map(([v,l])=>`<option value="${v}"${(P.kbTrip||'off')===v?' selected':''}>${l}</option>`).join('')}</select><select id="syKbTripR" aria-label="Triplet speed" title="How fast the triplets go, in the song's tempo. Changes right away, also while you hold a key">${[['4','Triplet speed: quarter notes (slow)'],['8','Triplet speed: eighths'],['16','Triplet speed: sixteenths (fast)'],['32','Triplet speed: 32nds (very fast)']].map(([v,l])=>`<option value="${v}"${(P.kbTripR||'8')===v?' selected':''}>${l}</option>`).join('')}</select><select id="syKbLbl" aria-label="Key labels">${[['keys','Labels: computer keys'],['notes','Labels: note names'],['both','Labels: keys + notes'],['off','Labels: off']].map(([v,l])=>`<option value="${v}"${(P.kbLbl||'keys')===v?' selected':''}>${l}</option>`).join('')}</select><span class="edited">Play with the mouse or the keys Z S X D C V G B H N J M · Q / A bend the pitch up / down</span><span id="syKbMsg" class="sy-kmsg" role="status"></span></div>${api.metro?.html()||''}${api.kl?`<div class="sy-kbar sy-kloop" title="Keyboard loop: what you play is recorded in time with the band from the next bar and repeats"><label class="ctl inl"><span>Keyboard loop</span><select id="kbLoopBars" aria-label="Loop length">${[4,8,12,16].map(n=>`<option value="${n}"${(api.kl.info().bars)===n?' selected':''}>${n} bars</option>`).join('')}</select></label><button class="btn" id="kbLoopRec" type="button" title="Starts the band if it is stopped. Recording begins on the next bar and stops by itself after the loop length; then the loop plays">● Record loop</button><button class="btn" id="kbLoopDub" type="button" title="Play more on top of the loop (overdub). Press again to stop adding">+ Play on top</button><button class="btn" id="kbLoopOn" type="button" aria-pressed="false">Loop plays</button><button class="btn" id="kbLoopClr" type="button">Clear loop</button><label class="ctl inl" title="Moves what you play onto the nearest grid line while recording"><span>Snap</span><select id="kbLoopQ">${[[0,'Off (as played)'],[1,'1/16'],[2,'1/8'],[4/3,'1/8 triplet'],[4,'1/4']].map(([v,l])=>`<option value="${v}"${String(api.kl.info().q)===String(v)?' selected':''}>${l}</option>`).join('')}</select></label><span id="kbLoopSt" class="sy-kmsg" role="status"></span></div>`:''}<div id="pdPanel" class="vs-panel" hidden></div><div id="jdPanel" class="vs-panel" hidden></div><div id="obPanel" class="vs-panel" hidden></div><div id="mtPanel" class="vs-panel" hidden></div><div id="icPanel" class="vs-panel" hidden></div><div class="sy-kb" id="syKb"></div></div>`;
  keepP.forEach(n=>{const ph=$(n.id);if(ph&&ph!==n)ph.replaceWith(n)});{const sq=[...document.querySelectorAll('#sySeq')];if(sq.length>1&&sq.some(n=>n.closest('.fxwin')))sq.filter(n=>!n.closest('.fxwin')).forEach(n=>n.remove())} /* the sequencer floats in its own window: keep that one */seqUi();
  kb();
 }
 function instOpts(){const kind=P.kbSnd||'lead',L=api.kbSounds?.(kind);if(!L)return '<option value="">Instrument: Oscillator</option>';const cur=(P.kbInst||{})[kind]||'',e=x=>String(x).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
  return `<option value=""${cur?'':' selected'}>Instrument: same as the band${L.band?' ('+e(toneName('rec:'+kind+':'+L.band,L.band))+')':''}</option>`+L.list.map(n=>`<option value="${e(n)}"${n===cur?' selected':''}>${e(n)}</option>`).join('')}
 const kbInstSync=()=>{window.__kbInst=P.kbInst||{};const el=$('syKbInst');if(!el)return;el.hidden=ENG();el.innerHTML=instOpts();el._cg=null;window.__vsShow?.(P.kbSnd)}; /* re-list for the part the keyboard plays */
 kbInstSync();window.__kbTripR=P.kbTripR||'8';
 const CHN={'0,4,7':'','0,3,7':'m','0,3,6':'dim','0,4,8':'aug','0,4,7,11':'maj7','0,4,7,10':'7','0,3,7,10':'m7','0,3,6,10':'m7♭5','0,3,6,9':'dim7','0,3,7,11':'m(maj7)','0,4,8,10':'7♯5','0,4,8,11':'maj7♯5','0,7,12':'5','0,7':'5'};
 const chordName=m=>{const ns=api.chordNotes?api.chordNotes(m,P.kbChord):[m];if(ns.length<2)return '';const iv=[...new Set(ns.map(x=>x-m))].sort((a,b)=>a-b).join(',');const q=CHN[iv];return q==null?'':NOTE_NAMES[m%12]+q}; /* the chord each key plays, shown on the key */
 function kb(){
  const el=$('syKb');let h='';const showCh=P.kbChord&&P.kbChord!=='off';const ki0=api.keyInfo?.(),inKeyMode=/^diatonic/.test(P.kbChord||''); /* chords in key: keys outside the key are greyed */
  {const ki=api.keyInfo?.();const ks=$('kbKey');if(ki&&ks){ks.value=ki.key;$('kbMaj')?.classList.toggle('on',!ki.minor);$('kbMin')?.classList.toggle('on',ki.minor)}} /* the keyboard shows the song's key, and can change it */
  for(let i=0;i<25;i++){const m=12*(P.kbOct+1)+i,n=i%12,black=[1,3,6,8,10].includes(n);const L=P.kbLbl||'keys',ck=KLBL[i]||'',nn=NOTE_NAMES[n]+(n===0?Math.floor(m/12)-1:''),kk=ck?`<b class="kk">${ck.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';')}</b>`:'',t=L==='off'?'':L==='keys'?kk:L==='notes'?nn:(kk?kk+'<br>':'')+nn;const cn=showCh?chordName(m):'',out=inKeyMode&&ki0&&!(ki0.minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]).includes(((m-ki0.key)%12+12)%12);h+=`<button class="k${black?' b':''}${out?' out':''}" data-m="${m}" aria-label="${NOTE_NAMES[n]}${Math.floor(m/12)-1}${cn?' chord '+cn:''}${ck?' (key '+ck+')':''}">${cn?`<span class="kc">${black?cn.replace(/^([A-G]#?)(.+)$/,'$1<br>$2'):cn}</span>`:''}${t?`<span class="kl">${t}</span>`:''}</button>`}
  el.innerHTML=h;$('syOct').value=String(P.kbOct);LIT.forEach(m=>mark(m,true)); /* keys still held stay lit when the row is redrawn */
 }
 /* Voltage Lab 2-style 16-step touch controller and sequencer (Dary, Dec 20: "uppdatera ocilator till" Voltage Lab 2).
  Touch a plate to play its note (and pick it for editing); Run steps through the plates in the band's tempo, on its beat when it plays.
  Each step: pitch, gate on/off and a second voltage (CV 2) you can patch to the folders, filter or pitch in the Patch bay. */
 const SQD=()=>({len:16,rate:'16',dir:'fwd',gate:60,root:48,kt:0,st:Array.from({length:16},(_,i)=>({n:[0,12,7,3,0,10,7,15,0,12,5,3,0,7,10,12][i],g:1,cv:Math.round(i*100/15)}))});
 if(!P.seq||!Array.isArray(P.seq.st)||P.seq.st.length!==16)P.seq=SQD();
 const SQ={rec:-1,msg:'',bar:1,at:null,run:false,i:-1,dir:1,next:0,timer:0,touch:new Map()};
 const SQB={'4':1,'8':.5,'8t':1/3,'16':.25,'16t':1/6},NN=n=>NOTE_NAMES[((n%12)+12)%12]+(Math.floor(n/12)-1);
 const sqLen=()=>60/(api.bpm?.()||120)*(SQB[P.seq.rate]||.25);
 const sqStart=()=>{const ac=api.ctx(),g=api.grid?.(),u=(SQB[P.seq.rate]||.25)*4;if(g&&g.playing&&g.sd>0){const a=g.pos-(g.t-ac.currentTime)/g.sd,k=Math.ceil((a-.15)/u)*u;SQ.at=k;return Math.max(ac.currentTime+.01,g.t-(g.pos-k)*g.sd)}SQ.at=null;return ac.currentTime+.03};
 const sqLight=i=>{document.querySelectorAll('#sySeq .sq-pad').forEach((b,k)=>b.classList.toggle('now',k===i))};
 const sqAdv=()=>{const L=Math.max(1,Math.min(16,+P.seq.len||16)),d=P.seq.dir;
  if(d==='rnd')SQ.i=Math.floor(Math.random()*L);else if(d==='back')SQ.i=SQ.i<=0?L-1:SQ.i-1;
  else if(d==='pend'){if(L<2)SQ.i=0;else{let n=SQ.i+SQ.dir;if(n>=L||n<0){SQ.dir=-SQ.dir;n=SQ.i+SQ.dir}SQ.i=Math.max(0,Math.min(L-1,n))}}else SQ.i=(SQ.i+1)%L;return SQ.i};
 /* the sequencer plays what the keyboard plays (Dary, Dec 21: "sequensern använder inte samma ljud som polysynthen"), or always the Oscillator if you pick that.
    Read for every note, so changing the keyboard's sound is heard at once. raw = exactly this note: no chord, triplet or loop recording */
 const sqKb=()=>P.seq.snd!=='osc'&&P.kbSnd!=='osc'&&!!api.keyPlay;
 const sqVoice=(m,t,v,dur)=>{if(!sqKb())return voiceOn(m,t,v,dur);const h=api.keyPlay(m,t,v*(P.kbVol??100)/100,{snd:P.kbSnd||'lead',raw:true,notes:[m],noRec:1});if(dur)h?.off?.(t+dur);return h};
 const sqTick=()=>{const ac=api.ctx();if(!SQ.run||!ac){clearInterval(SQ.timer);SQ.timer=0;return}const l=sqLen();
  while(SQ.next<ac.currentTime+.12){const i=sqAdv(),st=P.seq.st[i],t=SQ.next;SYN.cv(t,(+st.cv||0)/100);
   if(st.g)sqVoice(P.seq.root+(+st.n||0),t,i%4===0?.9:.78,l*((st.d||1)-1+P.seq.gate/100)); /* st.d = a note held over several steps (copied from the keyboard loop) */
   const w=(t-ac.currentTime)*1000;setTimeout(()=>{if(SQ.run)sqLight(i)},Math.max(0,w));SQ.next+=l}};
 const sqRun=on=>{SQ.run=on;const b=$('sqRun');if(b){b.classList.toggle('on',on);b.textContent=on?'■ Stop sequencer':'▶ Run sequencer';b.setAttribute('aria-pressed',String(on))}
  if(on){ensure();api.ctx()?.resume?.();SQ.i=P.seq.dir==='back'?0:-1;SQ.dir=1;SQ.next=sqStart();
   if(SQ.at!=null&&P.seq.o!=null&&P.seq.dir==='fwd'){const L=Math.max(1,Math.min(16,+P.seq.len||16)),u=(SQB[P.seq.rate]||.25)*4;SQ.i=((Math.round((SQ.at-P.seq.o)/u)%L)+L)%L-1} /* a copied keyboard loop starts at the step where the song is, so it stays in place against the band */
   clearInterval(SQ.timer);SQ.timer=setInterval(sqTick,20);sqTick()}else{clearInterval(SQ.timer);SQ.timer=0;sqLight(-1)}};
 function seqUi(){const el=$('sySeq');if(!el)return;const q=P.seq,o=(list,v)=>list.map(([a,b])=>`<option value="${a}"${String(a)===String(v)?' selected':''}>${b}</option>`).join('');
  el.innerHTML=`<h3>16-step touch controller · sequencer</h3><button class="btn sm" id="sqTracks" type="button" title="Four sequencer tracks with a synth each, chords and knob locks: opens the Synth tracks panel">More tracks: Synth tracks</button><div class="bar sq-bar"><button class="btn" id="sqRun" type="button" aria-pressed="false">▶ Run sequencer</button>
   <label class="ctl inl"><span>Steps</span><select id="sqLen">${o(Array.from({length:16},(_,i)=>[i+1,i+1]),q.len)}</select></label>
   <label class="ctl inl"><span>Rate</span><select id="sqRate">${o([['4','1/4'],['8','1/8'],['8t','1/8 triplet'],['16','1/16'],['16t','1/16 triplet']],q.rate)}</select></label>
   <label class="ctl inl"><span>Direction</span><select id="sqDir">${o([['fwd','Forward'],['back','Backward'],['pend','Pendulum'],['rnd','Random']],q.dir)}</select></label>
   <label class="ctl inl"><span>Root</span><select id="sqRoot">${o(Array.from({length:37},(_,i)=>[24+i,NN(24+i)]),q.root)}</select></label>
   <label class="ctl inl" title="How long each note sounds"><span>Gate <b id="sqGateV">${q.gate}%</b></span><input type="range" id="sqGate" min="5" max="100" value="${q.gate}"></label>
   <label class="chk" title="While the sequencer runs with the same sound as the keyboard, a key moves the whole sequence to that note"><input type="checkbox" id="sqKt"${q.kt?' checked':''}> Keys transpose</label>
   <button class="btn" id="sqRnd" type="button">Randomize</button><button class="btn" id="sqClr" type="button">Clear</button></div>
   <div class="bar sq-bar"><button class="btn" id="sqRec" type="button" aria-pressed="false" title="Play one key at a time on the Keyboard, the computer keys or a MIDI keyboard: each key fills the next step. Touch a plate to jump to that step">● Record steps</button><button class="btn" id="sqRest" type="button" title="Leave this step silent and go to the next one" disabled>Rest (skip step)</button>
   ${api.kl?.data?`<button class="btn" id="sqKl" type="button" title="Puts the loop you recorded under Keyboard loop into the steps, on the nearest step at the chosen Rate. Replaces the notes that are there">Copy keyboard loop</button><label class="ctl inl" title="Which bar of the keyboard loop step 1 is taken from"><span>From loop bar</span><select id="sqKlBar">${o(Array.from({length:16},(_,i)=>[i+1,i+1]),SQ.bar||1)}</select></label>`:''}
   <label class="ctl inl" title="Same as keyboard: the sound chosen under Keyboard plays. CV 2 and the Patch bay only affect the Oscillator"><span>Sound</span><select id="sqSnd">${o([['kb','Same as keyboard'],['osc','Oscillator']],q.snd==='osc'?'osc':'kb')}</select></label>
   <span id="sqMsg" class="sy-kmsg" role="status"></span></div>
  <div class="sq-grid">${q.st.map((st,i)=>`<div class="sq-col${i>=q.len?' off':''}"><button type="button" class="sq-pad" data-sqp="${i}" aria-label="Touch plate ${i+1}: ${NN(q.root+st.n)}">${i+1}</button>
   <span class="sq-vw"><input type="range" class="sq-v" data-sq="n" data-i="${i}" min="-12" max="24" value="${st.n}" aria-label="Step ${i+1} pitch" title="Pitch"></span><b class="sq-nn">${NN(q.root+st.n)}</b>
   <button type="button" class="sq-g${st.g?' on':''}" data-sqg="${i}" aria-pressed="${!!st.g}" title="Gate: this step plays">${st.g?'●':'○'}</button>
   <input type="range" class="sq-cv" data-sq="cv" data-i="${i}" min="0" max="100" value="${st.cv}" aria-label="Step ${i+1} CV 2" title="CV 2 (patch it in the Patch bay)"></div>`).join('')}</div><p class="edited">Touch a plate to play it. Upper slider = pitch, dot = gate, lower slider = CV 2 (patch it in the Patch bay). ×2 after a note = held for two steps.</p>`;
  sqSync();if(SQ.run)sqRun(true)}
 const sqNames=()=>document.querySelectorAll('#sySeq .sq-col').forEach((c,i)=>{const st=P.seq.st[i],nn=c.querySelector('.sq-nn');if(nn){nn.textContent=NN(P.seq.root+st.n)+(st.d>1?' ×'+st.d:'');nn.title=st.d>1?`Held for ${st.d} steps`:''}c.classList.toggle('off',i>=P.seq.len)});
 /* Keyboard -> sequencer (Dary, Dec 21: "hur får jag in loopar från klaviatur in i sekvensern"): Record steps, and Copy keyboard loop */
 const sqMsg=t=>{SQ.msg=t;const el=$('sqMsg');if(el)el.textContent=t};
 const sqSync=()=>{document.querySelectorAll('#sySeq .sq-col').forEach((c,i)=>{const st=P.seq.st[i],v=c.querySelector('.sq-v'),g=c.querySelector('.sq-g');if(v)v.value=st.n;if(g){g.classList.toggle('on',!!st.g);g.textContent=st.g?'●':'○';g.setAttribute('aria-pressed',String(!!st.g))}c.querySelector('.sq-pad')?.classList.toggle('rec',i===SQ.rec)});
  const r=$('sqRoot');if(r)r.value=String(P.seq.root);sqNames();
  const on=SQ.rec>=0,b=$('sqRec');if(b){b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));b.textContent=on?'■ Stop recording steps':'● Record steps'}const rs=$('sqRest');if(rs)rs.disabled=!on;const m=$('sqMsg');if(m)m.textContent=SQ.msg||''};
 /* write notes (MIDI numbers, null = silent) into steps. The pitch sliders reach root -12..+24: when a note falls outside, the root moves by octaves
    and the other steps keep their pitch; only if that cannot fit either is the note moved by octaves */
 const sqPut=(set,all)=>{const q=P.seq,abs=q.st.map(st=>q.root+st.n);set.forEach((m,i)=>{if(m!=null)abs[i]=m});
  const oct=(m,r)=>m-r>24?Math.ceil((m-r-24)/12):m-r<-12?Math.ceil((r-12-m)/12):0,cost=r=>abs.reduce((c,m,i)=>c+oct(m,r)*(set.get(i)!=null?1:all||!q.st[i].g?0:100),0);
  let root=q.root,best=cost(root);for(let k=1;k<=5&&best;k++)for(const r of [q.root+12*k,q.root-12*k])if(r>=24&&r<=60&&cost(r)<best){root=r;best=cost(r)}
  let moved=0;q.root=root;q.st.forEach((st,i)=>{let n=abs[i]-root;while(n>24){n-=12;if(set.get(i)!=null)moved++}while(n<-12){n+=12;if(set.get(i)!=null)moved++}st.n=n});return moved};
 const sqRecTo=i=>{SQ.rec=i;sqMsg(i<0?'':`Step ${i+1} of ${P.seq.len}: play a key`);sqSync()};
 const sqNext=()=>{const L=Math.max(1,Math.min(16,+P.seq.len||16));if(SQ.rec+1<L){sqRecTo(SQ.rec+1);return}SQ.rec=-1;sqMsg(`All ${L} steps are filled. Press Run sequencer`);sqSync()};
 const sqStep=m=>{if(!(SQ.rec>=0))return;const st=P.seq.st[SQ.rec];let mv=0;delete P.seq.o;delete st.d;if(m==null)st.g=0;else{st.g=1;mv=sqPut(new Map([[SQ.rec,m]]))}save();sqNext();if(mv)sqMsg(SQ.msg+' (the last note was moved an octave to fit)')};
 /* saved with the song (src/rig.js): this step sequencer, and the panel settings of the synths the song uses (the keyboard's own, and those picked for song parts) */
 PARTS.reg('synths',full=>{const o={seq:P.seq,fit:{}},u=window.__songUses?.();HOOK.fit?.forEach((f,k)=>{if(full||P.kbSnd===k||u?.has?.(k))o.fit[k]=f.get()});return o},s=>{if(!s)return;
  if(s.seq&&Array.isArray(s.seq.st)&&s.seq.st.length===16){P.seq=s.seq;save();if(SQ.run)sqRun(false);seqUi();sqSync()}
  for(const [k,v] of Object.entries(s.fit||{}))HOOK.fit?.get(k)?.put(v)});
 window.__sqRec=m=>sqStep(m); /* every key press (screen, computer keys, MIDI) comes here; it only does something while Record steps is on */
 const sqCopy=()=>{const k=api.kl.data(),q=P.seq,L=Math.max(1,Math.min(16,+q.len||16)),u=(SQB[q.rate]||.25)*4,bars=Math.max(1,Math.round(k.L/k.bl));
  if(!k.ev.length){sqMsg('The keyboard loop is empty. Press Record loop at the Keyboard first');return}
  const bar=Math.max(1,+$('sqKlBar')?.value||1);if(bar>bars){sqMsg(`The keyboard loop has only ${bars} bars`);return}
  const from=(bar-1)*k.bl,at=new Map();let lost=0;
  k.ev.forEach(e=>{let p=(((e.p-from)%k.L)+k.L)%k.L;if(p>=k.L-u/2)p-=k.L; /* a hair early still belongs to step 1 */const i=Math.max(0,Math.round(p/u+1e-6));if(i>=L)return;const c=at.get(i);if(c)lost++;if(!c||e.m>c.m)at.set(i,e)});
  if(!at.size){const b=[...new Set(k.ev.map(e=>Math.floor(e.p/k.bl)+1))].sort((a,b)=>a-b);sqMsg(`No notes there. The loop has notes in bar ${b.join(', ')}`);return}
  const moved=sqPut(new Map([...at].map(([i,e])=>[i,e.m])),true),idx=[...at.keys()].sort((a,b)=>a-b);
  q.st.forEach((st,i)=>{delete st.d;if(i<L)st.g=at.has(i)?1:0});idx.forEach((i,j)=>{const d=Math.min(Math.round((at.get(i).d||1)/u),(idx[j+1]??L)-i);if(d>1)q.st[i].d=d});
  q.o=(k.ph||0)+from;SQ.bar=bar;SQ.rec=-1;save();
  const span=L*u,b2=bar+Math.ceil(span/k.bl-1e-6)-1,what=span>=k.L-1e-6?'the whole loop':b2>bar?`bars ${bar}-${Math.min(b2,bars)}`:'bar '+bar;
  sqMsg(`Copied ${idx.length} notes from ${what}${bars>1&&span<k.L-1e-6?` of ${bars}`:''}`+(lost?`. ${lost} left out: one note per step, the highest is kept`:'')+(moved?'. Some notes moved an octave to fit':'')+(k.on?'. The keyboard loop still plays too: press Loop plays to silence it':'')+'. Press Run sequencer');
  sqSync();if(SQ.run)sqRun(true)};
 /* the sequencer can stand in a window of its own (Workflow, Float the sequencer): then its clicks never pass the panel */
 const onSq=(k,f)=>{body.addEventListener(k,f);document.addEventListener(k,e=>{if(!body.contains(e.target)&&e.target.closest?.('#sySeq'))f(e)})};
 onSq('input',e=>{const t=e.target;
  if(t.dataset.pb!=null){const m=(P.pb=P.pb||JSON.parse(JSON.stringify(DEF.pb)))[+t.dataset.pb];const f=t.dataset.f;m[f]=f==='d'?t.value:+t.value;apply();save();return}
  if(t.dataset.sq){const st=P.seq.st[+t.dataset.i];st[t.dataset.sq]=+t.value;save();sqNames();if(t.dataset.sq==='n'&&!SQ.run){ensure();sqVoice(P.seq.root+st.n,api.ctx().currentTime+.01,.8,.18)}return}
  if(t.id==='sqGate'){P.seq.gate=+t.value;$('sqGateV').textContent=t.value+'%';save()}});
 onSq('change',e=>{const t=e.target,id=t.id;if(id==='sqLen'){P.seq.len=+t.value;if(SQ.rec>=P.seq.len)sqRecTo(P.seq.len-1);else if(SQ.rec>=0)sqRecTo(SQ.rec);sqNames()}else if(id==='sqRate')P.seq.rate=t.value;else if(id==='sqSnd')P.seq.snd=t.value;else if(id==='sqDir')P.seq.dir=t.value;else if(id==='sqRoot'){P.seq.root=+t.value;sqNames()}else if(id==='sqKt')P.seq.kt=t.checked?1:0;else return;save()});
 onSq('click',e=>{const t=e.target,id=t.id;
  if(id==='sqRun'){sqRun(!SQ.run);return}
  if(id==='sqRec'){ensure();api.ctx()?.resume?.();sqRecTo(SQ.rec>=0?-1:0);return}
  if(id==='sqRest'){sqStep(null);return}
  if(id==='sqKl'){sqCopy();return}
  if(id==='sqRnd'){const sc=[0,3,5,7,10,12,15,17,19,22,24];P.seq.st.forEach(st=>{st.n=sc[Math.floor(Math.random()*sc.length)]-(Math.random()<.2?12:0);st.g=Math.random()<.8?1:0;st.cv=Math.round(Math.random()*100);delete st.d});delete P.seq.o;save();seqUi();return}
  if(id==='sqClr'){P.seq.st.forEach(st=>{st.n=0;st.g=1;st.cv=0;delete st.d});delete P.seq.o;save();seqUi();return}
  const g=t.closest?.('[data-sqg]');if(g){const st=P.seq.st[+g.dataset.sqg];st.g=st.g?0:1;if(st.d){delete st.d;sqNames()}g.classList.toggle('on',!!st.g);g.textContent=st.g?'●':'○';g.setAttribute('aria-pressed',String(!!st.g));save()}});
 onSq('pointerdown',e=>{const p=e.target.closest?.('[data-sqp]');if(!p)return;e.preventDefault();ensure();api.ctx()?.resume?.();p.setPointerCapture?.(e.pointerId);const i=+p.dataset.sqp,st=P.seq.st[i];
  SQ.touch.get(e.pointerId)?.off(api.ctx().currentTime);SQ.touch.set(e.pointerId,sqVoice(P.seq.root+st.n,api.ctx().currentTime+.005,.85)||{off(){}});SYN.cv(api.ctx().currentTime,(+st.cv||0)/100);p.classList.add('touch');if(SQ.rec>=0&&i<P.seq.len)sqRecTo(i)}); /* while recording steps, a plate picks which step the next key fills */
 const sqUp=e=>{const h=SQ.touch.get(e.pointerId);if(!h)return;SQ.touch.delete(e.pointerId);h.off(api.ctx().currentTime+.005);document.querySelectorAll('#sySeq .sq-pad.touch').forEach(b=>b.classList.remove('touch'))};
 onSq('pointerup',sqUp);onSq('pointercancel',sqUp);
 window.__sqKeys=m=>{if(!SQ.run||!P.seq.kt||SQ.rec>=0)return false;P.seq.root=m;const r=$('sqRoot');if(r)r.value=String(Math.max(24,Math.min(60,m)));sqNames();save();return true}; /* keyboard transposes the running sequence */

 window.__sqAt=()=>{const g=api.grid?.();if(!SQ.run||!g?.playing)return null;const L=+P.seq.len||16,u=(SQB[P.seq.rate]||.25)*4,pos=g.pos-(g.t-SQ.next)/g.sd-(P.seq.o||0),x=(((pos/u-(SQ.i+1))%L)+L)%L;return {next:SQ.i+1,off:Math.round(x*100)/100%L}}; /* for tools/seq-keys-check.cjs: how far the steps are from the band */
 render();

 on('input',e=>{const k=e.target.dataset.sy;if(!k)return;if(P.preset&&!P.pedit&&!['mode','vol','rev'].includes(k)){P.pedit=true;const o=$('syPreset')?.selectedOptions?.[0];if(o&&o.value===P.preset)o.textContent=P.preset+' (changed)'} /* the preset list keeps showing your choice, marked when you turn a knob */const v=e.target.type==='range'?+e.target.value:(isNaN(+e.target.value)||e.target.value===''?e.target.value:+e.target.value);
  P[k]=v;const lab=$(`sy-${k}-v`);if(lab)lab.textContent=v;apply();save();if(AREC.on&&e.target.type==='range'){AREC.touched.add(k);(P.auto=P.auto||{})[k]=P.auto[k]||Array(64).fill(null);P.auto[k][AREC.pos]=v}});
 on('click',e=>{if(e.target.id==='syRec'){AREC.on=!AREC.on;AREC.touched.clear();e.target.classList.toggle('on',AREC.on);e.target.textContent=AREC.on?'● Recording moves':'● Record knob moves';if(AREC.on)api.startPlay?.()}
  if(e.target.id==='syClr'){P.auto={};save();$('syAutoInfo').textContent=''}});
 on('input',e=>{if(e.target.id==='syKbVol'){P.kbVol=+e.target.value;save()}});
 on('change',e=>{if(e.target.id==='syOct'){P.kbOct=+e.target.value;kb();save();return}if(e.target.id==='syKbMulti'){P.kbMulti=e.target.value;save();if(glMode())setHold(false);return}if(e.target.id==='syGlide'){P.kglide=e.target.value;save();return}if(e.target.id==='kbKey'){api.setKey?.(+e.target.value);kb();return}if(e.target.id==='syBendR'){P.bendR=+e.target.value;save();bendTo(0);return}if(e.target.id==='syKbSnd'){P.kbSnd=e.target.value;save();kbInstSync();api.prepKb?.(P.kbSnd,(P.kbInst||{})[P.kbSnd]);return}if(e.target.id==='syKbInst'){const kind=P.kbSnd||'lead';P.kbInst={...(P.kbInst||{}),[kind]:e.target.value};if(!e.target.value)delete P.kbInst[kind];window.__kbInst=P.kbInst;save();if(e.target.value){ensure();api.prepKb?.(kind,e.target.value)}return}if(e.target.id==='syGenFollow'){P.genFollow=e.target.checked;save();return}if(e.target.id==='syKbTrip'){P.kbTrip=e.target.value;save();return}if(e.target.id==='syKbTripR'){P.kbTripR=e.target.value;window.__kbTripR=P.kbTripR;save();return}if(e.target.id==='syKbChord'){P.kbChord=e.target.value;save();kb();return}if(e.target.id==='syKbLbl'){P.kbLbl=e.target.value;save();kb();return}if(e.target.id==='syPreset'&&PRESETS[e.target.value]){{const {mode,...snd}=PRESETS[e.target.value];P={...P,dyn:'filter',...snd,preset:e.target.value,pedit:false}}render();apply();save();ensure();const ac=api.ctx();voiceOn(48+12,ac.currentTime+.02,.8,.5)}});
 on('click',e=>{if(e.target.id==='kbMaj'||e.target.id==='kbMin'){api.setMinor?.(e.target.id==='kbMin');kb();return}if(e.target.id==='syDown'&&P.kbOct>1){P.kbOct--;kb();save()}if(e.target.id==='syUp'&&P.kbOct<6){P.kbOct++;kb();save()}});
 /* pitch wheel: bends every note the keyboard is holding or letting ring, whatever instrument plays it; springs back to the middle */
 const BEND={v:0,nodes:new Set()};
 const capture=(f,sink)=>{const ac=api.ctx();if(!ac)return f();const got=[],cb=ac.createBufferSource,co=ac.createOscillator;
  ac.createBufferSource=function(){const n=cb.call(this);got.push(n);return n};ac.createOscillator=function(){const n=co.call(this);got.push(n);return n};
  let r;try{r=f()}finally{delete ac.createBufferSource;delete ac.createOscillator}
  got.forEach(n=>{if(!n.detune)return;n._b0=n.detune.value;if(BEND.v)n.detune.value=n._b0+BEND.v*100;BEND.nodes.add(n);sink?.push(n);n.addEventListener('ended',()=>BEND.nodes.delete(n))});return r};
 const bendTo=st=>{const R=+P.bendR||2;st=Math.max(-R,Math.min(R,st));BEND.v=st;const ac=api.ctx();if(ac)BEND.nodes.forEach(n=>{try{n.detune.cancelScheduledValues(ac.currentTime);n.detune.setTargetAtTime(n._b0+st*100+(n._sh||0),ac.currentTime,.012)}catch(e){}});
  window.__vsBend?.(st);const th=$('syBendT');if(th)th.style.top=(50-st/R*42)+'%';const l=$('syBendV');if(l)l.textContent=st?(st>0?'+':'')+(Math.round(st*10)/10):'0'};
 /* spring back slowly (about 0.9 s, gliding smoothly), and keep every bent note sounding until the wheel is home again */
 let spr=0;const PEND=[];const flush=()=>{const ac=api.ctx();PEND.splice(0).forEach(v=>v.off((ac?ac.currentTime:0)+.005))};
 const springBack=()=>{const from=BEND.v,t0=performance.now(),id=++spr;if(!from){flush();return}const go=()=>{if(id!==spr)return;const k=Math.min(1,(performance.now()-t0)/900),e=(1-Math.cos(Math.PI*k))/2;bendTo(from*(1-e));if(k<1)requestAnimationFrame(go);else flush()};requestAnimationFrame(go)};
 window.__kbBend=x=>{spr++;bendTo(x*(+P.bendR||2));if(!x)flush()};window.__kbCap=capture; /* MIDI pitch wheel (-1..1) and MIDI notes */
 // by default the keys play the band's recorded Lead instrument
 /* glide: with Glide on, a key pressed while another is held slides the sounding note to the new pitch (legato, one voice); let go and it slides back to the key still held. Dragging over the on-screen keys glides too */
 let GV=null;const glOn=()=>P.kglide&&P.kglide!=='off'&&!ENG(); /* the keyboard synths glide by themselves (their Glide knob) */
 const mark=(m,on)=>{LIT[on?'add':'delete'](m);document.querySelector(`#syKb [data-m="${m}"]`)?.classList.toggle('on',on)};
 const glideTo=m=>{if(!GV)return;const ac=api.ctx(),t=ac.currentTime,sh=(m-GV.m0)*100,tau=Math.max(.004,(+P.kglide||100)/1000/3);GV.cur=m;GV.nodes.forEach(n=>{n._sh=sh;try{n.detune.cancelScheduledValues(t);n.detune.setTargetAtTime(n._b0+BEND.v*100+sh,t,tau)}catch(e){}})};
 const start1=(m,sink)=>{const ac=api.ctx(),kv=(P.kbVol??100)/100;if(P.kbSnd!=='osc'&&sqKb()&&window.__sqKeys?.(m))return {off(){},sq:1};return capture(()=>P.kbSnd!=='osc'&&api.keyPlay?(api.keyPlay(m,ac.currentTime+.005,.85*kv,{snd:P.kbSnd||'lead',chord:P.kbChord,trip:P.kbTrip,tripR:P.kbTripR||'8',poly:!glMode()})||{off(){}}):(()=>{if(window.__sqKeys?.(m))return {off(){}};const ns=api.chordNotes?api.chordNotes(m,P.kbChord):[m],vs=ns.map(n=>voiceOn(n,ac.currentTime+.005,.85*kv/Math.sqrt(ns.length)));return {off(t2){vs.forEach(x=>x?.off(t2))}}})(),sink)};
 /* Key response = the Sound buffer setting (#outBuf, src/output.js), shown where you play. The browser only sets the buffer when the page starts */
 on('change',e=>{if(e.target.id!=='syKbLat')return;const b=$('outBuf');if(!b)return;b.value=e.target.value;b.dispatchEvent(new Event('change',{bubbles:true}))});
 document.addEventListener('p16buf',()=>{const el=$('syKbLat');if(el)el.value=$('outBuf').value;const m=$('syKbMsg');if(!m)return;kmsg('The new key response starts when the app restarts. ',15000);const b=document.createElement('button');b.type='button';b.className='btn sm';b.textContent='Restart now';b.onclick=()=>location.reload();m.append(b)});
 const latShow=()=>{const el=$('syKbMs'),d=window.__keyDelay?.();if(!el||!d||document.hidden)return;const far=d.out-d.buf>.12,t='about '+Math.round((d.buf/2+d.out+d.chain)*100)*10+' ms'+(far?', most of it from your headphones or speaker (Bluetooth?)':'');if(el.textContent!==t)el.textContent=t};setInterval(latShow,2000);
 const kmsg=(t,ms=3000)=>{const el=$('syKbMsg');if(!el)return;el.textContent=t;clearTimeout(el._t);if(t)el._t=setTimeout(()=>el.textContent='',ms)};
 /* Match a sound (Dary Dec 20): a recording -> the picked synth imitates it. The Oscillator maps it onto its own knobs */
 HOOK.match?.set('osc',D=>{const w={saw:'sawtooth',square:'square',tri:'triangle',sine:'sine'}[D.wave],kn=t=>Math.round(100*Math.sqrt(Math.max(0,Math.min(4,t)-.002)/4)),env=Math.round(Math.min(100,D.fenv*60));
  const base=D.cutHz*(D.wave==='sine'?.5:1)/2**(env/100*6*D.sus);
  P={...P,w1:w,w2:w,det:D.wave==='saw'||D.wave==='square'?7:0,mix:D.wave==='saw'||D.wave==='square'?40:0,sub:D.f0>150?15:0,cut:Math.round(Math.max(0,Math.min(100,Math.log2(Math.max(40,base)/40)/9.2*100))),res:Math.round(D.res*80),env,
   a:kn(D.att/1.44),d:kn(D.dec*3),s:Math.round(D.sus*100),r:kn(D.rel/.77),lfoTo:D.vib?'pitch':P.lfoTo,lfoDepth:D.vib?Math.round(Math.min(100,(D.vib*40+6)/100/.006)):P.lfoDepth,lfo:D.vib?62:P.lfo,fold1:0,warp:0,refl2:0,preset:'',pedit:false};render();apply();save()});
 on('click',e=>{if(e.target.id==='syStudio'){window.__synStudio?.open();return}if(e.target.id==='syMatch'){if(window.__synStudio)window.__synStudio.open('rec');else $('syMatchFile')?.click()}}); /* Synth studio (Dary Dec 20): matching now happens there; the old list is the fallback if it could not load */
 /* every synth listens to the recording (Dary Dec 20: "kan alla syntharna lyssna på wav filen samtidigt"): one after the other in a background worker
    (src/synthfit.js renders candidates offline and compares them), so playback is never loaded. Listen tries a result, Use keeps it */
 const MK={polyd:'Poly D-style',obx:'OB-X8-style',juno:'Juno-D6-style',montage:'Montage M8x-style',osc:'Oscillator'},close=d=>d<2?'very close':d<4?'close':d<6?'somewhat like it':'a different kind of sound';
 let MB=null;window.__vsLoadFit=()=>import('./synthfit.js'); /* song.js: Make my own synth version */
 function matchAll(f,buf,D){const ac=api.ctx(),box=document.createElement('div');box.className='sy-mb';box.setAttribute('role','dialog');box.setAttribute('aria-label','Match a sound: results');
  const kinds=['polyd','obx','juno','montage'].filter(k=>HOOK.fit.get(k)),orig={},res={},ver=++matchAll.v;let tried=null;kinds.forEach(k=>orig[k]=HOOK.fit.get(k).get());const oscOrig=JSON.parse(JSON.stringify(P));
  const esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
  box.innerHTML=`<div class="sy-mbh"><b>Which synth sounds most like ${esc(f.name)}?</b><span>${esc(D.wave)} wave, about ${Math.round(D.f0)} Hz, filter ${Math.round(D.cutHz)} Hz, attack ${Math.round(D.att*1000)} ms, sustain ${Math.round(D.sus*100)} %${D.vib?', vibrato':''}</span>
   <button type="button" class="btn sm" data-mb="orig">▶ Original</button><button type="button" class="btn sm" data-mb="close">Close</button></div>
   ${[...kinds,'osc'].map(k=>`<div class="sy-mbr" data-k="${k}"><span class="sy-mbn">${MK[k]}</span><span class="sy-mbs">${k==='osc'?'estimate from the analysis (no score)':'waiting…'}</span><button type="button" class="btn sm" data-mb="listen" disabled>▶ Listen</button><button type="button" class="btn sm" data-mb="use" disabled>Use</button></div>`).join('')}
   <div class="sy-mbf">Listen changes that synth only while you compare; Close puts every synth back as it was. Use keeps the sound and the keyboard plays that synth.</div>`;
  MB?.close?.(true);const host=$('syKbMsg')?.parentElement||kbEl;host.after?host.after(box):kbEl.appendChild(box);
  const row=k=>box.querySelector(`.sy-mbr[data-k="${k}"]`),st=(k,t)=>{const r=row(k);if(r)r.querySelector('.sy-mbs').textContent=t},en=k=>row(k)?.querySelectorAll('button').forEach(b=>b.disabled=false);
  const back=()=>{if(!tried)return;if(tried==='osc'){P=JSON.parse(JSON.stringify(oscOrig));render();apply();save()}else HOOK.fit.get(tried).put(orig[tried]);tried=null};
  const put=k=>{if(k==='osc'){HOOK.match.get('osc')(D);return}const F=HOOK.fit.get(k);F.apply(res[k]||F.guess(D))};
  /* Listen plays the matched pitch, but a pitch read from a full mix is often a hi-hat or cymbal partial (above C6, noisy):
     played up there an FM or bright patch screams and crackles, so fold it into the playable middle of the keyboard */
  const lnote=D=>{let n=Math.round(+D.note||60);if(!isFinite(n))n=60;const hi=(+D.noise||0)>.8?72:84;while(n>hi)n-=12;while(n<28)n+=12;return n};
  let src=null;const stopSrc=()=>{try{src?.stop()}catch(e){}src=null};
  MB={close(keep){stopSrc();if(!keep)back();box.remove();if(MB&&MB.box===box)MB=null},box};
  box.addEventListener('click',e=>{const b=e.target.closest('[data-mb]');if(!b)return;const a=b.dataset.mb,k=b.closest('.sy-mbr')?.dataset.k;
   if(a==='close'){MB?.close();return}
   if(a==='orig'){stopSrc();src=ac.createBufferSource();src.buffer=buf;const g=ac.createGain();g.gain.value=.8;src.connect(g);g.connect(api.out?.()||ac.destination);src.start(ac.currentTime+.02,0,Math.min(4,buf.duration));return}
   if(a==='listen'){stopSrc();if(tried!==k){back();put(k);tried=k}const t=ac.currentTime+.08,nl=lnote(D);
    if(k==='osc'){const h=voiceOn(nl,t,.8,1.2);return}const h=HOOK.fit.get(k).play([nl],t,.8);setTimeout(()=>h?.off?.(ac.currentTime),1300);return}
   if(a==='use'){if(tried!==k){back();put(k)}tried=null;kinds.forEach(x=>{if(x!==k)HOOK.fit.get(x).put(orig[x])});{const el=$('syKbSnd');if(el){el.value=k;el.dispatchEvent(new Event('change',{bubbles:true}))}}MB.close(true);kmsg(`${MK[k]} now sounds like ${f.name}. Fine-tune with its knobs.`,8000)}});
  en('osc');
  (async()=>{let fit;try{({fitPatch:fit}=await import('./synthfit.js'))}catch(e){kinds.forEach(k=>{st(k,'analysis guess (the fine search could not load)');en(k)});return}
   for(const k of kinds){if(ver!==matchAll.v||!box.isConnected)return;const F=HOOK.fit.get(k);st(k,'listening… 0 %');
    try{const r=await fit(k,buf,D,{start:{...orig[k],...F.guess(D)},budget:360,onProgress:(fr,d)=>st(k,`listening… ${Math.round(fr*100)} %`)});res[k]=r;st(k,`${r.dist.toFixed(1)} dB apart: ${close(r.dist)}`);row(k).dataset.d=r.dist}
    catch(err){st(k,'analysis guess only ('+(err.message||err)+')')}en(k)}
   const ds=kinds.filter(k=>res[k]).sort((a,b)=>res[a].dist-res[b].dist);if(ds[0]){row(ds[0]).classList.add('best');st(ds[0],'★ '+row(ds[0]).querySelector('.sy-mbs').textContent)}
   window.__vsMatchAll={D,res:Object.fromEntries(Object.entries(res).map(([k,r])=>[k,+r.dist.toFixed(2)]))}})()}
 matchAll.v=0;
 on('change',async e=>{if(e.target.id!=='syMatchFile')return;const f=e.target.files?.[0];e.target.value='';if(!f)return;
  try{kmsg('Listening to '+f.name+'…',20000);api.init?.();const ac=api.ctx();const buf=await ac.decodeAudioData(await f.arrayBuffer());const D=await analyzeSound(buf);window.__vsLastMatch=D;kmsg('');matchAll(f,buf,D)}
  catch(err){kmsg('Could not read that recording: '+(err.message||err),6000)}});
 /* synths set to one voice: say so when a second key goes down, with a button that opens them up */
 const oneVoice=()=>{const s=HOOK.fit?.get(P.kbSnd)?.get?.();if(!s)return null;return P.kbSnd==='polyd'?(s.mode===0?{...s,mode:1}:null):P.kbSnd==='obx'?(s.voice!=='poly'?{...s,voice:'poly'}:null):s.p?.mode===0?{...s,p:{...s.p,mode:2},pre:''}:null};
 const monoTip=()=>{if(!ENG()||held.size<2)return;const n=oneVoice(),el=$('syKbMsg');if(!n||!el)return;const k=P.kbSnd;kmsg('This synth sound plays one note at a time. ',9000);const b=document.createElement('button');b.type='button';b.className='btn sm';b.id='syPoly';b.textContent='Let it play chords';b.onclick=()=>{[...held.keys()].forEach(id=>release(id));HOLDK.clear();HOOK.fit.get(k).put(n);kmsg('Now it plays chords.')};el.append(b)};
 /* Hold keys: a key stays down until it is pressed again */
 const HOLDK=new Map(),setHold=v=>{HOLD=v;const b=$('syHold');if(b){b.classList.toggle('on',v);b.setAttribute('aria-pressed',String(v))}if(!v){HOLDK.forEach((m,id)=>release(id,m));HOLDK.clear()}};
 const keyDown=(m,id,k)=>{if(window.__keysTo?.(m,null,k))return;if(!HOLD){press(m,id);return}const h='h'+m;if(HOLDK.has(h)){HOLDK.delete(h);release(h,m)}else{HOLDK.set(h,m);press(m,h)}};
 on('click',e=>{if(e.target.id!=='syHold')return;if(!HOLD&&glMode()){P.kbMulti='chord';$('syKbMulti').value='chord';save()}setHold(!HOLD)});
 const press=(m,id)=>{const ac=ensure();ac.resume();if(held.has(id))return;window.__sqRec?.(m);
  if(glOn()&&glMode()&&GV){GV.keys.push({id,m});held.set(id,{gv:1});glideTo(m);mark(m,true);return}
  const nodes=[];let h;if(!glMode()){h=start1(m,nodes);held.set(id,{...h,off:t=>h?.off?.(t),nodes,m0:m,cur:m})}else if(glOn()){h=start1(m,nodes);GV={h,nodes,m0:m,cur:m,keys:[{id,m}]};held.set(id,{gv:1})}else{h=start1(m,nodes);held.set(id,h)}mark(m,true);
  if(!nodes.length&&!ENG()&&!h?.sq)kmsg('The sound is still loading. Play again in a moment.');else kmsg('');monoTip()}; /* silence while a recording loads should not look like a fault */
 const release=(id,m)=>{const v=held.get(id);if(!v)return;held.delete(id);
  if(v.gv&&GV){const k=GV.keys.find(x=>x.id===id);GV.keys=GV.keys.filter(x=>x.id!==id);mark(k?k.m:m,false);if(GV.keys.length){glideTo(GV.keys[GV.keys.length-1].m);return}const h=GV.h;GV=null;if(BEND.v)PEND.push(h);else h.off(api.ctx().currentTime+.005);return}
  if(BEND.v)PEND.push(v);else v.off(api.ctx().currentTime+.005);mark(v.cur??m,false)};
 on('pointermove',e=>{if(!e.buttons||HOLD||!glOn())return;const v=held.get('p'+e.pointerId);if(!v?.nodes?.length)return;const m2=+document.elementFromPoint(e.clientX,e.clientY)?.closest?.('[data-m]')?.dataset.m;if(!m2||m2===v.cur)return;
  mark(v.cur,false);v.cur=m2;mark(m2,true);const t=api.ctx().currentTime,sh=(m2-v.m0)*100;v.nodes.forEach(n=>{n._sh=sh;try{n.detune.cancelScheduledValues(t);n.detune.setTargetAtTime(n._b0+BEND.v*100+sh,t,Math.max(.004,(+P.kglide||100)/3000))}catch(x){}})}); /* chord mode: dragging glides just that note */
 on('pointermove',e=>{if(!GV||!e.buttons)return;const k=GV.keys.find(x=>x.id==='p'+e.pointerId);if(!k)return;const m2=+document.elementFromPoint(e.clientX,e.clientY)?.closest?.('[data-m]')?.dataset.m;if(!m2||m2===k.m)return;mark(k.m,false);k.m=m2;mark(m2,true);if(GV.keys[GV.keys.length-1]===k)glideTo(m2)}); /* drag across the keys: the note glides along */
 {let drag=null;const wheelAt=e=>{spr++;const r=drag.getBoundingClientRect();bendTo(-((e.clientY-r.top)/r.height*2-1)/.84*(+P.bendR||2))};
  on('pointerdown',e=>{const w=e.target.closest?.('#syBend');if(!w)return;e.preventDefault();drag=w;w.setPointerCapture?.(e.pointerId);wheelAt(e)});
  on('pointermove',e=>{if(drag)wheelAt(e)});const up=()=>{if(drag){drag=null;springBack()}};on('pointerup',up);on('pointercancel',up);
  let kb2=0,kbk=null;const BUP=['KeyQ','PageUp'],BDN=['KeyA','PageDown']; /* Q bends up, A bends down (Page Up / Page Down too): the longer you hold, the further it bends; let go and it springs back */
  document.addEventListener('keydown',e=>{if(!BUP.includes(e.code)&&!BDN.includes(e.code))return;if(e.ctrlKey||e.metaKey||e.altKey||window.__typing?.(e.target))return;e.preventDefault();if(e.repeat||kbk===e.code)return;kbk=e.code;spr++;kb2=BUP.includes(e.code)?1:-1;const dir=kb2,R=+P.bendR||2,s0=BEND.v,t0=performance.now(),go=()=>{if(kb2!==dir||kbk!==e.code)return;bendTo(s0+(dir*R-s0)*Math.min(1,(performance.now()-t0)/1000));requestAnimationFrame(go)};go()});
  document.addEventListener('keyup',e=>{if(e.code===kbk){kbk=null;kb2=0;springBack()}})}
 on('pointerdown',e=>{const m=e.target.dataset?.m;if(m==null)return;e.preventDefault();e.target.setPointerCapture?.(e.pointerId);keyDown(+m,'p'+e.pointerId);e.target._pid='p'+e.pointerId});
 on('pointerup',e=>{const m=e.target.dataset?.m;if(m!=null)release('p'+e.pointerId,+m)});
 on('pointercancel',e=>{const m=e.target.dataset?.m;if(m!=null)release('p'+e.pointerId,+m)});
 document.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||(window.__typing?window.__typing(e.target):/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)))return;const i=KCODES.indexOf(e.code);if(i<0)return;
  keyDown(12*(P.kbOct+1)+i,'k'+e.code,i)});
 document.addEventListener('keyup',e=>{const i=KCODES.indexOf(e.code);if(i>=0)release('k'+e.code,12*(P.kbOct+1)+i)});
 navigator.keyboard?.getLayoutMap?.().then(mp=>{KLBL=KCODES.map((c,i)=>(mp.get(c)||KEYMAP[i]).toUpperCase());kb();const h=document.querySelector('.sy-kbar .edited');if(h)h.textContent='Play with the mouse or the keys '+KLBL.slice(0,12).join(' ')}).catch(()=>{}); /* show the letters printed on this keyboard */
 const loopOff=()=>{if(P.mode==='off')return false;P.mode='off';const el=document.querySelector('[data-sy="mode"]');if(el)el.value='off';save();return true}; /* changing genre stops the Oscillator's play-along loop */
 if(api.kl){const KLx=api.kl;const paint=()=>{const i=KLx.info(),st=$('kbLoopSt'),on=$('kbLoopOn'),r=$('kbLoopRec'),d=$('kbLoopDub');if(!st)return;
   const txt=i.st==='arm'?'Get ready: recording starts on the next bar':i.st==='rec'?`● Recording, bar ${i.bar} of ${i.bars}`:i.st==='dub'?`+ Adding on top, bar ${i.bar} of ${i.bars}`:i.n&&i.on?`Loop plays: ${i.n} notes over ${i.bars} bars${i.bar?' · bar '+i.bar:''}`:i.n?`Loop stopped (${i.n} notes)`:'Press Record loop, then play';if(st.textContent!==txt)st.textContent=txt;
   on.setAttribute('aria-pressed',String(i.on&&i.n>0));on.classList.toggle('on',i.on&&i.n>0);r.classList.toggle('on',i.st==='arm'||i.st==='rec');r.textContent=i.st==='arm'||i.st==='rec'?'■ Stop recording':'● Record loop';d.classList.toggle('on',i.st==='dub');d.disabled=!i.n;on.disabled=!i.n;const b=$('kbLoopBars');if(b&&+b.value!==i.bars)b.value=String(i.bars)};
  KLx.onUi(paint);setInterval(()=>{if(!document.hidden)paint()},250);paint();
  on('click',e=>{const id=e.target.id;if(id==='kbLoopRec'){const s=KLx.info().st;ensure();if(s==='arm'||s==='rec')KLx.stopRec();else KLx.record(false)}else if(id==='kbLoopDub'){ensure();if(KLx.info().st==='dub')KLx.stopRec();else KLx.record(true)}else if(id==='kbLoopOn')KLx.toggle();else if(id==='kbLoopClr')KLx.clear();else return;paint()});
  on('change',e=>{if(e.target.id==='kbLoopBars'){KLx.bars(+e.target.value);paint()}if(e.target.id==='kbLoopQ')KLx.quant(e.target.value)})}
 const setKb=v=>{P.kbSnd=v;save();const el=document.getElementById('syKbSnd');if(el)el.value=v;kbInstSync();api.prepKb?.(v,(P.kbInst||{})[v])}; /* e.g. after you make an instrument from a recording */
 on('pointerdown',e=>{if(e.target.id==='syKbInst'){const L=api.kbSounds?.(P.kbSnd||'lead'),o=e.target.querySelector('option[value=""]');if(L&&o)o.textContent='Instrument: same as the band'+(L.band?' ('+L.band+')':'')}}); /* the band's sound may have changed since */
 /* your own instruments came, went or got a new name */
 const relist=()=>{let ch=0;const have=window.__p16mine?.list?.()||[];for(const [k,v] of Object.entries(P.kbInst||{}))if(/^Mine: /.test(v)&&have.length&&!have.includes(v.slice(6))){delete P.kbInst[k];ch=1}if(ch)save();kbInstSync()};
 const instRen=(a,b)=>{let ch=0;for(const [k,v] of Object.entries(P.kbInst||{}))if(v==='Mine: '+a){P.kbInst[k]='Mine: '+b;ch=1}if(ch)save()};
 return {relist,instRen,voice:(m,t,v)=>voiceOn(m,t,v),step,ensure,loopOff,setKb,relabel:kb,mode:()=>P.on?P.mode:'off',an:()=>an};
}
