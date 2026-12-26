import './samplerdesk.css';
import * as K from './smpkit.js';
import {makePadFx,PADFX} from './padfx.js';
import {pitch,midi,noteName} from './pitch.js';
// Sampler tab (Dary, Dec 25: "implementera det som är bra här", a list of free samplers). The best ideas of three of them, inside the app:
//  - Pads (as in Sitala): drop sounds on 16 pads (4 banks), shape each with a few controls, program them on steps.
//  - Slices (as in Momentum): a loop is cut at its hits, the pieces land on pads and on steps with their own feel, so the loop
//    follows the song's tempo without stretching, and every piece can be moved, reversed, stuttered or tuned.
//  - Instrument editor (as in TX16Wx): drop many files, they are laid out over the keyboard from their names or their heard pitch;
//    key ranges, strengths, takes in turn, and a seamless loop inside a note.
// Saved with the song: S.smp = {on, vol, bars, snap, pads:{i:{src,name,a,b,...}}, pat:{'pad:step':[strength 1|2, offset in steps]}}.
// The recordings are kept in IndexedDB 'pulse16-sampler' (store 'src'), like the Live tab's loops. Only real recordings: nothing here makes a tone.
// Each pad's sound is worked out once when a control moves (smpkit.js bake), so playing it is one buffer and one gain.
const STEPS=16,NP=64,DEF={vol:80,pan:0,tune:0,att:0,len:100,comp:0,tone:0,lofi:0,rev:0,stut:1,grp:0};
const KN=[['vol','Volume',0,100,1,'How loud this pad is'],['pan','Pan',-100,100,1,'Left or right'],['tune','Tune',-24,24,1,'Half steps up or down (like a faster or slower tape)'],['att','Soft start',0,100,1,'Fades the start in: takes the edge off the attack'],['len','Length',1,100,1,'Shorter = a tight, gated hit'],['comp','Compress',0,100,1,'Lifts the quiet parts: fatter and denser, same peak level'],['tone','Tone',-100,100,1,'Left = darker, right = brighter'],['lofi','Lo-fi',0,100,1,'Fewer bits and samples, like the first samplers']];
const COL=['#e5534b','#f0b429','#3fb950','#4da3ff','#b083f0','#ff7a45','#35b8ad','#e76fb3'];

export function initSamplerDesk(api){
 const sec=document.createElement('section');sec.className='mod smpd';sec.dataset.mod='sampler';sec.id='smpUi';
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const $=id=>sec.querySelector('#'+id),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 sec.innerHTML=`<div class="dhead"><h2><button class="mh" aria-expanded="true"><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>Sampler</button></h2>
   <span class="sdtabs" role="group" aria-label="What to work with"><button class="btn sm" type="button" data-view="pads">Pads and loops</button><button class="btn sm" type="button" data-view="inst">Instrument editor</button></span></div>
 <div class="mb">
 <input type="file" id="sdFile" accept="audio/*,.wav,.mp3,.flac,.ogg,.m4a,.aif,.aiff" multiple hidden>
 <div id="sdPads">
  <div class="bar"><button class="btn" id="sdOn" type="button" title="On: the pads play their steps together with the song">Play with the song</button><button class="btn" id="sdHear" type="button" title="Play only the sampler's own steps, in the song's tempo, without the band (same name as Play alone in the drum machine and synth tracks)">▶ Play alone</button>
   <label class="ctl inl"><span>Sampler volume</span><input type="range" id="sdVol" min="0" max="100"></label>
   <label class="ctl inl"><span>Kit</span><select id="sdKit" aria-label="Saved sampler kits"></select></label><button class="btn sm" id="sdKitSave" type="button" title="Keeps the pads and their steps under a name">Save kit…</button><input id="sdKitName" maxlength="40" placeholder="Kit name" aria-label="Kit name" hidden><button class="btn sm" id="sdKitOk" type="button" hidden>Save</button><button class="btn sm" id="sdKitDel" type="button">Delete kit</button><button class="btn sm" id="sdClear" type="button" title="Empties the pads and the steps (Ctrl+Z brings them back)">Empty all</button></div>
  <p id="sdMsg" class="edited" role="status"></p>
  <div class="sdcols">
   <div class="sdleft"><div class="sdh"><b><i>1</i>Load sounds</b><span class="sdbanks" role="group" aria-label="Bank">${['A','B','C','D'].map((b,i)=>`<button type="button" data-bank="${i}" title="Pads ${i*16+1} to ${i*16+16}">${b}</button>`).join('')}</span></div>
    <div class="sdgrid" id="sdGrid"></div>
    <div class="bar"><button class="btn sm" id="sdOpen" type="button" title="Several files fill the pads from the chosen one and on">Open sounds…</button><select id="sdFrom" aria-label="Load from the app" title="A recording, a loop or a drum you already have in the app"><option value="">From the app…</option></select><label class="chk" title="While the song or Hear alone plays: the pads you hit are written into the steps"><input type="checkbox" id="sdRec"> ● Record my hits</label></div>
    <div class="bar sdfx" role="group" aria-label="Hold effects"><b title="They change the whole sampler while you hold them, in step with the music">Hold effects</b>${PADFX.map(([k,n,t])=>`<button class="btn sm" type="button" data-pfx="${k}" aria-pressed="false" title="${t}. Hold the button; with Stay on ticked, click on and click off">${n}</button>`).join('')}<label class="chk" title="One click turns an effect on, the next turns it off"><input type="checkbox" id="sdFxLatch"> Stay on</label></div>
   </div>
   <div class="sdright"><div class="sdh"><b><i>2</i>Shape the pad</b><span id="sdPadName" class="edited"></span></div>
    <canvas id="sdWave" tabindex="0" aria-label="The chosen pad's recording. Drag the edges to choose what plays"></canvas>
    <div class="bar sdchop"><b>Cut the loop</b><select id="sdCut" aria-label="Where to cut"><option value="hits">at every hit</option><option value="4">in 4 equal pieces</option><option value="8">in 8 equal pieces</option><option value="16">in 16 equal pieces</option><option value="32">in 32 equal pieces</option></select><label class="ctl inl" id="sdSensL"><span>Find softer hits</span><input type="range" id="sdSens" min="0" max="100" value="72"></label><label class="ctl inl"><span>Loop is</span><select id="sdBars"><option value="1">1 bar</option><option value="2">2 bars</option><option value="4">4 bars</option><option value="8">8 bars</option></select></label><button class="btn sm hl" id="sdChop" type="button" title="Each piece gets a pad, and the steps are written so that the loop plays as it was, in the song's tempo">Cut to pads</button><button class="btn sm" id="sdTempo" type="button" title="Sets the song to the loop's own tempo">Song takes its tempo</button></div>
    <div class="sdknobs">${KN.map(([k,n,a,b,s,t])=>`<label class="sdk" title="${t}"><span>${n}</span><input type="range" data-k="${k}" min="${a}" max="${b}" step="${s}" aria-label="${n}"><output data-o="${k}"></output></label>`).join('')}</div>
    <div class="bar"><button class="btn sm" id="sdRev" type="button">Reverse</button><label class="ctl inl" title="Repeats the start of the sound this many times within one step"><span>Stutter</span><select id="sdStut"><option value="1">Off</option><option value="2">×2</option><option value="3">×3</option><option value="4">×4</option><option value="6">×6</option></select></label><label class="ctl inl" title="Pads in the same group cut each other off, like an open and a closed hi-hat"><span>Cuts off</span><select id="sdGrp"><option value="0">Nobody</option><option value="1">Group 1</option><option value="2">Group 2</option><option value="3">Group 3</option><option value="4">Group 4</option></select></label><button class="btn sm" id="sdAll" type="button" title="Gives all pads cut from the same recording this pad's settings">Same for all pieces</button><button class="btn sm" id="sdReset" type="button">Reset pad</button><button class="btn sm" id="sdDel" type="button">Remove</button></div>
    <div class="bar"><label class="ctl inl"><span>Use in the drum grid as</span><select id="sdTrk"></select></label><button class="btn sm" id="sdUse" type="button" title="The pad's sound replaces that drum in every beat and genre groove, and is saved under My instruments">Use there</button></div>
   </div></div>
  <div class="sdh"><b><i>3</i>Program the steps</b><span class="bar"><label class="ctl inl"><span>Length</span><select id="sdLen"><option value="1">1 bar</option><option value="2">2 bars</option><option value="4">4 bars</option><option value="8">8 bars</option></select></label><span id="sdPages" class="sdbanks" role="group" aria-label="Bar"></span><label class="chk" title="On: every piece lands exactly on its step, with the song's swing. Off: a cut loop keeps its own feel"><input type="checkbox" id="sdSnap"> Straight on the grid</label><button class="btn sm" id="sdMix" type="button" title="The same pieces in a new order">Shuffle the pieces</button><button class="btn sm" id="sdOrig" type="button" title="The cut loop in its original order">Original order</button><button class="btn sm" id="sdNoSteps" type="button">Clear steps</button></span></div>
  <div class="sdseq" id="sdSeq"></div>
 </div>
 <div id="sdInst" hidden>
  <div class="bar"><label class="ctl inl"><span>Instrument</span><select id="siPick"></select></label><button class="btn sm" id="siOpen" type="button" title="WAV, FLAC, MP3 or OGG, one note per file. Notes and strengths are read from the names (C3, 60, soft, ff, v2) or from the sound itself">New from sound files…</button><button class="btn sm" id="siAdd" type="button">Add files to this one…</button><label class="ctl inl"><span>Name</span><input id="siNm" maxlength="40"></label><label class="ctl inl"><span>Play on</span><select id="siOnto"><option value="ep">Keys</option><option value="lead">Keyboard / Lead</option><option value="gtr">Rhythm guitar</option><option value="bass">Bass</option></select></label><button class="btn hl" id="siSave" type="button">Save and play it</button><button class="btn sm" id="siUndo" type="button" title="Back to how the instrument was when you opened it">Undo my changes</button></div>
  <p id="siMsg" class="edited" role="status"></p>
  <canvas id="siMap" tabindex="0" aria-label="Which recording plays on which key. Up = harder. Click to hear, drag an edge to change the range"></canvas>
  <div class="sdh"><b>The chosen recording</b><span id="siZone" class="edited"></span></div>
  <canvas id="siWave" tabindex="0" aria-label="The chosen recording. Drag the edges, or the loop's edges"></canvas>
  <div class="bar"><label class="ctl inl"><span>Its note</span><select id="siRoot"></select></label><label class="ctl inl"><span>Fine tune <output id="siFineO"></output></span><input type="range" id="siFine" min="-60" max="60" step="1" aria-label="Fine tune in cents"></label><button class="btn sm" id="siHearPitch" type="button" title="Listens to the recording and sets its note and tuning">Listen and set</button><label class="ctl inl"><span>Level <output id="siGainO"></output></span><input type="range" id="siGain" min="-18" max="18" step="0.5" aria-label="Level in dB"></label></div>
  <div class="bar"><label class="ctl inl"><span>Lowest key</span><select id="siLo"></select></label><label class="ctl inl"><span>Highest key</span><select id="siHi"></select></label><label class="ctl inl" title="Soft playing picks the lower layers, hard playing the upper"><span>Strength</span><select id="siLay"></select></label><button class="btn sm" id="siAuto" type="button" title="Spreads the recordings evenly over the keys again, from their notes">Lay out all keys again</button></div>
  <div class="bar"><button class="btn sm" id="siLoop" type="button" title="Finds a long, seamless loop in the held part, so that the note rings as long as the key is down">Hold the note (find a loop)</button><button class="btn sm" id="siLoopAll" type="button">Find loops for all</button><label class="ctl inl" id="siXfL"><span>Blend <output id="siXfO"></output></span><input type="range" id="siXf" min="0" max="400" step="5" aria-label="Loop blend in milliseconds"></label><button class="btn sm" id="siNoLoop" type="button">No loop</button><button class="btn sm" id="siDel" type="button">Remove recording</button></div>
 </div></div>`;
 const msg=(t,b)=>{$('sdMsg').textContent=t;$('sdMsg').classList.toggle('bad',!!b)},imsg=t=>{$('siMsg').textContent=t};

 /* ---------- the song's sampler state ---------- */
 const blank=()=>({on:false,vol:80,bars:1,snap:false,pads:{},pat:{}});
 const D=()=>{const S=api.S();return S.smp||(S.smp=blank())},has=()=>!!api.S().smp;
 let sel=0,bank=0,page=0,view='pads',last=null,IDX=null,idxOf=null;
 const save=()=>{IDX=null;last=api.S().smp;api.save()};
 const pad=i=>api.S().smp?.pads?.[i];
 function idx(){const p=api.S().smp?.pat;if(IDX&&idxOf===p)return IDX;IDX=new Map();idxOf=p;for(const k in p||{}){const [i,s]=k.split(':').map(Number);if(!IDX.has(s))IDX.set(s,[]);IDX.get(s).push([i,p[k][0],p[k][1]||0])}return IDX}

 /* ---------- recordings: IndexedDB, loaded when first needed ---------- */
 const SRC={},LOADING={};
 const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('pulse16-sampler',1);r.onupgradeneeded=()=>r.result.createObjectStore('src',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 async function put(name,ch,sr){const id='s'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);SRC[id]={id,name,ch,sr};
  try{const d=await idb();await new Promise((ok,no)=>{const t=d.transaction('src','readwrite');t.objectStore('src').put({id,name,sr,ch});t.oncomplete=ok;t.onerror=()=>no(t.error);t.onabort=()=>no(t.error)});d.close()}catch(e){msg('The browser could not store this sound (is the disk full?), so it is only here until you close the app.',1)}
  return id}
 function need(id){if(SRC[id])return Promise.resolve(SRC[id]);return LOADING[id]||(LOADING[id]=(async()=>{const d=await idb(),x=await new Promise((ok,no)=>{const q=d.transaction('src').objectStore('src').get(id);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});d.close();delete LOADING[id];if(!x)return null;SRC[id]=x;return x})().catch(()=>{delete LOADING[id];return null}))}
 async function loadAll(){const ids=[...new Set(Object.values(api.S().smp?.pads||{}).map(p=>p.src))].filter(i=>!SRC[i]);if(!ids.length)return;const r=await Promise.all(ids.map(need));if(r.some(x=>!x))msg('Some of this song\'s sampler sounds are not on this computer. Load them again on their pads.',1);if(shown())draw()}

 /* ---------- playing ---------- */
 let BUS=null,FX=null;const BK=new Map(),VO=new Set(),SKIP={};
 function bus(){const ac=api.ctx();if(BUS)return BUS;BUS=ac.createGain();let ok=false;try{const M=window.__mixer;if(M?.addStrip){M.addStrip({id:'sampler',name:'Sampler',node:BUS,dest:api.out(),group:'Sampler'});ok=true}}catch(e){}if(!ok)BUS.connect(api.out());FX=makePadFx(ac,api.sd);FX.out.connect(BUS);vol();return BUS}
 /* hold effects: while something plays they start on the next sixteenth, so a stutter always repeats a whole step */
 const nextStep=()=>{const now=api.ctx().currentTime,c=(OWN||api.playing())&&TICK[TICK.length-1];if(!c)return now;const n=Math.ceil((now+.004-c.t)/c.sd);return c.t+n*c.sd};
 const fxUi=()=>sec.querySelectorAll('[data-pfx]').forEach(b=>{const on=!!FX?.held().includes(b.dataset.pfx);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 const fxOn=k=>{api.init();bus();FX.on(k,nextStep());fxUi()},fxOff=k=>{FX?.off(k,Math.max(api.ctx()?.currentTime||0,0));fxUi()};
 const vol=()=>{if(BUS)BUS.gain.setTargetAtTime(((api.S().smp?.vol??80)/80)**1.5,api.ctx().currentTime,.02)};
 const sig=p=>[p.src,p.a,p.b,p.att,p.len,p.comp,p.tone,p.lofi,p.rev].join('|');
 function sound(p){const s=SRC[p.src];if(!s){need(p.src);return null}const k=sig(p);let b=BK.get(k);if(b)return b;const ch=K.bake(s.ch,s.sr,p);b=new AudioBuffer({numberOfChannels:ch.length,length:ch[0].length,sampleRate:s.sr});ch.forEach((d,c)=>b.copyToChannel(d,c));if(BK.size>200)BK.delete(BK.keys().next().value);BK.set(k,b);return b}
 function hush(f,t){for(const v of VO)if(f(v)&&v.t<t+1e-4&&v.end>t){v.end=t;v.g.gain.cancelScheduledValues(t);v.g.gain.setValueAtTime(v.lv,t);v.g.gain.linearRampToValueAtTime(0,t+.004);try{v.s.stop(t+.006)}catch(e){}}}
 function hit(i,p,v,t,sd){const b=sound(p);if(!b)return;const ac=api.ctx();bus();t=Math.max(ac.currentTime,t);const n=+p.stut||1,r=2**((p.tune||0)/12),lv=(p.g||1)*.9*((p.vol??80)/80)**1.5*v,d=b.duration/r;
  hush(o=>o.i===i||p.grp>0&&o.grp===p.grp,t);
  for(let k=0;k<n;k++){const t1=t+k*sd/n,s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=r;g.gain.setValueAtTime(lv,t1);s.connect(g);let o=g,pn=null;if(p.pan){pn=ac.createStereoPanner();pn.pan.value=p.pan/100;g.connect(pn);o=pn}o.connect(FX.in);s.start(t1);
   const V={i,grp:p.grp,s,g,lv,t:t1,end:t1+d};if(k<n-1){const e=t1+sd/n;if(e<V.end){V.end=e;g.gain.setValueAtTime(lv,e-.003);g.gain.linearRampToValueAtTime(0,e);s.stop(e+.002)}}
   VO.add(V);s.onended=()=>{VO.delete(V);try{o.disconnect();g.disconnect()}catch(e){}}}
  LIT.push([i,t])}
 const LIT=[];
 function place(k,t0,t1,sd,snap){const L=idx().get(k);if(!L)return;for(const [i,v,o] of L){const p=pad(i);if(!p)continue;const key=i+':'+k;if(SKIP[key]){const u=SKIP[key]>t0;delete SKIP[key];if(u)continue}hit(i,p,v===2?1:.62,o&&!snap?t0+o*sd:t1,sd)}}
 const tot=()=>(api.S().smp?.bars||1)*STEPS;let POS=null; /* the last step placed: {k,t,sd}, for the playhead and for recording */
 const TICK=[];
 const mark=(k,t,sd)=>{TICK.push({k,t,sd});if(TICK.length>24)TICK.shift()};
 function step(bar,st,t0,t1,sd){const S=api.S().smp;if(!S?.on||OWN)return;const n=tot(),k=((bar*api.bl()+st)%n+n)%n;place(k,t0,t1,sd,S.snap);mark(k,t0,sd)}
 let OWN=null;
 function hear(){if(OWN){hearOff();return}const ac=api.init();loadAll();OWN={k:0,t:ac.currentTime+.08};OWN.tm=setInterval(()=>{const S=api.S().smp;if(!S){hearOff();return}while(OWN.t<ac.currentTime+.2){const sd=api.sd();place(OWN.k,OWN.t,OWN.t,sd,S.snap);mark(OWN.k,OWN.t,sd);OWN.k=(OWN.k+1)%tot();OWN.t+=sd}},25);ui()}
 function hearOff(){if(!OWN)return;clearInterval(OWN.tm);OWN=null;quiet();ui()}
 function quiet(){const ac=api.ctx();if(ac)for(const v of [...VO]){if(v.t>ac.currentTime){try{v.s.stop()}catch(e){}VO.delete(v)}else hush(o=>o===v,ac.currentTime)}TICK.length=0;LIT.length=0}
 function tap(i){const ac=api.init(),p=pad(i);if(!p)return false;const t=ac.currentTime;hit(i,p,1,t,api.sd());
  if($('sdRec').checked&&(OWN||api.playing()&&api.S().smp?.on)&&TICK.length){const c=[...TICK].reverse().find(x=>x.t<=t)||TICK[0],f=Math.round((t-c.t)/c.sd),k=((c.k+f)%tot()+tot())%tot();D().pat[i+':'+k]=[2,0];if(c.t+f*c.sd>t)SKIP[i+':'+k]=t;save();drawSeq()}return true}

 /* ---------- loading sounds ---------- */
 const chOf=b=>[...Array(Math.min(2,b.numberOfChannels))].map((_,c)=>b.getChannelData(c).slice());
 const base=f=>f.replace(/\.[a-z0-9]+$/i,'').slice(0,40);
 const decode=async f=>{const ac=api.init();return ac.decodeAudioData(await f.arrayBuffer())};
 async function addPad(i,name,ch,sr,loop){const pk=K.peak(ch);if(pk<1e-4)return false;const id=await put(name,ch,sr),n=ch[0].length,a=loop?0:K.lead(ch,sr);
  D().pads[i]={...DEF,src:id,name:base(name),a,b:n,g:Math.round(Math.min(20,.9/pk)*1000)/1000,...(loop?{loop}:{})};return true}
 let busy=false;
 async function drop(files,at){files=[...files].filter(f=>/^audio\//.test(f.type)||/\.(wav|mp3|flac|ogg|opus|m4a|aac|aiff?)$/i.test(f.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));if(busy)return;if(!files.length){msg('Those files are not sounds the app can read. WAV, MP3, FLAC and OGG work.',1);return}
  busy=true;const bad=[];let i=at,n=0,sec1=0;try{for(const f of files){if(i>=NP)break;msg(`Loading ${n+1} of ${files.length}…`);try{const b=await decode(f);if(b.duration>90){bad.push(f.name+' (over 90 seconds: cut a piece in Record audio first)');continue}if(await addPad(i,f.name,chOf(b),b.sampleRate)){sec1=b.duration;i++;n++}else bad.push(f.name+' (silent)')}catch(e){bad.push(f.name)}}}finally{busy=false}
  sel=at;bank=at>>4;save();draw();if(n)tap(at);
  msg((n===1?`Loaded on pad ${at+1}.`:n?`Loaded ${n} sounds on pads ${at+1} to ${at+n}.`:'')+(n===1&&sec1>1.8?' Is it a loop? Press "Cut to pads" to split it at its hits.':n?' Click the steps below to program them.':'')+(bad.length?` Could not load: ${bad.slice(0,4).join(', ')}${bad.length>4?'…':''}.`:''),!n);if(n===1)barsOf()}
 function fromList(){const L=[],M=api.mine();Object.keys(M).sort().forEach(n=>{const b=M[n];if(b._loop)L.push(['My loops','m:'+n,n]);else if(b._kind==='drum')L.push(['My drums','m:'+n,n])});(window.__rec?.songs?.()||[]).filter(li=>li._load).forEach((li,i)=>L.push(['Recordings','r:'+i,li._name]));
  const G={};L.forEach(([g,v,n])=>(G[g]=G[g]||[]).push(`<option value="${esc(v)}">${esc(n)}</option>`));$('sdFrom').innerHTML='<option value="">From the app…</option>'+Object.entries(G).map(([g,o])=>`<optgroup label="${g}">${o.join('')}</optgroup>`).join('')}
 $('sdFrom').addEventListener('pointerdown',fromList);$('sdFrom').addEventListener('focus',fromList);
 $('sdFrom').onchange=async e=>{const v=e.target.value,nm=e.target.selectedOptions[0]?.textContent;e.target.value='';if(!v)return;api.init();const b=v[0]==='m'?api.mine()[v.slice(2)]:await (window.__rec.songs().filter(li=>li._load)[+v.slice(2)])?._load();if(!b)return;
  if(b.duration>90){msg('That recording is over 90 seconds. Cut out a piece in Record audio (Edit) first, then load the piece here.',1);return}
  let ch=chOf(b);if(b._zones){const z=b._zones.reduce((p,q)=>(q.vi||0)>=(p.vi||0)?q:p);ch=ch.map(d=>d.slice(z.off,z.off+z.len))}
  if(await addPad(sel,nm,ch,b.sampleRate,b._loop?{bars:b._loop.bars}:null)){save();draw();tap(sel);barsOf();msg(`"${nm}" is on pad ${sel+1}.`)}else msg('That recording is silent.',1)};

 /* ---------- cutting a loop ---------- */
 const secOf=p=>{const s=SRC[p?.src];return s?(p.b-p.a)/s.sr:0};
 const whole=p=>p?.cut||[p.a,p.b]; /* a piece remembers the loop it came from, so it can be cut again another way */
 function barsOf(){const p=pad(sel),s=SRC[p?.src];if(!s)return;const [a,b]=whole(p),n=p.loop?.bars||K.guessBars((b-a)/s.sr,api.bpm(),p.name);$('sdBars').value=[1,2,4,8].includes(n)?String(n):'4'}
 function cuts(){const p=pad(sel),s=SRC[p?.src];if(!s)return null;const [a,b]=whole(p),how=$('sdCut').value,x=K.mono(s.ch).subarray(a,b);let c=how==='hits'?K.hits(x,s.sr,+$('sdSens').value):K.even(b-a,+how);if(c.length>NP)c=c.slice(0,NP);return {p,s,a,b,c}}
 let PREV=null;const preview=()=>{const x=cuts();PREV=x?{src:x.p.src,at:x.c.map(v=>v+x.a)}:null;drawWave();if(x)$('sdChop').textContent=`Cut to ${x.c.length} pads`};
 $('sdCut').onchange=()=>{$('sdSensL').hidden=$('sdCut').value!=='hits';preview()};$('sdSens').oninput=preview;
 $('sdChop').onclick=()=>{api.init();const x=cuts();if(!x){msg('Load a loop on a pad first.',1);return}if(x.c.length<2){msg('Only one hit was found. Move "Find softer hits" to the right, or cut in equal pieces.',1);return}
  const S=D(),bars=+$('sdBars').value,ps={},others=Object.entries(S.pads).filter(([,p])=>p.src!==x.p.src),keep=others.length; /* the pads are filled from pad 1; sounds you loaded yourself move up behind the pieces */
  const pat={};x.c.forEach((c,i)=>{ps[i]={...DEF,src:x.p.src,name:base(x.s.name).slice(0,24)+' '+(i+1),a:x.a+c,b:x.a+(x.c[i+1]??x.b-x.a),g:x.p.g||1,grp:4,cut:[x.a,x.b],loop:{bars}}});
  let lost=0;others.sort((p,q)=>p[0]-q[0]).forEach(([j,p],n)=>{const to=x.c.length+n;if(to>=NP){lost++;return}ps[to]=p;for(const k in S.pat)if(k.startsWith(j+':'))pat[to+k.slice(j.length)]=S.pat[k]});
  if(lost){msg(`There is no room for ${x.c.length} pieces next to your ${keep} other sounds. Find fewer hits, or remove some pads.`,1);return}
  S.pads=ps;S.bars=bars;S.pat=pat;order(x.c,x.b-x.a,bars);S.on=true;sel=0;bank=0;page=0;save();draw();PREV=null;
  const own=bars*(api.bl()/4||4)*60/((x.b-x.a)/x.s.sr);msg(`${x.c.length} pieces on the pads${keep?', your other sounds moved up behind them':''}. The loop now follows the song's tempo (${Math.round(api.bpm())} BPM; its own is ${Math.round(own)}). Click steps to move the pieces, or press Shuffle the pieces.`)};
 function order(c,len,bars){const S=D();K.toSteps(c,len,bars*STEPS).forEach(e=>{S.pat[e.i+':'+e.s]=[2,e.o]})}
 const pieces=()=>{const S=api.S().smp,L=Object.entries(S?.pads||{}).filter(([,p])=>p.cut),src=pad(sel)?.cut?pad(sel).src:L[0]?.[1].src;return L.filter(([,p])=>p.src===src).map(([i,p])=>[+i,p]).sort((a,b)=>a[0]-b[0])};
 const stepsOf=L=>{const S=D(),ids=new Set(L.map(([i])=>i)),o=[];for(const k in S.pat){const [i,s]=k.split(':').map(Number);if(ids.has(i)){o.push([s,S.pat[k]]);delete S.pat[k]}}return o};
 $('sdMix').onclick=()=>{const L=pieces();if(L.length<2){msg('Cut a loop to pads first.',1);return}const at=stepsOf(L).sort((a,b)=>a[0]-b[0]),S=D(),bag=L.map(([i])=>i);for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}at.forEach(([s,v],n)=>{S.pat[bag[n%bag.length]+':'+s]=v});save();drawSeq();msg('New order. Press again for another, or Original order to go back.')};
 $('sdOrig').onclick=()=>{const L=pieces();if(L.length<2){msg('Cut a loop to pads first.',1);return}stepsOf(L);const [a,b]=L[0][1].cut,S=D(),bars=L[0][1].loop?.bars||S.bars;if(S.bars<bars)S.bars=bars;K.toSteps(L.map(([,p])=>Math.max(0,p.a-a)),b-a,bars*STEPS).forEach((e,n)=>{S.pat[L[n][0]+':'+e.s]=[2,e.o]});save();draw();msg('The loop plays in its original order.')};
 $('sdTempo').onclick=()=>{const p=pad(sel),s=SRC[p?.src];if(!s){msg('Choose a pad with a loop first.',1);return}const [a,b]=whole(p),v=+$('sdBars').value*(api.bl()/4||4)*60*s.sr/(b-a);if(v<60||v>180){msg(`With that length the loop would be ${Math.round(v)} BPM. Choose another number of bars.`,1);return}api.setBpm(v);msg(`The song now plays at the loop's tempo, ${Math.round(v)} BPM.`)};

 /* ---------- drawing ---------- */
 const shown=()=>sec.offsetParent!==null,css=n=>getComputedStyle(sec).getPropertyValue(n).trim();
 function fit(c,h){const w=c.clientWidth||600,r=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}const x=c.getContext('2d');x.setTransform(r,0,0,r,0,0);x.clearRect(0,0,w,h);return [x,w,h]}
 function wave(x,ch,a,b,w,h,f){const n=b-a,m=h/2;let pk=1e-6;const st=Math.max(1,Math.floor(n/w/60)),A=[];for(let i=0;i<w;i++){let lo=0,hi=0;const s=a+Math.floor(i/w*n),e=Math.max(s+1,a+Math.floor((i+1)/w*n));for(let k=s;k<e;k+=st){const v=ch[0][k]||0;if(v<lo)lo=v;if(v>hi)hi=v}A.push([lo,hi]);pk=Math.max(pk,hi,-lo)}A.forEach(([lo,hi],i)=>{x.fillStyle=f(i);x.fillRect(i,m-hi/pk*(m-4),1,Math.max(1,(hi-lo)/pk*(m-4)))})}
 let WV=null;
 function drawWave(){const c=$('sdWave'),[x,w,h]=fit(c,110),p=pad(sel),s=SRC[p?.src];WV=null;x.font='12px system-ui,sans-serif';if(!s){x.fillStyle='#8b949e';x.textAlign='center';x.fillText(p?'Loading…':'Drop a sound or a loop here, or on a pad',w/2,h/2);x.textAlign='left';return}
  const [a,b]=whole(p),a0=p.cut?a:0,b0=p.cut?b:s.ch[0].length,X=v=>(v-a0)/(b0-a0)*w;WV={a0,b0,w,p,s};const l=X(p.a),r=X(p.b),col=COL[sel%8];x.fillStyle=col+'22';x.fillRect(l,0,r-l,h);wave(x,s.ch,a0,b0,Math.floor(w),h,i=>i>=l&&i<=r?col:'#57606a');
  const L=PREV&&PREV.src===p.src?PREV.at:p.cut?pieces().map(([,q])=>q.a):[];x.fillStyle='#f0b429';L.forEach(v=>x.fillRect(X(v),0,1,h));x.fillStyle='#fff';x.fillRect(l,0,2,h);x.fillRect(r-2,0,2,h);x.fillRect(l,0,8,10);x.fillRect(r-8,h-10,8,10)}
 {const c=$('sdWave');let dg=null;const at=e=>{const r=c.getBoundingClientRect();return WV.a0+clamp((e.clientX-r.left)/r.width,0,1)*(WV.b0-WV.a0)};
  c.addEventListener('pointerdown',e=>{if(!WV){pick(sel);return}const v=at(e),p=WV.p,g=(WV.b0-WV.a0)*.02+1,da=Math.abs(v-p.a),dbb=Math.abs(v-p.b);if(Math.min(da,dbb)>g){if(p.cut){const q=pieces().find(([,q])=>v>=q.a&&v<q.b);if(q){sel=q[0];bank=sel>>4;draw();tap(sel)}}else tap(sel);return}dg=da<=dbb?'a':'b';c.setPointerCapture(e.pointerId)});
  c.addEventListener('pointermove',e=>{if(!WV)return;if(!dg){const v=at(e),g=(WV.b0-WV.a0)*.02+1;c.style.cursor=Math.min(Math.abs(v-WV.p.a),Math.abs(v-WV.p.b))<=g?'ew-resize':'pointer';return}const p=WV.p,min=Math.round(WV.s.sr*.01),x=WV.s.ch[0],v=K.zero(x,at(e),200),old=p[dg];const nb=p.cut?pieces().map(q=>q[1]).find(q=>q!==p&&(dg==='a'?q.b:q.a)===old):null; /* the piece next door moves its edge too, so nothing is lost or doubled */
   const nv=dg==='a'?clamp(v,nb?nb.a+min:WV.a0,p.b-min):clamp(v,p.a+min,nb?nb.b-min:WV.b0);p[dg]=nv;if(nb)nb[dg==='a'?'b':'a']=nv;drawWave()});
  const end=()=>{if(!dg)return;dg=null;save();tap(sel)};c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
  c.addEventListener('keydown',e=>{const p=pad(sel),d={ArrowLeft:-1,ArrowRight:1}[e.key];if(!WV||!p||!d)return;e.preventDefault();const k=e.shiftKey?'b':'a',st=Math.round(WV.s.sr*.002)*d;p[k]=k==='a'?clamp(p.a+st,0,p.b-500):clamp(p.b+st,p.a+500,WV.s.ch[0].length);save();drawWave();tap(sel)})}
 function drawGrid(){const S=api.S().smp;$('sdGrid').innerHTML=Array.from({length:16},(_,k)=>{const i=bank*16+k,p=S?.pads?.[i];return `<button type="button" class="sdpad${p?' f':''}${i===sel?' on':''}" data-pad="${i}" style="--c:${COL[i%8]}" title="${p?esc(p.name)+': click to play':'Empty: click to open a sound, or drop files here'}"><b>${i+1}</b><span>${p?esc(p.name):'+'}</span></button>`}).join('');
  sec.querySelectorAll('[data-bank]').forEach(b=>{const n=+b.dataset.bank;b.classList.toggle('on',n===bank);b.classList.toggle('f',Object.keys(S?.pads||{}).some(i=>i>>4===n))})}
 function drawSeq(){const S=api.S().smp,bars=S?.bars||1;page=Math.min(page,bars-1);$('sdPages').innerHTML=bars>1?Array.from({length:bars},(_,i)=>`<button type="button" data-page="${i}" class="${i===page?'on':''}">Bar ${i+1}</button>`).join(''):'';
  const rows=[];for(let k=0;k<16;k++){const i=bank*16+k,p=S?.pads?.[i];if(p)rows.push([i,p])}
  $('sdSeq').innerHTML=rows.length?rows.map(([i,p])=>`<div class="sdr${i===sel?' on':''}" style="--c:${COL[i%8]}"><button type="button" class="sdn" data-pad="${i}" title="Play ${esc(p.name)}">${i+1} ${esc(p.name)}</button>${Array.from({length:STEPS},(_,s)=>{const st=page*STEPS+s,v=S.pat[i+':'+st]?.[0]||0;return `<button type="button" class="sds g${s>>2&1} v${v}" data-st="${i}:${st}" aria-label="Pad ${i+1} step ${s+1}, ${['off','normal','accent'][v]}"></button>`}).join('')}</div>`).join(''):`<p class="hint">Bank ${'ABCD'[bank]} is empty. Load sounds first, then click the steps here: once = accent, twice = normal, three times = off.</p>`}
 function ui(){const S=api.S().smp,p=pad(sel);$('sdOn').classList.toggle('on',!!S?.on);$('sdOn').setAttribute('aria-pressed',!!S?.on);$('sdHear').textContent=OWN?'■ Stop':'▶ Play alone';$('sdVol').value=S?.vol??80;$('sdLen').value=String(S?.bars||1);$('sdSnap').checked=!!S?.snap;
  $('sdPadName').textContent=p?`Pad ${sel+1}: ${p.name} · ${secOf(p).toFixed(2)} s`:`Pad ${sel+1} is empty`;KN.forEach(([k])=>{const e=sec.querySelector(`[data-k=${k}]`),v=p?.[k]??DEF[k];if(document.activeElement!==e||+e.value!==v)e.value=v;e.disabled=!p;sec.querySelector(`[data-o=${k}]`).textContent=k==='tune'||k==='pan'||k==='tone'?(v>0?'+':'')+v:v});
  $('sdRev').classList.toggle('on',!!p?.rev);$('sdRev').setAttribute('aria-pressed',!!p?.rev);$('sdStut').value=String(p?.stut||1);$('sdGrp').value=String(p?.grp||0);['sdRev','sdStut','sdGrp','sdAll','sdReset','sdDel','sdUse','sdTrk','sdChop','sdTempo'].forEach(i=>$(i).disabled=!p);$('sdAll').hidden=!p?.cut;if(!PREV)$('sdChop').textContent=p?.cut?'Cut again':'Cut to pads'}
 function draw(){last=api.S().smp;IDX=null;drawGrid();drawWave();drawSeq();ui();kits()}
 let raf=0,lit=-1;function anim(){raf=0;if(!shown()||view!=='pads')return;const ac=api.ctx();if(ac){const t=ac.currentTime,on=OWN||api.playing()&&api.S().smp?.on,c=on?[...TICK].reverse().find(x=>x.t<=t):null,k=c?c.k:-1;if(k!==lit){sec.querySelectorAll('.sds.now').forEach(e=>e.classList.remove('now'));if(k>=0)sec.querySelectorAll(`.sds[data-st$=":${k}"]`).forEach(e=>e.classList.add('now'));lit=k}
   while(LIT.length&&LIT[0][1]<=t){const [i]=LIT.shift(),e=sec.querySelector(`.sdpad[data-pad="${i}"]`);if(e){e.classList.remove('hit');void e.offsetWidth;e.classList.add('hit')}}}raf=requestAnimationFrame(anim)}
 setInterval(()=>{const S=api.S().smp;if(S!==last){last=S;IDX=null;PREV=null;loadAll();vol();if(!S&&OWN)hearOff();if(shown()&&view==='pads')draw()}if(shown()&&!raf)raf=requestAnimationFrame(anim)},400); /* Undo or another song: the pads follow */

 /* ---------- controls ---------- */
 function pick(at){sel=at;$('sdFile')._to='pads';$('sdFile').click()}
 sec.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.view){view=d.view;show();return}if(d.bank!=null){bank=+d.bank;sel=bank*16+sel%16;PREV=null;draw();return}if(d.page!=null){page=+d.page;drawSeq();return}
  if(d.st){const S=D(),v=S.pat[d.st]?.[0]||0,o=S.pat[d.st]?.[1]||0,n={0:2,2:1,1:0}[v];if(n)S.pat[d.st]=[n,o];else delete S.pat[d.st];b.className=b.className.replace(/v\d/,'v'+n);save();if(n&&!OWN&&!api.playing()){sel=+d.st.split(':')[0];tap(sel)}return}});
 sec.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-pad]');if(!b||e.button)return;const i=+b.dataset.pad,f=!!pad(i);if(sel!==i){sel=i;PREV=null;sec.querySelectorAll('[data-pad]').forEach(x=>{const o=+x.dataset.pad===i;x.classList.toggle('on',o);if(x.classList.contains('sdn'))x.parentElement.classList.toggle('on',o)});drawWave();ui();barsOf()}if(f)tap(i);b._pt=1});
 sec.addEventListener('click',e=>{const b=e.target.closest('[data-pad]');if(!b)return;const i=+b.dataset.pad,pt=b._pt;b._pt=0;if(!pt){sel=i;draw();if(pad(i))tap(i)}if(!pad(i))pick(i)}); /* Enter on a focused pad plays it too */
 $('sdOpen').onclick=()=>pick(sel);
 $('sdFile').onchange=async e=>{const f=[...e.target.files],to=e.target._to;e.target.value='';if(!f.length)return;if(to==='pads')await drop(f,sel);else await instFiles(f,to==='add')};
 $('sdOn').onclick=()=>{const S=D();S.on=!S.on;if(S.on){hearOff();loadAll();if(!Object.keys(S.pat).length)msg('No steps yet: load sounds, then click the steps under Program the steps.')}else quiet();save();ui()};
 {let HB=null;const row=sec.querySelector('.sdfx'),lat=()=>$('sdFxLatch').checked,tog=k=>FX?.held().includes(k)?fxOff(k):fxOn(k),up=()=>{if(HB){const k=HB;HB=null;if(!lat())fxOff(k)}};
  row.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-pfx]');if(!b||e.button)return;if(lat()){tog(b.dataset.pfx);return}up();HB=b.dataset.pfx;fxOn(HB)});
  for(const ev of ['pointerup','pointercancel'])document.addEventListener(ev,up);window.addEventListener('blur',up);
  row.addEventListener('keydown',e=>{const b=e.target.closest('[data-pfx]');if(!b||e.repeat||e.key!=='Enter')return;e.preventDefault();lat()?tog(b.dataset.pfx):fxOn(b.dataset.pfx)});
  row.addEventListener('keyup',e=>{const b=e.target.closest('[data-pfx]');if(b&&e.key==='Enter'&&!lat())fxOff(b.dataset.pfx)});
  $('sdFxLatch').onchange=()=>{if(!lat()){FX?.clear();fxUi()}}}
 $('sdHear').onclick=()=>{if(!has()||!Object.keys(D().pat).length){msg('No steps to play yet. Load sounds and click some steps, or cut a loop to pads.',1);return}if(api.playing()&&!OWN)msg('The song is playing too. Stop it to hear the sampler alone.');hear()};
 $('sdVol').oninput=e=>{D().vol=+e.target.value;vol();save()};$('sdLen').onchange=e=>{D().bars=+e.target.value;save();drawSeq()};$('sdSnap').onchange=e=>{D().snap=e.target.checked;save()};
 sec.querySelectorAll('[data-k]').forEach(e=>{e.oninput=()=>{const p=pad(sel);if(!p)return;p[e.dataset.k]=+e.value;save();ui();clearTimeout(e._t);if(!OWN&&!api.playing())e._t=setTimeout(()=>tap(sel),160)}});
 $('sdRev').onclick=()=>{const p=pad(sel);p.rev=p.rev?0:1;save();ui();tap(sel)};$('sdStut').onchange=e=>{pad(sel).stut=+e.target.value;save();tap(sel)};$('sdGrp').onchange=e=>{pad(sel).grp=+e.target.value;save()};
 $('sdAll').onclick=()=>{const p=pad(sel);pieces().forEach(([,q])=>KN.forEach(([k])=>q[k]=p[k]));save();msg('All pieces of the loop now have this pad\'s settings.')};
 $('sdReset').onclick=()=>{const p=pad(sel);Object.assign(p,DEF,{grp:p.cut?4:0});save();ui();tap(sel)};
 $('sdDel').onclick=()=>{const S=D();delete S.pads[sel];for(const k in S.pat)if(k.startsWith(sel+':'))delete S.pat[k];save();draw();msg(`Pad ${sel+1} is empty. Ctrl+Z brings it back.`)};
 $('sdNoSteps').onclick=()=>{if(!has())return;D().pat={};save();drawSeq();msg('The steps are cleared. Ctrl+Z brings them back.')};
 $('sdClear').onclick=()=>{if(!has())return;hearOff();quiet();const S=api.S();S.smp={...blank(),vol:S.smp.vol};PREV=null;save();draw();msg('Empty. Ctrl+Z brings everything back.')};
 $('sdTrk').innerHTML=api.tracks().map((n,i)=>`<option value="${i}">${esc(n)}</option>`).join('');
 $('sdUse').onclick=async()=>{const p=pad(sel),b=p&&sound(p);if(!b)return;const r=2**((p.tune||0)/12),oc=new OfflineAudioContext(b.numberOfChannels,Math.max(1,Math.ceil(b.length/r)),b.sampleRate),s=oc.createBufferSource(),g=oc.createGain();s.buffer=b;s.playbackRate.value=r;g.gain.value=(p.g||1)*.9*((p.vol??80)/80)**1.5;s.connect(g);g.connect(oc.destination);s.start();const o=await oc.startRendering();o._kind='drum';const where=api.useSample('d:'+$('sdTrk').value,o,60,p.name);msg(`"${p.name}" now plays on ${where} in the drum grid. The S button on that drum gives the kit's own sound back.`)};
 /* kits: pads and steps under a name, for any song */
 const KITS=()=>{try{return JSON.parse(localStorage.getItem('pulse16smpkits')||'{}')}catch(e){return {}}},setKits=k=>localStorage.setItem('pulse16smpkits',JSON.stringify(k));
 function kits(){const n=Object.keys(KITS()).sort(),s=$('sdKit'),h='<option value="">'+(n.length?'Saved kits…':'(none saved yet)')+'</option>'+n.map(x=>`<option>${esc(x)}</option>`).join('');if(s._h!==h){const v=s.value;s.innerHTML=h;s._h=h;if(n.includes(v))s.value=v}$('sdKitDel').disabled=!s.value}
 $('sdKit').onchange=async e=>{const k=KITS()[e.target.value];$('sdKitDel').disabled=!e.target.value;if(!k)return;const S=api.S();quiet();S.smp={...blank(),...JSON.parse(JSON.stringify(k)),on:!!S.smp?.on,vol:S.smp?.vol??80};sel=0;bank=0;page=0;PREV=null;save();await loadAll();draw();msg(`Kit "${e.target.value}" is on the pads.`)};
 const nameBox=o=>{$('sdKitName').hidden=$('sdKitOk').hidden=!o;if(o){$('sdKitName').value=$('sdKit').value||'';$('sdKitName').focus()}};
 $('sdKitSave').onclick=()=>{if(!Object.keys(api.S().smp?.pads||{}).length){msg('Load some sounds first.',1);return}nameBox($('sdKitName').hidden)};
 $('sdKitOk').onclick=()=>{const n=$('sdKitName').value.trim();if(!n){$('sdKitName').focus();return}const {pads,pat,bars,snap}=D(),k=KITS(),was=!!k[n];k[n]={pads,pat,bars,snap};setKits(k);nameBox(false);kits();$('sdKit').value=n;$('sdKitDel').disabled=false;msg(`Kit "${n}" is saved${was?' (replaced the old one)':''}.`)};
 $('sdKitName').addEventListener('keydown',e=>{if(e.key==='Enter')$('sdKitOk').click();if(e.key==='Escape'){e.stopPropagation();nameBox(false)}});
 $('sdKitDel').onclick=()=>{const n=$('sdKit').value,b=$('sdKitDel');if(!n)return;if(!b._sure){b._sure=1;b.textContent='Delete for sure?';setTimeout(()=>{b._sure=0;b.textContent='Delete kit'},3000);return}const k=KITS();delete k[n];setKits(k);b._sure=0;b.textContent='Delete kit';kits();msg(`Kit "${n}" is deleted. What is on the pads stays.`)};
 /* drag and drop: on a pad, on the wave, or anywhere in the tab */
 const over=e=>[...(e.dataTransfer?.types||[])].includes('Files');
 sec.addEventListener('dragover',e=>{if(!over(e))return;e.preventDefault();e.dataTransfer.dropEffect='copy';const p=e.target.closest?.('.sdpad');sec.querySelectorAll('.sdpad.dr').forEach(x=>x!==p&&x.classList.remove('dr'));p?.classList.add('dr');sec.classList.add('drag')});
 const noDrag=()=>{sec.classList.remove('drag');sec.querySelectorAll('.dr').forEach(x=>x.classList.remove('dr'))};
 sec.addEventListener('dragleave',e=>{if(!sec.contains(e.relatedTarget))noDrag()});
 sec.addEventListener('drop',e=>{if(!over(e))return;e.preventDefault();noDrag();const f=[...e.dataTransfer.files];if(view==='inst'){instFiles(f,false);return}const p=e.target.closest?.('.sdpad');drop(f,p?+p.dataset.pad:sel)});

 /* ==================== instrument editor ==================== */
 let I=null; /* {name, buf, zones, saved, orig} : zones are the instrument's own, so a change is heard at once, also while the band plays it */
 let zi=0,timer=0,KEY=null;const keyOpts=[...Array(128)].map((_,m)=>`<option value="${m}">${noteName(m)}</option>`).join('');['siRoot','siLo','siHi'].forEach(i=>$(i).innerHTML=keyOpts);
 const zone=()=>I?.zones[zi],layers=()=>Math.max(1,...(I?.zones||[]).map(z=>z.vn||1));
 function instList(){const M=api.mine(),L=Object.keys(M).filter(n=>M[n]._zones&&M[n]._kind!=='drum'&&!M[n]._loop).sort(),s=$('siPick');s.innerHTML='<option value="">'+(L.length?'Choose…':'(no own instruments yet)')+'</option>'+(I&&!I.saved?`<option value="*" selected>${esc(I.name)} (not saved yet)</option>`:'')+L.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');if(I?.saved)s.value=I.name}
 $('siPick').addEventListener('pointerdown',instList);
 $('siPick').onchange=e=>{const n=e.target.value;if(n==='*')return;const b=api.mine()[n];if(!b){I=null;drawInst();return}openInst(n,b,true);imsg('Click a recording to hear it. Changes are heard at once and saved by themselves.')};
 function openInst(name,b,saved){api.init();flush();const zs=b._zones;I={name,buf:b,zones:zs,saved,orig:JSON.stringify(zs)};
  if(zs.some(z=>z.lo==null)){const v=zs.map(z=>({...z}));if(zs[0].km)K.fromMap(v,zs[0].km);else K.ranges(v);v.forEach((z,i)=>{zs[i].lo=z.lo;zs[i].hi=z.hi})}
  zi=0;$('siNm').value=name;instList();drawInst()}
 function changed(){if(!I)return;const zs=I.zones,km=K.keymap(zs);zs.forEach(z=>delete z.km);zs[0].km=km;I.buf._zb=null;drawInst();clearTimeout(timer);if(I.saved)timer=setTimeout(flush,1200)}
 function flush(){if(timer){clearTimeout(timer);timer=0;if(I?.saved&&api.mine()[I.name]===I.buf)api.mineSave(I.name,I.buf)}}
 addEventListener('pagehide',flush);
 $('siUndo').onclick=()=>{if(!I)return;const o=JSON.parse(I.orig);I.zones.length=0;I.zones.push(...o);I.buf._zb=null;const s=I.saved;clearTimeout(timer);if(s){timer=1;flush()}openInst(I.name,I.buf,s);imsg('Back to how it was when you opened it.')};
 /* files -> notes */
 function heard(ch,sr){const x=K.mono(ch),s=K.lead([x],sr)+Math.round(sr*.06),N=Math.min(16384,x.length-s);if(N<4096)return null;const r=pitch(x.slice(s,s+N),sr,28,2200);return r.f?midi(r.f):null}
 async function instFiles(files,add){files=[...files].filter(f=>/^audio\//.test(f.type)||/\.(wav|mp3|flac|ogg|opus|m4a|aac|aiff?)$/i.test(f.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));if(busy)return;if(!files.length){imsg('Those files are not sounds the app can read. WAV, MP3, FLAC and OGG work.');return}
  busy=true;try{const ac=api.init(),P=[],bad=[];let secs=add&&I?I.buf.duration:0,cutOff=0;
   for(let i=0;i<files.length;i++){if(i%4===0){imsg(`Loading ${i+1} of ${files.length}…`);await new Promise(r=>setTimeout(r))}if(secs>300){cutOff=files.length-i;break}
    try{const b=await ac.decodeAudioData(await files[i].arrayBuffer()),sr=b.sampleRate;let ch=chOf(b);if(K.peak(ch)<1e-4){bad.push(files[i].name);continue}const a=Math.max(0,K.lead(ch,sr)-Math.round(sr*.003)),n=Math.min(ch[0].length-a,Math.round(12*sr));ch=ch.map(d=>{const o=d.slice(a,a+n),fo=Math.min(Math.round(sr*.03),n>>1);for(let k=0;k<fo;k++)o[n-1-k]*=k/fo;return o});
     let e=0;const m=Math.min(n,Math.round(sr*.4));for(let k=0;k<m;k+=2)e+=ch[0][k]**2;P.push({name:files[i].name,ch,sr,det:heard(ch,sr),rms:Math.sqrt(e/(m/2))});secs+=n/sr}catch(x){bad.push(files[i].name)}}
   if(!P.length){imsg('None of the files could be read.');return}
   const L=K.layout(P),pcs=P.map((p,i)=>({...p,...L[i]}));const nm=add&&I?I.name:guessName(files);build(pcs,add&&I?I:null,nm);
   const lost=L.filter(x=>x.lost).length,n=layers(),ks=new Set(L.map(x=>x.m)).size;imsg(`${add?'Added':'Laid out'} ${P.length} recordings: ${ks} notes${n>1?`, ${n} strengths`:''}, ${noteName(Math.min(...L.map(x=>x.m)))} to ${noteName(Math.max(...L.map(x=>x.m)))}.${lost?` ${lost} had no clear note and were put from C4 and up: choose "Its note" for them.`:''}${bad.length?` Could not read ${bad.slice(0,3).join(', ')}${bad.length>3?'…':''}.`:''}${cutOff?` ${cutOff} files were left out: an instrument can hold about 5 minutes of sound.`:''}${I.saved?'':' Try the keys below, then press Save and play it.'}`)}finally{busy=false}}
 const guessName=f=>{const p=(f[0].webkitRelativePath||'').split('/');if(p.length>1)return p[p.length-2].slice(0,40);const a=base(f[0].name),b=base(f[f.length-1].name);let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(0,f.length>1?i:40).replace(/[-_ .#]+$/,'').trim().replace(/^.$/,'')||'My instrument'};
 function build(pcs,to,name){const old=to?to.zones.map(z=>({...z})):[],ob=to?.buf,ch=Math.max(ob?.numberOfChannels||1,...pcs.map(p=>p.ch.length)),sr=api.ctx().sampleRate,o0=ob?ob.length:0,len=o0+pcs.reduce((a,p)=>a+p.ch[0].length,0),b=new AudioBuffer({numberOfChannels:ch,length:len,sampleRate:ob?.sampleRate||sr});
  if(ob)for(let c=0;c<ch;c++)b.copyToChannel(ob.getChannelData(Math.min(c,ob.numberOfChannels-1)),c);let off=o0;const nl=Math.max(1,...old.map(z=>z.vn||1),...pcs.map(p=>p.n)),up=(k,n)=>n<2?nl-1:Math.round(k*(nl-1)/(n-1)),zs=old.map(z=>({...z,vi:up(z.vi||0,z.vn||1),vn:nl,lo:null,hi:null}));zs.forEach(z=>delete z.km);
  const top={};pcs.forEach(p=>top[p.m]=Math.max(top[p.m]||0,p.rms));pcs.forEach(p=>{const n=p.ch[0].length;for(let c=0;c<ch;c++)b.copyToChannel(p.ch[Math.min(c,p.ch.length-1)],c,off);zs.push({off,len:n,o0:off,l0:n,root:p.root,nt:p.m,vi:up(p.k,p.n),vn:nl,lr:clamp(Math.round(p.rms/top[p.m]*1000)/1000,.02,1)});off+=n});
  zs.forEach(z=>{if(z.lo==null)delete z.lo;if(z.hi==null)delete z.hi});K.ranges(zs);b._zones=zs;b._kind='inst';b._smp=1;zs[0].km=K.keymap(zs);I=null;openInst(name,b,false)}
 $('siOpen').onclick=()=>{$('sdFile')._to='new';$('sdFile').click()};$('siAdd').onclick=()=>{if(!I){imsg('Choose an instrument first, or press New from sound files.');return}$('sdFile')._to='add';$('sdFile').click()};
 $('siSave').onclick=()=>{if(!I){imsg('Choose an instrument or load sound files first.');return}const n=$('siNm').value.trim();if(!n){$('siNm').focus();return}const M=api.mine(),b=$('siSave');if(M[n]&&n!==(I.saved?I.name:null)&&!b._sure){b._sure=1;b.textContent=`Replace "${n}"?`;setTimeout(()=>{b._sure=0;b.textContent='Save and play it'},3500);return}b._sure=0;b.textContent='Save and play it';
  let buf=I.buf;if(I.saved&&n!==I.name){buf=new AudioBuffer({numberOfChannels:I.buf.numberOfChannels,length:I.buf.length,sampleRate:I.buf.sampleRate});for(let c=0;c<buf.numberOfChannels;c++)buf.copyToChannel(I.buf.getChannelData(c),c);buf._zones=JSON.parse(JSON.stringify(I.zones));buf._kind='inst';buf._smp=1;flush()} /* a new name = a copy, the old one stays */
  const where=api.useSample($('siOnto').value,buf,null,n);openInst(n,buf,true);imsg(`Saved "${n}". It plays on ${where} now, and it is in every Sound list as "Mine: ${n}".`)};
 /* the map: keys along, strengths up */
 let MP=null;const BLK=[1,3,6,8,10];
 function drawMap(){const h=I?Math.max(120,Math.min(6,layers())*34+78):120,[x,w]=fit($('siMap'),h);MP=null;x.font='11px system-ui,sans-serif';if(!I){x.fillStyle='#8b949e';x.textAlign='center';x.fillText('Drop sound files here: one note per file. They are laid out over the keys by themselves.',w/2,h/2);x.textAlign='left';return}
  const A=clamp(Math.min(...I.zones.map(z=>z.lo))-3,0,108),B=clamp(Math.max(...I.zones.map(z=>z.hi))+4,A+24,128),kw=w/(B-A),n=layers(),kh=52,lh=(h-kh-4)/n;MP={A,B,kw,lh,n,h,kh,w};
  I.zones.forEach((z,i)=>{const sm=I.zones.filter((q,j)=>j!==i&&(q.vi||0)===(z.vi||0)&&q.lo<=z.hi&&q.hi>=z.lo),fr=sm.length&&sm.some((q,j)=>I.zones.indexOf(q)<i),l=(z.lo-A)*kw,r=(z.hi+1-A)*kw,y=(n-1-(z.vi||0))*lh+(fr?lh*.5:0),H=(sm.length?lh*.5:lh)-2;x.fillStyle=COL[i%8]+(i===zi?'':'66');x.fillRect(l+1,y+1,r-l-2,H);if(i===zi){x.strokeStyle='#fff';x.lineWidth=2;x.strokeRect(l+2,y+2,r-l-4,H-2)}x.fillStyle=i===zi?'#111':'#e6edf3';if(r-l>24)x.fillText(noteName(Math.round(z.root))+(z.le>z.ls?' ∞':''),l+5,y+Math.min(15,H-3))});
  const y=h-kh;for(let m=A;m<B;m++){const l=(m-A)*kw,bk=BLK.includes(m%12),dn=KEY?.m===m;x.fillStyle=dn?'#f0b429':bk?'#22272e':'#d0d7de';x.fillRect(l+.5,y,kw-1,bk?kh*.62:kh);if(bk){x.fillStyle='#d0d7de';x.fillRect(l+.5,y+kh*.62,kw-1,kh*.38)}if(m%12===0){x.fillStyle='#24292f';x.fillText(noteName(m),l+2,h-4)}}}
 {const c=$('siMap');let dg=null;const at=e=>{const r=c.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top;return {X,Y,m:clamp(MP.A+Math.floor(X/MP.kw),MP.A,MP.B-1),k:MP.n-1-Math.floor(Y/MP.lh),key:Y>MP.h-MP.kh}};
  const cand=q=>I.zones.map((z,i)=>i).filter(i=>(I.zones[i].vi||0)===q.k&&q.m>=I.zones[i].lo&&q.m<=I.zones[i].hi);
  const edge=q=>{if(q.key)return null;for(const [i,z] of [[zi,zone()],...I.zones.map((z,i)=>[i,z])]){if(!z||(z.vi||0)!==q.k)continue;if(Math.abs(q.X-(z.lo-MP.A)*MP.kw)<5)return [i,'lo'];if(Math.abs(q.X-(z.hi+1-MP.A)*MP.kw)<5)return [i,'hi']}return null};
  c.addEventListener('pointerdown',e=>{if(!MP)return;api.init();const q=at(e);c.setPointerCapture(e.pointerId);if(q.key){play(q.m,.35+.65*clamp((q.Y-(MP.h-MP.kh))/MP.kh,0,1));dg=['key'];return} /* lower down on the key = harder */
   const ed=edge(q);if(ed){zi=ed[0];dg=ed;drawInst();return}const L=cand(q);if(L.length){zi=L[(L.indexOf(zi)+1)%L.length];drawInst();audition()}});
  c.addEventListener('pointermove',e=>{if(!MP)return;const q=at(e);if(!dg){c.style.cursor=q.key?'pointer':edge(q)?'ew-resize':'pointer';return}if(dg[0]==='key'){if(q.m!==KEY?.m)play(q.m,.8);return}const z=I.zones[dg[0]],X=MP.A+Math.round(q.X/MP.kw);if(dg[1]==='lo')z.lo=clamp(X,0,z.hi);else z.hi=clamp(X-1,z.lo,127);drawMap()});
  const end=()=>{if(!dg)return;if(dg[0]==='key')off();else changed();dg=null};c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
  c.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(!I||!d)return;e.preventDefault();const o=I.zones.map((z,i)=>i).sort((a,b)=>I.zones[a].root-I.zones[b].root||(I.zones[a].vi||0)-(I.zones[b].vi||0));zi=o[(o.indexOf(zi)+d+o.length)%o.length];drawInst();audition()})}
 function play(m,v){off();KEY={m,h:api.key(I.buf,m,v)};drawMap()}function off(){KEY?.h?.off();KEY=null;if(I)drawMap()}
 function audition(){const z=zone();if(!z)return;off();const n=z.vn||1,v=n>1?.2+.7*((z.vi||0)+.5)/n:.8,save1=I.zones[0].km;const km={lo:0,hi:127,map:Array.from({length:n},()=>Array(128).fill(zi)),shift:[]};I.zones[0].km=km;let h;try{h=api.key(I.buf,Math.round(z.root),v)}finally{I.zones[0].km=save1;if(!save1)delete I.zones[0].km}KEY={m:Math.round(z.root),h};clearTimeout(audition.t);audition.t=setTimeout(off,z.le>z.ls?2600:1400)} /* exactly this recording, whatever the map says */
 let ZW=null;
 function drawZone(){const [x,w,h]=fit($('siWave'),110),z=zone();ZW=null;if(!z)return;const a0=z.o0??z.off,l0=z.l0??z.len,ch=[I.buf.getChannelData(0)],X=v=>(v-a0)/l0*w,l=X(z.off),r=X(z.off+z.len),col=COL[zi%8];ZW={a0,l0,w};x.fillStyle=col+'22';x.fillRect(l,0,r-l,h);if(z.le>z.ls){x.fillStyle='#3fb95033';x.fillRect(X(z.ls),0,X(z.le)-X(z.ls),h)}wave(x,ch,a0,a0+l0,Math.floor(w),h,i=>i>=l&&i<=r?col:'#57606a');x.fillStyle='#fff';x.fillRect(l,0,2,h);x.fillRect(r-2,0,2,h);if(z.le>z.ls){x.fillStyle='#3fb950';x.fillRect(X(z.ls),0,2,h);x.fillRect(X(z.le)-2,0,2,h);x.font='11px system-ui,sans-serif';x.fillText('loop',X(z.ls)+5,12)}}
 {const c=$('siWave');let dg=null;const at=e=>{const r=c.getBoundingClientRect();return ZW.a0+clamp((e.clientX-r.left)/r.width,0,1)*ZW.l0};const near=v=>{const z=zone(),g=ZW.l0*.015,L=[['ls',z.ls],['le',z.le],['a',z.off],['b',z.off+z.len]].filter(q=>q[1]!=null&&(q[0][0]!=='l'||z.le>z.ls)).map(q=>[q[0],Math.abs(q[1]-v)]).sort((p,q)=>p[1]-q[1]);return L[0]&&L[0][1]<g?L[0][0]:null};
  c.addEventListener('pointerdown',e=>{if(!ZW)return;dg=near(at(e));if(dg)c.setPointerCapture(e.pointerId);else audition()});
  c.addEventListener('pointermove',e=>{if(!ZW)return;if(!dg){c.style.cursor=near(at(e))?'ew-resize':'pointer';return}const z=zone(),d=I.buf.getChannelData(0),v=K.zero(d,at(e),300),end=z.off+z.len,m=Math.round(I.buf.sampleRate*.03);if(dg==='a'){const a=clamp(v,ZW.a0,(z.le>z.ls?z.ls:end)-m);z.len=end-a;z.off=a}else if(dg==='b')z.len=clamp(v,(z.le>z.ls?z.le:z.off+m),ZW.a0+ZW.l0)-z.off;else if(dg==='ls')z.ls=clamp(v,z.off+1,z.le-m);else z.le=clamp(v,z.ls+m,end);drawZone()});
  const end=()=>{if(!dg)return;dg=null;changed();audition()};c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end)}
 function drawInst(){drawMap();drawZone();const z=zone(),n=layers();sec.querySelectorAll('#sdInst .bar :is(input,select,button)').forEach(e=>{if(!['siPick','siOpen','siNm','siOnto'].includes(e.id))e.disabled=!z});if(!z){$('siZone').textContent='';return}
  const r=Math.round(z.root);$('siRoot').value=r;$('siFine').value=Math.round((r-z.root)*100);$('siFineO').textContent=`${Math.round((r-z.root)*100)} cents`;$('siLo').value=z.lo;$('siHi').value=z.hi;$('siGain').value=z.gain||0;$('siGainO').textContent=`${z.gain||0} dB`;
  $('siLay').innerHTML=Array.from({length:Math.min(8,n+1)},(_,k)=>`<option value="${k}">${k<n?n===1?'All':k===0?'Softest':k===n-1?'Hardest':'Layer '+(k+1):'New, harder layer'}</option>`).join('');$('siLay').value=z.vi||0;const lp=z.le>z.ls;$('siXfL').hidden=$('siNoLoop').hidden=!lp;$('siXf').value=Math.round((z.xf||0)/I.buf.sampleRate*1000);$('siXfO').textContent=$('siXf').value+' ms';
  $('siZone').textContent=`${zi+1} of ${I.zones.length} · ${noteName(r)} · ${(z.len/I.buf.sampleRate).toFixed(1)} s${lp?' · holds as long as the key is down':''}`}
 const zset=(id,ev,f,aud=1)=>{$(id)[ev]=e=>{const z=zone();if(!z)return;f(z,+e.target.value);changed();if(aud){clearTimeout(zset.t);zset.t=setTimeout(audition,180)}}};
 zset('siRoot','onchange',(z,v)=>{z.root=v+(z.root-Math.round(z.root));z.nt=v});zset('siFine','oninput',(z,v)=>{z.root=Math.round((Math.round(z.root)-v/100)*100)/100});zset('siGain','oninput',(z,v)=>{z.gain=v});
 zset('siLo','onchange',(z,v)=>{z.lo=v;z.hi=Math.max(z.hi,v)},0);zset('siHi','onchange',(z,v)=>{z.hi=v;z.lo=Math.min(z.lo,v)},0);zset('siXf','oninput',(z,v)=>{z.xf=Math.round(v/1000*I.buf.sampleRate)});
 $('siLay').onchange=e=>{const z=zone(),n=layers(),v=+e.target.value;z.vi=v;const used=[...new Set(I.zones.map(q=>q.vi||0))].sort((a,b)=>a-b);I.zones.forEach(q=>{q.vi=used.indexOf(q.vi||0);q.vn=used.length});if(z.lr==null)I.zones.forEach(q=>{if(q.lr==null)q.lr=1});changed();audition()}; /* empty layers close up */
 $('siAuto').onclick=()=>{I.zones.forEach(z=>{delete z.lo;delete z.hi});K.ranges(I.zones);changed();imsg('The recordings are spread over the keys again.')};
 $('siHearPitch').onclick=()=>{const z=zone(),ch=[I.buf.getChannelData(0).slice(z.off,z.off+z.len)],d=heard(ch,I.buf.sampleRate);if(d==null){imsg('No clear pitch was heard in this recording.');return}z.root=Math.round(d*100)/100;z.nt=Math.round(d);changed();audition();imsg(`Heard ${noteName(Math.round(d))}, ${Math.round((d-Math.round(d))*100)} cents off. "Lay out all keys again" moves it to its keys.`)};
 function loopOf(z){const sr=I.buf.sampleRate,L=K.findLoop(I.buf.getChannelData(0).subarray(z.off,z.off+z.len),sr,z.root);if(!L||L.q<.8)return false;z.ls=z.off+L.ls;z.le=z.off+L.le;z.xf=L.xf;return true}
 $('siLoop').onclick=()=>{if(loopOf(zone())){changed();audition();imsg('Found a loop: the green part repeats while the key is held. Drag its edges to move it. A plucked or struck note will hold like an organ.')}else imsg('This recording has no part steady enough to loop. Longer held notes work best.')};
 $('siLoopAll').onclick=async()=>{let n=0;imsg('Finding loops…');await new Promise(r=>setTimeout(r,20));for(const z of I.zones)if(loopOf(z))n++;changed();imsg(`Found loops in ${n} of ${I.zones.length} recordings.`)};
 $('siNoLoop').onclick=()=>{const z=zone();delete z.ls;delete z.le;delete z.xf;changed();audition()};
 $('siDel').onclick=()=>{if(I.zones.length<2){imsg('An instrument needs at least one recording.');return}I.zones.splice(zi,1);zi=Math.min(zi,I.zones.length-1);changed();imsg('Removed from the instrument. "Undo my changes" brings it back.')};

 function show(){sec.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('on',b.dataset.view===view);b.setAttribute('aria-pressed',b.dataset.view===view)});$('sdPads').hidden=view!=='pads';$('sdInst').hidden=view!=='inst';if(view==='pads'){draw();barsOf();loadAll()}else{hearOff();instList();drawInst()}}
 let tries=0;(function put1(){const cs=document.querySelector('.case'),rec=document.querySelector('[data-mod=rec]');if(!cs||!rec||!window.__addTab){if(tries++<200)setTimeout(put1,100);return}
  rec.after(sec);window.__addTab('sampler','Sampler',sec,'Sampler: play your own sounds on pads, cut loops into pieces that follow the tempo, build and edit instruments');show();
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-tab="sampler"]'))setTimeout(show,0)});let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(shown())view==='pads'?drawWave():drawInst()},150)});if(api.S().smp?.on)loadAll()})();
 window.__sampler={drop,instFiles,tap,state:()=>({sel,bank,own:!!OWN,voices:VO.size,srcs:Object.keys(SRC).length,inst:I&&{name:I.name,saved:I.saved,zones:JSON.parse(JSON.stringify(I.zones)),n:I.zones.length}}),bus:()=>BUS,fx:()=>FX}; /* test hook */
 return {step,stopped:quiet}}
