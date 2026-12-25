// Juno-D6-style performance synth for the keyboard (Dary, Dec 20 2026: "implementera också Roland Juno-D6 synthesizer").
// Like the original: patches in categories, Single / Layer / Split with an upper and a lower tone, four real-time knobs
// (cutoff, resonance, attack, release), chord memory, arpeggiator, chorus / tempo delay / reverb and an LCD.
// Acoustic-type patches (piano, organ, strings, brass, guitars, basses, voices) use Pulse 16's own RECORDED instruments,
// so they never become synth imitations. Only the "Synth ..." categories use the keyboard synth engine (src/vsynth.js),
// and only while "Keyboard plays: Juno-D6-style synth" is picked by hand.
import {toneName} from './names.js';
import {makeSynth,makeArp,knob,seg,sw,bindPanel,HOOK,ARP_MODES,ARP_RATES,TMI,CUTI,matchTone} from './vsynth.js';

export const B={mode:2,trig:1,glide:0,gl:1,r:[2,2,2,2],w:[2,2,2,2],t:[0,0,0,0],l:[1,0,0,0],on:[1,0,0,0],noise:0,ncol:0,cut:.55,emph:.1,cont:.3,ktrk:.5,fa:0,fd:.45,fs:.5,aa:0,ad:.45,as:.85,ar:.3,dsw:2,
 lrate:.45,lwave:0,lpitch:0,lfilt:0,modw:0,vel:.5,drift:.03,drive:0,tone:.6,chorus:1,ssd:.5,gain:1.7,bbd:1,top:1}; /* top: brighter top octave, measured against a real Juno-106 (docs/sound-audit.md) */ /* digital (ZEN-Core) so almost no drift; Juno-60 BBD chorus timings */
export const SYN={
 'Synth Lead':{
  'Super saw lead':{mode:0,w:[6,2],r:[2,3],l:[1,.35],on:[1,1],cut:.62,emph:.15,cont:.25,as:.9,ar:.25,glide:.15,gl:2,ssd:.6},
  'Fat saw lead':{mode:0,w:[2,2,2],t:[0,.1,-.1],l:[1,.8,.8],on:[1,1,1],cut:.5,emph:.3,cont:.35,drive:.2,glide:.12,gl:2,chorus:0,uni:5,ud:12},
  'Square lead':{mode:0,w:[3,3],t:[0,.07],l:[1,.6],on:[1,1],cut:.5,emph:.2,lpitch:.1,lrate:.5,glide:.1,gl:2},
  'Juno-106 clean saw':{gain:.76,mode:0,w:[2],on:[1],cut:1,emph:0,cont:0,as:1,lsh:2,chorus:0}, /* measured on a real Juno-106 (Legowelt pack): open filter, HPF 0 bass boost */
  'Soft sine lead':{mode:0,w:[7,0],r:[2,3],l:[1,.3],on:[1,1],cut:.7,glide:.2,gl:2,lpitch:.08,lrate:.5}},
 'Synth Pad':{
  'Warm pad':{w:[2,2],t:[0,.12],l:[1,.9],on:[1,1],cut:.38,emph:.1,cont:.2,fa:.6,fd:.6,fs:.8,aa:.62,ad:.6,as:1,ar:.62,chorus:2,uni:5,ud:14},
  'Super saw pad':{w:[6,3],r:[2,1],l:[1,.35],on:[1,1],cut:.55,cont:.1,aa:.55,ad:.6,as:1,ar:.6,chorus:2,ssd:.8},
  'Glass pad':{w:[0,3],r:[2,3],t:[0,.05],l:[1,.4],on:[1,1],cut:.6,emph:.35,cont:.15,aa:.5,as:1,ar:.65,lfilt:.15,lrate:.3,chorus:2},
  'Juno-106 string machine':{gain:3.4,w:[2,2,2],on:[1,1,1],l:[1,.8,.8],t:[0,.06,-.05],cut:.72,emph:.4,cont:0,lsh:-1,lsf:350,aa:.5,ad:.75,as:.45,ar:.8,lpitch:.48,lrate:.815,lwave:0,chorus:1}, /* measured: three voices ~1 Hz apart, 6.6 Hz shimmer, HPF, long fade (Dary picked it Dec 21) */
  'Synth strings':{w:[2,2],t:[0,.1],l:[1,.9],on:[1,1],cut:.45,cont:.15,fa:.5,aa:.5,as:1,ar:.55,lpitch:.04,lrate:.55,chorus:2}},
 'Synth Brass':{
  'Poly brass':{w:[2,2],t:[0,.08],l:[1,.9],on:[1,1],cut:.3,emph:.1,cont:.45,fa:.4,fd:.5,fs:.5,aa:.28,ad:.5,as:.9,ar:.35},
  'Bright brass':{w:[2,2],t:[0,.06],l:[1,.9],on:[1,1],cut:.4,emph:.2,cont:.5,fa:.3,fd:.45,fs:.6,aa:.22,as:.9,ar:.3}},
 'Synth Bass':{
  'Analog bass':{mode:0,w:[2,3],r:[1,0],l:[1,.6],on:[1,1],cut:.25,emph:.32,cont:.72,fd:.42,fs:.22,ad:.5,as:.8,ar:.15,chorus:0,vel:.6,uni:3,ud:7},
  'Juno-106 bass':{gain:2.4,mode:0,w:[2],on:[1],cut:.3,emph:0,cont:.75,fa:0,fd:.75,fs:.08,aa:0,ad:.86,as:.2,ar:.3,chorus:0}, /* measured: filter snaps open and closes over ~0.5 s */
  'Acid bass':{mode:0,w:[2],r:[1],cut:.22,emph:.8,cont:.65,fd:.3,fs:.05,drive:.3,glide:.15,gl:2,trig:0,ar:.12,chorus:0},
  'Sub bass':{mode:0,w:[7,0],r:[1,1],l:[1,.3],on:[1,1],cut:.4,ar:.12,chorus:0},
  'Pluck bass':{w:[3],r:[1],cut:.2,emph:.35,cont:.6,fd:.3,fs:0,ad:.4,as:0,ar:.3,chorus:0}},
 'Bell & Pluck':{
  'Synth pluck':{gain:4,w:[2,3],t:[0,.07],l:[1,.7],on:[1,1],cut:.28,emph:.25,cont:.6,fd:.35,fs:.05,ad:.5,as:0,ar:.45},
  'Synth bell':{gain:2.5,w:[7,0],r:[2,3],t:[0,7],l:[1,.5],on:[1,1],cut:.8,cont:0,ad:.65,as:0,ar:.65}}};
export const REC=[['piano','Piano & Keys'],['lead','Lead (brass, sax, strings…)'],['guitar','Guitar'],['bass','Bass'],['choir','Voices']];
const FORMS={'Major (wide)':[0,7,12,16],'Minor (wide)':[0,7,12,15],'Dominant 7':[0,4,10,16],'Minor 7':[0,7,10,15],'Major 7':[0,7,11,16],'Sus4':[0,5,7,12],'Add 9':[0,7,14,16],'Minor 9':[0,10,14,15,19],'6/9':[0,4,9,14],'Power':[0,7,12],'Octaves':[0,12,24],'Stacked fifths':[0,7,14,21]};
const DEF={mode:'single',split:60,up:'syn:Synth Pad:Warm pad',lo:'syn:Synth Bass:Analog bass',upOct:0,loOct:0,bal:.8,cut:.5,res:.5,att:.5,rel:.5,cm:0,cmForm:'Major (wide)',
 fxCh:-1,fxUni:-1,dly:0,dlyT:'8d',rev:.25,vol:.75,arpMode:'off',arpOct:1,arpRate:'16',arpGate:.6,arpHold:0};
const LS='pulse16juno',NN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));

export function initJuno(api){
 const box=document.getElementById('jdPanel');if(!box)return null;
 let J={...DEF};try{J={...DEF,...JSON.parse(localStorage.getItem(LS)||'{}')}}catch(e){}
 let tm=0;const save=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{localStorage.setItem(LS,JSON.stringify(J))}catch(e){}},250)};
 const eng={up:makeSynth(api,{voices:8}),lo:makeSynth(api,{voices:8})};
 const parse=v=>{const [t,a,...b]=String(v||'').split(':');return t==='syn'?{syn:SYN[a]?.[b.join(':')],cat:a,name:b.join(':')}:t==='rec'?{kind:a,inst:b.join(':')}:{}};
 const DLY={'8':.5,'8d':.75,'4':1,'4d':1.5};
 const params=tone=>{const x=parse(J[tone]);if(!x.syn)return null;const p={...B,...x.syn};const pad=a=>[0,1,2,3].map(i=>a[i]??(a===p.l?0:a[a.length-1]??0));
  p.w=pad(x.syn.w||B.w);p.r=pad(x.syn.r||B.r);p.t=[0,1,2,3].map(i=>(x.syn.t||[])[i]||0);p.l=[0,1,2,3].map(i=>(x.syn.l||[1])[i]||0);p.on=[0,1,2,3].map(i=>(x.syn.on||[1])[i]||0);
  p.cut=cl(p.cut+(J.cut-.5)*.8);p.emph=cl(p.emph+(J.res-.5)*1.2,0,1);p.aa=cl(p.aa+(J.att-.5)*1.2);p.fa=cl(p.fa+(J.att-.5)*1.2);p.ar=cl(p.ar+(J.rel-.5)*1.2);
  if(J.fxCh>=0)p.chorus=J.fxCh;if(J.fxUni>=0)p.uni=J.fxUni;p.dly=J.dly*.5;p.dlyF=.25+J.dly*.3;p.dlyT=Math.min(2,60/(api.bpm()||120)*(DLY[J.dlyT]||.75));p.vol=J.vol**2*1.4*(tone==='lo'?J.bal:1);p.rev=J.rev*.7;return p};
 const push=()=>{for(const t of ['up','lo']){const p=params(t);if(p)eng[t].set(p)}};push();
 let bpm0=0;setInterval(()=>{const b=api.bpm();if(b!==bpm0){bpm0=b;push()}},500);
 const prep=tone=>{const x=parse(J[tone]);if(x.kind&&x.inst)try{api.prepKb?.(x.kind,x.inst)}catch(e){}};
 HOOK.bend.add(st=>{eng.up.set({bend:st});eng.lo.set({bend:st})});
 HOOK.modw.add(v=>{eng.up.set({modw:v});eng.lo.set({modw:v})});
 /* one key (or chord) to the tones: Single = upper, Layer = both, Split = lower below the split point */
 const route=(notes,t,v)=>{const g={up:[],lo:[]};
  for(const n of notes){if(J.mode==='single')g.up.push(n);else if(J.mode==='layer'){g.up.push(n);g.lo.push(n)}else (n<J.split?g.lo:g.up).push(n)}
  const hs=[];for(const tone of ['up','lo']){if(!g[tone].length)continue;const x=parse(J[tone]),ns=g[tone].map(n=>n+12*(J[tone+'Oct']||0)),vv=tone==='lo'&&J.mode!=='split'?v*J.bal:v;
   if(x.syn)hs.push(eng[tone].play(ns,t,vv));else if(x.kind&&x.inst)hs.push(api.rec(x.kind,x.inst,ns,t,tone==='lo'&&J.mode==='split'?v*J.bal:vv))}
  return {off(t2){hs.forEach(h=>{try{h?.off?.(t2)}catch(e){}})}}};
 const arp=makeArp(api,()=>J,(n,t,v,d)=>route([n],t,v).off(t+d));
 const opts=cur=>{const e=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');let h='';
  for(const [kind,lab] of REC){const L=api.kbSounds?.(kind)?.list||[];if(!L.length)continue;h+=`<optgroup label="${e(lab)} · recorded">${L.map(n=>{const v='rec:'+kind+':'+n;return `<option value="${e(v)}"${v===cur?' selected':''}>${e(n)}</option>`}).join('')}</optgroup>`}
  for(const [cat,list] of Object.entries(SYN))h+=`<optgroup label="${e(cat)}">${Object.keys(list).map(n=>{const v='syn:'+cat+':'+n;return `<option value="${e(v)}"${v===cur?' selected':''}>${e(n)}</option>`}).join('')}</optgroup>`;return h};
 const CATS=[...REC.map(([k,l])=>['rec:'+k,l.replace(/ \(.*/,'')]),...Object.keys(SYN).map(c=>['syn:'+c,c])];
 const tname=v=>{const x=parse(v);return toneName(v,x.syn?x.name:x.inst||'—')};
 const lcd=()=>{const el=document.getElementById('jdLcd');if(!el)return;const m={single:'SINGLE',layer:'LAYER',split:'SPLIT '+NN[J.split%12]+(Math.floor(J.split/12)-1)}[J.mode];
  el.innerHTML='';const a=document.createElement('div'),b=document.createElement('small');a.textContent=(J.mode==='single'?'':'U ')+tname(J.up);b.textContent=m+(J.mode!=='single'?' · L '+tname(J.lo):'')+(J.cm?' · CHORD '+J.cmForm:'')+(J.arpMode!=='off'?' · ARP '+J.arpMode.toUpperCase():'');el.append(a,b)};
 const catSync=()=>{const x=String(J.up);box.querySelectorAll('.vs-cats button').forEach(b=>b.classList.toggle('on',x.startsWith(b.dataset.c+':')))};
 box.className='vs-panel vs-jd';
 const render=()=>{box.innerHTML=`<div class="vs-head"><span class="vs-name">Juno-D6-style</span><span class="vs-sub">performance synth · plays only on the keyboard</span><div id="jdLcd" class="vs-lcd" role="status" aria-live="polite"></div><span class="vs-sp"></span>
  ${seg('mode','Key mode',[['single','Single'],['layer','Layer'],['split','Split']],'Layer: two sounds at once. Split: the lower sound below the split point, the upper above')}</div>
 <div class="vs-rows">
  <div class="vs-sec"><h4>Patches</h4><div class="vs-cats" role="group" aria-label="Patch category (upper tone)">${CATS.map(([c,l])=>`<button type="button" data-c="${c}">${l}</button>`).join('')}</div>
   <div class="vs-line" style="margin-top:8px"><div class="vs-tone"><label for="jdUp">Upper tone</label><select id="jdUp">${opts(J.up)}</select></div>${seg('upOct','Octave',[[-2,'-2'],[-1,'-1'],[0,'0'],[1,'+1'],[2,'+2']])}</div>
   <div class="vs-line" id="jdLoRow"${J.mode==='single'?' hidden':''}><div class="vs-tone"><label for="jdLo">Lower tone</label><select id="jdLo">${opts(J.lo)}</select></div>${seg('loOct','Octave',[[-2,'-2'],[-1,'-1'],[0,'0'],[1,'+1'],[2,'+2']])}${knob('bal','Lower level',{def:.8})}
    <div class="vs-tone"${J.mode==='split'?'':' hidden'} id="jdSplitRow"><label for="jdSplit">Split point</label><select id="jdSplit">${Array.from({length:49},(_,i)=>36+i).map(m=>`<option value="${m}"${m===J.split?' selected':''}>${NN[m%12]}${Math.floor(m/12)-1}</option>`).join('')}</select></div></div>
   <p class="vs-note">Patches marked "recorded" are Pulse 16's real recorded instruments. Only the Synth categories are synthesized.</p></div>
  <div class="vs-sec"><h4>Real-time</h4><div class="vs-line">${knob('cut','Cutoff',{def:.5,big:true})}${knob('res','Resonance',{def:.5,big:true})}${knob('att','Attack',{def:.5,big:true})}${knob('rel','Release',{def:.5,big:true})}</div>
   <p class="vs-note">Centre = the patch as made. These change the synth patches while you play.</p></div>
  <div class="vs-sec"><h4>Chord memory</h4><div class="vs-line">${sw('cm','On','One key plays the whole stored chord shape')}<div class="vs-tone"><label for="jdForm">Chord</label><select id="jdForm">${Object.keys(FORMS).map(f=>`<option${f===J.cmForm?' selected':''}>${f}</option>`).join('')}</select></div></div></div>
  <div class="vs-sec"><h4>Arpeggio</h4><div class="vs-line">${seg('arpMode','Mode',ARP_MODES)}</div><div class="vs-line">${seg('arpRate','Rate',ARP_RATES)}${seg('arpOct','Octaves',[[1,'1'],[2,'2'],[3,'3']])}</div><div class="vs-line">${knob('arpGate','Gate',{min:.1,max:1,def:.6})}${sw('arpHold','Hold','Hold: the arpeggio keeps going after you let go, until you play new keys')}</div></div>
  <div class="vs-sec"><h4>Effects</h4><div class="vs-line">${seg('fxCh','Chorus',[[-1,'Patch'],[0,'Off'],[1,'I'],[2,'II']])}${seg('fxUni','Unison',[[-1,'Patch'],[1,'Off'],[3,'3'],[5,'5'],[7,'7']],'Several slightly detuned copies of each oscillator: thicker sound')}</div><div class="vs-line">${knob('dly','Delay',{def:0})}${seg('dlyT','Delay time',[['8','1/8'],['8d','1/8.'],['4','1/4'],['4d','1/4.']],'In time with the band')}</div><div class="vs-line">${knob('rev','Reverb',{def:.25})}${knob('vol','Volume',{def:.75,big:true})}</div>
   <p class="vs-note">Chorus and delay work on the synth patches; recorded patches keep their own instrument's effects.</p></div>
 </div>`;
  refresh=bindPanel(box,k=>J[k],(k,v)=>{J[k]=v;if(k==='mode'){document.getElementById('jdLoRow').hidden=v==='single';document.getElementById('jdSplitRow').hidden=v!=='split';if(v!=='single')prep('lo')}
   if(k==='arpMode'&&v==='off'||k==='arpHold'&&!v)arp.stop();push();save();lcd()});
  lcd();catSync()};
 let refresh=()=>{};render();
 box.addEventListener('change',e=>{const id=e.target.id;
  if(id==='jdUp'||id==='jdLo'){const tone=id==='jdUp'?'up':'lo';eng[tone].panic();J[tone]=e.target.value;prep(tone);push();save();lcd();catSync()}
  else if(id==='jdSplit'){J.split=+e.target.value;save();lcd()}else if(id==='jdForm'){J.cmForm=e.target.value;save();lcd()}});
 box.addEventListener('click',e=>{const b=e.target.closest('.vs-cats button');if(!b)return;const s=document.getElementById('jdUp'),o=[...s.options].find(o=>o.value.startsWith(b.dataset.c+':'));
  if(o&&!String(J.up).startsWith(b.dataset.c+':')){s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}))}});
 box.addEventListener('pointerdown',e=>{if(e.target.id==='jdUp'||e.target.id==='jdLo'){const s=e.target,v=s.value;s.innerHTML=opts(v)}}); /* the recorded lists can grow (own instruments) */
 const show=k=>{box.hidden=k!=='juno';if(!box.hidden&&api.ctx()){for(const t of ['up','lo'])if(parse(J[t]).syn)eng[t].load().catch(()=>{});prep('up');if(J.mode!=='single')prep('lo')}};
 HOOK.show.add(show);try{show(JSON.parse(localStorage.getItem('pulse16synth')||'{}').kbSnd)}catch(e){}
 const jdGuess=D=>{const tn=matchTone(D),[c,n]=tn.split(':'),b={...B,...(SYN[c]?.[n]||{})}; /* Match a sound: nearest tone, then its Cutoff/Resonance/Attack/Release knobs */
  const c5=v=>Math.max(0,Math.min(1,v));return {up:'syn:'+tn,mode:'single',
  cut:c5(.5+(CUTI(D.cutHz,b.ktrk??.33,D.note)-b.cut)/.8),res:c5(.5+(D.res*.8-(b.emph||0))/1.2),att:c5(.5+(TMI(D.att/1.44)-(b.aa||0))/1.2),rel:c5(.5+(TMI(D.rel/.77)-(b.ar??.2))/1.2)}};
 const jdApply=o=>{const {dist,start,ms,...x}=o;eng.up.panic();eng.lo.panic();Object.assign(J,x);prep('up');push();save();render()};
 HOOK.match?.set('juno',D=>jdApply(jdGuess(D)));
 HOOK.fit?.set('juno',{std:()=>({...DEF,mode:J.mode,split:J.split,up:J.up,lo:J.lo}),name:'Juno-D6-style',guess:jdGuess,apply:jdApply,get:()=>JSON.parse(JSON.stringify(J)),put:s=>{J={...s};eng.up.panic();eng.lo.panic();prep('up');push();save();render()},set:o=>{Object.assign(J,o);push();save();refresh?.()},play:(n,t,v)=>route(n,t,v)});
 return {tone:(notes,t,v)=>route(notes,t,v),play(notes,t,v,m){const ns=J.cm&&m!=null?FORMS[J.cmForm].map(x=>m+x):notes;return arp.on()?arp.press(ns,t,v):route(ns,t,v)},J:()=>J,eng};
}
