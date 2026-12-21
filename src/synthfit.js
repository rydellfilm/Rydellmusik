// "Match a sound", fine step (Dary, Dec 20 2026: "hur kunde vi lära syntharna med wavefiles orginalet").
// analyzeSound() (src/vsynth.js) turns a recording into a rough description and each panel sets its knobs from it.
// fitPatch() then LISTENS: it plays hundreds of variations of the patch through the real synth engine, silently and offline
// in a Web Worker (never through the speakers, never on the audio thread), compares each one with the recording
// (loudness-free spectrum over time, i.e. tone colour, filter sweep and envelope together) and keeps what sounds closest.
// It returns the panel's own knob values; the panel applies them. Part of the keyboard-synth island (tools/no-synth-check.mjs).
import {PROC} from './vsynth.js';
import {AUDIT as PDA} from './polyd.js';
import {AUDIT as OBA} from './obx.js';
import {AUDIT as MTA} from './montage.js';
import {B as JB,SYN as JSYN} from './juno.js';

const SR=16000;
/* ---- pure helpers; also run inside the worker (sent as source) ---- */
function fitFft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let l=2;l<=n;l<<=1){const a=-2*Math.PI/l,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=l){let cr=1,ci=0;for(let k=0;k<l/2;k++){const p=i+k,q=p+l/2,tr=re[q]*cr-im[q]*ci,ti=re[q]*ci+im[q]*cr;re[q]=re[p]-tr;im[q]=im[p]-ti;re[p]+=tr;im[p]+=ti;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
/* 32 log-spaced bands, 60 Hz - 7.5 kHz, every 16 ms, in dB below the loudest cell (so the level itself does not count) */
function fitFeat(x,sr){const N=512,H=256,F=Math.max(1,Math.floor((x.length-N)/H)+1),NB=32,lo=60,hi=Math.min(7500,sr*.47),E=new Float32Array(F*NB),Fl=new Float32Array(F),edge=[];
 for(let b=0;b<=NB;b++)edge.push(Math.max(1,Math.round(lo*Math.pow(hi/lo,b/NB)*N/sr)));
 const w=new Float32Array(N);for(let i=0;i<N;i++)w[i]=.5-.5*Math.cos(2*Math.PI*i/N);let top=-1e9;const k0=Math.round(100*N/sr),k1=Math.round(5000*N/sr);
 for(let f=0;f<F;f++){const re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<N;i++)re[i]=(x[f*H+i]||0)*w[i];fitFft(re,im);
  for(let b=0;b<NB;b++){let s=1e-12;for(let k=edge[b];k<Math.max(edge[b]+1,edge[b+1]);k++)s+=re[k]*re[k]+im[k]*im[k];const v=10*Math.log10(s);E[f*NB+b]=v;if(v>top)top=v}
  /* spectral flatness 100 Hz-5 kHz in dB: about -25 for a clean pitched tone, near 0 for noise (keeps the matcher from covering a messy clip with noise) */
  let mxe=1e-14;for(let k=k0;k<k1;k++)mxe=Math.max(mxe,re[k]*re[k]+im[k]*im[k]);const fl=mxe*1e-5;let lg=0,ar=0;for(let k=k0;k<k1;k++){const e=Math.max(fl,re[k]*re[k]+im[k]*im[k]);lg+=Math.log(e);ar+=e}const n=k1-k0;Fl[f]=10*Math.log10(Math.exp(lg/n)/(ar/n))}
 for(let i=0;i<E.length;i++)E[i]=Math.max(-45,E[i]-top);return {E,F,NB,Fl}}
/* average dB difference per band and frame (everything below -45 dB counts as equally quiet), plus half the
   difference in noisiness (flatness) of the loud frames */
function fitDist(a,b){const F=Math.min(a.F,b.F),NB=a.NB;let s=0,c=0,fs=0,fc=0;
 for(let f=0;f<F;f++){let mx=-99;for(let k=0;k<NB;k++){const x=a.E[f*NB+k],y=b.E[f*NB+k];if(x>mx)mx=x;s+=Math.abs(x-y);c++}
  if(mx>-30&&a.Fl&&b.Fl){fs+=Math.min(30,Math.abs(a.Fl[f]-b.Fl[f]));fc++}}
 const miss=Math.abs(a.F-b.F)*NB*25;return (s+miss)/Math.max(1,c+Math.abs(a.F-b.F)*NB)+(fc?.5*fs/fc:0)}

/* ---- the worker: the real engine (PROC) with a tiny AudioWorklet shim, rendering one note per candidate ---- */
const WORKER=()=>`let sampleRate=${SR},currentTime=0,__C=null;class AudioWorkletProcessor{constructor(){this.port={postMessage(){},onmessage:null}}}const registerProcessor=(n,c)=>{__C=c};
${PROC}
${fitFft.toString()}
${fitFeat.toString()}
${fitDist.toString()}
let T=null;
function ren(p,job){const node=new __C({processorOptions:{voices:1}});node.port.onmessage({data:{p:{dly:0,...p}}});
 node.port.onmessage({data:{ev:[{on:1,t:.01,n:job.note,v:job.vel,id:1},{on:0,t:.01+job.gate,id:1}]}});const n=Math.round(job.len*sampleRate),x=new Float32Array(n),a=new Float32Array(128),b=new Float32Array(128);
 for(let i=0;i<n;i+=128){currentTime=i/sampleRate;a.fill(0);b.fill(0);node.process([],[[a,b]]);for(let j=0;j<128&&i+j<n;j++)x[i+j]=a[j]+b[j]}return x}
onmessage=e=>{const d=e.data;if(d.target){T=d.target;postMessage({ok:1});return}
 const out=d.cands.map(p=>{try{const x=ren(p,d.job);let s=0;for(const v of x)s+=v*v;if(!(s>1e-9))return 99;return fitDist(fitFeat(x,sampleRate),T)}catch(err){return 99}});postMessage({id:d.id,out})};`;

/* ---- the recording: one representative note ---- */
async function targetNote(buf,D){
 const n0=Math.floor(Math.min(buf.duration,40)*SR),oc=new OfflineAudioContext(1,n0,SR),src=oc.createBufferSource();src.buffer=buf;src.connect(oc.destination);src.start();const x=(await oc.startRendering()).getChannelData(0);
 const H=160,F=Math.floor(x.length/H),r=new Float32Array(F);for(let f=0;f<F;f++){let s=0;for(let i=0;i<H;i++)s+=x[f*H+i]**2;r[f]=Math.sqrt(s/H)}
 let pk=0;for(let f=0;f<F;f++)if(r[f]>r[pk])pk=f;const thr=r[pk]*.03;
 /* the note around the loudest moment: back to its start, forward to where the next attack or silence comes */
 let a=pk;while(a>0&&r[a-1]>thr&&!(r[a-1]<r[a]*.3))a--;let e=pk;while(e<F-1&&r[e+1]>thr&&!(e>pk+5&&r[e+1]>r[e-3]*2.2))e++;
 const maxF=Math.round(2.5*SR/H);e=Math.min(e,a+maxF);
 /* where the key was let go: the end of the held part (level stays near its sustain), rest is the release */
 const sus=r.slice(Math.max(pk,a+Math.floor((e-a)*.6)),e+1).reduce((s,v)=>s+v,0)/Math.max(1,e-Math.max(pk,a+Math.floor((e-a)*.6))+1);
 let g=e;while(g>pk&&r[g]<sus*.7)g--;const gate=Math.max(.08,(g-a)*H/SR),len=Math.min(3.2,(e-a)*H/SR+.15);
 const seg=x.slice(a*H,Math.min(x.length,a*H+Math.round(len*SR)));const pad=new Float32Array(Math.round(.01*SR));const y=new Float32Array(pad.length+seg.length);y.set(seg,pad.length);
 const f0=D?.f0||220;return {x:y,job:{note:69+12*Math.log2(f0/440),vel:.8,gate,len:y.length/SR}}}

/* ---- what each synth may change, in its panel's own knob names ---- */
const C=(k,lo=0,hi=1,s=.15)=>({k,lo,hi,s}),Dsc=(k,vals)=>({k,vals});
const SPACE={
 polyd:{map:P=>{const {vol,rev,...w}=PDA.wp({...PDA.DEF,...P});return w},base:()=>({...PDA.DEF}),
  knobs:[C('cut'),C('emph',0,.95),C('cont'),C('fa'),C('fd',.15,1.136),C('fs'),C('aa'),C('ad',.15,1.136),C('as'),C('noise',0,.8),C('l2'),C('l3'),C('t2',-.5,.5,.08),C('t3',-12,12,1),C('ktrk',0,1,.33),C('drive',0,.6,.1)],
  disc:[Dsc('w1',[0,1,2,3,4,5]),Dsc('w2',[0,1,2,3,4,5]),Dsc('w3',[0,1,2,3,4,5]),Dsc('o2',[0,1]),Dsc('o3',[0,1]),Dsc('r2',[1,2,3]),Dsc('r3',[0,1,2,3]),Dsc('dsw',[0,1]),Dsc('ncol',[0,1])]},
 obx:{map:P=>{const {vol,rev,...w}=OBA.wp({...OBA.DEF,...P});return w},base:()=>({...OBA.DEF}),
  knobs:[C('cut'),C('res',0,.95),C('env'),C('fa'),C('fd'),C('fs'),C('aa'),C('ad'),C('as'),C('ar'),C('pw',.05,.95,.1),C('det',0,1,.1),C('l2'),C('noise',0,.8),C('ktrk',0,1,.5)],
  disc:[Dsc('s1',[0,1]),Dsc('p1',[0,1]),Dsc('s2',[0,1]),Dsc('p2',[0,1]),Dsc('fmode',[0,1]),Dsc('svf',[0,1,2,3]),Dsc('v2',[-12,0,7,12])]}};
/* Juno-D6 / Montage: the tone lists plus the Juno's four real-time knobs (centre = the tone as made) */
const junoMap=(tone,J)=>{const [cat,...nm]=tone.split(':'),name=nm.join(':'),syn=cat==='FM'?MTA.FM[name]:JSYN[cat]?.[name];if(!syn)return null;
 const p={...JB,...syn},P4=(a,d)=>[0,1,2,3].map(i=>a?.[i]??a?.[a.length-1]??d);p.w=P4(syn.w||JB.w,2);p.r=P4(syn.r||JB.r,2);p.t=[0,1,2,3].map(i=>(syn.t||[])[i]||0);p.l=[0,1,2,3].map(i=>(syn.l||[1])[i]||0);p.on=[0,1,2,3].map(i=>(syn.on||[1])[i]||0);
 p.fmr=[0,1,2,3].map(j=>(syn.fmr||[])[j]??1);p.fmi=[0,1,2,3].map(j=>(syn.fmi||[])[j]??0);p.fme=[0,1,2,3].map(j=>(syn.fme||[])[j]??.75);p.fmv=syn.fmv??0;
 const cl=x=>Math.max(0,Math.min(1,x));p.cut=cl(p.cut+(J.cut-.5)*.8);p.emph=cl(p.emph+(J.res-.5)*1.2);p.aa=cl(p.aa+(J.att-.5)*1.2);p.fa=cl(p.fa+(J.att-.5)*1.2);p.ar=cl(p.ar+(J.rel-.5)*1.2);p.dly=0;delete p.vol;delete p.rev;return p};
const TONES=kind=>{const o=[];for(const [c,l] of Object.entries(JSYN))for(const n of Object.keys(l))o.push(c+':'+n);if(kind==='montage')for(const n of Object.keys(MTA.FM))o.push('FM:'+n);return o};

/* fitPatch(kind, audioBuffer, D, {start, budget, onProgress}) -> the panel's knob values that sound closest to the recording
   kind: 'polyd' | 'obx' (all knobs) | 'juno' (tone + Cutoff/Resonance/Attack/Release) | 'montage' (part 1 tone).
   start: the panel's current values (e.g. right after HOOK.match), so the search begins from analyzeSound's guess. */
export async function fitPatch(kind,buf,D,opts={}){
 if(opts.starts===undefined&&(kind==='polyd'||kind==='obx'))opts={...opts,starts:Object.values((kind==='polyd'?PDA:OBA).PRE)}; /* every caller (Match a sound, Synth studio, the whole-song version) also starts from the presets */
 const tg=await targetNote(buf,D),T=fitFeat(tg.x,SR);
 const url=URL.createObjectURL(new Blob([WORKER()],{type:'application/javascript'})),wk=new Worker(url);URL.revokeObjectURL(url);
 let seq=0;const ask=cands=>new Promise(res=>{const id=++seq,h=e=>{if(e.data.id===id){wk.removeEventListener('message',h);res(e.data.out)}};wk.addEventListener('message',h);wk.postMessage({id,cands,job:tg.job})});
 await new Promise(res=>{wk.onmessage=()=>res();wk.postMessage({target:T})});wk.onmessage=null;
 try{return await fitCore(kind,ask,opts)}finally{wk.terminate()}}
/* the search itself; ask(list of engine params) -> distances (the worker, or the node test) */
export async function fitCore(kind,ask,{start=null,starts=null,budget=360,onProgress=null}={}){
 const t0=performance.now();let used=0;const prog=(d)=>{try{onProgress?.(Math.min(1,used/budget),d)}catch(e){}};
 {
  if(kind==='juno'||kind==='montage'){const J0={cut:.5,res:.5,att:.5,rel:.5};const tones=TONES(kind);
   const ds=await ask(tones.map(t=>junoMap(t,J0)));used+=tones.length;let bi=0;ds.forEach((d,i)=>{if(d<ds[bi])bi=i});const tone=tones[bi];let best={...J0},bd=ds[bi];prog(bd);
   if(kind==='montage')return {tone:'syn:'+tone,dist:bd,start:ds[tones.indexOf(String(start?.tone||'').replace(/^syn:/,''))]??null,ms:Math.round(performance.now()-t0)};
   for(let step=.25;step>.02&&used<budget;step/=2)for(const k of ['cut','res','att','rel']){const c=[-1,1].map(s=>({...best,[k]:Math.max(0,Math.min(1,best[k]+s*step))}));const d=await ask(c.map(J=>junoMap(tone,J)));used+=2;
    d.forEach((v,i)=>{if(v<bd){bd=v;best=c[i]}});prog(bd)}
   return {up:'syn:'+tone,mode:'single',...best,dist:bd,ms:Math.round(performance.now()-t0)}}
  const S=SPACE[kind];if(!S)throw new Error('fitPatch: no fitting for '+kind);
  let cur={...S.base(),...(start||{}),arpMode:'off'};const [d0]=await ask([S.map(cur)]);let bd=d0;used++;prog(bd);
  /* 0) also try every starting point offered (the synth's own presets, Synth studio Dec 20): the search then begins from the
     closest one, so it does not have to walk all the way from the default (measured: fewer bad misses on real recordings) */
  if(Array.isArray(starts)&&starts.length){const c=starts.filter(Boolean).map(x=>({...S.base(),...x,arpMode:'off'}));const d=await ask(c.map(S.map));used+=c.length;d.forEach((v,i)=>{if(v<bd){bd=v;cur=c[i]}});prog(bd)}
  const keys=[...S.knobs.map(x=>x.k),...S.disc.map(x=>x.k)];
  /* 1) the discrete switches (waves, oscillators on/off, ranges): try every value of each, keep improvements */
  for(const z of S.disc){const c=z.vals.filter(v=>v!==cur[z.k]).map(v=>({...cur,[z.k]:v}));const d=await ask(c.map(S.map));used+=c.length;d.forEach((v,i)=>{if(v<bd){bd=v;cur=c[i]}});prog(bd)}
  /* 2) knobs: coordinate steps that shrink, then random pairs (an evolution step) to get out of dead ends */
  let sc=1;while(used<budget){let gain=false;
   for(const z of S.knobs){if(used>=budget)break;const st=z.s*sc,c=[-1,1].map(s=>({...cur,[z.k]:Math.max(z.lo,Math.min(z.hi,(+cur[z.k]||0)+s*st))})).filter(x=>x[z.k]!==cur[z.k]);
    if(!c.length)continue;const d=await ask(c.map(S.map));used+=c.length;d.forEach((v,i)=>{if(v<bd-1e-4){bd=v;cur=c[i];gain=true}})}
   prog(bd);if(!gain){sc*=.5;if(sc<.12){const c=[];for(let i=0;i<8;i++){const x={...cur};for(let j=0;j<3;j++){const z=S.knobs[Math.floor(Math.random()*S.knobs.length)];x[z.k]=Math.max(z.lo,Math.min(z.hi,(+x[z.k]||0)+(Math.random()*2-1)*z.s*2))}c.push(x)}
     const d=await ask(c.map(S.map));used+=c.length;d.forEach((v,i)=>{if(v<bd-1e-4){bd=v;cur=c[i];sc=.5}})}}}
  const out={};for(const k of keys)out[k]=typeof cur[k]==='number'?Math.round(cur[k]*1e3)/1e3:cur[k];return {...out,dist:bd,start:d0,ms:Math.round(performance.now()-t0)}}
}
window.__vsFit=fitPatch;
export const fitTarget=(buf,D)=>targetNote(buf,D); /* Synth studio A/B: the same note the matcher listened to */
/* for tools/synth-audit/fit-check.mjs */
/* a fit result -> the engine's own parameters, so a song part can keep its own matched sound (song.js "Make my own synth version") */
export function patchOf(kind,r){if(!r)return null;const {dist,start,ms,...P}=r;if(kind==='juno'||kind==='montage'){const tone=String(P.up||P.tone||'').replace(/^syn:/,'');return junoMap(tone,{cut:P.cut??.5,res:P.res??.5,att:P.att??.5,rel:P.rel??.5})}const S=SPACE[kind];return S?S.map({...S.base(),...P,arpMode:'off'}):null}
window.__vsPatchOf=patchOf;
export const FIT_INTERNALS={fitFeat,fitDist,SPACE,junoMap,TONES,SR};
