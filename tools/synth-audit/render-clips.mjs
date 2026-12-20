// Before/after clips for the synth audit. Usage:
//   node --import ./tools/synth-audit/css-hook.mjs tools/synth-audit/render-clips.mjs <old src dir> <new src dir> <out dir>
// Each clip plays every chosen sound first with the old engine and patch (FÖRE), then the new (EFTER), same notes, same gain.
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {makeEngine,wav} from './engine.mjs';
const [OLD,NEW,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const sr=48000,BPM=100,b=60/BPM;
const load=async d=>({pd:await import(path.resolve(d,'polyd.js')),ob:await import(path.resolve(d,'obx.js')),ju:await import(path.resolve(d,'juno.js')),mt:await import(path.resolve(d,'montage.js')),file:new URL('file://'+path.resolve(d,'vsynth.js'))});
const V={old:await load(OLD),new:await load(NEW)};
/* A minor material */
const N=s=>{const m={C:0,D:2,E:4,F:5,G:7,A:9,B:11};return 12*(+s.slice(-1)+1)+m[s[0]]+(s[1]==='#'?1:0)};
const seq=(list,start=0)=>{let t=start;const o=[];for(const [n,d,v=.8,l=.92] of list){if(n)for(const x of [].concat(n))o.push({n:N(x),t,d:d*b*l,v});t+=d*b}return o};
const LEAD=seq([['A4',1],['C5',.5],['E5',.5],['D5',1.5],['C5',.5],['B4',1],['G4',1],['A4',2,.9,1],[0,1],['E5',.5,.7],['G5',.5],['A5',1,.95,1.05],['G5',.5],['E5',.5],['D5',1],['C5',.5],['B4',.5],['A4',2.5,.85,1]]);
const BASS=seq([['A2',.5,.9],['A2',.5,.6],['A3',.5,.8],['A2',.5,.6],['F2',.5,.9],['F2',.5,.6],['F3',.5,.8],['F2',.5,.6],['C3',.5,.9],['C3',.5,.6],['C4',.5,.8],['C3',.5,.6],['G2',.5,.9],['G2',.5,.6],['G3',.5,.8],['E2',.5,.7]]);
const CH=[['A3','C4','E4'],['F3','A3','C4'],['C4','E4','G4'],['G3','B3','D4']];
const CHORDS=seq(CH.map(c=>[c,2,.75,.95]));
const STABS=seq(CH.flatMap(c=>[[c,.5,.9,.6],[0,.5],[c,.5,.7,.6],[c,.5,.85,.6]]));
const EP=seq(CH.flatMap((c,i)=>[[c,1,.45+.15*i,1],[[c[1],c[2]],.5,.9,.9],[c[0],.5,.6,.9]]));
const dur=ns=>Math.max(...ns.map(x=>x.t+x.d))+2.5;
function play(file,voices,params,notes,cv){const e=makeEngine({voices,file});e.set({dly:0,...params});let id=0;const ev=[];for(const x of notes){const k=++id;ev.push({on:1,t:x.t+.05,n:x.n,v:x.v,id:k},{on:0,t:x.t+.05+x.d,id:k})}if(cv)ev.push(...cv);e.ev(ev);return e.render(dur(notes))}
/* patch -> engine params, as each panel does it */
const pdP=(m,name,extra={})=>{const {DEF,PRE,wp}=m.pd.AUDIT;const {vol,rev,...w}=wp({...DEF,...(PRE[name]||{}),...extra});return {w,vol,voices:1}};
const obP=(m,name,extra={})=>{const {DEF,PRE,wp}=m.ob.AUDIT;const {vol,rev,...w}=wp({...DEF,...(PRE[name]||{}),...extra});return {w,vol,voices:8}};
const pad=(syn,B)=>{const p={...B,...syn};const P4=(a,d)=>[0,1,2,3].map(i=>a?.[i]??a?.at?.(-1)??d);p.w=P4(syn.w||B.w,2);p.r=P4(syn.r||B.r,2);p.t=[0,1,2,3].map(i=>(syn.t||[])[i]||0);p.l=[0,1,2,3].map(i=>(syn.l||[1])[i]||0);p.on=[0,1,2,3].map(i=>(syn.on||[1])[i]||0);
 p.fmr=[0,1,2,3].map(j=>(syn.fmr||[])[j]??1);p.fmi=[0,1,2,3].map(j=>(syn.fmi||[])[j]??0);p.fme=[0,1,2,3].map(j=>(syn.fme||[])[j]??.75);p.fmv=syn.fmv??0;return p};
const juP=(m,cat,name)=>({w:{...pad(m.ju.SYN[cat][name],m.ju.B),dly:0},vol:.75**2*1.4,voices:8});
const mtP=(m,name)=>({w:{...pad(m.mt.AUDIT.FM[name],m.ju.B),dly:0},vol:.75**2*1.4,voices:12});
const SETS={
 'Poly_D':[['Fat 3-osc lead',LEAD,m=>pdP(m,'Fat 3-osc lead')],['Deep bass',BASS,m=>pdP(m,'Deep bass')],['Acid squelch',BASS,m=>pdP(m,'Acid squelch')],['Paraphonic strings',CHORDS,m=>pdP(m,'Paraphonic strings')],['Vibrato lead',LEAD,m=>pdP(m,'Vibrato lead')]],
 'OB-X8':[['Oberheim-style brass',STABS,m=>obP(m,'Oberheim-style brass')],['Big poly stab',STABS,m=>obP(m,'Big poly stab')],['Warm strings',CHORDS,m=>obP(m,'Warm strings')],['Unison lead',LEAD,m=>obP(m,'Unison lead')]],
 'Juno-D6':[['Warm pad',CHORDS,m=>juP(m,'Synth Pad','Warm pad')],['Synth strings',CHORDS,m=>juP(m,'Synth Pad','Synth strings')],['Super saw lead',LEAD,m=>juP(m,'Synth Lead','Super saw lead')],['Analog bass',BASS,m=>juP(m,'Synth Bass','Analog bass')]],
 'Montage_M8x':[['FM E.Piano',EP,m=>mtP(m,'FM E.Piano')],['FM Bell',seq([['A5',1],['E5',1],['C6',1],['B5',1],['A5',3]]),m=>mtP(m,'FM Bell')],['FM Clav',STABS,m=>mtP(m,'FM Clav')],['FM Bass',BASS,m=>mtP(m,'FM Bass')]]};
const GAIN=1.6,rows=[];
const gated=x=>{let s=0,c=0;const h=2400;for(let i=0;i+h<=x.length;i+=h){let e=0;for(let j=0;j<h;j++)e+=x[i+j]**2;e/=h;if(e>1e-6){s+=e;c++}}return c?10*Math.log10(s/c):-99};
for(const [syn,list] of Object.entries(SETS)){const L=[],R=[];const gap=new Float32Array(sr*.6);
 for(const [name,notes,mk] of list)for(const ver of ['old','new']){const m=V[ver],P=mk(m);const o=play(m.file,P.voices,P.w,notes);const g=P.vol*GAIN;
  const l=o.L.map(x=>x*g),r=o.R.map(x=>x*g);rows.push(`${syn} | ${name} | ${ver==='old'?'FÖRE':'EFTER'} | ${gated(l).toFixed(1)} dBFS`);L.push(l,gap);R.push(r,gap)}
 const cat=a=>{const o=new Float32Array(a.reduce((s,x)=>s+x.length,0));let k=0;for(const x of a){o.set(x,k);k+=x.length}return o};
 const f=path.join(OUT,`${syn}_FORE_sedan_EFTER.wav`);wav(f,[cat(L),cat(R)]);
 spawnSync('ffmpeg',['-y','-loglevel','error','-i',f,'-b:a','192k',f.replace(/\.wav$/,'.mp3')]);fs.unlinkSync(f)}
/* new things the originals have, played only with the new engine */
const osc=Q=>{const P={dyn:'filter',w1:'sawtooth',w2:'square',oct2:0,det:7,mix:40,sub:20,cut:45,res:25,env:45,a:2,d:35,s:55,r:30,lfo:20,lfoDepth:0,lfoTo:'filter',drive:20,glide:0,vol:55,fold1:0,warp:0,sym2:50,refl2:0,...Q};
 const WV={sawtooth:2,square:3,triangle:0,sine:7},TMI=t=>Math.max(0,Math.min(1,Math.log10(t/.001)/4)),sec=v=>.002+(v/100)**2*4,cutHz=40*2**(P.cut/100*9.2);
 return {w:{mode:2,trig:1,glide:0,gl:1,r:[2,2+(+P.oct2||0),1,2],w:[WV[P.w1]??2,WV[P.w2]??3,7,2],t:[-P.det/200,P.det/200,0,0],l:[1-P.mix/100,P.mix/100,P.sub/100*.8,0],on:[1,1,1,0],noise:0,
  cut:Math.max(0,Math.min(1,Math.log(Math.min(19000,cutHz)/20)/Math.log(1000))),emph:P.res/100*.9,cont:P.env/100,ktrk:0,fa:TMI(sec(P.a)),fd:TMI(sec(P.d)),fs:P.s/100,aa:P.dyn==='pluck'?0:TMI(sec(P.a)),ad:TMI(sec(P.d)),as:P.dyn==='pluck'?0:P.s/100,
  fmode:{lpg:2,pluck:2,vca:3}[P.dyn]||0,ar:TMI(sec(P.r)),dsw:2,lrate:.4,lwave:0,lpitch:0,lfilt:0,modw:0,fold:[P.fold1/100,0,0,0],warp:P.warp/50,pw:[.5,P.sym2/100,.5,.5],refl:[0,P.refl2/100,0,0],mods:[],vel:.6,drift:.1,drive:P.drive/100*.35,tone:.75,chorus:0,gain:1.6},vol:(P.vol/100)**1.6*3.5,voices:8}};
const SEQ16=seq([['A3',.5,.9],['C4',.5],['E4',.5],['A4',.5],['G4',.5,.9],['E4',.5],['D4',.5],['C4',.5],['A3',.5,.9],['E4',.5],['G4',.5],['C5',.5],['B4',.5,.9],['G4',.5],['E4',.5],['B3',.5]].map(([n,d,v=.7])=>[n,d,v,.5]));
const LONG=seq([['A2',4,.8,1],['E2',4,.8,1]]),SELF=seq([['A3',1],['C4',1],['E4',1],['A4',1],['G4',2,.8,1]]);
const NEWS={
 'Poly_D_nytt':[['Osc 3 modulates the filter (mod wheel up, Filter mod on)',LONG,()=>pdP(V.new,'Deep bass',{mmix:0,msa:0,mflt:1,mosc:0,modw:.6,r3:0,t3:7,o3:0,l3:0,dsw:1,as:1,fs:.6,emph:.5,cut:.35})],
  ['Osc 3 in LO range as slow wobble (Osc 3 kbd off)',LONG,()=>pdP(V.new,'Deep bass',{mmix:0,msa:0,mflt:1,mosc:0,modw:.8,r3:-1,o3kb:0,o3:0,as:1,fs:.6,emph:.6,cut:.3})],
  ['Filter whistles (emphasis 0.95, no oscillators, keyboard control full)',SELF,()=>pdP(V.new,'',{o1:0,o2:0,o3:0,o4:0,emph:.95,cut:.42,ktrk:1,cont:0,as:1,dsw:1})],
  ['DS-1-style distortion on a lead',LEAD,()=>pdP(V.new,'Distorted lead')]],
 'OB-X8_nytt':[['Sync sweep lead (new preset)',LEAD,()=>obP(V.new,'Sync sweep lead')],['2-pole band-pass',STABS,()=>obP(V.new,'Big poly stab',{svf:1,res:.5})],['2-pole high-pass',CHORDS,()=>obP(V.new,'Warm strings',{svf:2,cut:.35})],['2-pole notch, slow LFO on the filter',CHORDS,()=>obP(V.new,'PWM pad',{svf:3,res:.4,lfilt:.25,lrate:.2})]],
 'Oscillator_VL2_nytt':[['Classic filter (as before)',SEQ16,()=>osc({})],['Low pass gate',SEQ16,()=>osc({dyn:'lpg',s:0,d:28})],['Voltage Lab folded pluck',SEQ16,()=>osc({dyn:'pluck',w1:'sine',w2:'sine',det:3,mix:30,sub:0,fold1:55,warp:10,refl2:20,cut:80,res:30,env:20,a:0,d:55,s:0,r:35,drive:15})],['Voltage Lab gate bongo',SEQ16,()=>osc({dyn:'lpg',w1:'triangle',w2:'sine',oct2:1,det:0,mix:25,sub:0,fold1:30,cut:60,res:45,env:10,a:0,d:28,s:0,r:25,drive:0})]]};
for(const [syn,list] of Object.entries(NEWS)){const L=[],R=[];const gap=new Float32Array(sr*.6);
 for(const [name,notes,mk] of list){const P=mk();const o=play(V.new.file,P.voices,P.w,notes);const g=P.vol*GAIN;const l=o.L.map(x=>x*g),r=o.R.map(x=>x*g);rows.push(`${syn} | ${name} | ${gated(l).toFixed(1)} dBFS`);L.push(l,gap);R.push(r,gap)}
 const cat=a=>{const o=new Float32Array(a.reduce((s,x)=>s+x.length,0));let k=0;for(const x of a){o.set(x,k);k+=x.length}return o};
 const f=path.join(OUT,`${syn}.wav`);wav(f,[cat(L),cat(R)]);spawnSync('ffmpeg',['-y','-loglevel','error','-i',f,'-b:a','192k',f.replace(/\.wav$/,'.mp3')]);fs.unlinkSync(f)}
console.log(rows.join('\n'));
