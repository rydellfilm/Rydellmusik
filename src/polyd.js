// Poly D-style synth for the keyboard (Dary, Dec 20 2026: "modda keyboard till Behringer Poly D", chose: look and work like one, sound made in the app).
// Four oscillators (32'-2' ranges, six waveforms), mixer with noise, transistor-ladder filter with emphasis and contour,
// loudness contour with the decay switch, glide, LFO + mod wheel, mono / paraphonic, distortion, chorus, arpeggiator.
// The sequencer part is the Keyboard loop above the keys (records 4-16 bars in time with the band).
// Plays ONLY when "Keyboard plays: Poly D-style synth" is picked by hand (see the rule at the top of src/vsynth.js).
import {makeSynth,makeArp,knob,seg,sw,bindPanel,hz,ms,HOOK,ARP_MODES,ARP_RATES,TMI,CUTI} from './vsynth.js';

const RANGES=['LO',"32'","16'","8'","4'","2'"],WAVES=['Tri','Tri-saw','Saw','Square','Wide','Narrow'],WAVES4=['Tri','Rev saw','Saw','Square','Wide','Narrow']; /* like the Poly D: LO range on every oscillator, oscillator 4 has a reverse saw where 1-3 have the tri-saw */
const DEF={mode:0,trig:1,glide:0,gl:1,r1:2,r2:2,r3:1,r4:0,w1:2,w2:2,w3:2,w4:3,t2:.08,t3:-.06,t4:0,l1:1,l2:.8,l3:.6,l4:.5,o1:1,o2:1,o3:1,o4:0,noise:0,ncol:0,
 cut:.45,emph:.25,cont:.45,ktrk:.33,fa:0,fd:.45,fs:.55,aa:0,ad:.45,as:.9,dsw:1,lrate:.45,lwave:0,lpitch:0,lfilt:0,modw:0,vel:.4,drift:.35,drive:0,tone:.6,chorus:0,vol:.75,rev:.15,
 arpMode:'off',arpOct:1,arpRate:'16',arpGate:.6,arpHold:0,
 o3kb:1,mmix:1,msa:0,msb:1,mosc:1,mflt:0}; /* Minimoog modulation: mix of source A (osc 3 / filter contour) and B (noise / LFO), to oscillators and/or filter, amount = mod wheel */
const PRE={
 'Fat 3-osc lead':{glide:.25},
 'Deep bass':{r1:1,r2:1,r3:0,w2:3,l2:.8,l3:.7,t2:.05,t3:0,cut:.27,emph:.2,cont:.5,fd:.35,fs:.3,ad:.5,as:.8,dsw:0,rev:.05},
 'Plucked bass':{r1:1,r2:1,r3:1,t2:.04,t3:12,l3:.3,cut:.2,emph:.45,cont:.62,fd:.3,fs:0,ad:.38,as:.15,dsw:1,rev:.05},
 'Acid squelch':{w1:3,o2:0,o3:0,r1:1,cut:.24,emph:.82,cont:.7,fd:.3,fs:.05,ad:.4,as:.7,drive:.35,glide:.2,gl:2,trig:0,rev:.05},
 'Brass section':{w3:2,r3:2,t3:-.1,cut:.35,emph:.1,cont:.42,fa:.42,fd:.5,fs:.55,aa:.3,ad:.5,as:.85,chorus:1,rev:.25},
 'Paraphonic strings':{mode:1,r1:2,r2:2,r3:2,r4:2,w4:2,o4:1,l1:.9,l2:.9,l3:.9,l4:.9,t2:.12,t3:-.1,t4:.06,cut:.5,emph:.05,cont:.22,fa:.62,fd:.6,fs:.8,aa:.6,ad:.62,as:1,dsw:1,chorus:2,rev:.35},
 'Paraphonic pluck':{mode:1,r4:2,w4:3,o4:1,l4:.7,r3:2,cut:.3,emph:.3,cont:.6,fd:.38,fs:.1,ad:.47,as:.2,dsw:1,chorus:1,rev:.3},
 'Vibrato lead':{w1:3,w2:2,r2:3,l2:.5,o3:0,lpitch:.25,lrate:.52,glide:.3,cut:.55,emph:.15,rev:.25},
 'Distorted lead':{drive:.6,tone:.5,glide:.2,cut:.55,emph:.3,rev:.2},
 'Model D saw swell':{w1:2,o2:0,o3:0,o4:0,emph:.1,aa:.4,as:1,cut:.55,cont:.74,fa:.65,fs:.85,fd:.44,ad:.5,dsw:1,rev:.1}, /* fitted to a real Minimoog (Legowelt pack, SimpleWave2): filter opens over ~0.25 s, 25 ms loudness attack */
 'Wind (pink noise)':{o1:0,o2:0,o3:0,noise:.8,ncol:1,cut:.42,emph:.7,lfilt:.5,lrate:.22,aa:.7,ad:.7,as:1,dsw:1,ktrk:0,rev:.4}};
const LS='pulse16polyd';
const wp=P=>({mode:P.mode,trig:P.trig,glide:P.glide,gl:P.gl,r:[P.r1,P.r2,P.r3,P.r4],w:[P.w1,P.w2,P.w3,P.w4===1?9:P.w4],t:[0,P.t2,P.t3,P.t4],l:[P.l1,P.l2,P.l3,P.l4],on:[P.o1,P.o2,P.o3,P.o4],
 noise:P.noise,ncol:P.ncol,cut:P.cut,emph:P.emph,cont:P.cont,ktrk:P.ktrk,fa:P.fa,fd:P.fd,fs:P.fs,aa:P.aa,ad:P.ad,as:P.as,dsw:P.dsw,lrate:P.lrate,lwave:P.lwave,lpitch:P.lpitch*1.5,lfilt:P.lfilt,modw:P.modw,
 vel:P.vel,drift:P.drift,drive:P.drive,dist:1,top:1,tone:P.tone,chorus:P.chorus,bbd:1,dly:0,gain:1.2,o3kb:P.o3kb,mmix:P.mmix,msa:P.msa,msb:P.msb,mosc:P.mosc,mflt:P.mflt,mdp:2,vol:(P.vol**2)*1.4,rev:P.rev*.7});

export function initPolyD(api){
 const box=document.getElementById('pdPanel');if(!box)return null;
 let P={...DEF};try{P={...DEF,...JSON.parse(localStorage.getItem(LS)||'{}')}}catch(e){}
 let tm=0;const save=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{localStorage.setItem(LS,JSON.stringify(P))}catch(e){}},250)};
 const syn=makeSynth(api,{voices:1}),push=()=>syn.set(wp(P));push();
 const arp=makeArp(api,()=>P,(n,t,v,d)=>syn.play([n],t,v).off(t+d));
 let bend=0;HOOK.bend.add(st=>{bend=st;syn.set({bend})});
 HOOK.modw.add(v=>{P.modw=v;syn.set({modw:v});refresh?.()});
 let refresh=null;
 const osc=i=>`<div class="vs-osc"><b>OSC ${i}</b>${knob('r'+i,'Range',{min:-1,max:4,step:1,def:2,steps:RANGES,title:"Range: LO (slow, for modulation) or 32' to 2'"})}${i>1?knob('t'+i,'Tune',{min:-7,max:7,def:0,title:'Frequency in semitones against oscillator 1: drag; double-click = in tune'}):'<div class="vs-k" style="visibility:hidden"></div>'}${knob('w'+i,'Wave',{max:5,step:1,def:2,steps:i===4?WAVES4:WAVES})}</div>`;
 const mix=i=>`<div class="vs-osc">${sw('o'+i,String(i))}${knob('l'+i,'Osc '+i,{def:i===1?1:.7})}</div>`;
 box.className='vs-panel vs-pd';
 box.innerHTML=`<div class="vs-head"><span class="vs-name">Poly D-style</span><span class="vs-sub">4-oscillator paraphonic synth · ladder filter · plays only on the keyboard</span><span class="vs-sp"></span>
  <select id="pdPreset" aria-label="Poly D-style sound"><option value="">${P.preset?'Choose a sound…':'Own sound'}</option>${Object.keys(PRE).map(k=>`<option value="${k}"${P.preset===k?' selected':''}>${k}</option>`).join('')}</select><button class="btn" type="button" id="pdInit" title="Start from a basic 3-oscillator sound">Init</button></div>
 <div class="vs-rows">
  <div class="vs-sec"><h4>Controllers</h4><div class="vs-line">${knob('glide','Glide',{def:0})}${seg('gl','Glide',[[0,'Off'],[1,'Always'],[2,'Legato']],'Legato: glides only when you press a key while another is held')}${knob('modw','Mod wheel',{def:0,title:'Mod wheel: adds LFO vibrato (a MIDI mod wheel moves it too)'})}</div>
   <div class="vs-line">${seg('mode','Voices',[[0,'Mono'],[1,'Para']],'Para: the four oscillators share up to four held keys, through one filter, like the original')}${seg('trig','Trigger',[[1,'Multi'],[0,'Legato']],'Legato: the contours do not restart while a key is held')}</div>
   <div class="vs-line">${knob('lrate','LFO rate',{def:.45,max:1.384,title:'LFO rate, 0.05 Hz to 200 Hz like the Poly D'})}${seg('lwave','LFO wave',[[0,'Tri'],[1,'Square'],[2,'S&H']])}</div>
   <div class="vs-line">${knob('mmix','Mod mix',{def:1,title:'Modulation mix: left = source A only, right = source B only. The mod wheel sets how much modulation is used'})}${seg('msa','Source A',[[0,'Osc 3'],[1,'Filter EG']])}${seg('msb','Source B',[[0,'Noise'],[1,'LFO']])}</div>
   <div class="vs-line">${sw('mosc','Osc mod','Oscillator modulation: the mod wheel sends the mix to the pitch of oscillators 1, 2 and 4')}${sw('mflt','Filter mod','Filter modulation: the mod wheel sends the mix to the filter cutoff')}${sw('o3kb','Osc 3 kbd','Oscillator 3 control: off = oscillator 3 keeps its own pitch, as a drone or a modulator')}</div>
   <div class="vs-line">${knob('lpitch','LFO→pitch',{def:0})}${knob('lfilt','LFO→filter',{def:0})}${knob('vel','Velocity',{def:.4,title:'How much harder playing is louder and brighter'})}${knob('drift','Drift',{def:.35,title:'Analog drift: the oscillators wander a tiny bit, like a real analog synth'})}</div></div>
  <div class="vs-sec"><h4>Oscillator bank</h4>${[1,2,3,4].map(osc).map(x=>`<div class="vs-line">${x}</div>`).join('')}</div>
  <div class="vs-sec"><h4>Mixer</h4>${[1,2,3,4].map(i=>`<div class="vs-line">${mix(i)}</div>`).join('')}<div class="vs-line"><div class="vs-osc">${knob('noise','Noise',{def:0})}${seg('ncol','',[[0,'White'],[1,'Pink']])}</div></div></div>
  <div class="vs-sec"><h4>Filter</h4><div class="vs-line">${knob('cut','Cutoff',{def:.45,big:true})}${knob('emph','Emphasis',{def:.25,big:true,title:'Resonance. Turned fully up the filter starts to whistle (self-oscillates)'})}${knob('cont','Contour',{def:.45,big:true,title:'Amount of contour: how far the filter contour opens the filter'})}</div>
   <div class="vs-line">${seg('ktrk','Keyboard control',[[0,'Off'],[.33,'1/3'],[.67,'2/3'],[1,'Full']],'Higher notes open the filter more')}</div>
   <div class="vs-line">${knob('fa','Attack',{def:0})}${knob('fd','Decay',{def:.45,min:.15,max:1.136,title:'Decay: 4 ms to 35 s like the Poly D'})}${knob('fs','Sustain',{def:.55})}</div></div>
  <div class="vs-sec"><h4>Loudness contour</h4><div class="vs-line">${knob('aa','Attack',{def:0})}${knob('ad','Decay',{def:.45,min:.15,max:1.136,title:'Decay: 4 ms to 35 s like the Poly D'})}${knob('as','Sustain',{def:.9})}</div><div class="vs-line">${sw('dsw','Decay','Decay switch: on = the note fades over the Decay time after you let go; off = it stops at once')}</div></div>
  <div class="vs-sec"><h4>Output</h4><div class="vs-line">${knob('drive','Distortion',{def:0})}${knob('tone','Tone',{def:.6})}</div><div class="vs-line">${seg('chorus','Chorus',[[0,'Off'],[1,'I'],[2,'II']])}</div><div class="vs-line">${knob('vol','Volume',{def:.75,big:true})}${knob('rev','Reverb',{def:.15})}</div></div>
  <div class="vs-sec"><h4>Arpeggiator</h4><div class="vs-line">${seg('arpMode','Mode',ARP_MODES)}</div><div class="vs-line">${seg('arpRate','Rate',ARP_RATES)}${seg('arpOct','Octaves',[[1,'1'],[2,'2'],[3,'3']])}</div><div class="vs-line">${knob('arpGate','Gate',{min:.1,max:1,def:.6})}${sw('arpHold','Hold','Hold: the arpeggio keeps going after you let go, until you play new keys')}</div>
   <p class="vs-note">Follows the band's tempo and lands on its beat. Sequencer: use the Keyboard loop above the keys.</p></div>
 </div>`;
 const fmt={lrate:v=>{const f=.05*400**v;return f<10?f.toFixed(f<1?2:1)+'Hz':Math.round(f)+'Hz'},cut:hz,fa:ms,fd:ms,ad:ms,aa:ms,glide:v=>{if(!v)return 'off';const t=.003*700**v;return t<1?Math.round(t*1000)+'ms':t.toFixed(1)+'s'},t2:v=>(v>0?'+':'')+v.toFixed(2),t3:v=>(v>0?'+':'')+v.toFixed(2),t4:v=>(v>0?'+':'')+v.toFixed(2)};
 const markEdit=()=>{if(P.preset){const o=document.querySelector('#pdPreset option[value=""]');if(o)o.textContent='Own sound (from '+P.preset+')';P.preset='';document.getElementById('pdPreset').value=''}};
 refresh=bindPanel(box,k=>P[k],(k,v)=>{P[k]=v;if(!/^arp|^vol$|^rev$/.test(k))markEdit();if(k==='arpMode'&&v==='off'||k==='arpHold'&&!v)arp.stop();push();save()},fmt);
 const load=(name)=>{P={...DEF,...(PRE[name]||{}),arpMode:P.arpMode,arpOct:P.arpOct,arpRate:P.arpRate,arpGate:P.arpGate,arpHold:P.arpHold,vol:P.vol,preset:name||''};syn.panic();push();save();refresh()};
 box.addEventListener('change',e=>{if(e.target.id==='pdPreset'&&e.target.value)load(e.target.value)});
 box.addEventListener('click',e=>{if(e.target.id==='pdInit'){load('');const s=document.getElementById('pdPreset');s.value='';s.options[0].textContent='Own sound'}});
 const show=k=>{box.hidden=k!=='polyd';if(!box.hidden&&api.ctx())syn.load().catch(()=>{})};
 HOOK.show.add(show);try{show(JSON.parse(localStorage.getItem('pulse16synth')||'{}').kbSnd)}catch(e){}
 const pdGuess=D=>{const W={saw:2,square:3,tri:0,sine:0}[D.wave],cont=Math.min(1,D.fenv*2.5/4.2),fs=.3,two=D.wave==='saw'||D.wave==='square'; /* Match a sound (vsynth analyzeSound) */
  return {w1:W,w2:W,o1:1,o2:two?1:0,o3:0,o4:0,r1:2,r2:2,l1:1,l2:.7,t2:two?.06:0,cont,fs,cut:CUTI(D.cutHz*(D.wave==='sine'?.5:1)/2**(cont*6*fs),P.ktrk,D.note),emph:D.res*.8,
   aa:TMI(D.att/1.44),fa:TMI(D.att/1.44),ad:TMI(D.sus<.6?D.dec*3:D.rel/.77),fd:TMI(D.dec*3),as:D.sus,dsw:1,noise:D.noise*.6,lpitch:D.vib?(D.vib*40+6)/100/1.5:0,lrate:D.vib?.78:P.lrate}};
 const pdSel=t=>{const s=document.getElementById('pdPreset');if(s){s.value=P.preset||'';if(!P.preset)s.options[0].textContent=t}};
 const pdApply=o=>{const {dist,start,ms,...x}=o;Object.assign(P,x,{preset:''});syn.panic();push();save();refresh();pdSel('Own sound (matched)')};
 HOOK.match?.set('polyd',D=>pdApply(pdGuess(D)));
 HOOK.fit?.set('polyd',{std:n=>({...DEF,...(PRE[n]||{}),preset:PRE[n]?n:''}),name:'Poly D-style',guess:pdGuess,apply:pdApply,get:()=>JSON.parse(JSON.stringify(P)),put:s=>{P={...s};syn.panic();push();save();refresh();pdSel(P.preset?'':'Own sound')},set:o=>{Object.assign(P,o);markEdit();push();save();refresh()},play:(n,t,v)=>syn.play(n,t,v)}); /* set: Synth studio's shared knobs (no note cut) */ /* "all synths listen at once" (synth.js) */
 return {play(notes,t,v){return arp.on()?arp.press(notes,t,v):syn.play(notes,t,v)},syn,P:()=>P,presets:Object.keys(PRE)};
}
export const AUDIT={DEF,PRE,wp}; /* for tools/synth-audit */
