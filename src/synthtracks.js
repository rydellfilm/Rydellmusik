// Synth tracks: four sequencer tracks, each with its own synth, notes and chords, beside the drum machine
// (Dary, Dec 21 2026, picked "Syntspår i sequencern": "Fyra spår med varsin synt, egna mönster och ackord, bredvid trummaskinen. Rattar kan låsas per steg").
// Part of the hand-picked synth island (tools/no-synth-check.mjs, part 9): it starts off every time the app opens and plays only after Dary
// switches it on (or opens a song saved with it on). Genres, styles, presets, songs and the band can never start it or pick its sounds.
// Sounds: the same list as the band parts' Synth switch (src/bandsynth.js), one engine per track, so the keyboard's own panels are never touched.
import {initBandSynth,CATALOG,PFX} from './bandsynth.js';
import {knob,bindPanel} from './vsynth.js';
import {makeBake} from './synthbake.js';
import {ALONE,PARTS} from './rig.js';
import './synthtracks.css';

const LS='pulse16synthtracks',NT=4,NPAT=8,PAGE=16,MAXLEN=64;
const NN=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'],nn=m=>NN[((m%12)+12)%12]+(Math.floor(m/12)-1);
const FIRST=['obx:Deep bass (4-pole)','juno:Juno-106 string machine','obx:Big poly stab','polyd:Fat 3-osc lead'].map(x=>PFX+x);
const RATES=[[1,'1/16'],[2,'1/8'],[4,'1/4'],[8,'1/2']],VEL=[0,.45,.78,1]; /* 1 soft, 2 normal, 3 accent */
const clone=o=>JSON.parse(JSON.stringify(o)),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));

/* The six knobs work the same on every synth: how far from the sound as it was made, -1..1. They become the engine's own parameters here.
   d = what the engine uses when the sound says nothing. */
export const KN=[['cut','Bright','Opens or closes the filter'],['res','Resonance','Emphasis at the filter'],['env','Filter sweep','How far each note opens the filter'],['dec','Decay','How long the start of each note takes to fall'],['att','Attack','Slower or faster start of each note'],['rel','Release','How long a note rings after it ends']];
export function knobParams(p,o){const ic='rvMix' in p||'sawL' in p||'synL' in p||'fmL' in p,g=(k,d)=>p[k]??d,q={};
 q.cut=cl(g('cut',.6)+o.cut*.45);
 if(ic){q.res=cl(g('res',.1)+o.res*.6,0,.95);q.env=cl(g('env',2)+o.env*3,0,5)}else{q.emph=cl(g('emph',.1)+o.res*.6,0,.95);q.cont=cl(g('cont',.3)+o.env*.6)}
 q.ad=cl(g('ad',ic?.5:.4)+o.dec*.35);q.fd=cl(g('fd',ic?.5:.4)+o.dec*.35);q.aa=cl(g('aa',ic?.01:0)+o.att*.6);
 if(ic)q.ar=cl(g('ar',.4)+o.rel*.4);
 else{const ds=g('dsw',1);if(o.rel){q.dsw=2;q.ar=cl((ds===2?g('ar',.2):ds?g('ad',.4):.226)+o.rel*.4)}else{q.dsw=ds;q.ar=g('ar',.2)}} /* a sound without its own release time gets one when the knob is turned */
 return q}

const newTr=(i=0)=>({len:16,rate:1,st:Array(16).fill(null)}),newPat=()=>({tr:Array.from({length:NT},(_,i)=>newTr(i))});
const newT=()=>({v:1,on:0,pat:0,sel:0,vol:.8,pats:Array.from({length:NPAT},newPat),trk:FIRST.map(snd=>({snd,mute:0,solo:0,lvl:.8,k:{}}))});
/* a saved state, made safe: anything odd becomes an empty step instead of an error while playing */
export function fixT(s){const T=newT();if(!s||s.v!==1)return T;
 T.pat=cl(s.pat|0,0,NPAT-1);T.sel=cl(s.sel|0,0,NT-1);if(Number.isFinite(s.vol))T.vol=cl(s.vol);
 T.trk.forEach((t,i)=>{const x=s.trk?.[i];if(!x)return;if(typeof x.snd==='string')t.snd=x.snd;t.mute=x.mute?1:0;t.solo=x.solo?1:0;if(Number.isFinite(x.lvl))t.lvl=cl(x.lvl);for(const [k] of KN)if(Number.isFinite(x.k?.[k]))t.k[k]=cl(x.k[k],-1,1)});
 T.pats.forEach((P,p)=>P.tr.forEach((t,i)=>{const x=s.pats?.[p]?.tr?.[i];if(!x||!Array.isArray(x.st))return;t.len=cl(x.len|0,1,MAXLEN);t.rate=RATES.some(r=>r[0]===x.rate)?x.rate:1;
  t.st=Array.from({length:Math.max(16,Math.ceil(t.len/16)*16,Math.min(MAXLEN,x.st.length))},(_,j)=>{const e=x.st[j],n=(Array.isArray(e?.n)?e.n:[]).filter(m=>Number.isInteger(m)&&m>=12&&m<=108).slice(0,8);if(!n.length)return null;
   const o={n,d:cl(e.d|0,1,MAXLEN),v:cl(e.v|0,1,3)},lk={};for(const [k] of KN)if(Number.isFinite(e.lk?.[k]))lk[k]=cl(e.lk[k],-1,1);if(Object.keys(lk).length)o.lk=lk;return o})}));
 return T}

/* an example in the song's own key: bass, held chords, off-beat stabs and a small melody over four bars */
export function example(key=9,minor=true){const deg=minor?[[0,3,7],[8,12,15],[3,7,10],[10,14,17]]:[[0,4,7],[7,11,14],[9,12,16],[5,9,12]],P=newPat(),B=36+(key>7?key-12:key),C=48+(key>7?key-12:key); /* minor: i VI III VII, major: I V vi IV */
 const fold=(m,lo)=>{while(m>=lo+12)m-=12;while(m<lo)m+=12;return m};
 Object.assign(P.tr[0],{len:32,rate:2,st:Array.from({length:32},(_,i)=>{const r=fold(B+deg[i>>3][0],31),k=i%8;return k===1||k===5?null:{n:[k===7?r+12:r],d:1,v:k===0?3:2,...(k===7?{lk:{cut:.35}}:{})}})});
 Object.assign(P.tr[1],{len:16,rate:4,st:Array.from({length:16},(_,i)=>i%4?null:{n:deg[i>>2].map(x=>fold(C+x,53)).sort((a,b)=>a-b),d:4,v:1})});
 Object.assign(P.tr[2],{len:32,rate:2,st:Array.from({length:32},(_,i)=>i%8===3||i%8===6?{n:deg[i>>3].map(x=>fold(C+x,60)).sort((a,b)=>a-b),d:1,v:i%8===3?2:1}:null)});
 const mel=[0,null,null,2,null,1,null,null];Object.assign(P.tr[3],{len:32,rate:2,st:Array.from({length:32},(_,i)=>{const x=mel[i%8];return x==null||i>>3===3&&i%8>3?null:{n:[fold(C+deg[i>>3][x],69)],d:x===2?2:3,v:2,...(i%8===5?{lk:{cut:.4,res:.25}}:{})}})});
 return P}

export function initSynthTracks(api){
 const box=document.getElementById('stkBody');if(!box)return null;
 let T;try{T=fixT(JSON.parse(localStorage.getItem(LS)||'null'))}catch(e){T=newT()}
 T.on=0; /* always starts off: the synth tracks play only after Dary switches them on by hand */
 let tm=0;const save=()=>{prebake();clearTimeout(tm);tm=setTimeout(()=>{try{const {on,...r}=T;localStorage.setItem(LS,JSON.stringify(r))}catch(e){}},300)};
 const TR=[],ID=i=>'strk'+(i+1);let page=0,step=-1,next=-1,local=null,timer=0,done=-1,wasPlaying=false,rec=-1,recT=0,BS=null;
 const pat=()=>T.pats[T.pat],tr=(i=T.sel)=>pat().tr[i],lvl=i=>(T.trk[i].lvl/.8)**2*(T.vol/.8)**2;

 /* ---------- sound: one engine per track, each on its own mixer channel ---------- */
 const strips=()=>{const ac=api.ctx();if(!ac)return false;if(TR.length)return true;
  for(let i=0;i<NT;i++){const g=ac.createGain();g.gain.value=lvl(i);TR.push(g);let ok=false;try{const M=window.__mixer;if(M?.addStrip){M.addStrip({id:ID(i),name:'Synth track '+(i+1),node:g,dest:api.out(),group:'Synth tracks'});ok=true}}catch(e){console.warn('Synth tracks mixer',e)}if(!ok)g.connect(api.out())}
  return true};
 BS=initBandSynth({...api,dest:i=>TR[i],pick:i=>T.trk[i].snd,role:()=>'track'});
 const levels=()=>{const ac=api.ctx();TR.forEach((g,i)=>g.gain.setTargetAtTime(lvl(i),ac.currentTime,.02))};
 const mixVis=()=>{const o=window.__mixOff=window.__mixOff||new Set();T.on?o.delete('Synth tracks'):o.add('Synth tracks');window.__mixer?.rebuild?.()};setTimeout(mixVis,0); /* its channels show only while it is on */
 const audible=i=>{const s=T.trk.some(t=>t.solo);return s?!!T.trk[i].solo:!T.trk[i].mute};
 const knobsAt=(i,lk)=>{const o={};for(const [k] of KN)o[k]=lk?.[k]??T.trk[i].k[k]??0;return o};
 const poly=i=>T.pats.some(P=>P.tr[i].st.some(s=>s?.n.length>1)); /* a track with a chord anywhere is polyphonic all the time, so its sound never changes in the middle */
 let POLY=[];const rePoly=()=>{POLY=T.trk.map((_,i)=>poly(i)?1:0)};rePoly();
 const BK=makeBake(api),RING=new Set(),LASTB=[]; /* notes made ahead, the ones sounding now, and each track's latest (a mono synth's new note ends it) */
 const what=(i,s,dur)=>{const x=BS.raw(i,T.trk[i].snd,POLY[i]);if(!x)return null;return {x,k:knobParams(x.p,knobsAt(i,s.lk)),n:s.n.map(m=>m+x.oct),v:VEL[s.v]*(s.n.length>2?.75:1),d:Math.max(.03,dur)}};
 const cut=(e,t)=>{try{e.g.gain.setTargetAtTime(0,t,.004);e.s.stop(t+.04)}catch(x){}};
 const play=(i,s,t,dur)=>{const w=what(i,s,dur);if(!w)return;const {x,k,n,v,d}=w,b=BK.get(x.ic,{...x.p,...k},n,v,d);
  if(x.p.mode!==2&&LASTB[i])cut(LASTB[i],t);LASTB[i]=null;
  if(b){const ac=api.ctx(),src=ac.createBufferSource(),g=ac.createGain(),e={s:src,g};src.buffer=b;g.gain.value=x.p.vol??1;src.connect(g);g.connect(TR[i]);src.onended=()=>{try{g.disconnect()}catch(z){}RING.delete(e)};src.start(t);RING.add(e);LASTB[i]=e;return}
  x.y.at(t,k); /* live: the knobs of this step, on the sample its notes start: a lock ends at the track's next note */
  x.y.play(n,t,v).off(t+d)};
 const hush=()=>{const ac=api.ctx();if(ac)RING.forEach(e=>cut(e,ac.currentTime));LASTB.length=0;BS.stop()};
 /* every note of the pattern is ordered as soon as something changed, so most are ready before they are due */
 let bt=0;const prebake=()=>{clearTimeout(bt);bt=setTimeout(()=>{if(!T.on||!TR.length)return;const g=api.grid?.(),sd=g?.playing&&g.sd>0?g.sd:60/(api.bpm()||120)/4;
  for(const P of new Set([pat(),T.pats[next>=0?next:T.pat]]))P.tr.forEach((q,i)=>{if(!audible(i))return;for(let j=0;j<q.len;j++){const s=q.st[j];if(!s)continue;const w=what(i,s,s.d*q.rate*sd*.92);if(w)BK.get(w.x.ic,{...w.x.p,...w.k},w.n,w.v,w.d)}})},250)};
 const liveKnobs=i=>{const x=TR.length&&BS.raw(i,T.trk[i].snd,POLY[i]);if(x)x.y.set(knobParams(x.p,knobsAt(i)))};
 const ensure=()=>{api.init?.();api.ctx()?.resume?.();if(strips())T.trk.forEach((t,i)=>BS.load(i,t.snd))};

 /* ---------- sequencer: the band's grid, or a clock shared with the drum machine when the band is stopped ---------- */
 const swingOff=(p,sd)=>{const s=api.swing?.()||{sw:50,res:16};return s.res===8?(p%4===2?4*sd*s.sw/100-2*sd:0):(p%2===1?2*sd*s.sw/100-sd:0)};
 const playStep=(p,t,sd)=>{if(next>=0&&p%(api.bar?.()||16)===0){T.pat=next;next=-1;step=-1;save();queueMicrotask(render)}
  const P=pat();for(let i=0;i<NT;i++){const q=P.tr[i];if(p%q.rate)continue;const s=(p/q.rate)%q.len,e=q.st[s];if(e&&audible(i))play(i,e,t,e.d*q.rate*sd*.92)}
  if(p%64===0)prebake(); /* a new tempo makes new lengths */
  setTimeout(()=>mark(p),Math.max(0,(t-api.ctx().currentTime)*1000))};
 const tick=()=>{const ac=api.ctx();if(!ac||!TR.length)return;const g=api.grid?.(),now=ac.currentTime;
  if(g&&g.playing&&g.sd>0){if(local){local=null;updPlay()}if(!T.on){done=-1;return}
   if(!wasPlaying){done=-1;wasPlaying=true}
   const exp=Math.ceil(g.pos-(g.t-now)/g.sd-.001);if(done<0||done<exp-2||done>exp+24)done=exp-1;
   while(true){const p=done+1,t=g.t+(p-g.pos)*g.sd;if(t>now+.16+(window.__p16?.ahead?.extra()||0))break;done=p;const tt=t+swingOff(p,g.sd);if(p>=0&&tt>=now-.01)playStep(p,Math.max(tt,now),g.sd)}
   return}
  if(wasPlaying){wasPlaying=false;if(!local)hush()}done=-1;
  if(!local){stopTimer();mark(-1);return}
  const sd=60/(api.bpm()||120)/4;while(local.t<now+.16){const tt=local.t+swingOff(local.p,sd);if(tt>=now-.01)playStep(local.p,Math.max(tt,now),sd);local.p++;local.t+=sd}};
 setTimeout(()=>window.__p16?.ahead?.on(()=>{if(T.on&&timer)tick()}));
 const startTimer=()=>{if(!timer){timer=setInterval(tick,25);tick()}},stopTimer=()=>{if(timer&&!local&&!T.on){clearInterval(timer);timer=0}};
 const bandOn=()=>!!api.grid?.()?.playing;
 const stopAlone=()=>{local=null;updPlay();hush();stopTimer();mark(-1)};
 const startAlone=c=>{ensure();if(!T.on)setOn(1);local=c;updPlay();startTimer()};
 ALONE.reg('tracks',{on:()=>!!T.on,clock:()=>local,start:startAlone,stop:stopAlone});
 function setOn(on){T.on=on?1:0;setTimeout(mixVis,0);const b=$('stkOn');b.textContent=on?'On':'Off';b.classList.toggle('on',!!on);b.setAttribute('aria-pressed',String(!!on));
  if(on){ensure();if(!local&&!bandOn()){const c=ALONE.clock('tracks');if(c)local=c}updPlay();startTimer();prebake()}else{if(local||wasPlaying)hush();local=null;next=-1;rec=-1;updPlay();stopTimer();mark(-1);render()}}

 /* ---------- undo: every change of notes, sounds or knobs is a step; one knob turn counts as one ---------- */
 const UN=[];let unT=0,unK='';const mem=(k='')=>{const now=Date.now();if(k&&k===unK&&now-unT<800){unT=now;return}unT=now;unK=k;UN.push(JSON.stringify({pats:T.pats,trk:T.trk}));if(UN.length>40)UN.shift();const u=$('stkUndo');if(u)u.disabled=false};

 /* ---------- panel ---------- */
 box.className='mb vd stk';
 const NOTE='Click an empty step to add a note. Click a step to change it below. Right-click clears it.';
 box.innerHTML=`<div class="vs-panel vd-panel stk-panel"><div class="vs-head"><button type="button" class="btn vd-on" id="stkOn" aria-pressed="false" title="Switch the synth tracks on: they play in time with the band. They start off every time the app opens">Off</button><button type="button" class="btn" id="stkPlay" title="Play without the band. The drum machine plays along when it is on. When the band starts, both follow the band">▶ Play alone</button>
   <span class="vs-name">Synth tracks</span><span class="vs-sub">4 tracks · own synth, notes and chords · knob locks per step</span><span class="vs-sp"></span>
   <button type="button" class="btn sm" id="stkEx" title="Fill this pattern with an example in the song's key: bass, chords, stabs and a melody. Undo brings back what was there">Load an example</button><button type="button" class="btn sm" id="stkClr" title="Empty all four tracks of this pattern. Undo brings them back">Clear pattern</button><button type="button" class="btn sm" id="stkUndo" disabled title="Undo the last change in the synth tracks">Undo</button></div>
  <div class="vd-top"><div class="vd-pats" role="group" aria-label="Pattern">${'ABCDEFGH'.split('').map((c,i)=>`<button type="button" data-stkp="${i}" title="Pattern ${c}, all four tracks. While playing it changes at the next bar">${c}</button>`).join('')}</div>
   <button type="button" class="btn sm" id="stkCopy" title="Copy this pattern to the next empty one and go there">Copy to next empty</button><div class="stk-pages" id="stkPages" role="group" aria-label="Steps shown"></div><span class="vd-help">${NOTE}</span><span class="vs-sp"></span><div class="vd-gk">${knob('vol','Volume',{def:.8,big:true})}</div></div>
  <div class="vd-seq" id="stkSeq"></div>
  <div class="stk-ed"><div class="vs-sec stk-step" id="stkStep"></div><div class="vs-sec" id="stkKn"><h4 id="stkKnT"></h4><div class="vs-line">${KN.map(([k,l,t])=>knob(k,l,{min:-1,max:1,def:0,title:t+'. 0 = as the sound was made. Double-click = 0'})).join('')}${knob('lvl','Level',{def:.8})}</div><p class="vs-note" id="stkKnN"></p></div></div>
  <p class="edited vd-msg" id="stkMsg" role="status"></p></div>`;
 function $(id){return box.querySelector('#'+id)}
 const msg=t=>{$('stkMsg').textContent=t},seqEl=$('stkSeq'),stepEl=$('stkStep');
 const cur=()=>step>=0?tr().st[step]:null;
 const get=k=>k==='vol'?T.vol:k==='lvl'?T.trk[T.sel].lvl:cur()?.lk?.[k]??T.trk[T.sel].k[k]??0;
 const set=(k,v)=>{if(k==='vol'){T.vol=v;levels();save();return}mem('k'+k+T.sel+':'+step);
  if(k==='lvl'){T.trk[T.sel].lvl=v;levels()}else if(cur()){(cur().lk||={})[k]=v;renderSeq();knT()}else{T.trk[T.sel].k[k]=v;liveKnobs(T.sel)}save()};
 const pm=v=>(v>0?'+':'')+Math.round(v*10*10)/10,pc=v=>Math.round(v*100)+'%',fmt={vol:pc,lvl:pc};KN.forEach(([k])=>fmt[k]=pm);
 const refresh=bindPanel(box.querySelector('.stk-panel'),get,set,fmt);
 const opts=v=>{const by=new Map();for(const [val,n] of BS.options()){const c=window.__synCat?.(val)||'Synths';if(!by.has(c))by.set(c,[]);by.get(c).push([val,n])}
  return (BS.has(v)?'':`<option value="${esc(v)}" selected>Deleted sound: pick a new one</option>`)+[...by].sort((a,b)=>a[0]<b[0]?-1:1).map(([c,l])=>`<optgroup label="${esc(c)}">${l.sort((a,b)=>a[1]<b[1]?-1:1).map(([x,n])=>`<option value="${esc(x)}"${x===v?' selected':''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')};
 const LEN=[...Array(16)].map((_,i)=>i+1).concat([24,32,48,64]);
 const lab=s=>nn(Math.min(...s.n))+(s.n.length>1?'+'+(s.n.length-1):'');
 const aria=(i,j,s)=>`Track ${i+1} step ${j+1}: ${s?s.n.map(nn).join(' ')+`, ${s.d} step${s.d>1?'s':''}`+(s.v===3?', accent':s.v===1?', soft':'')+(s.lk?', knobs locked':''):'empty'}`;
 function renderSeq(){const P=pat();
  /* the rows are built once and then only updated: a sound list that is open, or a step with the keyboard focus, stays */
  if(!seqEl.firstElementChild)seqEl.innerHTML=T.trk.map((_,i)=>`<div class="vd-row stk-row" data-row="${i}"><button type="button" class="vd-part" data-stkt="${i}" title="Pick this track: its knobs and steps show below">Track ${i+1}</button><select data-stks="${i}" aria-label="Sound of track ${i+1}"></select><button type="button" class="vd-m" data-stkm="${i}" title="Mute this track">M</button><button type="button" class="vd-m stk-s" data-stko="${i}" title="Solo: hear only this track">S</button>
   <select data-stkr="${i}" aria-label="Step length of track ${i+1}" title="How long one step is">${RATES.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select><select data-stkl="${i}" aria-label="Number of steps, track ${i+1}" title="Number of steps before the track starts over">${LEN.map(n=>`<option value="${n}">${n} steps</option>`).join('')}</select><button type="button" class="btn sm" data-stkd="${i}" title="Double the length: the steps are repeated once, so you can vary the second half">×2</button>
   <div class="vd-steps stk-steps">${[...Array(PAGE)].map((_,k)=>`<button type="button" class="vd-st${k%4===0?' q':''}" data-k="" data-stkc="${i}:${k}"></button>`).join('')}</div></div>`).join('');
  seqEl.querySelectorAll('.stk-row').forEach((r,i)=>{const q=P.tr[i],k=T.trk[i];r.classList.toggle('sel',i===T.sel);const m=r.querySelector('[data-stkm]'),s=r.querySelector('[data-stko]');m.classList.toggle('on',!!k.mute);m.setAttribute('aria-pressed',String(!!k.mute));s.classList.toggle('on',!!k.solo);s.setAttribute('aria-pressed',String(!!k.solo));
   r.querySelector('[data-stkr]').value=String(q.rate);const l=r.querySelector('[data-stkl]');if(![...l.options].some(o=>+o.value===q.len))l.add(new Option(q.len+' steps',q.len));l.value=String(q.len);r.querySelector('[data-stkd]').disabled=q.len*2>MAXLEN;
   let held=0;for(let j=0;j<page*PAGE;j++)if(q.st[j])held=j+q.st[j].d;
   r.querySelectorAll('[data-stkc]').forEach((b,k2)=>{const j=page*PAGE+k2,e=q.st[j];b.className='vd-st'+(k2%4===0?' q':'')+(e?e.v===3?' acc':e.v===1?' gh':' on':j<held&&j<q.len?' hold':'')+(j>=q.len?' out':'')+(e?.lk?' lk':'')+(i===T.sel&&j===step?' ed':'')+(i===T.sel&&j===rec?' stk-rec':'');if(e)held=j+e.d;const tx=e?lab(e):'';if(b.textContent!==tx)b.textContent=tx;const a=aria(i,j,e);if(b.getAttribute('aria-label')!==a){b.setAttribute('aria-label',a);b.title=a}})});
  box.querySelectorAll('[data-stkp]').forEach((b,i)=>{b.classList.toggle('on',i===T.pat);b.classList.toggle('next',i===next);b.setAttribute('aria-pressed',String(i===T.pat));b.classList.toggle('has',T.pats[i].tr.some(q=>q.st.some(Boolean)))});
  const np=Math.max(1,...P.tr.map(q=>Math.ceil(q.len/PAGE))),pg=$('stkPages');if(page>=np)page=0;pg.hidden=np<2;const h=[...Array(np)].map((_,i)=>`<button type="button" data-stkg="${i}" class="${i===page?'on':''}" aria-pressed="${i===page}" title="Show steps ${i*PAGE+1} to ${(i+1)*PAGE}">${i*PAGE+1}–${(i+1)*PAGE}</button>`).join('');if(pg.innerHTML!==h)pg.innerHTML=h}
 const sounds=()=>seqEl.querySelectorAll('[data-stks]').forEach((s,i)=>{const h=opts(T.trk[i].snd);if(s._h!==h){s.innerHTML=h;s._h=h}s.value=T.trk[i].snd});
 const knT=()=>{const c=cur(),n=c?.lk?Object.keys(c.lk).length:0;$('stkKnT').textContent=c?`Knobs: step ${step+1} only`:`Knobs: track ${T.sel+1}`;$('stkKnN').innerHTML=c?`Turn a knob to lock it on this step (Level is for the whole track). ${n?`<button type="button" class="btn sm" id="stkUnl">Remove ${n} lock${n>1?'s':''}</button>`:''}`:'These change the whole track. Select a step to change the knobs for that step only.';
  box.querySelectorAll('#stkKn .vs-k').forEach(k=>k.classList.toggle('stk-lk',!!c?.lk&&k.dataset.k in c.lk))};
 let low=48;const BLACK=new Set([1,3,6,8,10]);
 function renderStep(){const c=cur(),w=[];for(let m=low;m<low+25;m++)w.push(m);const on=new Set(c?.n||[]);let x=0;
  const keys=w.map(m=>{const b=BLACK.has(m%12),h=`<button type="button" class="stk-key${b?' b':''}${on.has(m)?' on':''}" data-stkn="${m}" style="left:${(b?x-.3:x)*100/15}%" aria-pressed="${on.has(m)}" aria-label="${nn(m)}">${m%12===0?nn(m):''}</button>`;if(!b)x++;return h}).join('');
  stepEl.innerHTML=`<h4>${c?`Track ${T.sel+1}, step ${step+1}: ${c.n.slice().sort((a,b)=>a-b).map(nn).join(' ')}`:`Track ${T.sel+1}: no step selected`}</h4>
   <div class="stk-line"><button type="button" class="btn sm" data-stko8="-12" title="Show lower keys" aria-label="Lower keys">◀</button><div class="stk-keys" role="group" aria-label="Notes of the step">${keys}</div><button type="button" class="btn sm" data-stko8="12" title="Show higher keys" aria-label="Higher keys">▶</button></div>
   <div class="stk-line"><button type="button" class="btn sm${rec>=0?' on':''}" id="stkRec" aria-pressed="${rec>=0}" title="Play the Keyboard or a MIDI keyboard: each key or chord fills the next step">${rec>=0?'■ Stop recording':'Record steps'}</button>${rec>=0?'<button type="button" class="btn sm" id="stkRest" title="Leave this step empty and go to the next">Rest</button>':''}
   ${c?`<label class="ctl inl"><span>Length</span><select id="stkD" aria-label="Length of the note in steps">${[...new Set([1,2,3,4,6,8,12,16,32,c.d])].sort((a,b)=>a-b).map(n=>`<option${n===c.d?' selected':''} value="${n}">${n} step${n>1?'s':''}</option>`).join('')}</select></label><span class="vd-sl" role="group" aria-label="Loudness">${[[1,'Soft'],[2,'Normal'],[3,'Accent']].map(([v,l])=>`<button type="button" data-stkv="${v}" class="${c.v===v?'on':''}" aria-pressed="${c.v===v}">${l}</button>`).join('')}</span><span class="vd-sl" role="group" aria-label="Chord on the lowest note">${[['','1 note'],['0,3,7','Minor'],['0,4,7','Major'],['0,3,7,10','m7'],['0,4,7,10','7'],['0,7','5']].map(([v,l])=>`<button type="button" data-stkq="${v}" title="${v?'Build this chord on the lowest note':'Keep only the lowest note'}">${l}</button>`).join('')}</span><button type="button" class="btn sm" id="stkDel">Clear step</button><button type="button" class="btn sm" id="stkDone">Done</button>`:'<span class="vs-note">Select a step, then click keys to add or remove its notes. Several keys make a chord.</span>'}</div>`;
  if(c)stepEl.querySelector('.stk-keys').classList.add('act')}
 const render=()=>{renderSeq();sounds();renderStep();knT();refresh()};
 const paint=()=>{rePoly();renderSeq();renderStep();knT();refresh();save()};
 const updPlay=()=>{const b=$('stkPlay');b.textContent=local?'■ Stop':'▶ Play alone';b.classList.toggle('on',!!local)};
 let marks=[];const mark=p=>{marks.forEach(b=>b.classList.remove('cur'));marks=[];if(p<0||!box.offsetParent)return;const P=pat();P.tr.forEach((q,i)=>{const s=Math.floor(p/q.rate)%q.len-page*PAGE;if(s<0||s>=PAGE)return;const b=seqEl.children[i]?.querySelectorAll('[data-stkc]')[s];if(b){b.classList.add('cur');marks.push(b)}})};
 const hear=(i,s)=>{if(bandOn()||local)return;ensure();const ac=api.ctx();if(ac)play(i,s,ac.currentTime+.03,.35)};
 const view=()=>{const c=cur();if(c){const m=Math.min(...c.n);if(m<low||Math.max(...c.n)>low+24)low=cl(Math.floor(m/12)*12,12,84)}};
 const pick=(i,j)=>{T.sel=i;step=j;page=j>=0?Math.floor(j/PAGE):page;view()};
 const lastNote=i=>{const q=tr(i);for(let k=0;k<q.st.length;k++){const e=q.st[(step>=0&&i===T.sel?step+q.st.length-1-k:q.st.length-1-k)%q.st.length];if(e)return e.n.slice()}const k=api.keyInfo?.(),r=((+k?.key||0)%12+12)%12;return [(i===0?36:60)+(r>7?r-12:r)]};
 const wipe=(i,j)=>{if(!tr(i).st[j])return;mem();tr(i).st[j]=null;if(i===T.sel&&j===step)step=-1;paint()};
 const setNotes=n=>{const c=cur();n=[...new Set(n)].filter(m=>m>=12&&m<=108).sort((a,b)=>a-b).slice(0,8);if(!n.length){msg('A step needs at least one note. Use Clear step to empty it.');return}mem();c.n=n;paint();hear(T.sel,c)};

 seqEl.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if(d.stkc){const [i,k]=d.stkc.split(':').map(Number),j=page*PAGE+k,q=tr(i);if(j>=q.len){msg(`Track ${i+1} is ${q.len} steps long. Choose more steps to use this one.`);return}
   if(!q.st[j]){mem();q.st[j]={n:lastNote(i),d:1,v:2};pick(i,j);paint();hear(i,q.st[j])}else if(i===T.sel&&j===step){step=-1;render()}else{pick(i,j);render();hear(i,q.st[j])}return}
  if(d.stkt){pick(+d.stkt,-1);render();save();return}
  if(d.stkm){const k=T.trk[+d.stkm];k.mute=k.mute?0:1;save();renderSeq();return}
  if(d.stko){const k=T.trk[+d.stko];k.solo=k.solo?0:1;save();renderSeq();return}
  if(d.stkd){const q=tr(+d.stkd);if(q.len*2>MAXLEN)return;mem();const a=q.st.slice(0,q.len);q.st=a.concat(clone(a));q.len*=2;while(q.st.length%16)q.st.push(null);paint();msg(`Track ${+d.stkd+1} is now ${q.len} steps. The second half is a copy you can change.`)}});
 seqEl.addEventListener('contextmenu',e=>{const b=e.target.closest('[data-stkc]');if(!b)return;e.preventDefault();const [i,k]=b.dataset.stkc.split(':').map(Number);wipe(i,page*PAGE+k)});
 seqEl.addEventListener('keydown',e=>{const b=e.target.closest('[data-stkc]');if(!b||e.ctrlKey||e.metaKey||e.altKey)return;const [i,k]=b.dataset.stkc.split(':').map(Number),j=page*PAGE+k,go=(a,c)=>seqEl.querySelector(`[data-stkc="${a}:${c}"]`)?.focus();
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')go(i,cl(k+(e.key==='ArrowRight'?1:-1),0,PAGE-1));
  else if(e.key==='ArrowUp'||e.key==='ArrowDown'){const s=tr(i).st[j],u=(e.key==='ArrowUp'?1:-1)*(e.shiftKey?12:1);if(s){if(s.n.some(m=>m+u<12||m+u>108))return;mem('t'+i+':'+j);s.n=s.n.map(m=>m+u);pick(i,j);paint();hear(i,s)}else go(cl(i+(e.key==='ArrowDown'?1:-1),0,NT-1),k)}
  else if(e.key==='Delete'||e.key==='Backspace')wipe(i,j);else return;
  e.preventDefault();e.stopPropagation()});
 seqEl.addEventListener('change',e=>{const t=e.target,d=t.dataset;
  if(d.stks){mem();const i=+d.stks;T.trk[i].snd=t.value;T.sel=i;if(TR.length)BS.load(i,t.value);save();render();const s=tr(i).st.find(Boolean);hear(i,s||{n:lastNote(i),v:2});return}
  if(d.stkr){mem();tr(+d.stkr).rate=+t.value;paint();return}
  if(d.stkl){mem();const q=tr(+d.stkl);q.len=+t.value;while(q.st.length<q.len||q.st.length%16)q.st.push(null);if(+d.stkl===T.sel&&step>=q.len)step=-1;paint()}});
 box.addEventListener('click',e=>{const t=e.target.closest('button');if(!t||seqEl.contains(t))return;const d=t.dataset,c=cur();
  if(t.id==='stkOn'){setOn(!T.on);return}
  if(t.id==='stkPlay'){if(local){stopAlone();ALONE.stop('tracks');return}ensure();if(bandOn()){if(!T.on)setOn(1);msg('The band is playing: the synth tracks follow it.');return}const ac=api.ctx();if(!ac)return;
   if(!T.on)setOn(1);if(!local)startAlone(ALONE.clock('tracks')||{p:0,t:ac.currentTime+.1});ALONE.start('tracks',local);if(!pat().tr.some(q=>q.st.some(Boolean)))msg('This pattern is empty. Click a step, or press Load an example.');return}
  if(d.stkp!=null){const i=+d.stkp;if(local||bandOn()&&T.on)next=i===T.pat?-1:i;else{T.pat=i;step=-1;page=0}rec=-1;save();render();return}
  if(d.stkg!=null){page=+d.stkg;renderSeq();return}
  if(t.id==='stkEx'){mem();const k=api.keyInfo?.();T.pats[T.pat]=example((((+k?.key||0)%12)+12)%12,k?k.minor:true);step=-1;page=0;paint();msg('Example loaded in the song\'s key. Press Play alone, or start the band with the tracks on. Undo brings back what was there.');return}
  if(t.id==='stkClr'){mem();T.pats[T.pat]=newPat();step=-1;page=0;paint();msg('Pattern cleared. Undo brings it back.');return}
  if(t.id==='stkCopy'){const i=T.pats.findIndex(P=>!P.tr.some(q=>q.st.some(Boolean)));if(i<0){msg('All eight patterns have notes. Clear one first.');return}mem();T.pats[i]=clone(pat());if(local||bandOn()&&T.on)next=i;else{T.pat=i;step=-1}paint();msg(`Copied to pattern ${'ABCDEFGH'[i]}.`);return}
  if(t.id==='stkUndo'){const u=UN.pop();if(!u)return;Object.assign(T,JSON.parse(u));t.disabled=!UN.length;unK='';if(!cur())step=-1;rePoly();levels2();save();render();return}
  if(t.id==='stkUnl'){mem();delete c.lk;paint();return}
  if(d.stko8){low=cl(low+ +d.stko8,12,84);renderStep();return}
  if(t.id==='stkRec'){if(rec>=0)rec=-1;else{rec=step>=0?step:0;page=Math.floor(rec/PAGE);recT=0;msg('Play the Keyboard: each key or chord fills the next step.')}step=-1;render();return}
  if(t.id==='stkRest'){if(tr().st[rec]){mem();tr().st[rec]=null}recNext();recT=0;paint();return}
  if(!c)return d.stkn?msg('Select a step first.'):undefined;
  if(d.stkn){const m=+d.stkn;setNotes(c.n.includes(m)?c.n.filter(x=>x!==m):[...c.n,m]);return}
  if(d.stkv){mem();c.v=+d.stkv;paint();hear(T.sel,c);return}
  if('stkq' in d){const r=Math.min(...c.n);setNotes(d.stkq?d.stkq.split(',').map(x=>r+ +x):[r]);return}
  if(t.id==='stkDel'){wipe(T.sel,step);return}
  if(t.id==='stkDone'){step=-1;render()}});
 stepEl.addEventListener('change',e=>{if(e.target.id==='stkD'&&cur()){mem();cur().d=+e.target.value;paint()}});
 const levels2=()=>{if(TR.length){levels();T.trk.forEach((_,i)=>liveKnobs(i))}};

 /* Record steps: the same key presses as the step sequencer gets (screen, computer keys, MIDI). Keys pressed together make a chord */
 let recAt=-1;const recNext=()=>{rec++;if(rec>=tr().len){rec=-1;msg('All steps are filled.')}else page=Math.floor(rec/PAGE)};
 {const was=window.__sqRec;window.__sqRec=m=>{was?.(m);const now=performance.now(),q=tr();
  if(recAt>=0&&now-recT<130&&q.st[recAt]){if(!q.st[recAt].n.includes(m)&&q.st[recAt].n.length<8){q.st[recAt].n.push(m);q.st[recAt].n.sort((a,b)=>a-b);paint()}return}
  if(rec<0||m<12||m>108){recAt=-1;return}mem();q.st[rec]={n:[m],d:1,v:2};recAt=rec;recT=now;recNext();paint()}}

 /* saved with the song (src/rig.js): patterns, sounds, knobs, and whether the tracks were on. A song without them leaves the patterns alone and switches the tracks off */
 PARTS.reg('tracks',full=>{const used=full||T.on||T.pats.some(P=>P.tr.some(q=>q.st.some(Boolean)));return used?clone(T):null},s=>{stopAlone();if(!s){if(T.on)setOn(0);return}
  T=fixT(s);step=-1;page=0;next=-1;rec=-1;UN.length=0;$('stkUndo').disabled=true;rePoly();setOn(!!s.on);levels2();save();render();msg('')});
 document.addEventListener('p16mysounds',()=>sounds());
 document.getElementById('sqTracks')?.addEventListener('click',()=>{const m=document.getElementById('strkUi');if(!m)return;if(m.classList.contains('closed'))m.querySelector('.mh')?.click();m.scrollIntoView({behavior:'smooth',block:'start'})});
 render();setOn(0);
 return {on:()=>!!T.on,grid:()=>({...api.grid(),sw:api.swing().sw}),other:()=>ALONE.clock('tracks'),state:()=>T,at:()=>({done,local}),engines:()=>BS.dbg(),bake:()=>BK.stats(),outs:()=>TR};
}
