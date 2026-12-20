// Synth audit measurements (run: node tools/synth-audit/measure.mjs [path/to/vsynth.js]). Prints one table per test.
import {render} from './engine.mjs';
import {welch,db,bandDb,env,pitch,peakHz} from './dsp.mjs';
const file=process.argv[2]?new URL('file://'+process.argv[2]):undefined;const sr=48000,N=8192;
const base={mode:0,trig:1,glide:0,on:[0,0,0,0],l:[0,0,0,0],w:[2,2,2,2],r:[2,2,2,2],t:[0,0,0,0],noise:0,cut:.5,emph:0,cont:0,ktrk:0,fa:0,fd:.5,fs:1,aa:0,ad:.5,as:1,ar:.2,dsw:1,vel:0,drift:0,lpitch:0,lfilt:0,gain:1};
const R=(p,notes,sec,o)=>render({...base,...p},notes,sec,{file,...o}).L;
const out=[];const log=(...a)=>{console.log(...a);out.push(a.join(' '))};
/* A: filter response from white noise */
function resp(fmode,cut,emph){const x=R({fmode,noise:1,cut,emph},[{n:60,t:0,d:5}],5);const P=welch(x,N,sr*.2);
 const flat=(()=>{const y=R({fmode,noise:1,cut:1,emph:0},[{n:60,t:0,d:5}],5);return welch(y,N,sr*.2)})();return k=>db(P[k]/flat[k])}
const fcOf=c=>20*Math.pow(1000,c);
for(const fm of [0,1]){log(`\n## Filter ${fm?'2-pole SVF':'4-pole ladder'} (knob -> expected Hz, measured -3 dB, slope 1-2 oct above, peak dB, LF dB)`);
 for(const cut of [.3,.5,.7]){for(const emph of [0,.5,.8,.95]){const H=resp(fm,cut,emph);const fc=fcOf(cut);const K=f=>Math.round(f/sr*N);
  const lf=H(K(Math.max(25,fc/8)));let f3=0;for(let k=K(fc/8);k<N/2;k++)if(H(k)<lf-3&&H(k+1)<lf-3){f3=k*sr/N;break}
  let pk=-99,pf=0;for(let k=K(fc/4);k<K(Math.min(20000,fc*4));k++)if(H(k)>pk){pk=H(k);pf=k*sr/N}
  const sl=H(K(Math.min(20000,fc*4)))-H(K(Math.min(20000,fc*2)));
  log(`cut ${cut} (${fc.toFixed(0)} Hz) emph ${emph}: -3dB at ${f3.toFixed(0)} Hz, slope ${sl.toFixed(1)} dB/oct, peak ${(pk-lf).toFixed(1)} dB at ${pf.toFixed(0)} Hz, LF ${lf.toFixed(1)} dB`)}}}
/* B: self-oscillation */
for(const fm of [0,1]){log(`\n## Self-oscillation, ${fm?'2-pole':'4-pole'} (tiny noise in, rms out, pitch)`);
 for(const emph of [.8,.9,.95,.98,1]){const x=R({fmode:fm,noise:1e-4,cut:.5,emph},[{n:60,t:0,d:2}],2);const seg=x.subarray(sr*1);let s=0;for(const v of seg)s+=v*v;const rm=Math.sqrt(s/seg.length);
  log(`emph ${emph}: rms ${db(rm*rm).toFixed(1)} dBFS, peak at ${peakHz(welch(seg,N),sr,N).toFixed(0)} Hz (cutoff ${fcOf(.5).toFixed(0)})`)}}
/* C: envelope times */
log('\n## Loudness contour: knob -> attack to 90 %, decay to -40 dB of peak (sustain 0), release to -40 dB');
for(const v of [0,.25,.5,.75,1]){const x=R({on:[1,0,0,0],l:[1,0,0,0],w:[7,2,2,2],cut:1,aa:v,ad:v,as:0,ar:v,dsw:2},[{n:69,t:.01,d:Math.min(20,12*1.2)}],Math.min(22,13+.01));
 const e=env(x,sr,1);const pk=Math.max(...e);const ia=e.findIndex(z=>z>=.9*pk),ip=e.indexOf(pk);const id=e.findIndex((z,i)=>i>ip&&z<pk*.01);
 log(`knob ${v}: attack ${(ia-10)} ms, decay to -40 dB ${id>0?((id-ip)/1000).toFixed(3)+' s':'> '+((e.length-ip)/1000).toFixed(1)+' s'}`)}
/* D: drift */
log('\n## Drift (sine A4, 8 s, drift knob 1): pitch wander in cents');
for(const d of [.35,1]){const x=R({on:[1,0,0,0],l:[1,0,0,0],w:[7,2,2,2],cut:1,drift:d},[{n:69,t:0,d:8.5}],8.5);const p=pitch(x.subarray(sr*.3),sr,.05).filter(f=>f>0).map(f=>1200*Math.log2(f/440));
 const m=p.reduce((a,b)=>a+b)/p.length,sd=Math.sqrt(p.reduce((a,b)=>a+(b-m)**2,0)/p.length);let jit=0;for(let i=1;i<p.length;i++)jit+=Math.abs(p[i]-p[i-1]);
 log(`drift ${d}: spread ${sd.toFixed(2)} cents, mean step per 50 ms ${(jit/(p.length-1)).toFixed(2)} cents, range ${(Math.max(...p)-Math.min(...p)).toFixed(1)} cents`)}
/* E: glide */
log('\n## Glide C3 -> C4 (time to within 10 cents)');
for(const g of [.2,.5,.8,1]){const x=R({on:[1,0,0,0],l:[1,0,0,0],w:[7,2,2,2],cut:1,glide:g,gl:1},[{n:48,t:0,d:1},{n:60,t:1,d:9}],10);const p=pitch(x,sr,.01);const i=p.findIndex((f,k)=>k>100&&Math.abs(1200*Math.log2(f/261.63))<10);
 log(`glide ${g}: ${i>0?((i-100)/100).toFixed(2)+' s':'> 9 s'}`)}
/* F: oscillator spectra: harmonic levels against the ideal */
log('\n## Oscillator harmonics at 110 Hz (dB re fundamental, harmonics 2..8) and aliasing at 2 kHz');
const H=x=>{const P=welch(x,65536,sr*.2);return [1,2,3,4,5,6,7,8].map(h=>bandDb(P,sr,110*h,65536))};
for(const [w,name] of [[0,'tri'],[1,'tri-saw'],[2,'saw'],[3,'square'],[4,'wide'],[5,'narrow'],[7,'sine']]){const x=R({on:[1,0,0,0],l:[1,0,0,0],w:[w,2,2,2],cut:1,emph:0},[{n:45,t:0,d:3}],3);const h=H(x);
 log(`${name}: ${h.slice(1).map(v=>(v-h[0]).toFixed(1)).join(' ')}`)}
for(const [w,name] of [[2,'saw'],[0,'tri']]){const x=R({on:[1,0,0,0],l:[1,0,0,0],w:[w,2,2,2],cut:1},[{n:95,t:0,d:3}],3);const P=welch(x,N,sr*.2);const f0=440*2**((95-69)/12);let tot=0,al=0;
 for(let k=1;k<N/2;k++){const f=k*sr/N,h=f/f0;tot+=P[k];if(Math.abs(h-Math.round(h))>.1)al+=P[k]}log(`${name} at ${f0.toFixed(0)} Hz: non-harmonic energy ${db(al/tot).toFixed(1)} dB`)}
export default out;
