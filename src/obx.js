// OB-X8-style analog polysynth for the keyboard (Dary, Dec 20 2026: "lägg till ... Oberheim OB-X8").
// 8 voices, each VCO 1 + VCO 2 with saw and pulse (both can be on), pulse width + PWM, VCO 2 interval and detune, noise,
// the 2-pole (12 dB, OB-X/SEM-style) or 4-pole filter, filter and amp ADSR, LFO (vibrato, PWM, filter), Poly or Unison,
// portamento, Vintage (voice-to-voice drift), arpeggiator. Plays ONLY when picked by hand (see the rule in src/vsynth.js).
import {makeSynth,makeArp,knob,seg,sw,bindPanel,hz,ms,HOOK,ARP_MODES,ARP_RATES,TMI,CUTI,matchTone} from './vsynth.js';

const DEF={voice:'poly',s1:1,p1:0,s2:1,p2:0,pw:.5,v2:0,det:.12,l1:1,l2:.85,noise:0,fmode:1,cut:.5,res:.25,env:.4,ktrk:.5,fa:.05,fd:.45,fs:.5,aa:.02,ad:.45,as:.85,ar:.35,
 lrate:.45,lwave:0,vib:0,pwm:0,lfilt:0,porta:0,vint:.35,vel:.4,svf:0,sync:0,fe2:0,pan:.5,vol:.75,rev:.15,arpMode:'off',arpOct:1,arpRate:'16',arpGate:.6,arpHold:0};
const PRE={
 'Big poly stab':{s1:1,s2:1,det:.15,cut:.62,res:.12,env:.35,fd:.38,fs:.55,ad:.5,as:.9,ar:.3},
 'Oberheim-style brass':{det:.18,cut:.32,res:.1,env:.5,fa:.35,fd:.5,fs:.55,aa:.28,as:.9,ar:.35},
 'Warm strings':{p1:1,s1:0,p2:0,s2:1,det:.2,pwm:.35,lrate:.3,cut:.45,res:.05,env:.15,fa:.55,aa:.6,ad:.6,as:1,ar:.62,rev:.35},
 'PWM pad':{s1:0,p1:1,s2:0,p2:1,pw:.4,pwm:.5,lrate:.25,cut:.5,env:.2,aa:.55,as:1,ar:.65,rev:.4},
 'Unison lead':{voice:'unison',det:.22,cut:.55,res:.3,env:.35,porta:.3,vib:.08,lrate:.55,ar:.25},
 'Deep bass (4-pole)':{fmode:0,v2:-12,det:.06,cut:.25,res:.3,env:.5,fd:.38,fs:.25,ad:.45,as:.8,ar:.15,rev:.03},
 'Vintage keys':{s1:0,p1:1,s2:0,p2:1,pw:.3,det:.1,cut:.4,res:.15,env:.45,fd:.5,fs:.1,ad:.6,as:.15,ar:.45},
 'Sync sweep lead':{voice:'unison',s1:1,l1:.45,s2:1,l2:1,sync:1,fe2:.45,v2:7,det:.05,cut:.62,res:.2,env:.25,fa:0,fd:.55,fs:.2,aa:.02,as:.9,ar:.3,porta:.15},
 'Fifth sweep':{v2:7,det:.08,cut:.2,res:.55,env:.7,fa:.55,fd:.65,fs:.3,aa:.2,as:.9,ar:.5,rev:.3}};
const LS='pulse16obx';
const wp=P=>{const uni=P.voice==='unison',d=P.det*.3,sp=uni?.06:0;
 return {mode:uni?0:2,trig:1,glide:P.porta,gl:P.porta>0?1:0,r:[2,2,2,2],w:[2,3,2,3],t:[-sp,sp,P.v2+d,P.v2+d+sp],l:[P.l1,P.l1*.85,P.l2,P.l2*.85],on:[P.s1,P.p1,P.s2,P.p2],pw:[P.pw,P.pw,P.pw,P.pw],
  noise:P.noise,ncol:0,fmode:P.fmode,cut:P.cut,emph:P.res,cont:P.env,ktrk:P.ktrk,fa:P.fa,fd:P.fd,fs:P.fs,aa:P.aa,ad:P.ad,as:P.as,ar:P.ar,dsw:2,lrate:P.lrate,lwave:P.lwave,lpitch:P.vib,lfilt:P.lfilt,modw:0,
  mods:P.pwm>0?[{s:0,d:'pw',a:P.pwm}]:[],vel:P.vel,drift:P.vint*(uni?2.5:1.2),vint:P.vint,svf:P.svf,sync:P.sync,fe2:P.fe2,vpan:P.pan,rr:1,drive:0,tone:.6,chorus:0,dly:0,gain:P.fmode?1.1:1.6,vol:(P.vol**2)*1.4,rev:P.rev*.7}};

export function initObx(api){
 const box=document.getElementById('obPanel');if(!box)return null;
 let P={...DEF};try{P={...DEF,...JSON.parse(localStorage.getItem(LS)||'{}')}}catch(e){}
 let tm=0;const save=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{localStorage.setItem(LS,JSON.stringify(P))}catch(e){}},250)};
 const syn=makeSynth(api,{voices:8}),push=()=>syn.set(wp(P));push();
 const arp=makeArp(api,()=>P,(n,t,v,d)=>syn.play([n],t,v).off(t+d));
 HOOK.bend.add(st=>syn.set({bend:st}));HOOK.modw.add(v=>syn.set({modw:v}));
 box.className='vs-panel vs-ob';
 box.innerHTML=`<div class="vs-head"><span class="vs-name">OB-X8-style</span><span class="vs-sub">8-voice analog polysynth · 2-pole / 4-pole filter · plays only on the keyboard</span><span class="vs-sp"></span>
  <select id="obPreset" aria-label="OB-X8-style sound"><option value="">${P.preset?'Choose a sound…':'Own sound'}</option>${Object.keys(PRE).map(k=>`<option value="${k}"${P.preset===k?' selected':''}>${k}</option>`).join('')}</select><button class="btn" type="button" id="obInit">Init</button></div>
 <div class="vs-rows">
  <div class="vs-sec"><h4>Control</h4><div class="vs-line">${seg('voice','Voices',[['poly','Poly'],['unison','Unison']],'Unison: all voices stacked on one note, fat and detuned')}</div><div class="vs-line">${knob('porta','Portamento',{def:0})}${knob('vint','Vintage',{def:.35,title:'Vintage: how much the eight voices differ in tuning, filter and envelope speed, and how much they drift'})}${knob('pan','Voice pan',{def:.5,title:'Spreads the eight voices across the stereo field, like the OB-X8 voice panning'})}${knob('vel','Velocity',{def:.4})}</div></div>
  <div class="vs-sec"><h4>VCO 1</h4><div class="vs-line">${sw('s1','Saw')}${sw('p1','Pulse')}</div><div class="vs-line">${knob('pw','Pulse width',{min:.05,max:.95,def:.5})}${knob('l1','Level',{def:1})}</div></div>
  <div class="vs-sec"><h4>VCO 2</h4><div class="vs-line">${sw('s2','Saw')}${sw('p2','Pulse')}${sw('sync','Sync','Hard sync: VCO 2 restarts with every cycle of VCO 1. Sweep it with Filter env → VCO 2')}${knob('fe2','Fil env→VCO2',{def:0,title:'The filter envelope sweeps the pitch of VCO 2 (classic sync sweep)'})}</div><div class="vs-line">${knob('v2','Interval',{min:-12,max:24,step:1,def:0,title:'VCO 2 pitch in semitones against VCO 1'})}${knob('det','Detune',{def:.12})}${knob('l2','Level',{def:.85})}${knob('noise','Noise',{def:0})}</div></div>
  <div class="vs-sec"><h4>Filter</h4><div class="vs-line">${seg('fmode','Type',[[1,'2-pole'],[0,'4-pole']],'2-pole: the open, brassy Oberheim sound. 4-pole: rounder and deeper')}${seg('svf','2-pole mode',[[0,'LP'],[1,'BP'],[2,'HP'],[3,'Notch']],'The SEM-style 2-pole filter as low-pass, band-pass, high-pass or notch')}${seg('ktrk','Key track',[[0,'Off'],[.5,'Half'],[1,'Full']])}</div>
   <div class="vs-line">${knob('cut','Cutoff',{def:.5,big:true})}${knob('res','Resonance',{def:.25,big:true})}${knob('env','Env amount',{def:.4,big:true})}</div>
   <div class="vs-line">${knob('fa','Attack',{def:.05})}${knob('fd','Decay',{def:.45})}${knob('fs','Sustain',{def:.5})}</div></div>
  <div class="vs-sec"><h4>Amp</h4><div class="vs-line">${knob('aa','Attack',{def:.02})}${knob('ad','Decay',{def:.45})}${knob('as','Sustain',{def:.85})}${knob('ar','Release',{def:.35})}</div></div>
  <div class="vs-sec"><h4>LFO</h4><div class="vs-line">${knob('lrate','Rate',{def:.45,max:1.153,title:'LFO rate, about 0.05 to 50 Hz'})}${seg('lwave','Wave',[[3,'Sine'],[0,'Tri'],[1,'Square'],[2,'S&H']])}</div><div class="vs-line">${knob('vib','Vibrato',{def:0})}${knob('pwm','PWM',{def:0})}${knob('lfilt','Filter',{def:0})}</div></div>
  <div class="vs-sec"><h4>Output</h4><div class="vs-line">${knob('vol','Volume',{def:.75,big:true})}${knob('rev','Reverb',{def:.15})}</div></div>
  <div class="vs-sec"><h4>Arpeggiator</h4><div class="vs-line">${seg('arpMode','Mode',ARP_MODES)}</div><div class="vs-line">${seg('arpRate','Rate',ARP_RATES)}${seg('arpOct','Octaves',[[1,'1'],[2,'2'],[3,'3']])}</div><div class="vs-line">${knob('arpGate','Gate',{min:.1,max:1,def:.6})}${sw('arpHold','Hold')}</div></div>
 </div>`;
 const fmt={cut:hz,fa:ms,fd:ms,ad:ms,aa:ms,ar:ms,v2:v=>(v>0?'+':'')+v,pw:v=>Math.round(v*100)+'%'};
 const markEdit=()=>{if(P.preset){P.preset='';const s=document.getElementById('obPreset');s.value='';s.options[0].textContent='Own sound'}};
 const refresh=bindPanel(box,k=>P[k],(k,v)=>{P[k]=v;if(!/^arp|^vol$|^rev$/.test(k))markEdit();if(k==='arpMode'&&v==='off'||k==='arpHold'&&!v)arp.stop();if(k==='voice')syn.panic();push();save()},fmt);
 const load=name=>{P={...DEF,...(PRE[name]||{}),arpMode:P.arpMode,arpOct:P.arpOct,arpRate:P.arpRate,arpGate:P.arpGate,arpHold:P.arpHold,vol:P.vol,preset:name||''};syn.panic();push();save();refresh()};
 box.addEventListener('change',e=>{if(e.target.id==='obPreset'&&e.target.value)load(e.target.value)});
 box.addEventListener('click',e=>{if(e.target.id==='obInit'){load('');const s=document.getElementById('obPreset');s.value='';s.options[0].textContent='Own sound'}});
 const show=k=>{box.hidden=k!=='obx';if(!box.hidden&&api.ctx())syn.load().catch(()=>{})};
 HOOK.show.add(show);try{show(JSON.parse(localStorage.getItem('pulse16synth')||'{}').kbSnd)}catch(e){}
 const obGuess=D=>{const sq=D.wave==='square',soft=D.wave==='sine'||D.wave==='tri',env=Math.min(1,D.fenv*2.5/4.2),fs=.3; /* Match a sound */
  return {s1:sq?0:1,p1:sq?1:0,s2:soft?0:sq?0:1,p2:sq?1:0,pw:.5,cut:CUTI(D.cutHz*(soft?.5:1)/2**(env*6*fs),P.ktrk,D.note),res:D.res*.7,env,fs,
   aa:TMI(D.att/1.44),fa:TMI(D.att/1.44),ad:TMI(D.dec*3),fd:TMI(D.dec*3),as:D.sus,ar:TMI(D.rel/.77),noise:D.noise*.6,vib:D.vib?(D.vib*40+6)/100:0}};
 const obSel=t=>{const s=document.getElementById('obPreset');if(s){s.value=P.preset||'';if(!P.preset)s.options[0].textContent=t}};
 const obApply=o=>{const {dist,start,ms,...x}=o;Object.assign(P,x,{preset:''});syn.panic();push();save();refresh();obSel('Own sound (matched)')};
 HOOK.match?.set('obx',D=>obApply(obGuess(D)));
 HOOK.fit?.set('obx',{std:n=>({...DEF,...(PRE[n]||{}),preset:PRE[n]?n:''}),name:'OB-X8-style',guess:obGuess,apply:obApply,get:()=>JSON.parse(JSON.stringify(P)),put:s=>{P={...s};syn.panic();push();save();refresh();obSel(P.preset?'':'Own sound')},set:o=>{Object.assign(P,o);markEdit();push();save();refresh()},play:(n,t,v)=>syn.play(n,t,v)});
 return {play(notes,t,v){return arp.on()?arp.press(notes,t,v):syn.play(notes,t,v)},syn,P:()=>P};
}
export const AUDIT={DEF,PRE,wp}; /* for tools/synth-audit */
