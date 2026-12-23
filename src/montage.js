// Montage M8x-style workstation for the keyboard (Dary, Dec 20 2026: "lägg till ... Yamaha Montage M8x").
// A Performance of up to 4 parts. Each part has a tone, a key zone (low and high key), an octave and a level, so you can
// layer and split freely. There is a Super Knob that sweeps brightness and space on every part at once, 8 Scenes (Super Knob
// position + which parts play), an arpeggiator, effects and high polyphony (12 voices per synth part).
// Acoustic-type tones use Pulse 16's own RECORDED instruments. Only the Synth and FM categories are synthesized,
// and only while "Keyboard plays: Montage M8x-style" is picked by hand (see the rule in src/vsynth.js).
import {makeSynth,makeArp,knob,seg,sw,bindPanel,HOOK,ARP_MODES,ARP_RATES,matchTone} from './vsynth.js';
import {B,SYN as JSYN,REC} from './juno.js';

const FM={
 'FM E.Piano':{w:[8,8],r:[2,2],fmr:[1,14],fmi:[.06,.85],fme:[0,1],fmv:.7,l:[1,.45],on:[1,1],cut:1,cont:0,fa:0,fd:.5,fs:0,aa:0,ad:.8,as:0,ar:.45,chorus:1,gain:1.27}, /* DX7 E.PIANO 1 layout: soft 1:1 body + 14:1 tine that dies fast, brighter when played harder */
 'FM Bell':{w:[8,8],r:[2,3],fmr:[3.5,1],fmi:[1.2,.3],fme:[.6,.6],fmv:.5,l:[1,.3],on:[1,1],cut:1,cont:0,fd:.62,fs:0,ad:.72,as:0,ar:.68,chorus:1,gain:2.2},
 'FM Bass':{mode:0,w:[8],r:[1],fmr:[1],fmi:[1.5],fmv:.5,cut:.8,cont:0,fd:.36,fs:.1,ad:.5,as:.7,ar:.12,chorus:0,gain:2},
 'FM Brass':{w:[8,8],t:[0,.06],fmr:[1,1],fmi:[.8,.7],fmv:.4,l:[1,.8],on:[1,1],cut:.9,cont:0,fa:.3,fd:.5,fs:.7,aa:.25,ad:.5,as:.9,ar:.3,gain:1.8},
 'FM Clav':{w:[8],fmr:[3],fmi:[1],fmv:.6,cut:1,cont:0,fd:.35,fs:.05,ad:.45,as:0,ar:.2,gain:2.2}};
const SYN={...JSYN,'FM':FM};
const PERF={
 'Piano + strings':[{tone:'rec:piano:',lo:21,hi:108,oct:0,lvl:1},{tone:'rec:lead:strings',lo:21,hi:108,oct:0,lvl:.55},{on:0},{on:0}],
 'Bass | E.Piano split':[{tone:'syn:FM:FM Bass',lo:21,hi:54,oct:-1,lvl:1},{tone:'syn:FM:FM E.Piano',lo:55,hi:108,oct:0,lvl:1},{on:0},{on:0}],
 'FM E.Piano + pad':[{tone:'syn:FM:FM E.Piano',lo:21,hi:108,oct:0,lvl:1},{tone:'syn:Synth Pad:Warm pad',lo:21,hi:108,oct:0,lvl:.45},{on:0},{on:0}],
 'Synth stack':[{tone:'syn:Synth Lead:Super saw lead',lo:21,hi:108,oct:0,lvl:.9},{tone:'syn:Synth Pad:Super saw pad',lo:21,hi:108,oct:0,lvl:.5},{tone:'syn:Synth Bass:Sub bass',lo:21,hi:108,oct:-1,lvl:.6},{on:0}],
 'Bells over brass':[{tone:'syn:FM:FM Bell',lo:60,hi:108,oct:1,lvl:.7},{tone:'syn:Synth Brass:Poly brass',lo:21,hi:108,oct:0,lvl:.8},{on:0},{on:0}],
 'Single: FM Clav':[{tone:'syn:FM:FM Clav',lo:21,hi:108,oct:0,lvl:1},{on:0},{on:0},{on:0}]};
const NN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],nn=m=>NN[m%12]+(Math.floor(m/12)-1);
const part=(o={})=>({on:1,tone:'syn:FM:FM E.Piano',lo:21,hi:108,oct:0,lvl:.8,...o});
const DEF={perf:'FM E.Piano + pad',parts:PERF['FM E.Piano + pad'].map(part),sk:0,scene:0,scenes:Array.from({length:8},(_,i)=>({sk:i/7,mute:[0,0,0,0]})),chorus:-1,dly:0,rev:.3,vol:.75,
 arpMode:'off',arpOct:1,arpRate:'16',arpGate:.6,arpHold:0};
const LS='pulse16montage',cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));

export function initMontage(api){
 const box=document.getElementById('mtPanel');if(!box)return null;
 let M=JSON.parse(JSON.stringify(DEF));try{const s=JSON.parse(localStorage.getItem(LS)||'null');if(s&&Array.isArray(s.parts)&&s.parts.length===4)M={...M,...s}}catch(e){}
 let tm=0;const save=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{localStorage.setItem(LS,JSON.stringify(M))}catch(e){}},250)};
 const eng=[0,1,2,3].map(()=>makeSynth(api,{voices:12}));
 const recList=kind=>api.kbSounds?.(kind)?.list||[];
 /* a recorded tone named by a word ("strings") or empty (the first one) resolves to a real instrument of that kind */
 const parse=v=>{const [t,a,...b]=String(v||'').split(':');const n=b.join(':');if(t==='syn')return {syn:SYN[a]?.[n],cat:a,name:n};
  if(t==='rec'){const L=recList(a);const hit=L.includes(n)?n:L.find(x=>n&&x.toLowerCase().includes(n.toLowerCase()))||L[0];return hit?{kind:a,inst:hit}:{}}return {}};
 const params=i=>{const x=parse(M.parts[i].tone);if(!x.syn)return null;const s=x.syn,p={...B,...s};
  for(const k of ['w','r','fmr'])p[k]=[0,1,2,3].map(j=>(s[k]||B[k]||[2])[j]??(s[k]||[2]).at(-1));
  p.fmr=[0,1,2,3].map(j=>(s.fmr||[])[j]??1);p.fmi=[0,1,2,3].map(j=>(s.fmi||[])[j]??0);p.fme=[0,1,2,3].map(j=>(s.fme||[])[j]??.75);p.fmv=s.fmv??0;p.t=[0,1,2,3].map(j=>(s.t||[])[j]||0);p.l=[0,1,2,3].map(j=>(s.l||[1])[j]||0);p.on=[0,1,2,3].map(j=>(s.on||[1])[j]||0);
  const sk=M.sk;p.cut=cl(p.cut+sk*.35);p.emph=cl(p.emph+sk*.15);if(M.chorus>=0)p.chorus=M.chorus;p.dly=cl(M.dly+sk*.25)*.5;p.dlyF=.3+sk*.2;p.dlyT=Math.min(2,60/(api.bpm()||120)*.75);
  p.vol=M.vol**2*1.4*M.parts[i].lvl;p.rev=cl(M.rev+sk*.35)*.7;return p};
 const push=()=>M.parts.forEach((_,i)=>{const p=params(i);if(p)eng[i].set(p)});push();
 let bpm0=0;setInterval(()=>{const b=api.bpm();if(b!==bpm0){bpm0=b;push()}},500);
 const prep=()=>M.parts.forEach(pt=>{if(!pt.on)return;const x=parse(pt.tone);if(x.kind)try{api.prepKb?.(x.kind,x.inst)}catch(e){}});
 HOOK.bend.add(st=>eng.forEach(e=>e.set({bend:st})));HOOK.modw.add(v=>eng.forEach(e=>e.set({modw:v})));
 const muted=i=>!M.parts[i].on||!!M.scenes[M.scene]?.mute?.[i];
 const route=(notes,t,v)=>{const hs=[];M.parts.forEach((pt,i)=>{if(muted(i))return;const ns=notes.filter(n=>n>=pt.lo&&n<=pt.hi).map(n=>n+12*pt.oct);if(!ns.length)return;const x=parse(pt.tone);
   if(x.syn)hs.push(eng[i].play(ns,t,v));else if(x.kind)hs.push(api.rec(x.kind,x.inst,ns,t,v*pt.lvl))});
  return {off(t2){hs.forEach(h=>{try{h?.off?.(t2)}catch(e){}})}}};
 const arp=makeArp(api,()=>M,(n,t,v,d)=>route([n],t,v).off(t+d));
 const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
 const opts=cur=>{let h='';for(const [kind,lab] of REC){const L=recList(kind);if(L.length)h+=`<optgroup label="${esc(lab)} · recorded">${L.map(n=>{const v='rec:'+kind+':'+n;return `<option value="${esc(v)}"${v===cur?' selected':''}>${esc(n)}</option>`}).join('')}</optgroup>`}
  for(const [cat,list] of Object.entries(SYN))h+=`<optgroup label="${esc(cat==='FM'?'FM (synthesized)':cat)}">${Object.keys(list).map(n=>{const v='syn:'+cat+':'+n;return `<option value="${esc(v)}"${v===cur?' selected':''}>${esc(n)}</option>`}).join('')}</optgroup>`;return h};
 const keyOpts=cur=>Array.from({length:88},(_,i)=>21+i).map(m=>`<option value="${m}"${m===cur?' selected':''}>${nn(m)}</option>`).join('');
 const curVal=pt=>{const x=parse(pt.tone);return x.syn?pt.tone:x.kind?'rec:'+x.kind+':'+x.inst:pt.tone};
 const lcd=()=>{const el=document.getElementById('mtLcd');if(!el)return;el.innerHTML='';const a=document.createElement('div'),b=document.createElement('small');
  a.textContent=M.perf||'Own performance';b.textContent=`SCENE ${M.scene+1} · SUPER KNOB ${Math.round(M.sk*100)} · ${M.parts.filter((_,i)=>!muted(i)).length} PARTS`+(M.arpMode!=='off'?' · ARP':'');el.append(a,b)};
 let refresh=()=>{};
 box.className='vs-panel vs-mt';
 const render=()=>{box.innerHTML=`<div class="vs-head"><span class="vs-name">Montage M8x-style</span><span class="vs-sub">workstation · 4-part performance · plays only on the keyboard</span><div id="mtLcd" class="vs-lcd" role="status" aria-live="polite"></div><span class="vs-sp"></span>
  <select id="mtPerf" aria-label="Performance"><option value="">${M.perf?'Choose a performance…':'Own performance'}</option>${Object.keys(PERF).map(k=>`<option${M.perf===k?' selected':''}>${k}</option>`).join('')}</select></div>
 <div class="vs-rows">
  <div class="vs-sec"><h4>Parts</h4>${M.parts.map((pt,i)=>`<div class="vs-line mt-part" data-part="${i}">
   <button type="button" class="vs-sw${pt.on?' on':''}" data-pon="${i}" aria-pressed="${!!pt.on}"><i></i>${i+1}</button>
   <div class="vs-tone"><label for="mtTone${i}">Tone</label><select id="mtTone${i}" data-ptone="${i}">${opts(curVal(pt))}</select></div>
   <div class="vs-tone"><label for="mtLo${i}">Low key</label><select id="mtLo${i}" data-plo="${i}">${keyOpts(pt.lo)}</select></div>
   <div class="vs-tone"><label for="mtHi${i}">High key</label><select id="mtHi${i}" data-phi="${i}">${keyOpts(pt.hi)}</select></div>
   <div class="vs-tone"><label for="mtOct${i}">Octave</label><select id="mtOct${i}" data-poct="${i}">${[-2,-1,0,1,2].map(o=>`<option value="${o}"${o===pt.oct?' selected':''}>${o>0?'+':''}${o}</option>`).join('')}</select></div>
   ${knob('lvl'+i,'Level',{def:.8})}</div>`).join('')}
   <p class="vs-note">Tones marked "recorded" are Pulse 16's real recordings. Only the Synth and FM groups are synthesized. Set Low/High key to split the keyboard between parts.</p></div>
  <div class="vs-sec"><h4>Motion control</h4><div class="vs-line">${knob('sk','Super Knob',{def:0,big:true,title:'Sweeps every part at once: brighter, more space and echo'})}</div>
   <div class="vs-line"><div class="vs-seg"><span class="vs-sl">Scenes</span><span class="vs-sb">${M.scenes.map((_,i)=>`<button type="button" data-scene="${i}" class="${M.scene===i?'on':''}">${i+1}</button>`).join('')}</span></div></div>
   <div class="vs-line"><button type="button" class="btn sm" id="mtStore" title="Store the Super Knob and which parts play into the current scene">Store scene</button></div></div>
  <div class="vs-sec"><h4>Arpeggio</h4><div class="vs-line">${seg('arpMode','Mode',ARP_MODES)}</div><div class="vs-line">${seg('arpRate','Rate',ARP_RATES)}${seg('arpOct','Octaves',[[1,'1'],[2,'2'],[3,'3']])}</div><div class="vs-line">${knob('arpGate','Gate',{min:.1,max:1,def:.6})}${sw('arpHold','Hold')}</div></div>
  <div class="vs-sec"><h4>Effects</h4><div class="vs-line">${seg('chorus','Chorus',[[-1,'Tone'],[0,'Off'],[1,'I'],[2,'II']])}</div><div class="vs-line">${knob('dly','Delay',{def:0})}${knob('rev','Reverb',{def:.3})}${knob('vol','Volume',{def:.75,big:true})}</div>
   <p class="vs-note">Effects and Super Knob work on the synthesized tones; recorded tones keep their own instrument's effects.</p></div>
 </div>`;
  refresh=bindPanel(box,k=>/^lvl\d$/.test(k)?M.parts[+k[3]].lvl:M[k],(k,v)=>{if(/^lvl\d$/.test(k))M.parts[+k[3]].lvl=v;else M[k]=v;if(k==='arpMode'&&v==='off'||k==='arpHold'&&!v)arp.stop();push();save();lcd()});lcd()};
 render();
 const own=()=>{if(M.perf){M.perf='';const s=document.getElementById('mtPerf');if(s){s.value='';s.options[0].textContent='Own performance'}}};
 box.addEventListener('change',e=>{const t=e.target,d=t.dataset;
  if(t.id==='mtPerf'&&t.value){M.perf=t.value;M.parts=PERF[t.value].map(o=>o.on===0?part({on:0}):part(o));eng.forEach(x=>x.panic());push();prep();save();render();return}
  if(d.ptone!=null){const i=+d.ptone;eng[i].panic();M.parts[i].tone=t.value;own();push();prep()}
  else if(d.plo!=null)M.parts[+d.plo].lo=+t.value;else if(d.phi!=null)M.parts[+d.phi].hi=+t.value;else if(d.poct!=null)M.parts[+d.poct].oct=+t.value;else return;own();save();lcd()});
 box.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
  if(t.dataset.pon!=null){const i=+t.dataset.pon,pt=M.parts[i];pt.on=pt.on?0:1;t.classList.toggle('on',!!pt.on);t.setAttribute('aria-pressed',String(!!pt.on));if(!pt.on)eng[i].panic();else prep();own();save();lcd();return}
  if(t.dataset.scene!=null){M.scene=+t.dataset.scene;const sc=M.scenes[M.scene];M.sk=sc.sk;box.querySelectorAll('[data-scene]').forEach(b=>b.classList.toggle('on',+b.dataset.scene===M.scene));push();refresh();save();lcd();return}
  if(t.id==='mtStore'){M.scenes[M.scene]={sk:M.sk,mute:M.parts.map(p=>p.on?0:1)};save();lcd()}});
 box.addEventListener('pointerdown',e=>{const s=e.target.closest?.('[data-ptone]');if(s){const v=s.value;s.innerHTML=opts(v)}});
 const show=k=>{box.hidden=k!=='montage';if(!box.hidden&&api.ctx()){M.parts.forEach((pt,i)=>{if(pt.on&&parse(pt.tone).syn)eng[i].load().catch(()=>{})});prep()}};
 HOOK.show.add(show);try{show(JSON.parse(localStorage.getItem('pulse16synth')||'{}').kbSnd)}catch(e){}
 const mtApply=o=>{M.perf='';M.parts=[part({tone:o.tone,lvl:1}),part({on:0}),part({on:0}),part({on:0})];eng.forEach(x=>x.panic());push();prep();save();render()}; /* Match a sound: part 1 gets the nearest synth tone */
 HOOK.match?.set('montage',D=>mtApply({tone:'syn:'+matchTone(D)}));
 HOOK.fit?.set('montage',{std:n=>({...JSON.parse(JSON.stringify(DEF)),scenes:M.scenes,perf:PERF[n]?n:'',parts:PERF[n]?PERF[n].map(o=>o.on===0?part({on:0}):part(o)):M.parts.map(p=>part({tone:p.tone,on:p.on,lo:p.lo,hi:p.hi}))}),name:'Montage M8x-style',guess:D=>({tone:'syn:'+matchTone(D)}),apply:mtApply,get:()=>JSON.parse(JSON.stringify(M)),put:s=>{M={...s};eng.forEach(x=>x.panic());push();prep();save();render()},set:o=>{Object.assign(M,o);push();save();refresh?.()},play:(n,t,v)=>route(n,t,v)});
 return {tone:(notes,t,v)=>route(notes,t,v),play(notes,t,v){return arp.on()?arp.press(notes,t,v):route(notes,t,v)},eng,M:()=>M};
}
export const AUDIT={FM,PERF}; /* for tools/synth-audit */
