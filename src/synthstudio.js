// Synth studio (Dary, Dec 20 2026: "arbetsflödet med att programmera synthar är rörigt och ger inget bra resultat. måste byggas om").
// ONE window for programming the keyboard synths, in four steps:
//   1 Start from: a preset of any synth, a recording (file or a few seconds from the microphone), or a sound you saved (My sounds)
//   2 Compare:    every synth listens to the recording (src/synthfit.js, offline in a worker); A/B plays the original note, then the synth
//                 on the same note. A/B changes nothing; Pick puts that synth on the keyboard so you can play and shape it
//   3 Shape:      six knobs that work the same on every synth (Brightness, Bite, Attack, Release, Width, Space), Undo, and the synth's
//                 full panel shown right here when you want every knob
//   4 Save + use: a named sound in My sounds; play it on the keyboard and/or put it on parts of the loaded song (each keeps its own copy)
// Part of the keyboard-synth island (tools/no-synth-check.mjs): only acts on a hand pick, never on genres, presets or the band.
// A sound saved here and put on the keyboard is never changed by a genre change (window.__vsLock); picking a preset by hand frees it.
import './synthstudio.css';
import {HOOK,analyzeSound,knob,bindPanel} from './vsynth.js';
import {mkWin} from './polish.js';
import {ICONS} from './iconic.js';
import {synthReset} from './reset.js';

const LS='pulse16mysounds';
const NAMES={polyd:'Poly D-style',obx:'OB-X8-style',juno:'Juno-D6-style',montage:'Montage M8x-style',...Object.fromEntries(ICONS.map(([k,n])=>[k,n]))};
const FITK=['polyd','obx','juno','montage']; /* the synths the matcher can tune */
const PSEL={polyd:'pdPreset',obx:'obPreset',juno:'jdUp',montage:'mtPerf'},PANEL={polyd:'pdPanel',obx:'obPanel',juno:'jdPanel',montage:'mtPanel'};ICONS.forEach(([k])=>{PANEL[k]='icPanel'});
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const close=d=>d<2?['Very close','vc']:d<4?['Close','cl']:d<6?['Somewhat like it','sw']:['Different','df'];
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
/* the six shared knobs: which of each synth's own knobs they move, and how far (fraction of that knob's range at full turn) */
const MAC=[['bright','Brightness','Opens or closes the filter'],['bite','Bite','Resonance and how hard the filter contour bites'],['attack','Attack','Slower or faster start of each note'],
 ['release','Release','How long a note rings after you let go'],['width','Width','Detune and chorus: thin to wide'],['space','Space','Reverb']];
const MAP={
 polyd:{bright:[['cut',.5]],bite:[['emph',.45],['cont',.35]],attack:[['aa',.6],['fa',.4]],release:[['ad',.5]],width:[['t2',.25,-.5,.5],['drift',.4]],space:[['rev',.5]]},
 obx:{bright:[['cut',.5]],bite:[['res',.45],['env',.35]],attack:[['aa',.6],['fa',.4]],release:[['ar',.5]],width:[['det',.5]],space:[['rev',.5]]},
 juno:{bright:[['cut',.5]],bite:[['res',.5]],attack:[['att',.5]],release:[['rel',.5]],space:[['rev',.5]]},
 montage:{bright:[['sk',.5]],space:[['rev',.5]]}};
const ICMAP={bright:['cut','fmI1','synBase'],bite:['res','rasp','env','fmFb','synEnv'],attack:['aa','fa'],release:['ar','rvSize'],width:['sawDet','chorus','sawMix'],space:['rvMix','rev']};

export function initStudio(api){
 let store={sounds:[],lock:{}};try{const o=JSON.parse(localStorage.getItem(LS)||'null');if(o&&Array.isArray(o.sounds))store={sounds:o.sounds,lock:o.lock||{},...(Array.isArray(o.gone)?{gone:o.gone}:{})}}catch(e){}
 const keep=()=>{try{localStorage.setItem(LS,JSON.stringify(store));document.dispatchEvent(new CustomEvent('p16mysounds'))}catch(e){msg('Could not save: the browser storage is full.')}};
 window.__vsLock=k=>!!store.lock[k];
 /* picking a preset by hand in a synth's own panel frees that synth for genres again */
 document.addEventListener('change',e=>{const own=/^(my|inst)\|/.exec(e.target.value||'');
  if(own&&Object.values(PSEL).concat('icPreset').includes(e.target.id)){e.stopImmediatePropagation();const v=e.target.value;pickOwn(v);if(own[1]==='my'){fillPanels();const s=$(e.target.id);if(s)s.value=v}else e.target.value='';return} /* one of your own, picked in a synth's own list */
  if(!e.isTrusted)return;const id=e.target.id;for(const [k,s] of Object.entries(PSEL))if(id===s&&store.lock[k]){delete store.lock[k];keep()}if(id==='icPreset'){const k=kbSnd();if(store.lock[k]){delete store.lock[k];keep()}}},true);
 const X=mkWin({id:'synWin',title:'Synth studio',ls:'pulse16synwin',w0:1000,dy:70,
  hint:'A/B and Listen change nothing. Pick puts that synth on the keyboard so you can play it with the keys. Undo puts the sound back as it was when you started shaping.'});
 const {W,body,tabs}=X;W.classList.add('ss');
 const $=id=>document.getElementById(id);
 const kbSnd=()=>$('syKbSnd')?.value||'';
 const F=k=>HOOK.fit?.get(k);
 let cur=null,base=null,mac={},loaded=null,rec=null,res={},snap=null,ver=0,abSrc=null,step=1,samp=null; /* samp: the sampled instrument the keyboard plays (then there is no synth to shape or save) */
 const msg=(t,ms=6000)=>{const el=W.querySelector('.ss-msg');if(!el)return;el.textContent=t;clearTimeout(el._t);if(t&&ms)el._t=setTimeout(()=>{el.textContent=''},ms)};
 /* the keyboard plays this synth: the same as picking it in "Keyboard plays" by hand */
 const toKb=k=>{const el=$('syKbSnd');if(!el||!NAMES[k])return;if(el.value!==k){el.value=k;el.dispatchEvent(new Event('change',{bubbles:true}))}};
 const setCur=k=>{if(cur!==k){homePanel()}cur=k;samp=null;base=F(k)?.get()||null;mac={};paintShape()};
 const paintSteps=()=>{tabs.innerHTML=[[1,'1 Start from'],[2,'2 Compare'],[3,'3 Shape'],[4,'4 Save and use']].map(([i,t])=>`<button type="button" role="tab" data-step="${i}" aria-selected="${i===step}">${t}</button>`).join('')};
 const go=i=>{step=i;paintSteps();body.querySelector(`[data-sec="${i}"]`)?.scrollIntoView({block:'nearest',behavior:'smooth'})};
 tabs.addEventListener('click',e=>{const b=e.target.closest('[data-step]');if(b)go(+b.dataset.step)});

 body.innerHTML=`<div class="ss-grid"><aside class="ss-side" data-sec="1"><h3>1 · Start from</h3>
   <label class="ss-src"><b>A preset</b><small>Every synth's sounds in one list</small><select id="ssPreset" aria-label="Start from a preset"></select></label>
   <div class="ss-src"><b>A recording</b><small>A WAV/MP3 of one sound, or a few seconds from your microphone. Every synth listens and tries to sound like it</small>
    <span class="ss-row"><button type="button" class="btn" id="ssFile">Load a recording…</button><button type="button" class="btn" id="ssMic" title="Records 4 seconds from the microphone">● Record 4 s</button></span><input type="file" id="ssFileIn" accept="audio/*,.wav,.mp3,.ogg,.flac,.m4a" hidden></div>
   <h3>My sounds</h3><div class="ss-mine" id="ssMine"></div></aside>
  <div class="ss-main"><section data-sec="2"><h3>2 · Compare</h3><div id="ssCmp" class="ss-cmp"><p class="ss-note">Start from a recording: Sample it plays that exact sound on the keyboard. Or start from a preset or one of My sounds and go straight to Shape.</p></div></section>
   <section data-sec="3"><h3>3 · Shape <span id="ssCur" class="ss-cur"></span></h3><div id="ssShape"></div></section>
   <section data-sec="4" class="ss-save"><h3>4 · Save and use</h3><div id="ssSave"></div></section><p class="ss-msg" role="status" aria-live="polite"></p></div></div>`;

 /* ---------- 1: presets of every synth in one list ---------- */
 /* your own sounds come first in every "Choose a sound" list (Dary Dec 21: a saved sound was only under My sounds, never in the lists) */
 const mineList=()=>window.__p16mine?.list?.()||[];
 const ownOpts=k=>{const L=store.sounds.filter(s=>!k||s.kind===k),M=mineList();
  return (L.length?`<optgroup label="My sounds" data-own>${L.map(s=>`<option value="${esc('my|'+s.id)}">${esc(s.name)}${k?'':` (${esc(NAMES[s.kind]||s.kind)})`}</option>`).join('')}</optgroup>`:'')+(M.length?`<optgroup label="My instruments (sampled)" data-own>${M.map(n=>`<option value="${esc('inst|'+n)}">${esc(n)}</option>`).join('')}</optgroup>`:'')};
 const fillPanels=()=>{const kb=kbSnd();for(const [id,k] of [['pdPreset','polyd'],['obPreset','obx'],['mtPerf','montage'],['icPreset',ICONS.some(([x])=>x===kb)?kb:null]]){const s=$(id);if(!s||(id==='icPreset'&&!k))continue;const v=s.value;s.querySelectorAll('optgroup[data-own]').forEach(g=>g.remove());s.options[0]?.insertAdjacentHTML('afterend',ownOpts(k));s.value=v;if(s.selectedIndex<0)s.value=''}};
 const panelObs=new MutationObserver(()=>fillPanels());['pdPanel','obPanel','mtPanel','icPanel'].forEach(id=>{const p=$(id);if(p)panelObs.observe(p,{childList:true})}); /* some panels re-draw themselves */
 /* Reset on every synth panel (Dary Dec 23): back to the preset it was made from, or to your own saved sound when that is what is loaded */
 {const LB='pulse16synbase',pre=k=>{const s=F(k)?.get()||{};return s.preset||s.perf||s.pre||''},R={};let made={};try{made=JSON.parse(localStorage.getItem(LB)||'{}')||{}}catch(e){}
  const shown=p=>p==='icPanel'?ICONS.find(([k])=>k===kbSnd())?.[0]:Object.keys(PANEL).find(k=>PANEL[k]===p);
  const note=k=>{const n=k&&pre(k);if(n&&made[k]!==n){made[k]=n;try{localStorage.setItem(LB,JSON.stringify(made))}catch(e){}}};
  const place=p=>{const k=shown(p),h=$(p)?.querySelector('.vs-head');if(!k||!h||!F(k)?.std)return;note(k);
   R[k]=R[k]||synthReset({name:NAMES[k],get:()=>F(k).get(),put:s=>{F(k).put(s);place(p)},std:()=>{const s=store.sounds.find(x=>x.id===store.lock[k]);return s?JSON.parse(JSON.stringify(s.state)):F(k).std(pre(k)||made[k])}});
   h.querySelectorAll('.synrst').forEach(b=>{if(b!==R[k].el)b.remove()});R[k].at(h)};
  [...new Set(Object.values(PANEL))].forEach(p=>{const el=$(p);if(!el)return;new MutationObserver(()=>place(p)).observe(el,{childList:true});
   for(const t of ['pointerdown','keydown','wheel','change'])el.addEventListener(t,()=>note(shown(p)),{capture:true,passive:true});place(p)})}
 /* a sampled instrument on the keyboard: Keyboard plays Lead, with that instrument; the band keeps its own */
 const playInst=n=>{const a=$('syKbSnd');if(!a)return false;if(a.value!=='lead'){a.value='lead';a.dispatchEvent(new Event('change',{bubbles:true}))}const b=$('syKbInst');if(!b)return false;b.value='Mine: '+n;if(b.value!=='Mine: '+n)return false;b.dispatchEvent(new Event('change',{bubbles:true}));return true};
 const loadMy=s=>{if(!F(s.kind)){msg('That synth is not available.');return false}toKb(s.kind);F(s.kind).put(JSON.parse(JSON.stringify(s.state)));store.lock[s.kind]=s.id;keep();loaded=s.id;setCur(s.kind);paintMine();paintSave();msg(`${s.name} is on the keyboard. Genre changes leave it as it is.`);return true};
 const pickInst=n=>{if(!playInst(n)){msg('Could not put that instrument on the keyboard.');return}homePanel();cur=null;base=null;loaded=null;samp=n;paintMine();paintShape();paintSave();msg(`The keyboard plays “${n}”.`)};
 const pickOwn=v=>{const i=v.indexOf('|'),x=v.slice(i+1);if(v.startsWith('my|')){const s=store.sounds.find(q=>q.id===x);if(s)loadMy(s)}else pickInst(x)};
 const presetOpts=()=>{let h='<option value="">Choose a sound…</option>'+ownOpts();
  for(const k of FITK){const s=$(PSEL[k]);if(!s)continue;const ops=[...s.options].filter(o=>o.value&&!/^(my|inst)\|/.test(o.value)&&!(k==='juno'&&!o.value.startsWith('syn:')));if(ops.length)h+=`<optgroup label="${esc(NAMES[k])}">`+ops.map(o=>`<option value="${esc(k+'|'+o.value)}">${esc(o.textContent)}</option>`).join('')+'</optgroup>'}
  for(const [k] of ICONS){const f=F(k);const L=f?.pre?.()||[];if(L.length)h+=`<optgroup label="${esc(NAMES[k])}">`+L.map(n=>`<option value="${esc(k+'|'+n)}">${esc(n)}</option>`).join('')+'</optgroup>'}
  $('ssPreset').innerHTML=h};
 $('ssPreset').addEventListener('change',e=>{const v=e.target.value;if(!v)return;if(/^(my|inst)\|/.test(v)){pickOwn(v);e.target.value='';if(v.startsWith('my|'))go(3);return}const i=v.indexOf('|'),k=v.slice(0,i),n=v.slice(i+1);toKb(k);
  if(PSEL[k]){const s=$(PSEL[k]);if(s){s.value=n;s.dispatchEvent(new Event('change',{bubbles:true}))}}else F(k)?.load?.(n);
  if(store.lock[k]){delete store.lock[k];keep()}loaded=null;setCur(k);paintSave();e.target.value='';msg(`${NAMES[k]}: ${n}. Play it on the keys, shape it below, then save it.`);go(3)});

 /* ---------- My sounds ---------- */
 const paintMine=()=>{fillPanels();presetOpts();const el=$('ssMine');const inst=mineList().map(n=>`<div class="ss-ms${samp===n?' on':''}" data-in="${esc(n)}"><button type="button" class="ss-ml" data-inst="${esc(n)}" title="Play this instrument on the keyboard">${esc(n)}<small>Sampled instrument</small></button><button type="button" class="btn sm" data-ia="ren" title="Rename" aria-label="Rename ${esc(n)}">✎</button><button type="button" class="btn sm" data-ia="del" title="Delete this instrument" aria-label="Delete ${esc(n)}">✕</button></div>`).join('');if(!store.sounds.length&&!inst){el.innerHTML='<p class="ss-note">Nothing saved yet. Sounds you save in step 4 show up here.</p>';return}
  el.innerHTML=store.sounds.map(s=>`<div class="ss-ms${loaded===s.id?' on':''}" data-id="${esc(s.id)}"><button type="button" class="ss-ml" data-a="load" title="Play this sound on the keyboard">${esc(s.name)}<small>${esc(NAMES[s.kind]||s.kind)}${store.lock[s.kind]===s.id?' · on the keyboard':''}</small></button><button type="button" class="btn sm" data-a="ren" title="Rename">✎</button><button type="button" class="btn sm" data-a="del" title="Delete this saved sound">✕</button></div>`).join('')+inst};
 /* a sampled instrument: rename or delete right here (Dary Dec 21: "går inte att ta bort ur listan"), with the app's own rename and delete */
 const instAct=b=>{const row=b.closest('[data-in]'),n=row.dataset.in,M=window.__p16mine;if(!M)return;const was=samp===n,moved=nu=>{if(was){samp=nu;if($('ssName'))$('ssName').value='';paintShape();paintSave()}paintMine()}; /* was: the app's refresh clears samp when the old name goes */
  if(b.dataset.ia==='del'){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Delete?';b.classList.add('warn');setTimeout(()=>{if(b.isConnected){b.dataset.sure='';b.textContent='✕';b.classList.remove('warn')}},4000);return}
   b.disabled=true;M.del(n).then(()=>{moved(null);msg(`Deleted “${n}”. Parts that played it use a normal sound again.`)}).catch(err=>{b.disabled=false;msg('Could not delete it: '+(err.message||err))});return}
  row.innerHTML=`<input class="ss-rn" value="${esc(n)}" aria-label="New name for ${esc(n)}" maxlength="60"><button type="button" class="btn sm">OK</button>`;const inp=row.querySelector('input');inp.focus();inp.select();let busy=false;
  const ok=async()=>{if(busy)return;busy=true;const nu=inp.value.trim().replace(/\s+/g,' ').slice(0,60),err=await M.rename(n,nu).catch(x=>'Could not rename it: '+(x.message||x));if(err){busy=false;msg(err);inp.focus();return}moved(nu);if(nu!==n)msg(`Renamed to “${nu}”.`)};
  row.querySelector('button').addEventListener('click',ok);inp.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Enter')ok();if(ev.key==='Escape')paintMine()})};
 $('ssMine').addEventListener('click',e=>{const q=e.target.closest('[data-inst]');if(q){pickInst(q.dataset.inst);return}const ib=e.target.closest('[data-ia]');if(ib){instAct(ib);return}const b=e.target.closest('[data-a]');if(!b)return;const id=b.closest('[data-id]').dataset.id,s=store.sounds.find(x=>x.id===id);if(!s)return;const a=b.dataset.a;
  if(a==='load'){if(loadMy(s))go(3);return}
  if(a==='ren'){const row=b.closest('[data-id]');row.innerHTML=`<input class="ss-rn" value="${esc(s.name)}" aria-label="New name" maxlength="60"><button type="button" class="btn sm" data-a="rok">OK</button>`;const inp=row.querySelector('input');inp.focus();inp.select();
   const ok=()=>{const v=inp.value.trim();if(v)s.name=v;keep();paintMine();paintSave()};row.querySelector('[data-a="rok"]').addEventListener('click',ok);inp.addEventListener('keydown',ev=>{if(ev.key==='Enter')ok();if(ev.key==='Escape'){ev.stopPropagation();paintMine()}});return}
  if(a==='del'){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Delete?';b.classList.add('warn');setTimeout(()=>{if(b.isConnected){b.dataset.sure='';b.textContent='✕';b.classList.remove('warn')}},4000);return}
   window.__synStudio.del(s.id);msg(`Deleted ${s.name}. The keyboard and song parts keep playing it until you change them.`)}});

 /* ---------- 2: a recording, every synth listens ---------- */
 const stopAB=()=>{try{abSrc?.stop()}catch(e){}abSrc=null};
 const restoreTry=()=>{if(!snap?.tried)return;const k=snap.tried;F(k)?.put(snap.st[k]);snap.tried=null};
 const tryOn=k=>{if(!snap)return;if(snap.tried===k)return;restoreTry();if(res[k])F(k).apply(res[k]);snap.tried=k};
 async function useRec(buf,name){api.init?.();const ac=api.ctx();stopAB();restoreTry();const D=await analyzeSound(buf);let tg=null;
  try{const m=await import('./synthfit.js');tg=await m.fitTarget(buf,D)}catch(e){}
  const v=++ver;res={};snap={st:Object.fromEntries(FITK.filter(F).map(k=>[k,F(k).get()])),kb:kbSnd(),tried:null};
  rec={buf,D,name,tg,orig:tg?(()=>{const b=ac.createBuffer(1,tg.x.length,16000);b.copyToChannel(tg.x,0);return b})():buf};
  const lnote=()=>{let n=Math.round(tg?.job.note??D.note??60);if(!isFinite(n))n=60;const hi=(+D.noise||0)>.8?72:84;while(n>hi)n-=12;while(n<28)n+=12;return n};rec.note=lnote();rec.gate=Math.min(2.5,tg?.job.gate||1);
  const kinds=FITK.filter(F);
  /* Dary Dec 20: "match funkar inte alls bra ... syntharna är inte i närheten": the recording's own sound comes first; imitating it with
     the synths is only a rough extra, started by hand */
  $('ssCmp').innerHTML=`<p class="ss-samp"><b>Play this exact sound.</b> Its own clean notes become an instrument (spread over the whole keyboard) that the keyboard plays. <button type="button" class="btn y" data-c="sample">Sample it</button><span class="ss-sst"></span></p>
   <p class="ss-note">Or imitate it with the synths (rough, never the same sound): <button type="button" class="btn sm" data-c="fitall">Try the synths too</button></p><div class="ss-fitbox" hidden><p class="ss-what">Every synth listened to <b>${esc(name)}</b>: ${esc(D.wave)} wave, about ${Math.round(D.f0)} Hz, attack ${Math.round(D.att*1000)} ms <button type="button" class="btn sm" data-c="orig">▶ Original</button></p>
   <table class="ss-t"><thead><tr><th></th><th>Synth</th><th>How close</th><th></th><th>Listen</th><th></th></tr></thead><tbody>${kinds.map(k=>`<tr data-k="${k}"><td class="ss-star"></td><td>${esc(NAMES[k])}</td><td><span class="ss-bar"><i style="width:0"></i></span></td><td class="ss-st">waiting…</td>
    <td><button type="button" class="btn sm" data-c="ab" disabled title="The original note, then this synth on the same note">▶ A/B</button><button type="button" class="btn sm" data-c="more" disabled title="Search longer for a closer sound (in the background)">Keep listening</button></td><td><button type="button" class="btn sm" data-c="pick" disabled>Pick</button></td></tr>`).join('')}</tbody></table></div>`;
  go(2);rec.fitAll=async()=>{$('ssCmp').querySelector('.ss-fitbox').hidden=false;
  let fit;try{({fitPatch:fit}=await import('./synthfit.js'))}catch(e){msg('The matcher could not load: '+(e.message||e));return}
  for(const k of kinds){if(v!==ver)return;await runFit(k,fit,{start:{...snap.st[k],...F(k).guess(D)},budget:360},v)}
  rank()}}
 async function runFit(k,fit,opts,v){const row=$('ssCmp').querySelector(`tr[data-k="${k}"]`);if(!row)return;const st=row.querySelector('.ss-st');st.textContent='listening… 0 %';
  try{const r=await fit(k,rec.buf,rec.D,{...opts,onProgress:f=>{if(v===ver)st.textContent=`listening… ${Math.round(f*100)} %`}});if(v!==ver)return;if(!res[k]||r.dist<res[k].dist)res[k]=r}
  catch(err){if(v===ver)st.textContent='could not listen ('+(err.message||err)+')';return}
  const d=res[k].dist,[t,c]=close(d);st.innerHTML=`<span class="ss-tag ${c}">${t}</span> <small>${d.toFixed(1)} dB</small>`;row.querySelector('.ss-bar i').style.width=Math.round(cl(1-d/10)*100)+'%';row.querySelector('.ss-bar i').className=c;row.querySelectorAll('button').forEach(b=>b.disabled=false)}
 const rank=()=>{const rows=[...$('ssCmp').querySelectorAll('tr[data-k]')];rows.forEach(r=>{r.classList.remove('best');r.querySelector('.ss-star').textContent=''});
  const ok=rows.filter(r=>res[r.dataset.k]).sort((a,b)=>res[a.dataset.k].dist-res[b.dataset.k].dist);if(!ok.length)return;ok[0].classList.add('best');ok[0].querySelector('.ss-star').textContent='★';const tb=ok[0].parentElement;ok.forEach(r=>tb.appendChild(r))};
 $('ssCmp').addEventListener('click',async e=>{const b=e.target.closest('[data-c]');if(!b||!rec)return;const c=b.dataset.c,k=b.closest('tr')?.dataset.k,ac=api.ctx();
  if(c==='orig'||c==='ab'){stopAB();const t=ac.currentTime+.05;abSrc=ac.createBufferSource();abSrc.buffer=rec.orig;const g=ac.createGain();g.gain.value=.8;abSrc.connect(g);g.connect(api.out?.()||ac.destination);const dur=Math.min(3,rec.orig.duration);abSrc.start(t,0,dur);
   if(c==='ab'){tryOn(k);const t2=t+dur+.35,h=F(k).play([rec.note],t2,.8);setTimeout(()=>h?.off?.(ac.currentTime),(t2-ac.currentTime+rec.gate)*1000)}return}
  if(c==='fitall'){b.disabled=true;rec.fitAll?.();return}
  if(c==='sample'){const st=b.parentElement.querySelector('.ss-sst'),H=window.__stem2inst,R=window.__rec;if(!H||!R?.useSample||!await H.helperOk()){st.textContent=' Needs the stem helper, which starts with Pulse 16 on your PC (desktop shortcut).';return}
   b.disabled=true;try{const nm=rec.name.replace(/\.[a-z0-9]+$/i,'').slice(0,40)||'My sampled sound',x=await H.buildFrom(rec.buf,[],'other',pc=>{st.textContent=` Finding its clean notes… ${pc} %`});await R.useSample('lead',x,null,nm);st.textContent=` Done: the keyboard plays “${nm}” (Lead).  It is saved, and in every sound list under your own.`;homePanel();cur=null;base=null;loaded=null;samp=nm;paintMine();paintShape();$('ssName').value=nm;paintSave()}
   catch(err){st.textContent=' Could not sample it: '+(err.message||err)}finally{b.disabled=false}return}
  if(c==='more'){b.disabled=true;b.textContent='listening…';const {fitPatch:fit}=await import('./synthfit.js');await runFit(k,fit,{start:res[k],budget:700},ver);b.textContent='Keep listening';rank();return}
  if(c==='pick'){restoreTry();F(k).apply(res[k]);snap.tried=null;toKb(k);if(store.lock[k]){delete store.lock[k];keep()}loaded=null;setCur(k);paintSave();if(!$('ssName').value)$('ssName').value=rec.name.replace(/\.[a-z0-9]+$/i,'');msg(`${NAMES[k]} now sounds like ${rec.name} and the keyboard plays it. Shape it, then save it.`);go(3)}});
 $('ssFile').addEventListener('click',()=>$('ssFileIn').click());
 $('ssFileIn').addEventListener('change',async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{msg('Listening to '+f.name+'…',0);api.init?.();const buf=await api.ctx().decodeAudioData(await f.arrayBuffer());msg('');await useRec(buf,f.name)}catch(err){msg('Could not read that recording: '+(err.message||err))}});
 $('ssMic').addEventListener('click',async e=>{const b=e.currentTarget;if(b.disabled)return;let st;try{st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}catch(err){msg('No microphone: '+(err.message||err));return}
  b.disabled=true;const ch=[],mr=new MediaRecorder(st);mr.ondataavailable=ev=>ch.push(ev.data);let n=4;b.textContent=`● Recording… ${n}`;const iv=setInterval(()=>{n--;if(n>0)b.textContent=`● Recording… ${n}`},1000);
  mr.onstop=async()=>{clearInterval(iv);st.getTracks().forEach(t=>t.stop());b.disabled=false;b.textContent='● Record 4 s';try{api.init?.();const buf=await api.ctx().decodeAudioData(await new Blob(ch).arrayBuffer());await useRec(buf,'your recording')}catch(err){msg('Could not use the recording: '+(err.message||err))}};
  mr.start();setTimeout(()=>mr.state!=='inactive'&&mr.stop(),4000)});

 /* ---------- 3: shape ---------- */
 const macKeys=(k,m)=>{if(MAP[k])return (MAP[k][m]||[]).map(([key,amt,lo=0,hi=1])=>({key,amt,lo,hi}));const f=F(k),K=f?.keys?.()||[];const want=ICMAP[m]||[];
  return K.filter(x=>want.includes(x.k)).slice(0,2).map(x=>({key:x.k,amt:.5,lo:x.min,hi:x.max}))};
 const baseVal=(k,key)=>{if(!base)return 0;const v=ICONS.some(([i])=>i===k)?base.p?.[key]:k==='montage'&&key==='sk'?base.sk:base[key];return +v||0};
 const setMac=(m,v)=>{mac[m]=v;const k=cur,f=F(k);if(!f?.set||!base)return;const o={};for(const x of macKeys(k,m))o[x.key]=cl(baseVal(k,x.key)+v*x.amt*(x.hi-x.lo),x.lo,x.hi);if(Object.keys(o).length)f.set(o)};
 let homeEl=null,panelNode=null; /* the synth's own panel while it is shown in this window */
 const homePanel=()=>{if(!homeEl)return;const p=panelNode;if(p&&homeEl.isConnected&&!p.closest('#syKb')&&!document.querySelector('.sy-kb-wrap')?.contains(p))homeEl.replaceWith(p);else homeEl.remove();homeEl=null;panelNode=null}; /* if the keyboard re-drew itself meanwhile, it already took its panel back */
 const showPanel=()=>{const id=PANEL[cur],p=$(id);if(!p)return;if(panelNode){homePanel();paintShape();return}homeEl=document.createElement('div');homeEl.dataset.ssHome=id;homeEl.className='ss-home';homeEl.textContent='This synth\'s knobs are open in the Synth studio window.';p.replaceWith(homeEl);panelNode=p;p.hidden=false;paintShape(true)};
 function paintShape(keepPanel){const el=$('ssShape'),c=$('ssCur');if(!keepPanel)homePanel();
  if(samp){c.textContent='· '+samp;el.innerHTML='<p class="ss-note">This is the recording itself, so there are no synth knobs. Pick a preset or one of My sounds to shape a synth instead.</p>';return}
  if(!cur||!F(cur)){c.textContent='';el.innerHTML='<p class="ss-note">Start from a preset, a recording or one of My sounds first.</p>';return}
  c.textContent='· '+NAMES[cur];const avail=MAC.filter(([m])=>macKeys(cur,m).length);
  const open=!!(homeEl&&panelNode);
  el.innerHTML=`<div class="vs-panel ss-mac"><div class="vs-line">${avail.map(([m,l,t])=>knob(m,l,{min:-1,max:1,def:0,title:t+'. Drag up or down; double-click = as it was'})).join('')}</div>
   <div class="ss-row"><button type="button" class="btn" id="ssPlay" title="Plays a short phrase on this synth">▶ Play a phrase</button>${rec?'<button type="button" class="btn" id="ssAB" title="The original, then this synth on the same note">▶ A/B with the recording</button>':''}<button type="button" class="btn" id="ssUndo" title="Back to the sound as it was when you started shaping">Undo</button><button type="button" class="btn${open?' on':''}" id="ssFull" aria-pressed="${!!open}">${open?'Hide':'Show'} all knobs of ${esc(NAMES[cur])}</button></div>
   ${avail.length<MAC.length?`<p class="ss-note">${esc(NAMES[cur])} has no ${MAC.filter(x=>!avail.includes(x)).map(x=>x[1].toLowerCase()).join(', ')} control of its own; use all knobs for more.</p>`:''}</div><div id="ssPanelHost"></div>`;
  if(open)$('ssPanelHost').appendChild(panelNode);
  bindPanel(el.querySelector('.ss-mac'),m=>mac[m]||0,(m,v)=>setMac(m,v),{bright:fm,bite:fm,attack:fm,release:fm,width:fm,space:fm})}
 const fm=v=>(v>0?'+':'')+Math.round(v*100);
 $('ssShape').addEventListener('click',e=>{const id=e.target.closest('button')?.id,ac=api.ctx();if(!id||!cur)return;
  if(id==='ssPlay'){api.init?.();const f=F(cur),t0=ac.currentTime+.05;[[0,0,.5],[.5,7,.5],[1,12,.5],[1.5,4,1.2]].forEach(([dt,iv,d])=>{const h=f.play([(rec?.note??57)+iv],t0+dt,.8);setTimeout(()=>h?.off?.(ac.currentTime),(dt+d)*1000+50)})}
  if(id==='ssAB'&&rec){stopAB();const t=ac.currentTime+.05;abSrc=ac.createBufferSource();abSrc.buffer=rec.orig;abSrc.connect(api.out?.()||ac.destination);const dur=Math.min(3,rec.orig.duration);abSrc.start(t,0,dur);const t2=t+dur+.35,h=F(cur).play([rec.note],t2,.8);setTimeout(()=>h?.off?.(ac.currentTime),(t2-ac.currentTime+rec.gate)*1000)}
  if(id==='ssUndo'&&base){F(cur).put(JSON.parse(JSON.stringify(base)));mac={};paintShape(true);msg('Back to how it was.')}
  if(id==='ssFull')showPanel()});

 /* ---------- 4: save and use ---------- */
 const patchFor=async(k,st)=>{if(k!=='polyd'&&k!=='obx'&&k!=='juno')return null;try{const m=await import('./synthfit.js');return m.patchOf(k,st)}catch(e){return null}};
 function paintSave(){const el=$('ssSave');if(!el)return;
  if(samp){el.innerHTML=`<div class="ss-row"><input id="ssName" maxlength="60" aria-label="Name of the instrument" value="${esc(samp)}"><button type="button" class="btn y" id="ssInstRen">Save under this name</button></div><p class="ss-note">The sampled instrument is already saved. Find it under “Your own” in every Sound list, and first under Choose a sound.</p>`;return}
  const s=store.sounds.find(x=>x.id===loaded),parts=(window.__songPartList?.()||[]).filter(p=>!p.drum&&p.slot!=='off');
  el.innerHTML=`<div class="ss-row"><input id="ssName" maxlength="60" placeholder="Name your sound" aria-label="Name of the sound" value="${esc(s?.name||$('ssName')?.value||'')}">
   ${s?`<button type="button" class="btn y" id="ssUpd">Save changes to “${esc(s.name)}”</button><button type="button" class="btn" id="ssNew">Save as a new sound</button>`:`<button type="button" class="btn y" id="ssNew">Save to My sounds</button>`}</div>
   <div class="ss-use"><span>Use it on:</span><label><input type="checkbox" id="ssUseKb" checked> Keyboard</label>${parts.length?parts.map(p=>`<label title="${esc(p.n+' notes')}"><input type="checkbox" data-part="${p.i}"> Song part: ${esc(p.name)}${p.patchName?` <small>(now ${esc(p.patchName)})</small>`:''}</label>`).join(''):'<small class="ss-note">Load a song in the Song tab to put the sound on its parts too.</small>'}</div>`}
 $('ssSave').addEventListener('click',async e=>{const id=e.target.closest('button')?.id;if(id==='ssInstRen'&&samp){const old=samp,nu=$('ssName').value.trim().replace(/\s+/g,' ').slice(0,60),err=await window.__p16mine.rename(old,nu);if(err){msg(err);return}samp=nu;paintMine();paintSave();paintShape();msg(`Saved as “${nu}”.`);return}if(id!=='ssNew'&&id!=='ssUpd')return;if(!cur||!F(cur)){msg('Pick a synth sound first (step 1).');return}
  const name=($('ssName').value||'').trim()||NAMES[cur]+' sound '+(store.sounds.length+1),state=F(cur).get();let s;
  if(id==='ssUpd'&&(s=store.sounds.find(x=>x.id===loaded))){s.name=name;s.kind=cur;s.state=state;s.t=Date.now()}else{s={id:'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name,kind:cur,state,t:Date.now()};store.sounds.push(s)}
  loaded=s.id;base=JSON.parse(JSON.stringify(state));mac={};const done=[];
  if($('ssUseKb')?.checked){toKb(cur);store.lock[cur]=s.id;done.push('the keyboard')}
  const ps=[...$('ssSave').querySelectorAll('input[data-part]:checked')].map(x=>+x.dataset.part);if(ps.length){const patch=await patchFor(cur,state);const L=window.__songPartList?.()||[];for(const i of ps)if(window.__songUsePatch?.(i,cur,patch?JSON.parse(JSON.stringify(patch)):null,name))done.push(L.find(p=>p.i===i)?.name||'part '+(i+1))}
  keep();paintMine();paintSave();paintShape(true);msg(`Saved “${name}”${done.length?' and put it on '+done.join(', '):''}.`)});

 const open=(what)=>{presetOpts();paintMine();paintSave();if(!cur){const k=kbSnd();if(F(k)&&NAMES[k])setCur(k);else paintShape()}else paintShape(true);X.show();paintSteps();
  if(what==='rec')$('ssFileIn').click()};
 const close0=X.close;X.close=q=>{stopAB();restoreTry();homePanel();close0(q)}; /* the ✕ and Esc call X.close: a sound tried with A/B goes back, the full panel goes home */
 /* the keyboard can change synth outside the studio: follow it */
 document.addEventListener('change',e=>{if(e.target.id==='syKbSnd'){fillPanels();if(W.hidden)return;const k=e.target.value;if(F(k)&&NAMES[k]&&k!==cur){loaded=null;setCur(k);paintSave()}}});
 setTimeout(fillPanels,0);
 window.__synStudio={open,/* removed in All instruments: set aside until Undo */aside:id=>{const s=store.sounds.find(x=>x.id===id);if(!s)return false;store.gone=[...(store.gone||[]),s];return window.__synStudio.del(id)},back:id=>{const s=store.gone?.find(x=>x.id===id);if(!s)return false;store.gone=store.gone.filter(x=>x!==s);store.sounds.push(s);keep();paintMine();paintSave();return true},gone:()=>(store.gone||[]).map(s=>({id:s.id,name:s.name})),purge:()=>{delete store.gone;keep()},del:id=>{const s=store.sounds.find(x=>x.id===id);if(!s)return false;store.sounds=store.sounds.filter(x=>x!==s);if(store.lock[s.kind]===s.id)delete store.lock[s.kind];if(loaded===s.id)loaded=null;keep();paintMine();paintSave();return true},rename:(id,n)=>{const s=store.sounds.find(x=>x.id===id);if(!s)return false;s.name=n;keep();paintMine();paintSave();return true}, /* All instruments window */refresh:()=>{if(samp&&!mineList().includes(samp)&&mineList().length)samp=null;if(!W.querySelector('#ssMine .ss-rn'))paintMine();else{fillPanels();presetOpts()}},sounds:()=>store.sounds.map(s=>({name:s.name,kind:s.kind})),_:()=>({cur,res,rec,store})};
 return window.__synStudio;
}
